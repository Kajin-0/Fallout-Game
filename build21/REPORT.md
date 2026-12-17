# Last Draw — Build 21 Report (Authentic Fallout 2 Edition)

Build 21 layers authentic **Fallout 2** systems (cross-checked directly against `alexbatalov/fallout2-ce`) cleanly on top of **Build 20** (Codex's 6-outfit Pickup/Use animations, fitted Leather/Combat/Metal proportions, loose yard Stimpak, clean unarmed action panel, plus the Build 18/19/20 HUD & Fallout 2 SFX/Music auto-mapper).

## Artifact
- **Standalone offline build**: `Last_Draw_21.html` (`76,289,641` bytes)
- **SHA-256**: `1c6674d94e296a15d922da0a4c349b20cad14e31acc352f9cab36501d4344890`
- **Base**: Built cleanly on top of `../lastdraw-20/Last_Draw_20.html` (`2ebb38aa216b7af3c7685b8409662f674b42d709c1117c41c395d13b5d551d07`) with every Build 20 frame bank preserved byte-for-byte.

## What Was Added & Fixed in Build 21
1. **Quick Fixes & Consistency**
   - Updated stale Character Sheet descriptions (`Sneak`, `Lockpick`, `Repair`, `Carry Weight`, `Poison Resistance`, `Sequence`, `Healing Rate`).
   - Standardized item cards (`10mm pistol` Min ST 3 / Value 250, `10mm JHP` / `10mm AP`, all 6 armors) and unscoped `.inv-metal.lootArt` so Metal Armor's icon renders everywhere (Inventory, Barter, Loot, Ground Drops).
   - Real Fallout 2 **Encumbrance** (`critterIsEncumbered`): red `.weight16.over21` readout when carrying `> Carry Weight`, `OVERLOADED` HUD pill, and running disabled while overloaded.
   - Cleaned duplicate help copy in `Options`.
2. **Authentic `fallout2-ce` Ranged Combat, Ammo & Examine** (zero non-Fallout-2 tracers/casings/sparks)
   - Exact `combat.cc` `attackDetermineToHit` ranged math (`Small Guns`, `2 × (PE − 2)` distance scaling, `−10%` per critter in line of fire, `Min ST 3`, full ranged hit-location penalties, multi-hex `+15`).
   - **10mm JHP** vs **10mm AP** ammo with live drag-drop ammo swapping in Inventory and distinct steel-tip AP icon.
   - Firearm critical failures (`_cf_table` row 2: magazine dump jam `DAM_LOSE_AMMO` & turn-ending misfire `DAM_LOSE_TURN`) and metallic empty-mag dry-fire click (`dryFire`).
   - Classic 5-tier Fallout 2 **Examine** health descriptions (*unhurt*, *slightly wounded*, *wounded*, *severely wounded*, *almost dead*, *dead*).
   - Armor-absorption feedback (*"Your armor absorbs the blow."* + `armorClang`), player crippled limbs (`arm` `−20%` hit / `leg` `2 AP/hex` + `CRIPPLED` pill + red Character Sheet conditions, curable via Doctor or Nurse Ceniceros), and Fallout 2 `OBJECT_TRANS_GLASS` Sneak translucency + `+6` Sequence ambush bonus.
3. **Real Pip-Boy 2000 (`L` / `PIP`) & Wasteland Clock**
   - Green-CRT **Pip-Boy 2000** with live `JULY 25, 2241` date/time clock and 4 tabs: **Status** (active vs completed quests), **Automaps**, **Archives** (Death Notice, Station Manual, 6-Bar Holodisk), and **Rest / Alarm Clock** (`10 min` to `Until Healed`, using real `EN / 3` Healing Rate every 3 hours and blocked within the 5-hex aggro boundary).
   - Subtle time-of-day atmospheric lighting overlay (`#sky21`) tied to the Pip-Boy clock.
4. **Save / Load Slots (`F6` / `F7`), Barter, Split Loot & Ground Drops**
   - 6 persistent `localStorage` Save/Load slots with live miniature canvas thumbnails, wasteland date/time, level, HP, plus instant `F6` Quick Save / `F7` Quick Load.
   - Classic split-table **Barter** interface with **Ma Tibbett** and **Nurse Ceniceros** (Bottle Caps + Barter skill price scaling).
   - Split **Loot Window** for the **Supply Drums** (including `12 × 10mm AP` rounds) and Inventory **Drop** placing pickable gear onto the yard (retrieved with Codex's kneel Pickup animation).
5. **XP & Level-Up, Classic Traits, Interactive Peasant (`Dusty`), `F1` Help & Ambient Audio**
   - Real XP awards (`+110 XP` Radscorpion, `+25–50 XP` skills/pump) with automatic level-up (`+5 + 2×IN` skill points, `+HP`, `LEVEL UP` pill, `levelUp` chime).
   - Character Sheet **Traits** modal (up to 2 active: *Fast Shot*, *Heavy Handed*, *Small Frame*, *Finesse*, *One Hander*, *Bloody Mess*).
   - Interactive Male Peasant civilian (**Dusty**: Look, Talk, Push, idle barks) without altering Build 19 `targets`/`crew` invariants.
   - Classic translucent parchment **`F1` Control Reference** overlay and subtle procedural desert wind / pump-house ambient soundscape.

## Verification (`qa21.cjs`)
- Passed every single check offline in headless Chromium (`1280×864` & `1440×960`, zero script errors, zero external requests):
  - All 21 `<script>` blocks syntax-checked; all Build 20 frame banks preserved byte-for-byte.
  - Build 18/19 AC rolling ticker (`439 ms` down, `421 ms` up), 10mm pistol low/high fire, reload, 36 outfit transitions, 3,276 cells, 72 muzzle placements, 36 kick + 6 Vault punch contacts.
  - Codex Build 20 verification (`verify.cjs`): 300 hovered unarmed panel checks, 720 Pickup/Use cells, fitted Leather/Combat/Metal live dolls, and live Pickup/Use/Wheel/Console/Retry sequences.
  - All Build 21 authentic Fallout 2 systems + visual inspection of `pipboy21.png`, `barter21.png`, `saveload21.png`, `traits21.png`, and `help21.png`.
