// "You can help the Zigbee community" (1.20.0): matches the community
// database's testing requests (data/opportunities.json, generated from its
// evidence) against this installation's own devices, firmware and bindings.
// Everything is matched here, in the browser: the device list never leaves
// Home Assistant, and nothing is shared unless the user shares a result the
// usual way. Pure functions, so they can be tested.

import { slugify } from "./capexplorer.js";

export const OPPORTUNITIES_URL = (repo) => `https://raw.githubusercontent.com/${repo}/main/data/opportunities.json`;
export const OPPORTUNITY_PAGE = (id) => `https://zigbee.solgaard.uk/opportunity.html?id=${encodeURIComponent(id)}`;

/** The same words, ignoring case and punctuation: a request's "what to test"
 *  that only repeats its question isn't shown twice. */
export const sameText = (a, b) => {
  const n = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return !!n(a) && n(a) === n(b);
};

/** The database key for a local device: "<manufacturer slug>/<model slug>". */
export const localKey = (d) => `${slugify(d.manufacturer)}/${slugify(d.model)}`;

/**
 * How well this installation fits a request, best first:
 *  configured: you already have this binding; just confirm it works and share;
 *  own_both:   you have both devices; a specific test is possible;
 *  firmware:   your device is on the firmware the request needs;
 *  may_suit:   a single-device request (from a maker or owner) about a device you have;
 * Never a guarantee that every prerequisite is met: the request page says
 * what's needed.
 */
export const LEVELS = {
  configured: { rank: 0, title: "You already have this binding", hint: "Check it works and share the result." },
  own_both: { rank: 1, title: "You have both devices", hint: "A quick test would answer it." },
  firmware: { rank: 2, title: "Your device has the firmware it needs", hint: "You could check the change on your own device." },
  may_suit: { rank: 3, title: "Your devices may be suitable", hint: "A test may be possible: see what it needs." },
};

const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

/**
 * Matches requests against local devices and bindings.
 *  opps:     opportunities from opportunities.json (open ones only)
 *  devices:  [{ ieee, manufacturer, model, name, firmware: [names...] }]
 *  bindings: [{ sourceIeee, targetIeees: [...], mode: "direct"|"group", clusterId }]
 *  dismissed: Set of opportunity ids the user hid
 *  homeTag:   this installation's tag (homeTagOf), to skip requests it already counts towards
 *  sharedPairs: "srcKey|tgtKey|mode" for binding results this card has shared
 * Returns [{ opp, level, devices: [{ieee,name}], why }], best first.
 */
export function matchOpportunities(opps, devices, bindings, { dismissed = new Set(), homeTag = null, sharedPairs = new Set() } = {}) {
  const byKey = new Map();
  for (const d of devices) {
    if (!d.manufacturer || !d.model) continue;
    const k = localKey(d);
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k).push(d);
  }
  const keyOfIeee = new Map(devices.map((d) => [String(d.ieee).toLowerCase(), localKey(d)]));
  const out = [];
  for (const o of opps || []) {
    if (!o || dismissed.has(o.id)) continue;
    // This home already counts towards it: sharing again from here can't
    // add a home. Known from the database (a one-way tag of this
    // installation's ID) or from this card's own record of what it shared.
    const tags = (o.evidence && o.evidence.home_tags) || [];
    if (homeTag && tags.includes(homeTag)) continue;
    if (o.source && o.target && sharedPairs.has(`${o.source.key}|${o.target.key}|${o.mode || (o.needs && o.needs.mode) || ""}`)) continue;
    // Nothing to do until the firmware exists.
    if (o.status === "awaiting_firmware") continue;
    const src = o.source && o.source.key;
    const tgt = o.target && o.target.key;
    const mine = (k) => byKey.get(k) || [];
    let level = null;
    let used = [];
    let why = "";
    if (src && tgt) {
      const s = mine(src);
      const t = mine(tgt);
      const mode = o.mode || (o.needs && o.needs.mode) || null;
      const clusters = (o.needs && o.needs.clusters) || o.clusters || [];
      const have = bindings.find(
        (b) =>
          keyOfIeee.get(String(b.sourceIeee).toLowerCase()) === src &&
          b.targetIeees.some((x) => keyOfIeee.get(String(x).toLowerCase()) === tgt) &&
          (!mode || mode === "any" || b.mode === mode) &&
          (!clusters.length || clusters.some((c) => Number(c) === Number(b.clusterId)))
      );
      if (have) {
        const sd = s.find((d) => same(d.ieee, have.sourceIeee));
        const td = t.find((d) => have.targetIeees.some((x) => same(x, d.ieee)));
        level = "configured";
        used = [sd, td].filter(Boolean);
        why = `${used.map((d) => d.name).join(" is bound to ")}${have.mode === "group" ? " through a group" : ""}.`;
      } else if (s.length && t.find((d) => d !== s[0])) {
        // Two different devices: a pair of the same model needs two of them.
        const td = t.find((d) => d !== s[0]);
        level = "own_both";
        used = [s[0], td];
        why = `You have ${s[0].name} and ${td.name}.`;
      }
      // Only one of the two devices: not shown. Answering it would mean
      // getting the other device, which isn't a fair thing to suggest.
    } else {
      // One device: a firmware or verification request.
      const keys = o.devices || (src ? [src] : []);
      const fw = o.needs && o.needs.firmware;
      for (const k of keys) {
        for (const d of mine(k)) {
          if (fw && (d.firmware || []).some((f) => same(f, fw))) {
            level = "firmware";
            used = [d];
            why = `${d.name} is on firmware ${fw}.`;
            break;
          }
        }
        if (level) break;
      }
      if (!level && o.category === "request") {
        const d = keys.map(mine).flat()[0];
        if (d) {
          level = "may_suit";
          used = [d];
          why = `You have ${d.name}.`;
        }
      }
    }
    if (level) out.push({ opp: o, level, devices: used.map((d) => ({ ieee: d.ieee, name: d.name })), why });
  }
  return out.sort((a, b) => LEVELS[a.level].rank - LEVELS[b.level].rank || (b.opp.priority || 0) - (a.opp.priority || 0));
}

/** Bindings in the shape matchOpportunities wants: group bindings reach the group's members. */
export function bindingsForMatching(bindingsMap, groupMembers = () => []) {
  const out = [];
  for (const list of bindingsMap.values()) {
    for (const b of list || []) {
      if (!b || !b.sourceIeee) continue;
      if (b.isGroup) out.push({ sourceIeee: b.sourceIeee, targetIeees: groupMembers(b.groupId), mode: "group", clusterId: b.clusterId });
      else if (b.targetIeee) out.push({ sourceIeee: b.sourceIeee, targetIeees: [b.targetIeee], mode: "direct", clusterId: b.clusterId });
    }
  }
  return out;
}

/**
 * This installation's tag: the first 12 hex characters of SHA-256 of its
 * ID, the same one-way tag the database lists. Worked out here; the ID
 * itself is never compared or sent. null where the browser can't hash.
 */
export async function homeTagOf(id, subtle = globalThis.crypto && globalThis.crypto.subtle) {
  if (!id || !subtle) return null;
  try {
    const buf = await subtle.digest("SHA-256", new TextEncoder().encode(String(id)));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 12);
  } catch (e) {
    return null;
  }
}
