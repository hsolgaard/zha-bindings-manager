import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createBackend, BACKENDS } from "../src/backends/index.js";
import { Z2mApi, z2mToIeee, ieeeToZ2m, clustersFromZ2m, bindingFromZdo, ReadOnlyError } from "../src/backends/z2m.js";

// bridge/devices from a test network (coordinator plus a SONOFF S60ZBTPG
// plug), addresses changed.
const DEVICES = JSON.parse(readFileSync(new URL("./fixtures/z2m-bridge-devices.json", import.meta.url)));
const PLUG = "a4:c1:38:00:00:00:00:02";
const COORD = "00:12:4b:00:00:00:00:01";

// The plug's binding table as Zigbee2MQTT returned it, two pages.
const PAGES = {
  0: [0, { bindingTableEntries: 3, startIndex: 0, entryList: [
    { sourceEui64: "0xa4c1380000000002", sourceEndpoint: 1, clusterId: 6, destAddrMode: 3, dest: "0x00124b0000000001", destEndpoint: 1 },
    { sourceEui64: "0xa4c1380000000002", sourceEndpoint: 1, clusterId: 64529, destAddrMode: 3, dest: "0x00124b0000000001", destEndpoint: 1 },
  ] }],
  2: [0, { bindingTableEntries: 3, startIndex: 2, entryList: [
    { sourceEui64: "0xa4c1380000000002", sourceEndpoint: 1, clusterId: 1794, destAddrMode: 3, dest: "0x00124b0000000001", destEndpoint: 1 },
  ] }],
};

/** A Home Assistant stand-in: retained topics answer at once, and
 *  bridge/request/action replies come back on bridge/response/action. */
function fakeHass({ groups = [], answer } = {}) {
  const subs = new Map();
  const published = [];
  let healthChecks = 0;
  const hass = {
    devices: {
      reg1: { id: "reg1", identifiers: [["mqtt", "zigbee2mqtt_0xa4c1380000000002"]], name: "S60ZBTPG", name_by_user: "Desk plug", area_id: "office" },
      reg0: { id: "reg0", identifiers: [["mqtt", "zigbee2mqtt_bridge_0x00124b0000000001"]], name: "Zigbee2MQTT Bridge", name_by_user: null, area_id: null },
    },
    entities: { "switch.desk_plug": { entity_id: "switch.desk_plug", device_id: "reg1", name: null } },
    connection: {
      async subscribeMessage(cb, { topic }) {
        subs.set(topic, cb);
        if (topic === "zigbee2mqtt/bridge/devices") setTimeout(() => cb({ payload: JSON.stringify(DEVICES) }));
        if (topic === "zigbee2mqtt/bridge/groups") setTimeout(() => cb({ payload: JSON.stringify(groups) }));
        return () => subs.delete(topic);
      },
    },
    async callService(domain, service, { topic, payload }) {
      const body = JSON.parse(payload);
      const suffix = topic.replace("zigbee2mqtt/bridge/request/", "");
      // Like Home Assistant: the first health check goes out before the
      // subscription reaches the broker, so its reply is lost.
      if (suffix === "health_check") {
        if (healthChecks++ === 0) return;
        setTimeout(() => subs.get("zigbee2mqtt/bridge/response/#")({ payload: JSON.stringify({ status: "ok", data: { healthy: true }, transaction: body.transaction }) }));
        return;
      }
      published.push({ topic, body });
      const reply = answer(body);
      setTimeout(() => subs.get("zigbee2mqtt/bridge/response/#")({ payload: JSON.stringify({ ...reply, transaction: body.transaction }) }));
    },
  };
  return { hass, published };
}

const bindingTable = (body) => ({ status: "ok", data: PAGES[body.params.zdo_params[0]] });

