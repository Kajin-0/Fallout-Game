# Last Draw · Build 27

Built cleanly on Codex's Build 26 (`558df90`). Retains all Build 26 features (drum reach/occlusion, frozen dead radscorpion facing/position, Take All receipt animation, NCR coin stack, map edge/arrow/wheel/drag panning, and `shot26` pistol timing), Build 25 ear-verified Fallout 2 SFX stem mappings (40/54 events), and Build 24 UI art & save fields — with zero copyrighted audio committed to Git.

## Fallout 2 Authenticity: Sound, Animation Timing, Cursors & Hex Polish

- **No Permanent Red Hex Under Main Character**: Removed `if (hero) drawHex({ x: 0, y: 0 })` from `drawCast()`. Just like original Fallout 2, the red hexagon renders solely as the movement cursor / destination hex.
- **Unified Fallout 2 Cursors (Zero Native Browser Cursor Leaks)**: Eliminated every OS cursor leak (`pointer`, `crosshair`, `grab`, `help`, `n-resize`/`s-resize`) across `#field`, `#enemy`, `#monitor`, `#deck`, `#yardMenu16`, edge-scroll zones, Inventory (`.bag16`), Loot (`.loot22`), and all dialogs. Playfield modes display solely the Red Hex (Move over ground), Gold Command Arrow + badge (Command mode or hovering interactive targets in Move mode), Red Crosshair + Hit % (Attack mode), or Fallout 2 directional edge-scroll arrows; HUD, monitor, and modals use custom beveled Fallout 2 SVG cursors.
- **Dry Audio Bus & Active-RMS Leveling**: Added `Soundscape.dry` bypassing the `132 ms` concrete wall slapback delay for UI clicks, combat shutters, and all official Fallout 2 WAVs. Added `processClip27()` (shared by live ZIP/file import, IndexedDB restore, and private local bakes) to trim true digital-zero dead air (`> 60 ms` below `-54 dBFS`, e.g. `ICOMBAT1` / `ICOMBAT2`) while preserving real acoustics (`WINDDOOR` creak, `MASCRPBA` collapse) and leveling all 40 WAVs by active-RMS category tiers with strict peak caps (`<= 0.90`).
- **Authentic 10mm Pistol Audio (`fallout2-ce/src/actions.cc`)**: Plays clean `WAH1XXX1` + `MASCRPAO` (`+45 ms`) on non-lethal hits without drowning out the gunshot under `WH41FXX1` flesh-stab; routes zero-damage hits to `WHA1MXX1` (`armorClang`).
- **Door & Wasteland Wind**: Wired `crossDoor()` to `audio.play('door')` (`WINDDOOR.wav`) instead of `'power'`, and leveled `WIND1.wav` routed through `audio.out`.
- **Combat Sound-to-Animation Synchronization**:
  - **Kick swing** (`HMXXXXAR.wav`, peak `568 ms`) triggers at `t = 0` (`actions.cc` L742–744) so the build-up peaks into boot contact.
  - **Radscorpion death collapse & cry** (`MASCRPBA.wav`) start immediately at killing contact (`actions.cc` L908 `_show_damage`) concurrently with attacker recovery, eliminating the 655 ms lag and removing the duplicate `ICIBCXX1` (`victory` + `shutterClose`) double-trigger.
  - **Dodge SFX** (`HMXXXXAN.wav`) triggers at dodge pose onset (`wind - 0.125 s`) without double-firing on contact.
  - **Radscorpion movement & attacks**: Anti-overlap `0.58 s` cooldown + active-source cancellation on `scuttle` (`MASCRPAA.wav`), natural `0.31 s`/hex stride, `claw` (`wind 0.16 s`, `span 0.62 s`), `sting` (`wind 0.25 s`, `span 0.71 s` matching `MASCP2AQ.wav` `274 ms` peak), and immediate backward pistol flinch (removing the `105 ms` punch-hold delay on pistol hits).
  - **Pacing & Mechanics**: `0.52 s` combat reload lock (`WRH1XXX1.wav`), `0.50 s` `endTurn` wait (`ICOMBAT1.wav`) + `0.24 s` enemy-to-player handoff beat (`ICOMBAT2.wav`), `1.12 s` player defeat collapse (`HMXXXXBA.wav`), `0.30 s` combat shutter CSS transition (`ICIBOXX1.wav` `279 ms` peak), and authentic Sneak-Run handling (`animation.cc` L671: Always Run walks quietly while Sneaking; explicit Shift-click or double-click sprints and breaks Sneak).

## Verification

```sh
node build27.cjs
bash regression.sh
npm test
```

- `build27/qa27.cjs`: All checks PASS (zero errors, 40/54 real Fallout 2 ZIP archive extraction & active-RMS verification).
- Regressions against `Last_Draw_27.html`: Build 26 (`qa26.cjs`), Build 25 (`qa25.cjs`), Build 22 (`qa.cjs`), and repository `npm test` (144/144) all PASS with zero errors.

[Yard (no player red hex)](proof/yard_no_hex.png) · [Red hex cursor](proof/yard_hex_cursor.png) · [Gold arrow on target](proof/cursor_move_target.png) · [Attack reticle](proof/cursor_attack_reticle.png) · [Inventory cursors](proof/inventory_cursor.png)
