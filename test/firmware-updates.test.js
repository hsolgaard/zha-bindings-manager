import { describe, it, expect } from "vitest";
import fs from "fs";
import {
  dbCoverage,
  fileVersionInt,
  updateInfo,
  versionPairs,
  entriesForVersion,
  compareFirmware,
  issueFindings,
  assessUpdate,
  updateTag,
  changesBetween,
  findingsHtml,
} from "../src/firmware-updates.js";

const fx = (n) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${n}`, import.meta.url)));
const entries = fx("fw-zbm5-3c-entries.json");
const doc = fx("fw-zbm5-3c-device.json");
const issues = fx("fw-zbm5-3c-issues.json");
const KEY = "sonoff/zbm5-3c-80-86";

describe("fileVersionInt", () => {
  it("reads numbers, hex and decimal strings, and nothing else", () => {
    expect(fileVersionInt(4102)).toBe(4102);
    expect(fileVersionInt("0x00001006")).toBe(0x1006);
    expect(fileVersionInt("4102")).toBe(4102);
    expect(fileVersionInt("1.0.6")).toBeNull();
    expect(fileVersionInt("v2")).toBeNull();
    expect(fileVersionInt(null)).toBeNull();
    expect(fileVersionInt(-1)).toBeNull();
  });
});

describe("updateInfo", () => {
  const hass = {
    entities: { "update.sw_firmware": { device_id: "dev1" }, "light.x": { device_id: "dev1" } },
    states: {
      "update.sw_firmware": {
        state: "on",
        attributes: { installed_version: "0x00001006", latest_version: "0x00001100", release_url: "https://x" },
      },
    },
  };
  it("finds the device's update entity", () => {
    const i = updateInfo(hass, "dev1");
    expect(i.available).toBe(true);
    expect(i.installedInt).toBe(0x1006);
    expect(i.latestInt).toBe(0x1100);
    expect(i.releaseUrl).toBe("https://x");
  });
  it("says nothing for a device without one", () => {
    expect(updateInfo(hass, "dev2")).toBeNull();
  });
  it("isn't available when the entity is off", () => {
    const h = { ...hass, states: { "update.sw_firmware": { ...hass.states["update.sw_firmware"], state: "off" } } };
    expect(updateInfo(h, "dev1").available).toBe(false);
  });
});

describe("version matching", () => {
  const pairs = versionPairs(doc);
  it("pairs build names with file versions only from scans that recorded both", () => {
    expect([...pairs.get(0x1006)]).toEqual(["1.0.6"]);
    expect([...pairs.get(0x1100)]).toEqual(["1.1.0"]);
  });
  it("finds entries by number through the pairs, and nothing for an unknown version", () => {
    expect(entriesForVersion(entries, 0x1100, pairs).map((e) => e.endpoint).sort()).toEqual([1, 2, 242, 3]);
    expect(entriesForVersion(entries, 0x1200, pairs)).toEqual([]);
    expect(entriesForVersion(entries, 0x1100, new Map())).toEqual([]);
  });
});

describe("compareFirmware", () => {
  const pairs = versionPairs(doc);
  const from = entriesForVersion(entries, 0x1006, pairs);
  const to = entriesForVersion(entries, 0x1100, pairs);
  const texts = compareFirmware(from, to).map((f) => f.text);
  it("finds the ZBM5-3C 1.1.0 changes, merged across endpoints", () => {
    expect(texts).toContain("Can switch itself off after a set time (every endpoint)");
    expect(texts).toContain("Adds the maker's own settings (cluster 0xfc11) (endpoints 2 and 3)");
    expect(texts.some((t) => t.startsWith("On/Off: 2 new settings") && t.includes("on time, off wait time"))).toBe(true);
    expect(texts.some((t) => t.startsWith("No longer acts as a firmware update server"))).toBe(true);
  });
  it("ignores Green Power", () => {
    expect(texts.join(" ")).not.toMatch(/0x0021|242/);
  });
  it("doesn't claim a new command when the older version's commands weren't checked", () => {
    const old = JSON.parse(JSON.stringify(from));
    for (const e of old) if (e.clusters["0x0006"]) e.clusters["0x0006"].commands_received_scan_count = 0;
    const t = compareFirmware(old, to).map((f) => f.text);
    expect(t.some((x) => x.includes("switch itself off"))).toBe(false);
  });
  it("doesn't claim new settings when the older version's weren't read", () => {
    const old = JSON.parse(JSON.stringify(from));
    for (const e of old) if (e.clusters["0x0006"]) e.clusters["0x0006"].attributes_confirmed = [];
    const t = compareFirmware(old, to).map((f) => f.text);
    expect(t.some((x) => x.startsWith("On/Off:"))).toBe(false);
  });
  it("reports a new whole cluster and a lost one", () => {
    const a = [{ endpoint: 1, in_clusters: ["0x0006"], out_clusters: [], clusters: {} }];
    const b = [{ endpoint: 1, in_clusters: ["0x0006", "0x0005"], out_clusters: ["0x0008"], clusters: {} }];
    expect(compareFirmware(a, b).map((f) => f.text)).toEqual(["Supports scenes", "Can dim other devices directly"]);
    expect(compareFirmware(b, a).every((f) => f.bad)).toBe(true);
  });
  it("needs both versions", () => {
    expect(compareFirmware([], to)).toEqual([]);
  });
});

describe("issueFindings", () => {
  const pairs = versionPairs(doc);
  it("says the update fixes the update-server problem", () => {
    const f = issueFindings(issues, KEY, 0x1006, 0x1100, pairs);
    expect(f).toHaveLength(1);
    expect(f[0].change).toBe("fixed");
  });
  it("needs the pairs to match dotted names", () => {
    expect(issueFindings(issues, KEY, 0x1006, 0x1100, new Map())).toEqual([]);
  });
});

describe("assessUpdate", () => {
  const pairs = versionPairs(doc);
  const info = { available: true, installedInt: 0x1006, latestInt: 0x1100 };
  it("puts the fix first and doesn't repeat it as a lost cluster", () => {
    const a = assessUpdate({ info, entries, pairs, knownIssues: issues, key: KEY });
    expect(a.status).toBe("findings");
    expect(a.findings[0].kind).toBe("issue");
    expect(a.findings.some((f) => f.cluster === "0x0019")).toBe(false);
    expect(updateTag(a).level).toBe("good");
  });
  it("asks for a scan when nobody has shared the offered version", () => {
    const a = assessUpdate({ info: { ...info, latestInt: 0x1200 }, entries, pairs, knownIssues: issues, key: KEY });
    expect(a.status).toBe("unknown-new");
    expect(updateTag(a).text).toBe("New version not shared yet");
  });
  it("won't guess when a version can't be read as a number", () => {
    const a = assessUpdate({ info: { ...info, latestInt: null }, entries, pairs, key: KEY });
    expect(a.status).toBe("unmatched");
  });
  it("says nothing when there's no update", () => {
    expect(assessUpdate({ info: { available: false }, entries, pairs })).toBeNull();
  });
});

describe("changesBetween (website)", () => {
  it("compares two versions by the names scans recorded", () => {
    const ki = issues.devices[KEY].issues;
    const f = changesBetween(entries, ki, "1.0.6", "1.1.0");
    expect(f[0].change).toBe("fixed");
    expect(f.map((x) => x.text)).toContain("Can switch itself off after a set time (every endpoint)");
    expect(f.some((x) => x.cluster === "0x0019")).toBe(false);
  });
});

describe("technical details", () => {
  const pairs = versionPairs(doc);
  const f = compareFirmware(entriesForVersion(entries, 0x1006, pairs), entriesForVersion(entries, 0x1100, pairs));
  it("keeps named changes plain and folds number-only ones away", () => {
    const plain = f.filter((x) => !x.technical).map((x) => x.text);
    const tech = f.filter((x) => x.technical).map((x) => x.text);
    expect(plain).toContain("Maker's own settings: 1 new setting or reading (detach relay action event) (endpoint 1)");
    expect(tech).toContain("Maker's own settings: 1 new setting or reading (setting 0x002b) (endpoint 1)");
    expect(tech.some((t) => t.includes("cluster 0xfc11"))).toBe(true);
  });
  it("counts only plain changes in the tag, and renders the rest under Details", () => {
    const a = assessUpdate({ info: { available: true, installedInt: 0x1006, latestInt: 0x1100 }, entries, pairs, knownIssues: issues, key: KEY });
    expect(updateTag(a).text).toBe("4 improvements");
    const html = findingsHtml(a.findings, (x) => x);
    expect(html).toContain("<details class=\"fw-tech\"><summary>Technical details (2)</summary>");
  });
});

import { z2mChanges, z2mHtml } from "../src/firmware-updates.js";
describe("Zigbee2MQTT says", () => {
  const f = (kind, id, label) => ({ kind, id, label, endpoints: [] });
  const doc = {
    source_version: "26.140.0",
    models: {
      [KEY]: {
        versions: ["1.0.4", "1.0.6", "1.1.0"],
        changes: [{ from: "1.0.6", to: "1.1.0", added: [f("action", "double_click", "double press"), f("setting", "single_press_only", "Single press only")], removed: [] }],
        newer: null,
      },
      "x/y": { versions: ["1.0.6"], changes: [], newer: { from: "1.0.6", added: [f("action", "long_press", "long press")], removed: [] } },
    },
  };
  it("covers the steps between two versions", () => {
    expect(z2mChanges(doc, KEY, "1.0.4", "1.1.0").added).toHaveLength(2);
    expect(z2mChanges(doc, KEY, "1.1.0", "1.1.0")).toBeNull();
    expect(z2mChanges(doc, KEY, "0x00001006", "1.1.0")).toBeNull();
  });
  it("uses what's offered beyond the scans when the new version has no name", () => {
    const z = z2mChanges(doc, "x/y", "1.0.6", null);
    expect(z.newer).toBe(true);
    expect(z2mHtml(z, (s) => s)).toContain("Not confirmed by an owner yet");
    expect(z2mHtml(z, (s) => s)).toContain("they need Home Assistant");
  });
});

import { withPairs, allNamesPaired, assessInstalled, installedTag } from "../src/firmware-updates.js";
describe("up to date, and versions that can't be matched", () => {
  const pairs = versionPairs(doc);
  it("says when the installed version isn't in the database, or can't be matched", () => {
    expect(assessInstalled({ info: { installedInt: 0x1100 }, entries, pairs }).status).toBe("in-db");
    const missing = assessInstalled({ info: { installedInt: 0x1200 }, entries, pairs });
    expect(missing.status).toBe("not-shared");
    expect(installedTag(missing).text).toBe("Up to date · this version not shared yet");
    expect(assessInstalled({ info: { installedInt: 0x1200 }, entries, pairs: new Map() }).status).toBe("unmatched");
    expect(installedTag(assessInstalled({ info: { installedInt: 1 }, entries: [], pairs })).text).toBe("Up to date · model not shared yet");
  });
  it("won't say nobody shared the offered version when names can't be matched", () => {
    const a = assessUpdate({ info: { available: true, installedInt: 0x1006, latestInt: 0x1200 }, entries, pairs: new Map(), key: KEY });
    expect(a.status).toBe("unmatched");
    expect(allNamesPaired(entries, pairs)).toBe(true);
  });
  it("adds pairs this network's own scans recorded", () => {
    const p = withPairs(new Map(), [[0x1100, "1.1.0"]]);
    expect(assessInstalled({ info: { installedInt: 0x1100 }, entries, pairs: p }).name).toBe("1.1.0");
  });
});

describe("up to date when versions can't be matched", () => {
  it("doesn't ask the owner to share a version the database may already have", () => {
    expect(installedTag({ status: "unmatched" })).toEqual({ text: "Up to date", level: "plain" });
  });
});

import { formatName, formatPairs, firmwareLabel } from "../src/firmware-updates.js";

describe("a maker's learned numbering", () => {
  const formats = { sonoff: { format: "nibble.nibble.byte", pairs: 8, models: 5 } };
  it("names a version from its number, only for that maker", () => {
    expect(formatName(formats, "SONOFF", 0x1100)).toBe("1.1.0");
    expect(formatName(formats, "SONOFF", 0x1008)).toBe("1.0.8");
    expect(formatName(formats, "IKEA of Sweden", 0x1100)).toBe(null);
    expect(formatName(null, "SONOFF", 0x1100)).toBe(null);
  });
  it("only fills in versions no scan has paired", () => {
    const pairs = new Map([[0x1100, new Set(["1.1.0b"])]]);
    expect(formatPairs(formats, "SONOFF", [0x1100, 0x1006, null], pairs)).toEqual([[0x1006, "1.0.6"]]);
  });
  it("labels a version: a scan's name first, then the numbering, else as it is", () => {
    expect(firmwareLabel("0x00001100", { pairs: new Map([[0x1100, new Set(["1.1.0"])]]), formats, manufacturer: "SONOFF" }).title).toMatch(/A scan recorded/);
    const read = firmwareLabel("0x00001100", { formats, manufacturer: "SONOFF" });
    expect(read.text).toBe("1.1.0 (0x00001100)");
    expect(read.title).toMatch(/Read from the number: 8 scans/);
    expect(firmwareLabel("0x23086631", { formats, manufacturer: "IKEA of Sweden" }).text).toBe("0x23086631");
    expect(firmwareLabel("1.0.7", { formats, manufacturer: "SONOFF" }).text).toBe("1.0.7");
  });
});

describe("dbCoverage (1.18.5)", () => {
  const entries = [{ firmware: "1.0.8" }, { firmware: "1.0.1" }, { firmware: "1.1.0" }];
  it("no entries is a model the database doesn't have", () => {
    expect(dbCoverage({ installedInt: 0x1100, entries: [], pairs: new Map() }).status).toBe("no-model");
  });
  it("a named version the database lists is in it, even when other names can't be matched", () => {
    const pairs = new Map([[0x1100, new Set(["1.1.0"])]]);
    expect(dbCoverage({ installedInt: 0x1100, entries, pairs })).toEqual({ status: "in-db", name: "1.1.0" });
  });
  it("a named version the database doesn't list hasn't been shared", () => {
    const pairs = new Map([[0x1102, new Set(["1.1.2"])]]);
    expect(dbCoverage({ installedInt: 0x1102, entries, pairs })).toEqual({ status: "not-shared", name: "1.1.2" });
  });
  it("an unnamed version stays unknown while other names can't be matched", () => {
    expect(dbCoverage({ installedInt: 0x1102, entries, pairs: new Map() }).status).toBe("unmatched");
  });
  it("an unnamed version is missing when every database name is paired", () => {
    const pairs = new Map([[0x1008, new Set(["1.0.8"])], [0x1001, new Set(["1.0.1"])], [0x1100, new Set(["1.1.0"])]]);
    expect(dbCoverage({ installedInt: 0x1102, entries, pairs }).status).toBe("not-shared");
  });
  it("no installed version can't be judged", () => {
    expect(dbCoverage({ installedInt: null, entries, pairs: new Map() }).status).toBe("unmatched");
  });
});
