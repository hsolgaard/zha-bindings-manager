// -----------------------------------------------------------------------
// Firmware updates: "there's an update, should I install it?"
// (PRD - Firmware Updates (Should I Install It), Dec 2026)
//
// Whether an update exists comes from Home Assistant only: the device's own
// update entity (ZHA makes one from its firmware providers, Zigbee2MQTT
// through MQTT discovery). What the update changes comes from the community
// capabilities database, compared endpoint by endpoint, and only where both
// versions can be matched exactly and both were checked for what's claimed.
// Pure functions; the card does the fetching and drawing.
// -----------------------------------------------------------------------

import { CAPABILITY_DB_REPO } from "./capexplorer-constants.js";

/** A 32-bit firmware file version as an integer: from a number, a decimal
 *  string ("4102") or a 0x hex string ("0x00001006"). Anything else (dotted
 *  versions such as "1.0.6", build strings, text) gives null: no guessing. */
export function fileVersionInt(v) {
  if (typeof v === "number") return Number.isInteger(v) && v >= 0 ? v : null;
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (/^0x[0-9a-f]{1,8}$/i.test(s)) return parseInt(s, 16);
  if (/^\d{1,10}$/.test(s)) return Number(s);
  return null;
}

/** Home Assistant's update entity for a device registry entry, or null.
 *  { entityId, installed, latest, installedInt, latestInt, available,
 *    inProgress, releaseUrl, releaseSummary } */
export function updateInfo(hass, deviceRegId) {
  if (!hass || !deviceRegId || !hass.entities || !hass.states) return null;
  for (const [entityId, ent] of Object.entries(hass.entities)) {
    if (!entityId.startsWith("update.") || !ent || ent.device_id !== deviceRegId) continue;
    const st = hass.states[entityId];
    if (!st) continue;
    const a = st.attributes || {};
    const installed = a.installed_version != null ? String(a.installed_version) : null;
    const latest = a.latest_version != null ? String(a.latest_version) : null;
    return {
      entityId,
      installed,
      latest,
      installedInt: fileVersionInt(installed),
      latestInt: fileVersionInt(latest),
      available: st.state === "on" && !!latest && latest !== installed,
      inProgress: a.in_progress === true || typeof a.in_progress === "number" || typeof a.update_percentage === "number",
      releaseUrl: a.release_url || null,
      releaseSummary: a.release_summary || null,
    };
  }
  return null;
}

/** The URL of one device's file in the database. */
export function deviceDocUrl(manufacturerSlug, modelSlug) {
  return `https://raw.githubusercontent.com/${CAPABILITY_DB_REPO}/main/data/${manufacturerSlug}/${modelSlug}.json`;
}

/** Which file version each firmware name stands for, for one model, from
 *  scans that recorded both (the device's own build name and the version
 *  Home Assistant holds for it). Map<int, Set<name>>. Evidence, not a guess. */
export function versionPairs(deviceDoc) {
  const pairs = new Map();
  for (const o of (deviceDoc && deviceDoc.observations) || []) {
    const id = (o && o.identity) || {};
    const n = fileVersionInt(id.registry_firmware);
    if (n == null || !id.sw_build_id) continue;
    if (!pairs.has(n)) pairs.set(n, new Set());
    pairs.get(n).add(String(id.sw_build_id));
  }
  return pairs;
}

/** The database's entries for one firmware file version: entries whose
 *  firmware is itself that number, or a name a scan paired with it. */
export function entriesForVersion(entries, versionInt, pairs) {
  if (versionInt == null) return [];
  return (entries || []).filter((e) => sameVersion(e.firmware, versionInt, pairs));
}

/** Whether a firmware as the database names it is this file version: the
 *  same number, or a name a scan paired with it. */
export function sameVersion(name, versionInt, pairs) {
  if (versionInt == null || name == null) return false;
  if (fileVersionInt(name) === versionInt) return true;
  const names = pairs && pairs.get(versionInt);
  return !!names && names.has(String(name));
}

