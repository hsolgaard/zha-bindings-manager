import { StorageProvider } from "./storage-provider.js";

import { PRODUCT } from "../constants.js";

// The companion integration of this build: zha_bindings_manager for ZHA
// Bindings Manager, zigbee_network_manager for Zigbee Network Manager.
const ws = (what, domain = PRODUCT.integration) => `${domain}/${what}`;

// Coalesces rapid successive writes (e.g. several settings changed in a
// row) into one network round trip instead of one save per field — see
// the delivery plan's "whole-state save with a debounce on the frontend".
const SAVE_DEBOUNCE_MS = 1500;

/**
 * Backend-backed implementation of StorageProvider, talking to the
 * optional zha-bindings-manager-backend integration over its WebSocket
 * commands. Mirrors LocalStorageProvider's interface exactly — card.js
 * doesn't need to know which one it's using.
 *
 * The backend stores one whole-state JSON blob per card_id (last-write-
 * wins, no patch API — see that repo's design notes), not per-key like
 * localStorage. This provider is what reshapes that single blob into the
 * same items/scanState/history split LocalStorageProvider exposes.
 */
export class HaStorageProvider extends StorageProvider {
  constructor(hass, cardId) {
    super();
    this._hass = hass;
    this._cardId = cardId || "default";
    this._state = null; // {items:{}, scanState, history} once loaded
    this._updatedAt = null;
    this._loadPromise = null;
    this._saveTimer = null;
    this._savePromise = null;
    this._resolveSave = null;
  }

  /** Feature detection — a static-ish helper rather than an instance
   *  method, since card.js needs an answer *before* deciding whether to
   *  construct a HaStorageProvider at all. Returns false (not a thrown
   *  error) for "not installed", same as for any other failure — the
   *  caller only needs yes/no, not why. */
  static async isAvailable(hass) {
    return (await HaStorageProvider.probe(hass)).available;
  }

  /** What the ZHA Bindings Manager integration reports about itself.
   *  - installed: the integration answered at all.
   *  - available: shared storage can be used (installed, and not switched
   *    off in the integration's options; integrations older than 1.0.0
   *    don't report features, so storage counts as on).
   *  - version: the integration's version (reported since 0.1.0).
   *  - bundledCardVersion: the card version the integration ships (1.0.0+).
   *  Unknown values are null. */
  static async probe(hass, domain = PRODUCT.integration) {
    const none = { installed: false, available: false, version: null, bundledCardVersion: null, experimental: false, watch: false, replace: false, evidence: false, directUnbind: false, settingsBackup: false, otaServer: false, lqi: null, installationId: null, radioType: null, zigpyVersion: null, coordinatorFirmware: null };
    try {
      const res = await hass.connection.sendMessagePromise({ type: ws("get_capabilities", domain) });
      if (!res || !res.available) return none;
      const str = (v) => (typeof v === "string" && v ? v : null);
      const storageOff = !!(res.features && res.features.shared_storage === false);
      return {
        installed: true,
        available: !storageOff,
        version: str(res.version),
        bundledCardVersion: str(res.bundled_card_version),
        // 1.5.0 (local build): experimental features + link-quality thresholds.
        experimental: !!(res.features && res.features.experimental_features === true),
        // 1.8.0: the integration watches for lost bindings.
        watch: !!(res.features && res.features.binding_watch === true),
        // 1.9.0: Replace a device.
        replace: !!(res.features && res.features.replace === true),
        // 1.10.0: address changes and missed presses.
        evidence: !!(res.features && res.features.evidence === true),
        // 1.10.6: the integration sends unbinds itself.
        directUnbind: !!(res.features && res.features.direct_unbind === true),
        // 1.12.0: device configuration backups and update-server reads.
        settingsBackup: !!(res.features && res.features.settings_backup === true),
        otaServer: !!(res.features && res.features.ota_server === true),
        // 1.14.0: submission schema 2.
        installationId: str(res.installation_id),
        radioType: str(res.environment && res.environment.radio_type),
        zigpyVersion: str(res.environment && res.environment.zigpy_version),
        coordinatorFirmware: str(res.environment && res.environment.coordinator_firmware),
        lqi:
          res.lqi_thresholds && Number.isInteger(res.lqi_thresholds.good) && Number.isInteger(res.lqi_thresholds.weak)
            ? { good: res.lqi_thresholds.good, weak: res.lqi_thresholds.weak }
            : null,
      };
    } catch (e) {
      return none;
    }
  }

