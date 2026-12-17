# Last Draw · Build 32

Built cleanly on Codex's Build 31 (`911afc4`, preserving the 204-frame six-direction adult radscorpion atlas, registered ground contact, death hex/remains, and all prior builds — with zero copyrighted audio committed to Git).

## Classic Fallout 2 Authenticity Pass (`alexbatalov/fallout2-ce`)

- **Clean Classic Playfield & HUD (`interface.cc`, `text_object.cc`)**:
  - Removed non-Fallout-2 golden spark streaks (`c.bursts`) on hits and restricted floating canvas text to NPC dialogue barks by default (all combat damage/crit/status feedback goes strictly into the bottom-left green CRT Message Monitor; opt-in toggle added in `Esc → Field menu`).
  - Removed the live enemy HP spoiler (`Foe 36 HP` → `Round N`) on the combat shutter so enemies are judged via Examine like classic Fallout 2.
  - Removed non-Fallout-2 `CRITICAL` and `CRIPPLED` HUD pills (keeping only classic Fallout 2 boxes: `SNEAK`, `POISONED`, `LEVEL`), with `<= 50%` yellow and `<= 25%` red HP odometer digits (`interface.cc` L61–65) and crippled limb indicators on the Character Sheet.
- **Classic Center Weapon Box (`#slot` in `interface.cc`)**:
  - Added a **vertical 12-segment green/amber/red LED ammo gauge bar** along the right edge of the 10mm Pistol slot.
  - Upgraded the Aimed Shot indicator to a crisp **red Fallout 2 target reticle**.
  - Added **brass-etched clenched Punch fist & Kick boot silhouettes** for unarmed combat slots.
- **Exact Fallout 2 Combat Math & Traits (`combat.cc`, `item.cc`, `PRO_ITEM`)**:
  - **`Finesse`**: Adds `+30%` target DR (completely bypassed on armor-bypassing criticals) instead of flat `0.7×` raw damage.
  - **`Fast Shot`**: Applies strictly to ranged weapons (unarmed punches & kicks keep aimed attacks).
  - **`10mm JHP` vs `10mm AP`**: Classic Fallout 2 `PRO_ITEM` modifiers (`2×` / `+25%` DR for JHP; `0.5×` / `−25%` DR for AP) against the Adult Radscorpion's authentic `20%` Normal DR (`1 DT`), plus classic Fallout 2 critical-hit prose (`"The strike bypassed its armor!"`, `"The blinding flash leaves it unable to see!"`, `"knocks it senseless"`).
- **Audio & Inventory Polish (43 Core + 4 Sidecar Official WAVs)**:
  - Action Drop-Down Menu (`#yardMenu16`) plays `IACCUXX1.wav` (`game_mouse.cc` L1836).
  - Inventory pistol Load / Unload / Drag-ammo-swap plays `WRH1XXX1.wav` (`reload18`) instead of `pickup`.
  - Sidecar loader (`extras32`) automatically captures **`MASCRPZQ.wav`** (claw impact), **`MASCP2ZQ.wav`** (sting pierce), **`HMXXXXAA.wav`** (true `ANIM_STAND` subtle player idle fidget every 13–23 s alongside distant `MASCRPAA` chitter per `animation.cc` L3045–3115), and **`WIND2.wav`** (alternating outdoor wasteland wind combined with `WIND1.wav`).

## Verification

```sh
node build32.cjs
bash regression.sh
npm test
```

- `build32/qa32.cjs` + Build 31 (`qa31.cjs`), Build 30 (`qa30.cjs`), Build 28 (`qa28.cjs`), Build 27 (`qa27.cjs`), Build 25 (`qa25.cjs`), and repository `npm test` (144/144) all PASS with zero errors.

[Unarmed fist HUD](proof/hud_unarmed.png) · [10mm vertical ammo bar & Aim reticle](proof/hud_pistol_ammo.png) · [Classic combat HUD](proof/hud_combat_classic.png)
