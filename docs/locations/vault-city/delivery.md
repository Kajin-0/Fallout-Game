# VC03 execution and review
[VC03](README.md) • Active checkpoint for future work

**Current state** · [P13 optional expeditions](p13.md) are ready for manual review. [P12](p12.md) covers Vault 8 Level One. [P11D Lot 09](p11d.md) closes the Council pass. [P11C](p11c.md) covers citizenship. [PERF01](perf01.md) covers Council frame pacing and the common conversation interface. [P11B](p11b.md) covers Council services and property. [P11A R1](p11a-r1.md) covers public court, crossings and continuous play. The last choice at court now starts the journey. [P11A](p11a.md) records the baseline. [P10D](p10d.md) records the integrated Downtown routes. [P10C](p10c.md) covers investigations. [P10B](p10b.md) covers services. [P10A](p10a.md) records the original district pass. The [P09 opening](p09.md) remains in place. [P08A–F](p08.md) services are live. [P06R3](p06r3.md) is complete and **P07** (seeded Courtyard optional finds, economy bounds, deposit preservation, and LOS/Sneak custody witness rules) is implemented and verified on the 19 live Courtyard storage units.

## Ordered work

| Pass | Boundaries and deliverable | Evidence required before advancing |
| --- | --- | --- |
| P01 | Reproduce the save deletion failure using disposable slots. Trace UI, storage and browser origin. Repair only the demonstrated cause. | Record create, overwrite, cancel delete, confirm delete, refresh, restart, import and load on the shipped launch path. Verify adjacent slots unchanged. |
| P02 | Survey the four comparable floors, original interiors, all current destinations and candidate opening rooms. No geometry edits. | Annotated street, interiors and normal camera views, A/B fit comparison, actual counts and chosen room IDs. User selects fit. |
| P03 | Freeze opening design, record identity and state destinations for all displaced functions. Classify all 18 records, 38 directions and scripted moves. | No unknown binding in the affected block. Review actor schedules, travel conditions, save migration and held areas. Explicit approval before relocation. |
| P04 | Implement ordinary Courtyard storage in place. Restore every approved unit, investigate both missing records and exercise named overrides. | Show empty, occupied, locked, already emptied and quest cases. Verify all 16 source dispositions and added lookalikes. Keep content modest. |
| P05 | Build just the approved starting street, safe spawn, public return, Toma, locker, real hatch and controlled Annex route. | New character walks the loop and back with Vance refusing, then permitting. Verify old start and inside saves, no accidental transfers. |
| P05R | Integrate C05, C03 and west Stacks. | [Review the three round trips, retained routes and tests](p05r.md). |
| P05R2 | Correct opening props, room assembly, actor loss and floor cost. | [Review installed art, placement tests, matched walks and wall-clock measurements](p05r2.md). |
| P06 | [Review the inhabited street](p06.md). Reuse eight existing residents and keep authored gates. | Compare shifts, rescue, death, absence, lockdown, party movement, restored orders and live performance. See the subsequent corrections below. |
| P06R | [Review the rescue, service and workday corrections](p06r.md). | Trace one Jacket from the awning to the bunk. Check both sides of the bar, the stall, closing and next morning. Stop for player review. |
| P06R2 | [Follow the working day](p06r2.md) and check [all 42 duties](p06r-cast.md). | Observe the whole shift, public crossing, saved passage, next morning and measured performance. Stop for player review. |
| P06R3 | [One local scale and living stock](p06r3.md). | Compare the turnout round trip, the freight lane and C04. Verify gait, Look, gate access and persistence on return. Stop for player review. |
| P07 | Author optional finds, tune value and verify existing property and theft behavior. | Legal, hidden and witnessed runs. Price ledger, no second rewards, one stateful discovery and a preserved deposit. |
| P08 | Connect clinic, trade, rail, board and Spittoon to visible activity. | Demonstrate a purchase, care, rumor, wager or refusal and return after a clock change. Test approved skill alternatives. |
| P09 | Freeze expansion. Play from character creation through the first fifteen minutes. | Uncut cold run and two divergent replays. Resolve blockers and obtain a direct playability verdict before touching Downtown. |
| P10 | Downtown only. Restore permit, Corrections, commerce, maintenance and evidence routes. Account for 41 source units. | Public, refused, imprisoned, released, revoked and covert approaches. Inspect Drawer 09 and legal return. |
| P11D | [Witnesses, summons and the floor](p11d.md) | Walk straight in, ask the price, hear the bids and step back. Check a changed allegiance and a delayed return. |
| P11C | [One sitting at Mercer’s desk](p11c.md) | Ask about the test, check a hold or a result, return to the paper and present earned proof. Stop for manual review. |
| P11B | [Explore the Council District](p11b.md) | Check the computer, counter, homes and custody. Stop for manual review. |
| P11A R1 | [Public court, same-floor auction and first contact](p11a-r1.md) | Review both sittings, visiting officials and civic gates. |
| P11A | [Council public floor, residents and workday](p11a.md) | Review the gallery, staff positions, parlor and both homes. The service pass is recorded above. |
| P11 | Council only. Public floor, examination, witnesses, summons and chamber. Account for 20 units. | Early and delayed hearing, denied exam, survival variants, all twelve outcomes and emergency exits. |
| [P12](p12.md) | Six people on the surveyed Vault 8 entrance floor. Check the shift locker and read your chart through the second door. | Show a legitimate medical visit with treatment or an autopsy clue, then a technical route with restricted records, refusal and exit. Reading the archive is distinct from risking the mainframe hack. The index never grants elevator access. |
| [P13](p13.md) | Optional expeditions. Keep Trix and the Cistern brood, the lost waybill on the Ridge, relay and companion consequences. | Make physical routes home easy to read. Keep detours optional and retired maps out. |
| P14 | Show earlier choices through existing people, shifts and prices where supported. No new quest chains. | Walk past the same people on two contrasting runs and compare their reactions. |
| P15 | Independent play from creation through playable departure. Try a direct run unprepared first, then an investigator and a troublemaker. | Record confusion, dull stretches and blockers. Automate the twelve outcomes, legacy saves and performance separately. No release without request. |

