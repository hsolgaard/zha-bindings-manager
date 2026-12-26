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
/** Another browser's saved state with this browser's changes laid over it:
 *  the item keys it changed, and scan state and history if it changed them. */
export function mergeChanged(fresh, mine, { items = new Set(), scanState = false, history = false } = {}) {
  const base = fresh && typeof fresh === "object" ? fresh : { items: {}, scanState: null, history: {} };
  const out = { ...base, items: { ...(base.items || {}) } };
  const myItems = (mine && mine.items) || {};
  items.forEach((k) => {
    if (k in myItems) out.items[k] = myItems[k];
  });
  if (scanState) out.scanState = mine ? mine.scanState : null;
  if (history) out.history = mine ? mine.history : {};
  return out;
}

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
    // What this browser changed since its last successful save. When
    // another browser saved in between, only these are laid over its
    // version, so a stale copy here can't undo changes made elsewhere.
    this._dirtyItems = new Set();
    this._dirtyScanState = false;
    this._dirtyHistory = false;
    // A reload straight after a change (within the debounce) used to lose
    // it: save as the page goes away or out of sight.
    if (typeof window !== "undefined" && window.addEventListener) {
      const now = () => {
        if (this._saveTimer) this.flush();
      };
      window.addEventListener("pagehide", now);
      if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && now());
    }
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
    const none = { installed: false, available: false, version: null, bundledCardVersion: null, experimental: false, watch: false, replace: false, evidence: false, directUnbind: false, settingsBackup: false, otaServer: false, lqi: null, installationId: null, adoptInstallationId: false, radioType: null, zigpyVersion: null, coordinatorFirmware: null };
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
        // 1.20.3: a new integration can take over the card's own ID.
        adoptInstallationId: !!(res.features && res.features.adopt_installation_id === true),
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

  /** 1.20.3: offers the ID this browser shared under before the integration
   *  was installed. The integration takes it over only while nothing has
   *  been shared under its own. Returns the ID to use from now on, or null. */
  static async adoptInstallationId(hass, id, domain = PRODUCT.integration) {
    try {
      const res = await hass.connection.sendMessagePromise({ type: ws("adopt_installation_id", domain), installation_id: id });
      return res && typeof res.installation_id === "string" ? res.installation_id : null;
    } catch (e) {
      return null;
    }
  }

  /** 1.20.3: something is being shared under the integration's ID, so it's
   *  the home's from now on and won't be swapped. */
  static async markInstallationIdShared(hass, domain = PRODUCT.integration) {
    try {
      await hass.connection.sendMessagePromise({ type: ws("installation_id_shared", domain) });
      return true;
    } catch (e) {
      return false;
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
    const items = new Set(this._dirtyItems);
    const scanState = this._dirtyScanState;
    const history = this._dirtyHistory;
    this._dirtyItems.clear();
    this._dirtyScanState = false;
    this._dirtyHistory = false;
    const save = () =>
      this._hass.connection.sendMessagePromise({
        type: ws("save_state"),
        card_id: this._cardId,
        state: this._state,
        base_updated_at: this._updatedAt,
      });
    try {
      const res = await save();
      this._updatedAt = res.updated_at;
    } catch (e) {
      if (e && e.code === "stale_write") {
        // Something else saved in between (another browser, most likely).
        // Take its version and lay over it only what this browser changed,
        // then save that. A whole stale copy from here used to win, which
        // could undo a change made elsewhere (a filter switched back on in
        // another tab coming back after a reload, for example).
        try {
          const fresh = await this._hass.connection.sendMessagePromise({
            type: ws("get_state"),
            card_id: this._cardId,
          });
          this._updatedAt = fresh ? fresh.updated_at : null;
          this._state = mergeChanged((fresh && fresh.state) || null, this._state, { items, scanState, history });
          const res2 = await save();
          this._updatedAt = res2.updated_at;
        } catch (e2) {
          console.warn(`${PRODUCT.name}: shared save failed after a conflict retry:`, e2.message || e2);
        }
      } else {
        // Not saved: keep what changed for the next save.
        items.forEach((k) => this._dirtyItems.add(k));
        if (scanState) this._dirtyScanState = true;
        if (history) this._dirtyHistory = true;
        console.warn(`${PRODUCT.name}: shared save failed:`, e.message || e);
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
    this._dirtyItems.add(key);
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
    this._dirtyScanState = true;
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
    this._dirtyHistory = true;
    this._scheduleSave();
    return true;
  }
}