// ---- plain language -------------------------------------------------------

const hex4 = (n) => `0x${Number(n).toString(16).padStart(4, "0")}`;
const cid = (c) => (typeof c === "number" ? hex4(c) : String(c).toLowerCase());

/** What gaining (or losing) a cluster means, in words. Server side ("in"):
 *  what the device itself can do or report; client side ("out"): what it
 *  can do to other devices. Clusters not listed fall back to their name. */
const IN_MEANING = {
  "0x0004": "can be added to groups",
  "0x0005": "supports scenes",
  "0x0006": "can be switched on and off",
  "0x0008": "can be dimmed",
  "0x0019": "acts as a firmware update server for other devices",
  "0x0020": "supports poll control (a battery device checks in on a schedule)",
  "0x0102": "can be controlled as a blind or cover",
  "0x0201": "works as a thermostat",
  "0x0202": "has fan control",
  "0x0300": "supports colour control",
  "0x0400": "reports light level",
  "0x0402": "reports temperature",
  "0x0405": "reports humidity",
  "0x0406": "reports occupancy",
  "0x0500": "works as an alarm or contact sensor",
  "0x0702": "reports energy use",
  "0x0b04": "reports power, voltage and current",
  "0x0b05": "reports diagnostics",
};
const OUT_MEANING = {
  "0x0005": "can recall scenes on other devices directly",
  "0x0006": "can switch other devices on and off directly",
  "0x0008": "can dim other devices directly",
  "0x0102": "can control blinds directly",
  "0x0300": "can change other lights' colour directly",
};
/** Commands worth saying in words; others use their readable name. */
const COMMAND_MEANING = {
  "0x0006:66": "can switch itself off after a set time",
  "0x0006:64": "supports switching off with an effect",
  "0x0006:65": "can recall its last state when switched on",
  "0x0008:7": "supports stopping a dim part-way",
};
/** Removing these is good news, not a loss. */
const GOOD_TO_LOSE_IN = new Set(["0x0019"]);
/** Client clusters that don't change what a user can do. */
const QUIET_OUT = new Set(["0x0000", "0x0003", "0x0019", "0x000a"]);
/** Server clusters every device has, or that say nothing to a user. */
const QUIET_IN = new Set(["0x0000", "0x0003", "0xfc57"]);

const isMaker = (c) => /^0x[0-9a-f]{4}$/.test(c) && parseInt(c, 16) >= 0xfc00;

const bindable = (outs) => (outs || []).map(cid).filter((c) => OUT_MEANING[c]);

/** A cluster's readable name from an entry, or its id. */
function clusterLabel(entry, c, nameFor) {
  const fromEntry = entry && entry.clusters && entry.clusters[c] && entry.clusters[c].name;
  return (nameFor && nameFor(c)) || fromEntry || c;
}

// ---- the comparison --------------------------------------------------------

/**
 * What changes from one firmware to another, for one model, from the
 * database's entries for each (endpoint by endpoint; Green Power, endpoint
 * 242, left out). Only claims what both versions were checked for:
 * - endpoints and clusters come from the device's own lists, always there;
 * - a command counts as new only if the older version's commands for that
 *   cluster were checked and it wasn't there (absent or present: false);
 * - a setting counts as new only if the older version's attributes for that
 *   cluster were read at all.
 * Returns [{ kind, change: "added"|"removed", endpoint, text, good, bad }],
 * most useful first. nameFor(clusterId) gives a cluster's readable name.
 */
