# Searching, property and the value of an empty shelf
[VC03](README.md) • Interaction specification • [Storage register](storage.csv)

**P05.** [P04](p04.md) keeps 18 independent stores. [P05](p05.md) restores their player reach. A new campaign has one separate quest cache at 04F. A pre-P05 campaign keeps it at Processing. Neither version stocks a second ledger. The worksheet and economy suggestions below remain proposals. [Original constraints](p03-migration.md).

**P07 and [P08](p08.md).** The connected version now has 19 public or owned storage identities including the shared locker. The separate 04F quest cache is excluded. P07 seeds eleven stocked and eight empty. P08 copies writing from the shop shelf, tavern desk and shared locker into Archives without inserting inventory or changing custody. The original worksheet below predates the connected version.

[P12](p12.md) restores the wall locker on the blast passage. Keep its contents separate from the clinical cabinet and Crate #409.

[P11B](p11b.md) binds all 20 Council units, including the east office shelf. The table below records the original survey before repairs. See the object register above for current access.

## Diagnosis

[Archive reader](../../../servants/mapper/survey/archive.py) reads nested inventory for parsing. [Conversion](../../../servants/mapper/survey/convert.py) marks container prototypes. [Campaign weaving](../../../servants/mapper/survey/weave.mjs) removes the flag on bound districts to avoid inventing stock. This explains why a recognizable cabinet can survive conversion yet only support examination. [Field behavior](../../../servants/mapper/field.mjs) and [municipal bindings](../../../servants/mapper/frontier/districts/municipal.mjs) must also be checked for separate actions.

The remedy is to separate **can be opened** from **has something inside**. Preserve an explicit empty inventory. Do not copy historical loot or blindly turn on every prototype globally.

| Comparable floor | Marked | Exact survivors | Trace | Standard flag retained among matches |
| --- | ---: | ---: | ---: | ---: |
| Courtyard | 16 | 14 | 2 | 0 |
| Downtown | 41 | 37 | 4 | 0 |
| Council | 20 | 19 | 1 | 0 |
| Vault 8 source floor 0 | 1 | 1 | 0 | 0 |
| Total | 78 | 71 | 7 | 0 |

Extra Vault source floors contain 50 and 12 candidates. They confer no authority to open new floors. Neither 78 nor 140 is the game's final storage count. A physical sweep must add campaign-only containers, separate quest proxies and furniture that looks searchable despite absent metadata.

## Interaction rules

1. A player should be able to predict behavior by appearance. Give every intact, reachable shelf, locker, desk drawer, cupboard, bookcase, fridge, chest and footlocker a working search unless a documented physical reason prevents it. Examine describes an inaccessible, welded or destroyed object. An empty shelf still opens. A table is only searchable if a distinct cache, pile or storage surface is represented.
2. One physical storage unit has one persistent identity. Multi-piece shelves share one target when visibly continuous. Separate locker doors have separate ownership. A named locker takes priority over generic registry restoration. Resolve overlapping scenery, municipal counters and quest scripts before adding hit targets.
3. Walk to a valid working side. Stop at a locked door, wall or obstruction. Use existing animation and private effects when available, hold the open frame during transfer and restore on close, interruption or map change. A static shelf requires no invented door. Never borrow an unrelated animation.
4. Open the normal two-pane inventory even when empty. Preserve inspect, split, deposit, take, take all, weight checks and cancel. No dialogue, success screen, tutorial, automatic pickup or universal reward. Use the message log for immediate feedback and existing Pip-Boy rules for genuine milestones.
5. Separate seeing evidence, taking it, reading it and turning it in. Each milestone uses the existing predicate. If current logic awards something on opening, preserve that contract until a reviewed migration explicitly changes it. Repeat visits, reopening after a canceled transfer and save reload cannot retrigger payment.

## First Courtyard worksheet

These are editorial candidates keyed to the CAM01 survey, pending inspection of room, owner, approach and overlay. Numbers are the suffix of the survey key. Keep the source unit in place. If the proposed item conflicts with the actual room, change the item. Preserve scripted content first.

