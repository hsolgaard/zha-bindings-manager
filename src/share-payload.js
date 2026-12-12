// 1.19.0: sharing to the community database without the paste step, and
// one review for every kind of submission.
//
// GitHub can only pre-fill an issue from a link of a few thousand
// characters, so big submissions used to be copied for the person to paste
// (and some submitted the issue without pasting). Now, when the plain JSON
// doesn't fit, it's compressed (raw DEFLATE, base64url) into a
// ```zcd-deflate block that the database's import workflow unpacks back to
// exactly the same JSON. Copy and paste is left only for the rare
// submission that's too big even compressed.
//
// Transparency: the review shows a plain-language summary built from the
// record itself (so it can't drift from what's sent), a fixed line on what's
// never included, and the full JSON one click away. The issue body carries
// the same summary as text above the encoded block, with a link to a page
// that decodes it in the browser. Pure logic, no DOM.

import { deflateSync, strToU8 } from "fflate";
import { CAPABILITY_DB_REPO } from "./capexplorer-constants.js";
import { PRODUCT } from "./constants.js";
import { escapeHtml } from "./utils.js";

export const URL_LIMIT = 6000;
export const ENCODED_FENCE = "zcd-deflate";
export const CHECK_PAGE = "https://zigbee.solgaard.uk/check.html";
export const NEVER_INCLUDED = "device, room or area names, IEEE or network addresses, entity IDs, or anything that identifies your home";

