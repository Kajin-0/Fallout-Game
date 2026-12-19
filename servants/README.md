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

## Act I Day 1 Content Included
- **2 Isometric Vault City Map Plates** (`1672 × 941`, Nano Banana):
  - **Servant Processing & The Stacks Gate** (`art/vc_processing_gate.webp`)
  - **Servant Processing Annex & Maintenance Corridor** (`art/vc_processing_annex.webp`)
- **Playable Act I Loop (Zero HUD Additions)**:
  - **Vault 13 Jumpsuit Visual Thesis**: Start in exposed Vault 13 blue with your `Bond Receipt (UNVERIFIED)` and `Day-Labor Work Pass`. Servants (Marta Voss, Kess) react coldly to exposed Vault blue until you cover it (e.g., Leather Jacket from Connar's Locker), while keeping it exposed lets you bluff Gate Guard Vance as a Vault 8 utility tech.
  - **Origin Choice (`UNVERIFIED`)**: Answer Toma or Clerk Halvorsen in dialogue to record your origin flag (`voluntary`, `raided`, `slaver`, `outsideBorn`, `dontRemember`), dynamically altering Old Pell's dialogue and Pip-Boy records.
  - **Three Cell Hooks**: Unlock **Connar's Locker** in the Stacks alcove, enter the **Servant Processing Annex** (via bluff, bribe, steal, or lockpick), copy the **Acquisition Raid Ledger** for Marta Voss (*The Ledger*), or unseal the **Gecko Conduit Hatch** for Old Pell (*The Gate*).
  - **Optional Combat**: A perimeter 3D Radscorpion lurks by the east fence breach (passive unless provoked or approached closely) so full Fallout 2 combat remains testable at any time.

## Verification
- Offline Chromium QA ([`tools/qa_servants.cjs`](tools/qa_servants.cjs)): All 9 end-to-end checks passed with **0 console/page/network errors**.
- Visual proofs: [Vault City Gate](proof/01_vault_city_gate.png) · [Papers in Inventory](proof/02_inventory_papers.png) · [Marta Voss Suit Reaction](proof/03_marta_dialogue.png) · [Processing Annex](proof/04_processing_annex.png) · [Pip-Boy 2000 Status](proof/05_pipboy_act1.png)