P14 and P15 remain future plans. Follow [Act I](../../story/01_ACT1_VAULT_CITY_BRIDGE.md) and [live bindings](people.md). Stop each pass for review as soon as the player can see the result. Keep the scope fixed and the player free of extra paperwork.

## P01 • Manual review

M01 routes both Field menu choices and F7 to Travel Records. Before the fix, occupied journals offered no deletion control and the campaign store had no removal operation. The Delete key did nothing. Runtime checkpoint `cc8f417` adds a confirmed Delete action to occupied manual journals. It checks the displayed entry against storage, removes only that journal key, verifies absence and refreshes the list. Automatic, Quick save, Previous and imported district originals remain available.

1. Launch M01 with a fresh browser profile. Use **Options → Save game** to save in Journal I and II. Overwrite I. Open **Load game** or press **F7**.
2. Click **Delete** beside I. Check the journal, character, place and time. Cancel and load each entry. Repeat and confirm for I. Its row should immediately say **Empty**.
3. Reopen M01 in the same profile, host and port. Check I stays empty, II loads and I accepts a new save. Previous can still load the earlier version of I.

Linux Chromium on an isolated M01 release stage passed these steps, empty manual slots, export and reimport, a synthetic v21 copy, malformed import, stale entries and storage failures. Run `qa_journals.cjs` with the local Mapper URL and a private `GATE_PROOF` directory. Windows remains unverified. Stop here for review.

## P02 • Historical submission and subsequent selection

30 December 2026 · Survey only · Baseline `ef580e9` · [Survey result](p02-survey.md) at `51c3129`. Authorization covered research and proposals. The initial submission awaited a decision.

Compared the four supplied floors with the P01 M01 stage (runtime checkpoint `cc8f417`, CAM01 and existing overlays). Verified 13,513 installed files and 174 aliases. Checked 36 places, 73 spaces including open approaches, both sides of 67 doors, 78 comparable storage candidates, 91 placements, 18 records and 38 directed references. Traced scripted routes separately. Walked the current street and clinic with pointer input in Chromium. Recorded the same centered CAM01 view for each proposal. The private historical atlas, A, B and comparison contain annotated mockups. No new building or scene was tested.

**Original comparison.** A keeps the clinic intact. B gives the bunk privacy but needs a new service aperture. The first estimates of 69 and 119 steps put the locker away from the fence mentioned by Toma. The recommended adjustment moves the only locker to 04F, giving 93 and 123 estimated steps respectively. The guard is screened on approach in both. Keeper clearance, secure equipment fit, party and queue clearance, patrol visibility, night behavior and the proposed cellar landing are unproven. Keep all existing interiors and permissions. Stop for review.

**Subsequent User decision** — A with 04F replacing 04. Preserve the original [survey](p02-survey.md) as submitted. The choice is closed.

## P03 • Design frozen for User review

30 December 2026 · Documentation only · Baseline `b76df3d` · [Plan](p03.md) and [migration schedule](p03-migration.md) at checkpoint `f0e89e9`. User authorization covered planning and Git integration only. Keep both clinic rooms, C06 work frontage, sheltered Toma and visible C05 intake. All custom layouts leave the target design. Current routes, maps and saves remain in service.

Rechecked 18 bound records against P02, all 38 directions and the additional world road, 91 placements, 77 counters, five one-use actions, 97 doors, 202 details and 111 examine bindings. Matched 16 Courtyard storage identities including two script aliases. Checked unique keys, reverse sides, hearing references, document links and unchanged production. Private evidence consists of source comparisons, walking graphs, sight samples and footprint masks. No build, save migration or playable certification.

