import { describe, it, expect } from "vitest";
import { createBackend, BACKENDS } from "../src/backends/index.js";
import { ZhaApi } from "../src/api-client.js";

describe("backends (stage 0 of Zigbee2MQTT support)", () => {
  it("the ZHA build uses the ZHA backend", () => {
    const api = createBackend({}, "zha");
    expect(api).toBeInstanceOf(ZhaApi);
    expect(api.system).toBe("zha");
    expect(Object.keys(BACKENDS)).toEqual(["zha"]);
  });
  it("refuses an unknown system", () => {
    expect(() => createBackend({}, "deconz")).toThrow(/Unknown Zigbee system/);
  });
  it("matches Home Assistant registry entries by ZHA identifier", () => {
    const api = createBackend({}, "zha");
    expect(api.registryMatches([["zha", "00:11:22:33:44:55:66:77"]], "00:11:22:33:44:55:66:77")).toBe(true);
    expect(api.registryMatches([["mqtt", "zigbee2mqtt_0x0011223344556677"]], "00:11:22:33:44:55:66:77")).toBe(false);
  });
});
