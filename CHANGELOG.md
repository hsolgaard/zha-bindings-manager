# Changelog

All notable changes to ZHA Bindings Manager are documented here.

## [1.20.3]

Zigbee Network Manager gets the same as 1.20.3b1 (beta); the Zigbee Capabilities Scanner too.

### Changed

- **Moving from the card on its own to the integration keeps your home as one home.** The card on its own keeps a
  random installation ID in the browser; the integration has its own. Shares from before and after the move looked
  like two homes, so re-sharing the same bindings could make a pair look confirmed by a second home. Now, when a newly
  installed integration (1.20.3 or later) hasn't been shared under yet, the card hands it the ID it used before, once.
  An integration that's already been shared under, or was installed before 1.20.3, keeps its own. The Zigbee
  Capabilities Database also recognises a home that shared the same bindings under two IDs, and counts it once.

## [1.20.2]

Zigbee Network Manager gets the same as 1.20.2b1 (beta); the Zigbee Capabilities Scanner too.

### Fixed

- **"You could help the Zigbee community" no longer asks you to confirm a result your own home already gave.** The
  card recognises your home's results by a one-way tag of its installation ID, worked out in the browser. That used
  the browser's built-in hashing, which only exists on secure pages, so with Home Assistant opened at
  `http://<LAN IP>:8123` there was no tag and requests you'd already answered were still offered. The card now has
  its own hashing for those pages. Nothing new is sent: the tag is still only compared, here.
- **A request for a binding you already have says to check it, not to set it up.** It used to repeat the request's
  "Bind X to Y…", next to "Why you: X is bound to Y". It now says to press the switch a few times and use Share result
  on the binding.

## [1.20.1]

Zigbee Network Manager gets the same as 1.20.1b1 (beta); the Zigbee Capabilities Scanner too.

### Fixed

- **Sharing a technical binding no longer asks "Does it work?".** A binding for Identify, firmware updates or poll control
  only (no switching, dimming, colour, covers, fan or heating) doesn't let one device operate another, so there's
  nothing to try. It's shared as accepted, marked *Technical binding: nothing to try*, and the community database
  doesn't count it as working. Before, an Identify-only binding answered "yes" could show a sensor as controlling a
  light in Works together. Bindings with both (Identify and On/Off, say) are asked about as before.
- **A testing request in "You could help the Zigbee community" no longer repeats itself.** When a request's *what to
  test* is the same text as its question, it's shown once.

## [1.20.0]

Zigbee Network Manager gets the same as 1.20.0b1 (beta); the Zigbee Capabilities Scanner too.

### Added

- **You could help the Zigbee community.** The community database lists specific questions owners could answer: a pair
  that works in only one home, a binding nobody has tried, results that disagree, firmware nobody has binding-tested,
  or a change a manufacturer has promised. The Devices tab checks that list against your own devices, firmware and
  bindings, and shows one line when some match: a binding you already have first, then pairs where you have both
  devices, then firmware matches. Requests your home already counts towards are left out, and so are tests that would
  need a device you don't have. Each opens the request's page; *Show the binding* takes you to it, where *Share result*
  is; *Not for me* hides it. The matching happens in your browser: your device list and installation ID aren't sent
  anywhere. (1.20.0b1 to b3, now released.)

## [1.20.0b3]

Zigbee Network Manager and the Zigbee Capabilities Scanner get the same (Zigbee Network Manager as 1.20.0b3, beta).

### Fixed

- **Help the community only suggests tests you can do with what you have.** A request about two devices now only shows
  when you have both (or already have the binding). Having just one of them no longer counts as "may be suitable",
  since answering it would mean getting the other device.

## [1.20.0b2]

Zigbee Network Manager and the Zigbee Capabilities Scanner get the same (Zigbee Network Manager as 1.20.0b2, beta).

### Fixed

- **Help the community no longer asks you to share what you've already shared.** A request your home already counts
  towards is left out, because sharing it again from the same home can't add a home. The card knows from its own
  record of what it shared, and from the community database, which now lists a short one-way tag for each home behind
  a result. Your card works out its own tag and compares; your installation ID isn't sent or shown.

## [1.20.0b1]

Zigbee Network Manager and the Zigbee Capabilities Scanner get the same (Zigbee Network Manager as 1.20.0b1, beta).

### Added

- **You could help the Zigbee community.** The community database now lists specific questions owners could answer:
  a pair that works in only one home, a binding nobody has tried, results that disagree, firmware nobody has
  binding-tested, or a change a manufacturer has promised. The Devices tab checks that list against your own devices,
  firmware and bindings, and shows one line when some match, best first: a binding you already have, both devices
  you'd need, your device on the firmware a request needs, or devices that may suit. Each opens the request's page
  with what to test, and *Show the binding* takes you to it, where *Share result* is. *Not for me* hides a request for
  good. The matching happens in your browser: your device list isn't sent anywhere, and nothing is shared unless you
  share a result the usual way.

## [1.19.0]

Zigbee Network Manager and the Zigbee Capabilities Scanner get the same (Zigbee Network Manager as 1.19.0b1, beta).

### Changed

- **Sharing to the community database: nothing to paste.** Big scans, binding reports and network reports used to be
  too long to fill in the GitHub issue for you, so they were copied for you to paste, and it was easy to press
  *Submit new issue* before pasting. Now they're compressed to fit in the link, so the issue opens ready to submit.
  Copy and paste is only left for a submission that's too big even compressed, which should be very rare.
- **See what's shared before you share it.** Every scan, binding report and network report now shows *What's shared*:
  a plain-language summary made from the data itself, what's never included (names, addresses, entity IDs), and
  *Show full data* with the exact JSON and a Copy button. When the data is compressed, it says so: on GitHub it shows
  as a block of letters and numbers, the database unpacks it back to exactly what you saw and shows it on the issue,
  and you can check any block yourself at zigbee.solgaard.uk/check.html.

## [1.18.7b1] (Zigbee Network Manager only)

### Fixed

- **Firmware for devices that don't report their own version.** Zigbee2MQTT gives Home Assistant its own version
  ("Zigbee2MQTT 2.14.4") as the version of any device that doesn't report a build of its own. That was shown, and
  shared to the community database, as the device's firmware. It's now treated as unknown. ZHA Bindings Manager isn't
  affected.

## [1.18.6]

Zigbee Network Manager gets the same, as 1.18.6b1 (beta).

### Fixed

- **Sharing bindings: each answer lines up with its binding.** *Does it work?* is now the column heading, so the answer
  sits on the binding's first line, with a line between bindings.

## [1.18.5]

Zigbee Network Manager gets the same, as 1.18.5b1 (beta).

### Added

- **See which of your devices the community database is missing.** The Devices tab's **Model** column says
  *not in the database · Scan…* for a model nobody has shared, and the **Firmware** column says the same for a firmware
  version the database doesn't have. It only says so when it can be sure which version a device runs (from a scan, or
  the maker's numbering). *Scan…* checks the device and gives you a *Share scan* button, without leaving the tab.
- **The share banner counts them too:** "…and 2 of your devices have a model or firmware the community database
  doesn't have yet", with **Scan devices…** next to **Share bindings…**. It asks for one device per model and firmware,
  a mains-powered one where it can, and *Not now* hides both.
- A scan you shared shows *scan shared ✓* until the database has it, and asks again after a firmware update.

## [1.18.4]

### Fixed

- **Lost-binding watching looks at the right entity** (in the integration). On a device with setting switches on the
  same endpoint, such as a SONOFF ZBMINIR2 or ZBM5 with Detach relay, it could watch the setting instead of the relay,
  so every press counted as missed ("followed 0 of 44"), and the fallback could have switched the setting. Settings are
  now left out, and press counts start again once. No change to the card itself.

## [1.18.3]

Zigbee Network Manager gets the same, as 1.18.3b1 (beta).

### Fixed

- **Review takes one click.** Changing an answer redrew the whole list, which swallowed the next click, so *Review*
  often needed pressing twice. Answers and ticks now update only what they change.
- **A long report is copied reliably.** Over plain http the browser has no clipboard API, and the fallback tried to
  copy from the JSON box that is folded away, so nothing was copied. It now copies from a temporary box the browser can
  see. When a report is too long to fill in the issue, sharing is two clear steps: *1. Copy report* (it says
  *Copied ✓*), then *2. Open GitHub issue*. If the browser refuses, it says so and opens the box to copy by hand.
- **You can always get the report back.** The finished screen has *Copy again* and the report in a box, as well as
  *Open the GitHub issue again*. The *Share scan* buttons for devices not in the database work the same way, and scan
  progress no longer redraws buttons you're about to press.
- **Bindings shared with 1.18.2 are offered once more**, in case the copy failed and they never reached GitHub. Your
  answers are filled in and sharing again replaces them; *They went through* hides it for good.

## [1.18.2]

Zigbee Network Manager gets the same, as 1.18.2b1 (beta).

### Fixed

- **Settings are shared with the relay or button they belong to.** On a device with a setting per relay (a SONOFF
  ZBM5-3C has three Detach relay settings), 1.18.0 and 1.18.1 shared them all under one name with no endpoint, so the
  database couldn't tell which applied to a binding. Each setting now carries its endpoint and Home Assistant's own
  name for it ("Detach relay 2", read from the entity registry, never what you renamed it to), and a binding is
  counted against the settings of the endpoint it uses. Bindings already shared are offered once more, with the
  usual note that nothing is counted twice.

## [1.18.1]

Zigbee Network Manager gets the same, as 1.18.1b1 (beta).

### Added

- **Share a scan without leaving the binding share.** When a device in the bindings you're sharing isn't in the
  community database yet, the review offers to check it (ticked by default). After you open the GitHub issue for the
  bindings, the card checks each ticked device right there, shows its progress, and gives it a **Share scan** button
  when it's ready. A binding to a device nobody has scanned is still welcome; this just makes adding the device one
  click. For a battery remote, it says to press a button every few seconds while it's checked.

### Changed

- **Answers stand out when sharing bindings.** Works is green, Some of the time amber, Doesn't work red, and the
  summary before sharing uses the same colours, so a slip is easy to spot.
- **Clearer warning when an answer and lost-binding watching disagree.** Watching sees Home Assistant's state, not
  the light itself, and the warning now says so: if the light did switch, the device may not be telling Home
  Assistant. For a device bound to itself (a detached rocker bound to its own relay), it explains that the relay
  switches inside the device.

## [1.18.0]

Zigbee Network Manager gets the same, as 1.18.0b1 (beta).

### Added

- **Each device's setup is shared with a binding.** Sharing a binding now also records, for both ends, the quirk ZHA
  loads for the device and every on/off or choice setting Home Assistant shows under Configuration (such as detach
  relay or remote mode), with its value. Settings are named by the integration's own names, never what you renamed
  them to. The community database uses it to show which setups make a binding work, for example "Needed: Detach relay
  1 on", and where a setting comes from (built-in or custom quirk).
- **Change or remove a shared binding.** Every shared binding in the Bindings tab has **Change**: pick a new answer,
  or **Remove my earlier report**. Sharing again replaces the earlier report, so nothing is counted twice.
- **Asking again, once.** Bindings shared before 1.18.0 get a one-off notice offering to share them again with their
  setup, explaining that it replaces the earlier answers.

### Changed

- **No default answer when sharing.** Each binding starts with "Choose…" and Share waits until every included
  binding has an answer ("Not sure" is still there, but has to be picked). A button test still fills its answer in.
- **A summary before sharing**: how many work, don't, or you're not sure about, with the ones that don't listed, so
  a slip is easy to spot. The exact JSON is under "Exactly what will be shared".
- **Answers that disagree with what was watched are flagged**, for example "You said this doesn't work, but ZBM
  watched it follow 164 of 164 presses."
- **New device questions** (fetched from the database, so they appear straight away): whether a remote only binds to
  each light (not a group), whether holding dims only a light that's already on, whether a power-on setting is lost
  after re-pairing, Touchlink pairing taking a light off the network, battery drain while a bound light is offline,
  and whether Home Assistant sees a change made by a remote. "What does a press send?" now tells separate On and Off
  buttons apart from one button that sends On, then Off.

## [1.17.1]

Zigbee Network Manager gets the same, as 1.17.1b1 (beta).

### Changed

- **Firmware shown by name.** Home Assistant holds a device's firmware as a number (0x00001100); the maker calls it
  1.1.0. Where every scan of a maker's devices that recorded both shows how it numbers its versions (SONOFF, from 8
  scans of 5 models so far), the card now shows the name too, "1.1.0 (0x00001100)", in the Devices tab's Firmware
  column, the side panel and the endpoints view. Hover for how it was worked out. A scan's own name always comes
  first, and one scan that doesn't fit the pattern stops it for that maker. The firmware update checks use it as
  well, so a remote that never answers with its firmware name (such as the SONOFF SNZB-01M) still gets matched.

### Fixed

- **"Check supported commands" on a remote's button endpoint** no longer says the device's firmware probably
  doesn't support command discovery. When the only standard cluster checked is Basic, whose one command is
  optional, there's nothing to confirm: it now says the check worked, that what the endpoint can send comes from
  its endpoint list (for example On/Off, Level Control), and names the maker's own clusters it doesn't check.

## [1.17.0]

Zigbee Network Manager gets the same, as 1.17.0b1 (beta).

### Added

