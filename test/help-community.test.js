import { describe, it, expect } from "vitest";
import { matchOpportunities, bindingsForMatching, localKey, homeTagOf } from "../src/help-community.js";
import { sameText, sha256Hex, instructionFor } from "../src/help-community.js";
import { createHash } from "node:crypto";

const dev = (ieee, manufacturer, model, name, firmware = []) => ({ ieee, manufacturer, model, name, firmware });
const ORB = dev("aa", "SONOFF", "SNZB-01M", "Bedroom Orb", ["1.1.0"]);
const MINI = dev("bb", "SONOFF", "ZBMINIR2", "Ceiling relay");
const pairOpp = (over = {}) => ({
  id: "pair-direct-sonoff-snzb-01m--sonoff-zbminir2",
  category: "confirm",
  status: "more_needed",
  priority: 60,
  mode: "direct",
  clusters: ["0x0006"],
  source: { key: "sonoff/snzb-01m", model: "SNZB-01M" },
  target: { key: "sonoff/zbminir2", model: "ZBMINIR2" },
  devices: ["sonoff/snzb-01m", "sonoff/zbminir2"],
  ...over,
});

describe("help the community: local matching", () => {
  it("keys devices the way the database does", () => {
    expect(localKey(ORB)).toBe("sonoff/snzb-01m");
  });

  it("an existing binding of the right mode and cluster is the best match", () => {
    const bindings = [{ sourceIeee: "aa", targetIeees: ["bb"], mode: "direct", clusterId: "0x0006" }];
    const m = matchOpportunities([pairOpp()], [ORB, MINI], bindings);
    expect(m).toHaveLength(1);
    expect(m[0].level).toBe("configured");
    expect(m[0].why).toMatch(/Bedroom Orb is bound to Ceiling relay/);
  });

  it("a binding in the other mode or on another cluster only means you own both", () => {
    const group = [{ sourceIeee: "aa", targetIeees: ["bb"], mode: "group", clusterId: 6 }];
    expect(matchOpportunities([pairOpp()], [ORB, MINI], group)[0].level).toBe("own_both");
    const level = [{ sourceIeee: "aa", targetIeees: ["bb"], mode: "direct", clusterId: 8 }];
    expect(matchOpportunities([pairOpp()], [ORB, MINI], level)[0].level).toBe("own_both");
  });

  it("owning only one of the two devices never matches a pair request", () => {
    for (const category of ["confirm", "untried", "mixed", "request"]) {
      expect(matchOpportunities([pairOpp({ category })], [ORB], [])).toHaveLength(0);
      expect(matchOpportunities([pairOpp({ category })], [MINI], [])).toHaveLength(0);
    }
  });

  it("a single-device request from a maker or owner may suit an owner of that device", () => {
    const req = { id: "request-issue-9", category: "request", status: "requested", devices: ["sonoff/snzb-01m"], needs: { devices: ["sonoff/snzb-01m"] } };
    expect(matchOpportunities([req], [ORB], [])[0].level).toBe("may_suit");
  });

  it("firmware requests match only the exact firmware; awaiting-firmware requests never show", () => {
    const fw = { id: "firmware-x", category: "firmware", status: "gap", source: { key: "sonoff/snzb-01m" }, devices: ["sonoff/snzb-01m"], needs: { firmware: "1.1.0" } };
    expect(matchOpportunities([fw], [ORB], [])[0].level).toBe("firmware");
    expect(matchOpportunities([{ ...fw, needs: { firmware: "1.2.0" } }], [ORB], [])).toHaveLength(0);
    expect(matchOpportunities([{ ...fw, status: "awaiting_firmware" }], [ORB], [])).toHaveLength(0);
  });

  it("a pair of the same model needs two of them", () => {
    const same = pairOpp({ id: "same", source: { key: "sonoff/zbminir2", model: "ZBMINIR2" }, target: { key: "sonoff/zbminir2", model: "ZBMINIR2" } });
    expect(matchOpportunities([same], [MINI], [])).toHaveLength(0);
    const m = matchOpportunities([same], [MINI, dev("cc", "SONOFF", "ZBMINIR2", "Lamp")], []);
    expect(m[0].why).toBe("You have Ceiling relay and Lamp.");
  });

  it("skips requests this home already counts towards, by tag or by its own shares", async () => {
    const tag = await homeTagOf("0123456789abcdef");
    expect(tag).toBe(createHash("sha256").update("0123456789abcdef").digest("hex").slice(0, 12));
    const bindings = [{ sourceIeee: "aa", targetIeees: ["bb"], mode: "direct", clusterId: "0x0006" }];
    const o = pairOpp({ evidence: { home_tags: [tag] } });
    expect(matchOpportunities([o], [ORB, MINI], bindings, { homeTag: tag })).toHaveLength(0);
    expect(matchOpportunities([o], [ORB, MINI], bindings, { homeTag: "000000000000" })).toHaveLength(1);
    const shared = new Set(["sonoff/snzb-01m|sonoff/zbminir2|direct"]);
    expect(matchOpportunities([pairOpp()], [ORB, MINI], bindings, { sharedPairs: shared })).toHaveLength(0);
    expect(matchOpportunities([pairOpp({ mode: "group" })], [ORB, MINI], [], { sharedPairs: shared })).toHaveLength(1);
  });

  it("dismissed requests stay hidden", () => {
    expect(matchOpportunities([pairOpp()], [ORB, MINI], [], { dismissed: new Set([pairOpp().id]) })).toHaveLength(0);
  });

  it("group bindings reach the group's members", () => {
    const map = new Map([["aa", [{ sourceIeee: "aa", isGroup: true, groupId: 5, clusterId: "0x0006" }, { sourceIeee: "aa", targetIeee: "cc", clusterId: "0x0006" }]]]);
    const out = bindingsForMatching(map, (g) => (g === 5 ? ["bb"] : []));
    expect(out).toEqual([
      { sourceIeee: "aa", targetIeees: ["bb"], mode: "group", clusterId: "0x0006" },
      { sourceIeee: "aa", targetIeees: ["cc"], mode: "direct", clusterId: "0x0006" },
    ]);
  });
});

