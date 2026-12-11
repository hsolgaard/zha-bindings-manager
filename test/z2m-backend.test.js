import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createBackend, BACKENDS } from "../src/backends/index.js";
import { Z2mApi, z2mToIeee, ieeeToZ2m, clustersFromZ2m, bindingFromZdo } from "../src/backends/z2m.js";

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
        if (topic === "zigbee2mqtt/bridge/info") setTimeout(() => cb({ payload: JSON.stringify({ version: "2.14.4", coordinator: { type: "ember", meta: { revision: "8.0.2.0 [GA]" } } }) }));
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

  it("reports the adapter from bridge/info, not Zigbee2MQTT's version, as coordinator firmware", async () => {
    const { hass } = fakeHass();
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    await new Promise((r) => setTimeout(r, 10));
    expect(api.environmentInfo()).toEqual({ radio_type: "ember", stack_version: "2.14.4", coordinator: { manufacturer: "", model: "", firmware: "8.0.2.0 [GA]" } });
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

  it("binds and unbinds through Zigbee2MQTT, naming custom clusters as the device does", async () => {
    const { hass, published } = fakeHass({
      answer: (body) => (body.params ? { status: "ok", data: [0, { inClusterList: [0, 3, 6, 64529], outClusterList: [25] }] } : { status: "ok", data: { clusters: body.clusters, failed: [] } }),
    });
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    await api.bindIeee(PLUG, COORD, [6, 64529], { endpoint: 1, dstEndpoint: 1 });
    const binds = published.filter((p) => p.topic.endsWith("device/bind")).map((p) => p.body);
    expect(binds).toMatchObject([
      { from: "0xa4c1380000000002", from_endpoint: 1, to: "0x00124b0000000001", to_endpoint: 1, clusters: ["genOnOff"] },
      { clusters: ["customClusterEwelink"] },
    ]);
    await api.unbindGroup(PLUG, 5, [6], { endpoint: 1 });
    const unbind = published.find((p) => p.topic.endsWith("device/unbind")).body;
    expect(unbind).toMatchObject({ to: 5, clusters: ["genOnOff"], skip_disable_reporting: true });
  });

  it("sends the ZDO request itself when Zigbee2MQTT doesn't know the target", async () => {
    const { hass, published } = fakeHass({
      answer: (body) => (body.params ? { status: "ok", data: [0, null] } : { status: "error", error: "Target device or group '0x0011223344556677' does not exist" }),
    });
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    await api.unbindIeee(PLUG, "00:11:22:33:44:55:66:77", [6], { endpoint: 1, dstEndpoint: 1 });
    const zdo = published.find((p) => p.body.params && p.body.params.cluster_key === 0x22).body.params;
    expect(zdo.zdo_params).toEqual(["0xa4c1380000000002", 1, 6, 3, "0x0011223344556677", 0, 1]);
  });

  it("reports the device's own refusal of a direct unbind", async () => {
    const { hass } = fakeHass({ answer: () => ({ status: "ok", data: [0x88, null] }) });
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    await expect(api.unbindDirect(PLUG, 1, 6, { groupId: 5 })).rejects.toThrow(/NO_ENTRY/);
  });

  it("creates a group with members and removes it again", async () => {
    const { hass, published } = fakeHass({ answer: (body) => ({ status: "ok", data: body.friendly_name ? { friendly_name: body.friendly_name, id: 7 } : {} }) });
    const api = createBackend(hass, "zigbee2mqtt");
    const res = await api.createGroup("Office", [{ ieee: PLUG, endpoint: 1 }]);
    expect(res.group_id).toBe(7);
    await api.removeGroups([7]);
    expect(published.map((p) => [p.topic.replace("zigbee2mqtt/bridge/request/", ""), p.body.group ?? p.body.id ?? p.body.friendly_name])).toEqual([
      ["group/add", "Office"],
      ["group/members/add", 7],
      ["group/remove", 7],
    ]);
  });

  it("reads attributes in zha-toolkit's scan shape, with zigpy's names", async () => {
    const frame = (cmd, payload) => ({ status: "ok", data: { data: { type: "Buffer", data: [0x18, 1, cmd, ...payload] } } });
    const sent = [];
    const { hass } = fakeHass({
      answer: (body) => {
        const p = body.params;
        if (p.profile_id === 0) return { status: "ok", data: [0, { profileId: 0x0104, deviceId: 0x010a, inClusterList: [0, 6], outClusterList: [25] }] };
        const k = p.zcl.command_key;
        sent.push(k);
        if (k === "discoverExt") return p.cluster_key === 0 ? frame(0x16, [1, 0x00, 0x40, 0x42, 0x01]) : frame(0x16, [1, 0, 0, 0x10, 0x05]);
        if (k === "read") return frame(0x01, [0x00, 0x40, 0x00, 0x42, 5, ...Buffer.from("1.0.2")]);
        throw new Error(k);
      },
    });
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    const scan = await api.scanDeviceCommands(PLUG, { endpoint: 1 });
    expect(scan.commands_checked).toBe(false);
    expect(sent).not.toContain("discoverCommands");
    const ep = scan.endpoints[0];
    expect(ep).toMatchObject({ id: 1, profile: "0x0104", device_type: "0x010a" });
    expect(Object.keys(ep.out_clusters)).toEqual(["0x0019"]);
    expect(ep.in_clusters["0x0006"]).toMatchObject({ title: "On/Off", commands_received: {}, attributes: { "0x0000": { attribute_name: "on_off", access: "READ|REPORT" } } });
    expect(ep.in_clusters["0x0000"].attributes["0x4000"]).toMatchObject({ attribute_name: "sw_build_id", access: "READ", attribute_value: "1.0.2" });
  });

  it("falls back to plain attribute discovery when the extended request times out", async () => {
    const frame = (cmd, payload) => ({ status: "ok", data: { data: { type: "Buffer", data: [0x18, 1, cmd, ...payload] } } });
    const sent = [];
    const { hass } = fakeHass({
      answer: (body) => {
        const p = body.params;
        if (p.profile_id === 0 && p.cluster_key === 2) return { status: "ok", data: [0, { manufacturerCode: 4742 }] };
        if (p.profile_id === 0) return { status: "ok", data: [0, { profileId: 0x0104, deviceId: 0x0051, inClusterList: [6, 0x0702], outClusterList: [] }] };
        const k = p.zcl.command_key;
        sent.push(k);
        if (k === "discoverExt") return { status: "error", error: '{"commandIdentifier":11} timed out after 10000ms' };
        if (k === "discover") return p.cluster_key === 6 ? frame(0x0d, [1, 0x00, 0x00, 0x10, 0x03, 0x40, 0x30]) : frame(0x0d, [1, 0x00, 0x00, 0x25, 0xfd, 0xff, 0x21]);
        throw new Error(k);
      },
    });
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    const scan = await api.scanDeviceCommands(PLUG, { endpoint: 1 });
    expect(scan.manufacturer_code).toBe(4742);
    const ep = scan.endpoints[0];
    expect(ep.in_clusters["0x0006"].attributes).toEqual({
      "0x0000": { attribute_id: 0, attribute_name: "on_off" },
      "0x4003": { attribute_id: 0x4003, attribute_name: "start_up_on_off" },
    });
    expect(ep.in_clusters["0x0702"].attributes["0x0000"].attribute_name).toBe("current_summ_delivered");
    // Global attributes are named even where zigpy's cluster doesn't list them.
    expect(ep.in_clusters["0x0702"].attributes["0xfffd"].attribute_name).toBe("cluster_revision");
    // The extended request is tried once, then the plain one for the rest.
    expect(sent.filter((k) => k === "discoverExt")).toHaveLength(1);
  });

});

