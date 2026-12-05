/**
 * Full-page sidebar panel for the ZHA Bindings Manager integration.
 *
 * The integration registers this element as a custom panel ("ZHA Bindings"
 * in the sidebar) and loads this file only when the panel is opened. It's a
 * thin wrapper: a header like Home Assistant's own pages (with the menu
 * button phones need to open the sidebar) around one zha-binding-map-card.
 * The card gets the same config as a dashboard card without an id, so it
 * reads and writes the same saved data as an existing dashboard card.
 *
 * Home Assistant sets hass, narrow, route and panel on this element.
 */
import { GUIDE_URL, IS_ZHA, PRODUCT } from "./constants.js";
import { viewFromHash, guideUrlFor } from "./deep-link.js";

const STYLE = `
:host { display: block; min-height: 100vh; background: var(--primary-background-color); }
.header {
  display: flex; align-items: center; gap: 4px; height: var(--header-height, 56px); padding: 0 12px;
  background: var(--app-header-background-color, var(--primary-color));
  color: var(--app-header-text-color, var(--text-primary-color, #fff));
  border-bottom: var(--app-header-border-bottom, none);
  box-sizing: border-box; position: sticky; top: 0; z-index: 2;
}
.title { font-size: 20px; font-weight: 400; margin-left: 8px; flex: 1; min-width: 0;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.guide {
  display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;
  color: inherit; text-decoration: none; font-size: 15px;
  padding: 6px 12px; border-radius: 18px; border: 1px solid currentColor; opacity: 0.9;
}
.guide:hover, .guide:focus-visible { opacity: 1; background: rgba(127,127,127,0.15); }
.guide ha-icon { --mdc-icon-size: 20px; }
@media (max-width: 480px) { .guide span { display: none; } .guide { padding: 6px 8px; } }
.content { padding: 8px; box-sizing: border-box; }
`;

export class ZhaBindingsPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._narrow = false;
    this._card = null;
    this._menu = null;
  }

  connectedCallback() {
    if (this._card) return;
    this.shadowRoot.innerHTML = `<style>${STYLE}</style>
      <div class="header"><span class="menu"></span><div class="title">${PRODUCT.name}</div>
        ${
          // The guide is ZHA Bindings Manager's; Zigbee Network Manager has none yet.
          IS_ZHA
            ? `<a class="guide" id="guide" href="${GUIDE_URL}" target="_blank" rel="noopener"
           title="Open the guide to this tab, in a new browser tab"><ha-icon icon="mdi:book-open-variant"></ha-icon><span>Guide</span></a>`
            : ""
        }</div>
      <div class="content"></div>`;
    // ha-menu-button is Home Assistant's own sidebar toggle; it only shows
    // itself when it's needed (narrow screens or a hidden sidebar).
    // The Guide link opens the guide's page for the tab you're on; the tab is
    // in this page's address (#bindings…). Set just before it's followed, so
    // an ordinary click, a middle-click and "open in new tab" all get it.
    const guide = this.shadowRoot.querySelector("#guide");
    const aim = () => { guide.href = guideUrlFor(viewFromHash(window.location.hash) || "graph", GUIDE_URL); };
    if (guide) for (const ev of ["pointerdown", "focus", "click"]) guide.addEventListener(ev, aim);
    this._menu = document.createElement("ha-menu-button");
    this.shadowRoot.querySelector(".menu").appendChild(this._menu);
    this._card = document.createElement(PRODUCT.tag);
    // This page owns its address, so the card keeps the selected tab in it
    // (#bindings…): a reload stays on the same tab.
    this._card.tabInUrl = true;
    if (typeof this._card.setConfig === "function") {
      this._card.setConfig({ type: `custom:${PRODUCT.tag}` });
    }
    this.shadowRoot.querySelector(".content").appendChild(this._card);
    this._apply();
  }

  set hass(hass) {
    this._hass = hass;
    this._apply();
  }

  get hass() {
    return this._hass;
  }

  set narrow(narrow) {
    this._narrow = !!narrow;
    this._apply();
  }

  get narrow() {
    return this._narrow;
  }

  // route and panel are set by Home Assistant; nothing here needs them yet.
  set route(route) {
    this._route = route;
  }

  set panel(panel) {
    this._panel = panel;
  }

  _apply() {
    if (this._menu) {
      this._menu.hass = this._hass;
      this._menu.narrow = this._narrow;
    }
    if (this._card && this._hass) this._card.hass = this._hass;
  }
}
