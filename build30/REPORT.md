# Last Draw · Build 30

Built cleanly on Build 29 (`67246db`) after line-by-line verification against `alexbatalov/fallout2-ce` (`animation.cc`, `interface.cc`, `inventory.cc`, `actions.cc`, `game_mouse.cc`) — with zero copyrighted audio committed to Git.

## Classic Fallout 2 Authenticity Fixes

- **Silent Player Walking & Hex Clicks (`animation.cc` / `game_mouse.cc`)**:
  - Removed all player walking/running footstep sounds across every outfit (including Power Armor — classic Fallout 2 emits zero footstep audio during `ANIM_WALK` / `ANIM_RUNNING`, and `HMXXXXAA.wav` is actually `ANIM_STAND` idle fidget, not footsteps).
  - Removed the `select` sound when clicking hexes to walk in `navigate()` and `moveCombat()` (matching Fallout 2's silent ground movement).
- **Authentic Encumbrance / Overloaded Handling (`interface.cc` L70–77, `inventory.cc` L1784, `animation.cc` L739 & L3338)**:
  - Removed the invented red `OVERLOADED` HUD pill (classic Fallout 2 has only the 5 classic HUD boxes: `ADDICT`, `SNEAK`, `LEVEL`, `POISONED`, `RADIATED`).
  - Kept `Total Wt` turning red inside Inventory when `critterIsEncumbered` (`inventory.cc` L1784).
  - Explicitly attempting to run (`Shift-click` / double-click) while encumbered now walks instead and logs `"You are overloaded."` silently in the green message monitor with zero sound effect (`animation.cc` L739 & L3338).
- **Final `actions.cc` Combat Timing Tightening (43 / 54 Ear-Verified Cues)**:
  - **Kick swing alignment (`HMXXXXAR.wav`)**: Starts `0.12 s` into the `892 ms` clip so its `549 ms` whip peak lands right at `~429 ms`, directly into our 16 FPS boot contact (`406–468 ms`) and `HMXXXXZR` impact.
  - **Immediate Radscorpion injured cry (`MASCRPAO`)**: Tightened from `+45–48 ms` → `+15 ms` on bullet/fist/boot impact (matching `actions.cc` L620 / L908 `_show_damage`).
  - **Radscorpion dodge (`MASCP2AN.wav`)**: Mapped to `miss` and triggered at exact dodge onset (`wind - 0.145 s`, matching `actions.cc` L638 `delay - dodgeDelay`) when the Radscorpion ducks under missed melee strikes, without double-firing on contact.

## Verification

```sh
node build30.cjs
bash regression.sh
npm test
```

- `build30/qa30.cjs`: All checks PASS (silent walking/hex clicks in Power Armor & Vault Suit, no HUD `OVERLOADED` pill, red Inventory `Total Wt`, silent `"You are overloaded."` on Shift-run, `43/54` real ZIP mapping, `MASCP2AN` dodge onset, kick trim, immediate `15 ms` `MASCRPAO`).
- Regressions against `Last_Draw_30.html`: Build 28 (`qa28.cjs`), Build 27 (`qa27.cjs`), Build 25 (`qa25.cjs`), and repository `npm test` (144/144) all PASS with zero errors.
