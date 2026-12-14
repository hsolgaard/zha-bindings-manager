export const STYLE = `
/* Zigbee Capabilities Scanner: one screen, no managing. */
.scanner-mode .tabs, .scanner-mode #btn-scan, .scanner-mode #btn-rescan-settings,
.scanner-mode #storage-mode-badge, .scanner-mode #search { display: none !important; }
.scanner-intro p { margin: 4px 0 8px; }
.scanner-table { width: 100%; border-collapse: collapse; margin-top: 8px; }
.scanner-table th, .scanner-table td { text-align: left; padding: 8px 6px; border-bottom: 1px solid var(--divider-color, #e0e0e0); vertical-align: middle; }
.scanner-table td:last-child { text-align: right; white-space: nowrap; }
#scanner-filter { max-width: 320px; }
:host { display:block; max-width:100%; }
.card {
  background: var(--ha-card-background, var(--card-background-color, #fff));
  border-radius: var(--ha-card-border-radius, 12px);
  box-shadow: var(--ha-card-box-shadow, none);
  border: 1px solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
  padding: 12px 16px 16px;
  color: var(--primary-text-color);
  font-family: var(--paper-font-body1_-_font-family, inherit);
  box-sizing: border-box; max-width:100%; overflow-x:hidden;
}
.toolbar { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px; }
.tabs { display:flex; gap:4px; flex-wrap:wrap; }
/* Any element that would otherwise force the card wider than the screen
   (a wide table, a long unbreakable label) scrolls within itself instead. */
.table-scroll { max-width:100%; overflow-x:auto; -webkit-overflow-scrolling:touch; }
.tab {
  background: none; border: none; padding: 6px 12px; border-radius: 8px;
  color: var(--secondary-text-color); cursor: pointer; font-weight:500;
}
.tab.active { background: var(--primary-color); color: var(--text-primary-color, #fff); }
.search {
  flex: 1 1 120px; min-width: 120px; padding: 6px 10px; border-radius: 8px;
  border: 1px solid var(--divider-color, #ccc); background: var(--card-background-color);
  color: var(--primary-text-color);
}
.btn {
  border: 1px solid var(--divider-color, #ccc); background: var(--card-background-color);
  color: var(--primary-text-color); border-radius: 8px; padding: 6px 12px; cursor: pointer; font-size: 0.9em;
}
a.btn { display:inline-block; text-decoration:none; }
.btn:hover { filter: brightness(0.97); }
.btn:disabled { opacity: 0.6; cursor: default; }
.btn-primary { background: var(--primary-color); color: var(--text-primary-color, #fff); border-color: transparent; }
.btn-danger { background: var(--error-color, #db4437); color: #fff; border-color: transparent; }
.btn-small { padding: 3px 8px; font-size: 0.8em; }
.status { margin: 4px 0 10px; padding: 8px 12px; border-radius: 8px; font-size: 0.9em; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.status-info { background: rgba(3,169,244,0.12); color: var(--primary-text-color); }
.status-success { background: rgba(76,175,80,0.15); color: var(--primary-text-color); }
.status-error { background: rgba(244,67,54,0.15); color: var(--primary-text-color); }
.status-text { flex: 1; }
.status-close {
  flex: none; border: none; background: transparent; cursor: pointer; font-size: 1.1em;
  line-height: 1; padding: 0 2px; color: inherit; opacity: 0.6;
}
.status-close:hover { opacity: 1; }
.scan-cell { display:flex; flex-direction:column; align-items:flex-start; gap:4px; min-width:150px; }
.scan-cell-status { font-size:0.85em; }
.scan-cell-failed .scan-cell-status, .scan-cell-never .scan-cell-status { color: var(--error-color, #db4437); }
.scan-cell-partial .scan-cell-status { color: var(--warning-color, #ff9800); }
.scan-cell-ok .scan-cell-status { color: var(--success-color, #4caf50); }
.scan-wake-hint { font-size:0.78em; color: var(--secondary-text-color); font-style:italic; }
.scan-cell-btn { align-self:flex-start; }
.view { display:none; }
.view.active { display:block; }
.graph-toolbar { display:flex; align-items:center; gap:14px; flex-wrap:wrap; margin-bottom:6px; font-size:0.85em; }
.graph-toolbar .row { display:flex; align-items:center; gap:4px; cursor:pointer; user-select:none; }
.spacer { flex:1; }
.scan-info { font-size: 0.85em; white-space: nowrap; }
.storage-mode-badge { font-size: 0.8em; white-space: nowrap; }
.card-version { font-size: 0.8em; white-space: nowrap; text-decoration: none; }
.card-version:hover { text-decoration: underline; }
.filter-panel { display:none; border:1px solid var(--divider-color, #e0e0e0); border-radius:10px;
  padding:10px 12px 12px; margin-bottom:10px; background: var(--secondary-background-color, #fafafa); }
.filter-panel.open { display:block; }
.filter-group { margin-bottom:8px; }
.filter-group-title { font-size:0.72em; text-transform:uppercase; letter-spacing:.04em;
  color: var(--secondary-text-color); margin-bottom:5px; }
.chips { display:flex; flex-wrap:wrap; gap:6px; }
.chip { border:1px solid var(--divider-color, #ccc); background: var(--card-background-color);
  color: var(--primary-text-color); border-radius: 999px; padding: 3px 10px; font-size: 0.78em; cursor: pointer; }
.chip:hover { filter: brightness(0.97); }
.chip.active { background: var(--primary-color); color: var(--text-primary-color, #fff); border-color: transparent; }
/* Base (in-dashboard card) graph height scales with viewport so it isn't
   cramped on a laptop-sized window, but stays reasonable on small screens. */
.graph-wrap { position:relative; width:100%; height: clamp(420px, 62vh, 820px); border-radius: 10px; overflow:hidden;
  background: var(--secondary-background-color, #fafafa); border: 1px solid var(--divider-color, #e0e0e0); }
#graph-svg { width:100%; height:100%; touch-action:none; cursor: grab; }
/* Fullscreen mode: card takes over the whole browser viewport, graph fills
   all remaining vertical space after the toolbars. */
.card.fullscreen {
  position: fixed; inset: 0; z-index: 1000; border-radius: 0;
  display: flex; flex-direction: column; overflow: auto;
}
.card.fullscreen #view-graph.active { display:flex; flex-direction:column; flex:1; min-height:0; }
.card.fullscreen .graph-wrap { flex:1; height:auto; min-height: 260px; }

/* Floor plan tab */
.fp-image-row { flex: 1 1 320px; display:flex; align-items:center; gap:6px; }
.fp-image-row input { flex:1; padding:5px 8px; border-radius:6px; border:1px solid var(--divider-color, #ccc);
  background: var(--card-background-color); color: var(--primary-text-color); }
.floorplan-layout { display:flex; gap:10px; align-items:stretch; }
.fp-sidebar { flex: 0 0 180px; width:180px; border:1px solid var(--divider-color, #e0e0e0); border-radius:10px;
  padding:8px; overflow-y:auto; max-height: clamp(420px, 62vh, 820px);
  background: var(--secondary-background-color, #fafafa); }
.fp-unplaced-list { display:flex; flex-direction:column; gap:6px; }
.fp-chip { border:1px solid var(--divider-color, #ccc); background: var(--card-background-color);
  color: var(--primary-text-color); border-radius:8px; padding:5px 8px; font-size:0.8em; cursor:grab; user-select:none; }
.fp-chip:active { cursor:grabbing; }
.floorplan-layout .graph-wrap { flex:1; min-width:0; }
.fp-ghost { position:fixed; z-index:2000; background: var(--primary-color); color: var(--text-primary-color, #fff);
  padding:4px 10px; border-radius:8px; font-size:0.8em; pointer-events:none; box-shadow:0 4px 12px rgba(0,0,0,0.3); }
.card.fullscreen #view-floorplan.active { display:flex; flex-direction:column; flex:1; min-height:0; }
.card.fullscreen #view-floorplan.active .floorplan-layout { flex:1; min-height:0; }
.card.fullscreen #view-floorplan.active .graph-wrap { height:auto; }
.card.fullscreen #view-floorplan.active .fp-sidebar { max-height:none; }
.graph-empty { position:absolute; inset:0; display:none; align-items:center; justify-content:center; color: var(--secondary-text-color); }
.hint { font-size: 0.8em; color: var(--secondary-text-color); margin: 8px 2px 0; }
.node { cursor: grab; }
.node-shape { stroke: var(--card-background-color, #fff); stroke-width: 2; }
.node-device { fill: #607d8b; }
.node-coordinator { fill: #ffb300; }
.node-group { fill: none; stroke: #8e24aa; stroke-width: 2.5; }
.node.drop-target .node-shape { filter: drop-shadow(0 0 6px var(--primary-color)); stroke: var(--primary-color); }
.node-icon { font-size: 18px; pointer-events:none; }
.node-role-badge-bg { fill: var(--card-background-color, #fff); stroke: #8e24aa; stroke-width: 1.5; }
.node-role-badge-icon { pointer-events:none; }
.node-label { font-size: 11px; text-anchor: middle; fill: var(--primary-text-color); pointer-events:none; }
.node-label.node-label-hidden { opacity: 0; }
.node:hover .node-label.node-label-hidden { opacity: 1; paint-order: stroke; stroke: var(--card-background-color, #fff); stroke-width: 3px; }
/* Floor Plan labels sit on an arbitrary uploaded image, not the card's own
   background, so trusting the theme's text color (as the Map view safely
   does) can go invisible — e.g. dark theme = light text, sitting on a white
   blueprint. A halo outline in the card's background color keeps the label
   readable against light or dark image content either way. */
.fp-node .node-label {
  paint-order: stroke;
  stroke: var(--card-background-color, #fff);
  stroke-width: 3px;
  stroke-linejoin: round;
}
.edge { stroke-width: 2.5; cursor:pointer; opacity: 0.85; }
.edge:hover { stroke-width: 4; opacity: 1; }
/* Reporting-type bindings (see _isControlBinding) — only ever drawn when
   "Show reporting-only bindings" is on, so they need to read as secondary
   background info rather than compete with real control arrows. */
.edge-reporting { stroke-width: 1.2; stroke-dasharray: 4,3; opacity: 0.45; }
.edge-reporting:hover { stroke-width: 2; opacity: 0.8; }
/* Distinct from both control (solid) and reporting (faint dashed) — this
   binding hasn't been classified yet (device not cluster-scanned, or the
   cluster isn't declared on this endpoint at all), and stays visible by
   default same as control, just visually flagged as unresolved. */
.edge-unknown { stroke-width: 1.6; stroke-dasharray: 2,2; opacity: 0.7; }
.edge-unknown:hover { stroke-width: 2.2; opacity: 1; }
.stale-banner { margin-bottom:10px; padding:8px 12px; border-radius:8px; background: rgba(255,152,0,0.14); font-size:0.9em;
  display:flex; flex-direction:column; gap:6px; }
.pending-banner { background: rgba(255,193,7,0.16); }
.flow-steps { display:flex; flex-wrap:wrap; gap:6px 14px; list-style:none; padding:0; margin:0 0 12px; font-size:0.85em; color: var(--secondary-text-color); }
.flow-steps li.active { color: var(--primary-text-color); font-weight:600; }
.flow label { display:block; margin:8px 0; }
.flow-targets { max-height: 320px; overflow:auto; border:1px solid var(--divider-color, rgba(127,127,127,0.3)); border-radius:8px; padding:4px 8px; }
.flow .flow-target { display:flex; align-items:center; gap:8px; margin:4px 0; }
.flow .flow-target .muted { margin-left:auto; font-size:0.85em; }
.flow-known, .flow-result, .flow-share, .flow-callout { padding:8px 12px; border-radius:8px; margin:8px 0; }
.flow-tag { display:inline-block; font-size:0.8em; padding:0 6px; margin-left:6px; border-radius:8px; background: rgba(255,152,0,0.16); color: var(--warning-color, #c77700); }
.flow-suggested { display:inline-block; font-size:0.8em; padding:0 6px; margin-left:6px; border-radius:8px; background: rgba(33,150,243,0.14); color: var(--primary-color, #1976d2); }
.flow-known-unknown { background: rgba(127,127,127,0.12); }
.flow-known-works, .flow-result-success { background: rgba(76,175,80,0.14); }
.bshare-ans { border-radius: 6px; font-weight: 500; }
.bshare-ans-yes { background: rgba(46, 125, 50, 0.16); color: #1b5e20; }
.bshare-ans-some { background: rgba(255, 160, 0, 0.18); color: #8a5300; }
.bshare-ans-no { background: rgba(211, 47, 47, 0.15); color: #b71c1c; }
.bshare-ans-not_sure, .bshare-ans-none { background: rgba(127, 127, 127, 0.12); }
.bshare-ans-withdrawn { background: rgba(127, 127, 127, 0.12); text-decoration: line-through; }
.bshare-ans option { background: var(--card-background-color, #fff); color: var(--primary-text-color, #212121); text-decoration: none; }
.bshare-chip { display: inline-block; padding: 1px 8px; border-radius: 10px; font-size: 0.9em; margin: 2px 2px 0 0; }
.bshare-scan-offer { margin: 10px 0; padding: 10px 12px; border-radius: 8px; border: 1px solid rgba(3,169,244,0.35); background: rgba(3,169,244,0.06); }
.bshare-scan-offer .hint { margin: 4px 0 8px; }
.bshare-scan-row { display: block; padding: 3px 0; }
.bshare-scan-list { list-style: none; padding: 0; margin: 6px 0 0; }
.bshare-scan-list li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 4px 0; }
.bshare-odd { margin-top: 4px; color: var(--warning-color, #b26a00); font-size: 0.9em; }
.bshare-needs { outline: 2px solid var(--warning-color, #ffa000); outline-offset: 1px; border-radius: 4px; }
.bshare-missing { color: var(--warning-color, #b26a00); }
.bshare-copy-failed { color: var(--warning-color, #b26a00); flex-basis: 100%; }
.bshare-done-json { width: 100%; box-sizing: border-box; font-family: var(--code-font-family, monospace); font-size: 0.85em; }
.bshare-done-copy { margin: 8px 0; }
.db-tag { font-size: 0.85em; white-space: nowrap; }
a.db-miss { color: var(--info-color, #1976d2); }
.db-shared { color: var(--success-color, #2e7d32); }
.bshare-summary { padding: 10px 12px; border-radius: 8px; background: rgba(3,169,244,0.08); margin: 8px 0; }
.bs-change { margin-left: 6px; font-size: 0.85em; }
.flow-known-mixed, .flow-result-info { background: rgba(3,169,244,0.12); }
.flow-known-problems, .flow-result-warning { background: rgba(255,152,0,0.18); }
.flow-share, .flow-callout { background: rgba(3,169,244,0.10); }
.flow-undo { padding:8px 12px; border-radius:8px; margin:8px 0; border:1px solid var(--divider-color, #e0e0e0); }
.flow-undo .flow-callout { margin:0 0 4px; }
.flow-undo-group { display:flex; gap:6px; align-items:center; margin-top:6px; }
.flow-pitfalls { margin:8px 0; }
.flow-pitfalls summary { cursor:pointer; font-weight:600; }
.flow-pitfalls ul, .flow-clusters, .flow-log { margin:6px 0; padding-left:20px; }
.flow-mode { border:none; padding:0; margin:8px 0; }
.flow-mode legend { font-weight:600; padding:0; }
.flow-support { display:block; font-size:0.85em; margin:0 0 6px 24px; }
.flow-support-warning { color: var(--warning-color, #c77700); }
.flow-log { list-style:none; padding-left:0; }
.flow-log li { margin:3px 0; }
.adv-group-support { margin:4px 0 8px; padding:6px 10px; border-radius:6px; font-style:normal; }
.adv-group-support-ok { background: rgba(76,175,80,0.12); }
.adv-group-support-info { background: rgba(3,169,244,0.12); }
.adv-group-support-warning, .adv-group-support-empty { background: rgba(255,152,0,0.18); }
.adv-group-support-unknown { opacity: 0.8; }
.pending-list { margin:0; padding-left:20px; }
.status-warning { background: rgba(255,152,0,0.16); color: var(--primary-text-color); }
.status .status-action { margin-left:8px; flex:0 0 auto; }
.bshare-banner { background: rgba(76,206,172,0.12); }
.bs-tag { font-size:0.8em; padding:1px 6px; border-radius:10px; white-space:nowrap; }
.bs-shared { background: rgba(76,206,172,0.18); color:#2e9e83; }
.bs-accepted { background: rgba(33,150,243,0.14); color: var(--primary-color, #03a9f4); }
.bs-refused { background: rgba(255,179,0,0.2); color:#b26a00; }
.bshare-table td { vertical-align: top; }
/* Each answer sits on its binding's first line, with a line between bindings (1.18.5) */
.bshare-table th { text-align: left; font-weight: 500; color: var(--secondary-text-color); font-size: 0.9em; padding-bottom: 2px; }
.bshare-table tbody tr + tr td { border-top: 1px solid var(--divider-color, #e0e0e0); }
.bshare-table td:last-child { white-space: nowrap; }
.bshare-group { margin: 10px 0; }
.capexp-bshare-line { margin: 6px 0; font-size: 0.9em; }
.row-actions { white-space: nowrap; }
.fw-banner { background: rgba(33,150,243,0.12); }
.fw-tag { font-size:0.85em; padding:1px 6px; border-radius:10px; white-space:nowrap; }
.fw-good { background: rgba(76,206,172,0.18); color:#2e9e83; }
.fw-warn { background: rgba(255,179,0,0.2); color:#b26a00; }
.fw-info { background: rgba(33,150,243,0.14); color: var(--primary-color, #03a9f4); }
a.fw-tag { text-decoration:none; }
.drawer-fw { border-left:3px solid var(--primary-color, #03a9f4); padding-left:10px; }
.fw-findings { list-style:none; padding-left:0; margin:6px 0; }
.fw-findings li { margin:3px 0; }
.fw-findings li.fw-good { background:none; color: inherit; }
.fw-findings li.fw-bad { color:#b26a00; }
.fw-tech { margin:4px 0 8px; }
.ep-fw { margin:10px 0; }
.fw-z2m { margin-top:8px; }
.ep-fw-hint { font-size:0.85em; margin:6px 0; line-height:1.5; }
.fw-tech summary { cursor:pointer; color: var(--secondary-text-color); font-size:0.9em; }
.stale-row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.stale-row > span { flex: 1 1 260px; }
.lost-banner { background: rgba(219,68,55,0.10); }
/* 1.12.0: re-paired devices, lost rows, configuration backups, update servers */
.repaired-row { border-bottom: 1px solid var(--divider-color, #e0e0e0); padding-bottom: 6px; margin-bottom: 6px; }
.ota-banner { background: rgba(255,152,0,0.14); }
/* 1.20.0: help the community */
.help-banner { background: rgba(3,169,244,0.10); }
.help-row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.help-row .help-summary { flex:1; min-width:200px; font-weight:500; }
.help-list { list-style:none; padding:0; margin:6px 0 0; }
.help-list > li { padding:8px 0; border-top:1px solid var(--divider-color, #e0e0e0); }
.help-list .help-q { font-weight:500; }
.help-list .help-why { font-size:0.9em; margin:2px 0; }
.help-list .help-actions { display:flex; gap:6px; flex-wrap:wrap; margin-top:4px; }
.help-level { font-size:0.85em; color: var(--secondary-text-color); margin:10px 0 0; font-weight:500; }
.ota-row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.ota-row .ota-summary { flex:1; min-width: 200px; font-weight:500; }
.ota-details p { margin: 8px 0 6px; }
.ota-claimants { display:flex; flex-wrap:wrap; gap:6px; }
.devices-toolbar { display:flex; align-items:center; gap:8px; margin: 4px 0 8px; }
.devices-toolbar .spacer { flex:1; }
.devices-table td code { font-size: 0.85em; }
.col-picker { list-style:none; margin: 8px 0; padding:0; max-height: 60vh; overflow:auto; border:1px solid var(--divider-color, #e0e0e0); border-radius:6px; }
.col-pick { display:grid; grid-template-columns: 18px minmax(140px, 200px) 1fr auto; align-items:center; gap:8px; padding:6px 10px; border-bottom:1px solid var(--divider-color, #eee); background: var(--card-background-color, #fff); }
.col-pick:last-child { border-bottom:none; }
.col-pick[draggable="true"] { cursor: grab; }
.col-pick.dragging { opacity:0.5; }
.col-pick.drop-target { box-shadow: inset 0 2px 0 var(--primary-color, #03a9f4); }
.col-pick.fixed { opacity:0.75; }
.col-grip { color: var(--secondary-text-color, #888); user-select:none; }
.col-pick label { display:flex; align-items:center; gap:6px; font-weight:500; }
.col-desc { font-size:0.85em; }
.col-moves { display:flex; gap:4px; }
@media (max-width: 600px) {
  .col-pick { grid-template-columns: 18px 1fr auto; }
  .col-desc { display:none; }
}
tr.lost-row td { background: rgba(219,68,55,0.05); }
tr.lost-row s { color: var(--error-color, #db4437); }
.lost-since { font-size: 0.8em; margin-top: 2px; }
.drawer-repaired p { margin: 0 0 8px; }
.drawer-settings-actions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.drawer-ota p { margin: 4px 0 8px; }
.drawer-ota-claim { color: #b26a00; background: rgba(255,179,0,0.14); padding: 6px 8px; border-radius: 6px; }
.ota-warning { color: #b26a00; font-weight: 500; }
.ota-ok { color: var(--success-color, #43a047); }
td.ota-cell.ota-warning { color: #b26a00; font-weight: 500; }
td.ota-cell.ota-unknown, td.ota-cell.ota-none, td.ota-cell.ota-info { color: var(--secondary-text-color, #727272); }
td.ota-cell .ota-cell-link { color: inherit; text-decoration: underline dotted; text-underline-offset: 3px; cursor: pointer; }
td.ota-cell.ota-unknown .ota-cell-link { color: var(--primary-color, #03a9f4); text-decoration: none; }
td.ota-cell .ota-cell-link:hover { text-decoration: underline; }
.settings-pickers { display: flex; flex-wrap: wrap; gap: 12px; margin: 4px 0 10px; }
.settings-pick { display: flex; gap: 6px; align-items: center; }
.settings-pick { flex-wrap: wrap; min-width: 0; max-width: 100%; }
.settings-pick select { max-width: 100%; min-width: 0; }
.settings-table tr.settings-ep td { font-weight: 600; background: var(--secondary-background-color, #f5f5f5); }
.settings-table tr.settings-cluster td { font-style: italic; padding-left: 12px; }
.settings-table tr.settings-same td, .settings-table tr.settings-not_on_device td, .settings-table tr.settings-not_read td { color: var(--secondary-text-color, #727272); }
.settings-table tr.settings-differs td:nth-child(3) { font-weight: 600; }
.lost-list { margin-top:8px; display:flex; flex-direction:column; gap:8px; }
.lost-device { padding:6px 8px; border-radius:6px; background: var(--card-background-color, rgba(255,255,255,0.6)); }
.lost-device-head { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.lost-device-head .muted { flex: 1 1 160px; }
.lost-device ul { margin:4px 0 0 0; padding-left:18px; }
.lost-device li { margin:2px 0; }
a.health-chip-lost { text-decoration:none; cursor:pointer; }
.drawer-lost { margin:0 0 6px 0; padding-left:18px; }
.drawer-lost-policy { display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:8px; font-size:0.9em; }
.drawer-lost-expect { margin-top:4px; font-size:0.88em; }
.drawer-lost-expect ul { margin:4px 0; padding-left:18px; }
.answers-locked { opacity: 0.85; }
.answers-preview { margin:6px 0; padding-left:18px; font-size:0.9em; }
.answers-preview li { margin:3px 0; }
.answers-form { display:flex; flex-direction:column; gap:8px; }
.answers-q { display:flex; flex-direction:column; gap:3px; font-size:0.92em; }
.answers-q select, .answers-q input, .answers-q textarea { max-width:100%; font:inherit; }
.answers-other { margin-top:2px; }
.answers-use { margin:4px 0; font-size:0.92em; }
.answers-use summary { cursor:pointer; }
.answers-list, .answers-tips { margin:4px 0; padding-left:18px; }
.answers-list li { margin:2px 0; }
.answers-tips li { font-style:italic; }
.answers-rating { color:#b26a00; }
.btn.disabled { opacity:0.5; pointer-events:auto; cursor:not-allowed; }
.table-filter-info { display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin-bottom:8px; padding:6px 10px;
  border-radius:8px; background: rgba(76,154,255,0.12); font-size:0.85em; }
.dir-cell { white-space:nowrap; font-weight:600; }
.dir-cell.dir-outbound { color: var(--primary-color); }
.dir-cell.dir-inbound { color: var(--secondary-text-color); }
.table-toolbar { display:flex; align-items:center; gap:8px; margin-bottom:8px; font-size:0.85em; flex-wrap:wrap; }
.health-filters { display:flex; gap:6px; flex-wrap:wrap; }
.removed-note { color: var(--error-color, #db4437); font-weight:600; font-size:0.9em; }
.removed-note code { font-weight:400; }
.bindings-table { width:100%; border-collapse: collapse; font-size: 0.9em; }
.bindings-table th, .bindings-table td { text-align:left; padding: 8px 10px; border-bottom: 1px solid var(--divider-color, #eee); }
.bindings-table th[data-sort] { cursor: pointer; user-select: none; white-space: nowrap; }
.bindings-table th[data-sort]:hover { color: var(--primary-color); }
.bindings-table th.sort-asc::after { content: " \\25B2"; font-size: 0.75em; }
.bindings-table th.sort-desc::after { content: " \\25BC"; font-size: 0.75em; }
.health-summary { display:flex; align-items:center; gap:10px; margin-bottom:10px; padding:8px 12px;
  border-radius:8px; background: var(--secondary-background-color, #fafafa); border:1px solid var(--divider-color, #eee);
  font-size:0.85em; flex-wrap:wrap; }
.health-summary-title { font-weight:600; }
.health-chip { display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:12px; font-size:0.9em; }
.health-badge { border:none; border-radius:12px; padding:4px 10px; font-size:0.85em; cursor:pointer; white-space:nowrap; }
.health-ok, .health-badge.health-ok, .health-chip.health-ok { background: rgba(76,206,172,0.15); color: #2e9e83; }
.health-info, .health-badge.health-info, .health-chip.health-info { background: rgba(76,154,255,0.15); color: #2f6fce; }
.health-warning, .health-badge.health-warning, .health-chip.health-warning { background: rgba(255,179,0,0.18); color: #b26a00; }
.health-error, .health-badge.health-error, .health-chip.health-error { background: rgba(219,68,55,0.15); color: var(--error-color, #db4437); }
.src-link { color: var(--primary-color); cursor: pointer; text-decoration: none; }
.src-link:hover { text-decoration: underline; }
.muted { color: var(--secondary-text-color); }
.dot { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:4px; vertical-align:middle; }
.advanced-form-wrap { display:flex; gap:16px; flex-wrap:wrap; align-items:flex-start; }
.advanced-form { display:flex; flex-direction:column; gap:10px; flex: 1 1 340px; max-width: 480px; }
.advanced-form label { display:flex; flex-direction:column; gap:4px; font-size:0.85em; color: var(--secondary-text-color); }
.advanced-form select, .advanced-form input { padding:6px 8px; border-radius:6px; border:1px solid var(--divider-color, #ccc);
  background: var(--card-background-color); color: var(--primary-text-color); }
.advanced-side { display:flex; flex-direction:column; gap:12px; flex: 1 1 280px; min-width:0; }
.advanced-panel { border:1px solid var(--divider-color, #e0e0e0); border-radius:10px; padding:8px 10px;
  background: var(--secondary-background-color, #fafafa); }
.advanced-binding-list { display:flex; flex-direction:column; gap:6px; font-size:0.85em; max-height:280px; overflow-y:auto; margin-top:6px; }
.advanced-binding-row { display:flex; align-items:center; gap:6px; padding:5px 8px; border-radius:6px;
  background: var(--card-background-color); }
.advanced-empty { color: var(--secondary-text-color); font-size:0.85em; padding:4px 0 0; margin:0; }
.dialog { position: fixed; inset:0; display:none; z-index: 20; align-items:center; justify-content:center; }
.dialog.open { display:flex; }
.dialog-backdrop { position:absolute; inset:0; background: rgba(0,0,0,0.4); }
.dialog-panel { position:relative; background: var(--card-background-color, #fff); color: var(--primary-text-color);
  border-radius: 12px; padding: 16px 18px; width: min(560px, 92vw); max-height: 82vh; overflow:auto; box-shadow: 0 8px 30px rgba(0,0,0,0.3); }
.dialog-panel.wide { width: min(760px, 94vw); }
.dialog-header { display:flex; align-items:center; justify-content:space-between; font-weight:600; margin-bottom:10px; }
.row { display:flex; align-items:center; gap:6px; font-size:0.92em; }
.dialog-actions { display:flex; gap:8px; margin-top:14px; }
.detail-table td { padding: 4px 8px; font-size: 0.9em; }

/* Device drawer (1.4.0): side panel opened by clicking a device anywhere. */
.drawer { position: fixed; top:0; right:0; bottom:0; width: min(400px, 100vw); z-index: 15;
  background: var(--card-background-color, #fff); color: var(--primary-text-color);
  box-shadow: -6px 0 24px rgba(0,0,0,0.25); transform: translateX(105%); transition: transform 0.18s ease-out;
  display:flex; flex-direction:column; }
.drawer.open { transform: none; }
.drawer-header { display:flex; align-items:center; justify-content:space-between; gap:8px; font-weight:600;
  padding: 14px 16px 10px; border-bottom: 1px solid var(--divider-color, rgba(0,0,0,0.12)); }
.drawer-body { overflow-y:auto; padding: 12px 16px 24px; font-size: 0.92em; }
.drawer-head { display:flex; gap:12px; align-items:flex-start; }
.drawer-photo { width: 84px; height: 84px; object-fit: contain; flex: 0 0 auto; border-radius: 8px;
  background: var(--secondary-background-color, #f5f5f5); }
.drawer-tags { display:flex; flex-wrap:wrap; gap:4px; margin-bottom:4px; }
.drawer-tags .chip { cursor: default; }
.drawer-body { overflow-x:hidden; }
.drawer-head > div { flex: 1 1 auto; min-width: 0; }
.drawer-facts { width:100%; table-layout: fixed; }
.drawer-facts td { overflow-wrap: anywhere; vertical-align: top; }
.drawer-facts td:first-child { color: var(--secondary-text-color); width: 42%; }
.drawer-check { display:flex; align-items:flex-start; gap:8px; margin-top:8px; font-size:0.95em; }
.drawer-check input { flex: 0 0 auto; margin-top:3px; }
.drawer-facts .scan-cell { display:block; }
.map-route-banner { margin: 6px 0; padding: 8px 10px; border-left: 4px solid var(--primary-color); background: var(--secondary-background-color, #f5f5f5); border-radius: 6px; font-size: 13px; display:flex; gap:8px; align-items:flex-start; flex-wrap: wrap; }
.map-route-banner .map-route-text { flex: 1 1 260px; }
.map-route-hop { stroke-width: 5; stroke-dasharray: 10 6; opacity: .9; pointer-events: stroke; }
.map-route-lqi { font-size: 12px; font-weight: 700; paint-order: stroke; stroke: var(--card-background-color, #fff); stroke-width: 3px; }
.node.map-route-node .node-shape { stroke: var(--primary-color); stroke-width: 4; }
.groups-head { display:flex; gap:12px; align-items:flex-start; flex-wrap:wrap; margin: 8px 0 12px; }
.groups-head p { flex: 1 1 320px; margin: 0; }
.group-card { border: 1px solid var(--divider-color, #e0e0e0); border-radius: 10px; padding: 10px 12px; margin-bottom: 10px; }
.group-card.group-focus { border-color: var(--primary-color); box-shadow: 0 0 0 2px var(--primary-color); }
.group-card-head { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
.group-card-head .spacer { flex: 1; }
.group-cols { display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; margin-top: 8px; }
.groups-list { list-style:none; padding:0; margin: 4px 0; }
.groups-list li { display:flex; align-items:center; gap:6px; flex-wrap:wrap; padding: 3px 0; }
.groups-list li .btn { margin-left:auto; }
.groups-reasons { margin: 4px 0 8px; padding-left: 18px; }
.groups-reasons li { margin: 2px 0; }
.groups-pick { display:flex; flex-direction:column; gap:4px; max-height: 260px; overflow:auto; margin: 6px 0; }
.drawer-db-missing { color: var(--warning-color, #b26a00); font-weight: 500; }
.drawer-section { margin-top: 16px; }
.drawer-section-title { font-weight: 600; margin-bottom: 6px; }
.drawer-rel { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:6px; }
.drawer-rel li { display:flex; flex-wrap:wrap; gap:4px 8px; align-items:baseline; }
.drawer-clusters { font-size: 0.85em; }
.drawer-empty { margin: 0; }
.drawer-problems ul { margin: 0 0 6px; padding-left: 18px; }
.drawer-problems .health-error { color: var(--error-color, #db4437); }
.drawer-problems .health-warning { color: var(--warning-color, #f4b400); }
.drawer-actions { display:flex; flex-direction:column; align-items:stretch; gap:8px; }
.drawer-actions .btn { text-align:center; text-decoration:none; }
.drawer-share { border: 1px solid var(--divider-color, rgba(0,0,0,0.12)); border-radius: 8px; padding: 8px 12px; }
.drawer-share ol { padding-left: 18px; margin: 6px 0; }
.drawer-share li { margin-bottom: 4px; }
.ep-check-all { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px; }
.flow-group-choice label { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
.flow-group-choice input[type="text"], .flow-group-choice select { flex: 1 1 180px; min-width: 0; }
.adv-guided-hint { display:block; line-height:1.5; }

/* Experimental (1.5.0 local build): Network tab and route check. */
.exp-badge { display:inline-block; font-size:0.7em; font-weight:600; letter-spacing:0.02em; padding:1px 6px; border-radius:8px;
  margin-left:4px; vertical-align:middle; color: var(--warning-color, #ffa000); border:1px solid var(--warning-color, #ffa000); }
.tab-beta { font-size:0.62em; font-weight:500; margin-left:2px; opacity:0.75; letter-spacing:0.02em; color: inherit; }
.mesh-intro p { margin: 0 0 8px; }
.mesh-toolbar { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.mesh-progress { display:flex; align-items:center; gap:8px; margin:6px 0; font-size:0.9em; }
.mesh-progress:empty { display:none; }
.mesh-layout { display:flex; gap:16px; align-items:flex-start; margin-top:8px; }
.mesh-picture { flex: 1 1 auto; min-width:0; }
.mesh-side { flex: 0 0 300px; font-size:0.9em; }
.mesh-svg { width:100%; height:auto; max-height:70vh; border:1px solid var(--divider-color, rgba(0,0,0,0.12)); border-radius:8px;
  background: var(--card-background-color, #fff); }
.mesh-node { cursor:pointer; }
.mesh-picture { position:relative; }
.mesh-zoom { position:absolute; top:8px; right:8px; display:flex; gap:4px; z-index:1; }
.mesh-svg { touch-action:none; cursor:grab; }
.mesh-link { cursor:pointer; }
.mesh-svg .mesh-zs { transform: scale(var(--mz, 1)); transform-origin: 0 0; transform-box: view-box; }
.mesh-svg [style*="--sw"] { stroke-width: calc(var(--sw) * var(--mz, 1) * 1px); }
.mesh-picture { position: relative; }
.mesh-picture > .mesh-selected { position: absolute; left: 8px; top: 8px; z-index: 2; max-width: min(340px, calc(100% - 16px)); background: var(--card-background-color, #fff); box-shadow: 0 2px 8px rgba(0,0,0,0.25); }
.edge-pending { stroke-dasharray: 6 5; opacity: 0.85; cursor: pointer; }
.edge-lost { stroke-dasharray: 7 5; stroke-width: 2.5; opacity: 0.9; cursor: pointer; }
.mesh-show-hint { margin:4px 0 0; }
.mesh-battery circle { fill: var(--card-background-color, #fff); stroke-width:2; }
.mesh-battery.orphan circle { stroke: var(--disabled-text-color, #999) !important; stroke-dasharray: 2 2; }
.mesh-battery-label { fill: var(--secondary-text-color); }
.mesh-failed { list-style:none; padding:0; margin:0 0 12px; display:flex; flex-direction:column; gap:4px; }
.mesh-failed li { display:flex; justify-content:space-between; align-items:center; gap:8px; }
.mesh-routes { padding-left:18px; margin:0 0 12px; }
.mesh-routes li { margin-bottom:4px; }
.mesh-link-hit { stroke: transparent; pointer-events: stroke; }
.mesh-link:hover line:first-child { stroke-opacity:1; }
.mesh-selected { border:1px solid var(--divider-color, rgba(0,0,0,0.12)); border-radius:8px; padding:8px 10px; margin-bottom:12px; }
.mesh-selected ul { margin:6px 0; padding-left:18px; }
.mesh-selected p { margin:4px 0 6px; font-size:0.9em; }
.mesh-unplaced { margin-top:6px; font-size:0.9em; }
.mesh-legend span { display:inline-flex; align-items:center; gap:4px; margin-right:10px; }
.mesh-legend-note { font-size:0.85em; margin-top:4px; }
.mesh-floor-badge { fill: var(--primary-color); font-weight:700; paint-order: stroke; stroke: var(--card-background-color, #fff); stroke-width:3px; }
.mesh-node circle.via-ceiling { fill:none; stroke: var(--warning-color, #ffa000); stroke-dasharray: 3 3; stroke-width:1.5; }
.mesh-floors-help, .fp-floor-help details { font-size:0.9em; margin:4px 0 8px; }
.mesh-floors-help summary, .fp-floor-help summary { cursor:pointer; color: var(--primary-color); }
.mesh-floors-help ol, .fp-floor-help ol { margin:6px 0; padding-left:20px; }
.fp-floor-help { margin: 0 0 6px; }
.mesh-unplaced summary { cursor:pointer; }
.mesh-node circle, .mesh-node rect { fill: var(--card-background-color, #fff); stroke: var(--primary-text-color); stroke-width:1.5; }
.mesh-node circle.route-ring { fill: none; stroke: var(--primary-color, #03a9f4); stroke-width: 3; stroke-opacity: 0.6; }
.mesh-floor-panel { fill: none; stroke: var(--divider-color, rgba(0,0,0,0.2)); }
.mesh-floor-title { fill: var(--secondary-text-color); font-weight: 600; }
.mesh-coordroute-select { width: 100%; margin: 4px 0 6px; }
.coord-route { margin-bottom: 12px; }
.coord-route p { margin: 4px 0; font-size: 0.9em; }
.mesh-node circle.unread { stroke-dasharray: 3 3; stroke: var(--secondary-text-color); }
.mesh-node rect { fill: var(--primary-color); }
.mesh-label { fill: var(--primary-text-color); paint-order: stroke; stroke: var(--card-background-color, #fff); stroke-width:3px; }
/* 1.12.0: names that would overlap a more important one; shown when pointed at. */
.mesh-label.mesh-label-hidden { visibility: hidden; }
.mesh-node:hover .mesh-label.mesh-label-hidden { visibility: visible; }
.mesh-node:hover { position: relative; }
.mesh-kids { fill: var(--secondary-text-color); font-weight:600; }
.mesh-legend { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-top:6px; font-size:0.85em; }
.mesh-tips { padding-left:18px; margin:0 0 12px; }
.activity-section { margin: 4px 0 12px; }
.activity-summary-line { display:flex; flex-wrap:wrap; align-items:center; gap:6px 8px; cursor:pointer; padding:6px 0; }
.activity-details > summary { list-style:none; }
.activity-details > summary::-webkit-details-marker { display:none; }
.activity-details > summary::before { content:"▸"; display:inline-block; width:1em; transition: transform .15s; }
.activity-details[open] > summary::before { transform: rotate(90deg); }
.activity-alert { color: var(--error-color, #c62828); font-weight:600; }
.activity-table { width:100%; max-width:900px; border-collapse:collapse; table-layout:fixed; }
.activity-table th, .activity-table td { padding:4px 8px; text-align:left; vertical-align:top; overflow:hidden; text-overflow:ellipsis; }
.activity-table th { font-weight:600; white-space:nowrap; }
.activity-table .num { text-align:right; font-variant-numeric: tabular-nums; }
.activity-table .activity-col-name { width:32%; }
.activity-table .activity-col-num { width:11%; }
.activity-table tr.activity-chatty td { color: var(--error-color, #c62828); }
.activity-counters { margin-top:8px; }
.activity-counters .num { text-align:right; font-variant-numeric: tabular-nums; }
@media (max-width: 600px) {
  .activity-table .activity-col-name { width:46%; }
  .activity-table .activity-col-num { width:18%; }
  .activity-table th { white-space:normal; font-size:0.9em; }
  .activity-table th, .activity-table td { padding:4px 4px; }
  .activity-table th:nth-child(5), .activity-table td:nth-child(5) { display:none; }
}
.mesh-tips li { margin-bottom:6px; }
.mesh-tip-error { color: var(--error-color, #db4437); font-weight: 500; }
.mesh-tip-warning { color: var(--primary-text-color); }
.mesh-tip-info { color: var(--secondary-text-color); }
.mesh-links tr { cursor:pointer; }
.mesh-links tr.active td { background: var(--secondary-background-color, rgba(0,0,0,0.05)); }
.lqi-chip { display:inline-block; font-size:0.8em; padding:0 6px; border-radius:8px; white-space:nowrap; border:1px solid currentColor; }
.lqi-good { color: var(--success-color, #43a047); }
.lqi-fair { color: var(--warning-color, #ffa000); }
.lqi-weak { color: var(--error-color, #db4437); }
.lqi-unknown { color: var(--secondary-text-color); }
.route-list { list-style:none; padding:0; margin:6px 0; display:flex; flex-direction:column; gap:10px; }
.route-chain { margin:4px 0; line-height:1.9; }
.route-arrow { color: var(--secondary-text-color); }
.route-members { margin:4px 0; padding-left:18px; }
.route-verdict { font-size:0.9em; margin-top:2px; }
.route-good { color: var(--success-color, #43a047); }
.route-weak { color: var(--error-color, #db4437); }
.route-none, .route-unknown { color: var(--secondary-text-color); }
@media (max-width: 800px) { .mesh-layout { flex-direction: column; } .mesh-side { flex-basis:auto; width:100%; } }

/* Exploded device view — per-endpoint cards inside the (widened) dialog. */
.ep-photo-toggle { font-size:0.82em; color: var(--secondary-text-color); margin-bottom:10px; }
.ep-device-header { display:flex; align-items:flex-start; gap:14px; }
.ep-device-visual { flex: 0 0 auto; width:64px; }
.ep-device-photo { width:64px; max-height:110px; object-fit:contain; border-radius:6px;
  background: var(--card-background-color); }
.ep-device-shape { width:64px; }
.ep-shape-svg { display:block; }
.ep-shape-plate { fill: var(--secondary-background-color, #eee); stroke: var(--divider-color, #ccc); }
.ep-shape-gang { fill: var(--primary-color, #039be5); opacity:0.75; }
.ep-device-header .detail-table { flex:1; }
.ep-grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap:10px; margin-top:12px; }
.ep-card { border:1px solid var(--divider-color, #e0e0e0); border-radius:10px; padding:10px 12px;
  background: var(--secondary-background-color, #fafafa); }
.ep-card-head { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; }
.ep-card-title { font-weight:600; font-size:0.95em; }
.ep-badges { display:flex; flex-wrap:wrap; gap:4px; margin-bottom:6px; }
.ep-badge { display:inline-block; font-size:0.78em; padding:3px 8px; border-radius:10px; line-height:1.5; }
.ep-badge-clusters { display:block; font-size:0.88em; opacity:0.75; }
.ep-badge-self { background:#ede7f6; color:#4a2f8f; }
.ep-badge-out { background:#e1f5ee; color:#0a5c46; }
.ep-badge-in { background:#faece7; color:#8f3d1c; }
.ep-badge-member { background:#f3e5f5; color:#6a1b78; }
.ep-badge-unknown { background:#fff3e0; color:#8a5a00; }
.ep-badge-reporting { background: var(--divider-color, #e0e0e0); color: var(--secondary-text-color); }
.ep-badge-muted { background: var(--divider-color, #e0e0e0); color: var(--secondary-text-color); }
.ep-report { font-size:0.82em; color: var(--secondary-text-color); margin: 4px 0 8px; }
.ep-picker-label { display:block; font-size:0.8em; color: var(--secondary-text-color); margin-bottom:3px; }
.ep-cmd-section { margin:10px 0; padding:8px 0; border-top:1px solid var(--divider-color, #e0e0e0); border-bottom:1px solid var(--divider-color, #e0e0e0); }
.ep-cmd-status { margin:4px 0; }
.ep-cmd-actions { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px; }
.ep-cmd-discovery-note { margin: 0 0 8px; padding:6px 8px; border-radius:8px;
  background: var(--secondary-background-color, #fafafa); border:1px solid var(--divider-color, #eee); }
.ep-cmd-results { display:flex; flex-direction:column; gap:6px; margin-bottom:8px; }
.ep-cmd-cluster { border:1px solid var(--divider-color, #e0e0e0); border-radius:8px; padding:6px 8px; }
.ep-cmd-cluster-head {
  display:flex; align-items:center; gap:6px; width:100%; text-align:left;
  border:none; background:none; padding:0; margin:0; font: inherit; font-size:0.85em; font-weight:600;
  color:inherit; cursor:pointer;
}
.ep-cmd-cluster-head:hover { color: var(--primary-color); }
.ep-cmd-chevron { flex:none; opacity:0.6; font-size:0.9em; }
.ep-cmd-cluster-title { flex:1; }
.ep-cmd-summary { flex:none; font-weight:400; font-size:0.82em; opacity:0.7; white-space:nowrap; }
.ep-cmd-cluster-body { margin-top:6px; display:flex; flex-direction:column; gap:4px; }
.ep-cmd-cluster-id { font-weight:400; opacity:0.65; margin-left:4px; }
.ep-cmd-row { display:flex; align-items:center; gap:6px; padding:3px 6px; border-radius:6px; font-size:0.82em; }
.ep-cmd-row.ep-cmd-yes { }
.ep-cmd-row.ep-cmd-no { background:#faece7; }
.ep-cmd-yes .ep-cmd-icon { color:#0a5c46; }
.ep-cmd-no .ep-cmd-icon { color:#8f3d1c; }
.ep-cmd-no .ep-cmd-name, .ep-cmd-no .ep-cmd-hex { color:#8f3d1c; }
.ep-cmd-name { flex:1; }
.ep-cmd-hex { opacity:0.65; font-size:0.9em; }
.ep-cmd-share-draft { border:1px dashed var(--divider-color, #ccc); border-radius:8px; padding:8px; margin-top:4px; }
.ep-cmd-share-json {
  width:100%; box-sizing:border-box; font-family: var(--code-font-family, monospace); font-size:0.72em;
  background: var(--card-background-color); color: var(--primary-text-color);
  border:1px solid var(--divider-color, #ccc); border-radius:6px; padding:6px; resize:vertical;
}
.ep-cmd-share-actions { display:flex; gap:6px; flex-wrap:wrap; margin-top:6px; }
.share-review { border:1px solid var(--divider-color, #ccc); border-radius:8px; padding:8px 10px; margin:8px 0; font-size:0.9em; }
.share-review-items { margin:4px 0 6px; padding-left:18px; }
.share-review-items li { margin:2px 0; }
.share-review-never { margin:4px 0; }
.share-review-full > summary { cursor:pointer; color: var(--primary-color); margin-top:4px; }
.share-review-full .ep-cmd-share-json { margin:4px 0; }
.bs-scan-what { margin-top:4px; font-size:0.9em; }
.bs-scan-what > summary { cursor:pointer; color: var(--primary-color); }
.ep-control-select { width:100%; }

/* Capability Explorer tab */
.capexp-strip { display:flex; align-items:center; gap:8px; background: rgba(76,154,255,0.1);
  border:1px solid rgba(76,154,255,0.3); border-radius:10px; padding:8px 12px; margin-bottom:10px; font-size:0.85em; }
.capexp-mission { font-size:1em; font-weight:600; margin: 0 0 4px; }
.capexp-discoveries { background: var(--secondary-background-color, #fafafa); border:1px solid var(--divider-color, #eee);
  border-radius:10px; padding:8px 12px; margin: 8px 0; }
.capexp-discoveries-label { font-size:0.78em; font-weight:600; color: var(--secondary-text-color); margin-bottom:4px; }
.capexp-discoveries-lead { margin:0 0 6px; font-size:0.88em; }
.capexp-discoveries-list { margin:0; padding-left:18px; display:flex; flex-direction:column; gap:3px; font-size:0.88em; }
.capexp-modes { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:2px; }
.capexp-mode-btn { display:flex; flex-direction:column; align-items:flex-start; gap:2px; text-align:left;
  border:1px solid var(--divider-color, #ccc); background: var(--card-background-color); color: var(--primary-text-color);
  border-radius:10px; padding:7px 12px; cursor:pointer; }
.capexp-mode-btn:hover { filter: brightness(0.97); }
.capexp-mode-btn.active { background: var(--primary-color); border-color: transparent; }
.capexp-mode-btn .capexp-mode-title { font-size:0.88em; font-weight:600; }
.capexp-mode-btn.active .capexp-mode-title { color: var(--text-primary-color, #fff); }
.capexp-mode-btn .capexp-mode-sub { font-size:0.76em; color: var(--secondary-text-color); }
.capexp-mode-btn.active .capexp-mode-sub { color: var(--text-primary-color, #fff); opacity:0.85; }
.capexp-status-row { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:8px; }
.capexp-status-row .hint { margin:0; }
.capexp-error { color: var(--error-color, #db4437); }
.capexp-section-title { font-weight:600; margin: 14px 0 6px; }
.capexp-section-title:first-child { margin-top:6px; }
.capexp-device-list { display:flex; flex-direction:column; gap:8px; }
.capexp-device-card { border:1px solid var(--divider-color, #e0e0e0); border-radius:10px; padding:10px 12px;
  background: var(--secondary-background-color, #fafafa); }
.capexp-device-top { display:flex; gap:12px; align-items:flex-start; }
.capexp-device-main { flex:1 1 auto; min-width:0; }
.capexp-device-photo, .capexp-device-photo-fallback { width:56px; height:56px; border-radius:8px; flex:0 0 auto;
  background: var(--card-background-color, #fff); border:1px solid var(--divider-color, #e0e0e0); object-fit:contain; }
.capexp-device-photo-fallback { position:relative; background: var(--secondary-background-color, #fafafa); }
.capexp-device-photo-fallback::after { content:""; position:absolute; inset:15px;
  background-color: var(--secondary-text-color, #727272); opacity:0.45;
  mask-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect x='3' y='3' width='18' height='18' rx='3' fill='none' stroke='black' stroke-width='2'/><circle cx='12' cy='12' r='3' fill='black'/></svg>");
  -webkit-mask-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect x='3' y='3' width='18' height='18' rx='3' fill='none' stroke='black' stroke-width='2'/><circle cx='12' cy='12' r='3' fill='black'/></svg>");
  mask-size:contain; -webkit-mask-size:contain; mask-repeat:no-repeat; -webkit-mask-repeat:no-repeat;
  mask-position:center; -webkit-mask-position:center; }
.capexp-device-header { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.capexp-device-name { font-weight:600; }
.capexp-website-link { margin-left:auto; font-size:0.78em; font-weight:500; color: var(--primary-color);
  text-decoration:none; white-space:nowrap; }
.capexp-website-link:hover { text-decoration:underline; }
.capexp-external-refs { font-size:0.78em; margin-top:6px; }
.capexp-external-refs a { color: var(--primary-color); text-decoration:none; }
.capexp-external-refs a:hover { text-decoration:underline; }
.capexp-chevron { margin-left:auto; opacity:0.6; }
.capexp-techtoggle { display:flex; align-items:center; gap:4px; cursor:pointer; user-select:none;
  margin-top:10px; padding-top:8px; border-top:1px solid var(--divider-color, #e0e0e0);
  font-size:0.78em; font-weight:600; color: var(--secondary-text-color); }
.capexp-techtoggle:hover { color: var(--primary-text-color); }
.capexp-chevron-inline { opacity:0.7; }
.capexp-tech-panel { margin-top:6px; }
.capexp-trust-panel { display:flex; align-items:center; gap:8px; margin-top:6px; }
.capexp-trust-stars { font-size:1.05em; letter-spacing:1px; color:#e0a400; white-space:nowrap; }
.capexp-trust-conflict { font-size:0.82em; letter-spacing:normal; color: var(--error-color, #db4437); font-weight:600; }
.capexp-trust-text { display:flex; flex-direction:column; }
.capexp-trust-label { font-size:0.78em; font-weight:600; color: var(--secondary-text-color); }
.capexp-evidence-tag { display:inline-block; align-self:flex-start; font-size:0.68em; font-weight:500;
  padding:1px 7px; border-radius:8px; margin:2px 0; background: var(--divider-color, #e0e0e0);
  color: var(--secondary-text-color); }
.capexp-trust-detail { font-size:0.8em; }
.capexp-cap-label { font-size:0.78em; color: var(--secondary-text-color); margin-top:8px; margin-bottom:2px; }
.capexp-cap-groups { display:flex; flex-direction:column; gap:6px; margin-top:2px; }
.capexp-cap-group-label { font-size:0.85em; font-weight:600; }
.capexp-cap-tags { display:flex; flex-wrap:wrap; gap:5px; margin-top:3px; }
.capexp-cap-reportsonly { margin-top:2px; }
.capexp-cap-group-unidentified .capexp-cap-group-label { font-weight:500; font-style:italic; }
.capexp-device-overview { margin:6px 0 4px; font-size:0.88em; line-height:1.5; }
.capexp-badge { display:inline-block; font-size:0.72em; padding:2px 8px; border-radius:10px; cursor:help; }
.capexp-badge-input { background: rgba(158,158,158,0.18); color: var(--secondary-text-color); }
.capexp-badge-output { background: rgba(76,175,80,0.16); color: #2e7d32; }
.capexp-badge-both { background: rgba(142,36,170,0.13); color: #6a1b78; }
.capexp-badge-unknown { background: rgba(158,158,158,0.18); color: var(--secondary-text-color); font-style: italic; }
.capexp-tag { display:inline-block; font-size:0.78em; padding:3px 9px; border-radius:10px;
  background: rgba(76,154,255,0.15); color: #2f6fce; }
.capexp-tag-conflict { background: rgba(219,68,55,0.15); color: var(--error-color, #db4437); }
.capexp-tag-fwdep { background: rgba(142,36,170,0.13); color: #6a1b78; }
.capexp-report-line { font-size:0.85em; margin-top:8px; }
.capexp-discovery-note { font-size:0.8em; margin-top:6px; padding:4px 8px; border-radius:6px;
  background: rgba(76,154,255,0.10); color: #2f6fce; display:inline-block; }
.capexp-goodfor { margin-top:8px; }
.capexp-goodfor-tags { display:flex; flex-wrap:wrap; gap:5px; margin-top:3px; }
.capexp-goodfor-tag { background: rgba(76,206,172,0.15); color: #1f7a63; }
.capexp-fwgap-alert { margin-top:8px; padding:7px 10px; border-radius:8px; font-size:0.82em;
  background: rgba(255,179,0,0.12); border:1px solid rgba(255,179,0,0.35); color: var(--primary-text-color); }
.capexp-confidence-badge { display:inline-block; font-size:0.72em; padding:3px 9px; border-radius:10px;
  white-space:nowrap; background: var(--divider-color, #e0e0e0); color: var(--secondary-text-color); }
.capexp-confidence-strong-evidence { background: rgba(76,206,172,0.18); color: #2e9e83; }
.capexp-confidence-well-confirmed { background: rgba(76,154,255,0.15); color: #2f6fce; }
.capexp-confidence-repeated-observation { background: rgba(76,154,255,0.15); color: #2f6fce; }
.capexp-confidence-single-observation { background: rgba(255,179,0,0.18); color: #b26a00; }
.capexp-confidence-conflicting-evidence { background: rgba(219,68,55,0.15); color: var(--error-color, #db4437); }
.capexp-device-detail { margin-top:10px; padding-top:8px; border-top:1px solid var(--divider-color, #e0e0e0);
  display:flex; flex-direction:column; gap:10px; opacity:0.85; }
.capexp-techlabel { font-size:0.7em; font-weight:600; text-transform:uppercase; letter-spacing:0.04em;
  color: var(--secondary-text-color); margin-bottom:2px; }
.capexp-entry-title { font-size:0.8em; font-weight:400; color: var(--secondary-text-color); margin-bottom:4px; }
.capexp-nomatch-list { display:flex; flex-direction:column; gap:6px; }
.capexp-nomatch-row { display:flex; align-items:center; justify-content:space-between; gap:10px;
  padding:6px 10px; border-radius:8px; background: var(--secondary-background-color, #fafafa);
  border:1px solid var(--divider-color, #eee); font-size:0.9em; }
.capexp-search-example-group { margin-bottom:8px; }
.capexp-search-example-category { font-size:0.72em; font-weight:600; text-transform:uppercase; letter-spacing:0.04em;
  color: var(--secondary-text-color); margin-bottom:4px; }
.capexp-search-examples { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:2px; }
.capexp-advanced-filters { margin:10px 0; }
.capexp-advanced-filters summary { cursor:pointer; font-size:0.85em; font-weight:600; color: var(--secondary-text-color); }
.capexp-search-form { display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; margin-bottom:8px; }
.capexp-search-form input, .capexp-search-form select { flex: 1 1 150px; min-width:120px; padding:6px 8px; border-radius:6px;
  border:1px solid var(--divider-color, #ccc); background: var(--card-background-color); color: var(--primary-text-color); }
.capexp-empty-search { padding:12px; border-radius:10px; background: var(--secondary-background-color, #fafafa);
  border:1px solid var(--divider-color, #eee); }
.capexp-empty-search p { margin: 0 0 6px; }
.capexp-compare-form { display:flex; flex-wrap:wrap; gap:12px; margin-bottom:12px; }
.capexp-compare-form label { display:flex; flex-direction:column; gap:4px; font-size:0.85em;
  color: var(--secondary-text-color); flex: 1 1 160px; }
.capexp-compare-form select { padding:6px 8px; border-radius:6px; border:1px solid var(--divider-color, #ccc);
  background: var(--card-background-color); color: var(--primary-text-color); }
.capexp-compare-my-device { margin:10px 0; padding:10px 12px; border-radius:10px;
  background: var(--secondary-background-color, #fafafa); border:1px solid var(--divider-color, #eee);
  display:flex; flex-direction:column; gap:6px; font-size:0.9em; }
.capexp-compare-my-device.muted { color: var(--secondary-text-color); }
.capexp-compare-my-device.capexp-compare-ok { border-color: var(--success-color, #2e7d32); }
.capexp-compare-fw-row { display:flex; justify-content:space-between; gap:10px; }
.capexp-compare-label { font-weight:600; font-size:0.85em; margin-top:2px; }
.capexp-compare-list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:4px; }
.capexp-compare-list li { padding:2px 0; }
.capexp-diff-wrap { display:flex; flex-direction:column; gap:6px; }
.capexp-diff-row { padding:8px 10px; border-radius:8px; background: var(--secondary-background-color, #fafafa);
  border:1px solid var(--divider-color, #eee); font-size:0.9em; }

/* Narrow (phone) screens: stack the floor-plan sidebar above the map
   instead of beside it, and trim padding so nothing forces extra width. */
@media (max-width: 600px) {
  .card { padding: 10px 10px 12px; }
  .floorplan-layout { flex-direction: column; }
  .fp-sidebar { width:100%; flex: 0 0 auto; max-height: 160px; }
  .card.fullscreen #view-floorplan.active .fp-sidebar { max-height: 160px; }
  .dialog-panel { width: min(560px, 96vw); padding: 12px 14px; }
  .dialog-panel.wide { width: min(560px, 96vw); }
  .ep-grid { grid-template-columns: 1fr; }
  .capexp-search-form { flex-direction: column; }
  .capexp-compare-form { flex-direction: column; }
  .capexp-modes { flex-direction: column; }
  .capexp-mode-btn { width: 100%; }
}
`;
