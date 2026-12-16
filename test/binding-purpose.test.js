import { describe, it, expect } from "vitest";
import { purposeOf, noControlFunction } from "../src/binding-purpose.js";
import { bindingEntry } from "../src/binding-share.js";

describe("binding purpose (1.20.1)", () => {
  it("control if any control cluster; technical if only Identify and the like", () => {
    expect(purposeOf([0x0003])).toBe("technical");
    expect(purposeOf(["0x0003", "0x0006"])).toBe("control");
    expect(purposeOf([0x0202])).toBe("control");
    expect(purposeOf([0x0402])).toBe("other");
    expect(noControlFunction([0x0003, 0x0019])).toBe(true);
    expect(noControlFunction([0x0006])).toBe(false);
  });

  it("an Identify-only binding is shared as accepted with no works answer", () => {
    const dev = { manufacturer: "IKEA of Sweden", model: "VINDSTYRKA", ieee: "aa" };
    const item = { unit: { mode: "direct", sourceEndpoint: 1, targetEndpoint: 1, clusters: [0x0003] }, source: dev, sourceFw: {}, target: { ...dev, model: "TS011F", ieee: "bb" }, targetFw: {}, members: [], accepted: "accepted", works: "yes", how: "existing", reportId: "0123456789abcdef" };
    const e = bindingEntry(item);
    expect(e.accepted).toBe("accepted");
    expect(e.works).toBe(null);
    expect(bindingEntry({ ...item, unit: { ...item.unit, clusters: [0x0003, 0x0006] } }).works).toBe("yes");
  });
});