**Review decision** — reserve W1 for two beds on the connected west street. No immediate tent wing passed the tested 5 × 4 footprints. W1 preserves the static 93-step loop and all 121 Courtyard margin cells. Full housing, larger W6, perimeter growth, threat isolation and C05 secure fit remain held. Test light, shelter, witnesses, follower clearance, landings and every displaced callback before any cutover. P04 would cover ordinary storage in place only. P05 relocation requires separate approval. Stop here.

## P04 • In-place Courtyard search ready for manual review

30 December 2026 · User authorized storage only. Baseline `287a39f`, first implementation `569a13c`, tested runtime `e826e7c`. [Decisions and reproduction](p04.md) · [Reviewed register](storage.csv). All 14 direct matches and two aliases opened, plus one paired computer desk and one street desk. Eighteen unique units, 49 tested working sides on the open grid. Existing authored and quest inventories stay separate. No new loot or movement of objects.

Matched private videos show the previous descriptions and the new two-panel searches. Tested deposit and retrieval, quickload, restart and district return, separate neighboring stock, access denial, interruption, current scripts, work release and P01 controls in Linux Chromium. Isolated positions and injected edge cases are identified in the record. Manual and Windows review remain open. No approval for relocation or another pass.

## P05 • Courtyard opening and Use

30 December 2026 · Based on P04 `21aec29`. The User authorized this opening, animation correction and gameplay evidence. [Placement, compatibility, tests and limitations](p05.md). Use a fresh character for A. Continue a pre-P05 character to check the old edition. W1, longer-term staffing, permanent secure capacity and layout retirements remain held. Private recordings and receipts stay outside the repository.

## P05R • Three connected ground floors

30 December 2026 · [Walks and test record](p05r.md) · [Crossing register](p05r-crossings.csv). Fresh M01 campaigns use the expanded C05 office, C03 tavern and west bunkhouse on the same Courtyard floor. Preserve all previous save editions. Review the loaded street, foreground masks, party clearance and measured frame cost. The approval supersedes the W1 reservation above for the constructed opening only.

## P07 • Seeded Courtyard optional finds & property custody

30 December 2026 · Implemented in [courtyard.mjs](../../../servants/mapper/frontier/districts/courtyard.mjs) and [bridge.mjs](../../../servants/mapper/frontier/bridge.mjs), verified by [test-courtyard.mjs](../../../servants/mapper/test-courtyard.mjs) and [test_courtyard_p07.mjs](../../../servants/mapper/test_courtyard_p07.mjs). Each campaign rolls a stable per-campaign `courtyardSeed` once (never rerolling on reopen, reload, or district revisit) across the 19 live Courtyard shelves, bookcases, desks, table supplies, lockers, and footlocker: **8 units (42.1%) stay empty** (including authored shortages at `59516`, `62236`, `79552`) and **11 units (57.9%)** hold room-appropriate starting-location items (food, drink, personal odds and ends, flares, rope, shovel, small petty cash, minimal 10mm rounds in official Field Post/Annex spots, and at most 1 uncommon item per campaign). Zero Stimpaks, combat weapons, armor, skill books, or quest papers spawn, keeping legal finds (~`$81` avg retail / ~`$28–$32` resale) well below Toma's Stimpak threshold. Owned containers (`C01a`, `C02b`, `C03b`, `C05`, `C07`) trigger at most one theft witness event per unit only when taking non-deposited stock within clear line-of-sight and perception cone (opaque walls, closed doors, off-shift/dead owners, Sneak, and reclaiming player deposits never trigger penalties). C10's footlocker logs a one-time ambient discovery note.

## P08A–F · Courtyard services

30 December 2026 · Approved gameplay scope from baseline `176270f`. [Actions, alternatives and evidence](p08.md) · Runtime `e7d92e3`. Check the clinic and Bram on both sides of closing, the Spittoon introduction, notice through payment, Archives and property, and a second build. The activities remain optional. Existing story deadlines still apply. Stop for manual review.

## P09 · First fifteen minutes

30 December 2026 · Approved opening fixes only, from SMG baseline `583ec65`. [Playthroughs, measurements and outstanding checks](p09.md) · Runtime `e1fe77e`, browser and route tests `45171bd`. Three fresh automated starts reached a voluntary conversation within nine seconds of arrival. Review Bram inside C01, the moving freight hand, Vance and the public auction terminal. The supplied female run matches the approved bank and remains unchanged. Review the three continuous fifteen-minute takes before deciding on expansion.

## P10A · Inhabited Downtown