  async _ensureLoaded() {
    if (this._state) return this._state;
    if (!this._loadPromise) {
      this._loadPromise = this._hass.connection
        .sendMessagePromise({ type: ws("get_state"), card_id: this._cardId })
        .then((res) => {
          this._updatedAt = res ? res.updated_at : null;
          this._state = (res && res.state) || { items: {}, scanState: null, history: {} };
          return this._state;
        })
        .catch((e) => {
          console.warn("ZHA Binding Map: could not load shared state, starting empty:", e.message || e);
          this._state = { items: {}, scanState: null, history: {} };
          return this._state;
        });
    }
    return this._loadPromise;
  }

  _scheduleSave() {
    if (this._saveTimer) clearTimeout(this._saveTimer);
    if (!this._savePromise) {
      this._savePromise = new Promise((resolve) => {
        this._resolveSave = resolve;
      });
    }
    this._saveTimer = setTimeout(() => this._flushSave(), SAVE_DEBOUNCE_MS);
    return this._savePromise;
  }

  async _flushSave() {
    this._saveTimer = null;
    try {
      const res = await this._hass.connection.sendMessagePromise({
        type: ws("save_state"),
        card_id: this._cardId,
        state: this._state,
        base_updated_at: this._updatedAt,
      });
      this._updatedAt = res.updated_at;
    } catch (e) {
      if (e && e.code === "stale_write") {
        // Something else saved in between (another browser, most likely).
        // Re-fetch its version to learn the real current updated_at, then
        // retry once with whatever's currently in our in-memory state —
        // no merge beyond that, matching the backend's own "last write
        // wins, reload and retry" design rather than inventing frontend
        // conflict resolution for a problem that needs real evidence
        // before it's worth building.
        try {
          const fresh = await this._hass.connection.sendMessagePromise({
            type: ws("get_state"),
            card_id: this._cardId,
          });
          this._updatedAt = fresh ? fresh.updated_at : null;
          const res2 = await this._hass.connection.sendMessagePromise({
            type: ws("save_state"),
            card_id: this._cardId,
            state: this._state,
            base_updated_at: this._updatedAt,
          });
          this._updatedAt = res2.updated_at;
        } catch (e2) {
          console.warn("ZHA Binding Map: shared save failed after a conflict retry:", e2.message || e2);
        }
      } else {
        console.warn("ZHA Binding Map: shared save failed:", e.message || e);
      }
    } finally {
      if (this._resolveSave) this._resolveSave();
      this._savePromise = null;
      this._resolveSave = null;
    }
  }

  /** Flushes a pending debounced save immediately instead of waiting it
   *  out — not called anywhere yet in this milestone, kept available for
   *  call sites that later want to confirm a save actually landed (e.g.
   *  right before showing a "saved" confirmation) rather than trusting
   *  the debounce timer alone. */
  async flush() {
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      await this._flushSave();
    } else if (this._savePromise) {
      await this._savePromise;
    }
  }

  async getItem(cardId, key) {
    const state = await this._ensureLoaded();
    return state.items && key in state.items ? state.items[key] : null;
  }

  async setItem(cardId, key, value) {
    const state = await this._ensureLoaded();
    if (!state.items) state.items = {};
    state.items[key] = value;
    this._scheduleSave();
    return true;
  }

  async getScanState(cardId) {
    const state = await this._ensureLoaded();
    return state.scanState || { last_complete: null, latest: null };
  }

  async setScanState(cardId, scanState) {
    const state = await this._ensureLoaded();
    state.scanState = scanState;
    this._scheduleSave();
    return true;
  }

  async getHistory(cardId) {
    const state = await this._ensureLoaded();
    return state.history || {};
  }

  async setHistory(cardId, history) {
    const state = await this._ensureLoaded();
    state.history = history;
    this._scheduleSave();
    return true;
  }
}
