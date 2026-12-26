# FoundryVTT-EE

**English** · [Italiano](README.it.md)

An accessible, guided interface for **Dungeons & Dragons 5e** in **Foundry Virtual Tabletop v14** (dnd5e system 5.3.x). It is built for players with low vision, for game masters running combat, and for in-person play with the map on a screen lying on the table.

FoundryVTT-EE is a **collection of Foundry modules**. Each module works with the Core alone. The collection module installs and turns on all of them together.

## Modules

| Module | ID | What it does | Version |
|---|---|---|---|
| **D&D FoundryVTT-EE** (collection) | `dnd-foundryvtt-ee` | Installs and turns on every module below. | 0.94.0 |
| **Core** | `fvee-core` | Per-player accessibility, zoom up to 250%, high contrast, readable font, class themes, battery saver, 5e rules (action economy, concentration, cover, durations, recharge, readied actions), portrait turn tracker, phone mode. Every other module needs it. | 1.6.0 |
| **GM Screen** | `fvee-gm-screen` | Slide-up screen for the GM: prep, combat with monster actions and resources, party, rules, search, tools | 1.0.5 |
| **Sheet** | `fvee-sheet` | Simplified character sheet with large controls, HP and temporary HP, inspiration, level up | 1.1.4 |
| **Table** | `fvee-table` | Map on a second screen laid on the table, real-scale grid, physical minis, fog reveal, two-sided tracker; adds a «Table» mode to the GM Screen | 1.0.2 |
| **Tokens & rolls** | `fvee-tokens` | Right-click radial token menu, readable token HUD, simpler roll dialog | 1.0.1 |
| **Search** | `fvee-search` | Quick search for players, with categories chosen by the GM | 1.2.0 |
| **Diary** | `fvee-diary` | Group «Summaries» journal: ready-made session page, quick note, `@` links, NPC, Places and Timeline pages that update themselves, «Last time» recap. It works without D&D too. | 1.1.4 |

## What's new in 0.94.0

- **«Choose compendiums»:** decide which compendiums the search uses, for everyone, and which to hide from players.
- **New or edited compendiums** show up in the search by themselves, no reload needed.

## What's new in 0.93.0

*0.93.1: tidier «Filters» panel; in the GM's Rules, «Recently used» keeps at most 3 entries and can be cleared.*

- **Rulebook search redesigned:** results and reading side by side, tiles to browse, «Quick rules». On a phone, one thing at a time.
- **Italian and English names:** «palla di fuoco» and «fireball» find the same entry, typos included. Italian names come from the [dnd5e-it-translation](https://foundryvtt.com/packages/dnd5e-it-translation) module, if installed (even when turned off).
- **Every rules page is searchable**, with a short Italian summary on top where available; no 2014/2024 duplicates.
- **GM Screen:** search now actually lists its results (the list used to stay empty).
- After updating, restart Foundry and update all modules together.

## What's new in 0.92.0

- **Phone: the sheet opens without waiting.** Window templates are now inside the modules, instead of coming from Foundry one by one while D&D downloads its data.

## What's new in 0.91.0

*0.91.1: "Find the slow part" on the phone, to see what slows down opening the sheet.*

- **Faster start-up:** each module now loads as a single file. You notice it most on a slow network.
- **"Start-up times"** on the phone, in "My preferences": how long each phase takes from login to sheet. It stays on the device.
- After updating, restart Foundry and update all modules together.

## What's new in 0.90.0

*0.90.1: on a phone you go straight to the sheet, without the user configuration window in front.*

On a phone the sheet opens in less than half the time: the map is off by default (turn it back on in «My preferences»). «Journal» and «Quick note» now sit at the top of the sheet. Nothing changes on PCs and tablets.

## What's new in 0.89.0

*0.89.2: the journal's top bar stays put when you switch tabs.*

*0.89.1: on a phone and at 250% zoom, long sheet section titles and the journal search no longer get cut off.*

The Diary now opens on the sessions as cards, newest first, with who was there, «To remember», NPCs and Places. NPCs and Places become a gallery with portraits: open one to see which sessions it appears in, with the sentence around its name. Each session shows «On this page» beside it, and the search box colours the words it finds («1 of 3», Enter for the next one). On a phone the diary fills the screen and the EE button has «Journal» and «Quick note». Each player can turn the new view off in «My preferences»; nothing new is saved in the world.

## What's new in 0.88.0

Lighter and tidier, same look and behaviour: the Sheet and Search styles now live in their own modules (a module you turn off no longer loads its style), the Sheet and GM Screen code is split into smaller files, and at 250% zoom the Table tabs and the GM Screen grip no longer squash or cover each other. **After updating, restart Foundry**: it reads new stylesheets only at startup.

In 0.87.0 the single module was split into the modules above. Each one works with the Core alone, and turning one off also hides its buttons, shortcuts and preferences. Full history: [CHANGELOG](modules/dnd-foundryvtt-ee/CHANGELOG.md) (Italian).

## Quick guide

| What | Module | How to open it |
|---|---|---|
| My preferences (zoom, contrast, font, theme, battery) | Core | **EE** button → «My preferences», or `Alt+P` |
| Accessible mode on/off · zoom ±10% (100–250%) | Core | `Alt+A` · `Alt+=` / `Alt+-` |
| Turn tracker with portraits | Core | Appears by itself during combat (each player can turn it off) |
| Phone: sheet only, full screen | Core | My preferences → «Character sheet only» |
| My sheet | Sheet | **EE** button → «My sheet», `Alt+S`, or ⋮ menu of the standard sheet → «Accessible view» |
| GM Screen | GM Screen | «Screen» tab at the bottom of the page, or `Alt+M` (GM only) |
| Table screen setup | Table | *Configure Settings* → «D&D FoundryVTT-EE · Core» → «Table screen» → «Set up the table» (GM) |
| Token menu | Tokens & rolls | Right click on a token |
| Quick search | Search | Magnifier in the sheet or in the left menu |
| Group diary | Diary | Journal «Summaries» |

Every shortcut can be changed in *Configure Controls*, and the change is only for your device.

## Principles

- **Every preference belongs to one player on one device** (Foundry `client` scope). Turning on zoom or high contrast never changes what other players see.
- **Low cognitive load:** one button per function, large controls, help in tooltips instead of walls of text.
- **No destructive changes:** the modules never modify core Foundry, actors or existing world data. Turning a module off brings Foundry back as it was.
- **Light on battery:** no polling, no continuous animations unless you ask for them, an optional battery saver.

## Installation

In Foundry: *Add-on Modules → Install Module*, then paste a manifest URL.

- **Whole collection (recommended):** `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/dnd-foundryvtt-ee.json`. Foundry installs every module; when you open a world, the GM is asked to turn them all on with «Activate and reload».
- **Single modules:** each one needs only the Core (the Diary needs nothing).

| Module | Manifest |
|---|---|
| Core | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-core.json` |
| GM Screen | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-gm-screen.json` |
| Sheet | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-sheet.json` |
| Table | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-table.json` |
| Tokens & rolls | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-tokens.json` |
| Search | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-search.json` |
| Diary | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-diary.json` |

**Requirements:** Foundry VTT v14 and the dnd5e system 5.3.x. The Diary works with any system.

**Upgrading from 0.86 or earlier:** nothing is lost. Device preferences and key bindings are copied at start-up; world settings and data saved on documents are copied once by the GM. The old data is never deleted.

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