export function compareFirmware(fromEntries, toEntries, { nameFor = null } = {}) {
  const byEp = (list) => {
    const m = new Map();
    for (const e of list || []) if (Number(e.endpoint) !== 242 && !m.has(Number(e.endpoint))) m.set(Number(e.endpoint), e);
    return m;
  };
  const A = byEp(fromEntries);
  const B = byEp(toEntries);
  const out = [];
  if (!A.size || !B.size) return out;
  const allEps = new Set([...A.keys(), ...B.keys()]);

  for (const [ep, b] of B) {
    const a = A.get(ep);
    if (!a) {
      const binds = bindable(b.out_clusters);
      out.push({
        kind: "endpoint",
        change: "added",
        endpoint: ep,
        good: binds.length > 0,
        text: binds.length ? `New endpoint ${ep}: ${binds.map((c) => OUT_MEANING[c]).join(", ")}` : `New endpoint ${ep}`,
      });
      continue;
    }
    // Clusters, both sides.
    for (const [side, meaning, quiet] of [
      ["in_clusters", IN_MEANING, QUIET_IN],
      ["out_clusters", OUT_MEANING, QUIET_OUT],
    ]) {
      const ca = new Set((a[side] || []).map(cid));
      const cb = new Set((b[side] || []).map(cid));
      for (const c of cb) {
        if (ca.has(c) || quiet.has(c)) continue;
        const words = meaning[c];
        const bad = side === "in_clusters" && GOOD_TO_LOSE_IN.has(c);
        out.push({
          kind: "cluster",
          change: "added",
          endpoint: ep,
          cluster: c,
          side,
          good: !bad && !!words,
          bad,
          technical: !words,
          text: words
            ? `${cap(words)}`
            : side === "in_clusters" && isMaker(c)
            ? `Adds the maker's own settings (cluster ${c})`
            : `Adds ${clusterLabel(b, c, nameFor)}`,
        });
      }
      for (const c of ca) {
        if (cb.has(c) || quiet.has(c)) continue;
        const words = meaning[c];
        const good = side === "in_clusters" && GOOD_TO_LOSE_IN.has(c);
        out.push({
          kind: "cluster",
          change: "removed",
          endpoint: ep,
          cluster: c,
          side,
          good,
          bad: !good && !!words,
          technical: !words,
          text: good
            ? `No longer ${words}, so it can't hold up other devices' updates`
            : words
            ? `No longer ${words}`
            : `Drops ${clusterLabel(a, c, nameFor)}`,
        });
      }
    }
    // Commands and settings within clusters both versions have.
    for (const [c, cb] of Object.entries(b.clusters || {})) {
      const key = cid(c);
      const ca = a.clusters && (a.clusters[c] || a.clusters[key]);
      if (!ca) continue;
      const checked = (ca.commands_received_scan_count || 0) > 0;
      if (checked) {
        const before = new Map((ca.commands_received || []).map((r) => [Number(r.id), r]));
        for (const r of cb.commands_received || []) {
          if (!r.present || r.conflicting) continue;
          const old = before.get(Number(r.id));
          if (old && old.present) continue;
          const words = COMMAND_MEANING[`${key}:${Number(r.id)}`];
          out.push({
            kind: "command",
            change: "added",
            endpoint: ep,
            cluster: key,
            good: true,
            technical: !words && !r.name,
            text: words ? `${cap(words)}` : `${clusterLabel(b, key, nameFor)}: accepts "${r.name || `command ${r.id}`}"`,
          });
        }
        if ((cb.commands_received_scan_count || 0) > 0) {
          const after = new Map((cb.commands_received || []).map((r) => [Number(r.id), r]));
          for (const r of ca.commands_received || []) {
            if (!r.present || r.conflicting) continue;
            const now = after.get(Number(r.id));
            if (!now || now.present) continue;
            out.push({
              kind: "command",
              change: "removed",
              endpoint: ep,
              cluster: key,
              bad: true,
              text: `${clusterLabel(a, key, nameFor)}: no longer accepts "${r.name || `command ${r.id}`}"`,
            });
          }
        }
      }
      const attrsA = ca.attributes_confirmed || [];
      if (attrsA.length) {
        const ids = new Set(attrsA.map((x) => Number(x.id)));
        const added = (cb.attributes_confirmed || []).filter((x) => !ids.has(Number(x.id)) && Number(x.id) < 0xfff0);
        if (added.length) {
          // Settings with a known name are news; ones known only by their
          // number go under the technical details.
          const label = isMaker(key) ? "Maker's own settings" : clusterLabel(b, key, nameFor);
          const nameOf = (x) => {
            const n = x.resolved_name || x.name;
            return n && !/^(0x)?[0-9a-f]+$/i.test(n) ? n.replace(/_/g, " ") : null;
          };
          const named = added.filter((x) => nameOf(x));
          const unnamed = added.filter((x) => !nameOf(x));
          const line = (list, words, technical) => ({
            kind: "attribute",
            change: "added",
            endpoint: ep,
            cluster: key,
            good: true,
            technical,
            text: `${label}: ${list.length} new setting${list.length === 1 ? "" : "s"} or reading${list.length === 1 ? "" : "s"} (${words.join(", ")})`,
          });
          if (named.length) out.push(line(named, named.map(nameOf), false));
          if (unnamed.length) out.push(line(unnamed, unnamed.map((x) => `setting ${hex4(x.id)}`), true));
        }
      }
    }
  }
  for (const [ep, a] of A) {
    if (B.has(ep)) continue;
    const binds = bindable(a.out_clusters);
    out.push({ kind: "endpoint", change: "removed", endpoint: ep, bad: true, text: `Endpoint ${ep} is gone${binds.length ? ` (it ${binds.map((c) => OUT_MEANING[c]).join(", ")})` : ""}` });
  }
  // The same change on several endpoints is one finding.
  const merged = new Map();
  for (const f of out) {
    const k = f.kind === "endpoint" ? `${f.kind}|${f.change}|${f.endpoint}` : `${f.kind}|${f.change}|${f.text}`;
    if (merged.has(k)) merged.get(k).endpoints.push(f.endpoint);
    else merged.set(k, { ...f, base: f.text, endpoints: [f.endpoint] });
  }
  const list = [...merged.values()].map((f) => {
    if (f.kind === "endpoint" || allEps.size < 2) return f;
    const eps = [...new Set(f.endpoints)].sort((x, y) => x - y);
    const shared = [...allEps].filter((e) => A.has(e) && B.has(e));
    const label = eps.length === shared.length && eps.length > 1 ? "every endpoint" : eps.length === 1 ? `endpoint ${eps[0]}` : `endpoints ${eps.slice(0, -1).join(", ")} and ${eps[eps.length - 1]}`;
    return { ...f, text: `${f.text} (${label})` };
  });
  const rank = (f) => (f.bad ? 0 : f.kind === "endpoint" ? 1 : f.kind === "command" ? 2 : f.kind === "cluster" ? 3 : 4);
  return list.sort((x, y) => rank(x) - rank(y) || x.endpoint - y.endpoint);
}

