# Last Draw — Build 20 Report

Build 20 unifies the **Build 18/19** content upgrades (10mm pistol + ammo + draw/holster/low/high fire animations + live AC rolling gate + Silver T-51b restoration + Spiked Metal Armor + wandering Male Peasant civilian) with the **Fallout 2 Community Edition (`fallout2-ce`) remaster layer** and the **authentic Fallout 2 SFX & Music auto-mapper**.

## Artifact
- **Standalone offline build**: `Last_Draw_20.html` (`69,391,052` bytes)
- **SHA-256**: `9532b923c6179a6fd42021a2f327a485fef4f04ffcf095691b85f5bf09f8a96e`
- **Base**: Built cleanly on top of `../lastdraw-19/Last_Draw_19.html` (`a47cf801ea58531db1d8fa14cf84935a32c67f4d22b42bd076dd2c89670b7bcf`) with every Build 19 frame bank preserved byte-for-byte.

## Integrated Features
1. **Build 18 & 19 Content (100% Preserved)**
   - Playable **10mm Pistol** (`12/12` mag, `24` reserve rounds, low & raised-tail high fire animations, projected muzzle flash across all 6 outfits × 6 headings, `R`/`D`/inventory reload, draw/holster sequences).
   - **Six wearable outfits** (`Vault`, `Leather Jacket`, `Leather Armor`, `Metal Armor`, `Combat Armor`, restored **Silver T-51b Power Armor**) with live inventory stats, drag-and-drop equipping, and integer-stepped AC exit ticker (`35 → 10` / `10 → 35` in ~425 ms).
   - **Spiked Metal Armor** (`PID 2`, `35 lb`, `1,100`, `+10 AC`, all 6 Fallout 2 DT/DR pairs) and wandering **Male Peasant** yard civilian (`48` walk cells, cleanly paused during inventory/modal/combat).
2. **Fallout 2 CE Mechanical HUD & Audio Polish**
   - Rolling white-on-black HP/AC odometer drums harmonized with Build 18's `gate18` AC exit ticker (`reel` tick SFX).
   - Machined metal combat shutter transition (`shutterClose` SFX; legacy Build 15 `slideIn` clip-path conflict removed).
   - Hover AP cost preview pips (amber spend / red insufficient) for movement, unarmed strikes, 10mm pistol shots, and reloads.
   - Classic Fallout 2 yellow aimed-shot bullseye on the active weapon panel (positioned cleanly for both unarmed and 10mm pistol slots).
   - Clickable top-edge HUD status pills (`POISONED`, `SNEAK`, `CRITICAL`, `RUN`), Fallout 2 prose combat log (unarmed & 10mm pistol), and armor-aware footsteps (heavy T-51b servo vs lighter boot steps for Metal/Combat/Leather/Jacket/Vault).
3. **Fallout 2 Yard Controls & Feedback**
   - 3-mode right-click cursor cycling (`Red Hex` ↔ `Gold Command Arrow` in exploration; `Red Crosshair` → `Red Hex` → `Gold Command Arrow` in combat for both unarmed and 10mm pistol).
   - Left-hold (~340 ms) vertical brushed-steel **Action Drop-Down Bar** (`Look`, `Talk`/`Use`/`Open`, `Shoot`/`Aimed Shot`, `Skill`, `Item`, `Push`, `Cancel`).
   - Double-click / Shift-click / Always Run movement speed, `Shift` interactive highlight, `Home` camera recenter, and concurrent overhead floating barks & combat text.
4. **Fallout 2 Combat Depth & Real Skilldex Rolls**
   - Sequence ambush initiative (`2 × PE`), critical fumbles (`slip`, `turn`, `self`), heavy melee knockback + wall-slam + prone stand-up (2 AP), Radscorpion venom + Poison Resistance + cures (`Doctor`, `Super Stimpak`, `Nurse Ceniceros`), and real **Skilldex** rolls for `Sneak`, `First Aid`, `Doctor`, `Lockpick`, `Repair`, `Science`, `Speech`, and `Outdoorsman`.
5. **Authentic Fallout 2 SFX & Music Auto-Mapper**
   - 43 priority-ranked SFX events covering Interface, Humans/Power Armor, Weapons (`WAG1XXX1`/`WAJ1XXX1`, `WAG1XXXR`, `WAG1XXXD`), and Radscorpion (`MASCRP*`), with one-click `Choose folder…` (`webkitdirectory`) import and IndexedDB persistence.
   - Zone-aware **Music tracks** crossfader (`Yard` / `Pump House` / `Combat`) auto-matching Fallout 2 soundtrack stems (`24REDD`, `07DESERT`, `12JUNKTN`, `08VATS`, `05RAIDER`, etc.).

## Verification (`qa20.cjs`)
- Executed offline in headless Chromium (`1280×864` & `1440×960`, zero script errors, zero external requests).
- **All checks PASS**:
  - 21/21 `<script>` blocks syntax-checked; all Build 19 frame banks preserved byte-for-byte.
  - Full Build 18 inventory/AC gate ticker (`35→10` in 427 ms, `10→35` in 423 ms, 25 visible steps each), 10mm pistol fire/reload/aim/Vault/Metal/checkpoint tests.
  - Full Build 19 Silver T-51b helmet icon neutrality, Peasant civilian 48 walk cells & pause gates, Metal Armor PID/stats/inspect/combat.
  - Full coverage: 6 outfits, 36 defense transitions, 3,276 clip cells, 72 muzzle flash placements, 36 kick + 6 Vault punch limb contact overlaps, click-to-walk pistol gait, menu restart.
  - All 3 Fallout 2 CE remaster pillars + Fallout 2 SFX (43 events, 0 cross-event collisions) & Music auto-mapper + folder pickers.
  - Visual inspection of `proof/remaster-hud.png`, `proof/remaster-menu.png`, `proof/remaster-skilldex.png`, `proof/metal-pistol.png`, and `proof/pack.png`.
