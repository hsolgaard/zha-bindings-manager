// Zigbee2MQTT backend (Zigbee Network Manager). Same methods as the ZHA
// backend (./zha.js), so the card doesn't need to know which system it's on.
//
// Changes go through Zigbee2MQTT's own requests (device/bind, group/add …)
// so its database and frontend stay in step. Where Zigbee2MQTT refuses
// something the card allows (a binding to a device or group it doesn't
// know, or a cluster it doesn't think fits), the ZDO request is sent
// directly instead, the way ZHA Bindings Manager's integration does.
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
import { ZCL_NAMES } from "./zcl-names.js";
import { ZhaApi } from "./zha.js";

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
const ZDO_NODE_DESCRIPTOR_REQUEST = 0x0002;
const ZDO_BIND_REQUEST = 0x0021;
const ZDO_UNBIND_REQUEST = 0x0022;
const ADDR_MODE_GROUP = 1;
const ADDR_MODE_IEEE = 3;
const ZDO_STATUS = { 0x00: "SUCCESS", 0x80: "INV_REQUESTTYPE", 0x82: "INVALID_EP", 0x84: "NOT_SUPPORTED", 0x85: "TIMEOUT", 0x88: "NO_ENTRY", 0x8a: "INSUFFICIENT_SPACE", 0x8b: "NOT_PERMITTED", 0x8c: "TABLE_FULL", 0x8d: "NOT_AUTHORIZED" };

export class NotAvailableError extends Error {}
const notAvailable = (what) => async () => {
  throw new NotAvailableError(`${what} isn't available with Zigbee2MQTT.`);
};

const GLOBAL_ATTRS = { 0xfffd: "cluster_revision", 0xfffe: "reporting_status" };
const hex = (n, w = 4) => `0x${Number(n).toString(16).padStart(w, "0")}`;
const snake = (name) => String(name).replace(/([a-z0-9])([A-Z])/g, "$1_$2").replace(/([A-Z])([A-Z][a-z])/g, "$1_$2").toLowerCase();
const ACCESS = (bits) => [bits & 1 ? "READ" : null, bits & 2 ? "WRITE" : null, bits & 4 ? "REPORT" : null].filter(Boolean).join("|");

/** Zigbee2MQTT's raw ZCL replies carry the whole frame as bytes. */
export function zclFrameOf(reply) {
  const raw = reply && reply.data;
  const bytes = Array.isArray(raw) ? raw : raw && Array.isArray(raw.data) ? raw.data : null;
  if (!bytes || bytes.length < 3) return null;
  const fc = bytes[0];
  const mfr = fc & 0x04 ? 2 : 0;
  return { global: (fc & 0x03) === 0, command: bytes[2 + mfr], payload: bytes.slice(3 + mfr) };
}

/** Reads one ZCL value of the types Basic's identity attributes use. */
function readValue(type, b, i) {
  const u = (n) => {
    let v = 0;
    for (let k = n - 1; k >= 0; k--) v = v * 256 + b[i + k];
    return [v, i + n];
  };
  if (type === 0x42 || type === 0x41) {
    const len = b[i];
    if (len === 0xff) return [null, i + 1];
    const str = String.fromCharCode(...b.slice(i + 1, i + 1 + len)).replace(/\0+$/, "");
    return [str, i + 1 + len];
  }
  const sizes = { 0x08: 1, 0x10: 1, 0x18: 1, 0x20: 1, 0x30: 1, 0x09: 2, 0x19: 2, 0x21: 2, 0x31: 2, 0x22: 3, 0x23: 4, 0x1b: 4, 0x28: 1, 0x29: 2, 0x2b: 4 };
  if (sizes[type]) return u(sizes[type]);
  return [undefined, b.length];
}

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

const NEIGHBOUR_TYPE = { 0: "Coordinator", 1: "Router", 2: "EndDevice" };
const NEIGHBOUR_REL = { 0: "Parent", 1: "Child", 2: "Sibling", 3: "NoneOfTheAbove", 4: "PreviousChild" };
const ROUTE_STATUS = { ACTIVE: "Active", DISCOVERY_UNDERWAY: "Discovery_Underway", DISCOVERY_FAILED: "Discovery_Failed", INACTIVE: "Inactive", VALIDATION_UNDERWAY: "Validation_Underway" };

