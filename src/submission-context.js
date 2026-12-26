// 1.14.0: submission schema 2. What every submission to the community
// database now carries besides its own content: which home it came from (a
// random installation ID, so the site can count homes instead of
// submissions) and what it ran on. Plus, for device scans, facts ZHA already
// knows about the device. Pure logic only; see the zigbee-capabilities
// repo's .github/scripts/context.cjs for what the database keeps.
//
// Never included: IEEE or network addresses, device or area names, entity
// IDs, binding target names, times of day.

import { normIeee } from "./utils.js";

export const SUBMISSION_SCHEMA = 2;
const LOCAL_ID_KEY = "zha-bindings-manager:installation-id";
const ID = /^[0-9a-f]{16}$/;

function randomId() {
  const bytes = new Uint8Array(8);
  (globalThis.crypto || window.crypto).getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The integration's installation ID (one per Home Assistant install), or
 *  for card-only installs one kept in this browser. Random, made once. */
export function installationId(fromIntegration, storage = globalThis.localStorage) {
  if (typeof fromIntegration === "string" && ID.test(fromIntegration)) return fromIntegration;
  try {
    let id = storage && storage.getItem(LOCAL_ID_KEY);
    if (!ID.test(id || "")) {
      id = randomId();
      if (storage) storage.setItem(LOCAL_ID_KEY, id);
    }
    return id;
  } catch (e) {
    return null;
  }
}

/** 1.20.3: the ID this browser made for itself before an integration was
 *  installed, if it has one. Never makes one. */
export function localInstallationId(storage = globalThis.localStorage) {
  try {
    const id = storage && storage.getItem(LOCAL_ID_KEY);
    return ID.test(id || "") ? id : null;
  } catch (e) {
    return null;
  }
}

export const roleOf = (d) => {
  const t = String((d && d.device_type) || "").toLowerCase();
  if (t.includes("coordinator")) return "coordinator";
  if (t.includes("router")) return "router";
  if (t.includes("end")) return "end_device";
  return "unknown";
};

const powerOf = (d) => {
  const p = String((d && d.power_source) || "");
  return /battery/i.test(p) ? "battery" : /mains/i.test(p) ? "mains" : p ? "other" : "unknown";
};

/** What the database is told about the system a submission came from. */
export function environmentOf({ hassVersion, devices, firmwareOf = () => "", cardVersion, integration = {}, system = "zha" }) {
  const coord = (devices || []).find((d) => roleOf(d) === "coordinator") || {};
  const env = {
    system,
    ha_version: hassVersion || "",
    zigpy_version: integration.zigpy_version || "",
    radio_type: integration.radio_type || "",
    // Home Assistant keeps no firmware for the coordinator; the integration
    // (1.14.0b2+) reads it from zigpy.
    coordinator: { manufacturer: coord.manufacturer || "", model: coord.model || "", firmware: firmwareOf(coord) || integration.coordinator_firmware || "" },
    card_version: cardVersion || "",
    integration_version: integration.version || "",
  };
  // Zigbee2MQTT: the backend reads the adapter from bridge/info. Home
  // Assistant's firmware for the bridge device is Zigbee2MQTT's version.
  if (integration.coordinator) env.coordinator = { ...env.coordinator, ...integration.coordinator };
  if (integration.stack_version) env.stack_version = integration.stack_version;
  return env;
}

/** Facts ZHA already holds about a device: role, power, manufacturer code,
 *  quirk (class name only). */
export function deviceFacts(d) {
  const code = Number(d && d.manufacturer_code);
  return {
    role: roleOf(d),
    power_source: powerOf(d),
    manufacturer_code: Number.isInteger(code) && code > 0 ? code : null,
    quirk: d && d.quirk_applied ? String(d.quirk_class || "applied").split(".").pop().slice(0, 80) : null,
  };
}

/** This device's binding table, summarised: how many, to what kind of
 *  target, which clusters, and the make and model of the devices it's bound
 *  to (never which device). null when the table hasn't been read. */
export function bindingSummary(bindings, devices) {
  if (!Array.isArray(bindings)) return null;
  const byIeee = new Map((devices || []).map((d) => [normIeee(d.ieee), d]));
  const out = { count: bindings.length, to: { device: 0, group: 0, coordinator: 0 }, clusters: {}, target_models: [] };
  const models = new Set();
  for (const b of bindings) {
    const hex = `0x${Number(b.clusterId).toString(16).padStart(4, "0")}`;
    out.clusters[hex] = (out.clusters[hex] || 0) + 1;
    if (b.isGroup) {
      out.to.group++;
      continue;
    }
    const t = byIeee.get(normIeee(b.targetIeee));
    if (t && roleOf(t) === "coordinator") {
      out.to.coordinator++;
      continue;
    }
    out.to.device++;
    if (t && (t.manufacturer || t.model)) models.add(`${t.manufacturer || ""}|${t.model || ""}`);
  }
  out.target_models = [...models].sort().slice(0, 20).map((k) => {
    const [manufacturer, model] = k.split("|");
    return { manufacturer, model };
  });
  return out;
}

/** Which update server the device last chose, in the database's words. */
export function updateServerFact(res) {
  if (!res || res.status !== "ok") return null;
  if (res.not_set) return "not_set";
  return res.is_coordinator ? "coordinator" : "another_device";
}
