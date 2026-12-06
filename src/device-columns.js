/**
 * Devices tab columns (1.13.0): which columns there are, which are shown by
 * default, and the user's choice of columns and their order. Pure: the card
 * supplies the cell values.
 *
 * Saved as { order: [ids], hidden: [ids] } under "device-columns". Unknown ids
 * are dropped, and columns added in a later release are inserted where they
 * belong by default (shown or hidden as their default says), so an older
 * saved choice keeps working.
 */
import { PRODUCT } from "./constants.js";

/** needs: what has to be available for the column to be offered
 *  ("ota", "watch", "mesh"), or null. */
export const DEVICE_COLUMNS = [
  { id: "name", label: "Name", fixed: true, show: true, needs: null, title: "Always shown first." },
  { id: "type", label: "Type", show: true, needs: null, title: "What it is in Home Assistant: light, switch, sensor…" },
  { id: "manufacturer", label: "Manufacturer", show: true, needs: null, title: "" },
  { id: "model", label: "Model", show: true, needs: null, title: "" },
  { id: "area", label: "Area", show: true, needs: null, title: "" },
  { id: "floor", label: "Floor", show: false, needs: null, title: "From the area's floor in Home Assistant." },
  { id: "power", label: "Power", show: true, needs: null, title: "" },
  { id: "role", label: "Role", show: false, needs: null, title: "Coordinator, router (passes messages on) or end device (talks through a parent router)." },
  { id: "bindings", label: "Bindings", show: true, needs: null, title: "How many bindings it has, from the last scan." },
  { id: "lost", label: "Lost", show: false, needs: "watch", title: "Bindings it had before and doesn't any more." },
  { id: "watch", label: "If it loses one", show: false, needs: "watch", title: "What happens when it loses a binding: Off, Tell me or Put back automatically." },
  { id: "lastScan", label: "Last scan", show: true, needs: null, title: "When its bindings were last read, and how it answered." },
  { id: "ota", label: "OTA server", show: true, needs: "ota", title: "The device it asks for firmware updates. It should be the coordinator. Click a cell to check it." },
  { id: "update", label: "Update", show: true, needs: null, title: "Update available: Home Assistant offers an update, ready to install; what it changes, if the community knows. Not offered yet: there is an update (Home Assistant offers it to the same model on the same version), but this device hasn't asked for it yet, so Home Assistant can't install it. Click a tag for details." },
  { id: "firmware", label: "Firmware", show: false, needs: null, title: "Firmware version, from Home Assistant's device registry." },
  { id: "quirk", label: "Quirk", show: false, needs: "zha", title: "The ZHA quirk that adapts the device, if any. Point at it for the full name." },
  { id: "lqi", label: "LQI", show: false, needs: "zha", title: `Link quality of the last message ${PRODUCT.system} received from it (0–255, higher is better).` },
  { id: "rssi", label: "RSSI", show: false, needs: "zha", title: `Signal strength of the last message ${PRODUCT.system} received from it, in dBm (closer to 0 is better).` },
  { id: "lastSeen", label: "Last seen", show: false, needs: "zha", title: `When ${PRODUCT.system} last heard from it.` },
  { id: "available", label: "Available", show: false, needs: null, title: `Whether ${PRODUCT.system} currently considers it available.` },
  { id: "parent", label: "Parent", show: false, needs: "mesh", title: "For a battery device: the router it talks through, from the last network scan." },
  { id: "community", label: "Community database", show: false, needs: null, title: "Whether its model is in the community capabilities database." },
  { id: "ieee", label: "IEEE", show: false, needs: null, title: "Its permanent hardware address." },
  { id: "nwk", label: "Network address", show: false, needs: null, title: "Its short network address, which can change." },
  { id: "manufacturerCode", label: "Manufacturer code", show: false, needs: null, title: "The Zigbee manufacturer code it reports." },
];

const BY_ID = new Map(DEVICE_COLUMNS.map((c) => [c.id, c]));

export const columnById = (id) => BY_ID.get(id) || null;

/** The default choice: every column in its default place, hidden as its default says. */
export function defaultColumns() {
  return { order: DEVICE_COLUMNS.map((c) => c.id), hidden: DEVICE_COLUMNS.filter((c) => !c.show).map((c) => c.id) };
}

/** A saved choice made safe: known ids only, no duplicates, "name" first and
 *  never hidden, and columns it doesn't mention added in their default place. */
