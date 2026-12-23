# ZHA Bindings Manager

See and manage the direct Zigbee bindings in your Home Assistant ZHA network: what controls what, which bindings are stale, missing or lost, and what each device can actually do. Create and remove bindings without hand-writing `zha_toolkit` service calls.

![release](https://img.shields.io/github/v/release/hsolgaard/zha-bindings-manager)
![HACS](https://img.shields.io/badge/HACS-Default-41BDF5)
![license](https://img.shields.io/badge/license-AGPL--3.0-blue)

**📖 [Read the guide](https://lab.solgaard.uk/zha-bindings-manager/)**: every feature, step-by-step how-tos, and help when something's wrong.

> [!IMPORTANT]
> **Most people want the [ZHA Bindings Manager integration](https://github.com/hsolgaard/zha-bindings-manager-integration) instead.** It includes this card, adds a **ZHA Bindings** sidebar page with no dashboard setup, and adds shared storage, bindings on each device's page, lost-binding checks, settings backups and more. In HACS it's the **ZHA Bindings Manager** entry of type **Integration**; this one, **ZHA Bindings Manager (card only)**, is the Dashboard entry. Install one or the other, not both.

![ZHA Bindings Manager Map](https://lab.solgaard.uk/zha-bindings-manager/assets/zbm/map.png)

## Why this exists

Zigbee is a really useful standard, but a lot of devices don't implement it fully, and binding is where it shows most: one remote works with a light directly, another accepts the binding and ignores it, a third only works through a group. This project is three connected parts, with three aims:

1. **Make binding easy.** [ZHA Bindings Manager](https://github.com/hsolgaard/zha-bindings-manager-integration) (ZHA) and [Zigbee Network Manager](https://github.com/hsolgaard/zigbee-network-manager-integration) (Zigbee2MQTT) let you create and see bindings, and spot problems in your network, without needing to know the Zigbee internals.
2. **Pool what owners find.** The [Zigbee Capabilities Database](https://zigbee.solgaard.uk) collects what happens in real homes, so you can see which devices actually work together before you buy or bind them. The [Zigbee Capabilities Scanner](https://github.com/hsolgaard/zigbee-capabilities-scanner) lets you contribute without either manager.
3. **Give manufacturers clear evidence.** When many homes report the same problem, it's hard to ignore. More in the [Guide](https://zigbee.solgaard.uk/guide.html#why).

## Why use it?

Direct Zigbee bindings let devices talk to each other without Home Assistant in the loop. That makes them fast and resilient, but also hard to see and troubleshoot. ZHA Bindings Manager answers questions such as:

- What does this switch control, and what controls this light?
- Did re-pairing a device leave an old binding behind, or wipe the ones it had?
- Is a binding missing, duplicated or pointing at something that no longer exists?
- Does the target device actually support the command the source sends?
- Which endpoint on a multi-gang device is actually involved?

A real example: an outside light kept turning on when the wrong switch was pressed. The switch wasn't faulty and Home Assistant wasn't triggering it. An old direct binding was, and the Map made it obvious.

## What you can do

| | | Guide |
|---|---|---|
| **Map and Floor Plan** | Every device, group and binding, coloured by cluster, on a map or your own floor plan. Drag one device onto another to bind them. | [Map and floor plan](https://lab.solgaard.uk/zha-bindings-manager/features/map/) |
| **Bindings and Binding Health** | A searchable table of every binding, with plain-English findings: what's wrong, why it matters, what to do. | [Bindings](https://lab.solgaard.uk/zha-bindings-manager/features/bindings/) |
| **Devices** | Every device at a glance, with the columns you choose, in the order you want. | [Devices tab](https://lab.solgaard.uk/zha-bindings-manager/features/devices/) |
| **Device side panel** | What a device controls, what controls it, how it behaves, and its actions, one click from anywhere. | [Side panel](https://lab.solgaard.uk/zha-bindings-manager/features/side-panel/) |
| **Groups** | Make a remote control several lights through a group, guided step by step. | [Groups tab](https://lab.solgaard.uk/zha-bindings-manager/features/groups/) |
| **Endpoints and supported commands** | Inspect a device endpoint by endpoint, and check which commands its firmware really implements. | [Endpoints](https://lab.solgaard.uk/zha-bindings-manager/features/endpoints/) |
| **Zigbee Capability Explorer** | What a device is confirmed to support, from scans shared by the community, also on [zigbee.solgaard.uk](https://zigbee.solgaard.uk/). | [Capability Explorer](https://lab.solgaard.uk/zha-bindings-manager/features/capability-explorer/) |

With the integration, you also get:

- **Lost bindings**: a nightly check for bindings that vanished, with one-click put-back. [Guide](https://lab.solgaard.uk/zha-bindings-manager/features/lost-bindings/)
- **Settings backups**: a device's own settings, groups and bindings saved, so you can put them back after a reset or re-pair. Not the same as a Zigbee network backup. [Guide](https://lab.solgaard.uk/zha-bindings-manager/features/settings-backups/)
- **Replace a device**: move a device's bindings, groups and settings to its replacement. [Guide](https://lab.solgaard.uk/zha-bindings-manager/how-to/replace-a-device/)
- **Firmware update servers**: spot a device that captures other devices' firmware update requests. [Guide](https://lab.solgaard.uk/zha-bindings-manager/features/ota-servers/)
- **Bindings on each device's page**, **which remote switched a light** in the logbook, and a **Network tab** (beta) with link quality and routes. [All features](https://lab.solgaard.uk/zha-bindings-manager/features/)

## Requirements

- Home Assistant using the **ZHA** integration
- Home Assistant Core **2023.7 or newer** for the card on its own, **2024.7 or newer** for the integration
- [`zha-toolkit`](https://github.com/mdeweerd/zha-toolkit) installed and working

The card uses Home Assistant's built-in ZHA websocket API to read devices, endpoints, clusters and groups, and `zha-toolkit` to read and change binding tables.

## Card or integration?

Both run exactly the same card, built from this repository, with the same version number.

| | **Card only** (this repository) | **Integration** ([`zha-bindings-manager-integration`](https://github.com/hsolgaard/zha-bindings-manager-integration)) |
|---|---|---|
| Install | HACS → Frontend. No restart. | HACS → Integrations, restart, then **Add integration** |
| Where your data is saved | Only in the browser you're using | In Home Assistant, the same everywhere (can be switched off) |
| Sidebar page | Set up yourself | Added automatically, admins only |
| Lost bindings and automatic put-back | No | Yes |
| Device configuration backups and restore | No | Yes |
| Replace a device | No | Yes |
| Bindings on device pages, logbook entries, Network tab | No | Yes |
| After an update | Hard-refresh your browser | Restart Home Assistant |

**Install one or the other, not both.** The integration already includes the card, and raises a Repairs notice if it finds both. More in the guide: [Card or integration?](https://lab.solgaard.uk/zha-bindings-manager/reference/card-or-integration/)

## Installation (card only)

For the integration, follow [its README](https://github.com/hsolgaard/zha-bindings-manager-integration#installation) instead.

1. Open **HACS → Frontend**, search for **ZHA Bindings Manager** and select **Download**.
2. Add the card to a dashboard:

   ```yaml
   type: custom:zha-binding-map-card
   ```

HACS normally adds the Lovelace resource for you. If it doesn't, add `/hacsfiles/zha-bindings-manager/zha-binding-map-card.js` under **Settings → Dashboards → ⋮ → Resources**, type **JavaScript Module**.

> [!TIP]
> The card works best in a **Panel** view, where it can use the full width. A **Sections** view also works; a classic **Masonry** view is too narrow.

The card type is `custom:zha-binding-map-card`. That internal name stays the same even though the project has grown beyond a binding map.

<details>
<summary><strong>A full-page sidebar dashboard (card only)</strong></summary>

The integration adds this for you. For a card-only install, the repository includes `zha-binding-map-dashboard.yaml`, a ready-made Panel dashboard.

1. Copy `zha-binding-map-dashboard.yaml` into your Home Assistant config directory, next to `configuration.yaml`.
2. Add this, merging it into an existing `lovelace:` block if you have one:

   ```yaml
   lovelace:
     dashboards:
       zha-bindings:
         mode: yaml
         title: ZHA Bindings
         icon: mdi:led-strip-variant
         show_in_sidebar: true
         filename: zha-binding-map-dashboard.yaml
   ```

3. Restart Home Assistant. **ZHA Bindings** appears in the sidebar.

</details>

<details>
<summary><strong>Manual installation</strong></summary>

1. Copy `zha-binding-map-card.js` into `config/www/`.
2. Add the Lovelace resource `/local/zha-binding-map-card.js`, type **JavaScript Module**.
3. Add the card: `type: custom:zha-binding-map-card`.

A browser may keep serving an older copy of a `/local/` file. The version in the card's toolbar shows which build is loaded. If it's not the one you installed, hard-refresh (**Ctrl/Cmd+Shift+R**), or add a version to the resource address and increase it with each update, such as `/local/zha-binding-map-card.js?v=0181`.

</details>

## First use

1. Open the card. Your ZHA devices and groups load straight away.
2. Select **Scan bindings** to read each device's binding table.
3. Explore the **Map**, **Bindings** and **Devices** tabs. Click any device to open its side panel.

Reading binding tables is a real Zigbee operation. Battery buttons and remotes may need waking (press a button) before they answer; if one fails, wake it and use its own **Rescan**. The guide's [Get started](https://lab.solgaard.uk/zha-bindings-manager/get-started/) walks through the rest.

## Screenshots

<details>
<summary><strong>Bindings, Devices and the side panel</strong></summary>

![Bindings tab with a lost binding](https://lab.solgaard.uk/zha-bindings-manager/assets/zbm/bindings.png)

![Devices tab](https://lab.solgaard.uk/zha-bindings-manager/assets/zbm/devices.png)

![Device side panel](https://lab.solgaard.uk/zha-bindings-manager/assets/zbm/side-panel.png)

</details>

## Limitations and help

Binding data reflects the most recent scan, sleepy battery devices need waking, and Binding Health checks structure, not whether commands actually arrive. The full list is in the guide's [Limitations](https://lab.solgaard.uk/zha-bindings-manager/reference/limitations/).

Something's not right? Start with [Something's wrong](https://lab.solgaard.uk/zha-bindings-manager/problems/). For a bug report, open the browser's developer console and copy the lines beginning `[ZHA Bindings Manager]`: they hold the full request and the raw `zha-toolkit` response. Then [open an issue](https://github.com/hsolgaard/zha-bindings-manager/issues).

## What this project is, and isn't

ZHA Bindings Manager makes direct Zigbee bindings visible and understandable. It isn't meant to replace `zha-toolkit` or expose every corner of the Zigbee specification. Its principles: show what exists before asking for protocol knowledge, explain findings in plain English, guide common operations safely, and keep the expert controls (endpoints, clusters, raw bindings) within reach.

## Development

`zha-binding-map-card.js`, the single file Home Assistant loads, is a build output: don't edit it by hand. The source is in `src/`, and `build.js` (esbuild) bundles `src/index.js` into that one file.

```sh
npm ci
npm run build
npm test
node smoke-test.js
npm run watch
```

A GitHub Action (`.github/workflows/build.yml`) runs the build and tests on every push to `src/**`, `build.js` or `package.json`, and commits the rebuilt `zha-binding-map-card.js` back to `main`.

`src/capexplorer.js` and `src/capexplorer-constants.js`, the data layer behind the Capability Explorer, have no dependencies on the rest of `src/`. The [`zigbee-capabilities`](https://github.com/hsolgaard/zigbee-capabilities) website imports byte-identical copies of both; keeping them in sync is still a manual step.

## Related projects

- [`zha-bindings-manager-integration`](https://github.com/hsolgaard/zha-bindings-manager-integration): the integration, which includes this card.
- [`zigbee-capabilities`](https://github.com/hsolgaard/zigbee-capabilities): the openly licensed community device-capability dataset behind the Capability Explorer, usable on its own.
- Home Assistant's own **ZHA → Manage Zigbee Device → Bindings** can create bindings, but has no network-wide view of existing ones.
- [`zigbee-floorplan-card`](https://github.com/TheLarsinator/zigbee-floorplan-card) shows Zigbee routing and link quality, mainly for Zigbee2MQTT. It doesn't read or manage ZHA binding tables.

## Credits

Designed, specified and tested by [Hans Solgaard](https://github.com/hsolgaard) against a real ZHA network.

Development assisted by [Claude](https://www.anthropic.com/claude) (Anthropic).

Built on [ZHA](https://www.home-assistant.io/integrations/zha/) in Home Assistant, [`zha-toolkit`](https://github.com/mdeweerd/zha-toolkit) by mdeweerd and contributors, and [Zigbee2MQTT](https://www.zigbee2mqtt.io/)'s device-image database for optional product photos. Zigbee2MQTT is an independent, unaffiliated project; turn off **Show device photo** to stop those image requests.

## Licence

ZHA Bindings Manager and Zigbee Network Manager are open source, released under the [GNU Affero General Public License v3.0](LICENSE) from version 1.15.0. You can use, study, change and share them. If you share a changed version, or run one for others, you must publish your source under the same licence and keep the credits intact.

Versions up to and including 1.14.0 were released under the MIT Licence, and those releases stay under it.

Copyright © 2026 Hans Solgaard.

## Contributing

Contributions are welcome. Before a pull request can be merged, you'll be asked to agree to a contributor licence agreement. You keep the copyright in your work; the agreement lets me keep offering the project under its licence and, if it's ever wanted, offer it to Home Assistant's own ZHA under a licence it can use. See [CONTRIBUTING.md](CONTRIBUTING.md).
