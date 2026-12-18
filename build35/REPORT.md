# Build 35 — Classic Fallout 2 Authenticity Micro-Pass

## Changes on Top of Build 34
All 5 lightweight `fallout2-ce` authenticity refinements applied while preserving every player-approved QoL feature (floating hit numbers above enemies, clean unarmed combat button, 204-frame 3D Radscorpion, 47-cue audio):

1. **Instant AC Odometer Roll on Turn Change (`combat.cc` / `interface.cc`)**: `endTurn()` and the enemy-to-player handoff call `renderVitals()` immediately so banked AP (`+AC` guard) rolls the mechanical AC odometer up right when you end your turn and rolls back down when your next turn begins.
2. **Classic Fallout 2 Muscle-Memory Hotkeys (`game.cc`)**: Added `N` (cycle weapon/attack mode), `P` (Pip-Boy 2000), `O` (Options menu), `F4`/`F5` (Save/Load dialogs), and direct `1`–`8` Skilldex hotkeys (`1` Sneak, `2` Lockpick, `3` Steal, `5` First Aid, `6` Doctor, `7` Science, `8` Repair), plus updated the `F1` help overlay.
3. **Authentic Fallout 2 Message Monitor Phrasing (`combat.cc`)**: Tightened combat prompts to classic Black Isle wording (`"Out of ammo."`, `"Not enough Action Points."`, and `"Radscorpion was killed."`).
4. **Classic Fallout 2 Examine Conditions (`protinst.cc` / `proto.msg`)**: Standardized health-band examine text to `"It is uninjured."` and added classic `"He/She is uninjured."` condition text when examining Station NPCs.
5. **Darkened Out-of-Combat AP Bulbs & 300 ms Shutter Sync (`interface.cc`)**: Cleared `#points` to dark unlit bulbs when leaving combat and aligned `shutterTimer16` to `.hatch16:after`'s exact `300 ms` transition.

## Verification (`build35/regression.sh`)
- **Build 35 QA (`build35/qa35.cjs`)**: AC odometer roll-up, all hotkeys (`N`, `P`, `O`, `F4`, `F5`, `1`), classic combat phrasing, classic Examine output, Build 34 clean unarmed slot & default floating hit indicators, and Build 33 3D Radscorpion `2560 × 2930` atlas (`0` errors).
- **Regressions**: Build 33/31 3D Radscorpion atlas/scale/live sting, Build 30, Build 28, Build 27, and `npm test` (`144 / 144` tests).
- **Zero copyrighted audio in Git**: Verified `0` baked audio blocks in `Last_Draw_35.html`.
