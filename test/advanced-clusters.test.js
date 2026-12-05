import { describe, it, expect } from "vitest";
import { bindableClusterGroups } from "../src/advanced-clusters.js";

const ids = (groups) => groups.map((g) => [g.key, g.clusters.map((c) => c.id)]);

// A smart plug's endpoint 1 (the S60ZBTPG on the Zigbee2MQTT test network).
const PLUG = [0, 3, 4, 5, 6, 0x0702, 0x0b04, 0x0b05, 0xfc11].map((id) => ({ id, type: "in", endpoint_id: 1 }))
  .concat([0x000a, 0x0019].map((id) => ({ id, type: "out", endpoint_id: 1 })));
// A remote: commands out, battery in.
const REMOTE = [{ id: 6, type: "out", endpoint_id: 1 }, { id: 8, type: "out", endpoint_id: 1 }, { id: 1, type: "in", endpoint_id: 1 }, { id: 0, type: "in", endpoint_id: 1 }];

describe("Advanced tab cluster list", () => {
  it("offers a plug's readings first when binding to the coordinator", () => {
    expect(ids(bindableClusterGroups(PLUG, 1, "coordinator"))).toEqual([
      ["readings", [6, 0x0702, 0x0b04, 0x0b05, 0xfc11]],
      ["commands", [0x000a, 0x0019]],
    ]);
  });
  it("offers a remote's commands first, then its battery reading, for the coordinator", () => {
    expect(ids(bindableClusterGroups(REMOTE, 1, "coordinator"))).toEqual([
      ["commands", [6, 8]],
      ["readings", [1]],
    ]);
  });
  it("offers readings to a device only when that device takes them", () => {
    const thermostat = [{ id: 0x0402, type: "out", endpoint_id: 1 }];
    const sensor = [{ id: 0x0402, type: "in", endpoint_id: 1 }, { id: 1, type: "in", endpoint_id: 1 }];
    expect(ids(bindableClusterGroups(sensor, 1, "device", thermostat, 1))).toEqual([["readings", [0x0402]]]);
    expect(ids(bindableClusterGroups(REMOTE, 1, "device", [{ id: 6, type: "in", endpoint_id: 1 }], 1))).toEqual([["commands", [6, 8]]]);
  });
});
