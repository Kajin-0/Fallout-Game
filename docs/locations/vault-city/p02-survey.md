# P02 • Vault City building survey and opening choice

[Delivery record](delivery.md) · [Street brief](street.md) · [Act I](../../story/01_ACT1_VAULT_CITY_BRIDGE.md) · [Canon](../../story/07_CANON_AUDIT_2274.md)

**Historical submission.** The original comparison and recommendation below predate the User's selection of A with 04F. [P03](p03.md) now governs placement and review. The figures below remain the P02 evidence.

30 December 2026 · Baseline `ef580e9` · **Selection was pending at submission.** The two layouts are drawings on the same historical Courtyard. Neither exists in the game. Preserve the playable opening, every destination and all existing state until an explicit decision.

**Recommend A with the fence-side locker (04F).** The clerk stays in the first view, the clinic keeps both rooms and the walk avoids patient traffic. Toma says the locker is beside the fence. The first bunk-side placements in both drawings miss this clue. Use one locker outside the C08 wire, reached from the lane, in place of 04. This costs A its first-frame view of the locker. Verify cover, sight through wire and patrols before accepting it. Retain the existing locker and route if the site fails.

## What was measured

The private historical atlas compares supplied floor 0 with the bound M01 district. Source-site plans use the staged renderer. The original actor scripts, signs, equipment and street relationships inform the historical reading. The new tenants and interaction bindings come from the campaign. Room titles are local survey shorthand. They make no claim about unrecorded history, legal ownership or a shift observed at runtime.

| Source floor → host | Terrain addresses | Object pins | Historical actor pins / campaign placements | Roof groups | Doors | Storage flags / exact survivors |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Courtyard → outer-court | 8,137 | 965 | 35 / 18 | 8 | 13 | 16 / 14 |
| Downtown → citizens | 8,031 | 1,639 | 46 / 14 | 12 | 25 | 41 / 37 |
| Council Plaza → plaza | 8,137 | 1,265 | 43 / 9 | 5 | 26 | 20 / 19 |
| Vault 8 → medbay, campaign elevation −1 | 7,910 | 479 | 2 / 3 | 0 | 3 | 1 / 1 |

Archive-to-site checks matched the floor address sets and positions of all 4,348 keyed objects checked. This does not certify every piece of art, original script or nested inventory. The two deeper Vault floors and their 62 storage records are excluded.

- [Room key](p02-rooms.csv) gives 36 place IDs and 73 named spaces including approaches, yards and shelters. A letter distinguishes rooms within a place. Use the whole ID, including its district prefix. P01a here means the Council hall. The door key uses a district prefix and a local number, so the clinic's d05 is C-d05.
- [Door key](p02-doors.csv) records both sides and the initial states of 67 matched leaves. C-d05, C-d12, D-d01, D-d22 and P-d09 start open only in M01. D-d22 retains its original key. A closed leaf alone supplies no permission check.
- Inspect partitions and working surfaces against a roof cut, close every leaf in a disposable scene, then open it and inspect its adjacent walkable cells. The closed hex count describes the connected pocket, including open alcoves. Unmeasured outdoor features have blank counts. The dominant cut is the most frequent roof value on that pocket, with a dash for none or no sample. A shared cut can span several rooms. Small inaccessible fragments have no assumed use.
- Actor columns give distinct scripts on the pocket, excluding street traffic and conditional spawns. The use column describes the building, with proposals called out. Empty fields give no evidence of vacancy. Verify hours, night access, occupation and fallback separately. Storage suffixes are proximity leads, reviewed visually in the Courtyard and provisional elsewhere. Six outlying units stay unassigned. No ownership or usable inventory follows from proximity.

### Frontages and working sides

**Courtyard.** C01a has sales furniture and a separate C01b. Bram trades outside at the stall facing C04, with Mira and the pack rail on the lane. Keep freight clear of the gate. C02a has the public door, Lin, beds and Auto-Doc. C02b is a separate workroom behind C-d03. In the live walk the roof lifted over both, stayed cut just outside and reset on the road. C03a has a bar and two street leaves. Preserve the Spittoon action, Curtis, games and conditional Cass inside the tavern. C07 has a single work floor behind two street doors. Keep Taggart, the stamp press, outside board and Krell independent of Processing. That through-room cannot secure the Annex without controlling another entrance.

**Downtown.** Customs D12 and the watch hut D11 face the public side of D14. D01 has a guard floor, a cell bank (D01-cells) and a bunk bay (D01-bunks). Those last two are work areas within the same connected floor. Della's Cell B, Barkus, the relay and seized stock require their own state. D02a has Castellano and the registry. The live service action is here even though D07a/b has a better workshop and locker arrangement. Keep Valerie's existing room. D04's permit desk faces a different approach from the blast guard at D15. D03, D08 and D13 are candidates for assignments, trade and garden activity. Keep private D05, D06 and D09 separate, and leave the bar D10 its rear route.

