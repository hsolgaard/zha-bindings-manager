/**
 * Entry point for the build (see ../build.js). Source lives in ./src as real
 * modules; `npm run build` bundles this file and everything it imports into
 * the single zha-binding-map-card.js file Home Assistant actually loads.
 * The project header comment and version banner shown at the top of that
 * generated file come from build.js's BANNER, not from here — edit build.js
 * if you need to change that text, and bump CARD_VERSION below (kept in
 * sync with package.json's "version") when cutting a release.
 */

/* eslint-disable no-console */

import { ZhaBindingMapCard } from "./card.js";
import { ZhaBindingsPanel } from "./panel.js";
import { CARD_VERSION, BUILD_TAG, IS_ZHA, IS_SCANNER, ZIGBEE_SYSTEM, PRODUCT } from "./constants.js";

// Logged once per script load (not per card instance) so you can confirm
// which build is actually active straight from the browser console —
// useful given HACS caches a pre-gzipped copy of this file that can go
// stale if you ever drop a replacement in manually.
console.info(
  `%c ${PRODUCT.tag.toUpperCase()} %c v${CARD_VERSION}${BUILD_TAG ? ` ${BUILD_TAG}` : ""} `,
  "color: white; background: #039be5; font-weight: 700; border-radius: 3px 0 0 3px;",
  "color: #039be5; background: white; font-weight: 700; border-radius: 0 3px 3px 0;"
);

// A browser can define an element only once. If another copy of this card
// already did (typically the HACS card plus the copy the ZHA Bindings
// Manager integration ships), step aside instead of throwing, and say which
// version is actually running. The integration raises a Repairs issue for
// this case too.
const CARD_TAG = PRODUCT.tag;
const existingCard = customElements.get(CARD_TAG);
if (existingCard) {
  console.warn(
    `${PRODUCT.name}: card v${CARD_VERSION} was not loaded because v${existingCard.cardVersion || "unknown"} ` +
      "is already loaded on this page. This happens when the card is installed twice (from HACS and through " +
      "the ZHA Bindings Manager integration). See Settings → Repairs."
  );
} else {
  ZhaBindingMapCard.cardVersion = CARD_VERSION;
  customElements.define(CARD_TAG, ZhaBindingMapCard);
  registerCardPicker();
}

// The integration's sidebar panel (see panel.js). Harmless in a card-only
// install: nothing uses it unless the integration registers the panel.
// The integration's sidebar page (see panel.js): zha-bindings-manager-panel
// or zigbee-network-manager-panel. The scanner has none.
if (PRODUCT.panelTag && !customElements.get(PRODUCT.panelTag)) {
  customElements.define(PRODUCT.panelTag, ZhaBindingsPanel);
}

function registerCardPicker() {
  window.customCards = window.customCards || [];
  window.customCards.push({
    // NOTE: "type" and the customElements.define() name above must never change —
    // existing dashboards reference `custom:zha-binding-map-card` in their YAML.
    // Only the display name/description below (shown in the card picker and HACS)
    // reflect the "ZHA Bindings Manager" project name.
    type: PRODUCT.tag,
    name: PRODUCT.subtitle ? `${PRODUCT.name} ${PRODUCT.subtitle}` : PRODUCT.name,
    description: IS_SCANNER
      ? "Check what your Zigbee devices really support and share it with the Zigbee Capabilities Database. Works with ZHA and Zigbee2MQTT."
      : IS_ZHA
      ? "Visual manager for ZHA Zigbee direct bindings — graph/table overview plus drag-and-drop bind/unbind, built on top of zha-toolkit."
      : "Your Zigbee2MQTT network in Home Assistant: devices, live bindings, groups and health, by room and floor.",
  });
}
