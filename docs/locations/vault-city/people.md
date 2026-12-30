# Who lives here and what changes
[VC03](README.md) • Story spoilers • [Cast register](cast.csv) • [Act I authority](../../story/01_ACT1_VAULT_CITY_BRIDGE.md)

See [P06 for the measured Courtyard roster and active work routes](p06.md). The wider station list below remains a design brief. Use the [P03 station schedule](p03.md), [placement keys](p03-cast.csv) and [special identities](p03-migration.md) for the current review.

## A town with obligations

Every speaking resident should be able to answer three questions. What are they trying to finish today? Who makes it difficult? What changes if the player interferes? Use a gesture, a different position or a short remark where a dialogue tree adds little. Let some people be occupied, terse, friendly or wrong.

The morning problem is injured labor in a city that records every sheet. The afternoon problem is access to care, records and movement. The hearing asks who is entitled to sell someone's future. Each district should complicate the previous district's answer.

## Casting and daily use

These are desired stations within approved story locations. Use current actor IDs. Verify each condition at runtime before placing anyone. Keep existing death, injury, disposition, arrest and party overrides.

| Station | Principal activity | Change over the day or after intervention | Fallback |
| --- | --- | --- | --- |
| Awning and bunk | Toma can be helped or left. Nadia makes room if her route permits. | After rescue use only the eligible Stacks placement. After death leave appropriate recovery access. | Key and dose follow the existing recovery path. No living witness speaks for him. |
| Bunks and wash crew | Tessa keeps a ledger. Rico watches the cellar approach and Vex runs Bell business. | One bed in use on the day shift makes the shortage visible. | Keep the existing Edie and Ione conditions and cutoff. |
| Service counter | Vance watches the secure threshold. Lindner is the proposed public operator subject to story checks. | A permitted character can walk past. An unauthorized character can still use the public counter. | Preserve bypasses and dead-guard route. Never spawn a duplicate Vance. |
| Medicine | Dr. Lin treats workers. Someone waits near a bed. | Show an empty or replenished working shelf after the actual medicine result. | Preserve Auto-Doc conditions and do not imply Lin survived. |
| Trade | Bram tends sales. Mira has caravan work. A carrier checks freight. | Day two stock and Guthrie rumor respect time. A passed-up joke can finish without the player. | Keep rumor and payment triggers independent of optional scenes. |
| Field Post | Taggart, Krell and guard each have a different duty. | Increase scrutiny when flagged. Keep a clear line for legitimate work. | Clerk death matters to the bid. A substitute may give directions only. |
| Spittoon | Curtis pours, Cass visits if eligible, Red plays, Skeev, Butch (dornBounty) and promoter follow current conditions. | Change a conversational opportunity after a wager or relevant history. | Keep Cass's knowledge distinct from Stark's. No mandatory approach. |
| Downtown | Permit clerk processes requests. Castellano handles NCR business. Barkus controls confinement. | Arrest changes access. Della is a prisoner or elsewhere according to her actual state. | No free walk from prison to a newly adjacent street. |
| Maintenance and shops | Valerie works at a service bench. Each merchant keeps one stock source. | Completed work changes availability or acknowledgment. | A closed counter should still tell the player where to return. |
| Council | Marsh receives petitions. Examiner tests applicants. Swanson convenes proceedings. | A live hearing takes precedence over ordinary posts. | No duplicate participants outside or revival after violence. |
| Vault | Troy, Phyllis and technical staff work on separate sides of medical and records access. | Index knowledge opens information only. | If refused, return to Downtown and other hearing strategies. |
| Below and beyond | Trix (bex), Griggs and the Ridge parties retain their existing routes and conditions. | Show a cleared threat, surviving ally or silenced relay when actually earned. | Do not turn an optional expedition into a required commute. |

### Density, measured in play

Four levels of attention are sufficient. Principals retain full stateful conversations. Secondary residents know one useful thing and can respond to its resolution. Ordinary workers have a task, a local opinion and a reaction. Background residents carry out a short readable action and can be examined. No anonymous copies of named residents.

Follow the [historical census and revised population targets](population.md). Plan for **150 distinct human NPCs** (140–160 across the mature city and periphery). Allocate 42 to the Courtyard, 50 Downtown, 44 to Council, 6 to Vault 8 and 8 to peripheral sites. Count each person once by home district. Measure shift attendance separately. Keep existing story gates and use current residents first.

At the approved scale, inspect each public approach on an ordinary shift. Expect a visible purpose, a person to ask or a destination worth visiting. At night distinguish a closed office from an abandoned district through light, an occupied post or a readable opening condition. A deliberate empty chamber can convey privilege. An empty clinic at noon requires an explanation.

- **Shift start.** Show a delivery, a handoff and an occupied station. Keep normal door approaches free. Use existing clock boundaries where they exist.
- **Workday.** A short route should connect two credible endpoints, such as a rail and a scale. Keep one service position reachable during movement. Never walk an injured or detained character to a routine job.
- **Evening.** Move only eligible residents between approved stations. Leave a route to essential help. Let the Spittoon and bunk room feel occupied without blocking a chair, companion or door.
- **Emergency.** Resolve death and departure first, then confinement, scripted event, lockdown and routine. Validate against actual story precedence. Resume only if still eligible. Save midway through a handoff and reload.

