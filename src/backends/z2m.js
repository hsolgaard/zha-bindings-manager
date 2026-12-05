// Zigbee2MQTT backend (Zigbee Network Manager). Same methods as the ZHA
// backend (./zha.js), so the card doesn't need to know which system it's on.
//
// Stage 1 is read-only: devices, groups, clusters and live binding tables.
// Anything that would change the network throws a clear "not in this
// version yet" error.
//
// Everything is mapped into the shapes the card already uses (ZHA's):
//   device  { ieee "aa:bb:…", nwk, manufacturer, model, name,
//             user_given_name, device_type, power_source, area_id,
//             device_reg_id, entities, available, … }
//   group   { group_id, name, members: [{ device, endpoint_id }] }
//   cluster { id, name, type: "in" | "out", endpoint_id }
//   binding { id, sourceIeee, sourceEndpoint, clusterId, isGroup,
//             targetIeee, targetEndpoint, groupId }
import { MqttBridge } from "./mqtt.js";
import { Z2M_CLUSTER_IDS } from "./z2m-clusters.js";

/** "0xa4c138133139ffff" → "a4:c1:38:13:31:39:ff:ff" */
export function z2mToIeee(addr) {
  const hex = String(addr || "").toLowerCase().replace(/^0x/, "").replace(/[^0-9a-f]/g, "");
  if (hex.length !== 16) return String(addr || "").toLowerCase();
  return hex.match(/../g).join(":");
}

/** "a4:c1:38:13:31:39:ff:ff" → "0xa4c138133139ffff" */
export function ieeeToZ2m(ieee) {
  return `0x${String(ieee || "").toLowerCase().replace(/^0x/, "").replace(/[^0-9a-f]/g, "")}`;
}

const ZDO_PROFILE = 0;
const ZDO_BINDING_TABLE_REQUEST = 0x0033;
const ZDO_SIMPLE_DESCRIPTOR_REQUEST = 0x0004;
const ADDR_MODE_GROUP = 1;

export class ReadOnlyError extends Error {}
const readOnly = (what) => async () => {
  throw new ReadOnlyError(`${what} isn't available in this version of Zigbee Network Manager yet (read-only preview).`);
};

/** Cluster names from bridge/devices → the card's cluster list. Names that
 *  can't be resolved to an ID are returned separately. */
export function clustersFromZ2m(z2mDevice, ids = Z2M_CLUSTER_IDS) {
  const clusters = [];
  const unknown = [];
  Object.entries((z2mDevice && z2mDevice.endpoints) || {}).forEach(([ep, info]) => {
    const endpoint_id = Number(ep);
    [["input", "in"], ["output", "out"]].forEach(([key, type]) => {
      ((info.clusters && info.clusters[key]) || []).forEach((name) => {
        const id = ids[name];
        if (id == null) unknown.push({ name, type, endpoint_id });
        else clusters.push({ id, name, type, endpoint_id });
      });
    });
  });
  return { clusters, unknown };
}

/** One ZDO Binding Table Response entry → the card's binding shape. */
export function bindingFromZdo(sourceIeee, e) {
  const isGroup = Number(e.destAddrMode) === ADDR_MODE_GROUP;
  const src = z2mToIeee(e.sourceEui64) || sourceIeee;
  const targetIeee = isGroup ? null : z2mToIeee(e.dest);
  const groupId = isGroup ? Number(e.dest) : null;
  return {
    id: `${src}|${e.sourceEndpoint}|${e.clusterId}|${isGroup ? `g${groupId}` : `${targetIeee}:${e.destEndpoint}`}`,
    sourceIeee: src,
    sourceEndpoint: Number(e.sourceEndpoint),
    clusterId: Number(e.clusterId),
    isGroup,
    targetIeee,
    targetEndpoint: isGroup ? null : Number(e.destEndpoint),
    groupId,
  };
}

export class Z2mApi {
  static system = "zigbee2mqtt";

  constructor(hass, { baseTopic = "zigbee2mqtt" } = {}) {
    this.hass = hass;
    this.system = Z2mApi.system;
    this.readOnly = true;
    this.watchEnabled = false;
    this.mqtt = new MqttBridge(hass, baseTopic);
    this._z2mDevices = new Map(); // ieee → bridge/devices entry
    this._clusterCache = new Map();
  }

