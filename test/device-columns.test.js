import { describe, it, expect } from "vitest";
import {
  DEVICE_COLUMNS,
  defaultColumns,
  normaliseColumns,
  visibleColumns,
  availableColumns,
  setColumnShown,
  moveColumn,
  moveColumnBefore,
  isDefaultColumns,
  roleText,
  quirkText,
  lastSeenMs,
  hex4,
} from "../src/device-columns.js";

const ids = (cols) => cols.map((c) => c.id);

describe("Devices tab columns", () => {
  it("shows today's columns by default, in today's order", () => {
    expect(ids(visibleColumns(null, { ota: true }))).toEqual(["name", "type", "manufacturer", "model", "area", "power", "bindings", "lastScan", "ota", "update"]);
    expect(ids(visibleColumns(null, {}))).not.toContain("ota");
  });

  it("only offers columns whose data is there", () => {
    const offered = ids(availableColumns(null, {}));
    expect(offered).not.toContain("lost");
    expect(offered).not.toContain("parent");
    expect(ids(availableColumns(null, { watch: true, mesh: true }))).toEqual(expect.arrayContaining(["lost", "watch", "parent"]));
  });

  it("shows, hides and reorders, and Name always stays first", () => {
    let l = setColumnShown(null, "firmware", true);
    expect(ids(visibleColumns(l))).toContain("firmware");
    l = setColumnShown(l, "name", false);
    expect(ids(visibleColumns(l))[0]).toBe("name");
    l = moveColumn(l, "type", -1);
    expect(normaliseColumns(l).order.slice(0, 2)).toEqual(["name", "type"]);
    l = moveColumn(l, "manufacturer", -1);
    expect(normaliseColumns(l).order.slice(0, 3)).toEqual(["name", "manufacturer", "type"]);
    l = moveColumnBefore(l, "firmware", "manufacturer");
    expect(normaliseColumns(l).order.slice(0, 3)).toEqual(["name", "firmware", "manufacturer"]);
    l = moveColumnBefore(l, "name", null);
    expect(normaliseColumns(l).order[0]).toBe("name");
  });

  it("keeps an older saved choice working when columns are added", () => {
    const saved = { order: ["name", "model", "type", "area"], hidden: ["type"] };
    const l = normaliseColumns(saved);
    expect(l.order.slice(0, 3)).toEqual(["name", "model", "type"]);
    expect(l.order).toHaveLength(DEVICE_COLUMNS.length);
    expect(l.hidden).toContain("type");
    expect(l.hidden).toContain("firmware"); // new columns come in hidden when hidden by default
    expect(l.hidden).not.toContain("bindings");
  });

  it("ignores rubbish in a saved choice", () => {
    expect(normaliseColumns({ order: ["nope", 5, "model", "model"], hidden: ["name", "x"] }).order.filter((x) => x === "model")).toHaveLength(1);
    expect(normaliseColumns("junk")).toEqual(defaultColumns());
    expect(normaliseColumns({ order: ["model"], hidden: ["name"] }).hidden).not.toContain("name");
  });

  it("knows when it's back to the default", () => {
    expect(isDefaultColumns(null)).toBe(true);
    expect(isDefaultColumns(setColumnShown(null, "lqi", true))).toBe(false);
  });

  it("formats cells", () => {
    expect(roleText("EndDevice")).toBe("End device");
    expect(quirkText({ quirk_applied: false }).text).toBe("None");
    expect(quirkText({ quirk_applied: true, quirk_class: "zhaquirks.sonoff.zbm5.ZBM5Switch" })).toEqual({ text: "ZBM5Switch", title: "zhaquirks.sonoff.zbm5.ZBM5Switch" });
    expect(quirkText({ quirk_applied: true, quirk_class: "zigpy.quirks.v2.CustomDeviceV2", quirk_id: "sonoff.zbminir2" }).text).toBe("zbminir2 (v2)");
    // How ZHA really reports them (Hans's network, 1.13.0)
    expect(quirkText({ quirk_applied: true, quirk_class: "zbm5:(SONOFF / ZBM5-1C-80/86)" }).text).toBe("zbm5 (v2)");
    expect(quirkText({ quirk_applied: true, quirk_class: "twobtnremote:IkeaRodretRemote2BtnNew" }).text).toBe("IkeaRodretRemote2BtnNew");
    expect(quirkText({ quirk_applied: true, quirk_class: "rs_r03azg:(Repenic Ltd. / RS-R03AZG)" }).text).toBe("rs_r03azg (v2)");
    expect(quirkText({}).text).toBe("—");
    expect(lastSeenMs("2026-11-28T10:00:00Z")).toBe(Date.parse("2026-11-28T10:00:00Z"));
    expect(lastSeenMs(1700000000)).toBe(1700000000000);
    expect(lastSeenMs("nonsense")).toBeNull();
    expect(hex4(0x1a2)).toBe("0x01a2");
    expect(hex4(undefined)).toBe("—");
  });
});

describe("Update column (1.16.0)", () => {
  it("appears for someone with an older saved choice, shown, after OTA server", () => {
    const saved = { order: ["name", "model", "ota", "firmware"], hidden: ["firmware"] };
    const v = ids(visibleColumns(normaliseColumns(saved), { ota: true }));
    expect(v.indexOf("update")).toBe(v.indexOf("ota") + 1);
  });
});
