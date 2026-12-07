import { describe, it, expect } from "vitest";
import { bindingUnits, memoryKey, buildBindingReport, randomId } from "../src/binding-share.js";

const b = (src, ep, cl, tgt, tep, extra = {}) => ({ sourceIeee: src, sourceEndpoint: ep, clusterId: cl, isGroup: false, targetIeee: tgt, targetEndpoint: tep, ...extra });
const classify = (x) => (x.clusterId === 0x0402 ? "reporting" : "control");

describe("bindingUnits", () => {
  const list = [
    b("aa", 1, 6, "bb", 1),
    b("aa", 1, 8, "bb", 1),
    b("aa", 1, 6, "cc", 1),
    b("aa", 1, 0x0402, "bb", 1),
    b("aa", 1, 6, "co", 1),
    { sourceIeee: "aa", sourceEndpoint: 2, clusterId: 6, isGroup: true, groupId: 5 },
  ];
  const units = bindingUnits(list, { classify, coordinatorIeee: "co" });
  it("folds clusters per source endpoint and target, leaving out reporting and the coordinator", () => {
    expect(units.map((u) => u.key)).toEqual(["aa|1|bb:1", "aa|1|cc:1", "aa|2|g5"]);
    expect(units[0].clusters).toEqual([6, 8]);
    expect(units[2].mode).toBe("group");
  });
  it("changes the memory key when firmware changes", () => {
    expect(memoryKey(units[0], "1.0.6", "1.0.8")).not.toBe(memoryKey(units[0], "1.1.0", "1.0.8"));
  });
});

describe("buildBindingReport", () => {
  it("records both ends, the two kinds of evidence, and nothing personal", () => {
    const unit = { key: "aa|1|bb:1", mode: "direct", sourceEndpoint: 1, targetEndpoint: 1, clusters: [6, 8] };
    const r = buildBindingReport(
      [
        {
          unit,
          reportId: "0123456789abcdef",
          source: { manufacturer: "SONOFF", model: "ZBM5-3C-80/86", ieee: "aa", name: "Hall" },
          sourceFw: { sw_build_id: "1.0.6", registry_sw_version: "0x00001006" },
          target: { manufacturer: "SONOFF", model: "ZBMINIR2", ieee: "bb" },
          targetFw: { registry_sw_version: "0x00001008" },
          accepted: "accepted",
          works: "yes",
          seen: { presses: 40, followed: 39, missed: 1 },
        },
        { unit: { ...unit, mode: "group", groupId: 3 }, reportId: "fedcba9876543210", source: {}, members: [{ device: { model: "A" } }, { device: { model: "A" } }], accepted: "refused" },
      ],
      { context: { installation_id: "00ff00ff00ff00ff" }, cardVersion: "1.17.0" }
    );
    expect(r.kind).toBe("binding_report");
    expect(r.installation_id).toBe("00ff00ff00ff00ff");
    const [d, g] = r.bindings;
    expect(d.clusters).toEqual(["0x0006", "0x0008"]);
    expect(d.target.model).toBe("ZBMINIR2");
    expect(d.seen).toEqual({ presses: 40, followed: 39, missed: 1 });
    expect(g.accepted).toBe("refused");
    expect(g.works).toBeNull();
    expect(g.target.group_members).toEqual([{ manufacturer: null, model: "A", firmware: { sw_build_id: null, registry_sw_version: null }, count: 2 }]);
    const text = JSON.stringify(r);
    expect(text).not.toMatch(/Hall|"aa"|"bb"|ieee/);
  });
  it("makes 16-hex random ids", () => {
    expect(randomId()).toMatch(/^[0-9a-f]{16}$/);
  });
});
