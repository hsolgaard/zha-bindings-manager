// Bundles src/index.js (the real source, split into modules) into
// zha-binding-map-card.js — the single file Home Assistant/Lovelace
// actually loads as a resource. Not minified deliberately: this is a small
// HACS card, not a large app, and an unminified bundle stays readable if
// anyone opens it in HA's own file browser or on GitHub, same as the
// original hand-written single file always was.
const esbuild = require("esbuild");
const fs = require("fs");
const path = require("path");
const pkg = require("./package.json");
const { execSync } = require("child_process");

// Builds from any branch other than main or a release branch carry a tag
// (branch and commit) next to the version, so a test build can be told
// apart from the release on screen. Releases carry none.
function buildTag() {
  try {
    const branch = execSync("git rev-parse --abbrev-ref HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    if (branch === "main" || branch.startsWith("release/")) return "";
    const sha = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    return `${branch.replace(/^.*\//, "")}@${sha}`;
  } catch (e) {
    return "";
  }
}
const BUILD_TAG = JSON.stringify(buildTag());
// Each product can be at its own stage: package.json "productVersions" gives
// a build its own version (Zigbee Network Manager in beta while ZHA Bindings
// Manager and the scanner are released, for example).
const versionFor = (system) => ((pkg.productVersions || {})[system]) || pkg.version;
const CARD_VERSION_FOR = (system) => JSON.stringify(versionFor(system));
const watch = process.argv.includes("--watch");

// docs/ is the standalone zigbee-capabilities website (GitHub Pages, see
// README). It imports capexplorer.js and capexplorer-constants.js directly
// as plain ES modules — no bundler, no build step of its own — so those
// two files just need to be identical copies of the real source, not a
// separate maintained fork that can drift. Copied on every build rather
// than symlinked so docs/ stays a normal, self-contained static directory
// (GitHub Pages doesn't reliably follow symlinks anyway).
function syncCapexplorerToDocs() {
  const files = ["capexplorer.js", "capexplorer-constants.js", "device-answers.js", "firmware-updates.js"];
  fs.mkdirSync("docs", { recursive: true });
  for (const file of files) {
    fs.copyFileSync(path.join("src", file), path.join("docs", file));
  }
  console.log(`Synced ${files.join(", ")} into docs/`);
}

// esbuild orders bundled output by execution order — the entry file's own
// top-level code (src/index.js's header comment, CARD_VERSION, the
// console.info banner) ends up AFTER everything it imports, not at the top
// of the file the way it read in the original hand-written single file.
// `banner` is esbuild's supported fix: text injected verbatim at the very
// start of the output, independent of module order. Keeps the version
// visible at a glance (HACS file browser, GitHub, a quick look) the same
// way it always was — pulled from package.json so there's one place to
// bump, not two that can drift out of sync.
const BANNER = `/**
 * ZHA Bindings Manager
 * --------------------
 * A visual manager for Zigbee (ZHA) direct bindings: a graph/table overview
 * of every binding on your network, plus drag-and-drop bind/unbind.
 *
 * GENERATED FILE — built from src/ via \`npm run build\` (see build.js).
 * Don't hand-edit this file directly; edit the source in src/ and rebuild.
 *
 * The custom element itself is still named/typed "zha-binding-map-card"
 * (see customElements.define() and window.customCards.push() below) — that
 * must never change, since it's what dashboard YAML references
 * (\`type: custom:zha-binding-map-card\`).
 *
 * This card is a UI layer on top of two things that already exist on your
 * Home Assistant install:
 *   1. The native ZHA websocket API (read-only device/cluster/group info).
 *   2. The "zha_toolkit" custom integration (https://github.com/mdeweerd/zha-toolkit),
 *      used for the actual bind / unbind / "read binding table" operations.
 *
 * zha_toolkit MUST be installed (via HACS) and working for bind/unbind/scan
 * to function. See README.md for details.
 *
 * Version: ${pkg.version}
 *
 * Copyright (C) 2026 Hans Solgaard
 * SPDX-License-Identifier: AGPL-3.0-only
 * Source: https://github.com/hsolgaard/zha-bindings-manager
 */`;

const options = {
  entryPoints: ["src/index.js"],
  bundle: true,
  outfile: "zha-binding-map-card.js",
  format: "iife",
  target: "es2020",
  minify: false,
  legalComments: "none",
  banner: { js: BANNER },
  define: { __ZIGBEE_SYSTEM__: JSON.stringify("zha"), __BUILD_TAG__: BUILD_TAG, __CARD_VERSION__: CARD_VERSION_FOR("zha") },
};

// Zigbee Network Manager for Zigbee2MQTT: the same source with the
// Zigbee2MQTT backend, its own element name and its own file.
const Z2M_BANNER = `/**
 * Zigbee Network Manager for Zigbee2MQTT
 * --------------------------------------
 * GENERATED FILE — built from src/ via \`npm run build\` (see build.js).
 * Talks to Zigbee2MQTT through Home Assistant's MQTT integration.
 * Dashboard YAML: \`type: custom:zigbee-network-manager-card\`
 *
 * Version: ${versionFor("zigbee2mqtt")}
 *
 * Copyright (C) 2026 Hans Solgaard
 * SPDX-License-Identifier: AGPL-3.0-only
 * Source: https://github.com/hsolgaard/zha-bindings-manager
 */`;
const z2mOptions = {
  ...options,
  outfile: "zigbee-network-manager.js",
  banner: { js: Z2M_BANNER },
  define: { __ZIGBEE_SYSTEM__: JSON.stringify("zigbee2mqtt"), __BUILD_TAG__: BUILD_TAG, __CARD_VERSION__: CARD_VERSION_FOR("zigbee2mqtt") },
};

// Zigbee Capabilities Scanner: the same source again, showing only the
// check-and-share screen, for ZHA or Zigbee2MQTT (picked when it loads).
const SCANNER_BANNER = Z2M_BANNER.replace("Zigbee Network Manager for Zigbee2MQTT\n * --------------------------------------", "Zigbee Capabilities Scanner\n * ---------------------------")
  .replace("Talks to Zigbee2MQTT through Home Assistant's MQTT integration.", "Works with ZHA (needs zha-toolkit) or Zigbee2MQTT (through Home Assistant's MQTT integration).")
  .replace("custom:zigbee-network-manager-card", "custom:zigbee-capabilities-scanner-card")
  .replace(`Version: ${versionFor("zigbee2mqtt")}`, `Version: ${versionFor("auto")}`);
const scannerOptions = {
  ...options,
  outfile: "zigbee-capabilities-scanner.js",
  banner: { js: SCANNER_BANNER },
  define: { __ZIGBEE_SYSTEM__: JSON.stringify("auto"), __BUILD_TAG__: BUILD_TAG, __CARD_VERSION__: CARD_VERSION_FOR("auto") },
};

async function run() {
  if (watch) {
    const ctx = await esbuild.context(options);
    await ctx.watch();
    // One-time sync on watch startup only — esbuild's watch mode doesn't
    // expose a rebuild hook here to resync on every subsequent change, so
    // a plain `node build.js` (no --watch) right before shipping is what
    // actually guarantees docs/ is current.
    syncCapexplorerToDocs();
    console.log("Watching src/ for changes — Ctrl+C to stop.");
  } else {
    await esbuild.build(options);
    console.log("Built zha-binding-map-card.js from src/index.js");
    await esbuild.build(z2mOptions);
    console.log("Built zigbee-network-manager.js from src/index.js");
    await esbuild.build(scannerOptions);
    console.log("Built zigbee-capabilities-scanner.js from src/index.js");
    syncCapexplorerToDocs();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
