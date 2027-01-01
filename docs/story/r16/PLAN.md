# Implementing Arrived Safely

**[Revision 16.2 · Player challenges](questions.md)** · Use the question rows under each scene. Each has an answer, a way to show it and an attempt to break it. Keep the 96 protected lines and 11 written details. The Q rows supply conditional directions, object descriptions and optional text. Verify the actual scene against [the test plan](validation.md) before accepting any row.

**[Revision 16.1 · continuity pass](continuity.md)** · Read the chronological limits and [legacy script register](legacy.tsv) alongside your row. Current code can still speak legacy lines. Keep those on the legacy route. Reconcile their R16 equivalents before booking a voice or changing a trigger.

**First assignment · R00** · Pin the checkout, reproduce the legacy build, record the existing city and allocate the files. Stop before code changes if the assignment is inventory only. The publication of this plan does not start a build or change a save.

**First playable delivery · R17** · Start in the actual yard. Get out of the sale, catch a lie at the scales, follow the freight to Reno and get somebody somewhere they choose. Walk back into the existing city. Let a family decide whether the journey is over. Demonstrate this before building all of the alternate routes.

[Approved story](story.md) · [Revision 16 books](../README.md) · [Assignments](tasks.tsv) · [Acceptance](validation.md) · [Record definitions](state.md)

[Vault City implementation plan](../../locations/vault-city/VC04-VC06-Plan.md) · [Agent register](../../locations/vault-city/VC04-VC06-Register.tsv)

The VC04–VC06 phases break down the city work. The R-task prerequisites and acceptance rules still apply.

## Baseline

The independent review and pinned links use `e0a71951`. The working references were checked after MECH01 at `9e6676fa` and compared through the ENV01 integration at `426d6b25`. These are planning references. R00 must record the actual build used for implementation. Keep older progress notes as a history of work shipped under different rules.

## Open the packet for a scene

| File | What the implementer gets |
| --- | --- |
| [City and scales](city.md) · P03–10 | Entrance, Toma, the six answers and silence, ordinary shifts, spoon, tracker, receipt, separate deaths, hearing, twelve exits, hook and reader |
| [Highway and New Reno](reno.md) · P11–21, P27–28 | Guard work, four movers, two locks, mill, real hire, bank, offer, safe return and repeat freight |
| [Redding and other roads](north.md) · P23–26, P39–47 | 200 bowls, yard, Una, shop, bakery, wedding, grain, other letters, companions, optional vault and bullion |
| [Coming home](return.md) · P29–38 | Loading, private line, open floor, workers’ choices, works, machine, five settlements, personal ending and final card |
| [Location register](locations.tsv) | 64 entries covering 46 manuscript sections. 48 extensions, one direct reuse, 13 builds and two editorial entries. 61 exact starting references. A hook can be a proposed scene’s nearest existing connection. It does not prove the scene is playable. |
| [Continuity register](legacy.tsv) | 48 editorial instructions with file, line, SHA-256 of the source line, draft or action and local test. The scene brief includes the relevant IDs. R04 and R28 own the full reconciliation. |
| [Exact text](dialogue.tsv) | 96 attributed manuscript lines and 11 written details. The original 92 attributed lines retain their wording and IDs. The new optional lines are P07-L04, P08-L04, P42-L01 and P47-L01. Each has a stable ID, speaker, channel, wording, condition, alternate and recording disposition. |
| [Playable alternatives](branches.tsv) | 134 paired choices with ordinary and low Intelligence wording, gestures, context, replies and results. Each points back to its full scene. These are proposed branches. |
| [Additional copy](voices.md) | 55 proposed lines for announcements, alternate testimony, notes, costs, companion reactions and results. |
| [Record definitions](state.md) | Save and restore, aliases, actions, witness delivery, custody, receipts, payload, political control and endings. |
| [Test book](validation.md) | Hostile paths, control cases, acceptance criteria and build-specific evidence. |
| [Checker and local export](check.py) | Verifies the plan. Emits a paragraph inventory and a source review queue without changing the checkout. |