export function normaliseColumns(saved) {
  const def = defaultColumns();
  if (!saved || typeof saved !== "object" || !Array.isArray(saved.order)) return def;
  const order = [];
  for (const id of saved.order) if (typeof id === "string" && BY_ID.has(id) && !order.includes(id)) order.push(id);
  const savedHidden = new Set((Array.isArray(saved.hidden) ? saved.hidden : []).filter((id) => BY_ID.has(id)));
  // Columns the saved choice doesn't know (new in a later release): after the
  // column that comes before them by default, with their default visibility.
  DEVICE_COLUMNS.forEach((c, i) => {
    if (order.includes(c.id)) return;
    let at = 0;
    for (let j = i - 1; j >= 0; j--) {
      const k = order.indexOf(DEVICE_COLUMNS[j].id);
      if (k >= 0) {
        at = k + 1;
        break;
      }
    }
    order.splice(at, 0, c.id);
    if (!c.show) savedHidden.add(c.id);
  });
  const rest = order.filter((id) => id !== "name");
  savedHidden.delete("name");
  return { order: ["name", ...rest], hidden: [...savedHidden].filter((id) => id !== "name") };
}

/** Columns that can be offered: those whose needs are met. */
export function availableColumns(layout, have = {}) {
  return normaliseColumns(layout).order.map((id) => BY_ID.get(id)).filter((c) => !c.needs || have[c.needs]);
}

/** Columns to draw, in order. */
export function visibleColumns(layout, have = {}) {
  const l = normaliseColumns(layout);
  const hidden = new Set(l.hidden);
  return availableColumns(l, have).filter((c) => !hidden.has(c.id));
}

/** Show or hide one column. "name" can't be hidden. */
export function setColumnShown(layout, id, shown) {
  const l = normaliseColumns(layout);
  if (id === "name" || !BY_ID.has(id)) return l;
  const hidden = new Set(l.hidden);
  if (shown) hidden.delete(id);
  else hidden.add(id);
  return { order: l.order, hidden: [...hidden] };
}

/** Move a column up (-1) or down (+1) among the others; "name" stays first. */
export function moveColumn(layout, id, delta) {
  const l = normaliseColumns(layout);
  const rest = l.order.filter((x) => x !== "name");
  const i = rest.indexOf(id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= rest.length) return l;
  [rest[i], rest[j]] = [rest[j], rest[i]];
  return { order: ["name", ...rest], hidden: l.hidden };
}

/** Move a column to sit just before another (drag and drop). */
export function moveColumnBefore(layout, id, beforeId) {
  const l = normaliseColumns(layout);
  if (id === "name" || id === beforeId || !BY_ID.has(id)) return l;
  const rest = l.order.filter((x) => x !== "name" && x !== id);
  const at = beforeId == null ? rest.length : rest.indexOf(beforeId);
  rest.splice(at < 0 ? rest.length : at, 0, id);
  return { order: ["name", ...rest], hidden: l.hidden };
}

export function isDefaultColumns(layout) {
  const a = normaliseColumns(layout);
  const d = defaultColumns();
  return a.order.join() === d.order.join() && [...a.hidden].sort().join() === [...d.hidden].sort().join();
}

// --- cell helpers -------------------------------------------------------

/** "Router", "End device", "Coordinator". */
export function roleText(deviceType) {
  if (deviceType === "EndDevice") return "End device";
  return deviceType || "—";
}

/** The quirk as a short name, and the full name for the tooltip.
 *  ZHA reports quirk_class as "module:ClassName" for a classic quirk (for
 *  example "twobtnremote:IkeaRodretRemote2BtnNew") and "module:(Maker / Model)"
 *  for a quirks v2 one (for example "zbm5:(SONOFF / ZBM5-3C-80/86)"). */
export function quirkText(d) {
  if (!d || d.quirk_applied == null) return { text: "—", title: "" };
  if (!d.quirk_applied) return { text: "None", title: "No quirk: ZHA uses the device as it describes itself." };
  const full = String(d.quirk_class || d.quirk_id || "");
  if (!full) return { text: "Applied", title: "" };
  const colon = full.indexOf(":");
  if (colon > 0) {
    const mod = full.slice(0, colon).split(".").pop();
    const rest = full.slice(colon + 1).trim();
    if (rest.startsWith("(")) return { text: `${mod} (v2)`, title: full };
    return { text: rest || mod, title: full };
  }
  if (/CustomDeviceV2$/.test(full)) return { text: d.quirk_id ? `${String(d.quirk_id).split(".").pop()} (v2)` : "v2", title: d.quirk_id || full };
  return { text: full.split(".").pop(), title: full };
}

/** ZHA's last_seen: an ISO string, or seconds since 1970. */
export function lastSeenMs(value) {
  if (value == null || value === "") return null;
  if (typeof value === "number") return value > 1e12 ? value : value * 1000;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : t;
}

export function hex4(n) {
  if (typeof n !== "number" || !Number.isFinite(n)) return n == null ? "—" : String(n);
  return `0x${n.toString(16).padStart(4, "0")}`;
}