  setHass(hass) {
    this.hass = hass;
    this.mqtt.hass = hass;
  }

  /** HA registers Zigbee2MQTT devices through MQTT discovery with
   *  ["mqtt", "zigbee2mqtt_0x…"] (and "zigbee2mqtt_bridge_0x…" for the
   *  coordinator). */
  registryMatches(identifiers, ieee) {
    const z = ieeeToZ2m(ieee);
    return (identifiers || []).some(([domain, id]) => domain === "mqtt" && (id === `zigbee2mqtt_${z}` || id === `zigbee2mqtt_bridge_${z}`));
  }

  _registryEntry(ieee) {
    const devices = (this.hass && this.hass.devices) || {};
    return Object.values(devices).find((dev) => this.registryMatches(dev.identifiers, ieee)) || null;
  }

  _entitiesFor(regId) {
    if (!regId) return [];
    const entities = (this.hass && this.hass.entities) || {};
    return Object.values(entities)
      .filter((e) => e.device_id === regId)
      .map((e) => ({ entity_id: e.entity_id, name: e.name || null }));
  }

  /** bridge/devices entry → the card's device shape. */
  deviceFromZ2m(e) {
    const ieee = z2mToIeee(e.ieee_address);
    const reg = this._registryEntry(ieee);
    const def = e.definition || {};
    const named = e.friendly_name && e.friendly_name !== e.ieee_address ? e.friendly_name : null;
    return {
      ieee,
      nwk: e.network_address,
      manufacturer: e.manufacturer || def.vendor || "",
      model: e.model_id || def.model || "",
      name: (reg && (reg.name_by_user || reg.name)) || named || e.ieee_address,
      user_given_name: (reg && reg.name_by_user) || named,
      device_type: e.type,
      power_source: e.power_source || (e.type === "Coordinator" ? "Mains (single phase)" : ""),
      area_id: (reg && reg.area_id) || null,
      device_reg_id: reg ? reg.id : null,
      entities: this._entitiesFor(reg && reg.id),
      available: !e.disabled,
      lqi: null,
      rssi: null,
      quirk_applied: false,
      quirk_class: null,
      manufacturer_code: null,
      // Zigbee2MQTT extras, for the device panel and shared scans.
      z2m: {
        friendly_name: e.friendly_name,
        firmware: e.software_build_id || null,
        date_code: e.date_code || null,
        description: def.description || null,
        supports_ota: !!def.supports_ota,
        supported: e.supported !== false,
        interview_completed: !!e.interview_completed,
      },
    };
  }

  async fetchDevices() {
    const list = (await this.mqtt.retained("bridge/devices")) || [];
    this._z2mDevices = new Map(list.filter((e) => e && e.ieee_address).map((e) => [z2mToIeee(e.ieee_address), e]));
    this._clusterCache.clear();
    return list.filter((e) => e && e.ieee_address).map((e) => this.deviceFromZ2m(e));
  }

  async fetchGroups() {
    const list = (await this.mqtt.retained("bridge/groups")) || [];
    return list.map((g) => ({
      group_id: g.id,
      name: g.friendly_name,
      members: (g.members || []).map((m) => {
        const ieee = z2mToIeee(m.ieee_address);
        const e = this._z2mDevices.get(ieee);
        return { device: e ? this.deviceFromZ2m(e) : { ieee }, endpoint_id: Number(m.endpoint) };
      }),
    }));
  }

  async _raw(params, timeoutMs = 20000) {
    return this.mqtt.request("action", { action: "raw", params }, timeoutMs);
  }

  _nwkOf(ieee) {
    const e = this._z2mDevices.get(ieee);
    if (!e) throw new Error(`Zigbee2MQTT doesn't know a device ${ieee}.`);
    return e.network_address;
  }

