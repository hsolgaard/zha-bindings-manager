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
 * What to do, for one match. Where the binding is already set up, the
 * request's "bind X to Y" would tell you to do something you've done:
 * say to check it and share instead. Otherwise the request's own words,
 * unless they only repeat its question.
 */
export function instructionFor(m) {
  if (m.level === "configured") {
    const src = (m.devices[0] && m.devices[0].name) || "the switch";
    return `You already have this binding. Press ${src} a few times to check it still works, then use Share result on the binding. A result that doesn't work is just as useful.`;
  }
  const test = m.opp && m.opp.test;
  return test && !sameText(test, m.opp.question) ? test : "";
}

/**
 * SHA-256 of a string, as hex, in plain JavaScript. The browser's own
 * (crypto.subtle) only exists on secure pages: Home Assistant opened at
 * http://<LAN IP>:8123 has none, and that's how many people open it.
 */
export function sha256Hex(text) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const bytes = Array.from(new TextEncoder().encode(String(text)));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLen >>> (i * 8)) & 0xff);
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const W = new Array(64);
  for (let off = 0; off < bytes.length; off += 64) {
    for (let t = 0; t < 16; t++) {
      const j = off + t * 4;
      W[t] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3);
      const s1 = rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + W[t]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  return H.map((x) => x.toString(16).padStart(8, "0")).join("");
}

/**
 * This installation's tag: the first 12 hex characters of SHA-256 of its
 * ID, the same one-way tag the database lists. Worked out here; the ID
 * itself is never compared or sent. Uses the browser's hashing where the
 * page has it, and the plain-JavaScript one where it doesn't (plain http).
 */
export async function homeTagOf(id, subtle = globalThis.crypto && globalThis.crypto.subtle) {
  if (!id) return null;
  if (subtle) {
    try {
      const buf = await subtle.digest("SHA-256", new TextEncoder().encode(String(id)));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 12);
    } catch (e) {
      // fall through to the plain-JavaScript hash
    }
  }
  try {
    return sha256Hex(id).slice(0, 12);
  } catch (e) {
    return null;
  }
}
