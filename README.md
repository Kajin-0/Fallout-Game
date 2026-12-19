# Last Draw · Pump Station 07 & Servants of the Gate

## Modular Story Foundation · Servants of the Gate (Act I Vertical Slice)

[`servants/index.html`](servants/index.html) unpacks the complete **Build 37** Fallout 2 engine (identical classic HUD, **zero HUD additions**, all 3D sprites, 47-cue audio loader) into a clean, modular multi-zone structure ready for expanding the full **2274 Vault City** storyline:

- **2 Isometric Vault City Plates (`1672 × 941`)**: *Servant Processing & The Stacks Gate* (`vc_processing_gate.webp`) and *Servant Processing Annex & Maintenance Corridor* (`vc_processing_annex.webp`).
- **Clean Data-Driven Content (`servants/data/`)**: Separate editable modules for `items.js` (Papers & custom SVG icons), `zones.js` (multi-zone hex polygons & doors), `npcs.js` (placeholder 3D cast), and `dialogs.js` (origin choice, Vault 13 suit visibility reactions, Connar's Locker, Annex Raid Ledger & Gecko Conduit quests, and Pip-Boy status).
- **Pump Station 07 Preserved Untouched**: [`Last_Draw_37.html`](Last_Draw_37.html) and all 144 repo tests remain 100% intact.

[Servants of the Gate guide](servants/README.md) · [Vault City Gate](servants/proof/01_vault_city_gate.png) · [Papers in Inventory](servants/proof/02_inventory_papers.png) · [Processing Annex](servants/proof/04_processing_annex.png) · [Pip-Boy 2000](servants/proof/05_pipboy_act1.png)

## Latest standalone Pump Station 07 build · Build 37

[Last_Draw_37.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_37.html) adds 6 classic Fallout 2 animation and interface refinements on top of Build 36 (zero copyrighted audio in Git):

- **Zero Red Hex Under Player & Persistent Cursor**: Never draws a red hexagon underneath `player.cell` while keeping the cursor alive across movement, looting, and closing modals.
- **3D Corpse Pickup & Stimpak Use Animations**: Looting the dead Radscorpion or picking up ground drops plays the 9-frame 3D crouch-pickup animation (`400–408`); using a Stimpak outside Inventory plays the 11-frame 3D Use animation (`409–419`, in or out of combat) with `+HP` on contact.
- **Enemy-Turn Wait Watch Cursor & Toggle Hotkeys**: Shows Fallout 2's brass watch Wait cursor during the enemy turn, and `I` / `C` / `P` / `L` / `S` now toggle their respective screens open and closed.

[Build 37 report & checks](build37/REPORT.md)

## Build 36

[Last_Draw_36.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_36.html) brings movement, the red hex cursor, and combat AP draining directly in line with classic Fallout 2 (`fallout2-ce`, zero copyrighted audio in Git):

- **Out-of-Bounds Clicks Walk to the Boundary (Free-Roam & Combat)**: Clicking past walls, fences, or yard borders walks straight toward the click and stops cleanly at the playable boundary (clamped to remaining AP during combat).
- **Step-by-Step Right-to-Left AP Depletion**: Combat movement now ticks green AP bulbs down one hex at a time from right to left across fixed 10-socket HUD bulbs instead of vanishing upfront.
- **Persistent Red Hexagon Cursor**: Clicking the red hex cursor no longer hides it — the red hexagon stays visible under your pointer through clicks, walking, and arrival.

[Build 36 report & checks](build36/REPORT.md)

## Build 35

[Last_Draw_35.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_35.html) adds a 5-point classic Fallout 2 (`fallout2-ce`) authenticity polish pass on top of Build 34 while preserving the 204-frame 3D Radscorpion, clean unarmed combat button, default floating hit indicators, and 47-cue audio (zero copyrighted audio in Git):

- **Instant AC Odometer Roll & Darkened AP Bulbs (`combat.cc`, `interface.cc`)**: Leftover AP immediately rolls the mechanical AC odometer up on `End Turn` and back down on your next turn; AP LEDs stay cleanly dark out of combat with `300 ms` shutter sync.
- **Classic Muscle-Memory Hotkeys (`game.cc`)**: Added `N` (cycle weapon mode), `P` (Pip-Boy), `O` (Options), `F4`/`F5` (Save/Load), and `1`–`8` Skilldex shortcuts (`1` Sneak, `2` Lockpick, `3` Steal, `5`–`8`), documented in `F1`.
- **Classic Black Isle Phrasing & Examine (`combat.cc`, `proto.msg`)**: Standardized `"Out of ammo."`, `"Not enough Action Points."`, `"Radscorpion was killed."`, and `"It/He/She is uninjured."` Examine descriptions.

[Build 35 report & checks](build35/REPORT.md)

## Build 34

[Last_Draw_34.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_34.html) refines Build 33's 3D Radscorpion build based on player HUD feedback (zero copyrighted audio in Git):

- **Clean Unarmed Combat Button**: Removed the Build 32 unarmed fist/boot SVG icons from `#slot.unarmed` so Punch/Kick modes display clean, centered Fallout 2 brass text (`PUNCH`, `STRONG PUNCH`, `KICK`, etc.) while preserving the 10mm Pistol vertical 12-segment ammo gauge and red Aimed crosshair.
- **Floating Hit Indicators On by Default**: Restored overhead floating damage/hit amounts (`−14`, `CRIT −26!`, `MISS`, `KNOCKBACK!`, `+XP`) outside the narration text box by default (with the optional toggle preserved in `Esc → Field menu`).

[Build 34 report & checks](build34/REPORT.md) · [Clean unarmed slot & floating damage](build34/proof/unarmed_and_floaters.png) · [10mm ammo bar preserved](build34/proof/pistol_preserved.png)

## Build 33

[Last_Draw_33.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_33.html) replaces Build 31's 2D Adult Radscorpion sprite atlas with the project's **3D Radscorpion Blender model** posed, deformed, and Cycles-rendered across all **204 Fallout 2 Adult Radscorpion frames** (keeping every Build 32 classic HUD, math, trait, and 47-cue audio improvement — zero copyrighted audio in Git):

- **Full 204-Frame 3D Radscorpion Atlas (`build33/art/adult.webp`)**: Matches all 6 isometric directions (`NE`, `E`, `SE`, `SW`, `W`, `NW`) across `walk` (6×8), `strike` (6×11 whip-sting lunge), `hit` (6×6 rear-up recoil), `dodge` (6×5 crouch/claw advance), `back` (6×1 inverted carapace), `pool` (6×1 inverted in 3D crimson blood pool), `fall` (1×8 rollover collapse), and `bleed` (1×4 progressive 3D blood spread).
- **Exact Ground Registration & Live Sting Contact**: Uniform `0.98×` scale matching the 3D Vault Suit, Metal Armor, and T-51b Power Armor (`158 × 119 px` East, `158 × 117 px` West), with exact 3D-projected stinger tip anchors (`stingPoint31`) and preserved Build 31 death-hex remains.

[Build 33 report & checks](build33/REPORT.md) · [3D player scale](build33/proof/scale.webp) · [Live 3D combat](build33/proof/combat.webp) · [250 ms sting contact](build33/proof/contact.webp)

## Build 32

[Last_Draw_32.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_32.html) builds on Codex's Build 31 adult radscorpion sprites with a deep classic Fallout 2 authenticity pass (`alexbatalov/fallout2-ce`, zero copyrighted audio in Git):

- **Classic HUD & Weapon Box (`interface.cc`)**: Added a vertical 12-segment green/amber/red ammo gauge bar for the 10mm Pistol, a red Fallout 2 Aimed Shot reticle, and clenched Punch/Kick brass silhouettes; removed floating combat numbers & golden spark streaks (with an opt-in menu toggle), hid exact enemy HP on the combat shutter (`Round N`), removed non-Fallout-2 `CRITICAL`/`CRIPPLED` HUD pills, and aligned `<= 50%` yellow / `<= 25%` red HP odometer thresholds.
- **Exact Fallout 2 Math & Traits (`combat.cc`, `item.cc`)**: Fixed `Finesse` (`+30%` target DR, bypassed on armor-piercing crits), ranged-only `Fast Shot`, classic `PRO_ITEM` `10mm JHP` (`2×`, `+25%` DR) vs `10mm AP` (`0.5×`, `−25%` DR) vs Adult Radscorpion `20%` DR, and classic critical-hit log prose.
- **47 Official Fallout 2 Audio Cues (43 Core + 4 Sidecar)**: Plays `IACCUXX1` on Action Drop-Down Bar open, `WRH1XXX1` on Inventory Load/Unload/ammo-swap, `MASCRPZQ`/`MASCP2ZQ` on Radscorpion claw/sting hits, subtle `ANIM_STAND` idle fidgets (`HMXXXXAA` / distant `MASCRPAA`), and alternating `WIND1` + `WIND2` desert wind.

[Build 32 report & checks](build32/REPORT.md) · [10mm ammo bar & Aim reticle](build32/proof/hud_pistol_ammo.png) · [Classic combat HUD](build32/proof/hud_combat_classic.png)

## Build 31

[Last_Draw_31.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_31.html) adds the adult radscorpion’s six-direction move set, registered ground contact, and persistent remains.

[Animation preview](build31/proof/six-views.webp) · [Player scale](build31/proof/scale.webp) · [Build 31 report](build31/REPORT.md)

## Build 30

[Last_Draw_30.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_30.html) refines Build 29 directly against `alexbatalov/fallout2-ce` (keeping instant Take All, unified Fallout 2 cursors, clean hexes, and drop-anywhere `.zip`/WAV loading — zero copyrighted audio in Git):

- **Silent Walking & Ground Clicks (`animation.cc`)**: Removed player walking/running footsteps across all outfits (classic Fallout 2 has no walk sound; `HMXXXXAA` is idle fidget) and silenced ground hex movement clicks.
- **Classic Fallout 2 Encumbrance (`interface.cc` / `animation.cc`)**: Removed the non-Fallout-2 `OVERLOADED` HUD pill, kept red `Total Wt` inside Inventory, and log `"You are overloaded."` silently in the message monitor only when trying to run while encumbered.
- **Combat Timing Polish (`actions.cc`, 43 / 54 Cues)**: Offset `HMXXXXAR` kick swing (`+0.12 s`) so its whip peak hits right into boot contact, tightened `MASCRPAO` injured cries to `+15 ms` on impact, and wired `MASCP2AN` Radscorpion dodge skitters at `wind - 0.145 s` on missed melee swings.

[Build 30 report & checks](build30/REPORT.md)

## Build 29

[Last_Draw_29.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_29.html) builds on Build 28 (keeping instant Take All + 250 ms hold and all Build 27 cursor/hex/timing polish) with seamless Fallout 2 audio (**43 / 54** ear-verified official cues, zero copyrighted audio in Git):

- **Drop-Anywhere SFX Loader**: Drag and drop your Fallout 2 `.zip` packs (`Weapons.zip`, `Humans.zip`, `Radscorpion.zip`, `Interface.zip`) or WAV folders anywhere onto the game window (or use `Esc` → **Sound effects**) to activate all 43 official cues immediately.
- **Ear-Verified Cue Fixes & Footsteps**: Fixed swapped `denied` (`IISXXXX1`) / `select` (`BUTIN3`), mapped `levelUp` (`IACCUXX1`), `reel` (`BUTIN1`), and `bootStep` (`HMXXXXAA` gravel footsteps with anti-overlap stride & clean stop), muted synthetic `miss` bleed over real `HMXXXXAQ`/`HMXXXXAR` swings, and added parallel `OfflineAudioContext` boot pre-decoding for local private bakes.

[Build 29 report & checks](build29/REPORT.md)

## Build 28

[Last_Draw_28.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_28.html) keeps Build 27's audio, cursor and combat changes. Take All now transfers every stack together, redraws both inventories immediately and closes after 250 ms. Import your sound archives through Esc → Sound effects.

## Build 27

[Last_Draw_27.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_27.html) builds on Build 26 with authentic Fallout 2 sound mixing, animation timing, unified custom Fallout 2 cursors, and clean hex rendering (zero copyrighted audio committed to Git; load local Fallout 2 SFX folders or `.zip` packs via `Esc` → **Sound effects**):

- **Unified Fallout 2 Cursors & Clean Hexes**: Removed the permanent red hexagon under the courier (red hex is cursor-only) and replaced every native browser cursor leak across the yard, enemies, edge-scroll zones, HUD, message monitor, Inventory, Loot, and dialogs with Fallout 2 cursors.
- **Fallout 2 Audio Mix & Dry Bus**: Bypassed the `132 ms` concrete delay for UI cues and official Fallout 2 WAVs, added active-RMS loudness leveling + true digital-zero silence trimming, removed `WH41FXX1` flesh-stab clutter over 10mm pistol shots (`WAH1XXX1` + `MASCRPAO`), wired station doors to `WINDDOOR`, and leveled outdoor desert wind (`WIND1`).
- **Combat & Animation Synchronization**: Aligned kick swings (`t = 0`), immediate Radscorpion death collapse & `MASCRPBA` cry on killing contact (with single `ICIBCXX1` shutter close), dodge SFX onset (`wind - 0.125 s`), anti-overlap `scuttle` stride (`0.31 s`/hex), `claw`/`sting` windups, immediate pistol hit-flinch, `0.52 s` combat reload lock, turn handoff beats (`ICOMBAT1`/`ICOMBAT2`), `1.12 s` defeat collapse, `0.30 s` combat shutter, and Sneak-Run rules (`fallout2-ce` `animation.cc`).

[Build 27 report & checks](build27/REPORT.md) · [Yard (no player hex)](build27/proof/yard_no_hex.png) · [Gold arrow cursor](build27/proof/cursor_move_target.png) · [Attack reticle](build27/proof/cursor_attack_reticle.png)

## Build 26

[Last_Draw_26.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_26.html) includes free camera scrolling, supply drum interactions, fixed corpse facing, visible Take All transfers, an inventory coin stack and revised pistol timing. The Build 25 sound importer is preserved.

[Checks and controls](build26/REPORT.md) · [Drum contact across six outfits](build26/proof/alignment.png) · [Loot transfer](build26/proof/received.png)

## Build 25 (Ear-Verified Fallout 2 SFX Stem Alignment)

[Download Last_Draw_25.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_25.html) and open the file offline. Built cleanly on top of Build 24 (preserving the 10mm JHP, 10mm AP, and NCR dollar UI art plus all save fields), aligning every `EffectBank` stem to the verified official Fallout 2 audio layout (**40 / 54 events** auto-mapped from local `Interface`, `Humans`, `Radscorpion`, and `Weapons` folders or `.zip` packs via `Esc` → **Sound effects** — zero copyrighted audio committed to Git):

- **Corrected 10mm Pistol Family (`H`)**: `WAH1XXX1` fire, `WRH1XXX1` reload, `WOH1XXX1` empty dry-fire click, `WH41FXX1` bullet impact, `WOA1XXX1` jam, plus separate `HMXXXXHC` draw and `HMXXXXHD` holster cues.
- **Complete Radscorpion Cue Set (7/7)**: `MASCRPAA` scuttle, `MASCRPAQ` claw, `MASCP2AQ` sting, `MASCRPAO` injured cry, `MASCRPYA` knockback slam, `MASCRPCJ` prone stand-up, and `MASCRPBA` death.
- **World, Deflection & Ambient**: `WHA1MXX1` armor deflection, `WINNER` barter coins, `WINDDOOR` blast door, and 20s ambient clip support so `WIND1` wasteland desert wind loops outdoors, with full `0.85` peak headroom for imported gunshots and hits.

[Build 25 report & verification](build25/REPORT.md)

## Build 24

[Last_Draw_24.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_24.html) opens offline. The inventory, loot screen and trade table now use the supplied artwork for 10mm JHP, 10mm AP and NCR dollars. Existing balances and the Build 23 audio importer carry over.

[Verification](build24/REPORT.md) · [Inventory](build24/proof/inventory.png) · [Loot](build24/proof/loot.png) · [Barter](build24/proof/barter.png)

## Build 23 (Fallout 2 Combat Audio Overhaul + Official `.zip` SFX Importer)

[Download Last_Draw_23.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_23.html) and open the file offline. Built cleanly on top of Build 22 (Vault 13 roundhouse kicks across all 6 outfits, two-column loot screen, Steal **3**, fullscreen **F**) with:

- **Rebuilt Fallout 2 Combat Audio**: Punchy **Colt 6520 10mm Pistol** bark (`pistol18`) cleanly separated from ballistic impact (`bulletHit`, no melee thud layered on gunshots), unmistakable accelerating **punch & kick swings** + heavy hits, and the **Radscorpion injured cry** (`foeHit` / `MASCRPAO`) on every non-lethal hit.
- **One-Step Official Fallout 2 `.zip` / Folder Importer (50 Events)**: Open `Esc` → **Sound effects** (or **Music tracks**) and pick unzipped Fallout 2 folders **or** Spriters Resource `.zip` packs (`Weapons.zip`, `Humans.zip`, `Radscorpion.zip`, `Interface.zip`) directly — auto-extracts in the browser and maps exact `fallout2-ce` stems (`WA41XXX1`, `WR41XXX1`, `WO41XXX1`, `WH41FXX1`, `HMXXXXAD`, `HMXXXXAQ/ZQ`, `HMXXXXAR/ZR`, `MASCRPAO/PAP`) into local IndexedDB storage.

[Build 23 report & verification](build23/REPORT.md) · [Sound effects `.zip` importer](build23/proof/sfx-dialog23.png)

## Build 22

[Download Last_Draw_22.html](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_22.html) and open the file offline. Press **F** for fullscreen, **3** for Steal, or search the supply drums and the dead radscorpion for the two-column loot screen. All six player outfits use the Vault 13 roundhouse motion.

[Build 22 controls and verification](build22/REPORT.md) · [Loot screen](build22/proof/supply.png) · [Roundhouse comparison](build22/proof/kicks.png)

## Build 21 (Authentic Fallout 2 Edition)

Open [`Last_Draw_21.html`](Last_Draw_21.html) directly in any modern browser (fully offline standalone build, no server or install required).

Build 21 combines **Codex’s Build 20** art/motion upgrade (all-outfit kneeling **Pickup** and **Use** animations, fitted Leather/Combat/Metal armor silhouettes, loose yard Stimpak, clean unarmed action panel) with **authentic Fallout 2 systems cross-checked against `alexbatalov/fallout2-ce`**:

- **Six Wearable Outfits, Pickup/Use Motion & 10mm Pistol**: Vault Jumpsuit, Leather Jacket, Leather Armor, Spiked Metal Armor (`PID 2`, all 6 DT/DR pairs), Combat Armor, and Silver T-51b Power Armor — with drag-and-drop Inventory, live AC exit ticker, **Pickup/Use** yard animations, and **10mm Pistol** low/high aimed fire + projected muzzle flashes (no non-Fallout-2 tracers or shell casings).
- **Authentic `fallout2-ce` Ranged Combat & Ammo**: Exact `attackDetermineToHit` math (`Small Guns`, `2 × (PE − 2)` distance scaling, `−10%` per critter in line of fire, `Min ST 3`, full ranged aimed-shot penalties), swappable **10mm JHP** vs **10mm AP** rounds, firearm critical failures (magazine dump jam `DAM_LOSE_AMMO` & turn-ending misfire `DAM_LOSE_TURN`), metallic empty dry-fire click, 5-tier Examine health descriptions, armor-absorption feedback, player crippled limbs (curable via **Doctor** or **Nurse Ceniceros**), and `OBJECT_TRANS_GLASS` **Sneak** translucency.
- **Real Pip-Boy 2000 (`L` / `PIP`) & Wasteland Clock**: Green-CRT Pip-Boy with live `JULY 25, 2241` date/time clock, **Status** quests, **Automaps**, **Archives / Holodisks**, **Alarm Clock / Rest** (`EN / 3` Healing Rate every 3 hours), and subtle time-of-day atmospheric yard tint.
- **Save / Load Slots (`F6` / `F7`), Barter, Split Loot & Ground Drops**: 6 persistent `localStorage` Save/Load slots with live thumbnails + instant `F6`/`F7` Quick Save/Load, split-table **Barter** with Ma Tibbett & Nurse Ceniceros (Bottle Caps + Barter skill pricing), split **Loot Window** for the Supply Drums, and Inventory **Drop** placing pickable gear on the yard.
- **XP, Level-Up, Classic Traits, Interactive Drifter (`Dusty`) & `F1` Help**: Real XP awards & level-up skill points, up to 2 classic **Traits** (*Fast Shot*, *Heavy Handed*, *Small Frame*, *Finesse*, *One Hander*, *Bloody Mess*), real red **Encumbrance** (`OVERLOADED` disables running), interactive Peasant drifter (**Dusty**), **`F1` Control Blueprint** overlay, subtle wasteland ambient soundscape, and the **Fallout 2 SFX & Music folder auto-mapper** (`Esc` → Sound effects / Music tracks).

See [`build21/CONTROLS.md`](build21/CONTROLS.md), [`build21/REPORT.md`](build21/REPORT.md), and [`build21/proof/`](build21/proof) for full controls, QA results, and screenshots.

---

## Earlier Modular Web Source (v0.9.0 · Proof of Life)

At 05:40, a man died wearing your number. At 06:00, you got the job. Open **LOG → Read your death notice** and talk to Mara Voss. Dry Lake paid for the last tank of water. Mercy Clinic has twelve patients and a cracked cistern. Neither can wait for the claims rider.

**Version 0.9.0 · Proof of Life** adds a playable second decision to the station shift. Dispatch the water, then choose **Meet the claims rider**. Three water outcomes combine with three insurance filings. Two filings are always available. A service tag or 55% Speech unlocks the third. [Campaign brief and implementation prompt](docs/campaign-v9.md) contains spoilers.

## Play

Testing and packaging use Node.js 22 or later with npm. The local server uses Python 3. No package installation is required.

```sh
npm test
npm run build
npm start
```

Play [locally](http://127.0.0.1:8077/) or open `release/Last_Draw_v9.html` offline after building. Reload to start a new shift. Local storage remembers discovered water outcomes and the latest claims checkpoint. Open LOG to resume the interview or review the last filing. Position, combat and inventory reset on reload.

For static hosting, run `npm run build:web` and serve the generated `out/` directory. Both `index.html` and `play-090.html` load a single script and stylesheet from the same content-addressed directory as the images and music. The older `play-080.html` and `play-071.html` bookmarks also open the current release.

| Action | Control |
| --- | --- |
| Walk or interact | Click or tap a destination, person or object |
| Inspect | Hover for a hint or right-click to examine |
| Pan a narrow view | Drag the yard horizontally |
| Toggle the grid | MAP or G |
| Read the objective and log | Green monitor, LOG or L |
| Open inventory | INV or I |
| Switch hands | Round arrow button, B or Q |
| Use the active hand | Center panel or U |
| Open the character record | CHAR or C |
| Preview movement, change size or choose a preset | CHAR → Style |
| Assign or preview local audio clips | OPT → Sound effects |
| Toggle audio | Speaker button or M |
| Open options or go back | OPT or Escape |
| Choose a response | Click, tap or press 1–4 |

## Character

Press **C** to inspect the courier. Select an attribute, condition, statistic or skill to see its illustrated card. On phones, switch between **Character** and **Skills**. The portrait turns through all six directions.

Select a skill and use **+** or **−** on the panel or keyboard. White rows are tagged. **Done** commits the draft for this shift. **Cancel** or Escape discards it. **Print** downloads the displayed record as `Courier.txt`. Combat locks training. The **Style** scale setting is a display preference and takes effect immediately.

The starting courier has 15 points. Training Unarmed changes hit chances and can unlock techniques. Tagged Speech starts at 45%. Five points take it to 55% for the inquiry. Commit training before dispatch. Additional perks, leveling and a reputation simulation remain future work. **Style → View outfits** shows five still studies with three reverse views. The courier keeps the same animated suit in the yard.

## Inventory

Select a stack and choose **Equip 1** or **Equip 2**, or drag it to either hand. Drag it back to the pack or press **×** to unequip. Empty slots stay blank. **Item 1** gives punches and **Item 2** gives kicks.

Select the portrait for stats, the T-51b helmet to inspect the equipped suit or the dial to switch hands. Press **Done** to return.

## Radscorpion combat

Entering combat preserves the standing pose and heading. An attack from one of the three rear hexes uses the rear hit clip. A miss plays a dodge. Combat starts within **five walkable hexes** of the radscorpion or when you press **A**. You act first with **10 AP**. The radscorpion has **36 HP** and stays hostile even if you retreat. **End Combat** stays disabled while it lives.

| Action | Control |
| --- | --- |
| Toggle crosshair and movement preview | Right-click open ground with an empty hand active |
| Approach and strike | Click the scorpion with an empty hand active and enough AP for both actions |
| Cycle techniques and aimed modes | Right-click the center panel or press D |
| Pick one of eight body parts | Right-click the foe during combat or click it in aimed mode. Select a location or press 1–8. |
| Pass the turn | End Turn or Space. Each unused AP adds 1 armor class during the enemy turn. |
| Search after victory | Click or tap the remains, then drag the tail into the pack or choose Take all |

The default level 5 courier spends 3 AP on Strong Punch or Jab and 4 AP on Strong Kick. Aiming adds 1 AP. Walking costs 1 AP per hex. Healing from the active hand costs 2 AP. Opening inventory costs 4 AP and covers rearranging gear and healing inside it. Swapping hands is free.

Combat ends automatically on victory. **Retry fight** after defeat restores your starting positions, health and supplies.

## Art and development

**CHAR → Style** previews the current armor. Pick a motion, turn with the arrow keys, or pause to inspect a pose. The same clip selector draws the player in the yard.

The [new sheets and studies](references/actors/v9) supply 48 walking poses, 36 rear reactions, 48 scorpion steps and eight outfit views. The [armor importer](rig/import-v9.cjs) retains 240 poses from the [v8 sources](references/actors/v8) across six 54-frame atlases. The [scorpion](rig/scorpion-v9.cjs) and [outfit](rig/skins-v9.cjs) importers have separate manifests. The earlier defeat pose remains in use. Optional asset builds use Node.js 22+ with sharp 0.35.6. No importer runs on game startup.

- [Original green display font](docs/typography-v9.md) and [local effects, event aliases and storage](docs/audio-v9.md)
- [Earlier motion notes](docs/motion-v8.md) and [seeded v9 motion replay](tools/motion-demo.cjs)

For the older rig and pose studies, run `node tools/pose-review.cjs` to build the **v7 archive**. The [Blender model](rig/Courier.blend) and [v7 atlases](rig/v7) remain available for comparison.

- [Character production plan and measured timing](docs/character-pipeline.md), [pose audit](rig/audit-motion.cjs) and [local timing inspector](tools/clip-timing.cjs)
- [Character calculations and sources](docs/stats-v7.md) and [v8 sound design](docs/audio-v8.md)
- [Illustration prompts](references/cards/prompts.json) and [armor reference prompts](rig/masters/prompts.json)
- [Sprite workflow](docs/SPRITES.md) and [archived v7 motion reel](rig/Courier_motion.mp4)
- [Combat and HUD reference](docs/reference-v6.md) and [art notes and prompts](docs/ART.md)
- [Playable files](dist), [automated tests](test) and [offline packager](tools/build.cjs)

## Credits

The repository includes [art and font licenses](dist/art), the supplied [Gold Slouch (Redding) MP3](dist/audio/gold-slouch.mp3) and [reference material](references). Audio starts after player interaction.

Last Draw is an unofficial fan prototype with an original station, quest and sound effects. Fallout names, imagery, music and other third-party material belong to their respective rights holders. This project is unaffiliated with the official games.