import { needsName, nameProblem, areaChoices } from "../src/name-room.js";

describe("naming and placing a device", () => {
  it("spots a device still called by its address", () => {
    expect(needsName({ ieee: PLUG, name: "0xa4c1380000000002", user_given_name: null })).toBe(true);
    expect(needsName({ ieee: PLUG, name: "Desk plug", user_given_name: "Desk plug" })).toBe(false);
  });
  it("explains names Zigbee2MQTT would refuse", () => {
    expect(nameProblem("Lamp #2")).toMatch(/#/);
    expect(nameProblem("kitchen/")).toMatch(/end with/);
    expect(nameProblem("Kitchen lamp")).toBe(null);
  });
  it("groups rooms by floor, lowest first", () => {
    const hass = {
      floors: { up: { floor_id: "up", name: "First floor", level: 1 }, down: { floor_id: "down", name: "Ground floor", level: 0 } },
      areas: { k: { area_id: "k", name: "Kitchen", floor_id: "down" }, b: { area_id: "b", name: "Bedroom", floor_id: "up" }, g: { area_id: "g", name: "Garden" } },
    };
    expect(areaChoices(hass).map((g) => [g.floor, g.areas.map((a) => a.name)])).toEqual([
      ["Ground floor", ["Kitchen"]],
      ["First floor", ["Bedroom"]],
      ["No floor", ["Garden"]],
    ]);
  });
});

import { meshFromNetworkMap } from "../src/backends/z2m.js";
import { buildMesh } from "../src/mesh.js";

describe("Network tab from Zigbee2MQTT's network map", () => {
  const MAP = {
    nodes: [
      { ieeeAddr: "0x00124b0000000001", type: "Coordinator", networkAddress: 0, failed: [] },
      { ieeeAddr: "0xa4c1380000000002", type: "Router", networkAddress: 34002, failed: ["routingTable"] },
      { ieeeAddr: "0x0011223344556677", type: "EndDevice", networkAddress: 5000 },
    ],
    links: [
      { source: { ieeeAddr: "0xa4c1380000000002", networkAddress: 34002 }, target: { ieeeAddr: "0x00124b0000000001", networkAddress: 0 }, deviceType: 1, relationship: 2, lqi: 204,
        routes: [{ destinationAddress: 34002, status: "ACTIVE", nextHopAddress: 34002, manyToOne: 0 }] },
      { source: { ieeeAddr: "0x00124b0000000001", networkAddress: 0 }, target: { ieeeAddr: "0xa4c1380000000002", networkAddress: 34002 }, deviceType: 0, relationship: 0, lqi: 180, routes: [] },
      { source: { ieeeAddr: "0x0011223344556677", networkAddress: 5000 }, target: { ieeeAddr: "0xa4c1380000000002", networkAddress: 34002 }, deviceType: 2, relationship: 1, lqi: 120, routes: [] },
    ],
  };
  it("turns links into each router's neighbour and routing tables", () => {
    const m = meshFromNetworkMap(MAP, "2026-12-05T18:00:00Z");
    expect(Object.keys(m).sort()).toEqual([COORD, PLUG].sort());
    expect(m[COORD]).toMatchObject({ ok: true, error: null, routes: [{ dst: 34002, next: 34002, status: "Active", many_to_one: false }] });
    expect(m[COORD].neighbours).toEqual([{ ieee: PLUG, nwk: 34002, type: "Router", rel: "Sibling", lqi: 204 }]);
    expect(m[PLUG].neighbours).toContainEqual({ ieee: "00:11:22:33:44:55:66:77", nwk: 5000, type: "EndDevice", rel: "Child", lqi: 120 });
    expect(m[PLUG]).toMatchObject({ ok: true, error: "Zigbee2MQTT couldn't read its routing table." });
  });

  it("gives the Network tab a link with the weaker of both directions", () => {
    const mesh = buildMesh(meshFromNetworkMap(MAP), [
      { ieee: COORD, nwk: 0, device_type: "Coordinator" },
      { ieee: PLUG, nwk: 34002, device_type: "Router" },
    ]);
    const link = [...mesh.links.values()].find((l) => [l.a, l.b].includes(COORD) && [l.a, l.b].includes(PLUG));
    expect(link.lqi).toBe(180);
  });
});

import { systemsPresent, pickSystem } from "../src/constants.js";

describe("scanner: which Zigbee system", () => {
  const bridge = { b: { identifiers: [["mqtt", "zigbee2mqtt_bridge_0x00124b0000000001"]] } };
  const otherMqtt = { m: { identifiers: [["mqtt", "tasmota_plug"]] } };
  it("counts Zigbee2MQTT only when its bridge is registered, not just MQTT", () => {
    expect(systemsPresent({ config: { components: ["zha", "mqtt"] }, devices: otherMqtt })).toEqual({ zha: true, zigbee2mqtt: false });
    expect(systemsPresent({ config: { components: ["zha", "mqtt"] }, devices: bridge })).toEqual({ zha: true, zigbee2mqtt: true });
  });
  it("prefers the card's setting, then ZHA, then Zigbee2MQTT, else none", () => {
    expect(pickSystem({ config: { components: ["zha"] }, devices: bridge }, { system: "zigbee2mqtt" })).toBe("zigbee2mqtt");
    expect(pickSystem({ config: { components: ["mqtt"] }, devices: bridge })).toBe("zigbee2mqtt");
    expect(pickSystem({ config: { components: ["mqtt"] }, devices: otherMqtt })).toBe(null);
  });
});

describe("Zigbee2MQTT backend with its integration", () => {
  it("calls the integration under its own domain and reports deliberate unbinds", async () => {
    const calls = [];
    const { hass } = fakeHass({ answer: () => ({ status: "ok", data: { failed: [] } }) });
    hass.callWS = async (msg) => {
      calls.push(msg);
      return { devices: {} };
    };
    const api = createBackend(hass, "zigbee2mqtt");
    await api.fetchDevices();
    api.watchEnabled = true;
    await api.watchGet();
    await api.unbindIeee(PLUG, COORD, [6], { endpoint: 1, dstEndpoint: 1 });
    expect(calls[0]).toEqual({ type: "zigbee_network_manager/watch_get" });
    expect(calls[1]).toMatchObject({ type: "zigbee_network_manager/watch_removed", bindings: [{ sourceIeee: PLUG, sourceEndpoint: 1, clusterIds: [6], isGroup: false, targetIeee: COORD, targetEndpoint: 1 }] });
  });
});

describe("Zigbee2MQTT's own version in place of a device's firmware", () => {
  it("is not taken as the device's firmware", async () => {
    const { isPlaceholderFirmware, withRealFirmware } = await import("../src/constants.js");
    expect(isPlaceholderFirmware("Zigbee2MQTT 2.14.4")).toBe(true);
    expect(isPlaceholderFirmware("0x00001007")).toBe(false);
    expect(isPlaceholderFirmware(null)).toBe(false);
    expect(withRealFirmware({ id: "a", sw_version: "Zigbee2MQTT 2.14.4" }).sw_version).toBe(null);
    const real = { id: "b", sw_version: "1.0.7" };
    expect(withRealFirmware(real)).toBe(real);
    expect(withRealFirmware(null)).toBe(null);
  });
});
