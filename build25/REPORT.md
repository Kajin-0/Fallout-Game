# Last Draw — Build 25 Report (Ear-Verified Fallout 2 SFX Stem Alignment)

Build 25 builds cleanly on top of **Build 24** (`c99bcb4` — preserving the new 10mm JHP, 10mm AP, and NCR coin UI art plus all save fields byte-for-byte) to align every `EffectBank` stem with the verified official Fallout 2 audio archives and raise auto-mapped coverage from **29/50** to **40/54 events**. This public release contains **zero** embedded third-party SFX audio; players import their own local Fallout 2 WAV folders or `.zip` packs via `Esc` → **Sound effects**.

## Artifact
- **Standalone offline build**: `Last_Draw_25.html` (`76,341,993` bytes)
- **SHA-256**: `d82f0b6710a927780ec35096fa83ac20387a976d9914618651b7fffc944a7f99`

## Key Fixes & Improvements
1. **Corrected 10mm Pistol Weapon Sound Family (`H`, not `G`/`J`)**:
   - `pistol18` ← `WAH1XXX1` (authentic 10mm pistol gunshot; `WAG1XXX1` was the heavy rifle/shotgun blast and `WAJ1XXX1` was laser).
   - `reload18` ← `WRH1XXX1` (authentic 10mm magazine + slide rack).
   - `dryFire` ← `WOH1XXX1` (authentic 10mm empty dry-fire click).
   - `jam` ← `WOA1XXX1` (distinct metallic misfire click).
   - `bulletHit` ← `WH41FXX1` (flesh ballistic impact).
2. **Separate Pistol Draw & Holster Cues (`art.cc` `_art_get_code`)**:
   - `draw18` ← `HMXXXXHC` (pistol draw) and new `holster18` ← `HMXXXXHD` (pistol holster), wired cleanly into `transition18` and `step20` (with fallback to `draw18`).
3. **Complete Radscorpion Cue Set (7/7)**:
   - `scuttle` ← `MASCRPAA`, `claw` ← `MASCRPAQ`, `sting` ← `MASCP2AQ`, `foeHit` (injured cry) ← `MASCRPAO`, `knockback` ← `MASCRPYA`, new `foeStand` (prone stand-up) ← `MASCRPCJ`, `death` ← `MASCRPBA`.
4. **World, Deflection, Barter & Official Wasteland Wind Ambient**:
   - `armorClang` ← `WHA1MXX1`, `capClink` ← `WINNER`, `door` ← `WINDDOOR`, `windAmb` ← `WIND1`.
   - Raised `EffectBank` duration limit from `5s` → `20s` so 13.7-second official desert wind (`WIND1.wav`) imports cleanly and loops via `Ambient21` outdoors.
   - Raised `EffectBank.load` peak normalization ceiling from `0.55` → `0.85` so official gunshots and melee hits retain full impact headroom.

## Verification (`qa25.cjs`)
- All 21 `<script>` blocks parse cleanly; zero private audio embedded; all Build 24 frame banks preserved byte-for-byte.
- All 54 `EffectBank` events pass zero-collision alias verification.
- Separate `draw18`, `holster18`, and `foeStand` playback + Build 24 inventory art and Quick Save/Load verified.
- Live 4-archive test against the local private Fallout 2 ZIPs extracted **537/537 WAVs** and auto-mapped & played **40/54 events** in offline Chromium with 0 errors.
