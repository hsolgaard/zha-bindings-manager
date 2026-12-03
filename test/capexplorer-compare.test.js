import { describe, it, expect } from "vitest";
import {
  diffFirmware,
  firmwareDependentCapabilities,
  groupCapabilitiesByOutcome,
  capabilityRowKey,
  readableName,
} from "../src/capexplorer.js";

// The real ZBMINIR2 case: the 1.0.8 scan (card 0.20.1) recorded raw zigpy
// names, the 1.1.0 scan readable ones, for the same commands.
const fw108 = {
  manufacturer: "SONOFF",
  model: "ZBMINIR2",
  firmware: "1.0.8",
  in_clusters: ["0x0000", "0x0004"],
  out_clusters: [],
  clusters: {
    "0x0000": { name: "Basic", commands_received: [{ id: 0, name: "reset_fact_default", present: true }], attributes_confirmed: [{ id: 0, name: "zcl_version" }] },
    "0x0004": {
      name: "Groups",
      commands_received: [
        { id: 0, name: "add", present: true },
        { id: 1, name: "view", present: true },
      ],
    },
  },
};
const fw110 = {
  ...fw108,
  firmware: "1.1.0",
  clusters: {
    "0x0000": { name: "Basic", commands_received: [{ id: 0, name: "Reset to factory defaults", present: true }], attributes_confirmed: [{ id: 0, name: "zcl_version" }] },
    "0x0004": {
      name: "Groups",
      commands_received: [
        { id: 0, name: "Add to group", present: true },
        { id: 1, name: "View group", present: true },
        { id: 2, name: "Get group membership", present: true },
      ],
    },
  },
};

describe("firmware comparison matches commands by number, not name", () => {
  it("the same commands under old and new names aren't new", () => {
    const diff = diffFirmware(fw108, fw110);
    const added = diff.flatMap((r) => r.addedCommands);
    expect(added).toEqual(["Get group membership"]);
    expect(diff.flatMap((r) => r.removedCommands)).toEqual([]);
  });

  it("a genuinely removed command is still reported, by its readable name", () => {
    const diff = diffFirmware(fw110, fw108);
    expect(diff.flatMap((r) => r.removedCommands)).toEqual(["Get group membership"]);
  });

  it("firmware-dependent capabilities ignore renamed commands", () => {
    expect([...firmwareDependentCapabilities([fw108, fw110])]).toEqual(["Get group membership"]);
  });

  it("capability groups list each command once, by its readable name", () => {
    const groups = groupCapabilitiesByOutcome([fw108, fw110]);
    const g = groups.find((x) => x.clusterId === "0x0004");
    expect(g.items.map((i) => i.name)).toEqual(["Add to group", "Get group membership", "View group"]);
    expect(g.items.find((i) => i.name === "Get group membership").firmwareDependent).toBe(true);
    expect(g.items.find((i) => i.name === "Add to group").firmwareDependent).toBe(false);
  });

  it("keys and names", () => {
    expect(capabilityRowKey("0x0004", { id: 0, name: "add" })).toBe("0x0004#0");
    expect(capabilityRowKey("0x0004", { name: "Add" })).toBe("0x0004:add");
    expect(readableName("add", "Add to group")).toBe("Add to group");
    expect(readableName("Add to group", "add")).toBe("Add to group");
  });
});

describe("firmware-dependent means the same endpoint on different firmware", () => {
  it("different endpoints on one firmware aren't a firmware difference", () => {
    const ep1 = { ...fw110, endpoint: 1 };
    const ep2 = { ...fw110, endpoint: 2, clusters: { "0x0006": { name: "On/Off", commands_received: [{ id: 1, name: "On", present: true }] } } };
    expect([...firmwareDependentCapabilities([ep1, ep2])]).toEqual([]);
  });
  it("the same endpoint on two firmware versions is", () => {
    expect([...firmwareDependentCapabilities([{ ...fw108, endpoint: 1 }, { ...fw110, endpoint: 1 }])]).toEqual(["Get group membership"]);
  });
});
