# VC03 • Vault City, 2274
## The workday before the Second Auction

**Location design review • revision 2 • 31 December 2026 • Act I spoilers**

The player has worked here for two winters. A stranger at the keyboard should be able to find the wash crew, get help for an injured man and find the way back by watching the street. Someone playing for the second time should know whose desk to try while the clerk is away.

**[VC04–VC06 implementation plan](VC04-VC06-Plan.md)** · [Agent register](VC04-VC06-Register.tsv) · [Offline guide](VC04-VC06-Guide.html)

Story 16.2 work is planned in 35 phases. Start with the VC03 baseline check when implementation is authorized.

**[P13 optional expeditions await review](p13.md).** [P12](p12.md) covers Vault 8. [P11D](p11d.md) covers Lot 09. New M01 characters start at C06 with A and the single 04F cache. Walk through C05 into the Annex, into C03 for the Spittoon and west for the Stacks. The clinic, well and livestock gate remain. Prior characters keep their saved edition. The [wider proposal](p03.md) remains on hold.

| Read in order | What to decide |
| --- | --- |
| [P11B Council services](p11b.md) | Check the till, public records, locked stock and witnessed taking. |
| [P11A R1](p11a-r1.md) | Review the gallery, contact exits and playable departure. |
| [P11A Council District](p11a.md) | Follow the public approach to Mercer and the gallery, then compare the lunch crowd and evening watch. |
| [P10D integrated play](p10d.md) | Walk into Maintenance, serve time without money and compare the six routes |
| [P10C investigations](p10c.md) | Compare entry papers, witness and charter, medical authority and murder evidence |
| [P10B services](p10b.md) | Try the household and work choices, the guards and Cell B |
| [P10A Downtown](p10a.md) | Check the historic street, working positions, custody and after-hours activity |
| [P09 first fifteen minutes](p09.md) | Try three starts, the C01 counter, freight round and Processing approach |
| [P08 services](p08.md) | Check clinic stock, public barter, Red’s introduction, Mira’s pay and the three inscriptions |
| [P06R3 scale and livestock](p06r3.md) | Compare the same figure across the turnout and walk through the shop gate to C04 |
| [P06R2 daily routes](p06r2.md) | Follow intake workers, last orders and the water carrier through the turnout and back |
| [P06R corrections](p06r.md) | Follow Toma to his cot and check the [42 duties](p06r-cast.md), closing and return to work |
| [P06 street life](p06.md) | Follow the shifts, check local voices and consequences, compare counts and live performance |
| [P05R2 corrective review](p05r2.md) | Dressing, desk assembly, actor visibility, placement QA, live and captured cadence |
| [P05R continuous rooms](p05r.md) | Current opening, [crossing audit](p05r-crossings.csv), evidence and review limits |
| [P05 playable street](p05.md) | New Game, 04F, guard and cellar returns, search motion and holds |
| [P04 searchable Courtyard](p04.md) | Live units, protected surfaces, tests and manual review |
| [P03 city and opening plan](p03.md) | Approved anchors, W1 recommendation, alternative capacity and all 18 destinations |
| [P03 migration](p03-migration.md) | Directed links, cast, fixtures, save rules, storage limits and acceptance |
| [P02 historical comparison](p02-survey.md) | Source rooms, doors, original alternatives and evidence behind the selection |
| [Street and room plan](street.md) | First ten minutes, all 18 map records, room uses, residents, access and return |
| [Searching and ownership](search.md) | Why furniture is inert, restoration by object, contents, crime and persistent state |
| [Population and historical census](population.md) | 122 original human placements, revised 150-person plan, district and occupational distribution |
| [People and consequences](people.md) | Who is present, how a day changes, choices, skill opportunities and the twelve outcomes |
| [Passes and acceptance](delivery.md) | Scope, dependencies, proof and stop conditions for P01–P15 |
| [Field registers](registers.md) | Inspect the [91 placements](cast.csv), [38 directed exits](routes.csv) and [140 storage candidates](storage.csv) before assigning exact positions |
| [Location standard](../README.md) | Repeat this process for the next settlement |

### The problem we are solving

Player reports describe an empty city, inert furniture, an ambiguous exit past Vance, a prop resembling exercise equipment leading underground, accidental transitions and save slots that could not be deleted. These are reproduction targets. The source audit establishes a storage failure and a fragmented travel network. It cannot establish the causes of every report. A successful scripted walk has already proved insufficient.

The most important sight in town should be two neighbors receiving different treatment at the same counter. The clerk knows both names. One signs for a parcel. The other needs a signature to go home. Show the difference through the queue, the lock on the cabinet, what the clerk calls the player and who is allowed to walk past. Keep the political explanation optional.

### Authority and limits

1. [Project rules](../../../AGENTS.md), [story bible](../../story/00_STORY_BIBLE.md), [Act I](../../story/01_ACT1_VAULT_CITY_BRIDGE.md), [side stories](../../story/05_SIDE_QUESTS_AND_COMPANIONS.md) and [canon audit](../../story/07_CANON_AUDIT_2274.md) control chronology, character identity, encounters and consequences. Vault City governs itself under NCR pressure. Leave accession unresolved. Preserve the original story's distinction between implemented and proposed material.
2. Use the supplied historical floors, interiors and ordinary gameplay for visual evidence. Follow [Building places](../../../servants/mapper/BUILDING-PLACES.md). Preserve CAM01 framing. Match approaching and departing views before changing a landmark. A familiar building can change tenants over 33 years. Give the new tenant a reason, keep the entrance and leave a trace of the old use.
3. [Zones](../../../servants/data/zones.js), [dialogue](../../../servants/data/dialogs.js), [NPCs](../../../servants/data/npcs.js), [items](../../../servants/data/items.js) and [engine rules](../../../servants/engine/modules.js) are the implementation cross-check. Verify both visible Mapper and scripted layers. Resolve differences in a decision record before editing. The older Act I count of thirteen and the eighteen staged records measure different snapshots.
4. Keep Processing, Stacks and Annex as logical places with their own permissions and histories. Consolidating floors must preserve the order and availability of events. Any change to a story location, actual cast movement or new encounter requires explicit approval. A proposed scene in the bible remains proposed.

### Decisions for review

| ID | Recommended choice | Condition that reopens it |
| --- | --- | --- |
| VC-A | Begin on the work side of the existing Courtyard barracks with Toma under shelter. | If the historic sightline fails, test the adjoining yard before moving a wall. |
| VC-B | Keep C06 work and C05 intake with a secure side. Review W1 for sleep. | If capacity or security fails, preserve legacy access and review a new physical fit. |
| VC-C | Design the utility level and ridge anew. Test a controlled sitting in P01b. | A duplicate interior can retire only after every inbound route, event and save has a replacement. |
| VC-D | Give plausible storage consistent interaction, including empty storage. | Record each physical exception. Never replace a named quest inventory with generic loot. |
| VC-E | Build density through real work, decisions and reactions. | Add residents only after a normal-camera walk reveals an unexplained vacancy. |
| VC-F | Make one small change at a time with a player review after each pass. | Expand only on acceptance. A technical pass does not clear a visual rejection. |

### What success looks like

From a new save a player can tell where they work, approach or ignore Toma, reach a useful person, open an ordinary container and return home without an overlay, a forced conversation or a loading screen between neighboring workstations. A second player can spend the same time stealing, gambling or following a clue and see different consequences. A returning player finds the items they left behind, people responding to their actions and a recognizable way out.

Keep the release small. No new district, art campaign, camera change, editor feature or story rewrite. Review the opening separately from the reserved W1 housing and long-term secure room fit.