describe("sameText", () => {
  it("treats the same words as the same, ignoring case and punctuation", () => {
    expect(sameText("test to be deleted", "Test to be deleted.")).toBe(true);
    expect(sameText("Does it toggle?", "Bind it and press once.")).toBe(false);
    expect(sameText("", "")).toBe(false);
  });
});

describe("home tag without the browser's hashing (Home Assistant over plain http)", () => {
  it("the plain-JavaScript SHA-256 matches Node's, padding edges and non-ASCII included", () => {
    for (const t of ["", "abc", "x".repeat(55), "y".repeat(56), "z".repeat(64), "é€😀".repeat(30), "q".repeat(1000)])
      expect(sha256Hex(t)).toBe(createHash("sha256").update(t).digest("hex"));
  });
  it("gives the database's tag with no crypto.subtle, so a home's own request is skipped", async () => {
    const tag = await homeTagOf("699535ec27245636", undefined);
    expect(tag).toBe("60d7815a6784");
    const opp = {
      id: "pair-direct-sonoff-zbm5-3c-80-86--sonoff-mini-zb2gs-l", category: "confirm", mode: "direct",
      source: { key: "sonoff/zbm5-3c-80-86" }, target: { key: "sonoff/mini-zb2gs-l" },
      needs: { mode: "direct", clusters: ["0x0006"] }, evidence: { homes: 1, home_tags: ["60d7815a6784"] },
      question: "Does ZBM5-3C-80/86 → MINI-ZB2GS-L (direct binding) work in another home?",
      test: "Bind ZBM5-3C-80/86 to MINI-ZB2GS-L with direct binding, press it a few times, and share the result.",
    };
    const devices = [
      { ieee: "aa", name: "ZB-Library-Switch-Wall1", manufacturer: "SONOFF", model: "ZBM5-3C-80/86" },
      { ieee: "bb", name: "ZB-Outside-Light-Garage", manufacturer: "SONOFF", model: "MINI-ZB2GS-L" },
    ];
    const bindings = [{ sourceIeee: "aa", targetIeees: ["bb"], mode: "direct", clusterId: 6 }];
    expect(matchOpportunities([opp], devices, bindings, { homeTag: tag })).toEqual([]);
    // Another home with the same binding is told to check and share it, not to bind it.
    const [m] = matchOpportunities([opp], devices, bindings, { homeTag: "000000000000" });
    expect(m.level).toBe("configured");
    expect(instructionFor(m)).toMatch(/^You already have this binding\. Press ZB-Library-Switch-Wall1/);
    expect(instructionFor(m)).not.toMatch(/^Bind/);
  });
});
