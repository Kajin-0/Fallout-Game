# Build 34 — Clean Unarmed Combat Button & Default Floating Hit Indicators

## Changes on Top of Build 33
1. **Removed Unarmed Fist/Boot SVG Icons from Combat Button (`#slot.unarmed`)**:
   - Completely removed Build 32's `UNARMED_SVG32` fist/boot icons and CSS overrides (`#slot.unarmed #slotart`) so the unarmed combat slot displays clean, centered Fallout 2 brass text (`PUNCH`, `STRONG PUNCH`, `KICK`, `SNAP KICK`, etc.) with `AP` cost at bottom-left and the red Aimed reticle when in Aimed mode.
   - Kept the 10mm Pistol vertical 12-segment ammo gauge bar and red Aimed Shot crosshair intact.
2. **Restored Floating Hit Amount Indicators by Default**:
   - Flipped `window.classicHUD32` default from `true` to `false` so overhead floating damage numbers (`−14`, `CRIT −26!`, `MISS`, `KNOCKBACK!`, `+XP`, etc.) display directly on the yard outside the narration text box by default (the `Esc → Field menu` toggle remains available for players who want to hide them).
3. **Preserved All Prior Builds**:
   - Full 204-frame 3D Radscorpion Blender/Cycles atlas (`2560 × 2930`), Build 32 combat math/traits & 47-cue audio, Build 31 death-hex remains, Build 30 silent walk/encumbrance, Build 28 instant Take All, Build 27 unified cursors & timing, and zero copyrighted audio in Git.

## Verification (`build34/regression.sh`)
- **Build 34 QA (`build34/qa34.cjs`)**: Verified `#slot.unarmed` has zero `<svg>`/`<img>` art and clean centered text, `10mm` ammo bar/reticle intact, floating hit indicators enabled by default, combat math intact, and Build 33 3D Radscorpion `2560 × 2930` atlas intact (`0` errors).
- **Proof Screenshots**: [`unarmed_and_floaters.png`](proof/unarmed_and_floaters.png) · [`pistol_preserved.png`](proof/pistol_preserved.png).
- **Regressions**: Build 33/31 3D Radscorpion scale/atlas/live sting, Build 30 silent walk/encumbrance, Build 28 Take All, Build 27 audio/timing/cursor/hex, and `npm test` (`144 / 144` tests).
