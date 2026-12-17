# Last Draw — Build 21 Controls & Systems (Authentic Fallout 2)

## Yard, Exploration & Interactions

| Action | Control |
| --- | --- |
| Walk / interact / pick up ground loot | Left-click hex, NPC, fixture, loose Stimpak, or dropped gear |
| **Run** to hex / target | **Double-click**, hold **Shift + click**, or toggle **Always Run** (`Esc`). Disabled while **Overloaded** or leg-crippled. |
| Cycle yard cursor mode | **Right-click** yard (`Red Hex` ↔ `Gold Command Arrow` in exploration; `Red Crosshair` → `Red Hex` → `Gold Command Arrow` in combat) |
| **Action Drop-Down Bar** | **Hold Left Mouse Button (~340 ms)** on any NPC (including **Dusty**), object, dropped item, or Radscorpion (`Look`, `Talk`/`Use`/`Pick up`/`Shoot`/`Aimed Shot`, `Skill`, `Item`, `Push`, `Cancel`) |
| Highlight interactive targets & loot | Hold **Shift** |
| Recenter camera on courier | **Home** |
| Toggle hex grid | **G** or `MAP` |
| Toggle **Sneak** (glass translucency + reduced detection + Sequence bonus) | **X** or `Skilldex` (`S`) → Sneak |

## Combat & 10mm Pistol (Verified Against `fallout2-ce`)

| Action | Control |
| --- | --- |
| Start combat / attack | Walk within detection range, press **A**, or click Radscorpion |
| Cycle fire / aim / reload / melee modes | **Right-click** active weapon slot or press **D** |
| Reload 10mm pistol (2 AP) | Press **R**, cycle to Reload (`D`), or drag **10mm JHP** / **10mm AP** rounds onto pistol in Inventory |
| Swap hands (Item 1 ↔ Item 2) | **B**, **Q**, or round swap button (free; plays holster/draw animation) |
| Aimed Shot body part selection | Cycle to Aimed mode (`D` / right-click slot) and click foe, or press **1–8** |
| End Turn (unused AP → +AC guard) / End Combat | **Space** / **Enter** |

- **Authentic Ranged Formula**: Uses `fallout2-ce` `attackDetermineToHit` (`Small Guns`, `2 × (PE − 2)` distance scaling, `−10%` per critter in line of fire, `Min ST 3`, full ranged aimed-shot penalties, multi-hex size bonus, and no non-Fallout-2 tracers/casings).
- **10mm JHP vs 10mm AP**: Drag either ammo stack onto the pistol in Inventory to swap loaded ammunition.
- **Firearm Critical Misses & Dry Fire**: Empty shots play a dry-fire click (`dryFire`); critical misses trigger magazine dump jam (`DAM_LOSE_AMMO`) or turn-ending misfire (`DAM_LOSE_TURN`).
- **5-Tier Examine Condition**: Examining creatures reports classic Fallout 2 health states (*unhurt*, *slightly wounded*, *wounded*, *severely wounded*, *almost dead*, *dead*).
- **Armor Absorption & Crippled Limbs**: Zeroed blows clang and report *"Your armor absorbs the blow."* Severe enemy criticals can cripple an arm (`−20%` hit) or leg (`2 AP/hex`, no running); cure via **Skilldex → Doctor** or **Nurse Ceniceros**.

## Pip-Boy 2000, Barter, Inventory, Character & Saves

| Action | Control |
| --- | --- |
| **Pip-Boy 2000** (`Status`, `Automaps`, `Archives`, `Rest / Alarm Clock`) | **L** or `PIP` |
| **Inventory** (Drag/Drop, 10mm JHP/AP swap, red Overloaded readout, Hold → `Drop` to yard) | **I** or `INV` |
| **Barter** (split trade table with Bottle Caps & Barter skill pricing) | Talk to **Ma Tibbett** or **Nurse Ceniceros** → **Barter** |
| **Supply Drums** (split Loot Window with `10mm AP` rounds) | Click southeast Supply Drums |
| **Character Sheet & Traits** (up to 2 Traits: *Fast Shot*, *Heavy Handed*, *Small Frame*, *Finesse*, *One Hander*, *Bloody Mess*; live XP & conditions) | **C** or `CHA` |
| **Skilldex** (real rolls + XP awards) | **S** or `Skilldex` |
| **Quick Save / Quick Load** | **F6** / **F7** (or `Esc` → Save / Load Game for 6 persistent slots with thumbnails) |
| **Classic Fallout 2 Control Reference** | **F1** |
| **Options** (Save, Load, Always Run, Fallout 2 SFX & Music folder import, Mute, Restart) | **Esc** |
| Mute / unmute audio & wasteland ambient | **M** |