**Council.** P01a has the public portico and examiner. P01b contains the bench and lectern side, P01c has Marsh and P01i has the historical Lynette pin. Keep the audience route from P06 clear of the hearing action. Nine connected pockets share the Council cut. No evidence that the separate hearing, guards and two emergency outcomes fit on those benches. The bar, houses and P05 guard bunk room have their own entrances.

**Vault.** V01-entry is the blast passage, V01-care the equipment and Auto-Doc side of the same hall. Preserve the return down the corridor and the separate lab threshold. V02a has Phyllis at reception and V02b has Troy and the archive side. Keep the terminal face independent of the bed and locker. V03 is a two-cell lift threshold. The index code grants no lift access.

### Storage conflicts

[Storage register](storage.csv) and [property rules](search.md) remain open. Of 78 comparable candidates, 71 retained ID and prototype. All seven remaining prototypes are still at the original position under these keys. None of the 78 retains a standard container flag. Check special handlers, inventory and ownership separately.

| Host | Original suffix → bound key | Risk |
| --- | --- | --- |
| outer-court | 74956 → barracks-cot-a, 182032 → field-plant | Military desk in C02b despite berth binding, locker on C07 work side despite badge detail |
| citizens | 68172 → see-office, 70328 → see-retained, 89716 → see-prize, 104140 → see-grounder | D01 security cluster, check impound and armory overlap before any use |
| plaza | 123288 → see-wash-tub | Shelf by Council east office, preserve separate detail |

Courtyard 57640 and 62236 stand isolated west of C01. Downtown 50868, 231420, 231784 and 237756 lie away from the assigned building pockets. Keep all six unresolved. The C06 bookcase, C05 desk and C10 footlocker are separate from Connar's cache. The Vault wall locker and the medical action also need separate checks.

## Two fits on the work lane

Both start beside the laundry at C06. Reserve the landing against the passing worker and dog seen in M01. Put Toma under added shade just clear of a guy rope, leaving two public approaches. Keep the gauge readable from the well side, the grate distinct and the chalk and rinse cues continuous to Lin. A real hatch with a landing would carry the existing Stacks cellar interaction. Keep the current cellar until that route works. Neither the drain nor the wash line transfers the player.

**A** uses the canvas bed at C06 as the edge of a shared barracks, with Tessa and a dry shelf beside the lane. Place the clerk on the working side of a counter at C05, the customer outside and files behind the separate wall. The single bed cannot absorb the tenement. Retain the sleeping wing, barrel, Rico, Vex, Della, conditional recovered Toma and threats on their existing routes.

**B** uses the western room with the barracks bindings, C02b, for a bunk and Tessa. The clinic's side room has a military desk and 29 closed-grid cells. It needs a real bunk, replacement work space and a street window through a solid section with no path through it. The clerk faces out. The visitor enters through the patient aisle and two existing doors. The dry Annex is across the lane at C05. If the window or privacy fails, the nearest lower-impact alternative is A.

**Common limit.** Ed's historical tin office C05 has one leaf and 18 closed-grid cells. A controlled doorway is proposed. Vance does not guard it in M01. Keep him beside the jamb, show an approach cue before the blind corner and reserve the two outward neighbors at refusal. Keep followers and the queue clear of both. Check both sides of the swing. Fit the files only if protected from outside interaction. Retain the controlled Annex interior for claims, intake, release, pump, terminal and conduit if necessary. Neither fit proves room for all of them.

| Static estimate in hex steps | A | B |
| --- | ---: | ---: |
| Start → Toma → bunk locker → gauge → clerk → refusal → start | 5 + 9 + 15 + 18 + 7 + 15 = 69 | 5 + 25 + 19 + 17 + 38 + 15 = 119 |
| Direct to clerk / bunk locker | 8 / 7 | 23 / 29 |
| Door crossings / area changes on that loop | 0 / 0 | 4 / 0 |
| Step ends in roof groups / screened by sight trace from start | 7 / 7 | 36 / 32 |
| First clear ray to keeper after clerk | Step 3 of 7 | Step 34 of 38 |
| Revised 04F loop, Toma → fence locker → gauge now 21 + 27 | 93 | 123 |
| Direct to 04F / Lin / refusal return past hatch | 17 / 28 / 28 | 17 / 28 / 28 |

The revised loop skips the bunk visit in both options and has zero leaves or area changes. At 04F the player stands outside the wire with five free neighbors in the model. It falls below the starting frame. The ordinary loop stops at refusal. Authorized entry adds C-d09 and possibly one retained interior transfer. The below-ground branch remains separate.