function cap(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/** Known issues (data/known-issues.json) for one model that say something
 *  about the offered version: a problem seen on it, or one seen on the
 *  installed version and not on the offered one. Versions are matched by
 *  number, as everywhere else. */
export function issueFindings(knownIssuesDoc, key, fromInt, toInt, pairs = null) {
  const dev = knownIssuesDoc && knownIssuesDoc.devices && knownIssuesDoc.devices[key];
  if (!dev || toInt == null) return [];
  return issueChanges(
    dev.issues,
    (name) => fromInt != null && sameVersion(name, fromInt, pairs),
    (name) => sameVersion(name, toInt, pairs)
  );
}

/** The same, for a device's issues and two versions given as matchers
 *  (the website compares versions by the names scans recorded). */
export function issueChanges(issues, isFrom, isTo) {
  const out = [];
  for (const issue of issues || []) {
    const rows = issue.firmware || [];
    const onTo = rows.find((r) => isTo(r.firmware));
    const onFrom = rows.find((r) => isFrom(r.firmware));
    const reports = (r) => `${r.bad} report${r.bad === 1 ? "" : "s"}`;
    if (onTo && onTo.bad > 0) {
      out.push({ kind: "issue", change: "problem", bad: true, issueId: issue.id, text: `Reported problem: ${issue.title} (${reports(onTo)} on this version${issue.confirmed ? "" : ", not confirmed"})` });
    } else if (onFrom && onFrom.bad > 0 && onTo && onTo.good > 0) {
      out.push({ kind: "issue", change: "fixed", good: true, issueId: issue.id, text: `Fixes a reported problem: ${issue.title.charAt(0).toLowerCase()}${issue.title.slice(1)} (${onTo.good} good report${onTo.good === 1 ? "" : "s"} on this version)` });
    }
  }
  return out;
}

/** Findings for two versions as the database names them, issues first,
 *  without the 0x0019 line a fixed update-server problem already covers. */
export function changesBetween(entries, issues, fromName, toName, { nameFor = null } = {}) {
  const pick = (n) => (entries || []).filter((e) => String(e.firmware) === String(n));
  const iss = issueChanges(issues, (n) => String(n) === String(fromName), (n) => String(n) === String(toName));
  let diff = compareFirmware(pick(fromName), pick(toName), { nameFor });
  if (iss.some((f) => f.change === "fixed" && f.issueId === "scan:ota_server")) {
    diff = diff.filter((f) => !(f.kind === "cluster" && f.cluster === "0x0019" && f.side === "in_clusters" && f.change === "removed"));
  }
  return [...iss.filter((f) => f.bad), ...iss.filter((f) => !f.bad), ...diff];
}

/** One device's update, ready to show. status:
 *  - "findings": the community knows what changes (findings non-empty);
 *  - "same": both versions known, nothing that matters changes;
 *  - "unknown-new": nothing shared for the offered version yet (be the first);
 *  - "unmatched": a version couldn't be matched to the database exactly;
 *  - "no-model": the model isn't in the database. */
/** Adds pairs seen on this network (a device's own scan recorded its build
 *  name while Home Assistant held its version number) to the database's. */
export function withPairs(pairs, extra) {
  const out = new Map([...(pairs || new Map())].map(([k, v]) => [k, new Set(v)]));
  for (const [n, name] of extra || []) {
    if (n == null || !name) continue;
    if (!out.has(n)) out.set(n, new Set());
    out.get(n).add(String(name));
  }
  return out;
}

/** Whether every firmware the database names for a model can be matched to
 *  a version number: then a version with no entries really isn't there. */
export function allNamesPaired(entries, pairs) {
  const known = new Set();
  for (const names of (pairs || new Map()).values()) for (const n of names) known.add(n);
  return [...new Set((entries || []).map((e) => e.firmware).filter(Boolean))].every((f) => fileVersionInt(f) != null || known.has(String(f)));
}

/** The version a device already runs: is it in the database?
 *  status: "in-db", "not-shared" (it isn't), "unmatched" (can't tell),
 *  "no-model" (the model isn't). */
export function assessInstalled({ info, entries, pairs }) {
  const name = info && pairs && pairs.get(info.installedInt) ? [...pairs.get(info.installedInt)][0] : null;
  if (!entries || !entries.length) return { status: "no-model", name };
  if (!info || info.installedInt == null) return { status: "unmatched", name };
  if (entriesForVersion(entries, info.installedInt, pairs).length) return { status: "in-db", name };
  return { status: allNamesPaired(entries, pairs) ? "not-shared" : "unmatched", name };
}

/** Whether the database has this device's model and the firmware it runs
 *  (1.18.5), for every device, update entity or not. Once the installed
 *  version has a name (paired by a scan, or read from the maker's
 *  numbering), a name the database doesn't list means that firmware
 *  hasn't been shared, even if other names can't be matched.
 *  status: "in-db", "not-shared", "unmatched" (can't tell), "no-model". */
export function dbCoverage({ installedInt, entries, pairs }) {
  if (!entries || !entries.length) return { status: "no-model", name: null };
  const name = installedInt != null && pairs && pairs.get(installedInt) ? [...pairs.get(installedInt)][0] : null;
  if (installedInt == null) return { status: "unmatched", name };
  if (entriesForVersion(entries, installedInt, pairs).length) return { status: "in-db", name };
  const names = pairs && pairs.get(installedInt) ? [...pairs.get(installedInt)] : [];
  if (names.length) return { status: entries.some((e) => names.includes(String(e.firmware))) ? "in-db" : "not-shared", name };
  return { status: allNamesPaired(entries, pairs) ? "not-shared" : "unmatched", name };
}

/** The Update column for a device that's up to date: a nudge to share
 *  when its version isn't in the database. */
export function installedTag(s) {
  if (!s || s.status === "in-db") return { text: "Up to date", level: "plain" };
  if (s.status === "not-shared") return { text: `Up to date · ${s.name ? `${s.name} ` : "this version "}not shared yet`, level: "info" };
  if (s.status === "no-model") return { text: "Up to date · model not shared yet", level: "info" };
  // "unmatched": the version may well be in the database under its name;
  // the card just can't tell which. Not the owner's problem to solve.
  return { text: "Up to date", level: "plain" };
}

export function assessUpdate({ info, entries, pairs, knownIssues, key, nameFor }) {
  if (!info || !info.available) return null;
  const nameOf = (n) => (pairs && pairs.get(n) ? [...pairs.get(n)][0] : null);
  const base = { info, findings: [], status: "no-model", names: { from: nameOf(info.installedInt), to: nameOf(info.latestInt) } };
  if (!entries || !entries.length) return base;
  if (info.latestInt == null || info.installedInt == null) return { ...base, status: "unmatched" };
  const toEntries = entriesForVersion(entries, info.latestInt, pairs);
  const fromEntries = entriesForVersion(entries, info.installedInt, pairs);
  const issues = issueFindings(knownIssues, key, info.installedInt, info.latestInt, pairs);
  if (!toEntries.length) {
    // Nothing for the offered version: either nobody has shared it, or the
    // database's versions can't all be matched, so it may be there unnamed.
    const status = issues.length ? "findings" : allNamesPaired(entries, pairs) ? "unknown-new" : "unmatched";
    return { ...base, findings: issues, status, needScanOfNew: true, scanPaired: !!(pairs && pairs.get(info.latestInt)) };
  }
  let diff = fromEntries.length ? compareFirmware(fromEntries, toEntries, { nameFor }) : [];
  // A fixed "update server" problem already says what losing 0x0019 means.
  if (issues.some((f) => f.change === "fixed" && f.issueId === "scan:ota_server")) {
    diff = diff.filter((f) => !(f.kind === "cluster" && f.cluster === "0x0019" && f.side === "in_clusters" && f.change === "removed"));
  }
  const findings = [...issues.filter((f) => f.bad), ...issues.filter((f) => !f.bad), ...diff];
  if (!fromEntries.length) return { ...base, findings, status: findings.length ? "findings" : "unmatched", fromUnknown: true };
  return { ...base, findings, status: findings.length ? "findings" : "same", scannedBoth: true };
}

/** A short tag for the Devices tab and the notice. */
export function updateTag(a) {
  if (!a) return null;
  const bad = a.findings.find((f) => f.bad && f.kind === "issue");
  if (bad) return { text: "Reported problem", level: "warn" };
  if (a.status === "findings") {
    const plain = a.findings.filter((f) => !f.technical);
    if (!plain.length) return { text: "Technical changes", level: "info" };
    const good = plain.filter((f) => f.good).length;
    const lost = plain.filter((f) => f.bad).length;
    if (good && !lost) return { text: `${good} improvement${good === 1 ? "" : "s"}`, level: "good" };
    if (lost && !good) return { text: `${lost} thing${lost === 1 ? "" : "s"} removed`, level: "warn" };
    return { text: `${plain.length} change${plain.length === 1 ? "" : "s"}`, level: "info" };
  }
  if (a.status === "same") return { text: "No changes found", level: "info" };
  if (a.status === "unknown-new") return { text: `${(a.names && a.names.to) || "New version"} not shared yet`, level: "info" };
  return { text: "Update available", level: "info" };
}

/** Findings as HTML: plain-language lines first, the technical ones (a
 *  cluster or setting only known by its number) folded under Details.
 *  esc escapes text. Shared by the card and the website. */
export function findingsHtml(findings, esc) {
  const icon = (f) => (f.bad ? "⚠" : f.good ? "✓" : "•");
  const li = (f) => `<li class="${f.bad ? "fw-bad" : f.good ? "fw-good" : ""}">${icon(f)} ${esc(f.text)}</li>`;
  const plain = (findings || []).filter((f) => !f.technical);
  const tech = (findings || []).filter((f) => f.technical);
  return `${plain.length ? `<ul class="fw-findings">${plain.map(li).join("")}</ul>` : `<p class="hint">Only technical changes: settings and features known only by their number so far.</p>`}${
    tech.length
      ? `<details class="fw-tech"${plain.length ? "" : " open"}><summary>Technical details (${tech.length})</summary><ul class="fw-findings">${tech.map(li).join("")}</ul>
          <p class="hint">Settings and features the maker added for its own use. Home Assistant or Zigbee2MQTT may offer some of them as options once they support this version.</p></details>`
      : ""
  }`;
}

// ---- What Zigbee2MQTT says (data/z2m-features.json) ----------------------
// Zigbee2MQTT's device definitions say what they offer a device on each
// firmware (actions, settings, readings). That's a claim, not scan
// evidence: always shown as "Zigbee2MQTT says", apart from the scans.

const dotted = (s) => typeof s === "string" && /^\d+(\.\d+)+$/.test(s);
function cmpDotted(a, b) {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d < 0 ? -1 : 1;
  }
  return 0;
}