- **Share your bindings with the community database.** Whether a switch really controls a light directly is the
  evidence people need most before buying, and it needs volume: many homes reporting the same pair of devices.
  - A notice at the top: "You have 23 bindings you haven't shared yet", with Share… and Not now.
  - **Share…** lists every binding between devices (and to groups) that you haven't shared, grouped by the
    controlling device's model, each marked **Accepted by the device** (it's in the device's own binding table,
    however it was made) and with **Does it work?** (Works, Some of the time, Doesn't work, Not sure). When
    lost-binding watching is on, it shows how many presses the light followed. You review the whole report before
    it's shared as one GitHub issue: both devices' models and firmware, the clusters and the answers, no names or
    addresses.
  - **Refused binds count too:** a bind through the card that the device answered and didn't store is kept and
    offered for sharing as "Refused by the device".
  - Each binding has a **Share** button (or **Shared ✓**) in the Bindings tab, the side panel has a **Binding
    results** section, and the Zigbee Capability Explorer shows how many of each device's bindings are shared.
  - **Set up what this controls…** shares its result the same way, with the button test's answer filled in.
  - The card remembers what you've shared (with your other settings), so a binding is only offered again if
    either device's firmware changes. Sharing one again, say after answering "Not sure", replaces the earlier
    report rather than counting twice.
- **Firmware updates:** an **Install…** button opens Home Assistant's own update dialog, from the Update column, the
  side panel and the endpoints view.
- **"Not offered yet"** in the Update column: an update exists for the device (Home Assistant offers it to the same
  model on the same version), but the device hasn't asked for it yet, so Home Assistant can't install it.

### Changed

- **Update column:** says which version isn't shared yet ("1.1.0 not shared yet"); up-to-date devices whose version
  isn't in the database get a nudge to share it; it no longer says "nobody has shared" when it just can't match the
  database's versions. Your own endpoint checks link Home Assistant's version numbers to firmware names for every
  device of that model, and the card remembers them.

### Fixed

- **The Devices tab's chosen columns** were saved but not loaded when the page opened (since 1.13.0), so they reset
  on every refresh.

## [1.16.0]

Zigbee Network Manager gets the same, as 1.16.0b1 (beta).

### Added

- **Firmware updates: should I install it?** When Home Assistant offers a firmware update for a device, the card
  now says so, and what the community found the update changes:
  - a notice at the top of every tab, listing the devices with an update, problems first (Show, Dismiss);
  - an **Update** column on the Devices tab, on by default: improvements, reported problems, "Be the first to share"
    or "Up to date";
  - a **Firmware update available** section in the device's side panel: the versions, release notes, what changes,
    a link to install it in Home Assistant and Zigbee2MQTT's page for the device.

  Whether an update exists comes only from Home Assistant's update entity for the device. What changes comes from
  scans of both versions in the community database, matched by the exact version number (never guessed from a
  name): new or lost endpoints and clusters, commands and settings (only where the older version was checked for
  them too), and known problems fixed or seen on the new version. When nobody has shared the new version yet, it asks
  you to be the first. Changes known only by a number are folded under Technical details.
- **What Zigbee2MQTT says an update adds** (new actions such as double and long press, settings and readings), from
  Zigbee2MQTT's own device definitions, shown apart from the scans and marked as not yet confirmed by an owner.
- **The endpoints view** shows the offered update above the endpoint cards, and what it changes on each endpoint.

### Fixed

- **Endpoints view, "New capabilities since your version"** didn't list whole clusters the newer firmware adds
  (Scenes, say). It does now.

## [1.15.0]

### Added

- **Zigbee Network Manager, for Zigbee2MQTT** (beta, released as 1.15.0b1). The same card, built for Zigbee2MQTT and talking to it through
  Home Assistant's MQTT connection: bindings, groups, the Advanced tab, scans and capability sharing, renaming, the
  Network tab (beta), and, with its integration, lost bindings, settings backups and Replace a device. It's published
  from its own repositories (`zigbee-network-manager` for the card, `zigbee-network-manager-integration` for the
  integration) and built from this one.
- **Zigbee Capabilities Scanner.** A small card for ZHA or Zigbee2MQTT users who only want to scan their devices
  and share the results with the community database. Published from `zigbee-capabilities-scanner`.

### Changed

- **New licence: GNU AGPL v3.0.** It keeps the project open source and makes sure changed versions,
  including ones run for others, stay open with the credits intact. Releases up to 1.14.0 stay under MIT.
  Contributions now need a contributor licence agreement (see CONTRIBUTING.md).
- **Advanced tab:** the cluster list follows the target you pick (a device, a group or the coordinator), grouped
  into the commands the source sends and the readings it reports.
- **Check and share capabilities** now scrolls its steps into view, so it's clear something happened.
- **Zigbee Network Manager has its own guide**, at lab.solgaard.uk/zigbee-network-manager, linked from its sidebar
  page. Its Devices tab no longer offers columns Zigbee2MQTT doesn't fill (quirk, LQI, RSSI, last seen).

### Fixed

- **Map filters showed the wrong state after a reload.** A saved "off" left its box ticked, so coordinator bindings
  showed with "Hide coordinator bindings" ticked. The boxes now follow the saved filters.
- **Shared storage: one browser could undo another's changes.** When two browsers (or tabs) saved close together, the
  later one wrote back its whole older copy. It now keeps the other browser's version and lays over only what it
  changed itself. A change made just before reloading the page is also saved straight away instead of being lost.

## [1.14.0]

### Changed

- **What you share with the community database now says more** (schema 2). Every shared scan, binding test, device
  answers and network report includes:
  - **An installation ID:** a random code made once for your Home Assistant (once per browser without the
    integration). It only links your own submissions together, so the database can count homes instead of
    submissions. It isn't based on any address and can't identify you.
  - **What it ran on:** Home Assistant and zigpy versions, radio type, the coordinator's make, model and firmware,
    and the card and integration versions.
- **Shared scans now include firmware even when the device couldn't be read** (a sleeping remote, for example). The
  firmware and hardware version Home Assistant already holds for the device are added.
- **Shared scans also say** whether the device is a router or end device, its power source, its manufacturer code
  and the quirk applied (name only), and, when they've been read, a summary of its bindings (how many, to devices,
  groups or the coordinator, which clusters, and the make and model of the devices it's bound to, never which ones)
  and whether it gets firmware updates from the coordinator or another device.
- **Network reports count presses made after a light's address changed**, not just the ones that were missed, so the
  database can tell whether address changes make misses more likely. Needs the integration.
- **Capability Explorer:** no more confidence stars. Evidence is shown as counts (scans and firmware versions), as on
  the website; stars only ever mean owners' ratings. Scans that disagree with each other are still flagged.
- **Capability Explorer scan counts** no longer add up every endpoint: a 4-endpoint device scanned twice showed 8.
- Clearer capability names, matching the website: **Colour control**, **Light level sensing**, **Security and
  contact sensing**, **Firmware update support**.
- **The coordinator's firmware** is included in what you share. Home Assistant doesn't keep it, so the integration
  reads it from zigpy.
- **The coordinator's endpoints view no longer offers a scan.** A coordinator doesn't answer these questions about
  itself, so the check only timed out; its details already go with everything you share.

Still never shared: Zigbee or IP addresses, device or area names, entity IDs, or the names of what a device is bound
to.

## [1.13.5]

### Fixed

- **"New capabilities since your version" listed commands the device already had.** Firmware comparison matched
  commands and attributes by name, and older shared scans (card 0.20 and earlier) recorded raw names such as `add`
  where newer ones say **Add to group**. The same command then looked new on the newer firmware. Commands and
  attributes are now matched by cluster and number. This also affects the Capability Explorer's **Compare
  firmware**, which now shows only real differences.
- **"Differs by firmware" flags on devices with more than one endpoint.** A command on endpoint 2 but not endpoint 1
  was counted as changing between firmware versions, even on a single firmware. Only the same endpoint on different
  firmware is compared now.
- Capability lists show each command once, by its readable name, instead of both `add` and **Add to group**.

## [1.13.4]

### Added

- **A Guide link** at the top right of the ZHA Bindings page. It opens the guide's page for the tab you're on (the
  Map, Bindings, Devices and so on) in a new browser tab. The ⚙ panel's About section links to the guide too, for the
  card on its own.

### Changed

- **The page's title** reads **ZHA Bindings Manager**, the product's name, instead of "ZHA Bindings". The sidebar entry
  keeps its shorter name.

## [1.13.3]

### Fixed

- **The Advanced tab's note about the Groups tab** wrapped oddly, with the link, the button name and the rest of the
  sentence on separate lines. It now reads as one sentence.

### Changed

- **README:** the integration is installed straight from the default HACS store (no custom repository step), the
  card-or-integration table lists lost-binding recovery, device configuration backups and replace, and settings
  backups are described as what they are: a device's own settings, groups and bindings, not a Zigbee network backup.

## [1.13.2]

### Fixed

- **Names no longer print on top of each other on the Map and the Floor Plan.** As on the Network tab since 1.12.0, a
  name that would overlap another name, or run under another device, is hidden. The coordinator and groups keep theirs
  first, then the devices with the most bindings. Point at a device to see its name (it also comes to the front), or
  zoom in: names come back as they get room. A line under the picture says how many are hidden.

### Changed

- **A shorter README** that points to the new guide at https://lab.solgaard.uk/zha-bindings-manager/ for the details,
  with screenshots from a real network.

## [1.13.1]

### Fixed

- **The Devices tab's Quirk column** showed the end of the quirk's name for some devices (for example "/ RS-R03AZG)"),
  because ZHA reports a quirk as "module:Class" or, for a quirks v2 one, "module:(Maker / Model)". It now shows the
  class name, or the module followed by "(v2)", with the full name when you point at it.

## [1.13.0]

### Added

- **Choose the Devices tab's columns, and their order.** **Columns…** above the table lists every column with a tick
  box: show only what you want, and drag the rows (or use the arrows) to put them in your order. Name always stays
  first, and **Reset to default** goes back to today's table. The choice is saved with the rest of the card's settings,
  so with the integration's shared storage it's the same in every browser.
- **New columns**, all off by default: Floor, Role (coordinator, router or end device), Lost (bindings it's lost), If it
  loses one (its lost-binding setting), Firmware, Quirk, LQI, RSSI, Last seen, Available, Parent (a battery device's
  router, from the last network scan), Community database, IEEE, Network address and Manufacturer code. Most come
  from ZHA's own device list, so showing them sends nothing to your devices. Columns that need something you don't
  have (Lost needs Watch for lost bindings, Parent needs Experimental features) aren't offered, and the dialog says why.
- Every column sorts, with empty cells last. A count of devices (and how many match the search) sits above the table.

### Changed

- **The firmware update server notice is one line.** It says how many devices claim to be an update server and how many
  get their updates from the wrong device, with **Details** for the explanation, a link to what to do, and a button per
  device. Whether Details is open is remembered.

- Links to the community database website use its own address, zigbee.solgaard.uk.

## [1.12.0]

Needs integration 1.12.0 for everything below except the lost-binding rows.

### Added

- **Device configuration backups:** each device's side panel has a **Configuration** section. **Back up now** saves every
  setting ZHA knows on each of its endpoints: power-on behaviour, dimming levels and speeds, and maker-specific settings
  its quirk defines (SONOFF's detach-relay mode and network LED, for example), plus its groups and bindings. Mains
  devices are backed up automatically after a scan, once a week; the last 5 backups are kept.
  - **View and restore…** shows the saved settings next to what the device has now, with the ones that differ ticked.
    **Write** sends only the ticked ones and reads each back: done, refused by the device, or didn't stick.
  - **Apply to another device…** compares a backup with any other device (same model first) and offers only the
    settings that device has too, with an endpoint map when the endpoints don't match.
  - **Export** and **Import…** a backup as a file.
  - **Replace this device** gets a **Copy settings…** step.
- **Devices that were removed and paired again:** a device removed from ZHA is reset, so it loses its bindings, its
  groups and its settings. When it's paired again with the same address, a notice above the Bindings table and in its
  side panel offers **Restore everything…**: it adds it back to its groups, shows which settings differ from its last
  backup before the removal for you to write, then puts its bindings back and reads them back from the device, so they
  go onto a device that's already set up again (detach-relay mode and so on).
- **Firmware updates** in each device's side panel: **Check** reads where the device sends its firmware update requests,
  by name. It should be the coordinator; any other device means its updates time out. A device that claims to be a
  firmware update server is flagged there and in a notice on the Devices tab. The SONOFF ZBM5-3C-80/86 on firmware 1.0.6
  does this, and it stops updates for the devices around it.
- **OTA server** column on the Devices tab (click a cell to check that device; it updates straight away): every device's firmware update server at a glance (the coordinator, not
  set, or the device it wrongly uses, in amber), sortable so problems come first. **Check update servers** in the notice
  reads every mains device one at a time; answers are saved, so they're still there after a reload.
- **Lost bindings as rows in the Bindings table**, with the lost target struck through, when it was noticed, **Put
  back** and **Removed on purpose**. They also show when the table is filtered on the device, and under Errors.

### Changed

- **Network tab (beta): names no longer pile on top of each other.** Where two names would overlap, or a name would run
  under another device, the less important one is hidden: the coordinator, the route being shown and the routers with
  the most links keep theirs. Zooming in makes room, so more names appear, and pointing at a device always shows its
  name. A line under the picture says how many are hidden.
- **Names: Small / Medium / Large** on the Network tab sets the size of names and devices, remembered in this browser.
  Devices are drawn smaller than in 1.11.0 at every size.

### Fixed

- A device's group bindings are now reported as lost after it's removed and paired again. Removing it took it out of
  its groups, so they were treated as "left the group" and quietly dropped (integration 1.12.0).

## [1.11.1]

### Fixed

- **Put back / Put all back:** after putting lost bindings back, the side panel, Map and table weren't updated (a
  device could still say it controls nothing until you rescanned it), and the message could say "Nothing to put back"
  even though it worked. The card misread the integration's answer; it now reads each device's result and rescans the
  devices that changed.
- **Check again** (lost bindings) also rescans the devices it found with lost bindings, so the rest of the card shows
  what they have now.

## [1.11.0]

### Added

- **Route to the coordinator (Network tab, beta):** choose any device in the new list beside the map, or open its side
  panel and choose **Route to the coordinator…**, to see the hops its messages take to Home Assistant, each in its
  link-quality colour, with the weakest hop named. It says when the routers on the route were last read (and warns if
  that's more than a week ago), with **Read these routers again**. It's the direction a device's reports and button
  presses travel; commands from Home Assistant can come back another way. Requested by AllardKatan in integration
  issue #49, to find out why some devices react slowly.
- **All floors (Network tab, beta):** with Home Assistant floors, **Layout** has **All floors**: every floor's plan in
  one picture, side by side on a wide screen and stacked on a phone, in floor-level order, so links and routes between
  floors are drawn as lines. Also from issue #49.

### Changed

- **Network tab labels and devices** are now a fixed size on screen whatever the plan's own size or shape (tall or
  small plans used to get tiny labels), and grow gently as you zoom in instead of staying the same size (issue #49).

### Fixed

- **SVG floor plans exported with only a viewBox** are sized from the file itself. Browsers report such SVGs as
  300×150-style defaults (or 0×0 in Firefox), which made devices and labels on them tiny or broke the Network tab.
- The Network tab's "Snapshot of N of M routers" and "oldest read" count only routers that are still in the network;
  devices removed since an older scan could make it read "32 of 30". They're also left out of **Didn't answer**.

## [1.10.7]

### Fixed

- **"Messages from the coordinator" warning (Experimental):** with integration 1.10.7 it no longer counts the
  coordinator's own network-management messages, such as its answers to ZHA's network scan of itself. These are
  harmless and could set off the warning on some adapters. The warning now says which clusters the messages were on,
  and that 0x0000 is always the coordinator's own address. With an older integration it suggests updating first.

## [1.10.6]

### Fixed

- **Bindings to devices that are no longer in ZHA can be removed.** zha-toolkit looks the target device up before
  removing a binding, fails for a removed device, and never sends the request (a known zha-toolkit bug, reported to its
  developer), so **Unbind** and **Unbind all** left them in place. With the integration 1.10.6 the card now has the
  integration send the unbind itself, which needs no lookup and removes exactly that binding. Without the integration,
  the card removes the bindings on that endpoint and cluster and puts the others back. Reported by Mayhem_SWE on the
  forum (five bindings from an IKEA bulb to an old IKEA device).
- With the integration, a light's own binding to a group is also removed directly, without the remove-and-restore
  step from 1.10.5.
- When a device refuses to remove a binding, the message now says what it answered (for example NO_ENTRY: some devices
  won't remove a binding they created themselves) instead of a bare address.

## [1.10.5]

### Fixed

- **A light's own binding to a group can now be removed from the Bindings tab.** A light that reports its state to a
  group (for example to a group that has since been deleted) is bound on a cluster it receives, and zha-toolkit's group
  unbind can't remove that kind of binding, so Unbind failed. It now removes the bindings on that endpoint and cluster
  and puts back the others it had there (usually its binding to the coordinator), then checks both. Deleting a group on
  the Groups tab does the same instead of leaving such a binding behind. Reported by Mayhem_SWE on the forum.

### Changed

- **Coordinator-address warning (Network tab, beta):** when the device using the coordinator's address isn't one ZHA
  knows, the warning now says which router's neighbour list it's in, so you know where to look, and that an entry only
  one router lists may be an old one. Placeholder addresses some routers use for unknown neighbours (all zeros or all
  `ff`) no longer count. Asked by allard77 on the forum.
- Links to the Zigbee Capabilities website now use its new address, https://zigbee.solgaard.uk.

## [1.10.4]

### Fixed

- **Removing a light from a group no longer shows up as a lost binding.** A light keeps its own binding to a group it's
  a member of (for example Basic or On/Off reporting) and drops it when it leaves the group. Removing a light on the
  Groups tab, deleting a group, or deleting the group a failed setup created now tells the lost-bindings watch that
  this is on purpose (needs the integration 1.10.4).

### Changed

- The lost-bindings notice now says that it's about bindings that disappeared without being removed in ZHA Bindings
  Manager.

## [1.10.3]

### Added

- **Remove what a failed setup added.** When "Set up what this controls" ends with the devices not responding
  (answering **None**: the remote stored the binding but doesn't send to it), the result now offers **Remove what this
  set up**. It removes only the bindings this run added (not ones the remote already had), checks the remote's table
  to confirm they're gone, and can also delete the group the run created. A battery remote is asked to wake first. The
  group is only deleted once nothing points at it, and removals count as on purpose, so the lost-bindings watch doesn't
  report them. Requested by asbachb (integration issue #41).
- If a group binding didn't work, **bind to each device directly** now removes the group binding first, so the remote
  isn't left with both.

## [1.10.2]

### Added

- **The selected tab stays in the address** in the integration's sidebar page: `/zha-bindings-manager#bindings`.
  Reloading keeps you on the same tab, and a link can open one directly (`#map`, `#floor-plan`, `#bindings`,
  `#devices`, `#groups`, `#capabilities`, `#advanced`, `#network`). Switching tabs updates the address without
  adding to the browser history, so Back still leaves the page. On your own dashboards the address is left alone.
  Requested by asbachb (integration issue #40).

## [1.10.1]

### Changed

- **Device questions: switch modules get their own type.** A module fitted behind a normal wall switch (a Sonoff
  ZBMINI, for example) was asked about "the button", which it doesn't have. It's now its own device type, with its
  own uses (wired to a normal switch, switch input separated from the relay, or switched only over Zigbee) and a
  detached-mode question about the switch wired to it.
- **New question for anything that switches a load:** "Does it respond to remotes bound to it?", including "Stops
  responding until bound again".
- "Is it a good router?" can now be answered "It isn't a router", for end devices such as the ZBMINIL2.
- The questions come from the community database, so this applies as soon as the database has it; 1.10.1 bundles
  the same questions for when the database can't be reached.

## [1.10.0]

### Added

- **Address changes and missed presses** (needs the integration 1.10.0, on by default). Some remotes stop controlling
  a light although the binding is still in their table (HarvsG's TRÅDFRI switches); one theory is that the light's
  short network address changed and the battery remote keeps sending to the old one. The integration now records
  every device's network address over time, and the presses where a light bound directly to a remote didn't follow,
  noting whether that light's address had changed since the last press that worked.
  - A notice on the Bindings tab when addresses change or presses are missed, with **Show** (the history and each
    missed press) and **Share anonymously…**.
  - **Share anonymously…** prepares a report for the community database: every device's make, model, firmware,
    power source and role (the coordinator too), its address changes and the missed presses. Devices are numbered;
    no addresses, names, areas or times of day. You review it, and nothing is sent until you submit the GitHub issue.
  - The side panel shows a device's network address, and how often it changed.



Rolls up what was tested at home as 1.7.0, 1.8.0 and 1.9.0 betas. Lost bindings, Replace a device and the Messages
count need the [integration](https://github.com/hsolgaard/zha-bindings-manager-integration) 1.9.0.

### Added

- **Lost bindings.** The integration remembers which bindings each device had and notices straight away when one
  disappears (a reset, a firmware update, a full binding table), on any scan, the nightly check or a button press.
  A red banner above the Bindings table lists them with **Put all back**, **Check again** and, per binding,
  **Removed on purpose**; Binding Health gets a **Lost** chip; the Map draws them as dashed red lines. Battery
  devices that are asleep are put back at their next button press. Unbinding in the card is never reported as lost.
  Requested by HarvsG.
- **Per device: Off, Tell me or Put back automatically** in the side panel. Automatic put-back stops after 3 times a
  day and tells you instead. Optional per remote: **Switch the lights from Home Assistant if a press doesn't reach
  them** (On, Off and Toggle on direct bindings; not groups). A **What to expect** block lists the pitfalls.
- **Replace this device…** in the side panel (and **Move to a new device…** on the removed-devices banner): choose
  the new device, see whether it can do everything the old one did (each binding checked in the right role, with an
  endpoint mapping for multi-gang devices and the community database's commands where known), copy bindings and
  group memberships with a read-back of each, then clean up the old ones.
- **How does it behave?** in every device's side panel: a few questions with preset answers about what a scan can't
  show (whether it stays connected, what a press really sends, power-cut behaviour, batteries…), starting with what
  you use the device for, plus an optional rating. Answers are kept per firmware in the community
  [zigbee-capabilities](https://github.com/hsolgaard/zigbee-capabilities) database (CC0) and shown to everyone with
  that model. Nothing is sent until you submit the pre-filled GitHub issue.
- **Messages to Home Assistant** (Network tab, Experimental features): how many messages each device sends a minute
  now and over the hour, with chatty devices flagged and the coordinator's own counters, to find a device flooding
  the network. Prompted by tube0013's WTH thread.
- **Groups only on devices** in the Groups tab: group IDs that bindings use but ZHA doesn't know (made by Find & Bind,
  say), with **Add to Home Assistant**.

### Changed

- A binding to a group Home Assistant doesn't know is now **Info**, not a warning: devices that joined it still
  receive the commands.
- The side panel wraps long values instead of running off its edge.

## [1.6.1]

### Fixed

- **What other users found now only counts reports for the clusters you're binding.** The guided setup's hints
  and suggestion counted every report for a remote, whatever it was bound for. So, for example, earlier reports
  that bound an IKEA TRÅDFRI open/close remote's Level Control to lights (stored but ignored, since it doesn't
  send Level Control) also warned against setting it up with a blind. Reports are now matched on the clusters
  being bound, and the hint updates when you change the clusters on the review step. Needs the updated
  zigbee-capabilities index; with an older one, all reports still count. Thanks to HarvsG
  (zigbee-capabilities#387).

## [1.6.0]

### Added

- **Remotes can control blinds and curtains.** The guided setup now handles Window Covering, so an open/close remote
  (IKEA TRÅDFRI open/close remote, for example) can be set up to control a blind, directly or through a group, with a
  button test asking you to press open, then close. Requested by HarvsG in zigbee-capabilities#387.

### Changed

- **Control lights with this… is now Set up what this controls….** It isn't only for lights any more, and the
  button now says what it does: choose what this remote or switch controls. The steps talk about devices, not
  lights.
- **The guided setup asks how to control the devices: directly or through a group.** After you tick the
  devices, the card asks **How should it control them?**. **Directly** binds the remote to each light; **Through a
  group** binds it once to a ZHA group. It suggests one (marked *suggested*) until you pick: directly for a single
  light, or when a light can't join groups; a group for several lights; and whatever other users reported works for
  that remote (for example, directly for a remote that rejects group bindings, or a group for one that only sends
  to groups). The group options only appear when you choose a group. Before, the flow always led with a group and
  binding directly was tucked away on the review step.
- **Binding directly is no longer limited to 4 lights.** Some remotes don't support group bindings at all, so a
  hard limit left no way to control more lights with them (IKEA TRÅDFRI on/off switch, reported by HarvsG in
  zigbee-capabilities#384). Above 4 lights the card now warns roughly how many binding-table slots it needs; each
  binding is still checked, so any that don't fit show as failed.

### Fixed

- **The Advanced tab no longer reports a failed bind that worked.** zha_toolkit can report "bind_ieee reported
  failure" for a bind that's on the device, for example when it picks the endpoints or default clusters itself. The
  card now judges the result by the device's binding table after the bind: it says the binding is confirmed when a
  new matching binding is there, and only reports a failure when the device answered and none is. Reported by
  HarvsG in zigbee-capabilities#387.
- **A battery remote's capabilities can be shared even when the command check doesn't finish.** A remote often falls
  asleep before the check completes, which left nothing to share. Once a check has ended, timed out or been
  stopped, **Share what's known to community database** shares the device's endpoints and clusters, marked as not
  checked. The hint now says to press a button just before starting and every few seconds until it finishes.
  Reported by HarvsG in zigbee-capabilities#387.
- **Lights that can't join a group are no longer offered for one.** A light can only be in a ZHA group if it has
  the Groups cluster; some don't (SONOFF ZBMINIL2, for example). Adding one used to fail with "ZHA didn't list …
  afterwards. Check the light is online". The guided setup now tags these lights *can't join groups* and won't
  use a group for them, the Groups tab's **Add lights…** shows them greyed out with the reason, and the error,
  if it still happens, says why.

## [1.5.2]

### Added

- **Network tab (beta): devices using another device's network address are flagged.** Every Zigbee device has a
  network address, and the coordinator's is always 0x0000. A device that claims the coordinator's address, or two
  devices sharing one, can confuse or flood the whole network: lights responding late or not at all, and timeouts.
  The Network tab now lists these first, in red, naming the devices, and the device's side panel says so too. Found
  from the routers' neighbour tables the Network tab already reads. Prompted by tube0013's "WTH did my ZHA light
  turn on 40 seconds after I toggled it?" (an innr SP234 plug advertising itself as 0x0000).

## [1.5.1]

### Changed

- **Manufacturer-specific clusters are no longer checked.** Clusters from 0xFC00 up aren't part of the Zigbee standard:
  each manufacturer uses them for its own features, and devices usually set these bindings up themselves. The card
  can't tell what they do, so it no longer warns about them (IKEA TRÅDFRI bulbs bound to their own group on 0xFFFD,
  for example, were each shown as a warning with advice to remove the binding). They're listed in the Bindings tab
  with an info note, left off the Map unless reporting bindings are shown, and not counted as control in the side
  panel or the Groups tab. Thanks to ozaz for reporting it.
- **The check after the guided setup is quicker.** It reads the remote's binding table once instead of retrying, and
  while it checks it asks you to press a button on a battery remote. If the lights already respond, **It already
  works: skip the check** goes straight to the button test; lights responding there confirm the bindings. Before,
  a remote that had gone back to sleep could keep the check waiting for several minutes, even though the binding
  already worked. Thanks to John_smith for reporting it.

## [1.5.0]

### Added

- **Groups tab.** Every ZHA group with its lights and the remotes bound to it. Add or remove lights, bind another
  remote to a group (**Add a remote…**), start **New group for a remote…**, and delete a group, with the option to
  unbind the remotes still pointing to it first so they don't keep dead bindings. A light's binding reporting its own
  state to the group is removed too, and when a device can't be reached the card says why for each one and offers
  **Try again** or **Delete and leave these bindings**. Thanks to John_smith for the suggestion.
- **Network tab (beta, needs the integration with Experimental features on).** Reads your routers' routing and
  neighbour tables with zha-toolkit when you click **Scan network**, and shows link quality on your floor plan.
  - **Show** picks what's drawn: *Strongest links*, *Every link heard*, or *Routes my bindings use* (arrowed hops
    for each binding, with a list of the weakest). A short explanation of links versus routes sits under it.
  - Battery devices are drawn as dots joined to their parent router, or marked *parent unknown*.
  - Routers that haven't been read are labelled *(not read)*; routers that didn't answer are listed with **Read
    again**. Any router can be read on its own from its side panel (**Read this router**).
  - Tap a link for both directions' readings, or a battery device's line for its parent link; zoom and pan on phones
    (devices and labels keep their size). Suggestions point at weak spots.
- **Check route…** in a remote's side panel: the likely path of each binding through the mesh and its weakest hop.
- **Show route on the Map** (beta) in a binding's details, or **Show on the Map** in a remote's Check route…: draws
  the binding's likely route over the Map, hop by hop, coloured by link quality. The hint under the Map mentions it.
- **Floors.** With floors set up in Home Assistant, each floor gets its own floor-plan image and placements, and the
  Network tab shows one floor at a time plus the links between floors. Your existing plan becomes the lowest floor's.
- **Community database status in the side panel:** whether the device's model is in the capability database yet,
  with a link to check and share it if not.
- **Unconfirmed binds on the Map.** A bind that couldn't be confirmed yet (usually a sleeping battery remote) is
  drawn as a dashed line; click it to check again. Unconfirmed changes are remembered across a reload for 14 days.
- **Newer reads from the integration are used.** When the integration has read a device's bindings more recently
  than the card (device-page Rescan, nightly check), the card uses that read when it opens.

### Changed

- **Swipe right to close the side panel** on phones and tablets.
- **The guided setup moved to the Groups tab** (**New group for a remote…**). The toolbar button is gone; remotes'
  side panels still have **Control lights with this…**. Group membership details on the Map now link to the Groups
  tab.

### Fixed

- **Tabs update after a dialog changes something.** A group made in the guided setup, for example, only appeared on
  the Groups tab after switching tabs.
- **Clearer unbind errors.** A failed unbind or **Unbind all** now shows zha-toolkit's own error. Unbinding from a
  device that's already been removed from ZHA hits a known zha-toolkit bug; the card now explains it and the
  workaround (pair the removed device again, then unbind it normally). An error with no details from Home Assistant
  now reads "unknown error (no details)" instead of raw JSON.

## [1.4.2]

### Fixed

- **The device side panel only lists real control under Controls and Controlled by.** A binding on a cluster the
  device only serves is the device reporting its own state (for example a light bound to its group on Basic), not
  control. These were listed as if the device controlled the group, and as if a light controlled the other lights in
  its group. They now appear as a separate "Reports its own state to…" line, and "Also bound to the coordinator…"
  only counts clusters the device sends commands on.

## [1.4.1]

### Security

- **Saved scan data is validated when it's loaded.** Every saved binding is rebuilt from strictly typed fields
  (whole-number endpoints and cluster ids, colon-hex addresses, group ids) and anything malformed is dropped, and the
  remaining binding fields shown in the Bindings table and dialogs are escaped. Before, a crafted saved binding could
  put markup into the page. Together with the
  [integration 1.4.1](https://github.com/hsolgaard/zha-bindings-manager-integration/releases/tag/v1.4.1), which now
  only lets admins save shared data, this closes a way for a non-admin user to run script in an admin's browser.
  Thanks to Franck Nijhof (@frenck) for spotting it in the HACS review.

## [1.4.0]

### Added

- **Control lights with a remote… in the toolbar.** The guided setup no longer has to be found inside a device's view.
  It now starts by picking the remote or wireless switch, then the lights. The Advanced tab points to it too.
- **Choose a new or an existing group up front.** The first step of the guided setup asks whether to create a new
  group (with a name you can change) or use an existing one, and says what will happen: for example that the lights
  you ticked already form a group, which will be reused. Review states it plainly ("Group: create Hall dimmer lights
  with 3 lights"). Before, a new group was only mentioned on the second screen.
- **Device side panel.** Clicking a device anywhere (a Map node, a name in the Devices or Bindings tab, or a
  `?device=` link) opens a panel on the right instead of a dialog. It shows the device's photo, area, model, firmware
  and when its bindings were last read, what it controls and what controls it (click one to move to that device),
  its group memberships, binding problems, and its actions:
  - **Control lights with this…** (remotes and switches),
  - **Show its bindings**, which filters the Bindings tab to this device (what clicking a name used to do),
  - **Rescan bindings**,
  - **Check and share capabilities…**, which explains the steps, then checks every endpoint's supported commands in
    turn and ends with **Share scan to community database**,
  - **Show endpoints…**, the per-endpoint view (formerly the "exploded" view, now called Endpoints and clusters),
  - **Open in Home Assistant**.
- **Check all endpoints** in the Endpoints and clusters view runs Check supported commands on every endpoint, one
  after another.

### Removed

- The **Explode** button in the Devices tab. Click the device's name instead.

## [1.3.2]

### Fixed

- **Device photos for devices whose Zigbee model isn't their product code.** zigbee2mqtt.io names its photos by
  product code, while ZHA shows the model the device reports, and the two often differ (the Clipsal Wiser 2AX switch
  reports "CH2AX/SWITCH/1" but its photo is "41E2PBSWMZ/356PB2MBTZ"; the IKEA RODRET is "E2201"). The card now
  looks the model up in a map built weekly from Zigbee2MQTT's own device definitions
  ([zigbee-capabilities#325](https://github.com/hsolgaard/zigbee-capabilities/issues/325)). The map also tells
  Tuya devices that share a model string (TS0601, TS011F…) apart by manufacturer, so many of them now get a photo
  too. The map is only downloaded when **Show device photos** is on.

## [1.3.1]

### Added

- **Open a device straight from a link.** `/zha-bindings-manager?device=<address>` opens that device's view as soon
  as the page has loaded. The [ZHA Bindings Manager integration 1.3.1](https://github.com/hsolgaard/zha-bindings-manager-integration/releases/tag/v1.3.1)
  uses it for the **Open in ZHA Bindings Manager** link on each device page's Bindings sensor, and for **Learn more**
  on its "Bindings disappeared" Repairs issue.

## [1.3.0]

No card changes. This release keeps the card's version in step with the
[ZHA Bindings Manager integration 1.3.0](https://github.com/hsolgaard/zha-bindings-manager-integration/releases/tag/v1.3.0),
which can check bindings every night and raise a Repairs issue, with a button to put them back, when a binding
disappears from a device.

## [1.2.0]

No card changes. This release keeps the card's version in step with the
[ZHA Bindings Manager integration 1.2.0](https://github.com/hsolgaard/zha-bindings-manager-integration/releases/tag/v1.2.0),
which adds a **Bindings** sensor and a **Rescan bindings** button to the Home Assistant device page of every ZHA
device that controls, or is controlled by, another device or a group.

## [1.1.0]

### Added

- **"Control lights with this…": a guided way to make a remote control several lights.** Open a remote's device
  view and click **Control lights with this…**, or drop a remote onto a group on the Map. Then:
  1. **Choose lights.** Every light the remote can control is listed, or start from an existing group.
  2. **Review.** The card shows what other users found when they tried this remote (from the community database),
     explains what to expect (not every remote supports group bindings, "stored" isn't the same as "working",
     battery remotes need to be awake), and lists which clusters it will bind and which lights support each one.
     Clusters none of the lights support are left out. You can choose one group binding (recommended) or, for up to
     four lights, a binding to each light.
  3. **Set up.** The card reuses a group with exactly those lights or creates one, adds the lights and checks ZHA
     lists them, asks you to wake a battery remote, binds each cluster, and checks the remote stored them. If the
     remote didn't answer the check, you can wake it and check again.
  4. **Test.** Press the remote's buttons and say whether all, some or none of the lights responded.
  5. **Result:** works, works for some lights, stored but ignored, or rejected, with what to do next. If a remote
     rejects or ignores group bindings, the card offers to bind each light directly instead.
- **Share what you found.** The result page offers to share it with the community database as a prefilled GitHub
  issue (model, firmware, clusters, number of lights and result only: no names or addresses), so the next person
  with that remote knows what to expect. If the remote isn't in the database yet, it also suggests sharing a scan.

### Changed

- Dropping a remote onto a group on the Map now opens the guided flow instead of the Advanced tab. Dropping onto a
  device, or dropping a device that isn't a remote, still opens the Advanced tab, and the flow has a link to it.

## [1.0.5]

### Added

- **Group bindings: does anything in the group support that cluster?** When you bind to a group on the Advanced tab,
  a line under the Cluster field now says how many devices in the group can act on the selected cluster, and names
  the ones that can't. For example: "No device in Test group supports Level Control (Sonoff light). The binding can
  still be made, but nothing in the group will act on these commands." If a group binding is confirmed but nothing in
  the group can use it, the status message says so too. Binding is still allowed, because you might add a suitable
  device to the group later. The coordinator is left out of the count.
- **Binding Health checks group members.** A group binding where no member supports the cluster is now a warning
  (it does nothing, and uses one of the source's binding-table slots). One where only some members support it is
  shown as information, listing which ones. A binding to a group with no members is a warning.

## [1.0.4]

Thanks to John_smith for testing 1.0.3 with an xsky dimmer and light and reporting all of these on the
[community forum](https://community.home-assistant.io/t/zha-bindings-manager-1-0-see-diagnose-and-manage-zigbee-direct-bindings-in-zha/1030616/5).

### Fixed

- **Binding a battery remote no longer looks like a failure.** After every bind or unbind the card reads the source
  device's binding table to check the result. A battery remote is usually back asleep by then, and the card used to
  report "Bind failed" even when the bind had gone through. There are now three outcomes:
  - **Confirmed**: the device answered and the change is there.
  - **Not confirmed yet**: the device didn't answer the check. The status bar says so and offers **Check again**, and
    the change is listed above the Bindings table until that device next answers a scan. Wake the device (press a
    button) and click Check again.
  - **Failed**: the device answered and the change isn't there.

  The same applies to Unbind, both from a binding's dialog and from the Advanced tab. The check after a bind or unbind
  now uses the single-device retry count from the ⚙ settings, so a device that is only just awake has more chances to
  answer. Unconfirmed changes are kept until the page is reloaded; **Dismiss** stops tracking them.
- **The Bindings table no longer says "No bindings loaded yet" when bindings were loaded.** If every scanned binding
  targets the coordinator and "Hide coordinator bindings" is on, the table now says that's why it's empty. When the
  health filter or search hides everything, the message names which one.
- **"Check supported commands" no longer waits forever.** It shows how long it has been running, has a **Stop waiting**
  button, and stops waiting by itself after 2 minutes. The request itself can't be cancelled in Home Assistant, so if
  the device answers later, the results still appear.

### Changed

- **Binding Health says "Valid" instead of "OK".** It checks that the devices, endpoint and cluster exist, not that
  the binding does what you meant, and "OK" suggested more than that. The CSV, JSON and PDF exports use the new label
  too.
- **Binding Health flags unusual device-to-device bindings.**
  - A **Basic** cluster binding between two devices is now a warning. Basic only holds device information, so the
    binding doesn't let either device control the other; it's usually a leftover or a mistake, often in the wrong
    direction (for example from a light to its remote).
  - A binding on a cluster the source only reports on (rather than sends commands for) is now shown as information:
    "Reporting binding to another device, not a control binding".

## [1.0.3]

### Fixed

- **A scan where nothing responds no longer blames sleepy devices.** If every device failed, including mains-powered
  devices and the coordinator (which never sleep), the summary still said "N did not respond (sleepy/offline devices
  are normal)". That usually means zha-toolkit isn't working, so the card now says so and shows the first actual error.
  Thanks to tamernbl for the report
  ([integration issue #2](https://github.com/hsolgaard/zha-bindings-manager-integration/issues/2)).
- **Scanning without zha-toolkit** now stops straight away with a clear message ("zha-toolkit isn't installed or isn't
  loaded"), instead of trying every device and reporting them all as not responding.

### Changed

- **The scan summary separates battery devices from mains-powered ones.** Battery devices that miss a scan are normal
  (they sleep) and are shown as information. Mains-powered devices that don't respond are named, because they're
  worth checking.

## [1.0.2]

No card changes. This release keeps the card's version in step with the
[ZHA Bindings Manager integration 1.0.2](https://github.com/hsolgaard/zha-bindings-manager-integration/releases/tag/v1.0.2),
which fixes a deprecation warning in the Home Assistant log.

## [1.0.1]

### Fixed

- **Removing a device from ZHA is picked up straight away.** The card used to read the device list once, when the page
  opened, so a device removed from ZHA still looked live until the browser was refreshed. Its saved bindings stayed
  Info, "Scan bindings" couldn't clear them, and scanning it failed as if it were asleep. The card now watches Home
  Assistant's device registry and reloads the device list when a device is removed, added, renamed or moved to
  another area. Every scan also reloads the list before it starts.
- **Scanning a removed device says so.** A single-device scan of a device that's no longer in ZHA now reports "Not
  scanned: … is no longer in ZHA" instead of "did not respond".
- **Counts for a removed device match the rows shown.** Coordinator bindings from a removed device were counted in
  Binding Health and the removed-device banner but hidden by "Hide coordinator bindings", so the banner could say 8
  saved bindings while the table showed 5. They're now always shown, since they need forgetting too.

### Changed

- **Removed devices keep their name.** Bindings from or to a removed device show its last-known name marked
  "(removed)", with its model and area, instead of a bare IEEE address and dashes.
- **Filtering on a removed device offers the clean-up.** The filter bar shows "Removed from ZHA" with **Forget** for
  its saved bindings and **Unbind** for bindings on other devices that still point to it. "Add binding from" is no
  longer offered for a device that can't be bound.

## [1.0.0]

ZHA Bindings Manager now comes in two forms that share one version number: this card on its own, and the
[ZHA Bindings Manager integration](https://github.com/hsolgaard/zha-bindings-manager-integration), which includes this
card plus shared storage, an automatic sidebar page and removed-device notices. See "Two ways to install" in the README.

### Added

- **Sidebar page support.** The integration's **ZHA Bindings** sidebar page runs this card full-page, with Home
  Assistant's usual header and menu button. It uses the same saved data as a dashboard card.
- **⚙ → About shows the integration** and its version, or "Card-only install". If the page is running a different card
  version from the one the integration includes, it says so: another copy of the card loaded first.

### Changed

- **Installing the card twice no longer breaks the page.** If a second copy loads (for example the HACS card and the
  integration's copy), it steps aside and logs which version is running instead of failing.
- **Shared storage respects the integration's setting.** If shared storage is switched off in the integration's
  options, the card uses this browser's storage.
- "ZHA Bindings Manager Backend" is now called the ZHA Bindings Manager integration throughout.

## [0.36.5]

### Fixed

- **Bindings from a removed device now always show as an Error with a Forget button.** If the device had also failed
  to respond to its last scan (common, since a device is often offline before it's removed), its rows showed as Info
  ("did not respond, wake it and rescan") with an Unbind button instead. "No longer in ZHA" is now checked first.

## [0.36.4]

### Added

- **Clean up bindings to removed devices.** When a live device still has bindings to a device that is no longer in
  ZHA, a banner above the Bindings table says how many there are. These bindings use slots in the device's binding
  table and send commands to nobody. **Show** filters the table to them, and **Unbind all** removes them one by one,
  rescans the devices involved, and reports what is really gone. Battery devices are usually asleep, so any that
  didn't respond are listed for a retry. Nothing is unbound automatically, because a device removed only to be paired
  again comes back with the same address and its bindings work again.
- **"Forget" for leftover data from removed devices.** Bindings read from a device that has since been removed from
  ZHA used to stay in the table permanently, marked as an error with an Unbind button that could never work. They now
  have a **Forget** button (also in the Health details), and the banner offers **Forget all**. Forgetting only removes
  the card's saved copy. Nothing is sent to your Zigbee network.

### Fixed

- **A full "Scan bindings" now clears saved data for devices no longer in ZHA.** Removed devices were never rescanned,
  so their old bindings were kept for ever. A single-device rescan never clears anything, and neither does a scan
  while the device list is empty, so a ZHA that fails to load can't wipe your data. Thanks to @MattWestb for the
  report.

## [0.36.3]

### Added

- **The card's version is now shown in the GUI.** A small `v0.36.3` label sits in the toolbar next to the storage
  badge, so you can see which build a browser has actually loaded without opening the developer console. This helps
  when one system seems to be running an older copy after an update (usually a cached Lovelace resource). Clicking the
  label opens this changelog.
- **New "About" section in the ⚙ settings panel.** It shows the card version with a changelog link and, when the
  optional ZHA Bindings Manager Backend integration is installed, the backend's version too.

### Fixed

- **The search box now filters the Devices tab.** It already filtered the Map and Bindings tabs but did nothing on
  Devices, which made a long device list hard to work through. It matches the name you gave the device, ZHA's own
  name, manufacturer, model, area or IEEE address. If nothing matches, the table says so and tells you how many
  devices the search is hiding.
- **The search box is hidden on tabs it doesn't apply to.** Floor Plan and Advanced don't use it, and the Zigbee
  Capability Explorer has its own search, so the toolbar box no longer appears there. Whatever you typed is kept for
  when you switch back.

## [0.36.2]

### Added

- **"Open in Home Assistant" button in the exploded device view.** It opens that device's own Home Assistant page
  (`/config/devices/device/<id>`, where the Zigbee device info, Reconfigure, entities and settings live) in a new tab,
  the same way Lighting Manager links to a light. The id comes from the device list ZHA already returns, so no extra
  request is made. If a device has no Home Assistant device id, the button is simply not shown. Clicking a device name
  in the Devices tab or the Bindings table still sets the Bindings filter, as before.

## [0.36.1]

### Changed

- **Target names in the Bindings table are now clickable.** Clicking one scopes the table to that device, with the
  Direction column and the All / Outbound / Inbound toggle, exactly as clicking a Source name does. Before this, a
  device that only ever receives control, such as a dimmer, never appeared in the Source column, so it could not be
  found without searching. Group targets stay plain text because there is no device to select.
- **A search term that names exactly one device now scopes the Bindings table to that device.** Typing "Repenic" or
  the name you gave the device shows every binding involving it, with the Direction column and toggle, and the banner
  says it was matched by your search. A "Clear search" button in the banner empties the box. A term shorter than three
  characters, or one that matches several devices, stays an ordinary text search so the layout does not jump while
  you type. A device you click always wins over a search match.

### Fixed

- **Search now finds a binding's target by the name you gave the device, not only its original ZHA name.** The target
  column was matched against the original name (for example "Repenic RD-250ZG"), so searching for the name shown in
  the Target column (for example "Dim1") found nothing. Both names are now searched for sources and targets alike.

## [0.36.0]

### Changed

- **The Bindings tab device filter now shows inbound bindings as well as outbound ones.**
  Previously, clicking a device name (in the Devices tab or the Source column) filtered the table to bindings that
  device is the source of. A device that only receives control, such as a dimmer controlled by a remote, therefore
  showed an empty table even though the Map showed the binding. The filter now matches bindings where the device is
  the source or the direct target of another device. This is the same rule the device drawer uses for its incoming
  list. A binding from a device to itself appears once.
- **A Direction column appears while a device filter is active**, showing "Outbound" or "Inbound" relative to the
  filtered device, with outbound rows listed first unless you sort by another column. The unfiltered table has no
  Direction column and is unchanged.
- **The filter banner has an All / Outbound / Inbound toggle** (default All) and now reads "Showing bindings
  involving X". The "+ Add binding" button is now "Add binding from X", since it always uses the filtered device as
  the source. Selecting a different device resets the toggle to All.
- **Export and Print follow the filter**, so with a device selected they include its inbound rows too. Each exported
  row still carries its own source and target, so no direction field was added.

### Fixed

- **The empty Bindings table no longer always says "No bindings loaded yet".** That message was shown whenever any
  filter hid every row, which sent people to rescan when nothing was wrong. It now says one of three things: nothing
  has been scanned yet; the selected device has no bindings in the chosen direction (with how many bindings the
  filter is hiding); or the health chips or search box match nothing. Selecting the coordinator while "Hide
  coordinator bindings" is on says that setting is the reason.

### Not changed

- Bindings that reach a device through group membership are not listed as Inbound for that device. The device
  drawer still shows them as "Member of".

## [0.35.1]

### Changed

- **Output capability wording now says what the evidence actually is: a declaration, not a tested behavior.**
  Found while building the public zigbee-capabilities website's new "Find the Right Device" search: a Xiaomi/Aqara
  contact sensor declares On/Off, Level Control, and Scenes as output clusters despite having no physical way to
  trigger any of them — a real, observed case of older Xiaomi/Aqara firmware reusing a boilerplate Zigbee descriptor
  across unrelated products (a known quirk in the ZHA/zigbee2mqtt community). Every place the Capability Explorer
  states an Output capability — the role badge tooltip, the per-cluster legend, and the device overview's "Can
  likely control..." sentence — now says this is the device's own declared Zigbee capability, accurate for the
  large majority of devices but not independently tested, rather than stating it as flat fact. No manufacturer-
  specific carve-out: this is a calm, one-time caveat shown everywhere Output appears, not a targeted warning.

## [0.35.0]

### Added

- **Plain-English device overview and Input/Output role badges in the
  Capability Explorer tab**, ported from the public zigbee-capabilities
  website. Each matched device (Explore My Devices) and search result
  (Find a Device) now shows a short overview answering, in everyday
  language, what the device can be commanded to do, what it senses or
  reports, and — the question a real support case spent over an hour on —
  whether it can directly control another Zigbee device over a bind
  without Home Assistant in the loop. A device that's commandable on a
  switch/dimmer/color/scene-type cluster but has no declared way to
  control another device gets an explicit "Cannot ___ directly" statement
  instead of silence, since an omitted sentence reads as "unknown," not
  "confirmed no." Each capability group in the expanded "Technical
  evidence" / "View capabilities" panel also now carries an Input/Output/
  Both badge (with a visible legend above the list), making explicit that
  a device's own existing bindings using a cluster do not by themselves
  prove it can control another device with that cluster — only a declared
  output (client-role) capability does.
- The deeper "what does Input/Output mean for this specific cluster"
  reference stays on the public website rather than being duplicated here
  — the overview's definition callout and the capability panel link out
  to https://hsolgaard.github.io/zigbee-capabilities/clusters.html.

## [0.34.4]

### Changed

- **Reverted the Advanced tab's Cluster dropdown to declared "out" clusters
  only** (0.34.2 and 0.34.3 are superseded). Both of those releases were
  chasing a misdiagnosis: a Repenic RD-250ZG's On/Off and Level Control
  never showed up here, and its own binding table did show entries using
  those clusters, which looked like proof the device could bind on them
  despite not declaring them as "out." It couldn't — every one of those
  existing bindings points at the coordinator, not at another device.
  That's the device reporting its own state outward (an attribute report),
  a mechanism that rides a binding-table entry without requiring a
  client-role declaration at all, and is completely separate from issuing
  a cluster command to control something else. A cluster only declared
  "in" (server) has no client-side implementation and cannot generate
  that cluster's commands toward anything, regardless of what binding
  table entries exist for it — so surfacing it here was never actually
  useful, just misleading. "Custom cluster ID…" remains available for
  attempting a non-standard bind anyway.

## [0.34.3]

> Superseded by 0.34.4, which reverted this change.

### Fixed

- **The Advanced tab's Cluster dropdown could hide a cluster the source
  device genuinely has, or make it vanish mid-workflow.** 0.34.2 widened
  the list to include clusters already used by an existing binding, but
  still keyed availability off live binding-table state — so a cluster
  disappeared the moment its one binding was removed (e.g. while testing
  whether a device's binding table was full), even though the device
  obviously still has that cluster. The dropdown now lists every cluster
  the selected endpoint declares — both "in" and "out" — unconditionally,
  plus anything already bound that isn't declared at all. Declared-"in"-
  only clusters get a note ("may not support commands") since they're
  less likely to actually generate outbound traffic, but they're never
  hidden — the goal is to show what the device has, not to guess in
  advance what will work.

## [0.34.2]

> Superseded by 0.34.4, which reverted this change.

### Fixed

- **The Advanced tab's Cluster dropdown could still hide clusters a device
  genuinely binds on, even after 0.34.1's cache fix.** Confirmed against a
  real device (Repenic RD-250ZG) whose "Existing bindings on this source
  endpoint" panel showed working bindings on On/Off and Level Control, yet
  the dropdown still only offered the zha-toolkit default and OTA — because
  the device's own reported simple descriptor doesn't declare those
  clusters as "out", even though it plainly works as a bind source for
  them (zha_toolkit's bind_ieee, like most ZDO Bind_req implementations,
  doesn't require that declaration to write a binding table entry). The
  dropdown now also includes any cluster already used by an existing
  binding sourced from the selected endpoint, even when it's missing from
  the declared-"out" list, labeled "— already bound here" so it's clear
  why it's showing up.

## [0.34.1]

### Fixed

- **A device's cluster list could go stale for the rest of the session and
  never recover.** `_ensureClusters()` fetched a device's clusters from ZHA
  once and cached them forever per card instance — if that first read
  happened before ZHA had fully finished interviewing the device (or
  otherwise came back incomplete), every later scan kept serving that same
  incomplete snapshot, no matter how many times you rescanned. This showed
  up two ways: the Advanced tab's Cluster dropdown could be missing
  clusters the device demonstrably has (e.g. On/Off, Level Control), and
  the Exploded view could come up with "No endpoint data came back for
  this device" for a device that had already been scanned successfully
  before. Every single-device scan entry point — the Advanced tab's "Scan
  this device", the Devices table's per-row scan button, Binding Health's
  "Rescan now", and opening the Exploded view — now forces a fresh cluster
  fetch alongside the binding rescan, instead of trusting whatever was
  cached first. The network-wide "Scan all" button is unchanged and still
  only refreshes bindings, to avoid multiplying API calls across every
  device on every full scan.

## [0.34.0]

### Added

- **Capability Explorer device cards now show a product photo**, the
  same zigbee2mqtt.io-derived image (and Tuya-model exclusion list) the
  Exploded view has always used — reusing the existing "Show device
  photo" setting rather than adding a second, separate toggle just for
  this tab. Falls back to a generic placeholder when no photo is
  available or the model is on the ambiguous-Tuya exclusion list,
  matching the same behavior already shipped on the zigbee-capabilities
  website.

## [0.33.0]

### Added

- **Capability Explorer device cards now show external references and a
  link to the full website record.** The [zigbee-capabilities
  database](https://github.com/hsolgaard/zigbee-capabilities) this tab is
  built on also tracks, for many devices, a link to that device's
  [Blakadder](https://zigbee.blakadder.com/) page and/or its official
  manufacturer/product page — supplementary context, never used to
  influence any capability or confidence data shown. Every device card (in
  both "Explore my devices" and "Find a device") now shows those links
  when they exist, plus a "View on website ↗" link that jumps straight to
  that device's full record on the public
  [zigbee-capabilities](https://hsolgaard.github.io/zigbee-capabilities/)
  site — every firmware version, per-endpoint technical detail, and the
  same external references, all in one place.
- **Tuya's internal manufacturer codes are now grouped as "Generic
  Tuya."** Devices reporting a raw `_TZxxxx`/`_TYxxxx`-style manufacturer
  string (meaningless to look at — nobody knows their device is
  manufactured by, say, `_TZ3000_46t1rvdu`) are now shown and filterable
  as "Generic Tuya" in the Capability Explorer, both in device card
  headers and the manufacturer filter dropdown on Find a Device. The raw
  string is still shown alongside the label, and nothing about the
  underlying data changes — this is purely a display/filter grouping, the
  same one already shipped on the zigbee-capabilities website.

## [0.32.4]

### Fixed

- **The "use shared storage" fill-in from 0.32.3 could silently lose what
  it just copied over.** Copying your data into shared storage doesn't
  reach Home Assistant immediately — it's normally batched with other
  saves and sent about a second and a half later. The fill-in wasn't
  waiting for that to actually complete before finishing, so if the
  dashboard reloaded (or the card re-rendered for any other reason) in
  that window, whatever had just been "imported" — most visibly, device
  positions and floor plan placement — silently reverted to empty the
  next time the card genuinely loaded from shared storage, even though
  the switch itself appeared to succeed. The fill-in now waits for the
  save to actually land before finishing.
  - If you already went through the "use this browser only" → "use
    shared storage" steps from 0.32.3 and lost positioning, do it once
    more now — this time it'll actually stick.

## [0.32.3]

### Fixed

- **Shared storage now covers everything, not just bindings.** When
  shared storage first shipped, only your binding/health scan results and
  per-device response history actually followed you between browsers and
  devices — floor plan (image and device placements), device positions on
  the Map view, endpoint annotations, saved filters, and the retry
  count/scan batch size/marker size/show-photos settings were all still
  stuck on whichever browser last touched them, even with shared storage
  active. All of these now go through the same shared storage as
  bindings data. If you already switched a browser to shared storage
  before updating, open the ⚙ settings panel and use "Use this browser
  only" then "Use shared storage" again to pick up the newly-synced
  settings (a one-time step; normal use afterward stays automatic).
- The "use shared storage" prompt now fills in whichever of these
  settings shared storage is still missing, rather than only handling
  scan data — and only fills in what's actually missing, so a browser
  that finds shared storage already has scan data from another device
  can still contribute its own floor plan without touching that
  device's data.

## [0.32.2]

### Added

- **You can now switch storage mode from the settings panel.** Previously,
  the choice between "this browser only" and shared storage was only ever
  offered once, the first time a browser saw the backend — after that
  there was no way back short of clearing browser data. The ⚙ settings
  panel's Storage section now has a button for switching either
  direction: "Use shared storage" (safe either way — it won't overwrite
  existing shared data, following the same logic as the one-time prompt)
  and "Use this browser only" (always safe and instantly reversible,
  since your browser's local data is left untouched while shared storage
  is active).

## [0.32.1]

### Fixed

- **A second browser or device connecting to shared storage for the first
  time could silently overwrite data already saved there from another
  browser/device.** If you'd already set up shared storage from, say, your
  laptop, then opened the card in a new browser (e.g. your phone) that
  still had its own older local data, choosing "import" there was
  replacing the laptop's shared data with the phone's, rather than
  combining them. The card now recognizes when shared storage already has
  real data and, in that case, offers to switch this browser onto the
  existing shared data instead — your local copy stays saved in that
  browser (just unused) and is never copied over the top of what's
  already shared. The original "import my data" prompt is now only
  offered when shared storage is still empty, where it's actually safe.

## [0.32.0]

### Added

- **Optional shared storage across browsers/devices.** Your data has always
  lived only in the browser you're using — open the dashboard on your
  phone and it starts from scratch. You can now install a small companion
  Home Assistant integration
  ([zha-bindings-manager-backend](https://github.com/hsolgaard/zha-bindings-manager-backend))
  that lets the card save its data centrally instead, so every browser and
  device sees the same thing.
  - Nothing changes if you don't install it — the card keeps working
    exactly as before, saving only to the current browser.
  - If you do install it, the card detects it automatically and shows a
    small status badge in the toolbar indicating whether it's using
    browser-only or shared storage.
  - The first time it detects the backend, if you already have data saved
    in this browser, it asks whether to move that data over before
    switching — nothing is switched or discarded without confirmation.
  - A dismissible hint in the settings panel points you to the companion
    integration if you haven't installed it yet.

## [0.31.0]

### Fixed

- **A device that failed or only partially responded during the last "Scan
  bindings" run no longer silently looks fine again after reloading the
  dashboard.** That status previously lived only in memory for the current
  browser session — reloading the page reset it and fell back to whatever
  binding data was last successfully cached, which looked identical to a
  device that's actually fine. That outcome is now saved and restored when
  the dashboard loads, so a device that didn't respond keeps showing as
  failed/partial until you actually rescan it. Your existing cached
  bindings carry over automatically — nothing to redo after updating.

### Internal

- Reworked how scan results are stored, as groundwork for a possible
  future option to save your data somewhere it can be shared across
  browsers/devices, instead of being stuck in just one browser's local
  storage. Nothing changes about where your data lives today, and there's
  nothing to configure.


## [0.30.1]

Fixes a misleading message from a real forum bug report: a user's Hue
LWE002 showed "No response to discovery" on every single cluster during
"Check supported commands," which read like a broken/failing feature.
Getting them to pull the raw Home Assistant log showed zha_toolkit
reporting `Status.UNSUP_GENERAL_COMMAND` for every cluster — the device
was actively replying to say it doesn't implement Zigbee's optional
command-discovery request at all (common on some vendors' firmware,
Philips Hue/Signify among them), not staying silent or timing out.

### Changed

- **"Check supported commands" now shows one clear explanation** when a
  completed scan confirms literally nothing across every relevant
  cluster on an endpoint, instead of repeating the same vague "no
  response" line once per cluster: "This scan didn't confirm any
  commands across N clusters checked. That usually means this device's
  firmware doesn't implement Zigbee's command-discovery request at all
  (common on some vendors' devices, Philips Hue/Signify among them)
  rather than a temporary communication problem — re-checking is
  unlikely to change the result." The card still can't see the specific
  status code zha_toolkit logs (that detail only reaches Home
  Assistant's own log, not the data returned to the card), so this stops
  short of stating it as certain fact — but it's a specific, honest steer
  instead of six identical-looking failures with no explanation.
- This note is deliberately scoped to the all-or-nothing case only: a
  scan that confirms at least one cluster's commands still shows the
  ordinary per-cluster detail for whatever didn't come back, unchanged.

## [0.30.0]

A wording-only pass from a user-authored "Capability Evidence Clarity" PRD:
make it clear what the database knows (what a device reported during a
scan), what it infers (plain-English use-case tags derived from that), and
what it doesn't verify (that a capability is currently exposed, usable, or
functional in your specific integration) — without getting technical.
No changes to data, matching, or ranking logic. Applied identically to the
card and the standalone site.

### Changed

- **Renamed "Good for" to "Reported capabilities."** "Good for" read as
  purchasing advice the Explorer was never in a position to give — these
  tags are cluster/command evidence a device reported during a community
  scan, not a confirmed, tested recommendation. Per-tag firmware-mismatch
  tooltips reworded from "Confirmed on a different firmware... not
  verified on that exact version" to "Reported on a different firmware...
  not confirmed on that exact version," dropping "verified" specifically.
- **Added a standing inference disclaimer** near the top of the Explorer,
  above the mode picker: "Capabilities are inferred from what the device
  itself reports — this doesn't necessarily mean they're currently
  exposed or usable in ZHA or Zigbee2MQTT." Shown once per view rather
  than repeated on every device card, to avoid drowning results in
  caveats.
- **Softened the mission copy.** "Discover what Zigbee devices really
  support — verified from real community scans" became "Understand what
  Zigbee devices report — from real community scans," dropping both
  "support" and "verified" as definitive-sounding claims the underlying
  scan evidence doesn't back up.
- **Added a "Reported by device" evidence-level tag** next to the
  Community confidence label on every device card. Only this one tier
  exists in the data today; "Community observed," "Function verified,"
  and "Integration support confirmed" are reserved as future evidence
  types this project doesn't collect yet, and aren't shown as a
  placeholder ladder — a single honest tag beat a partially-greyed-out
  four-tier list that would only confuse a reader this round was
  explicitly trying not to get too technical for.


## [0.29.0]

A UX refresh of the Search tab, from a user-authored PRD: "transform the
Search Database from a technical query tool into a device discovery
tool." No changes to the underlying data or search matching logic —
matching is still exact-facet, same as before. Applied identically to
both the card and the standalone site.

### Changed

- **Renamed the mode/tab** from "Search database" to "Find a device", on
  both the card's mode picker and the standalone site's section heading —
  matches the subtitle already written for it ("Which device should I buy
  for X?") and better signals what the tab is actually for.
- **Search results are now device cards, not per-firmware table rows.**
  All firmware entries for a matched device are grouped and shown as one
  card (Community confidence trust panel, Good for tags, a "View
  capabilities →" disclosure revealing the same Capabilities-groups and
  per-firmware detail Explore mode shows), instead of one dense row per
  firmware version. A new pure function, `groupSearchResultsByDevice`,
  re-fetches every firmware entry for each matched device from the full
  index (not just the entries that happened to match the search) before
  computing its rating and tags — same "same model, any firmware" evidence
  bar the rest of the Explorer already uses, so a device doesn't look
  thinner in Search than it does in Explore just because only one of its
  firmware versions matched the query.
- **Results are ranked**, not left in index order: highest community
  confidence first, then most recently confirmed, then most firmware
  versions observed, then alphabetically by manufacturer/model.
- **Quick Search chips expanded from 3 to 12** and organized under
  category headings — Lighting (switch on/off, dimming, scene control,
  color control), Sensors (motion/occupancy, illuminance, security/
  contact, temperature, humidity, energy monitoring), Networking (group
  control, OTA support). Picking a chip now also opens the Advanced
  filters panel, so the underlying filter state it set is visible rather
  than hidden.
- **Advanced filters (Manufacturer/Model/Cluster/Command/Attribute/
  Firmware) are unchanged** in behavior, now collapsed by default behind
  an "Advanced filters" disclosure so a new visitor sees the
  discovery-first Quick Search chips before the technical query tool.
- **Empty search results** now explain that a gap in the data isn't proof
  a device lacks a capability ("nobody has submitted evidence for it
  yet"), with a "Contribute a scan" call to action — the card's version
  switches to Explore My Devices where sharing a scan actually happens;
  the site's version links to its existing Contribute section.
- Two deliberate deviations from the PRD's literal chip list, flagged for
  visibility: "Motion detection" and "Occupancy sensing" were combined
  into one "Motion / occupancy sensing" chip (both would otherwise filter
  to the identical Occupancy Sensing cluster); "Attribute reporting" was
  left out entirely, since no single existing facet value honestly
  represents "reports something" in general without a scan-schema change.

## [0.28.0]

A UX refinement pass from a user-authored PRD, explicitly scoped small:
no changes to the capability database or scan logic, purely readability
and disclosure changes to the Capability Explorer.

### Changed

- **Summary-first cards.** Each device card's always-visible summary is
  now strictly: manufacturer + model, local device name, the Community
  confidence trust panel, and Good for tags — everything protocol-level
  (Capabilities/cluster groups, commands, per-firmware endpoint detail)
  moved behind a new "Technical evidence ▾" disclosure row. The device
  header itself is no longer the click target for this (it used to
  double as both "what device is this" and "click to see raw protocol
  data", which stopped making sense once the header no longer previewed
  any of that detail).
- **Confidence ladder gained a 4th tier.** "Well confirmed" (5-9 scans)
  now sits between "Repeated observation" (Growing evidence) and "Strong
  evidence" (now labeled High confidence) — previously a device with 5
  scans and one with 50 both read as "Strong evidence", flattening a real
  difference in how well-established the evidence actually is. "Building"
  is now "Growing evidence" to match the requested wording.
- **"Good for" tag wording** tightened to match requested vocabulary where
  it's a safe 1:1 relabel with no change in evidence: Scenes → "Scene
  control", Metering → "Energy monitoring", Temperature → "Temperature
  sensing", Color Control → "Color control". Deliberately did not add a
  "Motion lighting" tag for occupancy sensors — a bare occupancy sensor
  has no evidence it can control a light itself, only that it detects
  motion, and this project's tags only ever claim what's actually
  confirmed.
- Community heartbeat's lead sentence reworded per the PRD's suggested
  copy, on both the card and the standalone site.
- Added a standing design-principle comment above the device-card
  renderer: the summary helps users decide; the technical evidence
  explains why the summary is true. Anything added later should pass
  that test before it lands on the card.

## [0.27.0]

The one feature from the last round of feedback the user asked to build
after confirming it was still wanted (item was framed more tentatively
than the others): a single compact trust panel per device card.

### Changed

- Each device card in Explore My Devices now shows one consolidated
  "Community confidence" panel (a ★★★★☆-style star rating, plus firmware
  version count, observation count, and last-confirmed date) instead of a
  confidence badge in the header, a separate scan-count summary line, and
  a separate discovery-note line spread across the card. The star rating
  is on its own graduated scale (1/2/3/4/5 stars at 1/2/5/10/20+ scans) —
  deliberately not a re-skin of confidenceLabel's 3 buckets, which would
  otherwise show a device with exactly 5 scans and one with 50 scans as
  the exact same rating. Evidence that conflicts across the community's
  own scans gets a distinct "⚠ Conflicting" callout instead of a lower
  star count, since that's a data-quality flag, not just "less mature".
  The full scan count and firmware breakdown are always available in the
  panel and the star rating's tooltip — nothing is hidden, just led with
  a friendlier headline.
- "Supports" renamed to "Capabilities", the expanded per-firmware detail
  is now visually de-emphasized and labeled "Technical evidence", the
  "Interesting so far" panel is now "Community heartbeat" with a framing
  lead sentence, and confidence badges elsewhere (the search results
  table, on both the card and the standalone site) show a friendlier
  trust-tier word with the full label kept as a tooltip — all from the
  same round of user feedback, shipped in 0.26.1 just before this.

## [0.26.1]

A second round of Capability Explorer polish from follow-up feedback on
0.26.0 — the reviewer's overall read was that the page now tells a
coherent story (what is this? → what's it good for? → what evidence backs
that?); these are refinements to that story, not a re-litigation of it.

### Changed

- "Supports" renamed to "Capabilities" — with "Good for" now leading the
  card, "Supports" no longer earned its own distinct heading for the same
  underlying information.
- The expanded per-firmware technical detail is now visually quieter (a
  small "Technical evidence" label, lighter text) so it reads as the
  evidence backing the Good for/Capabilities summary above it, not a
  second summary competing for the same attention.
- Confidence badges now show a friendlier trust-tier word (Preliminary /
  Building / High / Conflicting) instead of the literal evidence-count
  label (Single observation / Repeated observation / Strong evidence /
  Conflicting evidence) — the full original wording is kept as the
  badge's tooltip, and the plain scan/firmware counts underneath are
  unchanged, so no information is lost, it's just not what greets you
  first. Applied consistently on the card (device cards + search table)
  and the standalone site's search table.
- The "Interesting so far" panel is now "Community heartbeat", leading
  with a sentence framing the dataset as community-built and something
  every scan meaningfully contributes to, rather than opening straight
  into a specific fact like "newest contribution: X on firmware Y" that
  doesn't obviously matter to someone researching one particular device.
  The existing gated highlights (most-confirmed, firmware variety,
  firmware-dependent capabilities, recent activity) still follow
  underneath. Applied to both the card and the standalone site.
- Shortened the Capability Explorer's headline copy on both the card and
  the standalone site (tagline + meta description) to lead harder with
  what the feature does before explaining why to trust it.

## [0.26.0]

The two larger items from the same round of Capability Explorer feedback —
scoped and confirmed with the user before building, given how much
judgment they involve.

### Added

- **"Good for" tags** — the single most-requested item: short, plain-
  English use-case tags on each device card (e.g. "Switch things on/off",
  "Detect motion / occupancy", "Act as a remote / controller") answering
  "what can I actually do with this" without needing to know what a
  cluster or command is. Evidence bar is "same model, any firmware in the
  community database" rather than this exact device's exact firmware —
  firmware-exact coverage is sparse this early on, and a tag whose only
  confirming evidence came from a different firmware still shows (it's
  real evidence, not a guess) but is marked with a small caveat rather than
  presented as fully verified for your exact unit. Also added to the
  standalone site's expanded search results, which is arguably the more
  natural home for it — deciding whether to buy a device you don't own yet
  is exactly this question.
- Device cards that happen to be the subject of one of the "Interesting so
  far" panel's highlights (most-confirmed, most firmware variety,
  firmware-dependent capabilities, newest contribution) now show a short
  note saying so directly on the card — connecting the global panel to
  the actual device in front of you, instead of two panels that never
  visibly related to each other (the root of the "feels trivial" feedback).
- A new "recent activity" highlight (firmware observations added across
  the whole database in the last two weeks) gives the panel a real
  momentum signal instead of leaning on a single arbitrary "newest
  contribution" example to carry the "this is actively growing" idea.

## [0.25.3]

Readability pass on the Capability Explorer, based directly on user
feedback about the device-card page reading like it was built for Zigbee
experts rather than everyday users.

### Changed

- Device cards now lead with manufacturer/model (what the device actually
  is), with any custom Home Assistant name shown as a secondary line only
  when one is set — previously the custom name led and manufacturer/model
  was demoted to a muted subtitle, which duplicated information for
  unnamed devices and buried the more useful identity for named ones.
- Basic, Identify, and Groups cluster commands (`reset_fact_default`,
  `identify_query`, `add_if_identifying`, etc.) now show friendly
  Title-Case names instead of raw ZCL snake_case — these three clusters
  were the only ones missing from the command name table; every other
  cluster already had friendly names.
- "Reports state: yes/no" replaced with a plain-language sentence
  explaining what it means in practice: whether the device pushes state
  changes on its own or Home Assistant has to poll it.
- Record-count language standardized on "firmware observation(s)" across
  the card and the standalone site, replacing a mix of "confirmed
  endpoint/firmware record(s)" and "endpoint/firmware record(s)" that read
  as inconsistent and jargon-heavy for the same underlying number.

## [0.25.2]

Real names for two manufacturer-specific clusters that were showing as
"Cluster 0xfc11"/"Cluster 0xfc57" in the "Other reported clusters" summary,
found on a real SONOFF ZBMINIR2 — researched against the actual zigpy quirk
source and independent references rather than guessed from the hex ID.

### Added

- `0xFC57` ("Works with all Hubs" / WWAH) is now a recognized cluster name
  globally — verified as a semi-standardized cluster used consistently
  across multiple manufacturers for hub-compatibility signaling, not a
  vendor-private one.
- `0xFC11` is now recognized as "Device settings (Sonoff)" specifically for
  SONOFF devices, verified against zigpy/zha-device-handlers'
  `zhaquirks/sonoff/zbminir2.py` (attribute-only: external trigger mode,
  detach relay, turbo mode, network LED). This is scoped to SONOFF only,
  not a global mapping — the 0xFC00-0xFFFF range is manufacturer-private by
  convention, so the same numeric cluster ID can mean something completely
  different for another vendor. A global id-only mapping would risk
  confidently mislabeling another manufacturer's cluster, which is worse
  than the honest "unidentified" fallback it would replace.

## [0.25.1]

Two more Capability Explorer readability fixes, found while testing 0.25.0
against real devices.

### Added

- A specific note for pure controller endpoints (buttons, remotes, switches
  that only declare a cluster like On/Off as *output*, not input) explaining
  that they send commands rather than receive them, so there's nothing for
  a command-support scan to discover — the previous generic message left
  this looking broken rather than expected. This was the exact "no real
  controllers is not possible scanning" gap MattWestb raised
  (zigbee-capabilities#57), confirmed live on a SONOFF SNZB-01M.
- Explore My Devices' "Supports" section no longer gives an unidentified,
  reports-only cluster (a raw "Cluster 0xNNNN" fallback with nothing under
  it — confusing, not informative) its own heading; these are combined into
  one summary line instead. A reports-only cluster this card *can* name
  (e.g. Occupancy Sensing) now also says plainly "Reports data on this
  cluster — no commands to send" rather than showing a bare heading with
  nothing following it. Applied to both the card and the standalone site.

## [0.25.0]

Prompted by real community feedback on the capability database
(zigbee-capabilities#57, MattWestb) — a device submission format change plus
several smaller Capability Explorer fixes, alongside internal prep for the
standalone site.

### Changed

- **One GitHub issue per device, not per endpoint.** Sharing a scan to the
  community database used to create a separate submission for every
  endpoint you checked — a multi-endpoint device (e.g. an air purifier with
  fan control and illuminance on different endpoints) meant filing several
  issues by hand. "Share this scan" (per-endpoint) is now "Share scan to
  community database" (per-device), shown once under the endpoint grid,
  covering every endpoint you've checked in one submission. Endpoints
  declared but not scanned — not checked yet, or not scannable at all via
  generic command discovery, such as a Green Power proxy endpoint — are
  still listed with their declared clusters rather than silently left out.
  The community-database ingest workflow accepts both the new device-level
  format and the older single-endpoint format, so nothing filed before this
  needs resubmitting.
- Fixed a real data-loss bug this change surfaced: the shared record used to
  fall back to a generic "Cluster 0x042a"-style placeholder for
  manufacturer-specific clusters this card's own cluster table doesn't
  recognize, even when zha_toolkit's own scan had already resolved a real
  name for it (e.g. IKEA's 0xfc7d as "Ikea Airpurifier"). The scan's own
  resolved title is now preferred.
- Fixed the Interesting Discoveries panel showing "Newest contribution: null
  null" for a submitted record with no manufacturer/model on file (a real
  data gap, not a code bug — caught live in a v0.25.0 screenshot). All four
  discovery types now skip an entry they can't actually name, rather than
  ever rendering "null" to the user.

### Added

- "Check supported commands" now shows a "may be asleep" hint for
  battery-powered devices while checking or on failure, matching the
  guidance already shown for the bindings scan — previously this flow gave
  no wake guidance at all.
- A specific note for endpoints that use Tuya's private cluster (0xEF00) to
  tunnel their real functionality, instead of the same generic "no command
  data for this endpoint" message shown for an ordinary cluster gap.
- Device photos are no longer fetched for a short list of Tuya model IDs
  (TS0601, TS011F, and similar) that are reused across many unrelated
  physical products — showing a confidently wrong photo was worse than the
  existing generic-shape fallback.

### Infrastructure

No card behavior changed here — a refactor plus a new build step to
support PRD v2 Phase 3 (the standalone zigbee-capabilities website):

- `CAPABILITY_DB_REPO`, `CAPABILITY_OUTCOME_PHRASE`, and
  `capabilityOutcomePhrase` moved out of `src/constants.js` into a new
  `src/capexplorer-constants.js` with zero dependency on the rest of the
  card. `capexplorer.js` now imports only from that file — the two
  together are the complete, genuinely standalone Capability Explorer data
  layer `capexplorer.js`'s own header comment always said it was meant to
  be. `constants.js` re-exports `CAPABILITY_DB_REPO` so nothing in card.js
  needed to change.
- `build.js` now copies `src/capexplorer.js` and
  `src/capexplorer-constants.js` into a local `docs/` folder on every
  `npm run build` (not `--watch`), so the standalone site's data layer
  never drifts out of sync with the card's. `docs/` itself (the actual
  site — `index.html`, `app.js`, `style.css`) is meant to be copied into
  the **zigbee-capabilities** repo, not published from this one — see the
  delivery notes for exact steps.

## [0.24.0] — 24 July 2026

### Added

- **Capability Outcomes.** Explore My Devices' "Supports" section now groups
  confirmed commands under a plain-English cluster heading — "Brightness
  control: Move to level, Step, Stop" instead of every command from every
  cluster flattened into one alphabetical tag wall mixing color, lock, and
  on/off commands together. Nothing about the underlying evidence is
  summarized away or hidden: a firmware-dependent command still shows up by
  its exact name, just organized under the cluster it actually belongs to.
  Sensor/reporting clusters (Occupancy, Illuminance, etc.) get their own
  group heading with no items, since their presence *is* the capability.
- **Interesting Discoveries.** A new panel above the mode picker surfaces a
  handful of factual highlights from the whole community database: the
  most-confirmed device, a device with real firmware-dependent capability
  differences worth checking before updating, and the newest contribution.
  Deliberately does **not** include any cross-manufacturer percentage or
  ratio claim (e.g. "manufacturer X's devices report bugs more often") —
  at the database's current scale (a few dozen devices) that kind of claim
  would be confidently wrong as often as right. Every discovery is either a
  plain fact (newest contribution) or gated behind a minimum sample size;
  anything that doesn't clear its threshold is simply omitted, never shown
  with a hedge.

## [0.23.0] — 24 July 2026 

### Added

- **Compare My Device.** After a live "Check supported commands" scan in the
  exploded device view, the card now checks that device's own confirmed
  firmware against every firmware the community database has on file for the
  same manufacturer/model, right there in the dialog — no need to switch to
  the Capability Explorer tab. Same conservative rule as the existing
  firmware-currency flag: it only ever says what the community has
  *observed*, never claims to know the manufacturer's true "latest," and says
  plainly when there's newer firmware but nobody's compared it against your
  exact version yet, rather than guessing. Loads the community index in the
  background as soon as a scan starts, so the panel resolves without the user
  needing to do anything extra.
- **Search Database fields are now dropdowns**, populated live from whatever
  manufacturers, models, clusters, commands, attributes, and firmware
  versions actually exist in the community index — instead of free-text
  boxes where a typo or wrong capitalization silently returned nothing. The
  example-search chips now resolve to one of those real options rather than
  a guessed substring.

- **Community database repo renamed** from `zha-device-capabilities` to
  [`zigbee-capabilities`](https://github.com/hsolgaard/zigbee-capabilities) —
  it's grown into its own first-class project rather than a sub-project of
  this card (see the Product Requirements Document v2). `CAPABILITY_DB_REPO`
  in `src/constants.js` is the single place this is configured, so nothing
  else in the card needed to change. GitHub's own redirects mean old
  bookmarks/links to the previous name keep working.

### Changed

- **Contributor Feedback.** The GitHub issue comment posted after a
  submission is processed now summarizes what that specific submission
  actually added — a new firmware observation, improved confidence from a
  repeat scan, newly confirmed commands, or newly seen attributes — computed
  as a plain diff against the file's previous state. Requires the updated
  `zigbee-capabilities-ingest-submission.yml` workflow in the
  `zigbee-capabilities` repo.

## [0.22.0] — 24 July 2026

### Changed

- **Zigbee Capability Explorer redesigned around "what can this device do", not
  "what did the scan return".** The first version read like a diagnostic dump —
  raw command names in an unlabeled pill wall, no explanation of why the tab
  existed. This pass reworks it around the product spec's actual intent:
  - A community strip up top credits contributors and shows how many devices
    are confirmed so far — this is a community-built resource, not a static
    database, and the framing says so.
  - Each mode now leads with the real question it answers ("What can this
    device do?", "Which device should I buy for X?", "What changed in this
    update?") instead of a generic label.
  - Explore My Devices groups capabilities under a "Supports" heading with an
    evidence line (scans, firmware versions, last seen) and a confidence badge
    (Single observation / Repeated observation / Strong evidence / Conflicting
    evidence), rather than a flat tag cloud with no context.
  - Capabilities that vary across firmware versions are flagged
    "firmware-dependent" right in the tag list, instead of reading identically
    to ones that have never changed.
  - **New: firmware-currency flag.** If a device's live firmware doesn't match
    the newest firmware the community has confirmed for that model, Explore
    mode now says so and summarizes what changed — using only data this card
    already has (never claims to know the true "latest" firmware from the
    manufacturer, only what's actually been scanned and shared). Deliberately
    conservative: it only compares firmware strings it can confidently parse,
    and says nothing rather than guessing when a local device's reported
    firmware doesn't look comparable (Home Assistant's device registry
    firmware field is frequently a different value entirely from the one
    community submissions use).
  - Search Database gained a row of example searches ("Reports occupancy",
    "Supports on/off control", etc.) so a blank form isn't the first thing
    anyone sees, plus the two columns the product spec always called for and
    the first version was missing: **Not reported commands** and
    **Confidence**.
  - A coverage caveat now appears up front: this only covers devices someone's
    scanned and shared, so no results means a gap, not proof a device can't do
    something.

### Data model

- `data/index.json` entries now carry a `last_seen` timestamp (most recent
  submission backing that capability record) — requires the updated
  `ingest-submission.yml` and `rebuild-capability-index.yml` workflows in the
  `zha-device-capabilities` repo; older records without one just omit that
  part of the evidence line rather than showing anything wrong.

## [0.21.0] — 24 July 2026

### Added

- **New "Zigbee Capability Explorer" tab.** Cross-references your devices against
  the community-submitted [zha-device-capabilities](https://github.com/hsolgaard/zha-device-capabilities)
  database — what other people's identical hardware has actually been
  confirmed to do, not what a datasheet claims. Nothing about your devices
  (IEEE addresses, entities, areas, names) ever leaves your browser; only the
  manufacturer/model strings needed to match against the public database are
  used, and only locally. Three modes:
  - **Explore My Devices** — every local device that has community data
    shows its confirmed capabilities, firmware versions seen, and total scan
    count, expandable to a per-firmware breakdown. Devices with no community
    data yet get a direct "Scan & share" nudge into the existing exploded
    device view, so closing that gap is one click away.
  - **Search Community Database** — facet search across manufacturer,
    model, cluster, command, attribute, and firmware, live-filtered against
    every record in the database.
  - **Compare Firmware** — pick a manufacturer, model, and two firmware
    versions to see exactly what commands, clusters, or attributes changed
    between them.
  - The data layer (`src/capexplorer.js`) is deliberately DOM-free and
    reusable outside this card, per the product spec's future plans for a
    standalone app and/or GitHub Pages site.

## [0.20.1] — 21 July 2026

### Fixed

- **"Copy JSON" wasn't actually copying anything on some Home Assistant
  installs.** `navigator.clipboard` only exists in secure contexts (https or
  localhost) — a great many real HA installs are reached over plain http on
  a LAN IP, where the API is simply undefined and the copy silently failed.
  Worse, the error feedback was written to the card's main status bar, which
  sits behind the open exploded-view dialog and was never actually visible.
  Copy now falls back to the older `execCommand`-based selection copy (which
  works over plain http too), and feedback is shown directly on the button
  itself, inside the dialog, so it's never hidden behind the modal.

### Changed

- **Simplified sharing a scan too large for a pre-filled GitHub issue.**
  Previously this dropped you on a completely blank issue form — no title,
  nothing — and you'd have to copy the JSON yourself first. The title is
  now always pre-filled regardless of size (titles are always short), and
  clicking through also copies the JSON in the same click, so there's one
  remaining manual step (paste) instead of three.
- The JSON embedded in the pre-filled URL itself is now compact rather than
  pretty-printed, so noticeably more real scans fit under the URL length
  cutoff in the first place and hit the fast, fully pre-filled path instead
  of the fallback. The on-screen review box and clipboard copy stay
  pretty-printed for readability, since that's what actually gets
  pasted/submitted.

## [0.20.0] — 21 July 2026

### Changed

- **"Supported commands" redesigned as collapsed, per-cluster rows.** Rather
  than one big list, each cluster this endpoint actually declares (and that
  this card has a command table for) now shows as its own collapsed row —
  click to expand and see the full valid/invalid command list for that
  cluster. Clusters the device doesn't declare at all never appear, so this
  stays naturally scoped without any device-type special-casing (a light
  endpoint simply never shows a Door Lock row). One "Check supported
  commands" scan still populates every row on the endpoint at once —
  zha_toolkit's `scan_device` has no way to target a single cluster, so
  there's no benefit to a true per-row fetch.
- Expanding a cluster now always shows the complete command list, both
  present and absent — not just what's missing. Seeing what a device *can*
  do is as useful as spotting a gap, especially for anyone exploring a new
  device rather than troubleshooting a specific mismatch.
- Moved the "Supported commands" section higher in the endpoint card (right
  after the relationship badges, before "Physically wired to") since it was
  easy to miss below the fold.

### Added

- **"Share this scan" — submit a completed command scan to the community
  device capability database.** A new, openly-licensed, public dataset
  ([zha-device-capabilities](https://github.com/hsolgaard/zha-device-capabilities))
  of confirmed cluster/command/attribute support per manufacturer+model,
  built from real scans rather than manufacturer docs — usable by anyone,
  not just this card. Clicking "Share this scan" builds the submission
  record, shows it inline for review, then opens a pre-filled GitHub issue
  (or falls back to copy-to-clipboard for scans too large for a pre-filled
  link). Nothing is sent anywhere until you click through and submit it
  yourself, using your own GitHub account — this card never touches GitHub
  credentials. The record contains manufacturer, model, firmware identity
  (where the Basic cluster reports it), the endpoint's cluster signature,
  and per-cluster command/attribute support — deliberately never IEEE
  address, entity IDs, area names, or binding data, since none of that
  describes the device itself.
- The scan already performed attribute discovery alongside command
  discovery (confirmed against zha_toolkit's actual `scan_device.py`) — this
  data was previously discarded and is now captured for the shared record,
  at no extra cost (same single scan).

## [0.19.2] — 21 July 2026

### Added

- **"Check supported commands" now covers every control-capable cluster,
  not just On/Off and Level Control.** Added verified command tables
  (checked against zigpy's own cluster definitions) for Scenes, Alarms,
  Door Lock, Window Covering, Thermostat, Color Control, IAS Zone, IAS
  ACE, and IAS WD. Clusters that are attribute-only with no real commands
  (Pump Configuration and Control, Fan Control, Dehumidification Control,
  Thermostat UI Configuration, Ballast Configuration, Shade Configuration)
  correctly have nothing to show and are skipped, same as before.

## [0.19.1] — 21 July 2026

### Changed

- **"Check supported commands" now only shows On/Off and Level Control.**
  The first version listed every cluster the device returned anything for,
  including administrative ones like Basic, Identify, and Groups — always
  present, never actually in question, just clutter. It now only shows the
  clusters this feature can make a real "supported" / "not supported" call
  on.

## [0.19.0] — 21 July 2026

### Added

- **"Check supported commands" in the exploded device view.** Each
  endpoint card now has a button that runs a live command-discovery scan
  against that device (via `zha_toolkit.scan_device`) and shows exactly
  which On/Off and Level Control commands it actually implements — not
  just which clusters it declares. This came out of a real case on the
  Home Assistant Community forum: a direct Zigbee binding from an IKEA
  Vallhorn motion sensor to a Sonoff ZBMINIR2 relay looked correctly set
  up but did nothing, because the Vallhorn sends `on_with_timed_off` and
  the ZBMINIR2's firmware (confirmed via a real scan, including on its
  latest 1.0.8 firmware) only implements the three basic On/Off commands
  plus `off_with_effect`. This won't fix that kind of mismatch — it's a
  device firmware limitation, not something a binding tool can work around
  — but it means you can find out before wiring up a binding instead of
  after.
- Command support isn't always confirmable. Not every device answers the
  underlying ZCL discovery request, and zha_toolkit doesn't currently
  distinguish "confirmed zero commands" from "device didn't respond to
  discovery" in what it returns. When a scan comes back empty for a known
  cluster, the card says so plainly ("device may not support command
  discovery") rather than presenting an absence as confirmed.
- This is a manual, on-demand action, not part of the regular network
  scan — it's a live per-device query (several ZCL round-trips), heavier
  than everything else the card does, so it only runs when you click the
  button for a specific endpoint.

## [0.18.3] — 20 July 2026

### Changed

- HACS packaging/metadata update. No functional changes to the card
  itself.

## [0.18.2] — 20 July 2026

### Fixed

- **False "Controls group" badges (and false multi-role badges) on
  ordinary lights.** Reported in [#1](../../issues/1) (MattWestb) - nearly
  every real Zigbee 3 light/plug on his network was showing a "Controls
  group" badge in the exploded view and, as a result, a multi-role
  controller badge on the Map/Floor Plan, despite being an entirely normal
  light with no control capability at all (confirmed against a real
  device's raw cluster data: `output_clusters` contained only OTA Upgrade,
  nothing that could actually control anything). Root cause: the exploded
  view's per-endpoint relationship logic treated every binding-table entry
  pointing at a group as "controls group" outright, unlike device-to-device
  bindings, which were already checked against the source cluster's real
  in/out direction. ZHA's own "add device to group" flow can leave a real
  binding-table entry on a cluster the device only ever declares as an
  input (e.g. a light's OnOff, which it receives, never sends) — that's the
  device being reachable through the group, not controlling it. Group
  bindings now go through the same in/out cluster check device-to-device
  bindings already used, matching how the Map/Floor Plan graphs have always
  classified them. A genuine control binding to a group (e.g. a real
  remote's output cluster bound to a group) is unaffected.
- As part of the same fix, the exploded view's "Also reports … to the
  coordinator" line and its "Unclassified binding to …" badge could
  previously mislabel or break on a group target or a report to a device
  other than the coordinator — both now name the real target (a device, a
  group, or the coordinator) correctly.

## [0.18.1] — 19 July 2026

### Changed

- **The multi-role badge (added in 0.18.0) now explains itself.** The only
  explanation previously was a hover tooltip, which nobody discovers by
  accident and doesn't work on touch. A short caption now appears under
  the Map and Floor Plan graphs — but only when a badge is actually
  visible in the current view, so it doesn't clutter the screen for
  anyone who never has one of these devices. The exploded device view
  also gets a short callout at the top when it applies, so clicking
  through confirms what the badge meant. Wording on all three (badge
  tooltip, graph caption, exploded-view callout) was also made
  mechanism-agnostic — it no longer implies the second role is
  necessarily a Zigbee self-binding, since a real case is a wired/local
  load that Zigbee never sees a binding for at all, alongside a genuinely
  separate Zigbee-bound role on another endpoint.

## [0.18.0] — 19 July 2026

### Added

- **Multi-role device badge on the Map and Floor Plan graphs.** Detachable
  combo switches (raised in [#1](../../issues/1)) can have one endpoint
  driving its own relay while another endpoint is detached and rebound to
  control something else — the graph previously showed the whole device
  as a single light/switch icon either way. A device now gets a small
  controller badge on its node when it has a light/switch/cover/fan
  entity *and* at least one confirmed control binding, on any endpoint,
  targeting something other than itself. Clicking the node still opens
  the exploded per-endpoint view for the full breakdown. Endpoint-to-entity
  mapping isn't available from `zha/devices`, so this checks "does the
  device have both traits", not "on different endpoints specifically" —
  deliberately restricted to confirmed control bindings (not
  reporting/unknown) to keep it conservative.

## [0.17.2] — 19 July 2026

### Fixed

- The version header was missing from the built file. The build step now
  injects a header comment (project description and version, read from
  `package.json`) at the very top of the bundle via esbuild's `banner`
  option, independent of module order.

### Added

- Added 21 more Zigbee clusters to the friendly-name table, including
  Power Configuration (`0x0001`) and Poll Control (`0x0020`), reported as
  unrecognized in [#1](../../issues/1). Also added Door Lock, Fan Control,
  Ballast Configuration, Metering, Touchlink Commissioning, and others
  likely to appear on real networks. A few of the newly added control
  clusters (On/Off Switch Configuration, Door Lock, Fan Control, Ballast
  Configuration) now get specific Binding Health phrases (e.g. "lock
  control", "fan speed control") instead of the generic fallback.

## [0.17.1] — 19 July 2026

### Internal

- Split the codebase into ES modules under `src/` (`constants.js`,
  `utils.js`, `parser.js`, `api-client.js`, `template.js`, `styles.js`,
  `card.js`, `index.js`), bundled into the single `zha-binding-map-card.js`
  file via `npm run build` (esbuild, unminified). No change to
  installation or updates — the distributed file is still one plain JS
  file in the same location. Source edits now happen in `src/`, followed
  by a rebuild, rather than in the generated file directly.
  - Note: esbuild renders numeric object keys in decimal rather than hex
    in the generated bundle (e.g. `6:` instead of `0x0006:`). This is
    purely cosmetic and has no functional effect; `src/constants.js`
    itself is unaffected.

## [0.17.0] — 19 July 2026

### Changed

- The control/reporting classifier now has a third state, "unknown", for
  bindings on a cluster that hasn't been scanned yet or isn't declared as
  either an input or output cluster. Previously these were
  indistinguishable from confirmed reporting-only bindings.
  - The Map and Floor Plan graphs draw unknown bindings with their own
    dashed edge style, still visible by default.
  - The binding detail dialog and exploded device view now label these
    "Unknown" instead of folding them into "Reporting".
  - "Show reporting-only bindings" continues to affect only confirmed
    reporting bindings.

### Internal

- Renamed `_isControlBinding()` (yes/no) to `_classifyBinding()`
  (control/reporting/unknown); `_isControlBinding()` remains as a thin
  wrapper. The Map and Floor Plan views now share one `_edgeClassFor()`
  helper for edge styling.

## [0.16.4] — 19 July 2026

### Internal

- Added `verify-parser.js`, a standalone check of the `binds_get` response
  parser against real captured binding-table data, covering both response
  shapes (`result` and `replies`) that ZHA/zha_toolkit can return.

## [0.16.3] — 19 July 2026

### Changed

- Exploded device view: bindings between the same source/target
  endpoint pair on different clusters (e.g. a rocker sending both On/Off
  and Level Control to the same light) are now grouped into a single
  badge listing all clusters involved, instead of appearing as
  near-duplicate badges.

## [0.16.2] — 19 July 2026

### Added

- Firmware and hardware version are now shown in the exploded device
  view's header, pulled from Home Assistant's device registry and
  cross-referenced by IEEE address. Omitted if not available on a given
  HA install.

## [0.16.1] — 19 July 2026

### Added

- Product photos in the exploded device view, fetched from
  zigbee2mqtt.io by model id. A "Show device photo" checkbox (on by
  default) turns this off — it's the only feature in the card that
  contacts the internet rather than your own HA instance.
- Offline fallback: a simple wall-plate diagram with one rectangle per
  endpoint when no photo is available or photos are disabled.
- The exploded view is now also reachable by clicking a device node on
  the Map (without dragging it).

### Changed

- Renamed the endpoint's "what does this control" field to "Physically
  wired to", to distinguish it from the Zigbee-binding badge above it.

## [0.16.0] — 19 July 2026

### Added

- Exploded device view: an "Explode" button on each Devices tab row opens
  a per-endpoint breakdown built from a live scan of that device (no
  external lookups).
  - Each endpoint shows every relationship it has — self-bound, controls
    another device, controls a group, receives control, group
    membership, reporting-only — as separate badges.
  - Detach-relay-mode state is read from the matching
    `switch.*_detach_relay_N` entity rather than inferred from the
    binding table.
  - The device header shows manufacturer, model, quirk, power source,
    area, IEEE, and network address.
  - A "What does this control?" picker (Light / Fan / Outlet / Heating /
    Cover / Other / Not set) per endpoint, saved locally, for
    information no binding data can supply on its own.

## [0.15.0] — 17 July 2026

### Added

- A "Custom cluster ID…" option in the Advanced tab's cluster dropdown,
  for binding a cluster the source device doesn't declare as bindable
  (e.g. some IKEA controllers reportedly send all commands to a group
  once bound on the Basic cluster, `0x0000`). Accepts hex or plain
  numeric input. Bind/Unbind stay disabled until a valid id is entered.

## [0.14.1] — 17 July 2026

### Fixed

- Removing a device-to-group binding could report "Unbind failed" even
  when the binding itself was fine. The remove-binding button used Home
  Assistant's native `zha/groups/unbind` command instead of zha_toolkit's
  `unbind_group`, unlike the rest of the card. It now uses `unbind_group`
  consistently. Removed the now-unused native-websocket bind/unbind group
  methods.

## [0.14.0] — 17 July 2026

### Added

- The Map view now draws a group → member arrow for every device in a
  Zigbee group, sourced from `zha/groups` membership data. This is
  separate from a binding — a group member receives that group's
  commands without needing a binding-table entry of its own — so a
  switch bound to a group with lights in it now reads as one continuous
  switch → group → light path. There's no "remove from group" action
  from this edge yet; use ZHA's own group management UI for that. Not
  shown on the Floor Plan tab.

## [0.13.0] — 17 July 2026

### Added

- Bindings are now classified as control or reporting, based on whether
  their cluster is registered as an output (client) cluster on the
  source endpoint. Reporting-only bindings are hidden from the Map/Floor
  Plan graphs by default; a "Show reporting-only bindings" checkbox
  reveals them, drawn thin and dashed. The Bindings tab and all exports
  are unaffected.
- The binding-details popover now shows a Type line (Control or
  Reporting).

## [0.12.0] — 17 July 2026

### Added

- A "Marker size" setting on the Floor Plan tab, a percentage that scales
  device markers independently of the uploaded image's resolution.
  Defaults to 100% (no change).

### Fixed

- Floor Plan device labels could become illegible depending on your Home
  Assistant theme and the floor plan image's colors. Labels now have a
  background-color halo so they stay legible regardless of theme or
  image.

## [0.11.3] — 16 July 2026

### Fixed

- The arrowhead on a binding line was hidden behind the target device's
  icon. Lines now stop just outside the target icon's edge.

## [0.11.2] — 16 July 2026

### Changed

- Documented a real downside to setting the scan batch size too high:
  testing showed a batch of 28 on a ~64-device network could cause
  otherwise-healthy mains devices to intermittently fail to respond,
  likely from Zigbee airtime contention. 10–12 tested clean. The setting
  itself is unchanged (1–30, default 10).

## [0.11.1] — 16 July 2026

### Changed

- Concurrent scan batch size is now a setting (⚙ next to "Scan
  bindings"), defaulting to 10 (up from a fixed 8). A larger batch
  reduces the chance that sleepy/offline devices land in different
  batches and each add their own retry delay to the total scan time.

## [0.11.0] — 16 July 2026

### Changed

- Scans now run in concurrent batches of 8 devices instead of one at a
  time, reducing wall-clock time on larger networks. Only the bulk
  network scan is affected; single-device rescans are unchanged.

## [0.10.1] — 15 July 2026

### Fixed

- The wake-device hint could tell you to "press a button" on a
  mains-powered device. Wake advice now depends only on `power_source`
  and is no longer overridden by scan history.

## [0.10.0] — 15 July 2026

### Added

- Learned per-device scan history: response time and success rate over
  the last 10 `binds_get` attempts, persisted alongside the bindings
  cache.
- Devices tab: a combined "Last scan" column showing status, timing, and
  success rate, which also doubles as a one-click rescan button.
- Configurable retry count for single-device rescans (⚙ next to "Scan
  bindings"). Each retry costs roughly 45 seconds against an
  unresponsive device, so this is a deliberate trade-off, not a free
  improvement, and only applies to single-device rescans.
- A "Rescan now" button on Binding Health detail popovers for "unable to
  verify" and "partial scan" findings.

### Changed

- The "Hide coordinator bindings" filter is now labeled to make clear it
  affects both the Map and the Bindings tab.

## [0.9.4] — 15 July 2026

### Changed

- The scan-complete status message now stays on screen until dismissed
  with a × button, instead of auto-hiding after a few seconds.

## [0.9.3] — 14 July 2026

### Fixed

- False "duplicate binding" Health warnings when zha_toolkit returned the
  same binding in both `response.result` and `response.replies` — the
  two parsers formatted their internal identity key differently, so the
  merge step didn't recognize them as the same binding. Deduplication now
  uses a normalized identity key built from each binding's already
  normalized fields.
- Home Assistant's generic error toast for `zha_toolkit/binds_get` no
  longer fires for expected sleepy/offline devices during a scan; the
  card already reports these itself.

## [0.9.2] — 14 July 2026

### Fixed

- Every binding read via the `response.replies` format (added in 0.9.1)
  incorrectly showed "target device no longer exists". The target IEEE
  address in this response shape is a little-endian byte array, not a
  hex string, and the 0.9.1 parser assumed the latter. Entries whose
  IEEE still can't be resolved are now skipped and logged to the console
  instead of shown as an error.

### Added

- Partial-scan Binding Health messages now show how much of a device's
  binding table was retrieved (e.g. "3 of 12 entries").

## [0.9.1] — 12 July 2026

### Fixed

- Fresh browser sessions could show zero bindings even though real
  bindings existed, when a device's binding table needed multiple pages
  and a later page timed out. The card now keeps whatever bindings were
  returned and marks the device as a partial read instead of discarding
  everything. Also added support for the newer `response.replies` format
  alongside the existing `response.result` format.

## [0.9.0] — 11 July 2026

### Added

- Binding Health — every binding is checked for structural problems
  (missing source/target device, missing endpoint, missing cluster,
  missing group, duplicates) and shown with a plain-English status: OK,
  Info, Warning, or Error. Includes a summary card, status filters, a
  sortable Health column, and a detail popover.
- Verified bind/unbind outcomes — after creating or removing a binding,
  the card rescans the affected device(s) and reports what actually
  changed, rather than relying solely on zha_toolkit's own
  success/failure report.
- A version banner is logged to the browser console on load.
- Failed zha_toolkit calls log the full request and response to the
  console for troubleshooting.
- CSV/JSON/print exports include each binding's Health status and
  details.

### Changed

- Bind/unbind actions now rescan both the source and target device
  afterwards (previously only the source was rescanned).
- The Bindings table's Target column now shows the target's endpoint,
  matching the Source column.

### Fixed

- Unbind could silently fail because the card didn't send the target
  device's endpoint to zha_toolkit's `binds_remove_all` service.

## [0.7.1] — 10 July 2026 (initial public release)

- First HACS/GitHub release: Map, Floor Plan, Bindings, Devices, and
  Advanced tabs; drag-and-drop bind/unbind; stale-binding flagging
  (later replaced by Binding Health in 0.9.0); CSV/JSON/print export;
  mobile layout fixes.
