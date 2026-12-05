// Naming a device and putting it in a room, from the card (Zigbee Network
// Manager). Zigbee2MQTT gives new devices their address as a name, so a
// fresh device shows up as 0xa4c1…; this is the one place to fix that and
// the room at the same time, without visiting Zigbee2MQTT's own frontend.

/** True while a device is still called by its address. */
export function needsName(d) {
  const names = [d && d.user_given_name, d && d.name].filter(Boolean);
  if (!names.length) return true;
  return names.every((n) => /^0x[0-9a-f]{16}$/i.test(String(n).trim()) || String(n).trim().toLowerCase() === String(d.ieee || "").toLowerCase());
}

/** Zigbee2MQTT uses the name as part of MQTT topics, so it refuses a few
 *  characters. Returns the problem in plain words, or null. */
export function nameProblem(name) {
  const n = String(name || "").trim();
  if (!n) return "Give it a name.";
  if (/[#+]/.test(n)) return "Names can't contain # or +.";
  if (/^\/|\/$/.test(n)) return "Names can't start or end with /.";
  if (/^0x[0-9a-f]{16}$/i.test(n)) return "That's an address, not a name.";
  if (n.length > 100) return "That name is too long.";
  return null;
}

/** Home Assistant's areas grouped by floor (lowest floor first), for a
 *  room picker. Areas without a floor come last. */
export function areaChoices(hass) {
  const areas = Object.values((hass && hass.areas) || {});
  const floors = Object.values((hass && hass.floors) || {});
  const byName = (a, b) => String(a.name).localeCompare(String(b.name));
  const groups = floors
    .slice()
    .sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || byName(a, b))
    .map((f) => ({ floor: f.name, areas: areas.filter((a) => a.floor_id === f.floor_id).sort(byName) }))
    .filter((g) => g.areas.length);
  const loose = areas.filter((a) => !a.floor_id || !floors.some((f) => f.floor_id === a.floor_id)).sort(byName);
  if (loose.length) groups.push({ floor: floors.length ? "No floor" : null, areas: loose });
  return groups;
}
