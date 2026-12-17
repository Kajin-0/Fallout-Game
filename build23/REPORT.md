# Last Draw — Build 23 Report (Authentic Fallout 2 Combat Audio & Official `.zip` Pack Importer)

Build 23 overhauls combat sound playback, procedural PCM combat synthesis, and official Fallout 2 sound pack importing cleanly on top of **Build 22** (`398f9f69a565085cef81f0843f545999e89d85ab2eb8a00ffb0a968777f46fbe` — preserving the retargeted Vault 13 roundhouse kicks across all 6 outfits, two-column loot HUD, Steal `3`, and widescreen `F` mode byte-for-byte).

## Artifact
- **Standalone offline build**: `Last_Draw_23.html` (`75,589,075` bytes)
- **SHA-256**: `198fe2848999d9055277ced34405ece49b0b0292f5303397f8440d464d8da1ff`

## Audio Bugs Fixed & Upgrades
1. **Separated 10mm Pistol Gunshot from Melee Audio**:
   - Fixed a playback bug in `makeImpact()` that layered a blunt melee `impact`/`miss` sound on the exact same millisecond as `pistol18`.
   - Pistol shots now fire a clean, high-headroom **Colt 6520 10mm bark** (`pistol18`, peak `0.94`: supersonic crack + mid-bass gunpowder bark + mechanical slide snap + concrete slap-back tail), followed by a crisp ballistic impact (`bulletHit` at `+42 ms`) on hits only — never a melee thud or whoosh on misses.
2. **Added Missing Radscorpion Injured Cry (`foeHit` → `MASCRPAO` / `MASCRPAP`)**:
   - Every non-lethal hit on the Radscorpion (from 10mm pistol, punch, or kick) now triggers an arthropod injured hiss/shriek (`foeHit`) ~54–74 ms after impact; lethal blows cleanly play `death` (`MASCRPBA`) instead.
3. **Punch & Kick Swings + Visceral Hits**:
   - Rebuilt `punch` (`HMXXXXAQ`) and `kick` (`HMXXXXAR`) with unmistakable accelerating air-slice whooshes (removing distracting mechanical clutter).
   - Rebuilt `impact` (`HMXXXXZQ`), `kickImpact` (`HMXXXXZR`), and `critical` with heavier sub-thump + chitin/bone crunch, and raised SFX bus headroom (`0.75 → 0.88`).
4. **Exact `fallout2-ce` `game_sound.cc` Sound Stems (50 Events, Zero Collisions)**:
   - Corrected weapon stem order to match `sfxBuildWeaponName` (`WA41XXX1` fire, `WR41XXX1` reload, `WO41XXX1` empty dry-fire click, `WH41FXX1` bullet hit, `HMXXXXAD` draw/holster, `MASCRPAO`/`MASCRPAP` Radscorpion injured).
5. **Direct In-Browser `.zip` Import for Official Fallout 2 Sound Packs**:
   - `Esc` → **Sound effects** (`Choose files / .zip…`) and **Music tracks** now unpack `.zip` archives directly in the browser (zero dependencies, supports both stored & deflated entries) — so Spriters Resource downloads (`Weapons.zip`, `Humans.zip`, `Radscorpion.zip`, `Interface.zip`) auto-map and persist to IndexedDB in one step without unzipping.

## Verification (`qa23.cjs`)
- All 21 `<script>` blocks parse cleanly; all Build 22 frame banks (including Vault roundhouse kicks) preserved byte-for-byte.
- Verified finite, click-free, high-impact PCM buffers (`pistol18` peak `0.94`, `kickImpact` `0.95`, `foeHit` `0.879`).
- Verified combat cue timing separation (pistol hit/miss, punch/kick swing+hit+`foeHit`, lethal `death` cutoff).
- Verified 50-event `EffectBank` zero-collision mapping & real in-browser `.zip` deflate/store extraction auto-mapping all 9 test WAV stems cleanly.
- Verified offline Chromium with 0 script errors and 0 external requests.
