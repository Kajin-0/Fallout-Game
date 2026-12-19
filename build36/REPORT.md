# Build 36 — Classic Fallout 2 Out-of-Bounds Movement, Persistent Red Hex Cursor & Per-Hex Right-to-Left AP

## Changes on Top of Build 35
1. **Out-of-Bounds Clicks Move Cleanly to the Boundary (Free-Roam & Combat)**:
   - `locate(e)` now always returns `closestCell` (nearest walkable hex) alongside `cell`, and `pointerup` / `navigate()` route cleanly to `closestCell` (falling back to `closePath` if an obstacle occupies it) so clicking beyond walls, fences, or map edges walks straight toward the click and stops right at the playable boundary — both out of combat and during combat (clamped to remaining AP).
2. **Per-Hex Right-to-Left AP Depletion (`combat.cc` / `interface.cc`)**:
   - Removed upfront bulk AP deduction in `moveCombat()`; AP now ticks down one hex at a time as each hex is entered (`route.shift()`), extinguishing the fixed 10-socket green AP LED bar strictly from right to left in sync with each step.
3. **Persistent Red Hexagon Cursor on Click & While Walking**:
   - Stopped clearing `pointer` in `navigate()` and `moveCombat()`, and updated `paintRoute()` to keep rendering the live Fallout 2 red hexagon cursor under the pointer during and after clicks/walking so it never vanishes until you switch modes or leave the playfield.

## Verification (`build36/regression.sh`)
- **Build 36 QA (`build36/qa36.cjs`)**: Verified persistent red hex cursor on click / mid-walk / post-arrival, out-of-bounds free-roam movement to boundary, out-of-bounds combat movement clamped to AP, and live step-by-step right-to-left AP bulb depletion (`0` errors).
- **Regressions**: Build 35, Build 33/31 3D Radscorpion atlas/scale/sting, Build 30, Build 28, Build 27, and `npm test` (`144 / 144` tests).
- **Zero copyrighted audio in Git**: Verified `0` baked audio blocks in `Last_Draw_36.html`.
