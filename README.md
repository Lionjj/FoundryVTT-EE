# FoundryVTT-EE

**English** · [Italiano](README.it.md)

An accessible, guided interface for **Dungeons & Dragons 5e** in **Foundry Virtual Tabletop v14** (dnd5e system 5.3.x). It is built for players with low vision, for game masters running combat, and for in-person play with the map on a screen lying on the table.

FoundryVTT-EE is a **collection of Foundry modules**. Each part can be used on its own. The collection module installs and turns on all of them together.

## Modules

| Module | ID | What it does | Status |
|---|---|---|---|
| **D&D FoundryVTT-EE** (collection) | `dnd-foundryvtt-ee` | Installs and turns on every module below. | 0.87.0 |
| **Core** | `fvee-core` | Per-player accessibility, zoom up to 250%, high contrast, readable font, class themes, battery saver, 5e rules (action economy, concentration, cover, durations, recharge, readied actions), portrait turn tracker, phone mode. Every other module needs it. | 1.0.0 |
| **GM Screen** | `fvee-gm-screen` | Slide-up screen for the GM: prep, combat with monster actions and resources, party, rules, search, tools | 1.0.0 |
| **Sheet** | `fvee-sheet` | Simplified character sheet with large controls, HP and temporary HP, inspiration, level up | 1.0.0 |
| **Table** | `fvee-table` | Map on a second screen laid on the table, real-scale grid, physical minis, fog reveal, two-sided tracker; adds a «Table» mode to the GM Screen | 1.0.0 |
| **Tokens & rolls** | `fvee-tokens` | Right-click radial token menu, readable token HUD, simpler roll dialog | 1.0.0 |
| **Search** | `fvee-search` | Quick search for players, with categories chosen by the GM | 1.0.0 |
| **Diary** | `fvee-diary` | Group «Summaries» journal: ready-made session page, quick note, `@` links, NPC, Places and Timeline pages that update themselves, «Last time» recap. It works without D&D too. | 1.0.2 |

## Principles

- **Every preference belongs to one player on one device** (Foundry `client` scope). Turning on zoom or high contrast never changes what other players see.
- **Low cognitive load:** one button per function, large controls, help in tooltips instead of walls of text.
- **No destructive changes:** the modules never modify core Foundry, actors or existing world data. Turning a module off brings Foundry back as it was.
- **Light on battery:** no polling, no continuous animations unless you ask for them, an optional battery saver.

## Installation

In Foundry: *Add-on Modules → Install Module*, then paste one of these manifest URLs.

- Whole collection: `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/dnd-foundryvtt-ee.json`
- Diary only: `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-diary.json`

**Requirements:** Foundry VTT v14. The collection also needs the dnd5e system 5.3.x; the Diary works with any system.

## Languages

Italian (main) and English.

## Repository layout

```
modules/dnd-foundryvtt-ee/   collection module (installs the others)
modules/fvee-*/               one folder per module (each needs only fvee-core; the Diary needs nothing)
releases (GitHub)            one .zip and one manifest per module, for every version
```

Each module has its own `CHANGELOG.md`.

## License

[MIT](LICENSE). The fonts in `modules/fvee-core/fonts/` keep their own SIL Open Font License (see the `OFL-*` files there).
