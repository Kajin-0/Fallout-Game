# Vault City · Arrived Safely

**Story Bible 16.2 · VC04–VC06 · Agent implementation plan**

31 December 2026 · Implementation plan · No implementation authorized by this document

[Vault City](README.md) · [Story 16.2](../../story/r16/PLAN.md) · [Agent register](VC04-VC06-Register.tsv) · [Interactive guide](VC04-VC06-Guide.html) (download and open locally)

## What the player sees first

**Processing Yard, Vault City. July 25, 2274 at 08:30.** The loudspeaker asks people to report servants wearing Citizens’ clothes. The people underneath it have their hands full of other people’s trousers. The player is already a bond servant and can walk immediately. Thirteen comes from the suit. Lot Nine is the place in the sale.

Keep the M01 starting street in `outerCourtyard`, hex **(121, 155)**, with Toma under the wash awning. Approaching him is a choice. A player who walks straight past him, leaves their origin unanswered and skips the laundry can still take the floor. Compare [the street definition](https://github.com/Kajin-0/Fallout-Game/blob/5910605b429fdd5e03895b9e58fdc897907b6e34/servants/mapper/frontier/districts/work-street.mjs#L5) and [the launch path](https://github.com/Kajin-0/Fallout-Game/blob/5910605b429fdd5e03895b9e58fdc897907b6e34/servants/mapper/frontier/bridge.mjs#L78) before any placement change.

## Budget and boundaries

| Campaign | Phases | Edit | Add | Changes | Keep checks | Completion evidence |
|---|---:|---:|---:|---:|---:|---|
| VC04 · First visit and Cass | 15 | 46 | 23 | 69 | 25 | Twelve rulings, free exploration, no loss of legacy access |
| VC05 · Outbound and immediate return | 8 | 14 | 25 | 39 | 7 | Real cart, scales, rider checks, approach alternatives and walk back |
| VC06 · Later city visits | 12 | 35 | 33 | 68 | 10 | Two trips, an independent escape, enforceable public choices and a stoppable machine |
| **Total** | **35** | **95** | **81** | **176** | **42** | **218 in-scope audit rows, each assigned once** |

Changes are independently testable units from the audit. Both speech variants, failure and reload tests stay with the interaction. One scene can take longer than many text changes. The ten shared engineering checks below are prerequisites, outside the 176. The register also carries nine outside-scope rows for traceability.

**First authorized task when work begins** — VC04-P01 only. Reproduce the existing build in a disposable location. Stop with a verified baseline or the exact reason it could not be recreated. No automatic continuation or persistent run.

## Order of work

Phase IDs are stable assignment names. In the cards below, 04-11 means VC04-P11. P07 on its own means a story page. R08 means the existing task in `docs/story/r16/tasks.tsv`. VC03-P14 and VC03-P15 are older city work.

| Step | Run these phases after authorization | Why this order matters |
|---|---|---|
| Foundation | VC04-P01, then P02, then P03 | R00 freezes the build. R01–04 may run in parallel. R05 requires accepted R01 and R02. |
| First encounters | VC04-P04 in parallel with P05–P11 after their gates. P12 can run once its two inputs exist. | The road clock and the first city interactions can progress independently. Serialise shared files. |
| Close the investigation | **VC05-P01** after VC04-P11 | The optional Ridge scene is charged to VC05. Its evidence finishes R08 before the hearing. This does not make the trip compulsory in play. |
| Finish the ruling | VC04-P13 and P14, then **VC05-P02**, then VC04-P15 | The sold player must reach the cart. R09 owns the destination and retriable handoff. R10 owns what the scales do upon arrival. |
| Follow the trucks | VC05-P03, then P04 and P05 in separate files, then P06–P08 | R10 must leave a way back before a forced departure. Register the warning once. |
| Return without a showdown | VC06-P01–P05 | R15 can use the existing city again before the public confrontation is available. R16 needs the external personal ending. |
| First complete route | **External R17 integration gate** | R14 and R16 must both be accepted. Prove the journey, rescue or refusal and return on foot. |
| Public choices | VC06-P06–P07 and P08–P09 can advance separately after their external gates | R25 needs R18 and R21. R26 needs R19 and R21. Only the Home owner integrates overlapping geometry. |
| Resolution | VC06-P10, P11, P12 | R27 needs R20, R23, R24, R25 and R26. Deliver local evidence to R28–R29. R30 release is separate. |

When a handoff spans campaigns, commit to the same shared state contract before either side writes to it. A phase can prove its local work and leave an integration check open. Mark the parent R task accepted only after **all** its original evidence is present. Never pass an incomplete R ID to the ready check.

## Baseline and what must survive

The [audit snapshot](https://github.com/Kajin-0/Fallout-Game/commit/7e821091b9e4c891436e20e30584d1b3e6bc6f78) contains the 16.2 story. This plan was prepared against [5910605b](https://github.com/Kajin-0/Fallout-Game/commit/5910605b429fdd5e03895b9e58fdc897907b6e34). The story, city docs, data and frontier code were unchanged between them. New environment work means the actual baseline must be remeasured. Never reset to an older revision to match this plan.

The last city handoff recorded VC03-P13 at `6469b3e` for manual review. Its installed M01 runtime was reported byte-equivalent at `cefaa07`. The historical evidence covers 36 story and 10 mechanics/exit tests, 13,647 files and 160 shared art paths. Those are historical results. The old disposable projections were retired. Native Windows behavior, unassisted early combat balance and current-build performance remain unproven.

| VC03 asset | Preserve and verify in a matched before/after run |
|---|---|
| Street and workday | Same start, Annex guards, Stacks, clinic, Custody, tunnels, merchants, access and curfew. Compare all 42 duty definitions and their conditional presence. Exactly one live Toma after rescue. |
| P11A–P11D | 44 Council placements, 20 property keys, 26 fixtures. Check 14 possible posts and four conditional visitors under the proper schedules. Same west gallery, walkable aisle, automatic doors in both directions, roof cuts, cover, seats, examination and service access. |
| P12 | Six existing Vault 8 staff positions, D15 refusal and exit, both doors, medicine, autopsy, locker medbay/0/survey-167692 and separate archive and live-write rights. |
| P13 | Dry retreat, unforced brood fight, Trix’s temporary aid and separate recruitment. Keep the board’s 120 for all three kills and 85 for the waybill, each paid once. Preserve signs, separate relay decisions, older stamp imports and wounds. |
| P14 and P15 | Still listed as future VC03 work. Collect paired reactions, shifts and prices during the new visits. Cold-play direct, investigator and troublemaker routes. Credit only proven overlap. Keep outstanding old work visible. |
| Art and gameplay | Retain actors, bodies, skins, approved rigs, voices, barks, camera, movement, AP rules and private audio. Preserve original first meetings, including Latch and Buzzer. Keep Ruthie parked. No permanent HUD, compulsory pauses, model replacements or automatic teleports. |

A fixture count describes the base definition. Do not force actors to attend at the wrong hour or bring them back from the dead to match it. A required temporary change must have a cause, an observable result and a tested departure or return state.

## Atmosphere in play

Use the [campaign directions in AGENTS.md](../../../AGENTS.md#wasteland-atmosphere) on the routes already being tested. Preserve VC03 placement, movement, sound, optional meetings and ordinary services. Each card’s atmosphere check belongs to its existing acceptance evidence. Keep the 35 phases, 176 changes, 42 protections and current dependencies. These checks authorize no extra scenes, encounter changes or rewrites.

- **VC04 · A prosperous city sells people** — Compare the direct route with an investigation. The loudspeaker, work in progress and the price of a person should carry the point even if the player ignores every favor. Protect the jokes and the kindness the player can find by stopping.
- **VC05 · Beyond the walls** — Compare walking free, being hunted and escaping custody. A real threat has a cause and a way to respond. Leave ordinary travel room to breathe. Five Cups and The Last Knock show how an unattended place can tell a story. Keep both on their existing routes, off the direct highway.
- **VC06 · Back on the same streets** — Return by the same approach after different choices. Check who is working, who is missing, who eats, who can still leave and who profits. Let a successful rescue stand. An empty room can speak for a loss.

Use the same save, approach, zoom and shift when comparing builds. For opposite histories, name the decision that differs. Record the phase, route, observable detail, what the player could skip and the result on return where applicable. Use the existing log or a timestamp in existing footage. Mark required evidence blocked if unavailable. Keep inherited gaps separate from regressions.

## How to assign a phase

One integrator keeps the assignment list and serializes edits to shared files. Agent roles can be combined by one person. Each active writer needs an isolated checkout, scratch directory, port, accepted base and named paths. If the branch moved, compare its actual changes and rerun affected checks before combining.

| Owner | Sole write boundary |
|---|---|
| Integration | Branch reconciliation, generated manifests, build identity, launchers, private staging, preservation evidence and combined review |
| Save | main, records, slots, saves, continuity and charter/proof. Campaign format, validation and restoration |
| City | servants/data including dialogs.js, resident hooks, local interactions and ruling. Others submit changes to this owner |
| Road | bond, roads, almanac, pipeline, pursuit, time and shared travel. Own the single returnCity action |
| Home | homecoming, gate, verdict, admissions, oath and crossing geometry. Coordinate with Map for the actual floor build |
| Map and Speech | Map owns the source project, collision and one compile. Speech owns runtime, social, counter, line disposition and timing. City binds district lines |
| Trade, Yard and Party | Trade owns freight and watch. Yard owns railhead, yard and gold. Party owns march, people and companion movement. Each supplies facts to the other owners |
| Works and Endings | Works owns current and under. Endings owns settle and plates. Neither creates an alternate roster or bank |
| QA | Independent tests, fixtures and observed failures. Review a separate combined checkout without author shortcuts |

Each row in `VC04-VC06-Register.tsv` supplies the audit ID, phase, anchor, existing behavior, delta and acceptance check. An anchor is a starting point for tracing callers. For example, the later bridge is a reference for the new opening view. Source line numbers refer to the audit revision. Resolve symbols again on the chosen parent. The step number follows the suggested serial order. References to 05-01 and 05-02 inside VC04 are intentional. One primary editor owns each file even if the phase lists two roles.

### Reusable assignment prompt

> Work only on the authorized phase in the VC04–VC06 plan. Read the prerequisite evidence, matching register rows and “Atmosphere in play”. Include the card’s atmosphere check in the assigned replay. Preserve intentional silence and let the player refuse or miss optional material. Reproduce the old behavior in the correct campaign before changing it. Read AGENTS.md, MASTER_PLAN.md, PROGRESS.md, the active story books, docs/story/r16/PLAN.md, state.md, validation.md, the page and its two neighbors. Generate the owning R brief. Claim only the agreed files. Preserve the existing city, discovery, optional paths and other agents’ work. Show the result in the playable build. Test the negative path first, then success, interruption, reload and return. Record exact observed outcomes and the shortest reproduction for any failure. Supply the phase’s evidence, respect the project’s delivery rules for authorized implementation, then stop. Do not begin the next phase or change the default campaign.

For VC04-P01 the assignment is read-only inventory and baseline reproduction. For review phases the reviewer files findings with the owner and does not quietly patch the candidate. Implementation, merge and distribution are distinct permissions. This planning pass authorizes none of them.

### Evidence for every player interaction

1. Identify the local map and actor IDs, approaches, range, schedule, item ownership and existing save behavior. Confirm the speaker can know what they say.
2. Demonstrate a normal choice, IN 1–3 wording or gesture, refusal, failure, interruption, hostility and one alternate approach where applicable. Include walking away. A dead or missing contact cannot supply new facts.
3. Inspect without spending. Recheck the live actor, object, witness, price, capacity and consent when the player commits. Pay or transfer once. Show the consequence in the world and in Review or the journal as appropriate.
4. Save immediately before and after at legal settled boundaries, restart, return by another route and compare. For combat, use turn assertions between the last and next legal saves. No mid-combat saving.
5. On any new space record arrival hex, facing, occupied cells, door pairs, visibility, cover and escape. Exercise six facings and a civilian in the line of fire. Verify interactions at gameplay zoom, including min/max display modes. No coordinate invented from prose.

## Shared engineering checks

The ten checks are shared dependencies across locations. They do not add ten more city interactions. R05 implements the storage and action contract. R06 supplies road semantics to the same validators.

| Check | Assignment | Shared action | Pass condition |
|---|---|---|---|
| S01 · Campaign selection and save names | R05 | Choose the campaign at creation and give 16 its own revision, five slots and backups. Keep 15 selectable. | Start both campaigns, overwrite all five new slots and verify the old slots are byte-for-byte unchanged. |
| S02 · Save format and version checks | R02 + R05 | Initialize 16 before first capture. Dispatch bounded reads by campaign and schema before applying migrations. Keep legacy imports on their supported path. | Reject malformed, mismatched and truncated records before changing the live session. |
| S03 · District and road round trip | R05 | Preserve the new state across serialization, restores and settled captures in either direction. | Load after a verdict and a return, verify one inventory, world positions and one clock, then simulate storage failure. |
| S04 · Action commit and replay | R05 | Commit a validated action once. Recheck availability, ownership, party and payment on the current state before applying it. | Reload or retry after selling a card, leaving a speaker or paying a fee. No duplicate object, reward or payment. |
| S05 · People, custody and alternate placements | R02 + R05 | Write a single result per person for location, equipment, health and custody. Retire other placements on departure or death. | Check a displaced worker, Cass and a dead official across both representations. Preserve loot and prior testimony. |
| S06 · Proof, messages and possession | R02 + R05 | Persist identities of objects and runs separately from claims, recipients and permission to pass on news. | An intercepted original reaches no family, a listener remembers it, and another Truck 4 cannot release this batch. |
| S07 · Calendar and display | R06 | Keep the normal clock, shifts, summons and local appointments. Disconnect the filing countdown, vote and dated automatic consequences in 16. | Wait beyond the old 55, 60 and 80 day marks. No filing, campaign deadline or silent dispatch. Local work still changes. |
| S08 · Road menus and travel | R06 | Use real arrival, route permission and trip bounds. Pass a single eligibility result to every travel surface. | Try to bypass the post with fast travel. Resume an interrupted valid journey without a filing. |
| S09 · Arrival and time effects | R06 | Refresh from earned facts. Prevent a visit or time advance from granting stories, settling disputes or moving an uncommitted shipment. | Walk away and come back, reload and wait. Unaccepted offers remain unaccepted. |
| S10 · Campaign validation | R02 + R06 | Check the new campaign’s valid dependencies separately while retaining common geometry, inventory and health validation. | Accept a legitimate no-filing arrival and reject impossible aliases, missing item ownership and impossible travel times. |


The R16 frontier envelope is v2 with campaign 16 and story schema 1. Retain the R15 v1 reader, district v21, Mapper journey v2 and road v1. Initialize before the first capture. Use one hero, one spendable inventory and a synchronized clock. Keep the 2,400,000-character campaign and 2,000,000-character Mapper limits. Never put an empty R16 object on a legacy save.

## Phase index in recommended execution order

The order below allows one agent to proceed serially. Parallel teams can use the prerequisites on each card. An external gate stays open until its independent owner supplies an accepted commit. R task dependencies in the repository override apparent readiness from the phase number. The effort columns count changes and protection checks separately.

| Step | Phase | Player result or gate | Edits | Adds | Keep |
|---|---|---|---|---|---|
| 1 | VC04-P01 | Pin the working city | 0 | 0 | 0 |
| 2 | VC04-P02 | Freeze the comparison cases | 0 | 0 | 0 |
| 3 | VC04-P03 | Keep old saves playable | 0 | 0 | 0 |
| 4 | VC04-P04 | Separate the road from the deadline | 0 | 0 | 0 |
| 5 | VC04-P05 | Intake, Toma and the six origins | 7 | 2 | 3 |
| 6 | VC04-P06 | Show the freight blade | 0 | 2 | 0 |
| 7 | VC04-P07 | Follow Connar’s trail or walk past | 5 | 0 | 2 |
| 8 | VC04-P08 | Edie and the day-two count | 4 | 2 | 1 |
| 9 | VC04-P09 | Nadia, Mira and Caleb’s card | 1 | 9 | 3 |
| 10 | VC04-P10 | Drawer 09 and the missing witness | 5 | 2 | 1 |
| 11 | VC04-P11 | Guthrie, Vault 8 and the Ridge leads | 14 | 0 | 2 |
| 12 | VC05-P01 | Optional Perimeter Ridge | 3 | 1 | 0 |
| 13 | VC04-P12 | Cass at the Spittoon | 1 | 1 | 0 |
| 14 | VC04-P13 | Rehearse the gallery and the summons | 2 | 5 | 8 |
| 15 | VC04-P14 | Settle all twelve rulings | 7 | 0 | 5 |
| 16 | VC05-P02 | Escape the Corrections cart | 3 | 1 | 4 |
| 17 | VC04-P15 | Protect the opening as a whole | 0 | 0 | 0 |
| 18 | VC05-P03 | Arrive at the scales and meet Fitch | 5 | 1 | 2 |
| 19 | VC05-P04 | Catch a false delivery | 0 | 6 | 0 |
| 20 | VC05-P05 | Build the highway checkpoint | 1 | 7 | 0 |
| 21 | VC05-P06 | Bypass, negotiate or walk away | 1 | 6 | 1 |
| 22 | VC05-P07 | Walk straight back and warn people | 1 | 3 | 0 |
| 23 | VC05-P08 | Prove departure and return | 0 | 0 | 0 |
| 24 | VC06-P01 | Bring news to the washhouse | 1 | 2 | 1 |
| 25 | VC06-P02 | Expose the shift or keep it quiet | 0 | 6 | 0 |
| 26 | VC06-P03 | Return lane, kitchen and lift | 4 | 4 | 1 |
| 27 | VC06-P04 | Reach the pens and open the right truck | 2 | 5 | 1 |
| 28 | VC06-P05 | Let the player leave on their own terms | 0 | 1 | 0 |
| 29 | VC06-P06 | Decide who hears the call | 1 | 6 | 0 |
| 30 | VC06-P07 | Use the same gallery twice | 8 | 2 | 2 |
| 31 | VC06-P08 | Stop the Chief before or after activation | 3 | 3 | 3 |
| 32 | VC06-P09 | Keep the wet and electrical routes viable | 7 | 1 | 0 |
| 33 | VC06-P10 | Settle the freight account | 2 | 2 | 1 |
| 34 | VC06-P11 | Choose who controls the crossing | 7 | 1 | 1 |
| 35 | VC06-P12 | Verify the whole city on return | 0 | 0 | 0 |


## Agent assignments

The scene and path references are inspection starting points. Unless already qualified, module names are under servants/mapper, data paths under servants, and story planning files under docs/story/r16. Use the register for exact repository paths and pinned source links. Each audit row’s acceptance check is required in addition to its phase test. Check the ordinary and low-IN choices in branches.tsv, manuscript lines and objects in dialogue.tsv, additional drafts in voices.md and legacy instructions in legacy.tsv.

## VC04 · First visit and auction

### VC04-P01 · Pin the working city

**Integration** · R00 · Shared · 0 edits / 0 additions / 0 keep checks

- **Start after** — Start only on authorization
- **Register** — Shared or review
- **Trace** — docs/locations/vault-city/delivery.md, AGENTS.md, PROGRESS.md

Recover the last installed city and compare it with a clean staging of the selected upstream revision. Record worktrees, owners, edition, overlay hashes and test commands. Make disposable copies of auto, quick, I, II, III and their backups. No implementation in this pass.

**Acceptance** — Reproduce one normal walk from creation to the gallery and a save reload. Hash old slots, record donor and staging identities and identify every pre-existing failure. Inspect untracked inputs without touching them. Stop here if prior staging cannot be reproduced.

**Atmosphere check** — On the existing walk, note one ordinary work routine and where control or sound changes. Record the baseline as found, including gaps. Leave the build untouched.

**Return to the lead** — Private baseline manifest, command log, before counts, city and return map views, trace, issue log, phase claims and rollback rehearsal.

### VC04-P02 · Freeze the comparison cases

**QA + Save + Map + Speech** · R01–04 · Shared · 0 edits / 0 additions / 0 keep checks

- **Start after** — 04-01 and accepted R00
- **Register** — Shared or review
- **Trace** — docs/story/r16/tasks.tsv, state.md, legacy.tsv, locations.tsv, validation.md

Run four parallel reviews with separate outputs. QA freezes the old behavior and creates separate failing 16.2 checks. Save specifies state and invalid imports. Map records doors, floor aliases and six-direction paths. Speech assigns every source, variant, prop and transcript to its existing speaker.

**Acceptance** — Reproduce 12 death reports and 11 × 60 plus 1 × 55 days in old fixtures. Preserve 42 eligible and 14 blocked charter cases. Locate all 48 F rows, classify the full R04 queue and record out-of-city owners. Show the same west-gallery threshold and P13 routes in the actual build. R01–04 need their full task evidence before each is accepted.

**Atmosphere check** — Identify the owner of each existing warning, idle bark and optional exchange the review touches. Distinguish a deliberate pause from a missing cue. Flag any early placement of Latch or Buzzer.

**Return to the lead** — Four separate review records, cold-start control saves, text ownership and marked map views.

### VC04-P03 · Keep old saves playable

**Save** · R05 · Shared · 0 edits / 0 additions / 0 keep checks

- **Start after** — Accepted R01 + R02
- **Register** — Shared or review
- **Trace** — frontier/main.mjs, records.mjs, slots.mjs, bridge.mjs, charter/proof.mjs and mapper/saves.mjs

Create the isolated opt-in campaign before the first district snapshot. Preserve the original default. Implement S01–S06 and the save side of S10. Hand the road validator to R06 through its owner. Route writes through one validated commit. Version-check before legacy repairs.

**Acceptance** — Restore five slots and recovery copies in each mode. Reject the wrong project, revision or schema, duplicate person, negative load, corrupt or truncated data and failed storage without replacing the live run. Cross districts twice, reload after an interrupted action and confirm identical inventory, clock, location and old-slot hashes.

**Atmosphere check** — Use the displaced or dead contact in the save cases. On return or slot change, check location, belongings and witnesses. No greeting from an absent speaker.

**Return to the lead** — Two-mode compatibility matrix, invalid inputs, round-trip diff and successful rollback.

### VC04-P04 · Separate the road from the deadline

**Road + Save** · R06 · Shared · 0 edits / 0 additions / 0 keep checks

- **Start after** — Accepted R05
- **Register** — Shared or review
- **Trace** — frontier/almanac.mjs, roads.mjs, main.mjs, accrual.mjs, bond.mjs, continuity.mjs and charter/proof.mjs

Implement S07–S09 and finish S10 with the Save owner. Replace filing-based permission at the road, menu, HUD, trip, validation and time callbacks. Retire automatic elections, transfers, launches and winter consequences in 16. Preserve normal local time and real commitments. Supply the neutral arrival interface for the court and scales.

**Acceptance** — Wait past days 30, 45, 50, 55, 60, 72 and 80 in 16. No automatic death, release, seizure, hearing verdict or regional loss. Curfew, count and summons still work. Verify three days of normal walking to Reno and interrupted travel. Reproduce old dates only in 15.

**Atmosphere check** — Wait through a shift and travel normally. Local routines still change. No filing threat, seasonal disaster or invented urgency fills the quiet days.

**Return to the lead** — Clock diff, route permission truth table, no-filing reload and unchanged legacy suite.

### VC04-P05 · Intake, Toma and the six origins

**City** · R07 · P03 · 7 edits / 2 additions / 3 keep checks

- **Start after** — Accepted R03 + R04 + R05
- **Register** — VC-001–VC-005, VC-008–VC-014
- **Trace** — data/awning.js, data/dialogs.js, data/items.js, frontier/bond.mjs, frontier/districts/work-street.mjs, frontier/bridge.mjs

Start on the existing street at (121, 155) beside the wash awning. Preserve the staffed counter and unforced errands. Teach Nine versus Thirteen from the tag, envelope and hem. Give Toma his first handoff and reachable aid. Use the same origin decision at the awning and departure.

**Acceptance** — Start at 08:30 on 25 July 2274. Walk past Toma without opening dialogue. Try ages 16 and 45, six origins and silence at IN 3/4, closing the prompt and swapping slots. Test Doctor 29/30, First Aid 34/35, sold shot, midnight and first arrival on day two. First gift 35 XP once, cold recovery 20 XP once, never both. No forced ancestry or survivor speech after death.

**Atmosphere check** — Walk past Toma under the loudspeaker, then approach on another run. The trousers, the beating and the resale value of his last Stimpak can speak for themselves. No automatic conversation.

**Return to the lead** — Fresh saves for rescue, abandonment and silence, exposed and covered suit, key and XP deltas.

### VC04-P06 · Show the freight blade

**Map + City** · R07 · P03 · 0 edits / 2 additions / 0 keep checks

- **Start after** — 04-05
- **Register** — VC-006–VC-007
- **Trace** — frontier/charter/homecoming.mjs

Use a sightline from the existing yard to show an amber warning, wreck and sweep. Share the warning rhythm and collision definition with 06-08. Keep a safe curb and the seller trading. No compulsory camera takeover.

**Acceptance** — Measure the occupied cells from six facings. Cross safely outside the sweep. Trade and leave during the demonstration. Arrive late, reload and enter during combat. The wreck clears only once, scraped paint remains and no player loses control.

**Atmosphere check** — Watch from the safe curb while trading. The amber warning matters, the iguana seller carries on and the scrape outlasts the spectacle. No forced camera or reaction.

**Return to the lead** — One marked path and frame sequence plus the late-arrival and combat cases.

### VC04-P07 · Follow Connar’s trail or walk past

**City + Save** · R07 · P04 · 5 edits / 0 additions / 2 keep checks

- **Start after** — 04-05
- **Register** — VC-015–VC-021
- **Trace** — data/dialogs.js, data/items.js, data/tally.js, frontier/continuity.mjs

Use the existing locker and North Overflow connection. Distinguish the schedule from three independent listeners. Carry consent, betrayal and a living delegation to the departure check. Leave Marta’s spoon story optional.

**Acceptance** — Visit the locker without the optional expedition. Try three willing listeners, one absent, one dead, then betrayal and chief status with no filing. No automatic betrayal. Check one-time rewards and preserve both spoon responses for Marta’s return.

**Atmosphere check** — Leave the spoon alone on one visit. On another, inspect the initials. Keep Marta’s response tied to what happened and let the locker lead stand on its own.

**Return to the lead** — Listener table, one quiet P13 trip and a refusal replay.

### VC04-P08 · Edie and the day-two count

**City** · R07 · P04 · 4 edits / 2 additions / 1 keep checks

- **Start after** — 04-07
- **Register** — VC-022–VC-028
- **Trace** — data/baths.js, data/leads.js

Build warnings around the actual count. Integrate Tessa’s shift, the displaced dresser, Ione’s offer, clinic work and the optional supper at their existing stations. Preserve unrelated jobs.

**Acceptance** — Test minute 2639, 2640 and 2641 including a two-hour shift crossing count. Cancel before time is spent. Test identified and unseen theft, refusal, renewal, a threatened Ione and Edie choosing the clinic. Only a real escort home gets supper. No automatic rescue or remote knowledge.

**Atmosphere check** — Compare Edie’s lost bunk with Ione’s offer. Preserve the widow’s practical kindness and her ownership of other people. Let Edie’s own decision stand without telling the player how to judge it.

**Return to the lead** — Clock, bed, payment and witness differences with the relevant speaker gone.

### VC04-P09 · Nadia, Mira and Caleb’s card

**City + Speech** · R07 · P05 · 1 edits / 9 additions / 3 keep checks

- **Start after** — 04-06 + 04-08
- **Register** — VC-029–VC-041
- **Trace** — data/counterweight.js, data/handovers.js, data/items.js, data/laundry.js, data/signals.js

Retain the working laundry and hitch. Attach the fitted-sheet wager to Mira. Let the player notice other mail, listen to Nadia, warn her, take a job, pay, borrow the original or leave without reading. Keep her packs separate from the player’s.

**Acceptance** — IN 3 painter and IN 4 rigger remain viable. The 60-minute shift must end before 2640. A trusted visitor can still reach the card later. Wager pays half an orange once. P05-L04 has three lines and identical Review text. Try two packs then three, stolen packs, Nadia’s own payment, relief instead, an interrupted reply, theft and total refusal. One payer, one deduction, no free tracker. Silence still leads to the hearing.

**Atmosphere check** — Play the sheet wager, hear Caleb’s three lines and leave on a separate pass. Keep Nadia’s request brief. The three packs buy real alternatives and may be stolen or withheld.

**Return to the lead** — Inventory and knowledge diff, transcript and skip route. Close R07 with 04-05 through 09 together.

### VC04-P10 · Drawer 09 and the missing witness

**City** · R08 · P06 · 5 edits / 2 additions / 1 keep checks

- **Start after** — Accepted R07
- **Register** — VC-042–VC-049
- **Trace** — data/dialogs.js, data/handovers.js, data/items.js, data/laundry.js, data/probate.js

Keep all entry methods. Show the fish mark, both holes and the archive reference. Distinguish state original, carried copy and remembered location. Keep the die, the intake bonus and actual ancestry separate. Coordinate the lost-copy reply with Swanson.

**Acceptance** — Receipt alone gives an inquiry. Test scan, Annex card, Science 35, Lockpick 40, separate tray 43, luck and low-IN routes, jam recovery and lost paper. Every successful route grants the reference and 80 XP once. No release before the ruling. Test all 56 combinations again at 04-14.

**Atmosphere check** — Use the holes and the blank witness entry to expose why a clerk collected a bonus for the Vault suit. Leave the player’s actual ancestry open, even after a successful challenge.

**Return to the lead** — Recovery and lost-copy saves, marked-item inspection and all reward callers.

### VC04-P11 · Guthrie, Vault 8 and the Ridge leads

**City** · R08 · P07 · 14 edits / 0 additions / 2 keep checks

- **Start after** — 04-10
- **Register** — VC-050–VC-065
- **Trace** — data/dialogs.js, data/handovers.js, data/items.js, data/probate.js

Keep Calloway’s natural death separate from Guthrie’s killing. Preserve autopsy, knife and gate-record alternatives, clinical privacy and the archive. Keep the jammed reader distinct from the actual override. Change city-side Relay 04 clues only here.

**Acceptance** — One clue twice never counts as two. Check each pair and all three, 02:15 duplicate versus 02:38 override, badge first and last, 40-minute warning and independent audit. Test framing, ward protection, 200 caps, no arrest before judgment, dead Marsh and sealed testimony. Enforce 95 XP / 45 minutes on valid deposition and one chip / 75 XP on every crate route. Reading never grants a hack or lift.

**Atmosphere check** — Compare the planted knife with the clinical evidence. Preserve the distinction between a natural death and a killing, including when the player sells their silence. Let the clues do the work.

**Return to the lead** — Clue and award matrix, P12 access replay and an optional Ridge handoff to 05-01.

### VC04-P12 · Cass at the Spittoon

**City + Party** · P42 local / R04 · P42 · 1 edits / 1 additions / 0 keep checks

- **Start after** — 04-05 + shared identity from 04-03
- **Register** — VC-093–VC-094
- **Trace** — data/dialogs.js, data/zones.js

Keep the bar and bartender. Apply F045 as family hearsay, attach P42-L01 to a willing Cass at her actual stop, and reconcile cassVisitor with cassidy. Reserve regional freight work for R22.

**Acceptance** — Visit with suit covered and exposed. Test refusal, road absence, injury, death-site loot and reload. Count zero or one living placement across the two roles. Keep the existing outside-born and drink rewards once each. Do not move her to Klamath or make her conversation necessary.

**Atmosphere check** — Check that refusing Cass leaves the bar working. Preserve existing vice and treatment rules where reached. Old Skeev sells contraband Jet for 65 caps. Dr. Lin’s ordinary detox cannot clear Jet addiction. A sober player can still proceed.

**Return to the lead** — Bar and alternate stop comparison, including the empty placement. R22 remains open.

### VC04-P13 · Rehearse the gallery and the summons

**City + Map** · R09 · P08 · 2 edits / 5 additions / 8 keep checks

- **Start after** — Accepted R06 + R08 including 05-01
- **Register** — VC-066–VC-080
- **Trace** — data/dialogs.js, frontier/districts/municipal.mjs

Use the current west podium and staff, examination and regular sitting. Let the player inspect, step away, ask for a chair, change the displayed bids or wedge the service door. Keep the seated shot deferred. Carry chair use to the return.

**Acceptance** — Try early convening and day three at 18:00, minute 3960. Test combat, custody, midnight and one +1 Heat deferral. No offscreen verdict. Prove Mercer separately at IN 9 and on failure. Drawing alone starts combat at +4 Heat. Preserve hatch and relay costs. Chair gag changes display by 50 and restores prices without a payment.

**Atmosphere check** — Ask for the chair, then skip the gag. The bidders’ response puts a price on a limp. Preserve the player’s chance to exploit the chair or ignore it.

**Return to the lead** — Same-zoom VC03-P11D aisle comparison, exam, withdrawal, dead official and delayed summons saves.

### VC04-P14 · Settle all twelve rulings

**City + Road** · R09 · P08 · 7 edits / 0 additions / 5 keep checks

- **Start after** — 04-13
- **Register** — VC-081–VC-092
- **Trace** — data/dialogs.js, frontier/bond.mjs, frontier/pursuit.mjs, frontier/verdict.mjs

Integrate the twelve outcomes below without adding an exit. The R09 adapter must hand off safely once, without invoking the old death transaction. Commit the ruling once. Keep freedom, plate, job, credential, pursuit and wages separate. Transfer to the actual destination through the road owner.

**Acceptance** — Run 336 state handoffs, 56 charter cases and live route attempts for all twelve. Refuse Marsh, lose the copy, refuse NCR work and accept it on another run. Confirm 250 XP once for non-indenture. Indenture alone enters the cart. Reject repeated callbacks after a save switch.

**Atmosphere check** — Compare a release with indenture. Show who can walk away and who is taken to the cart. Keep the player free to decide what the result means.

**Return to the lead** — Signed result by route with entry, payment and next location. Complete R09 jointly with 05-02.

### VC04-P15 · Protect the opening as a whole

**Independent QA** · R09 review · Shared · 0 edits / 0 additions / 0 keep checks

- **Start after** — 04-12 + 04-14 + 05-02
- **Register** — Shared or review
- **Trace** — test_lot09.mjs, test_vault8.mjs, qa_lot09.cjs, qa_vault8.cjs

Replay the merged opening without author hints. Compare the existing street, Annex, Stacks, Vault 8 and Council at the same zoom. Test earlier VC03 saves on their own path.

**Acceptance** — All 69 changes and 25 keep checks accounted for. Leave P42 regional confirmation pending until R22 if necessary. Play a direct route ignoring the cards, an investigator and a troublemaker. No compulsory tutorial, moved actor, missing exit, duplicate payment or surprise verdict. Confirm all 12 handoffs. Hold full road sign-off for 05-08.

**Atmosphere check** — Compare direct, investigator and troublemaker runs. Record where the sale’s cruelty is visible without helping anyone, what kindness or humor was optional and whether ordinary life continued when the player walked by.

**Return to the lead** — Opening acceptance sheet, measured builds, before/after deviations and open integration cases. No release.

## VC05 · Departure and the immediate return

### VC05-P01 · Optional Perimeter Ridge

**City + Map** · R08 · P07 · 3 edits / 1 additions / 0 keep checks

- **Start after** — 04-11, before 04-13
- **Register** — VC-137–VC-140
- **Trace** — data/dialogs.js, data/handovers.js

Keep VC03-P13’s existing two signs, optional waybill and independent choices. At Relay 04 lower the aerial and let a willing corporal hear his own delayed cough. Retain local evidence even if he will not talk.

**Acceptance** — At the monitor hear one two-second return. Interrupt it, restore it and try the local exchange without the disk, with McAllister dead or absent and at low IN. No invented eastern orders. Verify 85 caps once, neutral exit, separate shutdown and intelligence copy. Skip the entire expedition and reach the floor.

**Atmosphere check** — Lower the aerial and listen to the cough come back two seconds later. Let the player draw the conclusion. No new order, distant speaker or compulsory explanation.

**Return to the lead** — Controls from both signs, optional evidence trail and P13 old-save replay. Close R08 with the city case.

### VC05-P02 · Escape the Corrections cart

**Road** · R09 · P08 · 3 edits / 1 additions / 4 keep checks

- **Start after** — 04-14, before 04-15
- **Register** — VC-095–VC-102
- **Trace** — frontier/bond.mjs, frontier/pipeline.mjs

Keep the existing conditional spur and cast. Add Lash’s loose-wheel warning, ankle release and rear-worker burn consequences. A neck plate is independent of the ankle cuff. Return the actual freed roster.

**Acceptance** — Test keys from a dead escort, shovel, Trix, Sneed’s timing, blind steam, shove and betrayal. Include tool expenditure, help, betrayal, blind steam with and without a warning, the existing 5 HP risk and an injured worker unable to move. Require chain-free for the east link. No credit for a dead or unreached worker.

**Atmosphere check** — Compare the steam release with and without warning. A burn can stop a worker moving. Verify the roster reflects actual injuries, assistance and escape, including a clean rescue.

**Return to the lead** — Seven exit traces plus the captive reload. Close R09 jointly with 04-14 and retain a real scales handoff for R10.

### VC05-P03 · Arrive at the scales and meet Fitch

**Road + Speech** · R10 · P09 · 5 edits / 1 additions / 2 keep checks

- **Start after** — 04-15 + accepted R09 and R06
- **Register** — VC-103–VC-110
- **Trace** — frontier/bond.mjs, frontier/pipeline.mjs

Replace the automatic certificate transaction with a committed arrival and Fitch’s work offer. Preserve the scale approach, named cast and bypass. Offer the first stamped blank once. Keep arrival separate from passing the post.

**Acceptance** — Eleven direct arrivals and one after the cart. Force a failed load, custody interruption, slot change and retry. One pipe-receipt with the actual pass per success, earned job benefits only. No cylinder grant, early-grave objective or mandatory filing. Inspect, sell or keep the blank. Walk past or kill Fitch and retain an exit.

**Atmosphere check** — Observe Fitch’s offer and the pre-stamped blank, then walk past. Let an apparently routine job look suspicious on inspection. No forced accusation or pursuit for an honest release.

**Return to the lead** — Receipt and reward diff at the scales before and after a cold restart, plus the silent route.

### VC05-P04 · Catch a false delivery

**Road + Trade** · R10 · P09 · 0 edits / 6 additions / 0 keep checks

- **Start after** — 05-03
- **Register** — VC-111–VC-116
- **Trace** — frontier/pipeline.mjs

Show the apprentice fold the message, leave it on the locked hook and go for her tools. Pair the tally with a specific run, separately track actual boarding, evidence, release and final delivery. Keep another lead to Second Street.

**Acceptance** — Run the 24 card cases and compare all 64 P09 inputs separately. The latter yield four deliveries and one proven false message. Try a marked swap, destruction, private no-show, public cancellation, dead speaker, wrong run of the right truck and no return. Waiting alone releases nothing. Father must actually receive the original.

**Atmosphere check** — Compare the apprentice leaving for her tools with what reaches her father. The hook and matching tally should explain a false delivery. Check what her father can know if the original never reaches him.

**Return to the lead** — Two complete card chains and one broken chain with run IDs, possession, audience and reload. Live cross-region mail proof stays pending until the actual return exists.

### VC05-P05 · Build the highway checkpoint

**Map + Road** · R10 · P10 · 1 edits / 7 additions / 0 keep checks

- **Start after** — 05-03
- **Register** — VC-117–VC-124
- **Trace** — data/dialogs.js, frontier/main.mjs, frontier/pipeline.mjs, frontier/pursuit.mjs

Add a reversible post from the scales. Show three travelers before the guns can target the player. Expose the fee, checkout, receipt and empty hook. Resolve the person, plate, warrant and load separately using one guard for physical and map travel.

**Acceptance** — Test safe observation, turn back, clean and wanted versions of every verdict, a borrowed uniform, a valid exemption and a live plate. Compare walking, F2 and fast travel. No 200-cap pursuit on a real release alone. Preserve Sneed’s separate 500. A cargo seal never clears a person. Refuse guard work and walk away.

**Atmosphere check** — Watch the three travelers from safety and turn back. Let the guns, fee and empty hook establish the risk before commitment. A valid exemption still works.

**Return to the lead** — Walkable footprint, camera and gun arcs in six directions. Per-route table of identity, reader, warrants, gun and travel outcomes.

### VC05-P06 · Bypass, negotiate or walk away

**Road** · R10 · P10 · 1 edits / 6 additions / 1 keep checks

- **Start after** — 05-04 + 05-05
- **Register** — VC-125–VC-132
- **Trace** — data/dialogs.js, frontier/bond.mjs, frontier/pipeline.mjs, frontier/roads.mjs

Support a stolen detail, local reader tampering, the actual pipe and a shielded cart with a willing crew and space. Keep an optional hunter fraud separate from ordinary access. Demand proof of skimming for Fitch’s buyer names.

**Acceptance** — Check every bypass on success, refusal or detection, then try a second reader. Only a real agreement and false identification settle that hunter’s trail. The 200 and 500 trails remain independent. Do not board a missed truck. Kill Fitch, burn the mail and dismiss the guide. A direct journey still exists. Measure ordinary travel without a forced detour.

**Atmosphere check** — Compare an uneventful legal passage and a detected bypass. Preserve open stretches and the right to turn back. No extra hunter, ambush or compulsory guide to make the road feel dangerous.

**Return to the lead** — Four bypass replays, one failed fraud and the independent departure. Record any unresolved P11 guard-job continuation for R11.

### VC05-P07 · Walk straight back and warn people

**Road + City** · R10 / R15 interface · P10, P29 · 1 edits / 3 additions / 0 keep checks

- **Start after** — 05-06
- **Register** — VC-133–VC-136
- **Trace** — data/dialogs.js, data/zones.js, frontier/bond.mjs

Use one returnCity action to outerCourtyard after a real arrival or qualifying bypass. Make a fresh warning possible before exhausted dialogue. Separate depositing word from somebody hearing it. Show a reachable family change plans.

**Acceptance** — For each verdict walk back out twice, including a bypass return. No new auction, copied reward or pursuit reset. Test hostile or absent Nadia, dead Rico, no listener, wrong card and an empty shift. Only listeners react. No strike, forced rescue or new captive. VC-135 has one owner here and a repeat test in 06-03.

**Atmosphere check** — Warn a family that can hear the news, then try an empty shift. Compare changed plans with silence. An undelivered warning earns no gratitude and causes no automatic reprisal.

**Return to the lead** — Re-entry state and witness diff, with one coat or luggage change visible. Pass message and recipient IDs to R15.

### VC05-P08 · Prove departure and return

**Independent QA** · R10 review · Shared · 0 edits / 0 additions / 0 keep checks

- **Start after** — 05-07 + 05-01
- **Register** — Shared or review
- **Trace** — test_bond.mjs, test_continuation.mjs, test_roads.mjs, qa_cart.cjs, qa_continuation.cjs, qa_expeditions.cjs

Replay the combined opening and approach on fresh characters. Try a free traveler, an unprepared fugitive and an indentured escape. Repeat after load with a missing speaker and by an alternate path.

**Acceptance** — Account for 39 changes and seven keep checks. Confirm the earlier 69 still pass. No compulsory note, date, expedition or contact. Show the actual road boundary and return to the city. Score only observed outcomes. Local mock dispatch cannot certify a real mail delivery, Reno arrival or R17.

**Atmosphere check** — Compare free, hunted and escaped travelers on the same approach. Record where the road was quiet, what made danger credible and whether turning back worked. Distinguish missing guidance from welcome solitude.

**Return to the lead** — Complete R10 only when its real scene checks pass. Give R11, R14 and R15 actual departure saves with named open cross-region checks.

## VC06 · Return to the city and the crossing

### VC06-P01 · Bring news to the washhouse

**City + Home** · R15 · P20 · 1 edits / 2 additions / 1 keep checks

- **Start after** — 05-08 local route evidence + accepted R03–06
- **Register** — VC-141–VC-144
- **Trace** — data/handovers.js, data/laundry.js, data/zones.js, frontier/districts/rounds.mjs

At Nadia’s real location accept a report of rescue, loss or uncertainty. Use Rico’s existing grate or a real driver. Hand back yellow soap only with an actual reply. Let willing people leave privately in pairs immediately by an available means.

**Acceptance** — Compare in-person and remote delivery. The P05 letter came back on the previous trip. The P09 apprentice is on a later run. Interrupt each leg. A dead or absent worker never answers. Try a key, drain and paid ride. Check restraint, seats, baggage, weight, cost and consent. Take Nadia first, return for a second pair and confirm both depletion and empty beds.

**Atmosphere check** — Return to the same beds after different departures. Check the empty beds and spent supplies against who actually left. Keep Nadia’s practical concern and allow a visit without a reunion.

**Return to the lead** — Two independent trips and an undelivered message. Report real Caleb outcomes again after R14.

### VC06-P02 · Expose the shift or keep it quiet

**City + Home** · R15 · P20, P29 · 0 edits / 6 additions / 0 keep checks

- **Start after** — 06-01
- **Register** — VC-145–VC-150
- **Trace** — data/dialogs.js, data/laundry.js, data/leads.js, data/zones.js, frontier/districts/rounds.mjs, frontier/districts/work-street.mjs

Separate private betrayal, witnessed refusal and silence. Show the clinic’s boiled linen, one garment per Citizen and the aide’s crowd. Allow interception, forgery, force or withdrawal. Pass exactly one cart and roster to the lane. Read Edie’s earlier outcome.

**Acceptance** — Test sleepers seized in bed, no order, no warning, a departed shift, a speaker missing and a cart already rolling. A crowd occupies space and can disperse. Only identified workers are targeted. Empty rooms stay empty after a reload. Check Edie’s coat nail for both earlier results.

**Atmosphere check** — Compare the coat nail and bunks after opposite choices. Preserve an empty room through reload. Nobody appears solely to explain who was taken.

**Return to the lead** — Three different washhouse outcomes recorded from the same approach, named roster and cart destination.

### VC06-P03 · Return lane, kitchen and lift

**Home + Trade** · R15 · P29 · 4 edits / 4 additions / 1 keep checks

- **Start after** — 06-02 + return contract in 05-07
- **Register** — VC-151–VC-159
- **Trace** — data/signals.js, frontier/charter/homecoming.mjs, frontier/charter/watch.mjs

Reuse stones, the bench, rail, grille and alarm. Remove the five-cut or return-die barrier and timed loss. Choose an actual cart, unloading job or rig. Separate a vehicle’s admission from the kitchen accepting food. Reuse the sheet signal to cover the lift.

**Acceptance** — Enter and leave without Vault 26 or calling a meeting. Wait without auto dispatch, district loss or a six-hour action charge. Try a matching, stolen and rejected seal, expected and refused food. One accepted load credits its kitchen once. Block a sightline with linen, retain a flank and restore sight after movement.

**Atmosphere check** — Follow a real load to the kitchen, then compare refusal. Check whose food actually changed. Preserve the working lane and an uneventful visit without calling a meeting.

**Return to the lead** — Before/after lane route, receipt and line-of-sight cases. No regional supply credit from an unaccepted load.

### VC06-P04 · Reach the pens and open the right truck

**Home + Map** · R15 · P30 · 2 edits / 5 additions / 1 keep checks

- **Start after** — 06-03
- **Register** — VC-160–VC-167
- **Trace** — frontier/charter/gate.mjs, frontier/charter/homecoming.mjs

Stage walkable pens, cart and two trucks. Track individual people and two drivers. Keep Clara’s choices and a single shared Broker favor. Show the couple’s destinations, an honest swap and a drain route. Preserve the handle, spindle, chain, brake and seat as distinct constraints.

**Acceptance** — Check all eight home routes in validation.md. Try handle with chain still fast, wrench, cut link, two knocks, visible hunter, refused ride, missing driver, paid swap and disclosed displacement. No double booking or free passenger. Try a peaceful visit, hostile extraction and an empty return without triggering a confrontation.

**Atmosphere check** — Listen for the two knocks and watch who holds the brake. A hunter can change someone’s mind. Show who loses a seat in a swap and respect a refusal.

**Return to the lead** — Path and cover checks, vehicle manifests, spent favor and intended versus actual rescues. R15 gate. Revalidate observer eligibility with R19 and handle access with R22.

### VC06-P05 · Let the player leave on their own terms

**Endings + Home** · R16 / R17 boundary · P37 · 0 edits / 1 additions / 0 keep checks

- **Start after** — Accepted R15 + R05
- **Register** — VC-217
- **Trace** — frontier/charter/settle.mjs, frontier/charter/plates.mjs

Deliver the personal decision without requiring a public victory. Report the actual holders of the floor, road and pumps. Share this one decision with the later R27 resolution. Connect to the separate P38 safe-stop work for R16.

**Acceptance** — Accept, decline and return. Check both, either or neither traveler, absent driver, a retained or used blank and a reply in transit. Do not award office or consume a letter on preview. Require a real safe stop and repeatable result before calling R16 complete.

**Atmosphere check** — Compare leaving with company and leaving alone. Keep the letter optional and the personal exit intact. Neither an absent traveler nor an unsent reply gets an invented farewell.

**Return to the lead** — Personal-exit fixture and actual route evidence. Hold R17 for accepted R14 and R16. Do not begin the later public work on a synthetic victory.

### VC06-P06 · Decide who hears the call

**Home + Speech** · R25 · P31, P32 · 1 edits / 6 additions / 0 keep checks

- **Start after** — R17 complete, then accepted R18 + R21
- **Register** — VC-168–VC-174
- **Trace** — frontier/charter/gate.mjs, frontier/charter/homecoming.mjs

Place the lane phone before the key. Separate the private wire, local microphone and gallery relay. Give Haskell a believable source and physical leverage. Respect possession, consent, a cut circuit, refusal and hang-up. Let Caleb contradict the player only when present and willing.

**Acceptance** — Test the 16 wire combinations and separately all 64 P31 cases. Expect 16 no prompts, 36 word-only, 12 first-line and only three public first-line hearings. Test a dead buyer and missing card. The blank cannot stand in. A floor arrest can leave the next sale intact.

**Atmosphere check** — Cut the line and hang up on separate runs. Haskell’s leverage must come from what she knows and controls. A private exchange stays private and a missing Caleb cannot answer.

**Return to the lead** — Transcript per listener, audible range, witness source, refusal and changed leverage after load.

### VC06-P07 · Use the same gallery twice

**Home + City** · R25 · P33, P34 · 8 edits / 2 additions / 2 keep checks

- **Start after** — 06-06
- **Register** — VC-175–VC-186
- **Trace** — frontier/charter/gate.mjs, frontier/charter/homecoming.mjs, frontier/charter/oath.mjs, frontier/charter/watch.mjs

Rebase the return dressing on the live west gallery, reconcile chamber aliases and preserve service exits. Separate switch stages, Lupe’s informed choice, the three seats, enforceable control and the worker’s counter-auction. Reuse the chair for an earned diversion.

**Acceptance** — Run the 27 P33 seat combinations with seven stops. Reject duplicate voters. Test all three pairs and a vacancy, then enforcement separately. Show the cost before Lupe’s testimony. Test missing evidence, only one safe ride, a full cab, a dog and worker refusal. Compare P08 doors, rail, sightlines and body positions. No second Lot Nine.

**Atmosphere check** — Check Lupe can refuse after hearing the cost. Let the dog joke depend on real offers, available seats and a willing worker. Preserve the consequences when the joke cannot happen.

**Return to the lead** — Overlay from the identical approach, counted votes, guards and two changed offers. Close R25.

### VC06-P08 · Stop the Chief before or after activation

**Works + Home** · R26 · P35 · 3 edits / 3 additions / 3 keep checks

- **Start after** — R17 complete, then accepted R19 + R21
- **Register** — VC-187–VC-195
- **Trace** — frontier/charter/control.mjs, frontier/charter/homecoming.mjs

Reuse the fixed engine and both service routes. Require a disputed lane, power, hostile operator, working drive and a real key turn. Show the same warning as the opening. Require a real start, not a map arrival. Offer early disarm, stand-down, brake, disabling fire, withdrawal and a route past the machinery.

**Acceptance** — Test 16 start conditions and separately 32 P35 cases. Exactly one reference case stays turning after the operator dies. Death before the turn can stop activation. After it, stop the mechanism itself. Test six facings, AP, burst collateral, cover, civilian escape and a cold arrival. BAILIFF-7 only when legitimately present.

**Atmosphere check** — Recognize the yard warning on a live start. Compare a disabled drive and a running blade after the operator falls. Let a successfully disarmed crossing stay quiet.

**Return to the lead** — Grid and AP traces with a stopped start, an active rescue and an unopposed crossing. No mid-combat save required.

### VC06-P09 · Keep the wet and electrical routes viable

**Works** · R26 · P35 · 7 edits / 1 additions / 0 keep checks

- **Start after** — 06-08
- **Register** — VC-196–VC-203
- **Trace** — frontier/charter/current.mjs, frontier/charter/homecoming.mjs, frontier/charter/under.mjs

Keep the four wet and four electrical rooms. Ground the actual feeder, prime both pumps and offer the existing emergency dump. Rehearse the jack. Warn patients and guards. Let a named volunteer withdraw until commitment.

**Acceptance** — Test Repair 47/48 and the warned shock, failed priming and both dump controls. Verify the existing 12 HP cost once with its injuries. A fixed jack buys time only. Compare silent and warned wards, living replacement, withdrawal and committed loss. No volunteer death on preview or reload.

**Atmosphere check** — Compare warning, withdrawal and committed loss. Show the actual injury, ward and volunteer outcomes on return. Previewing a risk or saving everyone never demands a sacrifice.

**Return to the lead** — Dry and wet path traces, patient list, named loss and salvage receipt. Close R26.

### VC06-P10 · Settle the freight account

**Endings + Trade** · R27 · P36 · 2 edits / 2 additions / 1 keep checks

- **Start after** — Accepted R20 + R23 + R24 + R25 + R26
- **Register** — VC-204–VC-208
- **Trace** — frontier/charter/control.mjs, frontier/charter/deeds.mjs, frontier/charter/gate.mjs, frontier/charter/homecoming.mjs, test_lenora.mjs

Reuse the two approved Haskell takes. Resolve the account through a working return phone without a vault requirement. Check a real co-signer, surviving buyer and copy custody. Distinguish an admission, a passenger exchange and taking control of freight.

**Acceptance** — Disconnect the phone, remove a signer, kill a principal and let a paid load stand. Test an empty pen while recruitment still works. Verify the three local conditions for ending trafficking independently. No date substitute, unearned second key or food credit.

**Atmosphere check** — Compare an empty pen with the ability to recruit again. Trace who got out, who got paid and whether the next person can still be sold, even after an admission.

**Return to the lead** — A call with and without help, actual passenger transfer and proof that future recruitment can or cannot continue.

### VC06-P11 · Choose who controls the crossing

**Endings + Home** · R27 · P37, P38 · 7 edits / 1 additions / 1 keep checks

- **Start after** — 06-10 + personal result from 06-05
- **Register** — VC-209–VC-216, VC-218
- **Trace** — data/tally.js, frontier/charter/gate.mjs, frontier/charter/settle.mjs

Evaluate all eligible options and confirm one on the actual object. Recheck authority and costs at commitment. Include the Broker variant, surrender, no winner, returning borrowed keys and Marta’s conditional callback. Preserve the personal exit.

**Acceptance** — Prove each of five outcomes and remove each required fact in turn. Run 32 P37 reference cases with one commons transfer. Confirm one of two eligible results. Reject the second. Render twice with identical receipts and no new consumption. Test missing Marta. Project the effects through the separately owned ending slides.

**Atmosphere check** — Check food, authority and continued resale against each eligible result. Keep Marta’s callback conditional. Leave room for profit, refusal or an unresolved loss without a universal victory speech.

**Return to the lead** — Outcome table, confirmation and refusal saves, replay hash. R27 awaits the full ending dependencies and projection evidence.

### VC06-P12 · Verify the whole city on return

**Independent QA + Integration** · Local R28–29 evidence · Shared · 0 edits / 0 additions / 0 keep checks

- **Start after** — 06-07 + 06-09 + 06-11
- **Register** — Shared or review
- **Trace** — docs/story/r16/validation.md, questions.md, challenge.py, state.md

Walk the same approaches with opposite histories. Test ordinary and low-IN speech, hidden routes, absent workers, empty pens, hostile entry and a clear bridge. Repeat from the creation screen and the supported old saves.

**Acceptance** — Account for 68 changes and ten keep checks. Reconcile all 176 changes and 42 protections. Run the four blind builds plus specialist stress cases. Compare the 219 city-related model outcomes with actual code. List every missing external dependency, legacy difference and performance exception.

**Atmosphere check** — Revisit the same beds, kitchen and crossing after opposite histories and reload. Account for people, injuries, food and freedom of movement. Preserve a clean rescue without a compulsory tragedy or reunion.

**Return to the lead** — Report verified and blocked counts independently. No R28 claim before R22 and R27, no R29 before R28, and no switch of defaults or distribution in this plan.

## How the city connects to other work

These handoffs explain why a city phase may be locally sound while the full campaign is waiting. None authorizes another region to start.

| Handoff | What the city supplies | What must come back |
|---|---|---|
| R10 → R11–14 | Identified traveler, real job or refusal, route, original card or blank, tracker payment, goods and bounties | Ordinary Reno dock access even without a guide. R14 requires R10, R12 and R13. Return actual boarding, custody and receipt IDs. |
| R15 → R16 → R17 | Person-by-person extraction, chosen stop, depleted party, free or wanted status and a letter in someone’s possession | The P38 mobile reunion and letter decision are separate work. R17 requires R14 and R16. Walk a fresh character to a personal ending on foot, return twice, reload at scales, shed, escape and return. Try runaway, free and card-ignoring approaches. No injected progress. |
| R17 → R18, R19, R21, R22 | Unmodified card provenance, workers, blank, wages, genuine witnesses and protected addresses | R18 bank and R21 party enable R25. R19 yard and R21 enable R26. R22 confirms Cass and handle continuity before R28. Never duplicate a traveler to satisfy a scene. |
| R20, R23, R24 → R27 | One actual shipment, one recipient, available carriers, witnessed evidence, local right of way and voluntary commitments | R20 follows R18 and R19. R23 and R24 follow R21. Use real kitchen receipts, letter outcomes and optional vault or command facts. A missing route never counts as completed. R25 and R26 also precede R27. |
| R28 → R29 → R30 | Local transcript, reachability, negative paths, matched save evidence, remaining exceptions and performance | Campaign-wide review follows the original dependencies. Acceptance of VC06 alone cannot enable the new default, conversion or a release. |

**R17 comprehension test.** Stop every sale on one route. Find the two ticket halves without a speaker. Ask “What paid for the flour?” before showing the tickets. If the player believes Caleb paid for a truck that had already left, correct the visible timing and chalk on Six. Compare that route with one in which an advance really buys a later load. Keep the local rescues meaningful even when every public solution is declined.

## Decisions that must remain distinct

### Lot Nine at the west podium

Preserve the existing outcome identifiers and exact eligibility conditions from `city.md`. Every verdict also receives the shared label and low-IN review. The row check below concerns its specific consequences.

| Outcome | Treatment | Expected result |
|---|---|---|
| reformist | Change | Require road duty consent or withdraw the offer. Retain the two fixers and a live limited bond. |
| charter | Change | Honor the witness defect as a real release without automatic pursuit. At the lectern let Swanson find the fish-marked box if the player lost the copy. Commit release only on selection. |
| citizenExam | Keep | Retain citizenship and credential. Post employment is counted under P10. |
| mainframe | Keep | Retain traceable local status. |
| scandal | Change | Keep arrest and escort on judgment alone. Remove the five-day consequence. |
| ncr | Change | Discharge first, then offer paid work. Gate wages, badge, escort and search on acceptance. |
| forged | Change | Honor release until checked and require an actual trace to implicate the maker. |
| gate | Wording | Identify the Vault City Acquisition Rangers explicitly. Keep existing gate guards. |
| bell | Keep | Retain six Heat, cover, live plate and Stark pursuit. |
| chiefServant | Change | Retain the contact without that signature, an automatic Writ or another payment. |
| outlaw | Keep | Preserve actual deaths and pursuit. |
| indentured | Keep | Keep the sole departure to Corrections. |



### The five public outcomes

| Outcome | Require | Break test |
|---|---|---|
| Open Ledger | Public case, two valid votes, resale struck, guards stood down or defeated, crossing held | Mask the clinic page. Protect the people. Lose only the unsupported buyer case unless the photo or an independent witness restores it. |
| Shadow Charter | Demonstrated secret passage, willing carriers and control keeping the works off the route | Drop the keys or remove a driver. Show the toll, free detour and remaining daytime sale rule. |
| Broken Bell | Pumps held, locks and collars broken, named volunteer lost and Chief scrapped | Recall the volunteer. No sacrifice can be invented. Count Della’s true vote and the ward losses separately. |
| Quiet Annex | Real local grant, living command, agreement, fuel, road held and train escorted | An escort or one payment alone transfers no land. Disclose commons and survey consequences. Already public proof stays public. |
| Chief | Control of the watch, payroll and labor market | Console possession alone fails. Show paid shifts, water control, Marta and companion outcomes. |

A full Broker may run the auction variant. Check absent houses, half bids, fewer than two bids, two bids and loss of veto at three. Personal departure, surrender, loss, divided control and no winner all remain possible. No automatic substitution. Verify the broader ending system’s 12 categories and maximum four inserts without adding those slides to the city budget.

### Regression cases and evidence

| Page | Model cases | Check against the implementation |
|---|---:|---|
| P09 | 64 | Four deliveries, exactly one proven false under the specified assumptions |
| P31 | 64 | 16 absent prompts, 36 word-only, 12 first-line. Three public first-line hearings |
| P33 | 27 | Seven stops. Check enforcement after the vote separately |
| P35 | 32 | One case keeps turning after the operator dies in this matrix |
| P37 | 32 | One commons transfer |
| **City-related total** | **219** | **Compare each input and expected output at the proposed state boundary** |

The other 208 reference cases belong to P13 in Reno (64), P21 pickup (16) and P28 dispatch (128). These are manuscript pages. The city work also uses the 336 handoffs, 56 charter cases, 24 card cases, 16 wire cases and 16 machine pre-start cases. They overlap. Do not sum them as distinct playthroughs. A generated expectation is never evidence that the game passed.

Use the 16.2 `questions.md` rows for every assigned page. Ask the question before hinting, record the first physical or spoken answer and perform the listed break attempt. P03–10, P20 and P29–38 contain 64 questions including 36 marked for repair. These whole-page counts include the portable ending. Track P42’s local Cass exchange separately. Reuse the existing takes at P36, leave unrecorded lines text-first and test denied, interrupted, low-IN and absent-speaker variants. Match the final rendered transcript to approved lines.

## Verification commands for future authorized work

Run at the isolated checkout root using Node 24 and Python 3. The first two commands below expose the work order and the R00 assignment. Pass the complete set of genuinely accepted task IDs to later ready checks. Use the matching brief for each owner. Never commit generated briefs.

```bash
python3 -B docs/story/r16/brief.py --ready
python3 -B docs/story/r16/brief.py R00
python3 -B docs/story/r16/check.py --anchors
python3 -B docs/story/r16/challenge.py
python3 -B docs/story/r16/challenge.py --jsonl
node docs/story/r16/baseline.mjs . --baseline
node docs/story/r16/baseline.mjs .
node --test servants/mapper/test_dialogue_persistence.mjs servants/mapper/test_dialogue_surface.mjs
```

For the R04 text inventory, run `python3 -B docs/story/r16/check.py --export ../r16-review-001` with a fresh private destination outside Git. Classify each relevant handler and generated variant as keep, rewrite, retire-for-r16, new or non-player. Link the original hash to its line ID, speaker, conditions, effect, fallback, test and performance status.

The anchor check belongs on the pinned legacy source. After intentional edits, preserve that reference and reconcile moved lines. Do not regenerate expected text from the candidate. Keep old bid labels and filing rules covered on the R15 path. Add separate R16 assertions and an adapter to compare actual outcomes with each reference input. No R16 driver is assumed to exist today.

### Installed replay in the private environment

Use the authorized private QA records for VC03-P11D, P12 and P13. Rebuild disposable projections from the pinned candidate and verified donor. Follow current AGENTS and private overlay instructions, including the approved AR01 calibration and AR03, AR02, AR04 order where required. Keep private art, audio, builds and saves out of Git. Verify what the served build actually loads before scoring it.

From repository root set I to the absolute fresh M01 directory. Use the kit containing the catalog and all required project files. A missing dependency is a blocked check.

```bash
: "${I:?Set I to the disposable M01 install}"
python3 servants/mapper/portable/install.py check "$I"
for t in test-council-services test-vault8-floor test_saves test_survey_exits
do
  node "servants/mapper/$t.mjs" "$I/kit" || exit 1
done
```

Copy the prior P13 `qa`, `playargs` and `timeout.cjs` into a fresh private evidence directory Q. Inspect and update its environment for W (isolated repository), M (`servants/mapper`), Q, NODE_PATH, GATE_PROOF, proof and tests directories. Set Q/integrated to the new disposable installation. Use a confirmed free port and serial disposable browser profiles. The example runs from that directory. Adapt the legacy scripts for new route expectations in separate files. Some seed particular conditions. Label them fixtures.

```bash
: "${Q:?Set Q to the private QA directory}"
: "${PORT:?Choose an unused port}"
cd "$Q" || exit 1
export CHECK_INSTALL=integrated
bash qa lot09 "$PORT"
bash qa continuation "$PORT"
bash qa vault8 "$PORT"
bash qa auction "$PORT" mainframe
bash qa expeditions "$PORT" brood
bash qa expeditions "$PORT" ridge
```

### Review without a walkthrough

At VC04-P15, VC05-P08 and VC06-P12, ask after play what the tester noticed without prompting, where they felt exposed or alone and what changed because of a choice. Separate a quiet stretch with a clear destination from time spent lost. Record any repeated bark, forced interruption or unexplained state change with its trigger. Report taste separately from reproducible defects. The campaign percentages never determine acceptance.

Use four fresh builds. For each, record minutes to the first independent decision and first pursuit, longest aimless interval, first rescue or sale, HP, rounds, ammunition, caps, abandoned choices, blockers and the player’s explanation of the next trip. Show individual results and median. Repeat with a heavy gunner for collateral damage and a funded Broker for purchase exploits.

- **IN 1 melee** — Follow a sound, skip the laundry, escape at close range and return without mandatory reading.
- **Chem-assisted aimed shots** — Observe, flank and disable the operator or drive. Check AP on expiry, hostile sight lines and lost salvage.
- **Thief or technician** — Lift a key, open the wrong lock first, take film alone and revisit without a duplicate.
- **Doctor or negotiator** — Treat the wounded and resolve a path without combat, invented testimony or a resurrection.

### Performance and rollback

Repeat standing, walking, an occluded doorway, the crowded gallery, combat and a transition on matched hardware, edition, assets, zoom and recording settings. Include a 1536 × 960 historical comparison and supported min/max display modes. Use at least three paired warm runs and one cold run as a proposed comparison protocol. Report FPS, median, p95, p99, first input, activation hitch, load, save, sizes and memory growth. Historical Linux fixture results do not certify Windows or hardware FPS.

Project targets are 60 FPS, median ≤16.67 ms, p99 ≤33.3 ms, typical input <50 ms, activation hitch <33 ms, warm transitions <1 s, cold <3 s and stabilized memory growth <5%. Record inherited misses separately. Repeat a suspected regression under matched conditions. Any reproducible new regression needs an owner and resolution before local sign-off. Never hide an inherited miss or reduce approved detail to improve the number.

**Stop integration** for corrupted or cross-written saves, broken routes, repeated rewards, duplicate people, dead speakers, false testimony, lost consent, a forced start or date, blocked egress, incorrect line of sight, missing approved presentation or premature encounters. Preserve the failing save and smallest repro. Export both slot sets. Return the disposable build to the last verified revision and its own slot namespace. Verify hashes and replay the control. Never reset a shared checkout or overwrite an old slot. Fix the owning interaction once, replay the failing case and adjacent gates, then stop for review. No unsolicited polish loop.

### Phase handoff

Report `phase / audit IDs / assigned writer / accepted dependencies / base / branch / tip / build and kit identities / touched paths / tests passed, failed and blocked / shortest replay / evidence path / rollback result / next eligible work`. Keep the plan and the evidence ledger separate. Include the card’s atmosphere observation alongside the existing route evidence. Record observed behavior, not a copied expectation. No fixture-only or untested row may be marked accepted. Private previews, if later requested, should show one normal route, one contrasting choice and the failure most likely to break the phase. Use short matched views and avoid accumulating redundant recordings.

## Source guide

Use the active [implementation book](https://github.com/Kajin-0/Fallout-Game/blob/5910605b429fdd5e03895b9e58fdc897907b6e34/docs/story/r16/PLAN.md), [dependency table](https://github.com/Kajin-0/Fallout-Game/blob/5910605b429fdd5e03895b9e58fdc897907b6e34/docs/story/r16/tasks.tsv), [validation book](https://github.com/Kajin-0/Fallout-Game/blob/5910605b429fdd5e03895b9e58fdc897907b6e34/docs/story/r16/validation.md) and [VC03 delivery records](https://github.com/Kajin-0/Fallout-Game/blob/5910605b429fdd5e03895b9e58fdc897907b6e34/docs/locations/vault-city/delivery.md). The phase order and work packages are the proposed VC04–VC06 overlay on those assignments. Source documents retain authority if later revised.

## Outside the 176

- **VC-219 through VC-223** cover five ending slides. R27 and the ending owner must project the true crossing, ward, food, proof and road results.
- **VC-224** protects the existing credits and replay controls.
- **VC-225 and VC-226** cover the mobile reunion and last letter. They are required external work for R16 and the short route. The location can be beyond Vault City.
- **VC-227** is the deferred seated view. Use the approved standing fallback until matching seated poses exist. No new animation campaign is bundled here.

## Register conventions

The suggested step is a sequencing aid. Audit IDs remain stable even when phase order crosses campaign boundaries. All in-scope rows start Planned. In a private working copy record the parent, candidate, exact build, observed result and evidence path. Use Blocked, Under review, Failed or Verified as appropriate. A missing test is Blocked. Leave the original audit and approved plan intact.
