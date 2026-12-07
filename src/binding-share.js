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
// replaces the earlier report instead of counting twice.
// -----------------------------------------------------------------------

import { normIeee } from "./utils.js";

export const WORKS = ["yes", "some", "no", "not_sure"];
export const WORKS_TEXT = { yes: "Works", some: "Some of the time", no: "Doesn't work", not_sure: "Not sure" };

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
const end = (d, f) => ({ manufacturer: (d && d.manufacturer) || null, model: (d && d.model) || null, firmware: fw(f) });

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
    source: { ...end(item.source, item.sourceFw), endpoint: u.sourceEndpoint },
    clusters: u.clusters.map(hex),
    accepted: item.accepted === "refused" ? "refused" : "accepted",
    works: item.accepted === "refused" ? null : WORKS.includes(item.works) ? item.works : "not_sure",
    how: item.how === "made" ? "made" : "existing",
  };
  if (u.mode === "direct") out.target = { ...end(item.target, item.targetFw), endpoint: u.targetEndpoint };
  else {
    // Group members: each model and firmware once, with how many.
    const byModel = new Map();
    for (const m of item.members || []) {
      const e = end(m.device, m.fw);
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
    schema: 1,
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