/** What Zigbee2MQTT says changes from one firmware to another for a model.
 *  toName may be null (an offered version nobody has named yet): then it's
 *  everything after fromName, including firmware newer than any scan.
 *  Returns { added, removed, newer, sourceVersion } or null. */
export function z2mChanges(doc, key, fromName, toName = null) {
  const m = doc && doc.models && doc.models[key];
  if (!m || !dotted(fromName) || (toName != null && !dotted(toName))) return null;
  const steps = (m.changes || []).filter((c) => cmpDotted(c.from, fromName) >= 0 && (toName == null || cmpDotted(c.to, toName) <= 0));
  let newer = false;
  if (m.newer && (toName == null || cmpDotted(toName, m.newer.from) > 0) && cmpDotted(fromName, m.newer.from) <= 0) {
    steps.push(m.newer);
    newer = true;
  }
  if (!steps.length) return null;
  const key2 = (f) => `${f.kind}:${f.id}`;
  const added = new Map();
  const removed = new Map();
  for (const s of steps) {
    for (const f of s.added || []) {
      if (removed.has(key2(f))) removed.delete(key2(f));
      else added.set(key2(f), f);
    }
    for (const f of s.removed || []) {
      if (added.has(key2(f))) added.delete(key2(f));
      else removed.set(key2(f), f);
    }
  }
  if (!added.size && !removed.size) return null;
  return { added: [...added.values()], removed: [...removed.values()], newer, sourceVersion: doc.source_version || null };
}

