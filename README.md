# FoundryVTT-EE

**English** · [Italiano](README.it.md)

An accessible, guided interface for **Dungeons & Dragons 5e** in **Foundry Virtual Tabletop v14** (dnd5e system 5.3.x). It is built for players with low vision, for game masters running combat, and for in-person play with the map on a screen lying on the table.

FoundryVTT-EE is a **collection of Foundry modules**. Each part can be used on its own. The collection module installs and turns on all of them together.

## Modules

| Module | ID | What it does | Status |
|---|---|---|---|
| **D&D FoundryVTT-EE** (collection) | `dnd-foundryvtt-ee` | Installs every module below. It still contains the parts that are not split out yet. | 0.86.1 |
| **Diary** | `fvee-diary` | Group «Summaries» journal: ready-made session page, quick note, `@` links, NPC, Places and Timeline pages that update themselves, «Last time» recap. It works without D&D too. | 1.0.1 · separate |
| Core | `fvee-core` | Per-player accessibility, zoom up to 250%, high contrast, readable font, class themes, battery saver | in the collection, being split |
| 5e Rules | `fvee-rules` | Action economy (action, bonus action, reaction, movement), concentration, cover, durations, recharge, legendary actions, readied actions | in the collection, being split |
| Sheet | `fvee-sheet` | Simplified character sheet with large controls, HP and temporary HP, inspiration | in the collection, being split |
| GM Screen | `fvee-gm-screen` | Slide-up screen for the GM: combat, party, rules, search, tools | in the collection, being split |
| Table & Turn tracker | `fvee-table` | Map on a second monitor for in-person play, minis, fog reveal, portrait turn tracker | in the collection, being split |
| Radial menu & rolls | `fvee-radial` | Right-click radial token menu, clearer roll dialog | in the collection, being split |
| Search | `fvee-search` | Quick search for players, with filters chosen by the GM | in the collection, being split |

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
modules/dnd-foundryvtt-ee/   collection module (and the parts not split out yet)
modules/fvee-diary/          Diary module
.github/workflows/           builds the release: one .zip and one manifest per module
```

Each module has its own `CHANGELOG.md`.

## License

[MIT](LICENSE). The fonts in `modules/dnd-foundryvtt-ee/fonts/` keep their own SIL Open Font License (see the `OFL-*` files there).
