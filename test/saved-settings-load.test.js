import { describe, it, expect } from "vitest";
import fs from "fs";

// Every saved setting the card reloads when the storage mode changes must
// also load when the page opens. The Devices tab's columns didn't (1.13.0
// to 1.16.0): chosen columns were saved, but gone after a refresh.
const src = fs.readFileSync(new URL("../src/card.js", import.meta.url), "utf8");
const block = (start) => {
  const i = src.indexOf(start);
  const j = src.indexOf("this._render();", i);
  return new Set([...src.slice(i, j).matchAll(/await this\.(_load\w+)\(\)/g)].map((m) => m[1]));
};

describe("saved settings load on page open", () => {
  it("loads everything a storage switch reloads", () => {
    const onOpen = block("  async _loadAll() {");
    const onSwitch = block("same set of loads as _loadAll");
    expect(onSwitch.size).toBeGreaterThan(5);
    const missing = [...onSwitch].filter((n) => !onOpen.has(n));
    expect(missing).toEqual([]);
  });
});
