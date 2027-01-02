# LOC02 · Procedural world construction

**Authorized by the User in fallout-location.** See the [phase ledger](LOC02-LEDGER.md) for execution and review status. Baseline reference is LOC01-P20-R01, a564558. Fetch current main and record the actual starting SHA. This document authorizes no work by itself.

[Launch prompt](#launch-prompt) · [Acceptance](#acceptance) · [Phase register](#phase-register) · [Operating rules](#operating-rules) · [Authoring today](AUTHORING.md)

## What success looks like

Give a person and an agent the same brief. Either can generate three genuinely different playable towns, choose one, protect a hand-edited shop and its occupants, rebuild the surrounding block, inspect why a door or lamp was placed, undo, export, reopen and play. The result remains an ordinary editable Mapper project. No generation during gameplay. No new editor, required AI service or opaque project format.

Today a city seed does not compose separate building and cellar studies. Start by connecting the existing systems. Reuse ENV01, GEN01, GEN02, VERT01, PLAN01 and LOC01. Preserve their pinned examples, version 1 requests and existing saves. Extend the [shared entry](../../servants/tools/locations.mjs), [specification](../../servants/mapper/location-spec.mjs) and [Mapper](../../servants/mapper/location-builder.mjs) together. Expose each capability as soon as it works. P57–63 completes the editing experience.

### The continuing test town

**Blackpit** is a detached benchmark. A failing mine supports a settlement around a prewar repair yard. A public road links the caravan stop, saloon, clinic and sheriff. Ore moves from the cut to the scales and workshop without crossing a home. The abandoned west block offers a second route. A concealed gambling room sits beneath a business. The mine has two underground levels. Use four districts and a target of 38 inhabitants in the final test. Names are provisional and outside story continuity.

At P06 record what the existing tools can actually do. At P13 compare three landscapes. At P20 walk the connected districts. At P28 enter a furnished business from the street and reach a registered cellar. At P42 read the settlement's history from the street. At P49 descend and return. At P56 follow a worker through a shift. At P63 protect the saloon and regenerate the west block. At P72 repeat from a clean checkout with the same inputs. Keep the same reference seed 271101 and record every deliberate change.

**Review the trip at player scale.** Arrive through an edge area with a companion, find the clinic without debug aids, encounter a closed service door, take an alternate public route, use a counter, descend, save, reload and return at night. Check doors, cutaways, sorting and exit areas in both directions. Exercise each segment as soon as available. No teleporting around a defect.

### Proposed request contract

An agent translates prose into a validated brief. People can edit the same fields. This example is a design target until P13 implements the first subset. Reject unsupported requests explicitly until each feature ships.

```json
{
  "version": 2, "recipe": "town/mine", "seed": 271101,
  "profile": "rocky_valley", "candidates": 3,
  "districts": ["trade", "mine", "homes", "abandoned_west"],
  "required": ["saloon", "sheriff", "clinic", "caravan_stop", "repair_yard"],
  "routes": [{"from":"cut","via":"scales","to":"repair_yard","avoid":["homes"]}],
  "below": [{"under":"saloon","kind":"concealed_room","levels":1},
            {"under":"mine","kind":"workings","levels":2}],
  "population": 38, "time": "night"
}
```

Return the project, normalized brief, input digests, generator version, derived seeds by stable district/lot/system ID, reasons for placement, rejected constraints, audit and hashes. Keep mutable edits in the project. Rebuilding a seed must never overwrite edits. Separate hard constraints from ranked preferences. If infeasible, identify the smallest known conflict and offer explicit alternatives. Never silently switch seeds, remove required content or relax a lock.

## Phase register

Advance on demonstrated outcomes. Each row defines an observable exit test. Record the implementation, test command, result and evidence for each ID. A survey, screenshot or new preset cannot substitute for a required playable result.

### P01–06 · Measure the originals

| Phase | Deliverable and exit test |
|---|---|
| P01 | Inventory all generators, assets, bindings and current failures. Reopen pinned examples, freeze Blackpit surrogate and six R01 routes, record costs and unsupported combinations. |
| P02 | Index supplied maps, floors, scripts and CE revision for Klamath, Den, Modoc, Vault City, Gecko, Broken Hills, New Reno, NCR, San Francisco, Redding, Navarro and Vault 15. Identify duplicate maps and missing evidence. |
| P03 | Measure streets, setbacks, parcels, exit bands, district links, sight lines and unoccupied space. Overlay sampled measurements on native coordinates. |
| P04 | Measure building adjacency, room use, door faces, openings, roof groups, furniture access, damage and vertical anchors. Hand-check a stratified sample and record errors. |
| P05 | Map public, work, delivery and private routes, light markers, schedules and services. Distinguish placed, scripted and observed behavior. |
| P06 | Deliver searchable private atlas, distributions and public-safe extraction tools. Reserve Redding, Modoc and New Reno for validation before fitting. Report counts, units, median, spread, outliers and unknowns per family. |

### P07–13 · Geography and reproducibility

| Phase | Deliverable and exit test |
|---|---|
| P07 | Implement versioned constraints, stable IDs, named random streams and reproducible manifests. A dressing change leaves the road graph identical. |
| P08 | Generate landform, substrate, rock and drainage fields. Verify continuity at parcel boundaries and reject isolated terrain diamonds outside measured references. |
| P09 | Place vegetation, dry channels, exposure and contamination from compatible materials. Compare cluster spacing and open ground with held-out sites. |
| P10 | Map resources, old foundations, travel costs, protected approaches and buildable land. Explain one accepted and one rejected lot per profile. |
| P11 | Route a public approach and service corridor around constraints. A blocked pass must produce a detour or a specific refusal. |
| P12 | Qualify at least 30 profiles, stretch 40, across desert, rocky, woodland, farmland, industrial, urban, ruined, contaminated and underground families. Require distinct rules and supported art. Count underground profiles as terrain only until P49. |
| P13 | Expose landscape previews in Mapper and CLI. For each qualified profile compare three seeds and native references. Walk one per family, publish atlas, suitability maps and limitations. |

### P14–20 · Streets and connected settlements

| Phase | Deliverable and exit test |
|---|---|
| P14 | Build a district graph from jobs, resources and public destinations. Verify a return path for every intended connection. |
| P15 | Lay out trunk streets, local lanes, alleys, caravan tracks and footpaths. Compare route length, bends and junction degree with relevant references. |
| P16 | Fit curbs, crossings, shoulders, eroded pavement and dirt transitions. Walk every junction type and check seams at normal zoom. |
| P17 | Subdivide frontage into buildable parcels with entrances, yards and delivery faces. Reject back-to-front businesses and trapped lots. |
| P18 | Reuse random encounter boundary construction and verify against native maps. Paint full edge and corner exit areas past the boundary. Test occupied arrivals, return, camera limits and absence of two-arrow markers. |
| P19 | Fit STRLIT1–4 by arm direction with independently validated emitters. STRLIT5–7 stay dark unless another source exists. Compare FLAMP5, curb clearance, occlusion and cost against R01. |
| P20 | Compose four connected Blackpit districts with existing shells. Walk public and freight routes. Compare three layouts and demonstrate at least one route changed by geology. |

### P21–28 · Functional architecture

| Phase | Deliverable and exit test |
|---|---|
| P21 | Define typed parcel connections for floors, walls, doors, windows, service faces, roofs and vertical reservations. Reject mismatched contacts before dressing. |
| P22 | Generate shacks, homes, compounds and tenements. Compare privacy, circulation and front-to-rear access. |
| P23 | Generate saloons, shops, hotels and trading posts. Separate customer, staff, stock and delivery paths. |
| P24 | Generate workshops, warehouses, garages and mine heads. Deliver stock from the road to a usable work face. |
| P25 | Generate clinics, sheriff offices, jails and guard posts. Prove authorized access and actual denial at restricted doors. |
| P26 | Fit L, T, courtyard, staggered, attached and asymmetric assemblies. Test jambs, corners, wall spans and roof reveal during motion. |
| P27 | Audit the existing 99 plans. Reach 150 distinct reviewed configurations, stretch 250. Deduplicate by room graph, footprint and function. Rotations, palette and prop changes alone do not count. |
| P28 | Place generated buildings and a cellar inside the town through supported operations. Walk street to counter to cellar and back. Export, reopen and repeat. |

### P29–35 · Interiors and outdoor detail

| Phase | Deliverable and exit test |
|---|---|
| P29 | Register intrinsic editable bounds, operating faces, opacity and approach cells. Move a desk, undo and retest traversal. |
| P30 | Reserve usable furniture and staff positions before decoration. Test the left-facing locker against a right wall and verify the handle. |
| P31 | Place role-specific sets for sleeping, trade, food, repair, medicine and storage. Inspect purpose and access in each room. |
| P32 | Fit windows, awnings, signs, lamps and boarded openings to supported walls. Check both sides, shadows and roof changes. |
| P33 | Add loading areas, refuse, fences, pens and service clutter. Test dog, companion and freight paths through gates. |
| P34 | Vary wealth, occupancy, maintenance, security, technology and scarcity independently. Compare matched seeds and show which objects changed and why. |
| P35 | Produce sparse, occupied and abandoned variants of the same block. Preserve readable paths, sight lines, usable objects and intentional empty spaces. |

### P36–42 · Settlement history

| Phase | Deliverable and exit test |
|---|---|
| P36 | Record construction eras and durable object identities. Rebuild a prior stage deterministically. |
| P37 | Lay prewar utilities, foundations and road remnants. Trace surviving infrastructure through later changes. |
| P38 | Model collapse, inaccessible rooms and salvage. Mark intentional breaks and reject accidental open walls. |
| P39 | Reoccupy viable shelters with improvised repairs, water and sleeping arrangements. Check habitability. |
| P40 | Expand along trade and labor routes. Show why a new business opened at its parcel. |
| P41 | Apply selective abandonment, fortification and repairs. Keep protected landmarks, required circulation and service access. |
| P42 | Compare five historical stages from one camera and walk the final version. Demonstrate three visible traces of earlier use without labels. |

### P43–49 · Connected elevations

| Phase | Deliverable and exit test |
|---|---|
| P43 | Reserve a shared coordinate frame for shafts, stairs, structures and arrival clearances. Reject displaced pairs. |
| P44 | Add upper floors with supported footprints, roof logic and stair runs. Test view, movement and return on every floor. |
| P45 | Connect basements and concealed doors beneath real buildings. Test discovery, denial and persistence. |
| P46 | Carve caves and branching mines with work faces, dead ends and escape routes. Measure connectivity and route variety. |
| P47 | Build sewers, tunnels, bunkers and vault modules. Verify each exit emerges at its planned destination. |
| P48 | Audit runtime lift support. Prove floor selection, access, party arrival, save and return in a detached fixture or explicitly defer lifts with a working stairs alternative. |
| P49 | Walk Blackpit surface, cellar and two mine levels with a companion. Compare paired ladder anchors and hand/foot contact in motion. Test interrupted travel and blocked arrivals. |

### P50–56 · Inhabitants and services

| Phase | Deliverable and exit test |
|---|---|
| P50 | Derive roles from jobs, beds and services. Report unique people separately from shift positions. Reject unsupported capacity. |
| P51 | Assign homes, posts, animals and patrols. Verify ordinary routes with doors and fences active. |
| P52 | Schedule work, rest, deliveries and closing times. Observe shift changes without teleporting actors. |
| P53 | Bind existing trade, repair, healing and storage interactions. Test success, denial, inventory and cost after reload. |
| P54 | Assign public and restricted areas, factions and guards. Exercise allowed and forbidden entry with existing mechanics. |
| P55 | Handle occupied stations, missed shifts, closed paths and recovery. Detect permanent deadlock and duplicate residents. |
| P56 | Simulate a full day, compare morning, shift change and night in F5. Account for all 38 Blackpit residents or report the unmet capacity. |

### P57–63 · Give authors control

| Phase | Deliverable and exit test |
|---|---|
| P57 | Add town, district, parcel and building operations to the existing Mapper. Match command-line and UI export hashes. |
| P58 | Offer three ranked previews with hard failures separated from preferences. Show route, density, light, collision and suitability overlays. |
| P59 | Lock geometry, actors, bindings, routes and manual edits. Persist locks across reopen. A conflicting change must fail atomically with an explanation. |
| P60 | Regenerate a selection and reconnect boundary roads and services. Prove zero unapproved changes outside it using stable object diffs. |
| P61 | Expose furnish, age, restore, populate, connect and add-floor operations. Preview, cancel, apply, undo and redo each operation. |
| P62 | Explain individual placements and failures. Jump to the affected floor and highlight conflicts. Export a minimal reproducer and an agent-readable diagnosis. |
| P63 | Complete the continuing test from prose through validated inputs, protected redevelopment and reopened gameplay. Publish updated examples, capability matrix, tutorials and recovery steps. |

### P64–72 · Nine independent playable benchmarks

Use detached fictional studies only. Record a brief before building each. Generate three accepted alternatives per site and play the predeclared primary seed plus the weakest accepted alternative. Compare with an appropriate original and the last applicable baseline. Each must pass the common checks below.

| Phase | Study | Distinct proof |
|---|---|---|
| P64 | Dusthaven | Small desert settlement. Find water, shade and trade across deliberate open space. |
| P65 | Blackpit | Complete the continuing test including freight, concealed room and mine. |
| P66 | Red Junction | Follow a caravan through crossing traffic, unloading and a second exit. |
| P67 | Ashford | Trace irrigation, field access, livestock containment and food storage. |
| P68 | The Hollows | Cross a dense block by public and concealed routes without roof or sorting failures. |
| P69 | Ironworks | Follow materials from receiving to production and dispatch across an industrial shift. |
| P70 | Fort Mercer | Test a controlled perimeter, guard relief, refused entry and an authorized route. |
| P71 | Old Providence | Navigate damaged urban blocks using surviving landmarks and alternate paths. |
| P72 | Station Twelve | Traverse a secured underground facility, save and return. Then qualify the complete nine-site set and replay Blackpit from clean inputs. |

## Acceptance

These are proposed targets. Publish actual values, denominators and exceptions. A failure is a result to preserve.

- **Correctness.** Every accepted output must reopen, preserve IDs and reproduce from pinned inputs. Require 100% reachability of intended destinations by authorized roles, usable required furniture, valid forward and return links, and correct denials. Zero unintended wall gaps, solid overlaps, shifted ladders, invalid exits, lost edits, duplicated occupants or failed reloads. Test blocked paths and a companion. Count deliberate ruins separately.
- **Scale.** Freeze 1,000 distinct seeds before tuning, 100 per benchmark plus 100 adversarial cases with declared expected outcomes. Split ordinary cases into 80 development and 20 held-out per site. Target at least 95% first-draw success per site on feasible briefs. Report first draws, retries, refusals, crashes and timeouts separately. Correct refusals pass negative tests only. Keep validation seeds out of ranking. Run structural checks on all, then reopen every accepted export. Run real gameplay on the specified sample, never claim 1,000 playthroughs.
- **Variation.** For each trio, show different street topology or parcel arrangement and different room connectivity or route choices. Normalize IDs, orientation and decoration before comparing. Publish duplicate counts, distances to original distributions and worst examples. Record human review separately from automated acceptance. Unreviewed designs remain candidates.
- **Performance.** Repeat the six R01 seed 271501 routes and each primary flagship at 10:00 and 22:00, same viewport, host, art and path. On 2027-01-02 the User explicitly limited performance qualification to **round one**. Stop at 120 launches, one control and one current launch for each of 60 conditions. Preserve completed observations. Do not start another round. Run unrecorded, alternating build order across conditions. Report cold start, first 1.5 seconds, steady movement, transfer and warm return separately. Target steady ≥55 FPS, p95 ≤20 ms and p99 ≤33.3 ms per scene and time. Report maximum, stalls above 50/100 ms, memory, generation time and refusal cost. Flag observed losses above 5% and report the single-pair limit. One round cannot establish repeatability. Flag shared-host noise. Preserve 64-ray occlusion and compare unchanged lighting at pixel level. Check original and approved art.
- **Fidelity.** No concealed ground-floor map swaps, two-arrow markers, forced player movement, cloned original maps or cosmetic stand-ins for missing behavior. Verify moving walls, furniture, layering, doorways, night lighting and open space by eye. Keep the last faithful result on a failed comparison. Generated examples do not enter story continuity.

## Operating rules

1. **Start and resume.** Read [AGENTS](../../AGENTS.md), [master plan](../../MASTER_PLAN.md), [progress](../../PROGRESS.md), [construction](../../servants/mapper/BUILDING-PLACES.md) and the linked authoring guide. Check current instructions, ownership, Git divergence, active worktrees, private inputs and free space. Use one isolated worktree. Preserve concurrent work. Record scope, deadline if supplied, starting SHA and the next operation. No new session or unattended restart service.
2. **Progress.** Use one row per phase in a tracked ledger linked from PROGRESS.md. Record ID, status, dependency, concrete delta, test command, measurements, evidence key, checkpoint SHA and next action. Use pending, active, passed, blocked or deferred. Track human review separately. Resume from the first unmet requirement after rechecking evidence and ancestry. A previous agent's summary alone is insufficient.
3. **Dependencies.** P06 feeds P13, P13 feeds P20, P20 feeds P28. P35, P42 and P49 build on P28. P56 requires working routes and the levels it uses. Mapper integration starts at P07 and P63 requires all supported operations. Run independent work while blocked. Do not use placeholder successes. P72 must disclose every missed target, including optional lifts.
4. **Bounded persistence.** Continue through passed milestones without waiting for routine approval. For minor polish stop after two attempts or 20 minutes without visible gain. For repeated correctness failures preserve a minimal reproducer, try a materially different fix and isolate the blocker if still stuck. No silent rerolls, repeated identical test runs, automatic scope expansion or idle polling. Run targeted tests per edit, relevant regression groups at milestones and full qualification at final integration. Reuse results only for unchanged inputs and dependencies.
5. **Checkpoints.** At P06, P13, P20, P28, P35, P42, P49, P56, P63 and P72 update the ledger, publish safe code and docs, test combined main, verify remote ancestry and sync safely. Keep incomplete or incompatible work on a named recovery branch. Never force-push. Only promote validated behavior. Do not modify live story maps, production saves or other campaigns.
6. **Review.** At each checkpoint produce a compact evidence index, measured results and unresolved defects. Use verified GoFile links for the atlas, comparisons and gameplay as applicable. At P72 deliver one indexed package with nine chaptered day/night comparisons, variants, interiors, underground trips, Mapper editing demo, raw metrics and reproduction instructions. Separate synchronized video from live timing. Record filename, bytes, MD5 and download hash. Keep receipts private. Follow repository storage limits, stream one take at a time and retire only verified regenerable previews. Never upload private source archives or raw art.
7. **Finish.** Stop at the authorized endpoint, an explicit stop, a supplied ceiling or when no authorized independent work remains. Name shipped, blocked, deferred and unreviewed items separately. Report tested revision, remote main, storage delta, recovery branch and first outstanding command. No automatic LOC03, live rollout or story binding.

## Launch prompt

Copy the following only when ready to start. A shorter run can replace P72 with any checkpoint above.

```text
In the existing fallout-location tmux session on the VPS, execute LOC02-P01 through P72 in persistent mode for the User. Read docs/locations/LOC02.md on current GitHub main and follow its phase register, operating rules and acceptance criteria. Begin with the verified LOC01-P20-R01 baseline and current main. Maintain the ledger and resume from verified state. Build the existing Mapper and shared agent interface together. Demonstrate the Blackpit trip progressively and qualify all nine detached locations. Protect authored content, private inputs and concurrent work. Continue through routine checkpoints without waiting for me. No churn or repeated full-suite runs. Commit, push, test, merge compatible work and sync at each checkpoint. Deliver verified GoFile comparisons, gameplay and metrics. Distinguish automation from manual review. I will review manually. Stop at P72 or a genuine blocker with no independent work left. Do not launch another campaign.
```
