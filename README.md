<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/en/hero-still.webp">
  <img src="docs/media/en/hero.svg" alt="A story in six scenes; each one ends with three points that sum up the feature. By the castle, an archer looses an arrow: it strikes the oracle's crystal, which enlarges an unreadable stone tablet in high contrast. The light becomes the eye of a guardian who, behind the GM screen, watches the monsters' hit points. Its ray reaches a gnome in a library, who searches for fireball, and the spell bursts out of the book. The flames become the torches of a hall where a golem moves miniatures on a map. The d20 rolls a 20 and turns into a tent at a camp, where a gelatinous cube keeps the diary and a hero reads the sheet on a phone." width="100%">
</picture>
</p>

<h1 align="center">FoundryVTT-EE</h1>

<p align="center"><b>English</b> · <a href="README.it.md">Italiano</a></p>

<p align="center">
  <a href="https://github.com/Lionjj/FoundryVTT-EE/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/Lionjj/FoundryVTT-EE?color=a81c22&labelColor=1d1411"></a>
  <img alt="Foundry VTT v14" src="https://img.shields.io/badge/Foundry_VTT-v14-c97a24?labelColor=1d1411">
  <img alt="dnd5e 5.3.x" src="https://img.shields.io/badge/dnd5e-5.3.x-c97a24?labelColor=1d1411">
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-f4c25f?labelColor=1d1411"></a>
</p>

<p align="center"><a href="#see-it-in-action">See it in action</a> · <a href="#installation">Installation</a> · <a href="#modules">Modules</a> · <a href="#quick-guide">Quick guide</a> · <a href="#whats-new">What's new</a></p>

An accessible, guided interface for **Dungeons & Dragons 5e** in **Foundry Virtual Tabletop v14** (dnd5e system 5.3.x). It is built for players with low vision, for game masters running combat, and for in-person play with the map on a screen lying on the table.

FoundryVTT-EE is a **collection of Foundry modules**. Each module works with the Core alone. The collection module installs and turns on all of them together.

<p align="center"><img src="docs/media/divider.svg" alt="" width="420"></p>

## See it in action

The animations show the real interface. If your device is set to reduce motion, you get still images instead.

### 🛡️ The hero's sheet

Large buttons, one topic per tab: what can I do, spells, skills, inventory. Each player can pick a class theme that only they see.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/en/scheda-still.webp">
  <img src="docs/media/en/scheda.webp" alt="Perrin's sheet moves through Combat, Spells, Skills and Inventory, then changes colours with three class themes" width="100%">
</picture>

`Alt+S` · **Sheet** module

### 👁️ Eagle eyes

Zoom up to 250%, high contrast and a readable font. The page rearranges itself instead of getting cut off, and nothing changes for the other players.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/en/accessibilita-still.webp">
  <img src="docs/media/en/accessibilita.webp" alt="The sheet zooms from 100 to 200 percent, then switches to high contrast and a readable font" width="100%">
</picture>

`Alt+A` turns it on · `Alt+=` zooms in · **Core** module

### 📖 Search the rules

Type «fireball» or «prone» and read the entry right away. The list is on the left, the text on the right, the filters one tap away.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/en/ricerca-still.webp">
  <img src="docs/media/en/ricerca.webp" alt="The search finds Fireball and Prone, then filters level 3 spells" width="100%">
</picture>

Magnifier in the sheet · **Search** module

### 🐉 The GM Screen

It slides up when you need it. In combat it shows initiative, monster actions and resources; otherwise party, rules, search and tools.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/en/master-still.webp">
  <img src="docs/media/en/master.webp" alt="The GM Screen slides up and switches between Combat, General and Table" width="100%">
</picture>

`Alt+M` · **GM Screen** module

### 📜 The campaign diary

One card per session, with who was there and what to remember. NPCs and Places collect themselves when you mention them with `@`.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/en/diario-still.webp">
  <img src="docs/media/en/diario.webp" alt="The diary shows the sessions, the NPC gallery, the Places gallery and a search" width="100%">
</picture>

«Summaries» journal · **Diary** module

### 🎯 The token menu

Right-click a token: sheet, target, conditions, cover and quick actions in a circle around it.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/en/pedina-still.webp">
  <img src="docs/media/en/pedina.webp" alt="The radial menu opens around the token and the cursor moves over its entries" width="560">
</picture>

**Tokens & rolls** module

### 📱 On your phone