  /** Endpoints and clusters. Zigbee2MQTT lists clusters by name; where a name
   *  can't be turned into an ID (a few manufacturer clusters share a name
   *  with different IDs on different devices), ask the device itself for
   *  its Simple Descriptor, which lists the numbers. */
  async fetchClusters(ieee) {
    if (this._clusterCache.has(ieee)) return this._clusterCache.get(ieee);
    const e = this._z2mDevices.get(ieee);
    if (!e) return [];
    let { clusters, unknown } = clustersFromZ2m(e);
    if (unknown.length) {
      const eps = [...new Set(unknown.map((u) => u.endpoint_id))];
      try {
        for (const ep of eps) {
          const desc = await this.simpleDescriptor(ieee, ep);
          if (!desc) continue;
          clusters = clusters.filter((c) => c.endpoint_id !== ep);
          (desc.inClusterList || []).forEach((id) => clusters.push({ id, name: this._nameOf(id), type: "in", endpoint_id: ep }));
          (desc.outClusterList || []).forEach((id) => clusters.push({ id, name: this._nameOf(id), type: "out", endpoint_id: ep }));
        }
      } catch (err) {
        console.warn(`Zigbee Network Manager: couldn't read cluster numbers from ${ieee}; leaving out ${unknown.map((u) => u.name).join(", ")}.`, err);
      }
    }
    this._clusterCache.set(ieee, clusters);
    return clusters;
  }

  _nameOf(id) {
    const hit = Object.entries(Z2M_CLUSTER_IDS).find(([, v]) => v === id);
    return hit ? hit[0] : `0x${id.toString(16).padStart(4, "0")}`;
  }

  async simpleDescriptor(ieee, endpoint) {
    const nwk = this._nwkOf(ieee);
    const data = await this._raw({
      ieee_address: ieeeToZ2m(ieee),
      network_address: nwk,
      profile_id: ZDO_PROFILE,
      cluster_key: ZDO_SIMPLE_DESCRIPTOR_REQUEST,
      zdo_params: [nwk, Number(endpoint)],
    });
    const [status, payload] = Array.isArray(data) ? data : [null, null];
    return status === 0 ? payload : null;
  }

  /** The device's own binding table, read live (ZDO Binding Table Request),
   *  page by page. Same return shape as the ZHA backend. */
  async getDeviceBindings(ieee) {
    const nwk = this._nwkOf(ieee);
    const bindings = [];
    let total = null;
    let start = 0;
    let partial = false;
    for (let page = 0; page < 20; page++) {
      let data;
      try {
        data = await this._raw({
          ieee_address: ieeeToZ2m(ieee),
          network_address: nwk,
          profile_id: ZDO_PROFILE,
          cluster_key: ZDO_BINDING_TABLE_REQUEST,
          zdo_params: [start],
        });
      } catch (err) {
        if (!bindings.length) throw new Error(`Couldn't read the binding table: ${err.message || err}`);
        partial = true;
        break;
      }
      const [status, payload] = Array.isArray(data) ? data : [null, null];
      if (status !== 0 || !payload) {
        if (!bindings.length) throw new Error(`The device answered the binding-table request with status ${status}.`);
        partial = true;
        break;
      }
      total = payload.bindingTableEntries;
      const list = payload.entryList || [];
      list.forEach((entry) => bindings.push(bindingFromZdo(ieee, entry)));
      start += list.length;
      if (!list.length || start >= total) break;
    }
    return { bindings, partial, retrievedCount: bindings.length, totalCount: total };
  }

  // Not in the read-only preview yet.
  bindIeee = readOnly("Creating a binding");
  unbindIeee = readOnly("Removing a binding");
  bindGroup = readOnly("Binding to a group");
  unbindGroup = readOnly("Removing a group binding");
  unbindDirect = readOnly("Removing a binding");
  removeBindingsOnCluster = readOnly("Removing bindings");
  createGroup = readOnly("Creating a group");
  createGroupWithId = readOnly("Creating a group");
  addGroupMembers = readOnly("Adding group members");
  removeGroupMembers = readOnly("Removing group members");
  removeGroups = readOnly("Removing groups");
  removeZhaDevice = readOnly("Removing a device");
  scanDeviceCommands = readOnly("Checking supported commands");
  callToolkit = readOnly("The Advanced tab");
  nativeBindDevices = readOnly("Creating a binding");
  nativeUnbindDevices = readOnly("Removing a binding");
  reportLeftGroup = async () => {};
  // Background features from the companion integration (stage 3). The card
  // only asks for these when the integration says they're on, which it
  // never does here; these keep anything that asks anyway harmless.
  settingsGet = async () => ({ snapshots: [], after_reset: null });
  deviceScans = async () => ({ scans: {} });
  otaClaimants = async () => ({ claimants: [] });
}
