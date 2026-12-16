// -----------------------------------------------------------------------
// Sharing bindings with the community database (1.17.0).
//
// Two kinds of evidence, kept apart:
// - accepted: the device stored the binding (it's in its own binding table,
//   however it was made), or refused it (a bind through the card that the
//   device answered and didn't store). Read by the card, no judgement.
// - works: the owner's answer to "does it work?" (yes, some of the time,
//   no, not sure), with what lost-binding watching saw, when it's on.
// Both ends of each binding are recorded (model and firmware), so a
// binding counts for the device that controls and the device controlled.
// No names, areas or addresses. Volume is the point: every binding counts,
// whatever the database already has. Each one carries a random report id,
// kept by the card, so sharing it again (say, after answering "not sure")
// replaces the earlier report instead of counting twice, and "withdrawn"
// removes it.
//
// 1.18.0: each end also carries its setup: the quirk ZHA loaded for it, and
// every on/off or choice setting Home Assistant shows under Configuration,
// with its value (detach relay, remote mode…), so the database can show
// which setups make a binding work. Settings are named by the integration's
// own name for them, never by what the owner renamed them to.
// -----------------------------------------------------------------------

import { normIeee } from "./utils.js";
import { noControlFunction } from "./binding-purpose.js";

export const WORKS = ["yes", "some", "no", "not_sure"];
export const WORKS_TEXT = { yes: "Works", some: "Some of the time", no: "Doesn't work", not_sure: "Not sure", withdrawn: "Removed" };
/** Report format: 2 adds each end's setup (quirk and settings); 3 (1.18.2)
 *  adds the endpoint each setting belongs to. Earlier shares are offered
 *  again once. */
export const SHARE_VERSION = 3;

const hex = (id) => `0x${Number(id).toString(16).padStart(4, "0")}`;