/** The Zigbee2MQTT block: actions, then settings, then readings. */
export function z2mHtml(z, esc, { confirmed = false, newerText = "firmware newer than anyone has shared" } = {}) {
  if (!z) return "";
  const group = (list, kind) => list.filter((f) => f.kind === kind);
  const names = (list) => list.map((f) => `<span title="${esc(f.description || "")}">${esc(f.label)}</span>`).join(", ");
  const lines = [];
  const acts = group(z.added, "action");
  const sets = group(z.added, "setting");
  const reads = group(z.added, "reading");
  if (acts.length) lines.push(`<li class="fw-good">✓ New actions: ${names(acts)}</li>`);
  if (sets.length) lines.push(`<li class="fw-good">✓ New settings: ${names(sets)}</li>`);
  if (reads.length) lines.push(`<li class="fw-good">✓ New readings: ${names(reads)}</li>`);
  if (z.removed.length) lines.push(`<li class="fw-bad">⚠ No longer offered: ${names(z.removed)}</li>`);
  return `<div class="fw-z2m">
    <p><strong>Zigbee2MQTT says</strong>${z.newer ? ` (for ${esc(newerText)})` : ""}:</p>
    <ul class="fw-findings">${lines.join("")}</ul>
    <p class="hint">${confirmed ? "Owners have shared reports on this version." : "Not confirmed by an owner yet."} ${
      acts.length
        ? "Actions are events Zigbee2MQTT passes to Home Assistant for automations: they need Home Assistant. Only presses a device sends as standard commands can also be bound to another device."
        : ""
    } From Zigbee2MQTT's device definitions${z.sourceVersion ? ` (zigbee-herdsman-converters ${esc(z.sourceVersion)})` : ""}.</p>
  </div>`;
}

