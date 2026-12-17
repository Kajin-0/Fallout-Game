# Last Draw · Build 29

Built cleanly on Codex's Build 28 (`b03c114`, preserving instant Take All + 250 ms hold, all Build 27 audio/timing/cursor/hex fixes, all Build 26 features, and Build 24 UI art & save fields — with zero copyrighted audio committed to Git).

## Seamless Fallout 2 Audio Upgrades

- **43 / 54 Ear-Verified Official Fallout 2 Cues** (up from 40 / 54):
  - Fixed two swapped Interface stems verified by ear: **`denied`** now maps to `IISXXXX1` (real Fallout 2 low rejection buzz) and **`select`** maps to `BUTIN3` (crisp selection click).
  - Mapped **`levelUp`** → `IACCUXX1` (ascending Pip-Boy chime), **`reel`** → `BUTIN1` (mechanical odometer switch click), and **`bootStep`** → `HMXXXXAA` (authentic Fallout 2 gravel boot footsteps for non-Power-Armor outfits, active-RMS leveled to `0.24` peak with anti-overlap stride cooldown and immediate stop on `arrive()`).
- **Zero Synthetic Combat Bleed Over Real Fallout 2 Audio**:
  - Missed punches and kicks no longer layer a synthetic WebAudio `miss` buzz on top of `HMXXXXAQ`/`HMXXXXAR` when official swing clips are loaded (authentic Fallout 2 plays only the swing sound on a miss).
  - Melee `fumble` resolves cleanly to official `denied` (`IISXXXX1`) / `jam` (`WOA1XXX1`) when loaded.
- **Parallel Boot Pre-Decode**: Private local baked builds now pre-decode all 43 WAVs in parallel via `OfflineAudioContext` on startup before the first user click — eliminating the first-click sequential decode race.
- **Global Drag-and-Drop SFX Loader**: Drag and drop Fallout 2 `.zip` packs (`Interface.zip`, `Humans.zip`, `Radscorpion.zip`, `Weapons.zip`) or `.wav` folders anywhere onto the game window to load, auto-enable audio, and activate all 43 official Fallout 2 cues in one step (and `Esc → Sound effects` now auto-enables audio on import too).

## Verification

```sh
node build29.cjs
bash regression.sh
npm test
```

- `build29/qa29.cjs`: All checks PASS (`43/54` official WAVs, `synthCalls: []`, `HMXXXXAA` peak `0.237`, drag-and-drop overlay, zero errors).
- Regressions against `Last_Draw_29.html`: Build 28 (`qa28.cjs`), Build 27 (`qa27.cjs`), Build 25 (`qa25.cjs`), and repository `npm test` (144/144) all PASS with zero errors.
