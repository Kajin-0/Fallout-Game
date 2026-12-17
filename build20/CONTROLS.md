# Last Draw — Build 20 Controls & Systems

## Yard & Exploration (Fallout 2 CE 3-Mode Cursor)

| Action | Control |
| --- | --- |
| Walk to hex / interact | Left-click open ground, NPC, or station object |
| **Run** to hex / target | **Double-click** destination, hold **Shift + click**, or toggle **Always Run** in `Options` (`Esc`) |
| Cycle yard cursor mode | **Right-click** yard (`Red Hex` ↔ `Gold Command Arrow` in exploration; `Red Crosshair` → `Red Hex` → `Gold Command Arrow` in combat) |
| **Action Drop-Down Bar** | **Hold Left Mouse Button (~340 ms)** on any NPC, station object, or Radscorpion (`Look`, `Talk`/`Use`/`Open`, `Shoot`/`Aimed Shot`, `Skill`, `Item`, `Push`, `Cancel`) |
| Highlight interactive targets | Hold **Shift** |
| Recenter camera on courier | **Home** |
| Pan wide yard | Drag horizontally |
| Toggle yard hex grid | **G** or `MAP` → Show/Hide yard grid |
| Toggle **Sneak** | **X** or `Skilldex` (`S`) → Sneak (shrinks Radscorpion detection range based on Sneak %) |

## Combat (Unarmed & 10mm Pistol)

| Action | Control |
| --- | --- |
| Start combat | Walk within detection range of Radscorpion or press **A** |
| Shoot / strike | Left-click Radscorpion (or press **U** / click active item slot) |
| Cycle fire / aim / reload / melee modes | **Right-click** active item slot or press **D** |
| Reload 10mm pistol (2 AP) | Press **R**, cycle to Reload (`D`) and click slot, or drag 10mm ammo onto pistol in Inventory |
| Switch active hand (Item 1 ↔ Item 2) | **B**, **Q**, or round swap button (free; plays draw/holster animation) |
| Targeted aimed shot (8 body parts) | Cycle to Aimed mode (`D` / right-click slot) and click enemy, or press **1–8** in target picker |
| End Turn (unused AP → +AC guard) | **Space** or `END TURN` |
| End Combat | **Enter** or `END COMBAT` (enabled once no hostiles remain) |

### Combat Mechanics
- **Sequence & Initiative**: Ambush combat rolls `Sequence = 2 × PE` (+1d10 vs Radscorpion Sequence 4).
- **Critical Fumbles**: Severe misses can trigger a stumble (`−2 AP`), turn loss, or self-injury.
- **Melee Knockback & Prone**: Heavy unarmed criticals knock the Radscorpion back 1–2 hexes (with wall-slam bonus damage if blocked) and knock it prone (spends 2 AP to stand up).
- **Radscorpion Venom**: Penetrating stings test Poison Resistance (`5 × EN`) and inflict poison ticks. Cure via **Skilldex → Doctor**, **Super Stimpak**, or **Nurse Ceniceros**.

## Inventory, Character & Skilldex

| Action | Control |
| --- | --- |
| Open / close Inventory (4 AP in combat) | **I** or `INV` |
| Equip armor / weapons / items | **Drag and drop** between pack, Armor well, Item 1, and Item 2 |
| Use medical item inside Inventory | Drag Stimpak / Super Stimpak onto the rotating portrait |
| Unload / Examine in Inventory | Right-click inside Inventory for Command mode, then hold-click item |
| Open **Skilldex** (real rolls for Sneak, First Aid, Doctor, Lockpick, Repair, Science, Speech, Outdoorsman) | **S** or `Skilldex` |
| Character Sheet & Outfit Preview | **C** or `CHA` (`Style` → motion & rear outfit viewer) |
| Automap | `MAP` |
| Pip-Boy / Log | **L** or `PIP` |
| Options (Audio, Music, Always Run, Restart) | **Esc** or Options button |
| Mute / unmute audio | **M** |

## Authentic Fallout 2 SFX & Music Auto-Mapper

Open **Options (`Esc`) → Sound effects** or **Options (`Esc`) → Music tracks**, click **Choose folder…**, and select an unpacked Fallout 2 `SOUND/SFX` or `SOUND/MUSIC` folder (or individual clips). Files are auto-matched by authentic Fallout 2 filename stems (`IB1P1XX1`, `ICIBOXX1`, `ICIBCXX1`, `WAG1XXX1`, `WAG1XXXR`, `WAG1XXXD`, `HMXXXXAB`, `HAPOWRAB`, `MASCRPAQ`, `24REDD`, `07DESERT`, `12JUNKTN`, `05RAIDER`, etc.) with priority ranking and stored locally in IndexedDB.