describe("Zigbee2MQTT backend", () => {
  it("is registered for the Zigbee Network Manager build", () => {
    expect(Object.keys(BACKENDS)).toEqual(["zha", "zigbee2mqtt"]);
    const api = createBackend({}, "zigbee2mqtt", { baseTopic: "z2m" });
    expect(api).toBeInstanceOf(Z2mApi);
    expect(api.system).toBe("zigbee2mqtt");
    expect(api.mqtt.base).toBe("z2m");
  });

  it("converts addresses both ways", () => {
    expect(z2mToIeee("0xA4C1380000000002")).toBe(PLUG);
    expect(ieeeToZ2m(PLUG)).toBe("0xa4c1380000000002");
  });

  it("matches Home Assistant's MQTT registry identifiers, coordinator included", () => {
    const api = createBackend({}, "zigbee2mqtt");
    expect(api.registryMatches([["mqtt", "zigbee2mqtt_0xa4c1380000000002"]], PLUG)).toBe(true);
    expect(api.registryMatches([["mqtt", "zigbee2mqtt_bridge_0x00124b0000000001"]], COORD)).toBe(true);
    expect(api.registryMatches([["zha", PLUG]], PLUG)).toBe(false);
  });

  it("reads devices in the card's shape, with names, rooms and entities from Home Assistant", async () => {
    const { hass } = fakeHass();
    const api = createBackend(hass, "zigbee2mqtt");
    const devices = await api.fetchDevices();
    const plug = devices.find((d) => d.ieee === PLUG);
    expect(plug).toMatchObject({
      nwk: 34002,
      manufacturer: "SONOFF",
      model: "S60ZBTPG",
      name: "Desk plug",
      user_given_name: "Desk plug",
      device_type: "Router",
      area_id: "office",
      device_reg_id: "reg1",
      entities: [{ entity_id: "switch.desk_plug", name: null }],
    });
    expect(plug.z2m.firmware).toBeTruthy();
    expect(devices.find((d) => d.ieee === COORD).device_type).toBe("Coordinator");
  });

  it("turns cluster names into numbers, including the plug's eWeLink cluster", async () => {
    const { hass } = fakeHass();
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    const clusters = await api.fetchClusters(PLUG);
    const ep1 = clusters.filter((c) => c.endpoint_id === 1);
    expect(ep1.filter((c) => c.type === "in").map((c) => c.id)).toEqual(expect.arrayContaining([0, 3, 4, 5, 6, 0x0702, 0x0b04, 0x0b05]));
    expect(ep1.filter((c) => c.type === "out").map((c) => c.id).sort()).toEqual([0x000a, 0x0019]);
    const raw = DEVICES.find((d) => d.ieee_address === "0xa4c1380000000002");
    const { unknown } = clustersFromZ2m(raw);
    // Names Zigbee2MQTT uses for different IDs on different devices are
    // read from the device instead (below).
    expect(unknown.map((u) => u.name)).toContain("customClusterEwelink");
  });

  it("asks the device for its cluster numbers when a name is ambiguous", async () => {
    const { hass, published } = fakeHass({
      answer: (body) => ({ status: "ok", data: [0, { endpoint: body.params.zdo_params[1], inClusterList: [0, 3, 6, 64529], outClusterList: [25] }] }),
    });
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    const clusters = await api.fetchClusters(PLUG);
    expect(published[0].body.params).toMatchObject({ cluster_key: 4, zdo_params: [34002, 1] });
    expect(clusters.find((c) => c.id === 64529 && c.endpoint_id === 1)).toMatchObject({ type: "in" });
  });

  it("reads the live binding table page by page", async () => {
    const { hass, published } = fakeHass({ answer: bindingTable });
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    const res = await api.getDeviceBindings(PLUG);
    expect(published.map((p) => p.body.params.zdo_params[0])).toEqual([0, 2]);
    expect(published[0]).toMatchObject({ topic: "zigbee2mqtt/bridge/request/action", body: { action: "raw", params: { profile_id: 0, cluster_key: 51, network_address: 34002 } } });
    expect(res).toMatchObject({ partial: false, retrievedCount: 3, totalCount: 3 });
    expect(res.bindings.map((b) => b.clusterId)).toEqual([6, 64529, 1794]);
    expect(res.bindings[0]).toMatchObject({ sourceIeee: PLUG, sourceEndpoint: 1, isGroup: false, targetIeee: COORD, targetEndpoint: 1, groupId: null });
  });

  it("marks a table as partial when a later page fails", async () => {
    const { hass } = fakeHass({ answer: (body) => (body.params.zdo_params[0] === 0 ? bindingTable(body) : { status: "error", error: "Delivery failed" }) });
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    const res = await api.getDeviceBindings(PLUG);
    expect(res).toMatchObject({ partial: true, retrievedCount: 2, totalCount: 3 });
  });

  it("reads group bindings", () => {
    const b = bindingFromZdo(PLUG, { sourceEui64: "0xa4c1380000000002", sourceEndpoint: 1, clusterId: 6, destAddrMode: 1, dest: 5 });
    expect(b).toMatchObject({ isGroup: true, groupId: 5, targetIeee: null, targetEndpoint: null });
  });

  it("reads groups with their members", async () => {
    const { hass } = fakeHass({ groups: [{ id: 5, friendly_name: "Office", members: [{ ieee_address: "0xa4c1380000000002", endpoint: 1 }] }] });
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    const [g] = await api.fetchGroups();
    expect(g).toMatchObject({ group_id: 5, name: "Office", members: [{ device: { ieee: PLUG, name: "Desk plug" }, endpoint_id: 1 }] });
  });

  it("says clearly that changes aren't in the preview yet", async () => {
    const api = createBackend({}, "zigbee2mqtt");
    await expect(api.bindIeee(PLUG, COORD, [6])).rejects.toBeInstanceOf(ReadOnlyError);
    await expect(api.createGroup("x")).rejects.toThrow(/read-only preview/);
  });
});
