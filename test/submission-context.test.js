import { describe, it, expect } from "vitest";
import { installationId, localInstallationId, environmentOf, deviceFacts, bindingSummary, updateServerFact, roleOf } from "../src/submission-context.js";
import { buildNetworkReport } from "../src/evidence.js";
import { scansOf } from "../src/capexplorer.js";

const mem = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
};

describe("installationId", () => {
  it("uses the integration's ID when it has one", () => {
    expect(installationId("0123456789abcdef", mem())).toBe("0123456789abcdef");
  });
  it("makes one random ID per browser otherwise, and keeps it", () => {
    const s = mem();
    const a = installationId(null, s);
    expect(a).toMatch(/^[0-9a-f]{16}$/);
    expect(installationId(null, s)).toBe(a);
  });
  it("ignores a malformed ID from the integration", () => {
    expect(installationId("not-an-id", mem())).toMatch(/^[0-9a-f]{16}$/);
  });
});

describe("environmentOf", () => {
  it("names the coordinator and versions, nothing identifying", () => {
    const env = environmentOf({
      hassVersion: "2026.12.0",
      devices: [{ ieee: "aa", device_type: "Coordinator", manufacturer: "SONOFF", model: "Dongle-M" }, { ieee: "bb", device_type: "Router" }],
      firmwareOf: (d) => (d.ieee === "aa" ? "7.4.4" : ""),
      cardVersion: "1.14.0b1",
      integration: { version: "1.14.0b1", radio_type: "ezsp", zigpy_version: "0.80.0" },
    });
    expect(env).toEqual({
      system: "zha",
      ha_version: "2026.12.0",
      zigpy_version: "0.80.0",
      radio_type: "ezsp",
      coordinator: { manufacturer: "SONOFF", model: "Dongle-M", firmware: "7.4.4" },
      card_version: "1.14.0b1",
      integration_version: "1.14.0b1",
    });
  });
});

describe("coordinator firmware", () => {
  it("falls back to what the integration read from zigpy", () => {
    const env = environmentOf({ devices: [{ device_type: "Coordinator", model: "Dongle-M" }], firmwareOf: () => "", integration: { coordinator_firmware: "7.4.4.0 build 0" } });
    expect(env.coordinator.firmware).toBe("7.4.4.0 build 0");
  });
});

describe("deviceFacts", () => {
  it("reads role, power, manufacturer code and quirk name", () => {
    expect(deviceFacts({ device_type: "EndDevice", power_source: "Battery or Unknown", manufacturer_code: 4742, quirk_applied: true, quirk_class: "zhaquirks.sonoff.snzb01m.SonoffOrb" })).toEqual({
      role: "end_device",
      power_source: "battery",
      manufacturer_code: 4742,
      quirk: "SonoffOrb",
    });
    expect(deviceFacts({ device_type: "Router", power_source: "Mains (single phase)" }).quirk).toBe(null);
    expect(roleOf({ device_type: "Coordinator" })).toBe("coordinator");
  });
});

describe("bindingSummary", () => {
  const devices = [
    { ieee: "00:00:00:00:00:00:00:01", device_type: "Coordinator", manufacturer: "X", model: "C" },
    { ieee: "00:00:00:00:00:00:00:02", device_type: "Router", manufacturer: "IKEA", model: "Bulb" },
  ];
  it("counts by target kind and cluster and lists target models, not targets", () => {
    const s = bindingSummary(
      [
        { clusterId: 6, isGroup: false, targetIeee: "00:00:00:00:00:00:00:02" },
        { clusterId: 8, isGroup: false, targetIeee: "00:00:00:00:00:00:00:02" },
        { clusterId: 6, isGroup: true, groupId: 5 },
        { clusterId: 1, isGroup: false, targetIeee: "00:00:00:00:00:00:00:01" },
      ],
      devices
    );
    expect(s).toEqual({
      count: 4,
      to: { device: 2, group: 1, coordinator: 1 },
      clusters: { "0x0006": 2, "0x0008": 1, "0x0001": 1 },
      target_models: [{ manufacturer: "IKEA", model: "Bulb" }],
    });
    expect(JSON.stringify(s)).not.toContain("00:00");
  });
  it("is null when the table hasn't been read", () => {
    expect(bindingSummary(null, devices)).toBe(null);
  });
});

describe("updateServerFact", () => {
  it("says coordinator, another device or not set", () => {
    expect(updateServerFact({ status: "ok", is_coordinator: true })).toBe("coordinator");
    expect(updateServerFact({ status: "ok", is_coordinator: false })).toBe("another_device");
    expect(updateServerFact({ status: "ok", not_set: true })).toBe("not_set");
    expect(updateServerFact({ status: "error" })).toBe(null);
  });
});

describe("network report schema 2", () => {
  it("adds the context and the after-change press counts", () => {
    const res = {
      since: "2026-12-01T00:00:00Z",
      addresses: {},
      pairs: { "00:00:00:00:00:00:00:0a|00:00:00:00:00:00:00:0b|1": { presses: 10, followed: 8, missed: 2, presses_after_change: 3, missed_after_change: 1 } },
      misses: [],
    };
    const devices = [{ ieee: "00:00:00:00:00:00:00:0a", device_type: "EndDevice" }, { ieee: "00:00:00:00:00:00:00:0b", device_type: "Router" }];
    const r = buildNetworkReport(res, devices, { context: { installation_id: "0123456789abcdef", environment: { system: "zha" } }, nowMs: Date.parse("2026-12-04T00:00:00Z") });
    expect(r.schema).toBe(2);
    expect(r.installation_id).toBe("0123456789abcdef");
    expect(r.pairs[0]).toMatchObject({ presses: 10, presses_after_change: 3, missed_after_change: 1 });
  });
});

describe("scansOf", () => {
  it("counts the busiest endpoint per firmware, not every endpoint", () => {
    const e = (endpoint, firmware, scan_count) => ({ endpoint, firmware, scan_count });
    expect(scansOf([e(1, "a", 2), e(2, "a", 2), e(3, "a", 2), e(4, "a", 2)])).toBe(2);
    expect(scansOf([e(1, "a", 2), e(1, "b", 1)])).toBe(3);
  });
});

describe("localInstallationId (1.20.3)", () => {
  it("returns this browser's own ID if it has one, and never makes one", () => {
    const st = mem();
    expect(localInstallationId(st)).toBe(null);
    expect(st.getItem("zha-bindings-manager:installation-id")).toBe(null);
    const made = installationId(null, st);
    expect(localInstallationId(st)).toBe(made);
  });
});
