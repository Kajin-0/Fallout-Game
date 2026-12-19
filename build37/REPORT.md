# Build 37 — Zero Self-Hex, 3D Corpse Pickup & Stimpak Use Animations, Wait Cursor & Toggle Hotkeys

## Changes on Top of Build 36
1. **Zero Red Hexagon Underneath the Player**: Skipped `drawHex` whenever the hovered or final hex matches `player.cell`, eliminating any red hexagon under the courier's feet while keeping the red hex cursor persistent on every other hex.
2. **3D Crouch Pickup Animation on Radscorpion Loot & Ground Drops**: Wired dead Radscorpion looting (`arrive()`) and dropped ground items (`pickupDrop21()`) to the 9-frame 3D ground-pickup animation (`first: 400`, `frames: 9`, auto-holstering the 10mm Pistol if armed) right before opening the Loot panel / collecting items.
3. **3D Use Animation for Stimpaks Outside Inventory**: Using a Stimpak (or Nuka-Cola / Antidote) from the active HUD slot outside Inventory now plays the 11-frame 3D Use / Magic-Hands animation (`first: 409`, `frames: 11`, working both out of combat and in combat), applying the heal and `+HP` floating indicator on contact frame 5.
4. **Classic Fallout 2 Enemy-Turn "Wait" Watch Cursor**: Displays a custom Fallout 2 brass wristwatch Wait SVG cursor on the playfield during the Radscorpion's turn (`enemy-turn37`).
5. **Classic Toggle Hotkeys & Persistent Cursor After Interact/Modals**: Pressing `I`, `C`, `P`/`L`, or `S` while their panel is open now toggles it cleanly closed; removed leftover `pointer = null` inside `interact20()` and `hide()` so the red hex cursor stays live afterward.

## Verification (`build37/regression.sh`)
- **All 8 suites + `npm test` (`144 / 144`, `0` errors)**: Build 37 QA, Build 36, Build 35, Build 33/31 3D Radscorpion, Build 30, Build 28, and Build 27 regressions.
- **Zero copyrighted audio in Git**: Verified `0` baked audio blocks in `Last_Draw_37.html`.
