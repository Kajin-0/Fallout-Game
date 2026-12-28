# Servants of the Gate | Master development plan

**[Project direction and fidelity rules](AGENTS.md)** — Servants of the Gate tells a new story with the look, controls and mechanics of classic Fallout 2. Read before planning or changing player-facing work.

Edition 1 · 2026-12-25 · Long-term design and campaign instructions for Fallout-Game

## First five minutes for any agent

**Continuity gate.** Before constructing a returning place, route, character or technology, Codex and Gemini must check the [2274 evidence shelf](docs/frontier/README.md), the [ranked findings](docs/frontier/audit.md) and the [Rev15 continuity choices](docs/story/07_CANON_AUDIT_2274.md). Cite the relevant ID and selected branch in the design or change description. Escalate a conflicting name, date or save identity for review before changing it.

1. Read [PROGRESS.md](PROGRESS.md) first for current ownership, evidence, next action and outstanding problems. This plan describes intended work. Reading either file does not start a campaign.
2. Work from the VPS checkout at `~/Fallout-Game` or its assigned worktree. Inspect applicable AGENTS.md files, `git status -sb`, `git worktree list`, `git log -5 --oneline` and local versus remote history. Follow [shared builds](servants/README.md). Fetch before branching and integrating. Preserve other agents' changes, including untracked files and local commits ahead of origin. Never reset to a stale remote tip.
3. [Act I](servants/index.html) is the district game. The [Northern Frontier](servants/mapper/frontier.html) uses that runtime across districts, authored maps and the road. Follow the [local kit and server recipe](servants/mapper/README.md) before opening a regional game. Older Last Draw and Pump Station builds are historical. Inspect [dialogue and flags](servants/data/dialogs.js), [zones](servants/data/zones.js), [NPCs](servants/data/npcs.js), [items](servants/data/items.js), [runtime](servants/engine/) and [tooling](servants/tools/). Verify actual behavior in code and playtests. Follow the story documents for intended content.
4. Confirm the User's current assignment and budget. Use the existing fallout tmux session when requested. Never interrupt occupied sessions or continuously poll the VPS. Coordinate Codex and Gemini by branch, ownership and tested integration revision. Use only “the User” in briefs. No personal identity in prompts, paths in published reports or credits.
5. Record the base, owner, scope, evidence path, deadline and next operation in the tracker. If another checkout owns it, stage your results in your worktree and reconcile at integration. Update at milestone transitions, failure and handoff. Stop when the assignment passes. No automatic escalation to another campaign.

## Product and narrative

An original, adult, darkly humorous isometric RPG in northwestern Nevada and northern California in 2274. Classic turn-based controls, dense exploration, institutional hypocrisy, strange science, psychological horror, local politics and real consequences. Favor clean readable interfaces, restrained green text and visual storytelling. Preserve the player's freedom to be compassionate, criminal, obtuse, clever or violent. Communities should have independent lives.

Lot #09, “Thirteen,” starts collared in Vault City. Calloway's estate, Guthrie's murder and Connar's failed resistance lead to the Second Auction. A false death filing threatens the wider district. Fitch, the Title Guild, NCR annexation, Lindqvist's winter calculation and automated reclamation connect a personal fight for freedom to the future of entire communities. Preserve the soup line and Rehearsal, Lupe's oath, the exemption list, the return to the auction floor, a playable late arrival and alternative final resolutions. Never conflate Guthrie's murder with Calloway's unresolved cause of death.

**Story authority** in [docs/story](docs/story/) is 00 bible and travel rules, 01 Act I flag bridge, 02 northern frontier, 03 Reno and Vault 26, 04 Charter and endings, 05 independent quests and companions, 06 encounters, 07 continuity and route audit. Check those files before authoring. Resolve conflicts explicitly. Preserve six origins, eleven exit outcomes and indenture fallback. Verify clock exceptions, sabotage cap, costs and witness rules against the current revision. No implied completion of planned content.

### Scale and quality targets

These are planning ranges. Reforecast from measured output after F03 and the first settlement. Do not pad counts.