**Example handoff.** For R10 start with [P09](story.md#p09). The apprentice’s original is P09-W01. Fitch’s sales pitch is P09-L01. The blank is P09-W02. P09-L03 belongs to her father. He cannot say it just because the player sees the hook. He must receive her original from her after she stayed home and that same run returned. Read P09’s table in [city.md](city.md), then trace the card and the person independently. Load a save with the truck destroyed. The original stays put. Load one in which the driver returns without her. Let her deliver it. Take the card yourself on a third run. The first two deliveries cannot play.

The work is keyed by manuscript page, independent of play order. P02 introduces the story and P22 is a route chooser for readers. Neither is an in-game screen. The first safe stop on P38 has no fixed coordinate. A city visit, a map crossing, a topic viewed, a known address and a signed commitment are separate events. Never add a forced meeting to reach a scene quota.

## Generate an assignment

[The brief generator](brief.py) reads the live work order. It prints a task’s objective, required evidence, predecessor checks, file list, relevant story, assigned scene instructions, local tests and the corresponding rows from the dialogue and location registers. It never executes a task or changes status.

```sh
python3 -B docs/story/r16/brief.py --ready
python3 -B docs/story/r16/brief.py --ready R00
python3 -B docs/story/r16/brief.py R10
```

The first command lists the starting assignment. The second shows what can be claimed **if R00 has been accepted**. Supply the full set of accepted IDs on each call. Missing predecessors are rejected. The third prints the complete brief for the scales and highway post for review at any time. Cross-cutting assignments include selected context pages and require the full scope in their row. The lead retains the accepted commit list in the active progress record. Keep generated briefs outside the repo to avoid stale duplicates.

## Work order for one person or several

[The task table](tasks.tsv) is the source for the graph. Each row has an owner role, predecessors, assigned pages, existing code anchors, a concrete change and acceptance evidence. All gameplay tasks begin unimplemented. A predecessor counts only after its combined revision and evidence have been accepted. A task number is a stable handoff ID. It does not measure effort or completion.

| Delivery | Assignments and parallel work | Gate |
| --- | --- | --- |
| Baseline | R00, then R01 tests, R02 saves, R03 places and R04 text in parallel | Pin the legacy behavior. Sign off the state names, location reuse and line ownership before writing new state. |
| Rules and city | R05. R06 road and R07–08 city can advance independently. Join at R09, then R10. | Create and load both campaigns. Prove all twelve departures and the optional card test. |
| Short route | After R06, R11–12 Reno, R13 freight and R15–16 return can run while the city finishes. R14 needs R10, R12 and R13. Join at R17. | Walk end to end and reload at the scales, shed, escape and return. Make the personal ending work first. |
| Expansion | After R17 run R18 bank, R19 yard, R21 party and R22 northern towns separately. R20 needs bank and yard. R23 and R24 follow party. | Prove a genuine good seat, a costly alternative, sellout and recovery, companion reactions and optional expeditions. |
| Public decision | R25 floor after bank and party. R26 works after yard and party. R27 joins them with freight, letters and the spur. | Five positive settlements plus negative cases. Personal exit, loss and surrender still work. |
| Release | R28 text and voice review, R29 independent acceptance, R30 rollout and rollback | Both old and new campaigns load, tests and real private build pass, main contains every accepted tip. |

For one agent, execute R00 through R30 in order. For a team, claim only ready rows. Typical first split after R05 is city, road and verification. After R06 add independent dock, trade and homecoming work. Leave one integrator responsible for each shared file even if several agents are active. An assignment lists files to inspect. It never grants two people simultaneous write access.

### Ownership and integration

| Single writer | Surface | Contract for other contributors |
| --- | --- | --- |
| Save owner | Frontend campaign selection, `main.mjs`, `records.mjs`, `slots.mjs`, `saves.mjs`, `continuity.mjs`, `charter/proof.mjs` | Submit named transition, required data, cancellation, serialization, old-save and invalid-record fixtures. Only this owner changes persistence. |
| City owner | `servants/data/`, current placements and local judgment | Road and return supply handoff facts. Keep one owner of `dialogs.js`. Submit focused handlers in separate modules where supported. |
| Road owner | `bond.mjs`, `roads.mjs`, `almanac.mjs`, `pipeline.mjs`, pursuit and shared time | City decides the ruling. Road applies it at passage. Home supplies the return action. Trade supplies cargo facts for `winter.mjs` through this owner. |
| Reno owner | `streetlife.mjs`, `neon.mjs`, `shark.mjs`, `escrow.mjs` and the bank | Trade gets a delivery receipt. Party gets a witness event. The bank cannot maintain a second crew list. |
| Trade and yard | Trade owns cargo and `watch.mjs`. Yard owns `railhead.mjs`, `yard.mjs` and `gold.mjs`. | Northern, bullion and Den work submit focused changes through these owners. The Den’s `flour.mjs` is shared with trade. |
| Party owner | `march.mjs`, `people.mjs`, companion departures and camp | Expeditions supply rescue or breach events. Only real companions and independently manifested passengers can arrive. |
| Home owner | `homecoming.mjs`, `gate.mjs`, `verdict.mjs`, floor and crossing geometry | Works owns `current.mjs` and `under.mjs`. Endings owns `settle.mjs` and `plates.mjs`. Submit facts about control and losses through home. |
| Map and speech owners | Mapper source maps, compiled registries, `runtime.js`, `social.mjs` and `counter.mjs` | Scene owners submit speaker, line ID, state, physical approach and exits. Map owner builds once. Speech owner binds after trigger tests. No automatic actor relocation. |
| Integrator | Shared launchers, generated manifests, build identity, branch reconciliation, progress and delivery | Record touched paths, base and head for every branch, test together, preserve parallel work, report merged ancestry and separate play evidence. |

Use the paths in the TSV for exact roots. For unlisted shared surfaces, record a single owner before edits. Keep separate scratch directories and ports. Never regenerate a shared atlas, city project, asset pack or release in another lane. A stale base requires a fresh comparison and rerun. Do not force-push over a different tip.

## What to implement at every interaction

1. Resolve manuscript facts, current save version and existing placement. Read the whole scene and both adjacent pages, the relevant numbered book, location history and the existing script. Compare existing lines with the approved intent. Keep working interactions unrelated to the change.
2. Bind a subject, location, range, schedule, conditions for seeing versus doing, first and repeat display, ordinary choice, low-IN choice or gesture, refusal, interruption, hostility and return. No new permanent HUD or quest-marker system. The player should see or hear what can be acted upon.
3. Preview the actual cost and loss. At commit resolve the person and object again. Validate ability, presence, posture, witness, target, cargo, funds, capacity and party. Rejected and inspected actions cannot spend a key or advance a departure. One successful action writes one durable event with its consequences.
4. Refresh props, body, inventory, journal, local ambient reaction, available choices, route and distant knowledge separately. Let a physically missing speaker leave a real alternative. Repaint and reopen never grant XP. Keep AP confined to combat.
5. Exercise ordinary choice, IN 1–3 gesture, hostile route, failure and walk-away. Save before and after, then reenter from another approach. Check who moved, learned, spoke, got paid, died and can still act. A required player action needs a visible affordance and feedback on failure.
6. Submit the evidence below. The integrator checks that a working city or private save did not regress in the combined build.

### Preserve Vault City

Start with the installed project and the source locations in [the register](locations.tsv). Keep Processing, Annex, Stacks, barracks, clinic, tunnels, Custody, Ridge, North Overflow, Vault 8, Citizen’s Walk, gallery, cart and scales. Compare the return copy with the west gallery using the same zoom, approach, door thresholds, rail, lectern and view through the grille. Measure the standing area and walking route for every occupied seat. Use an existing seated pose if available, otherwise flag the art need. Hold the seated joke until the audience is visibly seated. Test automatic sliding doors and pass rules in both directions. Preserve roof cuts, schedule, object IDs, alias history, collision and save entry. No wholesale city rebuild.

For new ground follow the [district evidence](../../frontier/README.md), [place IDs](../../frontier/places.md) and [map authoring instructions](../../../servants/mapper/AUTHORING.md). Record each new interaction’s local map ID, arrival hex, facing, occupied cells, door pair, clearance, unarmed route, sight line, cover and escape. Use measured positions from the live Mapper. A site described in a book does not establish usable coordinates. Test all six directions, civilians in the line of fire and alternate entrances. Keep the mill transaction visible on foot. Resolve the open casino-frontage placement in P27 before building its doors. Use parked vehicles and travel transitions. No driving simulation is required.

## Line-by-line conversion

The manuscript is locked source. The numbered guides resolve conditions. Draft choices, extra dialogue and proposed data structures fill implementation gaps. Submit any change to an approved fact or an established character for review. Do not silently promote a draft to a recorded performance.

- `Pnn-Lnn` preserves exact attributed wording, including the partial quote on the microphone. `Pnn-Wnn` holds an inspectable inscription or message. A letter never spawns its author.
- `Pnn-Bnn` is one decision with normal and low-IN presentation. Some alternatives are physical gestures. The result column includes stage directions and costs. Render only the actual spoken words. Use the linked paragraph to identify a speaker omitted from the shorthand. Keep the same consequence for equivalent actions. Do not offer a fact the character has not learned.
- `Vnnn` is proposed additional copy. Keep placeholder values conditional. For ordinary stock dialogue, reuse current text and default responses when their meaning still holds. Do not invent another named actor to fill a branch.
- Existing dialogue is distributed through handlers, dynamic templates, low-IN paths, logs, floating text, mail, labels, combat interruptions and result slides. Run the local export below. It deliberately includes non-dialogue so a search for quoted strings cannot silently drop computed text. Review by handler and record the rendered output for each reachable variant. An approved page can require action without any new line.
- Keep IDs stable. Append new IDs. When changing a table, reconcile the TSV against the source without renumbering accepted lines. A line moved to another guard retains its identity unless its meaning changes. A deleted line stays in the migration record with disposition and reason.

| Binding | Use | Negative condition |
| --- | --- | --- |
| Haskell, existing `voss` | `case` at P16-L01, `fitch` at P16-L02, `wire` at P36-L01, `chair` at P36-L02 | No reused insurance greeting without a real two-party case. No `wire` for a dead or disconnected banker. Keep her P31 feed private. |
| Halvorsen | Existing public role and exact matching takes | No cuff, wound, arrest or memory can summon a performance. |
| Dottie, Latch, Buzzer | Current encounters, rescue and relief checks, optional vault entry | Do not let presentation create the meeting, jump recruitment gates or play a dead actor. |
| Every other line | Existing frame, correct `speakAs` or actor route, matching crop and text first | No borrowed speech for a different line. Keep private media outside the repository. |

### Generate the local review queue

From repository root with Python 3.10+ and the project’s Node runtime, use a new local folder outside the checkout for each export.

```sh
python3 -B docs/story/r16/check.py
python3 -B docs/story/r16/check.py --anchors
python3 -B docs/story/r16/challenge.py
python3 -B docs/story/r16/check.py --export ../r16-review-001
```

Use `--anchors` at the planning baseline. Later compare moved functions by name and actual contents against the recorded revision. The default check does not pin old line numbers. `beats.jsonl` indexes the complete treatment by page and primary task. `source.jsonl` contains each nonempty line in the named data, engine and Mapper script, HTML and JSON scopes, excluding tests, drivers and private or asset folders. Inspect the exact line at its path. The preview is clipped at 260 characters. The hash covers the full line. Scope other live entry points or packed strings found in R00 separately. Match moved code by function and hash, never by offset alone.

Keep the review queue local. Fill `disposition` with `keep`, `rewrite`, `retire-for-r16`, `new` or `non-player`. A reviewed range can cover one handler’s non-player lines. Preserve separate IDs for distinct rendered alternatives. Each replacement links its source hash, before text, after ID, speaker, condition, state effect, fallback, test and recording. Capture rendered output at the existing speech surface as well as the logs, inventory and map. Zero unresolved player-facing strings at R28. Keywords prioritize review. A hit is neither a bug nor a counted line of dialogue.

## Instructions to give an agent

Use this brief with a row ID and its accepted predecessor commits. The row supplies the existing paths, assignment and required evidence.

> Implement the assigned row of docs/story/r16/tasks.tsv on a fresh branch from the agreed main commit. Read AGENTS.md, MASTER_PLAN.md, PROGRESS.md, the active numbered books and PLAN.md. Check the specified pages, scene book, location rows, source lines, draft alternatives, state transitions and hostile paths. First reproduce current behavior and record the legacy fixture. Preserve existing Vault City placement and discovery. Work only in your assigned write set. Send changes to shared files to their owner. Deliver a working, reversible change with before and after saves, automated tests, an actual in-game walkthrough and failure evidence. Do not fabricate flags, skip the campaign or change a legacy expectation to make a test pass. Report exact branch, base, tip, paths, IDs, remaining blockers and the next ready row.

For an independent reviewer use a separate checkout at the integration candidate. Reproduce without the author’s debug fixtures or solution guide. Try the negative path first. Report observed outcome, expected outcome, shortest reproduction, save boundary, severity and affected IDs. Preserve failures and return them to the owning row. Only the integration owner rolls a ready revision into the player build.

### Required handoff

```text
Task and base SHA
Owner, branch and final SHA
Accepted dependency commits
Changed paths and shared-file owner
Pages, location anchors, actor IDs and line IDs
Before state, player action, visible response and durable result
Skipped speaker, rejected action and retry
Save before, save after, reload and second visit
Command, environment, tests passed, failures and runtime
Private build identifier, footage, map comparison and performance
Open issues, rollback instruction and next ready assignments
```

Default rollback before release is to stop selecting R16 and open the unchanged legacy slot family. Keep the separate R16 save for diagnosis. Never reinterpret it as R15. A finished document, successful import, headless test or attractive screenshot cannot substitute for the route in the actual player build.
