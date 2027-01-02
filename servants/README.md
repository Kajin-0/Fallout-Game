# Servants of the Gate — Modular Act I Vertical Slice (Vault City, 2274)

[Runtime selection and review checks](RUNTIME.md) · Verify the installed baseline, source changes and actual character banks before recording.

Start [M01 on loopback](mapper/LEGACY01.md). Click to walk, Shift-click or double-click to run. Always Run is available in the options menu.

## Shared builds

Use `main` as the common base for story, map and character work. Fetch `origin` before starting a separate worktree and again before integrating. Preserve any uncommitted changes in other checkouts. Merge the work into one candidate and test that exact revision before publishing it.

The default packer checks ancestry against local main and the last fetched origin/main. It does not contact the remote. The asset checks cover all seven Act I zone plates, the current Vault bank and fixed NPC identities, and seven running variants. Keep the playable HTML and private audio outside Git.

For an isolated preview, run these commands from the repository root with Node, Playwright and Chromium available. Set CHROME_BIN to the Chromium executable if needed. Packing also requires Python 3 with Pillow 10+ and WebP support. Set GATE_PYTHON to that interpreter if it is not python3. The packer generates lossless small pages for common world poses from the registered sprites and retains the original sheets for close-ups. Both editions run offline without Python.

```sh
out=$(mktemp -d)
node --max-old-space-size=10000 servants/tools/pack_singlefile.cjs "$out/Gate.html" "$out/Gate_Private.html"
for file in "$out/Gate.html" "$out/Gate_Private.html"; do
  [ -f "$file" ] || continue
  dest="$out/$(basename "$file" .html)"
  mkdir -p "$dest"
  GATE_PROOF="$dest" node servants/tools/qa_servants.cjs "$file" || exit 1
  node servants/tools/qa_run10.cjs "$file" "$dest" || exit 1
done
```

The private edition is created only when the local sound archives are installed. Verify that the standard edition decodes zero private clips and the private edition decodes 47. On the build host, omit both output arguments to update the shared files after integration.

## Directory Layout (Easy Expansion)

```text
servants/
├── index.html               # engine frame and M01 redirect
├── data/                    # ← Edit these files to add story, maps, NPCs, and items!
│   ├── items.js             # Papers (Bond Receipt, Work Pass, Connar's Key/Ledger, Raid Ledger, Annex Card) & loadout
│   ├── zones.js             # Multi-zone plates (1672×941), walkable hex polygons, doors & hotspots
│   ├── npcs.js              # Act I cast roster (placeholder 3D sprites ready to swap as new models arrive)
│   └── dialogs.js           # Origin dialogue, suit-visibility reactions, quests, Annex interactions & Pip-Boy status
├── engine/                  # Unpacked Build 37 runtime (hud.css, frames.js, music.js, modules.js, core.js)
├── art/                     # External .webp 3D character sheets, UI plates & Nano Banana Vault City map plates
├── proof/                   # Verified Chromium QA screenshots (01..09)
└── tools/                   # unpack_build37.cjs, build_index.cjs, qa_servants.cjs
```

## Historical Act I slice and engine notes

The following screenshots, single-file tools and tests document earlier development. Use the M01 launch and review checks above for the campaign.
- **Large Scrolling Map Engine (`engine/world_scroll.js`)**:
  - Supports arbitrary multi-screen Fallout 2 zones (`2600 × 1480+`) with smooth edge/arrow/drag/follow panning and `Home` recentering at classic character scale.
  - **Seamless Building Roof Cutaways**: Walking through a building doorway smoothly fades that building's roof (`220 ms`) to reveal the interior on the same map, with isometric depth-sorted foreground/background occlusion and `roofImg` hook for custom Blender/Nano Banana roofs.
  - **Classic Fallout 2 Exit Grids & Unlimited Multi-Zone Router**: Walk onto glowing red-brown edge Exit Grids (or click destinations in `Pip-Boy → AUTOMAPS`) to move seamlessly between zones.
  - **Solid Wall Line-of-Sight Blocking**: Ranged shots blocked by solid walls/booths return `0%` hit chance and log `"Line of sight is blocked."`.
- **5 Active Vault City Zones**:
  - **Servant Processing & The Stacks Gate** (`1672 × 941`, `art/vc_processing_gate.webp`)
  - **Servant Processing Annex & Maintenance Corridor** (`1672 × 941`, `art/vc_processing_annex.webp`)
  - **Vault City Outer Courtyard** (`2600 × 1480` canonical *Fallout 2* scrolling multi-building zone, `art/vc_outer_courtyard.webp`, brick avenues, glowing bollards, turrets, walk-in **Stacks Barracks** & **VC Acquisition Post** trimetric roof cutaways, Sergeant Stark Inner Gate checkpoint)
  - [Stacks Tenements](proof/08_stacks_tenements.png)
  - [Vault 8 Maintenance Tunnels](proof/09_maintenance_tunnels.png)
  - [Vault City Inner Downtown, Corrections Center & Vault 8 Entry](proof/10_vc_downtown_corrections.png) (`2600 × 1480` canonical *Fallout 2* scrolling zone with L-shaped **Corrections Center** cutaway, yellow energy force-fields, Deputy Commissioner Castellano, Della, and Vault 8 Mountain Entry)
  - [Central Council Plaza & Second Auction Climax](proof/11_vc_central_council.png) (domed Central Council Hall, Councilor Adeline Marsh, and all 5 Act I *Second Auction* endings)
- **Single-File GoFile Packager (`tools/pack_singlefile.cjs`)**: Packs `servants/` into a standalone public HTML (`0` private audio) outside Git for 1-click GoFile sharing, plus optional local private-SFX baking.

## Verification
- Offline Chromium QA ([`tools/qa_servants.cjs`](tools/qa_servants.cjs)): End-to-end checks passed with **0 console/page/network errors** (including solid wall LOS blocking, `2600 × 1480` scrolling, and seamless roof cutaway fade).
- Visual proofs: [Vault City Gate](proof/01_vault_city_gate.png) · [Papers in Inventory](proof/02_inventory_papers.png) · [Marta Kowalski Suit Reaction](proof/03_marta_dialogue.png) · [Processing Annex](proof/04_processing_annex.png) · [Pip-Boy 2000 Status](proof/05_pipboy_act1.png) · [Courtyard Roof Closed](proof/06_courtyard_roof_closed.png) · [Courtyard Roof Cutaway](proof/07_courtyard_roof_cutaway.png)


### Standalone image packing

Use Pillow 12.1.0 with WebP 1.6.0 to reproduce the 8ac65ce gameplay pixels. Later Pillow releases can resample partially transparent pixels differently. For each generated sheet the packer keeps the smaller WebP only when all four decoded channels match the baseline encoding. Original artwork and audio stay in their existing formats.

The two largest image banks use 13 bits per pair of printable characters in the HTML. Each WebP is decoded and byte-checked during packing. The browser reconstructs the original data URLs before the game uses them. Run `node tools/qa_page_transport.cjs` from the servants directory to exercise both browser conversion paths. Run `node tools/qa_audio.cjs /absolute/path/to/private.html` to test initial silence, the first interaction and the gesture-only fallback.