Just the sheet, full screen, with the journal and quick note always at the top.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/en/telefono-still.webp">
  <img src="docs/media/en/telefono.webp" alt="The sheet on a phone scrolls through actions, spells and features" width="300">
</picture>

My preferences → «Character sheet only» · **Core** module

**Playing in person?** The **Table** module puts the map on a screen lying between the players, at real scale for physical minis, with areas to reveal and turns readable from two sides.

<p align="center"><img src="docs/media/divider.svg" alt="" width="420"></p>

## Installation

In Foundry: *Add-on Modules → Install Module*, then paste a manifest URL.

- **Whole collection (recommended):** `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/dnd-foundryvtt-ee.json`. Foundry installs every module; when you open a world, the GM is asked to turn them all on with «Activate and reload».
- **Single modules:** each one needs only the Core (the Diary needs nothing).

<details>
<summary>Single module addresses</summary>

| Module | Manifest |
|---|---|
| Core | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-core.json` |
| GM Screen | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-gm-screen.json` |
| Sheet | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-sheet.json` |
| Table | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-table.json` |
| Tokens & rolls | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-tokens.json` |
| Search | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-search.json` |
| Diary | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-diary.json` |

</details>

**Requirements:** Foundry VTT v14 and the dnd5e system 5.3.x. The Diary works with any system.

**Upgrading from 0.86 or earlier:** nothing is lost. Device preferences and key bindings are copied at start-up; world settings and data saved on documents are copied once by the GM. The old data is never deleted.

## Modules

| Module | ID | What it does | Version |
|---|---|---|---|
| **D&D FoundryVTT-EE** (collection) | `dnd-foundryvtt-ee` | Installs and turns on every module below. | 0.96.0 |
| **Core** | `fvee-core` | Per-player accessibility, zoom up to 250%, high contrast, readable font, class themes, battery saver, 5e rules (action economy, concentration, cover, durations, recharge, readied actions), portrait turn tracker, phone mode. Every other module needs it. | 1.8.0 |
| **GM Screen** | `fvee-gm-screen` | Slide-up screen for the GM: prep, combat with monster actions and resources, party, rules, search, tools | 1.0.5 |
| **Sheet** | `fvee-sheet` | Simplified character sheet with large controls, HP and temporary HP, inspiration, level up | 1.2.0 |
| **Table** | `fvee-table` | Map on a second screen laid on the table, real-scale grid, physical minis, fog reveal, two-sided tracker; adds a «Table» mode to the GM Screen | 1.0.2 |
| **Tokens & rolls** | `fvee-tokens` | Right-click radial token menu, readable token HUD, simpler roll dialog | 1.0.1 |
| **Search** | `fvee-search` | Quick search for players, with categories chosen by the GM | 1.2.0 |
| **Diary** | `fvee-diary` | Group «Summaries» journal: ready-made session page, quick note, `@` links, NPC, Places and Timeline pages that update themselves, «Last time» recap. It works without D&D too. | 1.1.4 |

## Quick guide

| What | Module | How to open it |
|---|---|---|
| My preferences (zoom, contrast, font, theme, battery) | Core | sidebar Settings tab → «My EE preferences», or `Alt+P` |
| Accessible mode on/off · zoom ±10% (100–250%) | Core | `Alt+A` · `Alt+=` / `Alt+-` |
| Turn tracker with portraits | Core | Appears by itself during combat (each player can turn it off) |
| Phone: sheet only, full screen | Core | My preferences → «Character sheet only» |
| My sheet | Sheet | «My sheet» icon in the left-hand controls (Tokens group), `Alt+S`, or ⋮ menu of the standard sheet → «Accessible view» |
| GM Screen | GM Screen | «Screen» tab at the bottom of the page, or `Alt+M` (GM only) |
| Table screen setup | Table | *Configure Settings* → «D&D FoundryVTT-EE · Core» → «Table screen» → «Set up the table» (GM) |
| Token menu | Tokens & rolls | Right click on a token |
| Quick search | Search | Magnifier in the sheet or in the left menu |
| Group diary | Diary | Journal «Summaries» |

Every shortcut can be changed in *Configure Controls*, and the change is only for your device.

<p align="center"><img src="docs/media/divider.svg" alt="" width="420"></p>

## What's new

### 0.94.0

*0.96.0: the EE button over the map is gone. Preferences are in the Settings tab, «My sheet» in the left-hand controls.*

*0.95.1: monster and feature descriptions show real values instead of codes in square brackets.*

*0.95.0: the map uses less battery when nothing moves or while you use the sheet, and looks just the same.*

*0.94.1: on a phone, names are back in Inventory and Skills; they used to vanish for lack of room.*

- **«Choose compendiums»:** decide which compendiums the search uses, for everyone, and which to hide from players.
- **New or edited compendiums** show up in the search by themselves, no reload needed.

### 0.93.0

*0.93.1: tidier «Filters» panel; in the GM's Rules, «Recently used» keeps at most 3 entries and can be cleared.*

- **Rulebook search redesigned:** results and reading side by side, tiles to browse, «Quick rules». On a phone, one thing at a time.
- **Italian and English names:** «palla di fuoco» and «fireball» find the same entry, typos included. Italian names come from the [dnd5e-it-translation](https://foundryvtt.com/packages/dnd5e-it-translation) module, if installed (even when turned off).
- **Every rules page is searchable**, with a short Italian summary on top where available; no 2014/2024 duplicates.
- **GM Screen:** search now actually lists its results (the list used to stay empty).
- After updating, restart Foundry and update all modules together.

<details>
<summary>Earlier versions, 0.92.0 to 0.88.0</summary>

### 0.92.0

- **Phone: the sheet opens without waiting.** Window templates are now inside the modules, instead of coming from Foundry one by one while D&D downloads its data.

### 0.91.0

*0.91.1: "Find the slow part" on the phone, to see what slows down opening the sheet.*

- **Faster start-up:** each module now loads as a single file. You notice it most on a slow network.
- **"Start-up times"** on the phone, in "My preferences": how long each phase takes from login to sheet. It stays on the device.
- After updating, restart Foundry and update all modules together.

### 0.90.0

*0.90.1: on a phone you go straight to the sheet, without the user configuration window in front.*

On a phone the sheet opens in less than half the time: the map is off by default (turn it back on in «My preferences»). «Journal» and «Quick note» now sit at the top of the sheet. Nothing changes on PCs and tablets.

### 0.89.0

*0.89.2: the journal's top bar stays put when you switch tabs.*

*0.89.1: on a phone and at 250% zoom, long sheet section titles and the journal search no longer get cut off.*

The Diary now opens on the sessions as cards, newest first, with who was there, «To remember», NPCs and Places. NPCs and Places become a gallery with portraits: open one to see which sessions it appears in, with the sentence around its name. Each session shows «On this page» beside it, and the search box colours the words it finds («1 of 3», Enter for the next one). On a phone the diary fills the screen and the sheet has «Journal» and «Quick note» at the top. Each player can turn the new view off in «My preferences»; nothing new is saved in the world.

### 0.88.0

Lighter and tidier, same look and behaviour: the Sheet and Search styles now live in their own modules (a module you turn off no longer loads its style), the Sheet and GM Screen code is split into smaller files, and at 250% zoom the Table tabs and the GM Screen grip no longer squash or cover each other. **After updating, restart Foundry**: it reads new stylesheets only at startup.

In 0.87.0 the single module was split into the modules listed on this page. Each one works with the Core alone, and turning one off also hides its buttons, shortcuts and preferences.

</details>

Full history: [CHANGELOG](modules/dnd-foundryvtt-ee/CHANGELOG.md) (Italian).

## Principles

- **Every preference belongs to one player on one device** (Foundry `client` scope). Turning on zoom or high contrast never changes what other players see.
- **Low cognitive load:** one button per function, large controls, help in tooltips instead of walls of text.
- **No destructive changes:** the modules never modify core Foundry, actors or existing world data. Turning a module off brings Foundry back as it was.
- **Light on battery:** no polling, no continuous animations unless you ask for them, an optional battery saver.

## Languages

Italian (main) and English.

## Repository layout

```
modules/dnd-foundryvtt-ee/   collection module (installs the others)
modules/fvee-*/               one folder per module (each needs only fvee-core; the Diary needs nothing)
releases (GitHub)            one .zip and one manifest per module, for every version
```

In every module Foundry loads `dist/`, which is generated: the sources to read are in `scripts/` and `styles/`. Each module has its own `CHANGELOG.md`.

## License

[MIT](LICENSE). The fonts in `modules/fvee-core/fonts/` keep their own SIL Open Font License (see the `OFL-*` files there).

The animations use characters and rules from the dnd5e system (SRD, CC-BY-4.0). FoundryVTT-EE is an independent project, not affiliated with Wizards of the Coast or Foundry Gaming.
