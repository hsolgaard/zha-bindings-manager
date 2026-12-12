import { describe, it, expect } from "vitest";
import { inflateSync } from "fflate";
import { issueRequest, encodeRecord, shareSummary, shareReviewHtml, URL_LIMIT } from "../src/share-payload.js";

const decode = (b64) => {
  const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(new TextDecoder().decode(inflateSync(Uint8Array.from(bin, (c) => c.charCodeAt(0)))));
};
const bodyOf = (url) => decodeURIComponent(new URL(url).searchParams.get("body"));

const network = (n) => ({
  kind: "network_report",
  schema: 2,
  installation_id: "a1b2c3d4e5f60718",
  environment: { system: "zha", ha_version: "2026.12.2", coordinator: { model: "Dongle-M" } },
  period: { days: 3.5 },
  network: { devices: n, routers: Math.floor(n / 2), end_devices: n - Math.floor(n / 2) },
  devices: Array.from({ length: n }, (_, i) => ({
    id: `d${i + 1}`, manufacturer: "SONOFF", model: i % 3 ? "ZBMINIR2" : "SNZB-01M", firmware: "0x00001100",
    power: i % 2 ? "mains" : "battery", role: i % 2 ? "router" : "end_device", address_changes: i % 30 === 0 ? 1 : 0,
    changes: i % 30 === 0 ? [{ after_hours: 12.5, seen: "joined" }] : [],
  })),
  pairs: [{ remote: "d1", light: "d2", presses: 10, followed: 9, missed: 1 }],
  misses: [{ remote: "d1", light: "d2", hours_since_last_ok: 4, address_changed_since_last_ok: false, binding_in_last_read: true }],
});

describe("share payload (1.19.0)", () => {
  it("keeps plain JSON when it fits", () => {
    const rec = network(2);
    const req = issueRequest({ title: "[Network Report] 2 devices", labels: "network-report", record: rec });
    expect(req.encoded).toBe(false);
    expect(req.tooLong).toBe(false);
    expect(bodyOf(req.url)).toContain("```json\n" + JSON.stringify(rec));
  });

  it("compresses a big report into the link, and it decodes to exactly the record", () => {
    const rec = network(111);
    expect(`?body=${encodeURIComponent(JSON.stringify(rec))}`.length).toBeGreaterThan(URL_LIMIT);
    const req = issueRequest({ title: "[Network Report] 111 devices", labels: "network-report", record: rec });
    expect(req.encoded).toBe(true);
    expect(req.tooLong).toBe(false);
    expect(req.url.length).toBeLessThanOrEqual(URL_LIMIT);
    const body = bodyOf(req.url);
    const block = body.match(/```zcd-deflate\n([A-Za-z0-9_-]+)\n```/);
    expect(block).not.toBeNull();
    expect(decode(block[1])).toEqual(rec);
    // The summary is in the issue as text, above the block.
    expect(body).toContain("111 devices");
    expect(body).toContain("Never included:");
    expect(body).toContain("https://zigbee.solgaard.uk/check.html");
    expect(req.pretty).toBe("```json\n" + JSON.stringify(rec, null, 2) + "\n```");
  });

  it("falls back to copy and paste when even compressed it's too long", () => {
    const rec = { kind: "network_report", devices: [], junk: Array.from({ length: 4000 }, () => Math.random().toString(36)) };
    const req = issueRequest({ title: "t", record: rec });
    expect(req.tooLong).toBe(true);
    expect(bodyOf(req.url)).toContain("Paste the copied JSON below this line");
    expect(req.body).toContain("```json");
  });

  it("encodes with base64url and no padding", () => {
    expect(encodeRecord({ a: "?".repeat(50) })).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("summarises a network report from its own data", () => {
    const s = shareSummary(network(10));
    expect(s.items[0]).toMatch(/^10 devices \(5 routers, 5 end devices\)/);
    expect(s.items.join(" ")).toMatch(/1 device with address changes/);
    expect(s.items.join(" ")).toMatch(/installation ID/);
    expect(s.never).toMatch(/IEEE or network addresses/);
  });

  it("summarises a binding report", () => {
    const s = shareSummary({
      kind: "binding_report",
      bindings: [
        { works: "yes", source: { quirk: "X", settings: [] } },
        { works: "no", seen: { presses: 3, followed: 1, missed: 2 } },
        { works: null, withdrawn: true },
      ],
    });
    expect(s.items[0]).toMatch(/^3 bindings/);
    expect(s.items[1]).toBe("Your answers on whether they work: 1 work, 1 don't work, 1 to remove.");
    expect(s.items.join(" ")).toMatch(/quirk/);
    expect(s.items.join(" ")).toMatch(/Press counts/);
  });

  it("summarises a scan", () => {
    const s = shareSummary({
      manufacturer: "SONOFF", model: "SNZB-01M", identity: { sw_build_id: "1.0.5" },
      endpoints: [{ scanned: true }, { scanned: false }], device: { role: "end_device" }, observed: { bindings: { count: 4 } },
    });
    expect(s.items[0]).toBe("SONOFF SNZB-01M, firmware 1.0.5.");
    expect(s.items[1]).toMatch(/^2 endpoints: 1 with the commands checked/);
    expect(s.items.join(" ")).toMatch(/4 bindings/);
  });

  it("review explains the compression only when it's used", () => {
    const big = issueRequest({ title: "t", record: network(111) });
    const small = issueRequest({ title: "t", record: network(2) });
    expect(shareReviewHtml(big)).toContain("compressed before it's sent");
    expect(shareReviewHtml(small)).not.toContain("compressed");
    expect(shareReviewHtml(small)).toContain("Show full data");
    expect(shareReviewHtml(small)).toContain("share-full-copy");
  });
});