Use shortest adjacent steps between free interaction faces on the bound walk graph. Reserve posted actors and small proposed fittings, allow the two clinic leaves, exclude other doors and count repeated steps. Sight traces use initial geometry. They cannot predict painted sprite overlap or future fixtures. The private CAM01 frames use the same live 08:32 view at 1536 × 960 with 759.375 field pixels and 31⅔ row pitches. The player walked there and centered the view. Only the existing street and clinic were exercised. Verify door animation, exact service range, queue bypass, party, night, moving actors, theft, cutaways and permission state in any later playable proposal.

## Current routes and script dependencies

[Directed crosswalk](p02-crossings.csv) names the actual host, exit, destination, reciprocal target, runtime district pair and street strip or action. The candidate and risk apply to the pair. [Street](street.md) gives all 18 uses. All 38 references matched in both directions across 19 pairs. The 10 carpet and 10 lane directions matched live M01 strip destinations and tile counts. The 18 action directions each matched one authored counter. An anchor match cannot prove a dialogue succeeds. The 41-cell world road is additional. The [cast](cast.csv) matched 91 placement IDs and labels, including 13 marked for district binding. Neither Processing nor the Annex has ordinary cast rows.

The following are additional entry paths, checks and side effects, including scripted uses of existing pairs. Do not add them to the 38. References use the baseline [dialogs](../../../servants/data/dialogs.js), [travel router](../../../servants/engine/world_scroll.js), [restore path](../../../servants/engine/core.js), [municipal bindings](../../../servants/mapper/frontier/districts/municipal.mjs), [bridge](../../../servants/mapper/frontier/bridge.mjs) and [road](../../../servants/mapper/frontier/main.mjs).

| Source or event | Destination and preserved behavior |
| --- | --- |
| Fresh start, legacy room, stranded prisoner | Processing apron by default, Annex for the old inside state, Downtown custody for a stranded detainee. Restore the original side and deposits. The normal arrival fallback excludes occupied cells and exits. Restore has a distinct path. |
| Processing specials, dialogs 57–101, 663 onward | Vance is keeper, Toma uses dose, the locker uses cache. Preserve crew, dog, combat and marker visibility tied to the apron. Day one gives key and dose, Stimpak or Doctor 30 or First Aid 35 for rescue, conditional Stacks recovery or recoverable items on death. No duplicate Toma. Ledger and 2268 tape stay distinct. |
| Grate, gate terminal, hatch and crossDoor, 331, 1970–2051 | Keep docket and evidence predicates before gauge discovery. No grate travel. Preserve leave, card, keeper death, successful latch access, night odds, jam and Heat. On returning to the apron preserve the loud-break confrontation and conditional laundry greeting. |
| Pump and ladders, 2209–2224, 3261, 3485–3504 | Annex to mains and back with the open shaft, including permitted entry from below. Stacks cellar and ladder form a separate pair. Cistern discovery requires its bulkhead. Preserve tunnel, cistern and ridge discovery. |
| Street actions, 2940–3128, 3843–3901 | Stark can send the player Downtown. Spittoon and ridge use their own doors or trail. The blast guard handles medical authority, writ, citizenship or guard bypass separately. Service uses its own door. Respect conditional refusals. |
| Return actions, 4751, 5193, 5329, 5624, 5713 | Tavern and ridge return to their Courtyard anchors. Service and Vault return Downtown. Cistern returns to mains. Preserve reverse landing clearance and any defeated occupants. |
| Barrier and checkpoint, 5873–6125 | Respect papers, revocation, lockdown, night, contraband, prior clearance and Heat. A remote challenge can first move the player to the Courtyard. Preserve the actual resistance zone and combat refusal before invoking any dialogue. |
| Arrest, 208–231, Barkus and relay | Escort to D01 Cell B with confiscation, revocation and confinement. Officer or relay releases locally. Preserve armory access, Della state and rejection of ordinary travel while held. |
| Summons, podium and chamber, 168–177, 4419–4570 | Day three at 18:00 when free and out of combat, report or defer for Heat. Preserve early proceedings, Swanson and lectern routes, entry and Plaza return. The service hatch and relay at 4705–4725 resolve distinct conditional outcomes, not ordinary wall crossings. |
| Automap, 6261–6335 | Thirteen conditional destinations, including visit and summons restrictions. The five district extensions require their own street origins. Keep the one-cell lab route separate from V03. |
| World road and campaign reentry | Courtyard road and applicable road command from gate, Courtyard or chamber. Preserve outcome and custody checks, actual departure, return and subsequent changes. Keep outward road independent of the inner closure. |
| Crossings, defeat, party and reload | Recompute landings around occupants, traps and current doors. Preserve discovery, visited state, death and hostility, hired or dismissed companions, drops, ambient sound, music and district arrival hooks. A fatal or absent actor cannot be reinstated by a room assignment. |

This is a structural survey. No outcome, hour, legacy save, party landing or proposed transfer has been certified by this pass. Selection was the open decision at submission. No migration, construction or removal is authorized.
