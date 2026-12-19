# Servants of the Gate — Modular Act I Vertical Slice (Vault City, 2274)

A clean, modular, data-driven foundation built directly on the **Build 37** Fallout 2 engine — **preserving 100% of the Build 37 mechanics and classic Fallout 2 HUD (zero HUD additions)** while separating maps, NPCs, items, and dialogues into small, editable files so the full story can be expanded zone by zone.

> **Play offline:** Open [`servants/index.html`](index.html) directly in Chrome/Firefox (`file://` works out of the box with zero build step and zero server required). Drag and drop your Fallout 2 `.zip` SFX packs anywhere onto the window (or use `Esc → Sound effects`) to load all 47 official audio cues.

---

## Directory Layout (Easy Expansion)

```text
servants/
├── index.html               # ~4 KB offline launcher (zero HUD changes)
├── data/                    # ← Edit these files to add story, maps, NPCs, and items!
│   ├── items.js             # Papers (Bond Receipt, Work Pass, Connar's Key/Ledger, Raid Ledger, Annex Card) & loadout
│   ├── zones.js             # Multi-zone plates (1672×941), walkable hex polygons, doors & hotspots
│   ├── npcs.js              # Act I cast roster (placeholder 3D sprites ready to swap as new models arrive)
│   └── dialogs.js           # Origin dialogue, suit-visibility reactions, quests, Annex interactions & Pip-Boy status
├── engine/                  # Unpacked Build 37 runtime (hud.css, frames.js, music.js, modules.js, core.js)
├── art/                     # External .webp 3D character sheets, UI plates & Nano Banana Vault City map plates
├── proof/                   # Verified Chromium QA screenshots (01..05)
└── tools/                   # unpack_build37.cjs, build_index.cjs, qa_servants.cjs
```

## Act I Day 1 Content & Engine Upgrades Included
- **Large Scrolling Map Engine (`engine/world_scroll.js`)**:
  - Supports arbitrary multi-screen Fallout 2 zones (`2600 × 1480+`) with smooth edge/arrow/drag/follow panning and `Home` recentering at classic character scale.
  - **Seamless Building Roof Cutaways**: Walking through a building doorway smoothly fades that building's roof (`220 ms`) to reveal the interior on the same map, with isometric depth-sorted foreground/background occlusion and `roofImg` hook for custom Blender/Nano Banana roofs.
  - **Classic Fallout 2 Exit Grids & Unlimited Multi-Zone Router**: Walk onto glowing red-brown edge Exit Grids (or click destinations in `Pip-Boy → AUTOMAPS`) to move seamlessly between zones.
  - **Solid Wall Line-of-Sight Blocking**: Ranged shots blocked by solid walls/booths return `0%` hit chance and log `"Line of sight is blocked."`.
- **3 Active Vault City Zones**:
  - **Servant Processing & The Stacks Gate** (`1672 × 941`, `art/vc_processing_gate.webp`)
  - **Servant Processing Annex & Maintenance Corridor** (`1672 × 941`, `art/vc_processing_annex.webp`)
  - **Vault City Outer Courtyard** (`2600 × 1480` scrolling multi-building zone, `art/vc_outer_courtyard.webp`, with walk-in **Stacks Barracks** & **VC Acquisition Post** roof cutaways)
- **Single-File GoFile Packager (`tools/pack_singlefile.cjs`)**: Packs `servants/` into a standalone public HTML (`0` private audio) outside Git for 1-click GoFile sharing, plus optional local private-SFX baking.

## Verification
- Offline Chromium QA ([`tools/qa_servants.cjs`](tools/qa_servants.cjs)): All 12 end-to-end checks passed with **0 console/page/network errors** (including solid wall LOS blocking, `2600 × 1480` scrolling, and seamless roof cutaway fade).
- Visual proofs: [Vault City Gate](proof/01_vault_city_gate.png) · [Papers in Inventory](proof/02_inventory_papers.png) · [Marta Voss Suit Reaction](proof/03_marta_dialogue.png) · [Processing Annex](proof/04_processing_annex.png) · [Pip-Boy 2000 Status](proof/05_pipboy_act1.png) · [Courtyard Roof Closed](proof/06_courtyard_roof_closed.png) · [Courtyard Roof Cutaway](proof/07_courtyard_roof_cutaway.png)