/** Compact JSON, raw-deflated and base64url-encoded (no padding). */
export function encodeRecord(record) {
  const bytes = deflateSync(strToU8(JSON.stringify(record)), { level: 9 });
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const named = (m) => [m && m.manufacturer, m && m.model].filter(Boolean).join(" ") || "Unknown device";

/** What a record contains, in plain language, from the record itself:
 *  { items: [...], never }. Works for scans, binding reports and network
 *  reports; anything else gets a generic line. */
export function shareSummary(record) {
  const r = record || {};
  const items = [];
  if (r.kind === "network_report") {
    const n = r.network || {};
    const devices = (r.devices || []).length;
    const changed = (r.devices || []).filter((d) => d.address_changes).length;
    items.push(
      `${plural(devices, "device")} (${plural(n.routers || 0, "router")}, ${plural(n.end_devices || 0, "end device")}): make, model, firmware, power source and role. Devices are numbered d1, d2… instead of named.`
    );
    items.push(`${plural(changed, "device")} with address changes, as hours since recording started (no dates or times of day).`);
    items.push(`${plural((r.pairs || []).length, "remote and light pair")} with press counts, and ${plural((r.misses || []).length, "missed press", "missed presses")}.`);
    if (r.period && r.period.days) items.push(`Recorded over ${r.period.days} days.`);
  } else if (r.kind === "binding_report") {
    const b = r.bindings || [];
    const count = (w) => b.filter((x) => x.works === w).length;
    const answers = [
      count("yes") && `${count("yes")} work`,
      count("some") && `${count("some")} some of the time`,
      count("no") && `${count("no")} don't work`,
      count("not_sure") && `${count("not_sure")} not sure`,
      b.filter((x) => x.withdrawn).length && `${b.filter((x) => x.withdrawn).length} to remove`,
    ].filter(Boolean);
    items.push(`${plural(b.length, "binding")}: the make, model and firmware at each end, the endpoints and clusters, and whether the device accepted it.`);
    if (answers.length) items.push(`Your answers on whether they work: ${answers.join(", ")}.`);
    if (b.some((x) => [x.source, x.target].some((e) => e && (e.quirk || (e.settings || []).length))))
      items.push("Each device's setup: the quirk loaded for it and which Configuration settings it has, by the integration's own names.");
    if (b.some((x) => x.seen)) items.push("Press counts from lost-binding watching, where they were recorded.");
  } else if (r.endpoints) {
    const id = r.identity || {};
    const fw = id.sw_build_id || id.registry_firmware;
    const scanned = r.endpoints.filter((e) => e.scanned).length;
    items.push(`${named(r)}${fw ? `, firmware ${fw}` : ""}.`);
    items.push(
      scanned === r.endpoints.length
        ? `${plural(r.endpoints.length, "endpoint")} with the clusters, commands and attributes the device supports.`
        : `${plural(r.endpoints.length, "endpoint")}: ${scanned} with the commands checked, the rest with the clusters the device declares.`
    );
    if (r.device) items.push("Its role (router or end device), power source, manufacturer code and the quirk in use.");
    const ob = r.observed || {};
    if (ob.bindings)
      items.push(`Its binding table, summarised: ${plural(ob.bindings.count || 0, "binding")}, the kind of target and the models it's bound to (never which device).`);
    if (ob.update_server) items.push("Where it gets firmware updates from: the coordinator, or another device's model.");
  } else {
    items.push("The details shown in full below.");
  }
  if (r.environment)
    items.push(
      `Your setup: ${r.environment.system === "zigbee2mqtt" ? "Zigbee2MQTT" : "Home Assistant"} and card versions, and the coordinator's model and firmware.`
    );
  if (r.installation_id) items.push("An installation ID: a random code made once for this Home Assistant, so submissions from the same home can be grouped. It doesn't identify you.");
  return { items, never: NEVER_INCLUDED };
}

/** The GitHub issue for a submission: { url, tooLong, encoded, body, pretty,
 *  summary }. Plain JSON when it fits in the link, compressed when only that
 *  fits, and a paste placeholder (tooLong) when neither does. `body` is the
 *  pretty JSON block, which is what's copied for pasting. */
export function issueRequest({ title, labels, record, intro = `Shared from ${PRODUCT.name}.` }) {
  const base = `https://github.com/${CAPABILITY_DB_REPO}/issues/new?title=${encodeURIComponent(title)}${
    labels ? `&labels=${encodeURIComponent(labels)}` : ""
  }`;
  const pretty = "```json\n" + JSON.stringify(record, null, 2) + "\n```";
  const summary = shareSummary(record);
  const withBody = (text) => `${base}&body=${encodeURIComponent(text)}`;

  const plain = withBody(`${intro}\n\n\`\`\`json\n${JSON.stringify(record)}\n\`\`\``);
  if (plain.length <= URL_LIMIT) return { url: plain, tooLong: false, encoded: false, body: pretty, pretty, summary };

  const text =
    `${intro}\n\n**What's in it**\n${summary.items.map((i) => `- ${i}`).join("\n")}\n\n**Never included:** ${summary.never}.\n\n` +
    `The data below is compressed so it fits in a link. It's exactly what was reviewed before sharing, and decodes back to plain JSON: ${CHECK_PAGE}\n\n` +
    "```" + ENCODED_FENCE + "\n" + encodeRecord(record) + "\n```";
  const packed = withBody(text);
  if (packed.length <= URL_LIMIT) return { url: packed, tooLong: false, encoded: true, body: pretty, pretty, summary };

  return {
    url: withBody(`${intro} Paste the copied JSON below this line:\n\n`),
    tooLong: true,
    encoded: false,
    body: pretty,
    pretty,
    summary,
  };
}

/** The review shown before anything is shared: the summary, what's never
 *  included, and the full data folded away with a Copy button
 *  (.share-full-copy, wired by the caller). */
export function shareReviewHtml(req, { open = false } = {}) {
  const s = req.summary || shareSummary(null);
  const note = req.encoded
    ? `This is exactly what will be shared. To fit in a GitHub link, it's compressed before it's sent: on GitHub it shows as a block of letters and numbers, and the database unpacks it back to exactly this. You can check it yourself at <a href="${CHECK_PAGE}" target="_blank" rel="noopener">zigbee.solgaard.uk/check.html</a>.`
    : req.tooLong
    ? "This is exactly what will be shared. It's too big to fill in the issue for you, so it's copied for you to paste."
    : "This is exactly what will be shared, as it will appear in the GitHub issue.";
  return `<div class="share-review">
    <strong>What's shared</strong>
    <ul class="share-review-items">${s.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>
    <p class="share-review-never"><strong>Never included:</strong> ${escapeHtml(s.never)}.</p>
    <details class="share-review-full"${open ? " open" : ""}><summary>Show full data</summary>
      <p class="hint">${note}</p>
      <textarea class="ep-cmd-share-json" readonly rows="10">${escapeHtml(req.pretty || "")}</textarea>
      <button class="btn btn-small share-full-copy" type="button">Copy</button>
    </details>
  </div>`;
}
