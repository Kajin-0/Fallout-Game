# Build 33 — 3D Radscorpion Rendered Across All 204 Fallout 2 Poses

## Goal
Replace Build 31's 2D Adult Radscorpion sprite atlas with the project's **3D Radscorpion Blender model** (`Shift14_Radscorpion.blend`) posed, deformed, and rendered across all **204 Fallout 2 Adult Radscorpion animation frames** across 6 isometric directions (`NE`, `E`, `SE`, `SW`, `W`, `NW`), preserving Build 31's ground registration, `adultFrames31` schema, live sting-tip projection, and persistent death hex/remains while matching the 3D human characters in lighting, shading, and scale.

---

## 3D Model Rendering & Pose Coverage (`build33/render_rad3d.py` + `build33/pack3d.py`)
Rendered in Cycles via Blender 4.3.2 (`ortho` camera at classic Fallout 2 isometric elevation `30°`, matching the 6 isometric azimuths `NE..NW` with warm wasteland sun, subtle shadow catcher ground contact, and dark crimson glossy 3D blood pool):

| Animation | Directions × Frames | Total | 3D Pose & Mesh Deformation |
|---|---:|---:|---|
| `walk` | 6 × 8 | 48 | Alternating tripod leg-stride phases (`4` pairs of articulated limbs), body bob/sway, pincer bob, and balanced arched tail |
| `strike` | 6 × 11 | 66 | Full Fallout 2 sting-whip sequence: stretch-back windup → high vertical tail arch → forward horizontal lunge strike (frame 6) → follow-through & recovery |
| `hit` | 6 × 6 | 36 | Rear-up recoil flinch, splayed claws, and whip-back tail reaction |
| `dodge` | 6 × 5 | 30 | Low combat crouch, pincers snapping inward/forward, defensive tail curl |
| `back` | 6 × 1 | 6 | Flipped 180° onto dorsal carapace with curled limbs and arched belly |
| `pool` | 6 × 1 | 6 | Inverted dead carapace resting inside glossy 3D dark-crimson blood pool (`BloodPool33`) |
| `fall` | 1 (NW) × 8 | 8 | 8-frame death collapse rearing up and rolling 180° onto back |
| `bleed` | 1 (NW) × 4 | 4 | 4-frame progressive 3D dark-crimson blood puddle expansion around inverted remains |
| **Total** | | **204** | Packed into `build33/art/adult.webp` (`2560 × 2930`, `1,459,630` bytes) |

- **Ground Contact & Uniform Scale**: Cropped tightly with exact mathematical foot-plane registration `(W/2, H − OFF)` at uniform `0.98×` scale:
  - East facing: `158 × 119 px` (`0.79×` width and `0.595×` tail height vs `200 px` Vault Suit)
  - West facing: `158 × 117 px`
  - NE / NW: `126 × 112 px` / `127 × 109 px`
  - SE / SW: `126 × 132 px` / `125 × 126 px`
- **Live Sting Tip Anchors (`stingPoint31`)**: Projected from the exact 3D stinger vertex on strike frame 6 across all 6 directions: `[[54,-81],[114,-44],[60,-6],[-54,-5],[-114,-41],[-60,-80]]`.

---

## Build Output & Preservation
- **Public HTML**: [`Last_Draw_33.html`](../Last_Draw_33.html) (`76,867,932` bytes, SHA-256 `5ef932a10ef5176e0e67796a5ed3d5a77aa979c4ee074cfbf72f4094f19dca86`).
- **Zero copyrighted audio in Git**: `grep -Ec 'LAST_DRAW_BAKED_(SFX|EXTRAS32) =' Last_Draw_33.html` → `0`. Official Fallout 2 WAVs load via `Esc → Sound effects` or drag-and-drop `.zip`/folder onto the window.
- **All prior builds preserved**: Build 32 classic HUD/ammo bar/math/traits/47-cue audio, Build 31 `adult.js` renderer & death hex remains, Build 30 silent walking & encumbrance, Build 28 instant Take All, Build 27 unified Fallout 2 cursors & hex/timing, Build 26 free camera/drums/shot26, and Build 24 UI art.

---

## Verification (`build33/regression.sh` & `npm test`)
All offline Chromium QA suites and unit tests pass with **0 errors**:

1. **Build 33 3D Radscorpion Atlas, Scale & Live Sting QA**:
   - All 204 frame regions in `adult.webp` (`2560 × 2930`) valid and ground-registered.
   - Live 250 ms combat sting-contact frame verified (`build33/proof/contact.webp`).
   - Side-by-side player scale verified across Vault Suit, Metal Armor, and T-51b Power Armor (`build33/proof/scale.webp`).
   - Live combat encounter verified (`build33/proof/combat.webp`).
2. **Build 32 Classic Fallout 2 Authenticity Regression**: PASS.
3. **Build 30 Silent Walk & Encumbrance Regression**: PASS.
4. **Build 28 Instant Take All Regression**: PASS.
5. **Build 27 Audio, Timing, Unified Cursor & Clean Hex Regression**: PASS.
6. **Repository Test Suite (`npm test`)**: **144 / 144** tests passing (`0` failures).
