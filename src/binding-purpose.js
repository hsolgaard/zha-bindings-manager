// What a binding is for, from its clusters (1.20.1). Must match
// .github/scripts/binding-purpose.cjs in the community database.
// Only a control binding lets one device operate another, so only for those
// does the share dialog ask "Does it work?". Technical ones (Identify,
// updates, polling) are shared as accepted only: there's nothing to try.

export const CONTROL_CLUSTERS = new Set([0x0005, 0x0006, 0x0008, 0x0101, 0x0102, 0x0201, 0x0202, 0x0300]);
export const TECHNICAL_CLUSTERS = new Set([0x0000, 0x0001, 0x0003, 0x0004, 0x000a, 0x0019, 0x0020, 0x0021, 0x1000]);

const num = (c) => (typeof c === "number" ? c : parseInt(String(c), 16));

/** "control" | "technical" | "other" for a binding's clusters. */
export function purposeOf(clusters) {
  const cs = (clusters || []).map(num).filter((n) => !Number.isNaN(n));
  if (!cs.length) return "control";
  if (cs.some((c) => CONTROL_CLUSTERS.has(c))) return "control";
  if (cs.every((c) => TECHNICAL_CLUSTERS.has(c))) return "technical";
  return "other";
}

/** True when there's nothing to try, so no "Does it work?" answer is asked for. */
export const noControlFunction = (clusters) => purposeOf(clusters) !== "control";