| Key | Candidate | Proposed first inspection | Required check |
| --- | --- | --- | --- |
| 56056 | Shelf | Empty, clean edge where a stack usually sits | Distinct from adjoining shelf |
| 56672 | Shelf | One ordinary rag if used for laundry | Check for multipart duplicate |
| 57640 | Locker | Work owner's spare clothing if supported | Door swing and witness |
| 59516 | Shelf | Empty | Verify upper shelf click and cabling |
| 62236 | Locker | Empty, assigned | Ensure no Connar alias |
| 65716 | Tabletop storage | Small repair supply if workshop use confirmed | Verify visible loose contents or justify exception |
| 74956 | Desk, script alias | Hold | Preserve barracks-cot-a / berth in C02b |
| 79552 | Tabletop storage | Empty if visibly a tray | Ensure adjacent use action wins |
| 121472 | Desk | Routine tally if a records desk | No duplicate quest paper |
| 126316 | Bookcase | Empty of portable material | Check face reachable behind chair |
| 145400 | Bookcase | One worn reference if supported | Avoid repeatable skill reward |
| 145928 | Desk | A few coins if private and economically justified | Confirm owner and economy units |
| 182032 | Locker, script alias | Hold | Preserve field-plant / badge in C07 |
| 182392 | Desk | Empty, locked only if sensible | Check key, lock state and return |
| 184124 | Footlocker | Personal keepsake or modest consumable | Verify bedside owner and no quest dependency |
| 196740 | Locker | Empty or service tool if needed | Check opening frames and nearby collision |

Use available item IDs. Where no matching object exists, use an examine detail or an empty unit. Do not commission a new item merely to fill a slot.

### Distribution and economy

For every 100 discretionary units, start with 42 empty, 28 mundane, 14 useful supplies, 8 small money or ammunition finds, 5 clues and 3 uncommon finds. These are **proposed citywide primary categories**, not a measured historical ratio or a random roll. A room with three shelves does not have to contain a prize. Exclude quest stores, merchant stock, player deposits and fixed source rewards. An authored empty shelf can still explain a shortage.

- In barracks, favor repaired clothing, personal odds and ends, hidden savings and a surprising empty space. In a clinic, present used stock on the public side and controlled medicine behind the attendant. In administration, put dated evidence in a file system. The same clue should have an independent conversational lead if essential.
- Price the opening with actual barter rates. Record starting wealth, legal resale value, stolen resale value, ammo, doses and cost of an ordinary clinic visit for low and high Barter. Flag any safe sweep that trivializes the decision to spend Toma's last Stimpak. Do not hide a second free dose along the obvious route.
- Stable authored contents survive all visits. Never reroll on first click, save reload, district activation, day change or patch. Keep shop restock separate. Player deposits must survive an empty initial inventory, theft, arrest, passage of time and consolidation unless a story explicitly removes them.
- Compare a legal walk, careful thief and indiscriminate looter. Check that searching early is worthwhile without making every empty container a tax on attention. No XP per click, universal highlight or reward sound for empty stock.

### Ownership and witnesses

| Situation | Response to inspect or open | Response to taking |
| --- | --- | --- |
| Public salvage or personal storage | Free access | No automatic crime |
| Communal supplies | Describe intended use | Apply actual sharing rule, if any |
| Private effects | Visible owner may object to rummaging according to established behavior | A credible witness can challenge or report the act |
| Shop or clinic reserves | Existing lock or restricted room | Distinguish legitimate trade from theft. Never clone barter stock. |
| Official records | Current permissions and lock checks | Preserve script-specific evidence, Heat and faction effects |
| Abandoned or deceased owner | Reevaluate custody | Do not erase ownership across an entire faction automatically |

Check witness identity, life, room, line of sight, obstruction, alertness and any existing Sneak checks at the moment of the act. No alert through an opaque wall. Store one offense per event so moving a stack cannot produce repeated penalties. Respect existing guard and hostility rules. Document escalation before inventing a new crime system. A private, unwitnessed transfer must not alert the whole town.

### Persistence and acceptance

Proposed invariant per unit and item type is **current = initialized + deposits − withdrawals + explicit story adjustments**. Preserve unique instances, charges, ownership, lock, traps, disarm state, one-use flags and the difference between uninitialized and emptied. Use a durable project identifier independent of coordinates, display label and art. Resolve aliases before initialization. Never allow a legacy and replacement key to pay twice. Where two saved inventories conflict, retain both in recovery data and block migration until reconciled.

Run each state with mouse input and save round trips. Cover empty open, locked denial, key, failed pick, successful pick, trapped where applicable, overweight rejection, partial stack, take all, deposit, interruption, exit and return, owner present and absent, witness behind wall and duplicate proxy. Test Connar's ledger, Drawer 09, the 2268 tape and merchant inventory separately. Close only when every candidate has a disposition, every approved unit is accessible as intended and no quest, transfer or save violation remains.