/** A random id: 16 hex characters. */
export function randomId() {
  const a = new Uint8Array(8);
  (globalThis.crypto || {}).getRandomValues ? globalThis.crypto.getRandomValues(a) : a.forEach((_, i) => (a[i] = Math.floor(Math.random() * 256)));
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * The bindings worth sharing: control bindings (a cluster the source sends)
 * to another device or a group, not to the coordinator, folded into one
 * unit per source endpoint and target with the clusters bound.
 * `bindings` are the card's normalised bindings; `classify(b)` its
 * control/reporting/unknown/manufacturer; `coordinatorIeee`; `isRemoved(ieee)`.
 */
export function bindingUnits(bindings, { classify, coordinatorIeee = null, isRemoved = () => false }) {
  const units = new Map();
  const coord = coordinatorIeee ? normIeee(coordinatorIeee) : null;
  for (const b of bindings || []) {
    if (classify(b) !== "control") continue;
    if (!b.isGroup && coord && normIeee(b.targetIeee) === coord) continue;
    if (isRemoved(b.sourceIeee) || (!b.isGroup && isRemoved(b.targetIeee))) continue;
    const target = b.isGroup ? `g${Number(b.groupId)}` : `${normIeee(b.targetIeee)}:${Number(b.targetEndpoint)}`;
    const key = `${normIeee(b.sourceIeee)}|${Number(b.sourceEndpoint)}|${target}`;
    if (!units.has(key)) {
      units.set(key, {
        key,
        mode: b.isGroup ? "group" : "direct",
        sourceIeee: normIeee(b.sourceIeee),
        sourceEndpoint: Number(b.sourceEndpoint),
        targetIeee: b.isGroup ? null : normIeee(b.targetIeee),
        targetEndpoint: b.isGroup ? null : Number(b.targetEndpoint),
        groupId: b.isGroup ? Number(b.groupId) : null,
        clusters: [],
      });
    }
    const u = units.get(key);
    if (!u.clusters.includes(Number(b.clusterId))) u.clusters.push(Number(b.clusterId));
  }
  for (const u of units.values()) u.clusters.sort((x, y) => x - y);
  return [...units.values()];
}

/** What makes a shared binding "the same one" for the card's memory: the
 *  unit, its clusters, and both ends' firmware. A firmware update makes it
 *  new evidence. */
export function memoryKey(unit, sourceFw, targetFw) {
  return `${unit.key}|${unit.clusters.join(",")}|${sourceFw || "?"}|${targetFw || "?"}`;
}

const fw = (f) => ({ sw_build_id: (f && f.sw_build_id) || null, registry_sw_version: (f && f.registry_sw_version) || null });
const end = (d, f, setup) => {
  const e = { manufacturer: (d && d.manufacturer) || null, model: (d && d.model) || null, firmware: fw(f) };
  if (setup) {
    e.quirk = setup.quirk || null;
    e.settings = setup.settings || [];
  }
  return e;
};

const SETTING_DOMAINS = new Set(["switch", "select"]);
const slug = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
const humanise = (k) => {
  const t = String(k || "").replace(/_/g, " ").trim();
  return t ? t[0].toUpperCase() + t.slice(1) : "";
};

/** The quirk ZHA loaded: { name, builtin } (builtin null when it can't be
 *  told), or null (none, or Zigbee2MQTT, which has converters instead). */
export function quirkOf(d) {
  if (!d || !d.quirk_applied) return null;
  const full = String(d.quirk_class || d.quirk_id || "");
  if (!full) return { name: null, builtin: null };
  const colon = full.indexOf(":");
  const name = colon > 0 ? full.slice(0, colon).split(".").pop() : full.split(".").pop();
  const ids = `${full} ${d.quirk_id || ""}`;
  const builtin = /(^|\s)zhaquirks\./.test(ids) ? true : /custom/i.test(ids) ? false : null;
  return { name: name || null, builtin };
}

/** The endpoint in a ZHA entity's unique id ("<ieee>-<endpoint>-…"), or
 *  null (Zigbee2MQTT, or a format we don't know). */
export function endpointFromUniqueId(uid) {
  const m = /^(?:[0-9a-f]{2}:){7}[0-9a-f]{2}-(\d{1,3})(?:-|$)/i.exec(String(uid || ""));
  return m ? Number(m[1]) : null;
}

/**
 * A device's setup, for sharing with a binding: its quirk and every on/off
 * or choice setting Home Assistant shows under Configuration, with values
 * and (1.18.2) the endpoint each belongs to. `registry` = hass.entities,
 * `states` = hass.states, `entries` = full entity registry entries
 * (config/entity_registry/get_entries) by entity id, `devices` =
 * hass.devices. A setting's name is the integration's own (the registry's
 * original name, or the entity's name with the device's name taken off);
 * one the owner renamed is kept only by its key.
 */
export function deviceSetup(d, { registry = {}, states = {}, entries = {}, devices = {} } = {}) {
  const settings = [];
  for (const e of (d && d.entities) || []) {
    const id = e && e.entity_id;
    if (!id) continue;
    const domain = id.split(".")[0];
    if (!SETTING_DOMAINS.has(domain)) continue;
    const reg = registry[id];
    if (!reg || reg.entity_category !== "config") continue;
    const st = states[id];
    const value = st && st.state;
    if (!value || value === "unavailable" || value === "unknown") continue;
    const full = entries[id] || null;
    let label = full && full.original_name ? String(full.original_name) : "";
    if (!label && !(full ? full.name : reg.name)) {
      const dev = devices[(full && full.device_id) || reg.device_id] || {};
      const deviceNames = [dev.name_by_user, dev.name, d && d.user_given_name, d && d.name_by_user, d && d.name].filter(Boolean);
      let fn = String((st.attributes && st.attributes.friendly_name) || "");
      for (const n of deviceNames) {
        if (fn.toLowerCase().startsWith(String(n).toLowerCase() + " ")) {
          label = fn.slice(String(n).length).trim();
          break;
        }
      }
    }
    const tk = (full && full.translation_key) || reg.translation_key;
    const key = tk || slug(label);
    if (!key) continue;
    const endpoint = full ? endpointFromUniqueId(full.unique_id) : null;
    const s = { key, label: (label || humanise(tk)).slice(0, 60), kind: domain === "switch" ? "on_off" : "choice", value: String(value).slice(0, 40) };
    if (endpoint != null) s.endpoint = endpoint;
    settings.push(s);
  }
  settings.sort((a, b) => a.key.localeCompare(b.key) || (a.endpoint || 0) - (b.endpoint || 0) || a.label.localeCompare(b.label));
  return { quirk: quirkOf(d), settings: settings.slice(0, 40) };
}

/** "9 work, 2 don't, 1 not sure" counts for the review. */
export function answerSummary(items, answers) {
  const n = { yes: 0, some: 0, no: 0, not_sure: 0, withdrawn: 0, refused: 0 };
  for (const i of items) {
    if (i.accepted === "refused") n.refused++;
    else if (answers.get(i.mkey) in n) n[answers.get(i.mkey)]++;
  }
  return n;
}

/** When the owner's answer and what lost-binding watching saw disagree:
 *  "no" with nearly every press followed, or "yes" with most missed. Needs
 *  at least 5 watched presses. Watching sees Home Assistant's state, not the
 *  light itself, so a light that switches without telling Home Assistant
 *  looks missed: the wording says so. selfBound: both ends are the same
 *  device (a detached rocker bound to its own relay). Returns a sentence, or
 *  null. */
export function contradiction(seen, answer, selfBound = false) {
  if (!seen || !(seen.presses >= 5)) return null;
  const rate = (seen.followed || 0) / seen.presses;
  if (answer === "no" && rate >= 0.9)
    return `You said this doesn't work, but Home Assistant saw the light change after ${seen.followed} of ${seen.presses} presses. Is that right?`;
  if (answer === "yes" && rate <= 0.3)
    return (
      `You said this works, but Home Assistant's state changed after only ${seen.followed} of ${seen.presses} presses. ` +
      (selfBound
        ? "This device is bound to itself, so its relay switches inside the device: if the light did switch, the device just isn't telling Home Assistant. That's worth knowing too."
        : "If the light did switch, the device may not be telling Home Assistant, and that's worth knowing too.")
    );
  return null;
}

/**
 * One binding as shared. `item` = { unit, source: device, sourceFw,
 * target: device | null, targetFw, members: [{device, fw}] (groups),
 * accepted: "accepted"|"refused", works, seen: {presses, followed, missed} | null,
 * how: "existing"|"made", reportId }.
 */
export function bindingEntry(item) {
  const u = item.unit;
  const out = {
    report_id: item.reportId,
    mode: u.mode,
    source: { ...end(item.source, item.sourceFw, item.sourceSetup), endpoint: u.sourceEndpoint },
    clusters: u.clusters.map(hex),
    accepted: item.accepted === "refused" ? "refused" : "accepted",
    // No answer for a technical binding (Identify and similar, 1.20.1): there's nothing to try.
    works: item.accepted === "refused" || noControlFunction(u.clusters) ? null : WORKS.includes(item.works) ? item.works : "not_sure",
    how: item.how === "made" ? "made" : "existing",
  };
  if (item.works === "withdrawn" && item.accepted !== "refused") {
    out.works = null;
    out.withdrawn = true;
  }
  if (u.mode === "direct") out.target = { ...end(item.target, item.targetFw, item.targetSetup), endpoint: u.targetEndpoint };
  else {
    // Group members: each model and firmware once, with how many.
    const byModel = new Map();
    for (const m of item.members || []) {
      const e = end(m.device, m.fw, m.setup);
      const k = JSON.stringify(e);
      byModel.set(k, { ...e, count: ((byModel.get(k) || {}).count || 0) + 1 });
    }
    out.target = { group_members: [...byModel.values()].slice(0, 30), member_count: (item.members || []).length };
  }
  const s = item.seen;
  if (s && Number.isInteger(s.presses) && s.presses > 0) {
    out.seen = { presses: s.presses, followed: Math.max(0, s.followed || 0), missed: Math.max(0, s.missed || 0) };
  }
  return out;
}

/** The whole report, one issue for many bindings. */
export function buildBindingReport(items, { context = {}, cardVersion = "", now = new Date() } = {}) {
  return {
    kind: "binding_report",
    schema: SHARE_VERSION,
    ...context,
    card_version: cardVersion,
    bindings: items.map(bindingEntry),
    provenance: { submitted_at: now.toISOString() },
  };
}

/** Plain-language line for one unit in the review, without names of the
 *  home (names stay on screen, they're never in the report). */
export function clusterList(unit, nameFor) {
  return unit.clusters.map((c) => nameFor(c)).join(", ");
}