/** Zigbee2MQTT's raw network map → { ieee: { at, ok, error, routes, neighbours } },
 *  the shape the ZHA integration stores (see mesh.js). In the map, each
 *  link is one entry of the target's neighbour table, about the source. */
export function meshFromNetworkMap(map, at = new Date().toISOString()) {
  const out = {};
  const nodes = (map && map.nodes) || [];
  nodes.forEach((n) => {
    if (n.type === "EndDevice") return;
    const failed = Array.isArray(n.failed) ? n.failed : [];
    out[z2mToIeee(n.ieeeAddr)] = {
      at,
      ok: !failed.includes("lqi"),
      error: failed.length ? `Zigbee2MQTT couldn't read its ${failed.map((f) => (f === "lqi" ? "neighbour table" : "routing table")).join(" and ")}.` : null,
      routes: [],
      neighbours: [],
    };
  });
  const seenRoutes = new Set();
  ((map && map.links) || []).forEach((l) => {
    const target = z2mToIeee((l.target && l.target.ieeeAddr) || l.targetIeeeAddr);
    const entry = out[target];
    if (!entry) return;
    const src = l.source || {};
    entry.neighbours.push({
      ieee: z2mToIeee(src.ieeeAddr || l.sourceIeeeAddr),
      nwk: src.networkAddress ?? l.sourceNwkAddr ?? null,
      type: NEIGHBOUR_TYPE[l.deviceType] || "Unknown",
      rel: NEIGHBOUR_REL[l.relationship] || "Unknown",
      lqi: typeof l.lqi === "number" ? l.lqi : l.linkquality,
    });
    (l.routes || []).forEach((r) => {
      const key = `${target}|${r.destinationAddress}`;
      if (seenRoutes.has(key)) return;
      seenRoutes.add(key);
      entry.routes.push({
        dst: r.destinationAddress,
        next: r.nextHopAddress ?? src.networkAddress,
        status: ROUTE_STATUS[r.status] || r.status,
        many_to_one: !!r.manyToOne,
      });
    });
  });
  return out;
}

export class Z2mApi {
  static system = "zigbee2mqtt";

  constructor(hass, { baseTopic = "zigbee2mqtt" } = {}) {
    this.hass = hass;
    this.system = Z2mApi.system;
    /** Zigbee Network Manager's integration (optional): shared storage and
     *  the background features, the same commands as ZHA Bindings
     *  Manager's integration under its own domain. */
    this.domain = "zigbee_network_manager";
    this.watchEnabled = false;
    // Unbinds are sent as a ZDO request when Zigbee2MQTT can't do them, so
    // the card never needs zha-toolkit's remove-and-restore workaround.
    this.directUnbind = true;
    this._deviceObjs = new Map(); // ieee → the device object handed to the card
    this._mfrCodes = new Map(); // ieee → manufacturer code (from the Node Descriptor)
    this.bridgeInfo = null;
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
      manufacturer_code: this._mfrCodes.get(ieee) ?? null,
      lqi: null,
      rssi: null,
      quirk_applied: false,
      quirk_class: null,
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
    // Only needed for shared scans, so the device list doesn't wait for it.
    this.mqtt.retained("bridge/info", 8000).then((info) => (this.bridgeInfo = info || this.bridgeInfo)).catch(() => {});
    const devices = list.filter((e) => e && e.ieee_address).map((e) => this.deviceFromZ2m(e));
    this._deviceObjs = new Map(devices.map((d) => [d.ieee, d]));
    return devices;
  }

