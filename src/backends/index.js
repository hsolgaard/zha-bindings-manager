// Zigbee backends. Everything the card does on the Zigbee network goes
// through one backend object (this._api in card.js), so the same card can
// run on ZHA or, later, Zigbee2MQTT. Each backend provides:
//
//   system                      "zha" | "zigbee2mqtt", used in shared
//                               results (environment.system)
//   registryMatches(ids, ieee)  whether a Home Assistant device-registry
//                               entry is this Zigbee device
//   fetchDevices(), fetchGroups(), fetchClusters(ieee)
//   getDeviceBindings(ieee, opts), bindIeee, unbindIeee, bindGroup,
//   unbindGroup, unbindDirect, removeBindingsOnCluster
//   createGroup, createGroupWithId, addGroupMembers, removeGroupMembers,
//   removeGroups, scanDeviceCommands(ieee, opts)
//   plus the integration-backed calls (watch*, settings*, replace*, ota*,
//   mesh*, evidenceGet, activityGet, deviceScans) where available.
//
// Devices and groups are returned in ZHA's shape (ieee, nwk, manufacturer,
// model, device_type, power_source, lqi, endpoints...), so a new backend
// maps its own format into that shape rather than the card learning two.
import { ZhaApi } from "./zha.js";

export const BACKENDS = { zha: ZhaApi };

/** The backend for this build. The ZHA build always uses ZHA. */
export function createBackend(hass, system = "zha") {
  const Backend = BACKENDS[system];
  if (!Backend) throw new Error(`Unknown Zigbee system: ${system}`);
  return new Backend(hass);
}