// ---- a maker's own numbering ---------------------------------------------
// Learned by the database's index rebuild (.github/scripts/firmware-names.cjs
// in zigbee-capabilities) from scans that recorded both a version's number
// and its name, published as data/firmware-formats.json. Keep FORMATS the
// same as there. Shown as "read from the number": never filed as evidence.

export const FORMATS = {
  "nibble.nibble.byte": (n) => (n <= 0xffff ? `${(n >> 12) & 15}.${(n >> 8) & 15}.${n & 255}` : null),
  "byte.byte.byte": (n) => (n <= 0xffffff ? `${(n >> 16) & 255}.${(n >> 8) & 255}.${n & 255}` : null),
  "byte.byte.byte.byte": (n) => `${(n >>> 24) & 255}.${(n >> 16) & 255}.${(n >> 8) & 255}.${n & 255}`,
  decimal: (n) => String(n),
};

const makerSlug = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** A version's name from its maker's learned numbering, or null. */
export function formatName(formats, manufacturer, n) {
  const rule = formats && formats[makerSlug(manufacturer)];
  const fn = rule && FORMATS[rule.format];
  return fn && n != null ? fn(n) : null;
}

/** Names read from the number for these versions, as extra pairs for
 *  withPairs, only where no scan has paired them: [[n, name], ...]. */
export function formatPairs(formats, manufacturer, ints, pairs) {
  return [...new Set(ints)]
    .filter((n) => n != null && !(pairs && pairs.get(n) && pairs.get(n).size))
    .map((n) => [n, formatName(formats, manufacturer, n)])
    .filter(([, name]) => name);
}

/** How to show a version Home Assistant holds: { text, title }. Its name
 *  from a scan when paired, else from the maker's numbering, else as it is. */
export function firmwareLabel(version, { pairs, formats, manufacturer } = {}) {
  if (version == null || version === "") return { text: "", title: "" };
  const v = String(version);
  const n = fileVersionInt(v);
  if (n == null) return { text: v, title: "" };
  const paired = pairs && pairs.get(n) && [...pairs.get(n)][0];
  if (paired) return { text: `${paired} (${v})`, title: `A scan recorded this version as ${paired}.` };
  const read = formatName(formats, manufacturer, n);
  if (read) {
    const rule = formats[makerSlug(manufacturer)];
    return {
      text: `${read} (${v})`,
      title: `Read from the number: ${rule.pairs} scans of ${manufacturer} devices that recorded both show its versions are numbered this way.`,
    };
  }
  return { text: v, title: "" };
}