Use a small pool of situation-specific remarks with cooldowns. Silence is better than repeated exposition. A single exchange about a fitted sheet can carry warmth, status and a joke. It must not spend Toma's day. Keep the proposed Mira scene separate. Preserve existing optional baths interactions without extending their window or adding scenes.

## Things worth doing without following a quest marker

| Motivation | Discoverable opportunity | Cost or alternative | Observable result |
| --- | --- | --- | --- |
| Help someone | Treat Toma by day one | Stimpak, Doctor 30 or First Aid 35. Keep the dose or walk away. | Different bunk occupancy and item state |
| Get ahead | Trace the key to Connar's locker | Keep, investigate or pursue the established sale route | Ledger possession and downstream options |
| Learn the infrastructure | Follow chalk ticks to the rinse line and gauge | Repair or investigate from below where available | Working state and access change |
| Get legitimate work | Ask Vance about leave | Card, conduit or existing alternate resolution | Access to Annex intake and parcel |
| Get care | Ask Lin or inspect the old Auto-Doc | Compare established service and Science paths | Cost, treatment and relevant knowledge |
| Trade | Compare Bram's goods before and after day two | Barter, keep supplies or return later | Changed purse, stock and rumor |
| Waste an evening | Follow the sound of dice into the Spittoon | Gamble, talk to patrons or decline | Wager outcome, rumor or personal acknowledgment |
| Take a risk | Pick a private lock, sneak or steal | Find a key or leave it. Witnesses matter. | Property state, local reaction, possible loss of trust |
| Earn money | Read standing bounty and waybill notices | Ridge or cistern danger, need not accept | Single payout, board acknowledges completion |
| Choose a side | Investigate medicine diversion and Della's position | Deliver, conceal, expose or betray as supported | Ward, allies and hearing possibilities differ |
| Contest the sale | Seek Drawer 09, exam or mainframe | Different evidence, skills and permissions | New eligible hearing choice |
| Walk away | Ignore optional favors and go to proceedings | Lose opportunities without invented penalties | Yield remains possible at an ordinary hearing |

For each opportunity verify an environmental cue, a second way to learn of it, a refusal, the actual state transition and a return visit. Keep optional discoveries out of the quest log until the player learns enough. Avoid generic skill menus. Confirm at least eight distinct noncombat opportunities across the Courtyard and immediate services. Record actual skill, threshold, spend, success and failure. Do not invent checks to satisfy the target.

### Story continuity tests

- Keep the suit and armor distinction. Exercise voluntary, raided, slaver, outsideBorn, expelled, dontRemember and unresolved origin. Preserve one-use answers and low-IN choices. Never force a particular age or a literal surviving Vault 13 childhood.
- Connar's locker ledger and the 2268 last-stand tape are different objects. Track Marta, Sneed (Pell flags) and Roxy (Kess flags) separately. The tape names no seller. Preserve their ability to hear it before proceedings.
- Preserve day one rescue, day two changes and the day three 18:00 summons while free and out of combat. Finishing business costs one Heat under the established rule. Do not start the sale automatically. Test early hearing, prison, delayed return and post-slide exploration. Snapshot at actual departure.
- The 2272 archive concerns the Citizen register. The 2274 estate receipt does not establish murder. Do not promote the proposed washhouse chronology, printout or broken die search to live evidence by seeding generic shelves.
- Della uses prisonerJora and joraStacks. Respect joraFreed, soldJora, companion and held states. Gate guard Vance is the keeper binding. Castellano uses deputyRook and chamberRook, Marsh uses councilorMarsh and chamberMarsh, Halvorsen uses chamberCorvus. Preserve one identity across placements and deaths. Distinguish Red the gambler from Kellerman, and Kellerman from gate guard Vance. No early Latch or Buzzer scenes.

### Hearing regression matrix

Test a qualifying save and a closely matched denied case for each row against live predicates. If the implementation and bible disagree, stop that change and record both. The right column is a minimum negative or boundary test.

| Outcome | Preserve | Boundary |
| --- | --- | --- |
| reformist | Marsh available, unalienated, no chief deal, Heat below 7, both clerks and Bram alive | Heat 6 vs 7, each required death |
| charter | Charter found flag or actual document | Remove one source at a time |
| citizenExam | Passed exam | Failed attempt, low IN, no automatic pass |
| mainframe | Actual Vault hack | Reading an archive alone |
| scandal | Exposed outcome | Suspicion without exposure |
| ncr | Living Castellano, no chief deal and ledger copy, briefing or freed Della | Sell Della with and without independent evidence |
| forged | Seal or lifted stamp | Inspect without taking |
| gate | Sneed alive, no chief deal or sabotage, qualifying conduit, map or mapping | Sabotage and chamber hatch costs |
| bell | Roxy alive, no chief deal, unmapped and untapped, sabotage, report or sufficient solidarity | One vs two solidarity, mapped manifold, relay costs |
| chiefServant | Existing betrayal and rewards | Depart twice, verify no repeat reward or erased betrayal |
| outlaw | Swanson or Halvorsen dead, lectern override | Drawing a weapon alone starts combat and costs four Heat |
| indentured | Voluntary yield at ordinary hearing | Better bid available, confinement and breakout still work |

Independently test the hatch and relay after bloodshed, the chosen route plus deaths, revived-map aliases, pass revocation, Heat, lockdown, parole, missed conversations and the ability to leave. A redesigned street fails if it quietly decides the player's politics.