  /** What shared submissions say this system runs on, from bridge/info:
   *  the adapter type (ember, zstack …), its firmware, and the
   *  Zigbee2MQTT version. Home Assistant only knows the Zigbee2MQTT
   *  version, which isn't the coordinator's firmware. */
  environmentInfo() {
    const info = this.bridgeInfo || {};
    const c = info.coordinator || {};
    const meta = c.meta || {};
    const firmware = meta.revision != null ? String(meta.revision) : [meta.majorrel, meta.minorrel, meta.maintrel].filter((v) => v != null).join(".");
    return {
      radio_type: c.type ? String(c.type) : "",
      stack_version: info.version ? String(info.version) : "",
      coordinator: { manufacturer: "", model: meta.product != null ? String(meta.product) : "", firmware: firmware || "" },
    };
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
          const known = clusters.filter((c) => c.endpoint_id === ep);
          clusters = clusters.filter((c) => c.endpoint_id !== ep);
          [["in", desc.inClusterList], ["out", desc.outClusterList]].forEach(([type, ids]) => {
            const leftNames = unknown.filter((u) => u.endpoint_id === ep && u.type === type).map((u) => u.name);
            const unnamed = (ids || []).filter((id) => !known.some((c) => c.type === type && c.id === id));
            (ids || []).forEach((id) => {
              const k = known.find((c) => c.type === type && c.id === id);
              // One ambiguous name and one unnamed number left over on the
              // same side of an endpoint: they're the same cluster.
              const name = k ? k.name : leftNames.length === 1 && unnamed.length === 1 ? leftNames[0] : this._nameOf(id);
              clusters.push({ id, name, type, endpoint_id: ep });
            });
          });
        }
      } catch (err) {
        console.warn(`Zigbee Network Manager: couldn't read cluster numbers from ${ieee}; leaving out ${unknown.map((u) => u.name).join(", ")}.`, err);
      }
    }
    this._clusterCache.set(ieee, clusters);
    return clusters;
  }

  /** Zigbee2MQTT's name for a cluster number, only when exactly one name
   *  has that number (custom clusters share numbers across makers). */
  _nameOf(id) {
    const hits = Object.entries(Z2M_CLUSTER_IDS).filter(([, v]) => v === id);
    return hits.length === 1 ? hits[0][0] : hex(id);
  }

  /** What to call a cluster in a Zigbee2MQTT request: the device's own
   *  name for it where known (custom clusters are named per device), else
   *  the number, which Zigbee2MQTT also accepts. */
  async _clusterKey(ieee, id) {
    const list = await this.fetchClusters(ieee).catch(() => []);
    const hit = list.find((c) => c.id === Number(id) && !/^0x/.test(c.name));
    return hit ? hit.name : Number(id);
  }

  _ieeeOf(groupOrIeee) {
    return ieeeToZ2m(groupOrIeee);
  }

  async _zdo(ieee, clusterKey, zdoParams, timeoutMs = 20000) {
    const nwk = this._nwkOf(ieee);
    const data = await this._raw({ ieee_address: ieeeToZ2m(ieee), network_address: nwk, profile_id: ZDO_PROFILE, cluster_key: clusterKey, zdo_params: zdoParams }, timeoutMs);
    return Array.isArray(data) ? data : [null, null];
  }

  /** Sends a ZDO Bind_req / Unbind_req straight to the device. */
  async _zdoBind(unbind, sourceIeee, endpoint, clusterId, { groupId = null, targetIeee = null, targetEndpoint = null } = {}) {
    const isGroup = groupId != null;
    const [status] = await this._zdo(sourceIeee, unbind ? ZDO_UNBIND_REQUEST : ZDO_BIND_REQUEST, [
      ieeeToZ2m(sourceIeee),
      Number(endpoint),
      Number(clusterId),
      isGroup ? ADDR_MODE_GROUP : ADDR_MODE_IEEE,
      isGroup ? "0x0000000000000000" : ieeeToZ2m(targetIeee),
      isGroup ? Number(groupId) : 0,
      isGroup ? 0 : Number(targetEndpoint),
    ]);
    if (status === 0) return { status: "SUCCESS" };
    throw new Error(`the device answered ${ZDO_STATUS[status] || status}`);
  }

  /** Zigbee2MQTT's device/bind or device/unbind for each cluster. Falls back
   *  to a direct ZDO request where Zigbee2MQTT won't do it (an unknown
   *  target, or a cluster it doesn't think fits), since the card checks
   *  the outcome on the device afterwards either way. */
  async _bindVia(unbind, sourceIeee, target, clusterIds, opts = {}) {
    const endpoint = opts.endpoint != null ? Number(opts.endpoint) : 1;
    const ids = (clusterIds || []).map(Number);
    if (!ids.length) {
      // No cluster chosen: Zigbee2MQTT binds every cluster both ends support.
      const body = { from: ieeeToZ2m(sourceIeee), from_endpoint: endpoint, to: target.groupId != null ? Number(target.groupId) : ieeeToZ2m(target.ieee) };
      if (target.groupId == null && opts.dstEndpoint != null) body.to_endpoint = Number(opts.dstEndpoint);
      if (unbind) body.skip_disable_reporting = true;
      await this.mqtt.request(unbind ? "device/unbind" : "device/bind", body);
      return { success: true };
    }
    const errors = [];
    for (const id of ids) {
      const body = {
        from: ieeeToZ2m(sourceIeee),
        from_endpoint: endpoint,
        to: target.groupId != null ? Number(target.groupId) : ieeeToZ2m(target.ieee),
        clusters: [await this._clusterKey(sourceIeee, id)],
      };
      if (target.groupId == null && opts.dstEndpoint != null) body.to_endpoint = Number(opts.dstEndpoint);
      // Only remove what was asked for: Zigbee2MQTT would otherwise also
      // switch off reporting it thinks is no longer needed.
      if (unbind) body.skip_disable_reporting = true;
      try {
        const res = await this.mqtt.request(unbind ? "device/unbind" : "device/bind", body);
        if (res && Array.isArray(res.failed) && res.failed.length) throw new Error(`Zigbee2MQTT reported ${unbind ? "unbind" : "bind"} failed for ${res.failed.join(", ")}`);
      } catch (err) {
        const msg = String(err.message || err);
        // Zigbee2MQTT's own "Failed to unbind" hides the device's answer (it's
        // only in its log), so an unbind is retried directly: that either
        // works or gives the reason (NO_ENTRY, NOT_SUPPORTED, no answer).
        if (/does not exist|Nothing to (un)?bind|does not have endpoint/i.test(msg) || (unbind && /failed to unbind|unbind failed/i.test(msg))) {
          try {
            await this._zdoBind(unbind, sourceIeee, endpoint, id, { groupId: target.groupId, targetIeee: target.ieee, targetEndpoint: opts.dstEndpoint != null ? opts.dstEndpoint : 1 });
            continue;
          } catch (zdoErr) {
            errors.push(`${hex(id)}: ${zdoErr.message || zdoErr}`);
            continue;
          }
        }
        errors.push(`${hex(id)}: ${msg}`);
      }
    }
    if (errors.length) throw new Error(errors.join("; "));
    // Removed on purpose: the integration's watch mustn't call it lost.
    if (unbind)
      await this._reportRemoved({
        sourceIeee,
        sourceEndpoint: endpoint,
        clusterIds: ids,
        isGroup: target.groupId != null,
        groupId: target.groupId != null ? Number(target.groupId) : null,
        targetIeee: target.groupId != null ? null : target.ieee,
        targetEndpoint: target.groupId != null ? null : opts.dstEndpoint != null ? Number(opts.dstEndpoint) : null,
      });
    return { success: true };
  }

  async bindIeee(sourceIeee, targetIeee, clusterIds, opts = {}) {
    return this._bindVia(false, sourceIeee, { ieee: targetIeee }, clusterIds, opts);
  }

  async unbindIeee(sourceIeee, targetIeee, clusterIds, opts = {}) {
    return this._bindVia(true, sourceIeee, { ieee: targetIeee }, clusterIds, opts);
  }

  async bindGroup(sourceIeee, groupId, clusterIds, opts = {}) {
    return this._bindVia(false, sourceIeee, { groupId }, clusterIds, opts);
  }

  async unbindGroup(sourceIeee, groupId, clusterIds, opts = {}) {
    return this._bindVia(true, sourceIeee, { groupId }, clusterIds, opts);
  }

  /** Same contract as the ZHA integration's direct unbind: works for a
   *  binding to a device or group Zigbee2MQTT no longer knows. */
  async unbindDirect(sourceIeee, endpoint, clusterId, target = {}) {
    const res = await this._zdoBind(true, sourceIeee, endpoint, clusterId, target);
    const isGroup = target.groupId != null;
    await this._reportRemoved({
      sourceIeee,
      sourceEndpoint: Number(endpoint),
      clusterIds: [Number(clusterId)],
      isGroup,
      groupId: isGroup ? Number(target.groupId) : null,
      targetIeee: isGroup ? null : target.targetIeee,
      targetEndpoint: isGroup ? null : target.targetEndpoint,
    });
    return res;
  }

  /** Every binding on one endpoint and cluster, whatever its target. */
  async removeBindingsOnCluster(sourceIeee, endpoint, clusterId) {
    const { bindings } = await this.getDeviceBindings(sourceIeee);
    const matches = bindings.filter((b) => b.sourceEndpoint === Number(endpoint) && b.clusterId === Number(clusterId));
    for (const b of matches) {
      await this._zdoBind(true, sourceIeee, endpoint, clusterId, b.isGroup ? { groupId: b.groupId } : { targetIeee: b.targetIeee, targetEndpoint: b.targetEndpoint });
    }
    await this._reportRemoved({ sourceIeee, sourceEndpoint: Number(endpoint), clusterIds: [Number(clusterId)] });
    return { success: true, removed: matches.length };
  }

  async createGroup(name, members = []) {
    const res = await this.mqtt.request("group/add", { friendly_name: name });
    const groupId = res && res.id != null ? Number(res.id) : null;
    if (groupId != null && members.length) await this.addGroupMembers(groupId, members);
    return { group_id: groupId, name };
  }

  async createGroupWithId(name, groupId) {
    const res = await this.mqtt.request("group/add", { friendly_name: name, id: Number(groupId) });
    return { group_id: res && res.id != null ? Number(res.id) : Number(groupId), name };
  }

  async addGroupMembers(groupId, members) {
    for (const m of members) {
      await this.mqtt.request("group/members/add", { group: Number(groupId), device: ieeeToZ2m(m.ieee), endpoint: Number(m.endpoint) });
    }
    return { success: true };
  }

  async removeGroupMembers(groupId, members) {
    for (const m of members) {
      await this.mqtt.request("group/members/remove", { group: Number(groupId), device: ieeeToZ2m(m.ieee), endpoint: Number(m.endpoint), skip_disable_reporting: true });
    }
    return { success: true };
  }

  async removeGroups(groupIds) {
    for (const id of groupIds) await this.mqtt.request("group/remove", { id: Number(id) });
    return { success: true };
  }

  async nodeDescriptor(ieee) {
    const nwk = this._nwkOf(ieee);
    const [status, payload] = await this._zdo(ieee, ZDO_NODE_DESCRIPTOR_REQUEST, [nwk]);
    return status === 0 ? payload : null;
  }

  async _zcl(ieee, endpoint, clusterId, commandKey, payload, timeoutMs = 10000) {
    // Zigbee2MQTT reports a device timeout as an error ("… timed out after
    // 10000ms"); mqtt.request turns that into a thrown Error.
    const reply = await this._raw(
      {
        ieee_address: ieeeToZ2m(ieee),
        network_address: this._nwkOf(ieee),
        dst_endpoint: Number(endpoint),
        cluster_key: Number(clusterId),
        zcl: { frame_type: 0, direction: 0, command_key: commandKey, payload },
        timeout: timeoutMs,
      },
      timeoutMs + 5000
    );
    return zclFrameOf(reply);
  }

  /** ZCL Discover Commands Received / Generated, page by page. Returns the
   *  IDs, or null when the device declined discovery. */
  async _discoverCommands(ieee, ep, clusterId, generated) {
    const ids = [];
    let start = 0;
    for (let page = 0; page < 8; page++) {
      const f = await this._zcl(ieee, ep, clusterId, generated ? "discoverCommandsGen" : "discoverCommands", { startCmdId: start, maxCmdIds: 255 });
      if (!f || f.command === 0x0b) return ids.length ? ids : null; // Default Response: not supported
      const [complete, ...list] = f.payload;
      ids.push(...list);
      if (complete === 1 || !list.length) break;
      start = Math.max(...list) + 1;
    }
    return ids;
  }

  /** ZCL attribute discovery: [{id, access}] (access only from the
   *  extended request). Some versions of zigbee-herdsman don't know the
   *  extended request's answer and wait for a Default Response instead,
   *  which never comes; once that's seen, the plain request (which they
   *  do know) is used for the rest of the session. 16 at a time, so an
   *  answer fits in one Zigbee frame. */
  async _discoverAttributes(ieee, ep, clusterId) {
    if (this._extDiscovery !== false) {
      try {
        const res = await this._discoverAttributesWith(ieee, ep, clusterId, true);
        this._extDiscovery = true;
        if (res) return res;
        // The device declined the extended request: try the plain one.
      } catch (err) {
        if (!/timed out/i.test(String(err.message || err)) || this._extDiscovery === true) throw err;
        this._extDiscovery = false;
      }
    }
    return this._discoverAttributesWith(ieee, ep, clusterId, false);
  }

  async _discoverAttributesWith(ieee, ep, clusterId, extended) {
    const out = [];
    let start = 0;
    const size = extended ? 4 : 3;
    for (let page = 0; page < 32; page++) {
      const f = await this._zcl(ieee, ep, clusterId, extended ? "discoverExt" : "discover", { startAttrId: start, maxAttrIds: 16 }, extended ? 5000 : 10000);
      if (!f || f.command === 0x0b) {
        if (!out.length) console.info(`Zigbee Network Manager: attribute discovery on ${hex(clusterId)} declined`, f);
        return out.length ? out : null;
      }
      const [complete, ...rest] = f.payload;
      let last = -1;
      for (let i = 0; i + size <= rest.length; i += size) {
        const id = rest[i] | (rest[i + 1] << 8);
        out.push(extended ? { id, access: rest[i + 3] } : { id });
        last = id;
      }
      if (complete === 1 || last < 0) break;
      start = last + 1;
    }
    return out;
  }

  async _readBasic(ieee, ep, ids) {
    const f = await this._zcl(ieee, ep, 0, "read", ids.map((attrId) => ({ attrId })));
    const values = {};
    if (!f || f.command !== 0x01) return values;
    const b = f.payload;
    let i = 0;
    while (i + 3 <= b.length) {
      const id = b[i] | (b[i + 1] << 8);
      const status = b[i + 2];
      i += 3;
      if (status !== 0) continue;
      const type = b[i++];
      const [v, next] = readValue(type, b, i);
      if (v !== undefined) values[id] = v;
      i = next;
    }
    return values;
  }

  /** Command discovery for one endpoint, in the same shape as zha-toolkit's
   *  scan_device, with zigpy's names, so scans from both systems compare
   *  and share the same way. */
  async scanDeviceCommands(ieee, opts = {}) {
    const e = this._z2mDevices.get(ieee);
    if (!e) throw new Error(`Zigbee2MQTT doesn't know a device ${ieee}.`);
    const eps = opts.endpoint != null ? [Number(opts.endpoint)] : Object.keys(e.endpoints || {}).map(Number).filter((n) => n !== 242);
    const endpoints = [];
    // Zigbee2MQTT doesn't publish the manufacturer code; the device's Node
    // Descriptor has it (schema 2 device facts).
    if (!this._mfrCodes.has(ieee)) {
      const node = (await this.nodeDescriptor(ieee).catch(() => null)) || (await this.nodeDescriptor(ieee).catch(() => null));
      if (node && node.manufacturerCode) {
        this._mfrCodes.set(ieee, node.manufacturerCode);
        const obj = this._deviceObjs.get(ieee);
        if (obj) obj.manufacturer_code = node.manufacturerCode;
      }
    }
    const own = await this.fetchClusters(ieee).catch(() => []);
    const ownName = (cid) => {
      const c = own.find((x) => x.id === cid && !/^0x/.test(x.name));
      return c ? c.name : this._nameOf(cid);
    };
    for (const ep of eps) {
      const desc = await this.simpleDescriptor(ieee, ep);
      if (!desc) throw new Error(`endpoint ${ep} didn't answer`);
      const epOut = { id: ep, profile: hex(desc.profileId), device_type: hex(desc.deviceId), in_clusters: {}, out_clusters: {} };
      for (const cid of desc.inClusterList || []) {
        const names = ZCL_NAMES[cid] || [null, {}, {}, {}];
        // Global attributes every cluster may have, by zigpy's names.
        const attrName = (id) => names[1][id] || GLOBAL_ATTRS[id] || hex(id);
        const key = hex(cid);
        const entry = { cluster_id: cid, title: names[0] || ownName(cid), name: names[0] || ownName(cid), attributes: {}, commands_received: {}, commands_generated: {} };
        // Command discovery isn't asked: zigbee-herdsman's raw requests wait
        // for a Default Response to it, and a device that supports it sends
        // its own answer instead, so every request would time out
        // (Hans's S60ZBTPG, Zigbee2MQTT 2.14.4). commands_checked: false
        // tells the card to say so rather than "no commands confirmed".
        const attrs = await this._discoverAttributes(ieee, ep, cid).catch(() => null);
        (attrs || []).forEach((a) => {
          const row = { attribute_id: a.id, attribute_name: attrName(a.id) };
          if (a.access != null) row.access = ACCESS(a.access);
          entry.attributes[hex(a.id)] = row;
        });
        if (cid === 0) {
          const values = await this._readBasic(ieee, ep, [3, 6, 0x4000]).catch(() => ({}));
          Object.entries(values).forEach(([id, v]) => {
            const k = hex(Number(id));
            entry.attributes[k] = { ...(entry.attributes[k] || { attribute_id: Number(id), attribute_name: names[1][id] || k, access: "READ" }), attribute_value: v };
          });
        }
        epOut.in_clusters[key] = entry;
      }
      for (const cid of desc.outClusterList || []) {
        const names = ZCL_NAMES[cid] || [null];
        epOut.out_clusters[hex(cid)] = { cluster_id: cid, title: names[0] || ownName(cid), name: names[0] || ownName(cid) };
      }
      endpoints.push(epOut);
    }
    return {
      ieee,
      nwk: hex(e.network_address),
      model: e.model_id || "",
      manufacturer: e.manufacturer || "",
      manufacturer_code: this._mfrCodes.get(ieee) ?? null,
      commands_checked: false,
      endpoints,
    };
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

  // Network tab (beta). Zigbee2MQTT maps the whole network in one request
  // (bridge/request/networkmap, the map its own Network page draws): every
  // router's neighbour table and, with routes, its routing table. That map
  // is turned into the per-router entries the Network tab already uses.
  // One map serves every router read within two minutes, and the last one
  // is kept in this browser so the tab opens with it.

  _meshKey() {
    return `zigbee-network-manager:mesh:${this.mqtt.base}`;
  }

  async meshGet() {
    if (this._meshEntries) return { devices: this._meshEntries };
    try {
      const saved = JSON.parse(window.localStorage.getItem(this._meshKey()) || "null");
      if (saved && saved.devices) {
        this._meshEntries = saved.devices;
        this._meshAt = Date.parse(saved.at) || 0;
      }
    } catch (e) {
      // Storage unavailable: start empty.
    }
    return { devices: this._meshEntries || {} };
  }

  async _networkMap() {
    if (this._meshPending) return this._meshPending;
    if (this._meshEntries && this._meshAt && Date.now() - this._meshAt < 120000 && this._meshFresh) return this._meshEntries;
    this._meshPending = (async () => {
      const res = await this.mqtt.request("networkmap", { type: "raw", routes: true }, 20 * 60000);
      const at = new Date().toISOString();
      this._meshEntries = meshFromNetworkMap(res && res.value, at);
      this._meshAt = Date.now();
      this._meshFresh = true;
      try {
        window.localStorage.setItem(this._meshKey(), JSON.stringify({ at, devices: this._meshEntries }));
      } catch (e) {
        // Too big or unavailable: the map still works for this visit.
      }
      return this._meshEntries;
    })().finally(() => {
      this._meshPending = null;
    });
    return this._meshPending;
  }

  async meshRead(ieee) {
    const entries = await this._networkMap();
    return (
      entries[ieee] || { at: new Date().toISOString(), ok: false, error: "Zigbee2MQTT's network map doesn't include it.", routes: [], neighbours: [] }
    );
  }

  /** Renames the device in Zigbee2MQTT, and its Home Assistant entities
   *  with it (homeassistant_rename), so entity IDs follow the new name. */
  async renameDevice(ieee, name) {
    return this.mqtt.request("device/rename", { from: ieeeToZ2m(ieee), to: String(name).trim(), homeassistant_rename: true });
  }

  // ZHA-only paths (zha-toolkit's Advanced tab, ZHA's "bind everything").
  callToolkit = notAvailable("The Advanced tab (zha-toolkit)");
  nativeBindDevices = notAvailable("Binding every matching cluster at once");
  nativeUnbindDevices = notAvailable("Removing every binding at once");
  /** Removes a device from Zigbee2MQTT (as its frontend's Remove does). */
  async removeZhaDevice(ieee) {
    return this.mqtt.request("device/remove", { id: ieeeToZ2m(ieee), force: false, block: false });
  }
  // Zigbee2MQTT handles firmware updates itself.
  otaClaimants = async () => ({ claimants: [] });
}

// The integration's commands are the same as ZHA Bindings Manager's, under
// this backend's domain (this.domain), so they're shared rather than copied.
[
  "replacePlan",
  "replaceRun",
  "replaceCleanup",
  "evidenceGet",
  "settingsGet",
  "settingsBackup",
  "settingsPlan",
  "settingsApply",
  "settingsImport",
  "watchRepairedDismiss",
  "watchGet",
  "watchPutBack",
  "watchForget",
  "watchPolicy",
  "watchFallback",
  "watchCheckAll",
  "_reportRemoved",
  "reportLeftGroup",
  "deviceScans",
  "activityGet",
].forEach((name) => {
  Z2mApi.prototype[name] = ZhaApi.prototype[name];
});
