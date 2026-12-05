// Which clusters the Advanced tab offers for a binding, split by what the
// binding does. A device's OUTPUT (client) clusters are commands it sends,
// for example a switch's On/Off. Its INPUT (server) clusters hold its own
// state, which a binding lets it report: a plug's Metering readings to the
// coordinator, for example. These are kept in separate, clearly named
// groups, so a reading is never offered as if the device could control
// something with it (the mistake behind the 0.34.x attempts, see card.js).

import { uniqueClusters } from "./utils.js";

/** Input clusters that hold nothing worth reporting: identity, identify,
 *  group and scene tables, time, updates, polling, Green Power and
 *  Touchlink commissioning. */
export const NOT_REPORTED = new Set([0x0000, 0x0003, 0x0004, 0x0005, 0x000a, 0x0019, 0x0020, 0x0021, 0x1000]);

/** Output clusters that are a device asking for something (time, updates,
 *  identity), not controlling anything. */
const HOUSEKEEPING_OUT = new Set([0x0000, 0x0003, 0x000a, 0x0019, 0x0020, 0x0021]);

/** [{ key, label, clusters }] for the cluster dropdown.
 *  targetType: "coordinator" | "device" | "group". For a device target,
 *  readings are only offered when the target can receive them (it lists
 *  that cluster as an output on the chosen endpoint), for example a
 *  thermostat taking a sensor's temperature. */
export function bindableClusterGroups(sourceClusters, sourceEp, targetType, targetClusters = [], targetEp = null) {
  const onEp = (sourceClusters || []).filter((c) => c.endpoint_id === Number(sourceEp));
  const commands = uniqueClusters(onEp.filter((c) => c.type === "out"));
  let readings = uniqueClusters(onEp.filter((c) => c.type === "in" && !NOT_REPORTED.has(Number(c.id))));
  if (targetType === "device") {
    const accepts = new Set(
      (targetClusters || []).filter((c) => c.type === "out" && (targetEp == null || c.endpoint_id === Number(targetEp))).map((c) => Number(c.id))
    );
    readings = readings.filter((c) => accepts.has(Number(c.id)));
  }
  const groups = [
    { key: "commands", label: "Commands it sends", clusters: commands },
    { key: "readings", label: "Readings it reports", clusters: readings },
  ];
  // For the coordinator, lead with what the binding is most likely for: a
  // remote's button commands, or the readings of anything that only sends
  // housekeeping (time, updates) such as a plug or sensor.
  const controls = commands.filter((c) => !HOUSEKEEPING_OUT.has(Number(c.id)));
  if (targetType === "coordinator" && !controls.length) groups.reverse();
  return groups.filter((g) => g.clusters.length);
}
