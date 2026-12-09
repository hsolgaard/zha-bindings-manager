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

import { endpointFromUniqueId, bindingEntry, deviceSetup, quirkOf, answerSummary, contradiction, SHARE_VERSION } from "../src/binding-share.js";

describe("each end's setup (1.18.0)", () => {
  const d = {
    name: "ZB-Utility-Switch-Wall1",
    manufacturer: "SONOFF",
    model: "ZBM5-2C-80/86",
    quirk_applied: true,
    quirk_class: "zhaquirks.sonoff.zbm5.ZBM5",
    entities: [
      { entity_id: "switch.zb_utility_switch_wall1_detach_relay_1" },
      { entity_id: "select.zb_utility_switch_wall1_power_on_behaviour" },
      { entity_id: "switch.zb_utility_switch_wall1_renamed" },
      { entity_id: "number.zb_utility_switch_wall1_level" },
      { entity_id: "light.zb_utility_switch_wall1_spots" },
      { entity_id: "switch.zb_utility_switch_wall1_gone" },
    ],
  };
  const registry = {
    "switch.zb_utility_switch_wall1_detach_relay_1": { entity_category: "config", translation_key: null },
    "select.zb_utility_switch_wall1_power_on_behaviour": { entity_category: "config", translation_key: "start_up_on_off" },
    "switch.zb_utility_switch_wall1_renamed": { entity_category: "config", translation_key: null, name: "Kitchen thing" },
    "number.zb_utility_switch_wall1_level": { entity_category: "config" },
    "light.zb_utility_switch_wall1_spots": { entity_category: null },
    "switch.zb_utility_switch_wall1_gone": { entity_category: "config", translation_key: "x" },
  };
  const states = {
    "switch.zb_utility_switch_wall1_detach_relay_1": { state: "on", attributes: { friendly_name: "ZB-Utility-Switch-Wall1 Detach relay 1" } },
    "select.zb_utility_switch_wall1_power_on_behaviour": { state: "Off", attributes: { friendly_name: "ZB-Utility-Switch-Wall1 Power-on behaviour" } },
    "switch.zb_utility_switch_wall1_renamed": { state: "off", attributes: { friendly_name: "Kitchen thing" } },
    "number.zb_utility_switch_wall1_level": { state: "5" },
    "light.zb_utility_switch_wall1_spots": { state: "on" },
    "switch.zb_utility_switch_wall1_gone": { state: "unavailable" },
  };
  it("records on/off and choice settings, by the integration's names, never the owner's", () => {
    const s = deviceSetup(d, { registry, states });
    expect(s.quirk).toEqual({ name: "ZBM5", builtin: true });
    expect(s.settings).toEqual([
      { key: "detach_relay_1", label: "Detach relay 1", kind: "on_off", value: "on" },
      { key: "start_up_on_off", label: "Power-on behaviour", kind: "choice", value: "Off" },
    ]);
    expect(JSON.stringify(s)).not.toMatch(/Kitchen|Utility/);
  });
  it("tells built-in quirks from custom ones where it can", () => {
    expect(quirkOf({ quirk_applied: false })).toBe(null);
    expect(quirkOf({ quirk_applied: true, quirk_class: "custom_zha_quirks.repenic.RSR03AZG" })).toEqual({ name: "RSR03AZG", builtin: false });
    expect(quirkOf({ quirk_applied: true, quirk_class: "repenic_rs_r03azg:(Repenic Ltd. / RS-R03AZG)" }).builtin).toBe(null);
  });
  it("summarises answers and spots ones that disagree with what was watched", () => {
    const items = [{ mkey: "a" }, { mkey: "b" }, { mkey: "c", accepted: "refused" }];
    expect(answerSummary(items, new Map([["a", "yes"], ["b", "no"]]))).toMatchObject({ yes: 1, no: 1, refused: 1 });
    expect(contradiction({ presses: 164, followed: 164 }, "no")).toMatch(/164 of 164/);
    expect(contradiction({ presses: 26, followed: 0 }, "yes")).toMatch(/only 0 of 26/);
    expect(contradiction({ presses: 3, followed: 3 }, "no")).toBe(null);
    expect(contradiction({ presses: 50, followed: 49 }, "yes")).toBe(null);
    expect(contradiction({ presses: 60, followed: 0 }, "yes", true)).toMatch(/bound to itself/);
    expect(contradiction({ presses: 60, followed: 0 }, "yes")).toMatch(/may not be telling Home Assistant/);
  });
  it("shares a withdrawal and each end's setup", () => {
    const unit = { key: "k", mode: "direct", sourceEndpoint: 2, targetEndpoint: 1, clusters: [6] };
    const e = bindingEntry({ unit, source: d, target: d, accepted: "accepted", works: "withdrawn", reportId: "ab", sourceSetup: { quirk: null, settings: [] } });
    expect(e.withdrawn).toBe(true);
    expect(e.works).toBe(null);
    expect(e.source.settings).toEqual([]);
    expect(e.target.settings).toBeUndefined();
    expect(SHARE_VERSION).toBe(3);
  });
});

describe("settings per endpoint (1.18.2)", () => {
  it("reads the endpoint from a ZHA unique id", () => {
    expect(endpointFromUniqueId("98:32:68:ff:fe:06:8d:86-2-64529-detach_relay")).toBe(2);
    expect(endpointFromUniqueId("98:32:68:ff:fe:06:8d:86-1")).toBe(1);
    expect(endpointFromUniqueId("0x983268fffe068d86_detach_relay_l1_zigbee2mqtt")).toBe(null);
  });
  it("names each relay's setting by the integration's own name, with its endpoint", () => {
    const d = { name: "ZB-Hall-Switch-Wall2", entities: [1, 2, 3].map((n) => ({ entity_id: `switch.hall_detach_${n}` })) };
    const registry = Object.fromEntries([1, 2, 3].map((n) => [`switch.hall_detach_${n}`, { entity_category: "config", translation_key: "detach_relay_id" }]));
    const states = Object.fromEntries([1, 2, 3].map((n) => [`switch.hall_detach_${n}`, { state: n === 3 ? "off" : "on", attributes: {} }]));
    const entries = Object.fromEntries(
      [1, 2, 3].map((n) => [`switch.hall_detach_${n}`, { original_name: `Detach relay ${n}`, translation_key: "detach_relay_id", unique_id: `98:32:68:ff:fe:06:8d:86-${n}-64529-detach_relay`, name: n === 2 ? "My hall thing" : null }])
    );
    const s = deviceSetup(d, { registry, states, entries });
    expect(s.settings).toEqual([
      { key: "detach_relay_id", label: "Detach relay 1", kind: "on_off", value: "on", endpoint: 1 },
      { key: "detach_relay_id", label: "Detach relay 2", kind: "on_off", value: "on", endpoint: 2 },
      { key: "detach_relay_id", label: "Detach relay 3", kind: "on_off", value: "off", endpoint: 3 },
    ]);
    expect(JSON.stringify(s)).not.toMatch(/hall thing|Hall-Switch/i);
  });
});