| Dimension | Target |
|---|---|
| Story | Four acts, 35–50 hours per run, 80–100+ hours across paths, five political endings with modular epilogues |
| World | 11–15 major destinations, 80–150 playable maps, 40–80 encounter layouts |
| Population | 400–800 named NPCs, 60–120 character archetypes |
| Content | 150–300 quests and subquests, 300k–700k dialogue words, 500–1,000 items, 3k–10k environmental assets |
| Presentation | Six directions, scalable sprites, 1080p/1440p/4K, 60 FPS target on specified hardware |
| Delivery | Offline desktop, modular web builds, isolated HTML demonstrations and reusable editors |
| Review ambition | Exceptional story, atmosphere, agency and stability. Aim for 9.5/10 or better on originality, combat, environments, characters, UI and replayability. Only the User approves subjective results. |

## Iteration and protection rules

**Scaffold first across the whole route.** A geographically misplaced Gecko made early decoration wasteful. Set the approaches, landmark order, travel paths and permissions in every settlement before detailing one. Walk the connected geography, run the game systems on it, then furnish the environments. Defer finish work until the campaign plays end to end. Keep original drafts openable for comparison. See the [four-town plan](docs/frontier/f05.md) and [standing direction](AGENTS.md#world-and-story).

Pursue breadth first. Maintain one verified playable route while expanding across the game. Record coverage separately from approved quality. An unfinished asset may support a working quest. Stable IDs must survive replacement, save migration and repeated placement. One shared implementation of projection, collision, object behavior, simulation and rendering serves the game, editor, CLI and tests. Keep approved source meshes, textures and art immutable. Candidate replacements require side-by-side evidence and explicit acceptance. Preserve the last working build and rollback revision. Changes must be reversible without rewriting unrelated maps.

| Area | Pass A · foundation | Pass B · coverage | Pass C · depth | Pass D · refinement |
|---|---|---|---|---|
| Engine and tests | Interfaces and baseline | Main paths | Advanced behavior and adversarial cases | Performance and certification |
| Maps | Editor prototype | Connected geography | Interiors, inhabitants and events | Lighting, visual continuity and detail |
| Art | Registry and extraction | Source or placeholders | Improved remasters | Approved Blender replacements |
| Characters | Existing models | Population | Identity and varied movement | Meshy faces, anatomy and equipment |
| Story | Flag contracts | Complete main route | Branches, witnesses, consequences | Voice, pacing and playtest |
| Combat | Reliable mechanics | Archetypes | Tactical behaviors | Balance, feedback and hitch removal |
| Items | Definitions | Catalog | Regional trade and scarcity | Artwork and usability |
| NPCs | Placement | Population | Routines and reactions | Personality and relationships |
| Audio | Playback | Coverage | Positional and environmental response | Mix and transitions |

## Engineering architecture

Maintain existing JavaScript through tested adapters. Introduce TypeScript incrementally. Prefer HTML/CSS, Vite or equivalent, WebGL2 where justified, Python/Pillow/OpenCV/NumPy for offline processing, Blender for offline renders, versioned JSON authoring, SQLite or generated manifests, Playwright and structured CLI. MCP is optional later. Evaluate Electron and Tauri on measured packaging needs. Avoid dependency churn and parallel engine rewrites.

Proposed boundaries under `servants/` are logical destinations. Move files only when a tested change benefits.

| Area | Components |
|---|---|
| engine/ | Core, simulation, rendering, navigation, combat, animation, inventory, dialogue, quests, audio, persistence, UI |
| editor/ | Mapper, asset browser, character, dialogue and quest editors |
| world/ | Regions, maps, encounters, prototypes, prefabs |
| content/ | Characters, creatures, items, weapons, armor, dialogue, quests, factions |
| pipeline/ | Import, extraction, catalog, Blender, textures, atlases, compiler, validation |
| tests/ and tools/ | Unit, integration, gameplay, visual, performance, CLI, diagnostics and packaging |

### Cross-system contracts

- Separate world coordinates, projection and display. Keep terrain and roof grid independent of movement hexes. Calibrate actual source conventions before freezing constants. Store elevation, anchor, pivot, direction, local offset, footprint and render scale separately. One 4× sprite occupies the same ground as its 1× counterpart. Test negative coordinates, boundaries, zoom, camera transforms and six directions.
- Maps need schema version, stable map and instance IDs, elevations, layers, prototype references, overrides, connections, roofs, lights, exits, triggers, spawns and content dependencies. Distinguish reusable prototypes from mutable instances. Save deltas against map versions. Preserve unknown fields or reject explicitly. Provide migrations, automatic recovery and deterministic round-trips.
- Keep movement, vision, projectile blocking, cover, sound, light, interaction and damage separate. Use common queries for preview, pathfinding, hits and AI. A chain fence, solid locker, smoke cloud and open door need different answers.
- Seed supported simulation randomness. Record engine version, seed, base world, inputs and state hash. Permit headless quest, combat and navigation checks. Keep rendering out of simulation outcomes.
- Store untampered sources, extracted assets, candidates and approved versions separately. Catalog stable IDs, source locator/hash, crop, provenance, material, architectural family, orientation, damage, biome, compatible edges, anchors, footprints, tags, review grade, approval lock and version. Key processed caches by content, scale, pipeline and art direction. Load approved overrides, then usable remasters, then references, then marked placeholders. Keep every approved fallback.
- Load regional packages on demand. Build previews with small dependencies. Retain source archives, private audio, bulk renders and playable private builds outside public Git. No paid services, external uploads, publication or destructive cleanup without appropriate authorization.

## Phases and exit gates

### 0 · Preserve the baseline

Inventory main, agents, worktrees, private dependencies, build and asset scripts, incoming references and tests. Record exact revision, asset hashes, configuration, working scenarios, screenshots, current performance and known defects. Reproduce the baseline or identify the precise missing dependency. Maintain architecture, art direction, asset policy, geometry, map/save specs, issue list, decisions and agent conventions as they become real. Use PROGRESS.md for campaign history. Exit with a known recovery point.

### 1 · Engine foundations

Isolate loading, asset management, simulation ticks, input, entities, events, rendering, animation, navigation, combat, dialogue, audio, serialization and diagnostics behind tested interfaces. Preserve current controls and character assets. Exit when an independent map uses the shared runtime and regression tests exercise the legacy path.

### 2 · Asset infrastructure

Inventory supplied references and remasters. Detect backgrounds, alpha, irregular groups, labels and candidate regions. Match old sheets to remastered crops, normalize anchors, preserve animation groups, generate thumbnails and route questionable results to review. Compare original, remaster, candidate, Blender render, masks, connections and gameplay scale. A approved, B usable, C visibly imperfect, D reference/placeholder, F unusable. Do not infer collision from pixel masks alone. Exit with reproducible imports, stable IDs and visual replacements that preserve every placement.

### 3 · World Mapper

Build searchable thumbnails, favorites and recent kits, wide viewport, inspector, layers and diagnostics. Support pan, zoom, elevation, hex/tile overlays, placement, rotation through valid views, free offsets, multi-select, copy, duplicate, delete, undo/redo, autosave, recovery, play from cursor and return. Add wall runs and corners, openings, floors, roof groups, rooms, fences, roads, pipes, decals, furnishing and seeded clutter. Assemble assets into editable doorways, rooms, buildings and districts. Preserve authored landmarks and tactical layouts.

Expose NPCs, patrols, containers, locks, traps, scripts, dialogue, quests, transitions, elevators, encounters, sounds and lights. Overlay invalid placement, blockers, visibility, reach, selection, sight, cover, missing art and quality. CLI operations should cover catalog search, create, inspect, edit, validate, render and playtest using the same library. Exit when a designer and an agent can edit the same document and play it without changing engine code.

### 4 · Rendering and simulation

Test projection and picking, foreground fades, behind-wall highlighting, red cursor visibility, roof groups, windows, doors, multi-hex objects, elevation and partial occlusion. Use footprints and explicit constraints for sorting where needed. Profile before adding batching, atlases, spatial indices, culling, background decode, prefetch, eviction or terrain caches. Validate exit targets, reachability, unintended overlaps, enclosed NPCs, aim through obstacles, inaccessible loot and missing references. Measure firing distances, cover, chokepoints, independent approaches, escape and melee access. Exit with repeatable geometry and performance fixtures.

### 5 · Dry Wells production trial

Original test map, optional future settlement. Build 6–10 structures with bar, store, clinic, workshop, home, warehouse, fenced yard, damaged road, ruined buildings, wilderness boundary and underground utility access. Target 20–30 residents, guards, traders, criminals, workers and creatures. Include multiple entrances, loot, locks, merchant, witnesses, night lighting, an investigation, combat, peaceful solution and persistent consequences. Exit by constructing, saving, reopening, compiling, playing, modifying, recompiling and replaying with unrelated state intact.

### 6 · Content authoring

Character editor covers identity, appearance, SPECIAL, derived stats, skills, traits, perks, equipment, faction, behavior, schedule, personality, quest and death effects. Item editor covers gear, ammo, food, tools, drugs, medicine, books, keys, valuables and quest items. Dialogue graphs support skill, trait, reputation, inventory, memory, emotional, low-INT and companion branches, hostility and rewards. Quest graphs define entry, alternatives, dependencies, objective updates, failure, death, world changes, journal and slides. Test finding evidence before meeting the issuer. Use reviewed operations for flags, items, reputations, faction, combat, doors, movement, time, quest lifecycle, encounters and map state. Exit when ordinary content needs no engine edits.

### 7 · Geographic coverage

**Northern Frontier · L01.** Keep the [classic direction](AGENTS.md) and [manual evidence M02, W01](docs/frontier/README.md) in view. On the [regional survey](servants/mapper/frontier/README.md) a walker chooses ground, changes bearing and enters a local field. Seeing a place, hearing a report and visiting it are separate. The player still chooses when to buy a freight seat and how to answer a roadside interruption. The ticket and the walk share one clock. Use the [Mapper geography tools](servants/mapper/AUTHORING.md) for survey data. The [Vault City](servants/mapper/frontier/VAULT-CITY-PLAN.md) and [Gecko](servants/mapper/frontier/GECKO-PLAN.md) studies reserve returning landmarks. They leave the playable districts in place.

The following ranges describe the wider design. Count a playable place only after testing its approach, entry, purpose and return. Never disclose a planning label as a destination.

| Region | Maps | Identity |
|---|---:|---|
| Vault City | 12–18 | Servitude, citizenship, walls and Stacks |
| Gecko | 6–10 | Ghoul society, power and industrial decay |
| Modoc | 5–8 | Farms, siege and seed corn |
| Klamath | 4–7 | Frontier and wilderness |
| The Den | 6–9 | Crime, trafficking and addiction |
| Redding | 7–11 | Mines, ranching, famine and politics |
| Broken Hills | 3–5 | Abandonment and mutant life |
| New Reno | 12–20 | Vice, finance and rival families |
| Sierra Army Depot | 4–7 | Military technology |
| Vault 26 | 5–8 | Psychological and technological horror |
| Navarro Ruins | 4–7 | Enclave aftermath |
| Independent locations | 12–25 | Discovery and unrelated stories |

The table sums to 80–135 before reusable encounters. Build travel and exits, then terrain and landmarks, interiors and navigation, populations, quest changes, environmental details, then light/weather. Exit with every major destination reachable and return paths verified.

### 8 · RPG systems

Implement progression, derived stats, tagged skills, levels, perks, modifiers, injuries, addiction, poison, radiation and gear effects. Exercise social, scientific, stealth, ranged, melee, unarmed, medicine, outdoors, low-INT and criminal builds. Support drag/drop, slots, ammo, reload, stacks, weight, theft, containers, trade, companion bags, quest items and visible equipment. Regional supply depends on production, wealth, caravans, shortages, politics and reputation. Keep early loot scarce and armored guards dangerous. Travel uses a single clock for discovery, routes, shortcuts, caravans, pressure and encounters. Exit with persistent progression across regions.

### 9 · First full campaign

Build one playable route from character creation through slides. I covers intake, ordinary servitude, Stacks cells, politics, Vault 8, the investigations, Second Auction and breakout. II covers Fitch, Gecko engineering, Modoc survival, Redding soup and Rehearsal, shortages and NCR pressure. III covers Reno families, Sierra Escrow, Vault 26, Maren, exemption list and Calloway. IV covers arrival conditions, identity, witnesses, Council, Core, winter logistics, Chief Bailiff, political settlement and epilogues. Expand into reformist, revolutionary, technical, diplomatic, broker, low-INT, outlaw, late, companion-heavy and solo fixtures. Check Open Ledger, Shadow Charter, Broken Bell, Quiet Annex and New Director/Counter-Auction against current story rules. Exit with end-to-end evidence and explicit branch gaps.

### 10 · Secondary content

Plan 25–40 main sequences, 30–50 major and 60–100 minor quests, 7–12 companion arcs, 8–15 science-fiction discoveries, 60–120 encounter scenarios, 150–300 environmental stories and 20–40 rare comic encounters. Categories overlap. Maintain independent settlements, adult satire, contested political motives, science and horror, emotional consequences and unexplained mysteries. Track independent optional content separately. Exit with tested alternative orders, failure paths and epilogue callbacks.

### 11 · Living world

Schedules include home, work, food, shopping, medical visits, worship, guard duty, drinking, social life and travel. Advance distant regions using summaries. Witnesses may flee, speak, assist, report, demand restitution or attack according to location and relationships. Model theft, violence, trespass, intimidation, generosity and betrayal. Companions have equipment, combat preferences, relationships, autonomous decisions, objections, departures, healing, context dialogue and persistent death. Persist bodies, dropped gear, stolen property, containers, locks, destruction, displaced populations, rebuilt structures and faction change. Exit with comparable state after saving, leaving, advancing time and returning.

### 12 · Environment production

Start a small calibration pilot after mapper proof. Fit camera, character scale, floor axes, shadows, light, anchors, color and edges against approved characters and supplied references. Offline Blender renders can replace individual sprites. First compare identical buildings at the same camera and scale. Prioritize common connecting geometry. Develop Vault, residential, adobe, salvage, industrial, commercial, military, abandoned, farm and mine kits. Vary rust, paint, concrete, wood, glass, dust, oil, wiring, fabrics and contamination. Animate fans, machinery, screens, doors, steam, lights, water, fire and smoke. Check exact tile masks, joins, door traversal and alpha edges in assembled scenes. Exit with approved interchangeable kits and rollback evidence.

### 13 · Character production

Reserve the User's Meshy face references for C01. Inventory and compare first, no independent Astra redesign. Start with one male Vault character. Evaluate identity, landmarks, age, expression, hair, skin, head proportions, neck connection and continuity across armor. Use approved Vault male/female scale, existing rigs including Rig 06 where appropriate, original meshes and textures. Preserve the standard pistol and approved item imagery including replacement frag, dynamite, leather and metal MK II.

Cover citizens, servants, merchants, farmers, guards, raiders, soldiers, scientists, doctors, mechanics, tribal communities, ghouls, mutants, Brotherhood, remnants and criminals. Cover idle, walk, run, turn, interact, use, crouch, social poses, punch, kick, melee, pistols, rifles, heavy weapons, throwing, reloads, directional damage, recovery and deaths. Compare previous, reference and candidate in six directions, close-up, slow motion and gameplay. Reject broken wrists, shoulder or groin collapse, foot drift, displaced hands, missing frames, weapon regressions, texture loss and identity or scale shifts. Exit by explicit approval per candidate.

### 14 · Tactical combat

Validate AP, sequence, AC, threshold/resistance, criticals, targeted attacks, injuries, knockdown, ammo, range, bursts, explosives, energy packets, melee, unarmed and companion AI. Rats swarm or flee, dogs flank, scorpions close, raiders exploit openings, trained guards coordinate, civilians seek safety and robots follow readable rules. Preserve right-click aiming, punch/kick, red hostiles and combat hex, green allies, yellow neutrals, AP only during combat, unobstructed cursor, behind-wall misses, appropriate sound and prompt combat exit. Simulate seeded matchups by build and record win rates, turns, damage, ammo, healing, armor effectiveness, criticals and AI timing. Exit with regression scenarios and justified early difficulty.

### 15 · Atmosphere and interface

Day/night fades, local and emergency light, outages, visibility, dust, wind, appropriate precipitation, steam, particles, fire, machinery and character lighting. Use authorized local audio only. Test ambience, surfaces, room transitions, positional cues, weapons, machinery, combat and mixing. Refine creation, reset, character sheet, inventory, barter, map, journal, dialogue, skill selection, save/load and combat. Keep minimal chrome and readable classic styling. Exit with before/after previews and accessibility checks.

### 16 · Balance and performance

Measure opening duration, first upgrade, scarcity, route time, travel overhead, grinding, recruitment, discovery, dialogue repetition, unintended lateness, reloads and skipped companion quests. Define eligible optional-content denominator before testing the 65–75% first-run hypothesis. Profile the same revision, scene, hardware, resolution, sample duration and warm/cold state. Record exceptions and outliers. VPS headless results cannot establish desktop GPU performance.

| Metric | Proposed release threshold |
|---|---|
| Frame pacing | 60 FPS target, median ≤16.67 ms and p99 ≤33.3 ms |
| Input and combat | Typical input <50 ms, activation hitch <33 ms |
| Map transitions | Warm <1 s, cold <3 s |
| Memory | Hardware-specific texture budget, <5% growth after stabilized repeated cycles |
| Integrity | Zero known severe blockers, corruption, unintended traversal, inaccessible mandatory objectives, missing production references or unhandled certification errors |
| Reproduction | 100% required route and save fixtures pass, reproducible build |

### 17 · Distribution

Maintain small HTML demonstrations, private playable previews, offline desktop installation and separate development tools. Test clean install, update, rollback, offline launch, settings, saves and migration. Generate manifests, checksums, incremental packages, logs and diagnostics. Audit provenance and keep private dependencies out of public releases. Follow the User's GoFile preference for requested private builds. Do not upload merely because a build exists. Exit with tested exact candidate, limitations and approval.

## Persistent campaign protocol

Use one finite mission, explicit base and allowed files, evidence list, tests, exclusions, time limit and termination rule. Read current progress before editing. Use the VPS clock, record start/deadline and preserve elapsed time across context resets. Start only after authorization. An assignment is complete when every mandatory check passes. Partial means a smaller workflow was verified with named gaps. Blocked means a reproducible dependency prevents further useful work. A time limit with no verified outcome is incomplete. Record failures honestly.

After two materially similar failures change method or use the defined fallback. Bound each investigation. Never regenerate unchanged outputs, polish unrelated features or burn unused time. Keep recoverable checkpoints. Reserve final time for verification and handoff. Test the integrated candidate before publishing. Store commands, actual counts, revision, environment, artifact paths and limitations in the progress record. Optional machine-readable snapshots may mirror it with campaign, objective, budgetMinutes, phase, completedMilestones, failedChecks, remainingMilestones, lastVerifiedRevision, nextAction and blockers.

### Foundation trial update · 2026-12-26

The authorized F03 trial combines spatial simulation with selected modular loading, connected maps, authoring, saves, travel, quest and measurement work from the queue below. Its acceptance record is in [PROGRESS.md](PROGRESS.md). Dry Wells is an independent production trial. It does not change the narrative or replace an Act I district. Keep original scopes as estimates until measured coverage is available.

The measured [field trial](servants/mapper/DRY_WELLS.md) now supplies four linked sites, 14 room groups, three local jobs and a playable loop from source through save and return. The [production notes](servants/mapper/AUTHORING.md) explain how to build another project without a new engine branch. The original estimates below overlap this evidence. Count the tested coverage once. Keep desktop performance, long-term compatibility and manual art review open. This trial grants no approval for a campaign conversion or further work.

### Northern Frontier verification · 2026-12-26

The expanded F04 pass uses the existing city game for Intake and the Second Auction. The [regional campaign](servants/mapper/frontier/README.md) carries the same traveler to the scales, Dry Wells, [Gecko](servants/mapper/frontier/gecko/DESIGN.md), [Modoc](servants/mapper/frontier/modoc/DESIGN.md) and the [Redding approach](servants/mapper/frontier/redding/DESIGN.md). Redding covers the freight end of town. The later political scenes remain in the story plan. The original districts are still the default. The [two-floor pilot](servants/mapper/frontier/APRON.md) is a separate comparison.

Use the [regional authoring tools](servants/mapper/AUTHORING.md) for travel, schedules, saved variants and local records. Check the measured limits in [progress](PROGRESS.md) before estimating any work below. The 45-map project and its save tests cover parts of F05–F10 and W01–W05. Do not count those results twice or treat the old hour estimates as authority to start another pass. Remaining review includes the pilot's changed sight lines, the authored layouts, guard and freight choices and [frame times](servants/mapper/PERFORMANCE.md) on an actual desktop. The release missed the sustained movement-stall target on the shared host.

### Proposed queue

Each row defines one outcome. Budgets are upper estimates in hours when separately authorized. F01–F10 are the initial foundation, provisionally 30–60 effective agent-hours including follow-up work. Re-estimate after three sessions. E and C can branch off after their dependencies. W01–03 here identify campaigns, not the seven world construction passes.

| ID | Hours | Deliverable that ends the run |
|---|---:|---|
| F01 | 3 | Editor-authored playable map, contract below |
| F02 | 3 | Repeatable extraction, search, placement, assembly and recovery fixtures |
| F03 | 3 | Projection, collision, roof and occlusion scenario suite |
| F04 | Expanded | The Northern Frontier. See [verification record](PROGRESS.md) for shared campaign state, measured streaming, world travel, encounters, the Auction handoff, original settlements and six reserve tasks. Includes selected work below. |
| F05 | Playable drafts awaiting review | [Rebuilding the Northern Frontier](servants/mapper/frontier/FOUR-TOWNS.md). Walk, edit and test Vault City, Gecko, Modoc and Redding before detailed art. The earlier Dry Wells save milestone is covered by F03. |
| F06 | Playable review | [From Servitude to Sovereignty](docs/frontier/f06.md) supersedes the earlier CLI trial. Four operations, five settlements and credits through ordinary controls. Preserve the F05 launcher and separate saves. See [evidence and limits](PROGRESS.md). |
| F07 | 2–3 | Versioned save, migration, recovery and world delta tests |
| F08 | 3 | Author, equip, trade and reload a character/item without engine edits |
| F09 | 3 | Branching quest with early evidence, NPC death and journal tests |
| F10 | 3 | Travel network, clock, shortcuts, encounters and return persistence |
| E01 | 3 | Camera fit and existing-character scale comparison |
| E02 | 3 | One architectural kit compared against supplied art on identical placements |
| C01 | 3 | Meshy reference inventory and one reversible identity candidate |
| C02 | 3 | First male identity across armor and six views with comparison pack |
| W01 | 3 | Vault City pilot zone retaining existing interactions |
| W02 | 3 | Extend conversion, test cross-zone continuity and legacy flags |
| W03 | 3 | Gecko geography, entrances, traversal and return |
| W04 | 3 | Modoc geography, farm and raid routes |
| W05 | 3 | Redding geography, soup line and rail yard routes |

Beyond W05, issue separate region, act, alternate-route, polish and certification assignments using the phase gates. Narrow each to one measurable outcome before authorization. Do not treat estimates as a promise of throughput.

## F01 | Standalone execution brief after authorization

**Mission** — Create, edit, save, reopen and play one original small map made of individually registered supplied assets using a shared world representation compatible with the existing game. The [progress checklist](PROGRESS.md) is the acceptance contract. Complete the shortest real loop before expanding it. A mock viewer with an unrelated avatar does not pass gameplay integration.

| Elapsed minutes | Task and checkpoint |
|---|---|
| 0–15 | Preserve baseline, inspect ownership, isolate changes and record recovery |
| 15–40 | Inventory source files, extract representative assets, make catalog and thumbnails |
| 40–65 | Implement shared geometry, schema, prototypes and tests. At 60 min switch to manually registered crops if segmentation stalls |
| 65–105 | Editor placement, selection, movement, deletion, independent terrain, save and reopen. At 105 simplify UI if round-trip fails |
| 105–135 | Use real character and runtime movement. At 135 use narrow adapter if full integration stalls, record gaps |
| 135–155 | Assemble enterable structure, terrain and obstacle. Test path around and through doorway. Save, reopen, modify and replay |
| 155–175 | Freeze features. Verify baseline, tests, screenshots, packaging and critical repairs only |
| 175–180 | Commit scoped verified work locally, write handoff and stop. Start closing earlier if needed |

**Fallback discipline.** Target at least 30 usable individual environment pieces. Record count and reason for any shortfall. Use manual crops before declaring source quality insufficient. Keep a smaller working result marked partial if required checks remain. Never count labels, duplicates or broken cutouts. Preserve private assets outside Git. Use fixtures or import recipes for reproducibility.

**Optional only if explicitly included or already achieved during mandatory work.** 100–180 pieces, roof groups, container, functional door, NPC, combat, undo/redo, collision view, visual variant switching, grade overlay, CLI. Deliver early on mandatory success. No extra work solely to fill the time.

**Excluded.** Whole-city conversion, whole-engine or UI rewrite, story changes, face work, approved model or animation edits, combat/inventory replacement, mass generation, batch Blender reconstruction, paid APIs, external publication and unrelated cleanup.

**Review package.** Local editor launch and import commands, working gameplay demo, catalog contact sheet, overview and doorway screenshots, test outputs, measured metrics, optional short edit-to-play video, exact commit and recovery instructions. Distinguish compiled artifacts, tested behavior, and anything awaiting the User. Stop after handoff.
