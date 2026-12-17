# Pump Station 07  /  Build 16

Open `Last_Draw_16.html` directly in Chromium. Everything used by the game is inside the file. The last part of `proof/QA.log` records the interactive checks.

## Control matrix

| Area | Input | Result |
| --- | --- | --- |
| Yard | Left click, double-click/Shift, right click, left hold, drag | Walk, run (double-click or Shift), cycle Move/Command/Attack cursors (right-click), open Action Drop-Down Bar (hold on object/NPC), hold Shift to highlight interactables, Home to center camera |
| Monitor | Click upper or lower half, wheel | Read older or newer entries (Fallout 2 prose combat log). A new event returns to the latest line. |
| Red button left of AP | Click, B or Q | Switch active hand |
| INV | Click or I | Open inventory when stationary and able to act. Free in exploration. Opening once costs 4 AP in combat. |
| Round mark below INV | Click or Esc | Options (including Always Run toggle), sound settings, character and restart. M toggles sound. |
| Active item | Click or U | Use the item. With an empty hand, enter combat or strike. Right click or D cycles available unarmed modes (yellow bullseye indicates Aimed Shot). |
| AP, counters and status | Read only / click status pill | Ten lamps with amber spend / red short preview on hover. Rolling odometer HP/AC counters (HP turns yellow below half, red below one quarter). Status pills above HUD show POISONED, SNEAK, CRITICAL, and RUN. |
| Skilldex | Red button or label, S (X for Sneak) | Live skill rolls: Sneak (shrinks detection range), First Aid & Doctor (heal / cure poison), Lockpick (pick brass locks), Repair (prime pump safely / balance 6-bar valves), Science (pull telemetry), Speech (extra persuasion checks), Outdoorsman (map & foe survey). |
| MAP | Click | Current area with landmarks and player position. G toggles the existing hex grid. |
| CHA | Click or C | Review the character sheet. Style plays the current outfit. Arrows rotate it. |
| PIP | Click or L | Read objectives and station history. |
| Combat | A, Space and Enter | Start combat, end turn, end combat. A nearby hostile prevents ending combat. The shutter reveals turn controls, with green player and red enemy lamps. |
| Inventory | Hand cursor, click or drag | Select an item and use the monitor commands or drag it to a valid well. Return to the pack by dragging back. Drag one hand onto the other to swap. An empty first hand punches and an empty second hand kicks. |
| Inventory | Right click, hover, left hold | Toggle hand and command cursors, examine, or open the context list. Move onto an action and release, or click the action. Cancel is last. |
| Stack | Move a stack | Choose a number, use +, −, All, Done or Cancel. A prepared quantity remains part of the total carried weight. |
| Portrait | Click or drop | Turn through six views or use an eligible healing item on the courier. Worn armor updates immediately. |
| Pack list | Arrows, wheel, Home, End, Page Up, Page Down, ↑ or ↓ | Scroll six visible positions. Yellow arrows scroll and exhausted arrows are white. |
| DONE | Click, I, Esc | Leave inventory and resume the world. Esc first dismisses an open context or quantity panel. The grille has no action. |

## Demo scope

The [English manual, printed pages 35–49](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf?t=1572025546) informed the controls. The station keeps the existing interaction shortcuts. Skilldex uses station interactions and supplies. There are no new skill rolls, ground item persistence, free targeting, or campaign save slots. Sending a stack back to the pack releases its reservation. The lower HUD shows the character's current unarmed action.

The auxiliary armor figures follow the [Fallout 2 armor table](https://rerunreactor.com/handbook/fallout-2-armor/). Pairs are threshold and resistance percent. AC is the total at AG 10, ST uses base 5. Only normal damage is active in this encounter.

| Outfit | AC | ST | Normal | Laser | Fire | Plasma | Explode | lb |
| --- | ---: | ---: | --- | --- | --- | --- | --- | ---: |
| Vault | 10 | 5 | 0/0 | 0/0 | 0/0 | 0/0 | 0/0 | 0 |
| Jacket | 18 | 5 | 0/20 | 0/20 | 0/10 | 0/10 | 0/20 | 5 |
| Leather Mk I | 25 | 5 | 2/25 | 0/20 | 0/20 | 0/10 | 0/20 | 8 |
| Combat | 30 | 5 | 5/40 | 8/60 | 4/30 | 4/50 | 6/40 | 20 |
| T-51b | 35 | 8 | 12/40 | 18/80 | 12/60 | 10/40 | 20/50 | 85 |

The starting weight is 120 lb including all armor. The station retains the 20 lb tail. Demo weights assign 2 lb to the field radio, 3 to the wrench, 1 to the drink and 0 to medicine, tag and key. The character sheet supplies SPECIAL and capacity, including default 5s for unspecified attributes. As in Build 15, encumbrance has no gameplay penalty. Discovered outcomes use `lastdraw.endings` and duel retries restore equipment, stack counts and vitals. File URLs can have separate browser storage per path. Changing filenames may isolate an earlier file's local history.