31 December 2026 · [District register and checks](p10a.md) · Allocation, shop counters, taproom, homes and public garden are on VCTYDWTN floor zero. Retain the outlying residential terrace, lower workshop, medical and Council boundaries. The [storage register](storage.csv) distinguishes 31 ordinary searches from four protected details and six holds. Review the fixed overnight posts, household boundaries and recorded limitations. No later pass authorized here.

## P10B · Everyday services

31 December 2026 · [Review the service route, six storage holds and test results](p10b.md). Check the hatch round trip, the two spindle choices, closing time and both sides of Cell B. The existing gate and story decisions remain in effect. Stop for review.

## P10C · Politics and investigations

31 December 2026 · [Route checks and limits](p10c.md) · From 82e9093 through gameplay checkpoint 97b3095. Review the Commission and Registry separately. Reload while detained, compare release with escape, and try returning with revoked papers. Compare two independent findings with an uncorroborated accusation.

## P10D · Integrated Downtown play

31 December 2026 · Approved from `e3192be`. [Review the six journeys and checks](p10d.md). Valerie now works through the Maintenance street door. The P10B hatch route survives only for returning journals. A detained player may confirm four hours of processing with Barkus or the relay, reclaim property and walk back to the Courtyard. The hearing, the witness and the pass remain separate decisions. Stop for player review.

## Acceptance instruments

**Save safety.** Work on copies. Record browser, host, port, origin, profile, schema, slot ID and storage backend without exposing personal data. Test two distinct saves with similar display names. Confirm cancel by reloading both. Delete one by stable ID and check the storage record and visible list after a restart. Export/import where supported and test corrupted input in isolation. Check unavailable storage and write failure. Never fix a missing slot by clearing all storage. If the cause is specific to Windows, provide a precise reproduction and leave that platform unverified until tested.

**Human play.** Use the normal launcher, public controls, current private overlays and CAM01. No debug travel, coordinates, scripted dialogue skips, guides or position injection in acceptance footage. Record the first wrong turn. Ask an unfamiliar tester to find help, search for something useful and return to work without naming destinations. Record time, wrong clicks, transfers, what the player believed and whether the route was found unaided. Automated input is a separate regression tool. If no independent tester is available, mark human review pending.

**Three play styles.** Run a compassionate medic, a curious thief and a low-IN practical character. Include both player bodies, companions and an empty party across the suite. Also exercise walking away from Toma, day two, gate refusal, prison, a violent branch and a lawful hearing. Use old saves for expensive branch testing. Never substitute a late save for the opening run.

| Measure | Proposed review target | Method |
| --- | --- | --- |
| Orientation | Useful voluntary interaction within 90 seconds and return without coaching | Cold run, exclude creation and menu reading, report actual time |
| Agency | Three optional discoveries and two consequential decisions available by minute 15 | Demonstrate across routes. Do not require every player to encounter them. |
| Storage | All visible candidates adjudicated, 10–20 nearby where physical layout supports them | Count distinct usable units, explain lower count before adding furniture |
| Skills | Eight different noncombat opportunities across opening neighborhood and services | Show cue, attempt, success or refusal and fallback |
| Circulation | Zero accidental transfers, blocked critical approaches or bouncing arrivals | Walk and run, both directions, path past edge and full party |
| State | Zero duplicated actors, items, lost deposits or unexpected outcome differences | Before and after save comparison and second reload |
| Performance | Flag over 5% median FPS loss or over 10% p95 frame-time growth, investigate every stall over 250 ms | Three equal traversals per build, same hardware, zoom and route. Report cold and warm separately. |

These are design checks, not historical benchmarks. Report P50, P95, P99, worst frame, stalls over 50 and 100 ms and activation delays. Compare browser and OS separately. Never hide a hitch with a video cut or average away a reproducible blocker.

## Stop and handoff

A lost save, unreachable route, accidental grid, missed story state or duplicate reward blocks promotion. Record cosmetic defects and defer them unless they conceal an interaction. Keep unrelated work intact. Test the combined tip per [project rules](../../../AGENTS.md), push compatible changes, merge and verify local and remote main. Preserve unresolved work separately. Record source SHA separately from the tested build.

For each pass append date, scope, approval, baseline, result SHA, tests, actual measures, evidence, defects, disposition and the next decision here. Store private clips and annotated sheets outside Git. Provide matched before and after video plus a normal-speed uninterrupted run when relevant. No giant build, unrelated editor or reference packs. If a release is requested, follow the cumulative update policy.

### Single-pass dispatch template

> Execute only VC03-P__ after confirming explicit authorization. Read VC03, the affected registers, project rules and relevant story entries. State the approved change and player-visible test. Preserve current working behavior outside scope. Capture baseline evidence first. Use the real launcher and disposable saves. Do not start persistent mode or a subsequent pass. If a design choice is unresolved, stop that change and report the exact decision with evidence. Update the registers and checkpoint, verify compatible work on GitHub main and report what a player can actually do. Stop for review.
