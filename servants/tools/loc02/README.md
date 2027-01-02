# LOC02 · Authoring studies

[Phase register](../../../docs/locations/LOC02.md) · [Ledger](../../../docs/locations/LOC02-LEDGER.md) · [Existing tools](../../../docs/locations/AUTHORING.md)

Keep these studies detached. Use the current approved private kit and a clean, private output directory outside Git. Never copy a supplied district or script into a generator.

## Controls and survey · P01–06

Node 22, Python 3.13, NumPy, SciPy and Pillow. Supply the pinned MASTER.DAT, CE src directory at e97087b and verified [ENV01](../env01/README.md) data directory including families, sites, coverage and zones. SITES points to the original Survey directory of JSON sites. Put results in a new private directory. The scripts fail closed on a digest, mask, CE source or coverage mismatch.

```sh
cd servants/tools/loc02
node cases.mjs > "$OUT/qualification.json"
python -m unittest -v test_survey
python atlas.py index "$OUT/field.sqlite" --dat "$DAT" --ce "$CE" --env "$DATA" --sites "$SITES"
python atlas.py check "$OUT/field.sqlite"
python atlas.py find "$OUT/field.sqlite" plots denbus1.0 --limit 3
python atlas.py find "$OUT/field.sqlite" services gecksetl
python atlas.py csv "$OUT/field.sqlite" distribution > "$OUT/distributions.csv"
python atlas.py plates "$OUT/field.sqlite" "$OUT/plates" --dat "$DAT" --ce "$CE" --env "$DATA" --sites "$SITES"
```

The frozen cases SHA-256 is `5e4a761b11abf1e918b102c06bcc61997bdac6c403a7da8115e54b2deb61b025` including one LF. Ranking cannot import this table. Each site's first three of 80 development seeds are the primary and alternatives. The final 20 are reserved. Ten named rejection conditions recur ten times.

To reproduce the control matrix, use [locations.mjs](../locations.mjs) from a564558 with KIT and P10_MANIFEST configured. Use `list`, then `build family/choice seed "$OUT/v1/family-choice"` at each advertised example seed. Substitute inn for KEY and omit its seed. Run `check` for every saved project, including both hours of the six LOC01 R01 controls. Run `node inventory.mjs "$KIT" "$OUT/v1" "$R01_PROJECTS"` to classify bindings, connected islands and parsed identity. CLI coverage includes 35 choices producing 38 reopened projects with 48 maps. The Builder v1 subset has 30 choices. The three earlier city exports match byte for byte. The six sites match the day controls after parsing. One hamlet reports four isolated cells without nearby objects or roofing. Keep those warnings visible.

**What to preserve.** Flint Drift 271101 provides three continuous street-to-room visits, grade-level roof reveal and four directed area crossings. It lacks the western block, functioning mine descent, staffing and concealed business. Preserve the road edge, pin and door checks. Improve road contrast, topography, spacing, differentiated buildings and work routes. Exercise the same trip as it grows. The detached control has no bearing on campaign saves.

### Reading the evidence

- **Sources.** 155 unique map files, 221 stored elevations, 219 Survey layers and 187 distinct paired tile planes. ENCFITE contains two unpainted layers. Match names using MAPS.TXT, retain the header separately and expose unresolved names with the lookup view. Twelve focus areas cover 58 files and 91 layers. Redding, Modoc, New Reno, their aliases and shared ENV01 bases stay out of fitting. A median per foundation inside each stratum prevents copied terrain from voting repeatedly. The split yields 99 fit and 33 reserved bases. Measured counts exclude missing values. Low and high bases name actual extremes.
- **Geometry.** Storage IDs are neither screen points nor square indices. Use native six-neighbor steps for paths, center pitch for Euclidean gap measurements and orthogonal paired cells for roof plates. Keep placed, reachable exterior, two-cell edge-excluded core and per-start permissive access separate. ENV01 masks are regenerated and checked bytewise. Natural density uses pins per 100 core hexes. Nearest gaps use distinct pins. Clear4 counts core beyond four pitches. SameSoil tests supported cardinal neighbors of the touched floor set by material family.
- **Streets.** Shorter native tile chord across ROAD, plus CURB in route coverage. Dirt roads lack a universal tag. Span is a two-sweep path on the largest connected reachable run, bends count direction changes, junctions use intersecting runs of nine floor cells. Deep exterior survives three hex erosions. Unoccupied omits visible pins and solid contacts. Six straight sight rays count ground up to twelve steps before opaque walls, scenery or closed door pins. These approximations do not replace F5. Fit medians include three tiles of road width (32 bases), 51 steps of span (20), 31.3% deep exterior and nine steps of sight (41).
- **Parcels.** Four-connected roof patches proxy lots. Measure gaps between their bounding boxes and setbacks to reachable street. No roof means no setback. Count windows, damage and gaps by physical label. Adjacent closed components around a door must be distinct and the threshold must open. Include covered, furnished or door-adjacent components. Streets and disconnected slivers can appear. Exit runs share destination, facing and landing. Reverse distance to the nearest matching return is geometric only. Special codes never imply a world permission.
- **Service.** 300,462 top-level records plus 5,239 nested records. Use the registered script index by SID per CE, including 34 cases where the saved object differs. 1,042 script indices parsed. Direct opcode references skip immediate constants. Count barter, heal and hour-plus-walk hints only on visible actors. No control-flow or runtime claim. Distinguish visible, switched-on positive light from attachment geometry, radius and occlusion. Never copy a script or infer a schedule.
- **Routes.** BFS from the closest admissible entry or elevation anchor with doors permissively open and actors absent. For each class select the lower median shortest path to a reachable neighbor of seating, food, medical and table clues (public), staff and controls (work), storage (delivery) or beds (private). A missing route remains null. Ties use deterministic address and neighbor order. Of 1,171 door records, 982 separate two components and 765 of those connect to the start. Of 9,841 fitting candidates, 5,563 have a reached neighbor. An item container may sit over a separate blocker. Test the actual handle later.
- **Visual error check.** One district per area. Maximize nearby reachable candidates in a fixed projected window, tie by address. Check the nearest fitting by projected Manhattan distance. Twelve of twelve selected doors separate components, eleven are reachable. The Vault 15 threshold is outside the permissive start component. Four nearby fittings retain no ink after static overdraw. The plates omit actors, roofs, egg reveal, scripts and dynamic effects. Keep all of those uncertainties explicit. Use the original visible frame even for containers. These inspection results are separate from human approval.

The SQLite file, palettes, native plates and records remain private. The game never queries the atlas.

## P07–13 · Geography

Use [the same builder from the CLI or Mapper](../../../docs/locations/AUTHORING.md#landform-and-approaches). For repeated generation in a single trusted Node process, use a context per immutable installation. The returned project is the exact JSON string that Mapper loads. Keep the context private.

```js
import {context} from './servants/tools/loc02/inputs.mjs'
import {generateLocation} from './servants/tools/locations.mjs'
const ctx = context(process.env.KIT)
const brief = {version:2, recipe:'landscape/terrain', profile:'rocky_valley', seed:271101}
const field = generateLocation(brief, ctx)
const next = generateLocation({...brief, dressing:7}, ctx)
if (next.manifest.roadHash !== field.manifest.roadHash) throw Error('Road drift')
console.log(field.manifest.roads, field.manifest.metrics)
```

- Request keys are closed. Seed and dressing are unsigned 32-bit integers. The namespace, stable stream name and optional variation pick independent streams. The manifest signs the export, records inputs for the current draw and separates the field from both proposed paths. Compare matching generation revisions and kit digests. Keep exports if hand editing.
- Profiles identify a substrate, landform, resource, constraints, native supports and representative survey. The generator samples elevation, drainage, rock, exposure and resource potential in world coordinates before selecting receiving ground. These are planning fields. The play surface is still the native lattice. A graded pass can be expensive without being blocked. No simulated erosion, damage from contaminants or excavated interiors.
- Optional `exclude` holds at most four inclusive rectangles [left, top, right, bottom] in the 40 × 34 local field. Excluded ground remains printed. The route and scatter pass avoid it. Covering a pass must result in a detour or a refusal. A blocked diagonal cannot jump a corner. No automatic rerolls.
- Manifest paths under roads use absolute floor U,V. Play proofs under routes use native col,row. The fields table contains U,V followed by rounded hundredths of elevation, drainage, rock, exposure, potential, suitability and cost, the substrate and a protection bit. The proposed lot records both a selected parcel and a failed alternative. Inspect the reason before loosening a constraint.
- Ground edges are checked where native material contacts can be classified. Reject incompatible signatures, pure islands and excessive single mixed prints. A clean score leaves texture, unknown contacts and player-scale readability to check visually. The ENV01 groups remain ordinary individual objects with their original edit metadata. No generator runs in F5.

Run `node --test servants/tools/loc02/landscape.test.mjs`. With KIT this also checks independent streams, publication safety and replay. Use `matrix(ctx)` from profiles.mjs to enumerate the three fixed terrain seeds per profile, one record per draw including failures. Use `qa_loc02.cjs` in Mapper against the source test server for UI parity. Terrain-only examples are deliberately more open than developed town references. Five underground profiles qualify floor materials and reservations only. Tunnel and bunker supports repeat across seeds. Normalized path geometry and ground material diversity are separate measurements.

## P14–20 · A connected street study

Choose **Blackpit · four districts** in Location Builder, preview and toggle **Streets**. Use the map list to inspect each district. Reopen the exported copy before F5. Repeat with 271102 and 271103. Use a different output directory on every invocation.

```sh
L=servants/tools/locations.mjs
printf '%s\n' '{"version":2,"recipe":"town/mine","stage":"streets","seed":271101,"time":"day"}' | node "$L" author "$D/street-271101"
node "$L" check "$D/street-271101/project.json"
```

The same request works with `generateLocation(request, ctx)` above. Keep the manifest next to the export. The v2.2 street study uses GEN01 verified shell and furniture crops for capacity only. Its signs of use, staffing, services and subterranean destinations remain unproven. Public and freight itineraries describe movement, with no economic simulation. Preserve the draft rather than replaying onto a changed project.

- `basin.mjs` places jobs around a mineral prospect. It resolves four itineraries and checks a return for each district pair. Ore and salvage must reach repair without crossing homes. The mine can change bank. A different dressing stream cannot change the routes.
- `fronts.mjs` matches supported, unrotated door faces to frontage. `axis.mjs` joins approaches to edge openings. Compare `streetPlan(graph, request, ward)` with the same function given `undefined, {flat:true}` as the last two arguments. The control changes route cost only. Keep these floor waypoints distinct from W.hex destinations.
- `borough.mjs` runs the native joins before restoring exposed earth at the donor boundary. The manifest counts opposed, known floor edges, including undeletable printed contacts in protected lots. It checks clear approaches on the compiled walk mesh and records directed step counts between landings and destinations. A click towards a corner tip may first touch another legal trigger cell of that same opening. Test that first cell.
- `power.mjs` requires an open pool over the carriageway two hex steps from the solid post. STRLIT1–4 use their own calibrated glass position and a separate floor offset. STRLIT5–7 remain unpowered. These are turn-zero R01 engineering controls, including BROKEN1, a shared foundation reserved from statistical fitting. The powered sample uses Mapper units, 64 rays and a 560-pixel radius. It does not infer the state of every native street lamp.
- `node --test servants/tools/loc02/{basin,streets}.test.mjs` with KIT covers rejection, geometry, camera bounds, light offsets and export checks. For a street comparison, from this directory pipe `node road-data.mjs "$D/street-271101/project.json"` to `python street_compare.py --dat "$DAT" --ce "$CE" --env "$B/data" --sites "$S" ncr1.0 denbus1.0` with the same private inputs as atlas.py. The projected street mask measures tagged road and curb supports. Unmarked dirt stretches may contribute zero even on a through road. Use routed steps for those.

## P21–28 · Buildings and cellar

Select **Building · by use** for a single parcel. Use **Blackpit · four districts** and **Buildings and cellar** to plan one integrated town. `capabilities 2` gives the native purposes and the map count and library requirements of each stage. Both examples require the approved kit and the matching P10 library. Use a fresh output name.

```sh
L=servants/tools/locations.mjs
printf '%s\n' '{"version":2,"recipe":"parcel/build","purpose":"hotel","seed":280701}' | node "$L" author "$D/hotel"
printf '%s\n' '{"version":2,"recipe":"town/mine","seed":271101,"stage":"architecture"}' | node "$L" author "$D/saloon"
node "$L" check "$D/saloon/project.json"
node --test servants/tools/loc02/architecture/architecture.test.mjs
```

Use the same input with `generateLocation` or import it in Location Builder. The unit in a parcel manifest or a district's units in the v2.3 town manifest contain a design, local contact register, global origin, object IDs, fitted working and companion faces and explicit door sides. The town retains the economic graph and district IDs. It expands the floor reservation to house the new rooms. P20 remains available under `streets`. The architecture study uses one kit, with repeated roof lines and floor materials. A duty key at the public station tests a real lock in a detached study. It conveys no story or faction permission. Domestic privacy is a circulation rule. Interior doors at home do not require a key.

1. Call `contract` on a design before seating walls. Use native floor vectors (126, −32) and (84, 64), explicit openings, measured window spans and reserved shaft cells. Check projected masonry and hardware on the undressed frame. Build using the shared PLAN01 and GEN02 parts. A failed partition can try another arrangement of the same requested form. Check the attempts array before treating a result as a first fit.
2. Translate the complete assembly to its reserved lot. Check the points in the receiving map, including furniture stops, movable leaves and both sides of every door. `wholeFloor` computes components with all doors shut, tests every station with a companion pad occupied, then opens public and authorized doors independently. Delivery routes avoid the customer door. A ring hotel loads through the linen wing on the same street. Do not assume every delivery is at the rear.
3. Reserve a stack per surface and cellar before furnishing. Test the projected shaft against foreground fittings as well as solids. Street crossings remain contiguous perimeter areas. Only reciprocal, individually proven vertical fixtures may coexist on the surface. No walking trigger on the trunk. Enter from the street, check the restricted door and register at the counter, descend at the ladder, use the table and walk back.
4. For the offline audit import `earlier(ctx)`, `proposals()` and `qualify(ctx, spec)` from `architecture/census.mjs`. Preserve every row including refused partitions. The shape key normalizes the occupied roof squares, or doubled inverse-projected wall pins for roofless studies, over eight orientations. Layout adds a rooted graph of closed components joined by doors, collapsing repeated edges. Program adds purpose. A moved door, reflection, palette or fitting never suffices for novelty. Count layout and program separately. A successful reopen is an automated result. Development inspection and manual acceptance are distinct.

## P29–35 · Working interiors

Use the **Interiors and yards** stage in the existing Builder. Set one field under **Block conditions**, keep a copy of the specification, preview, inspect each floor, reject or apply. Export and play from the reopened copy. For a paired trial change only that same field. The agent entry point accepts the same brief.

```sh
L=servants/tools/locations.mjs
printf '%s\n' '{"version":2,"recipe":"town/mine","seed":271101,"stage":"interiors","conditions":{"occupancy":"sparse"}}' | node "$L" author "$D/sparse"
node "$L" check "$D/sparse/project.json"
node --test servants/tools/loc02/interiors/*.test.mjs
```

The first option is the default for each axis. The block controls cover surface units and yards. Street power and the separate card room keep their own policy.

| Field | Choices | Effect in this stage |
|---|---|---|
| occupancy | occupied, sparse, abandoned | Optional furnishings, room lights, consignments or waste. The working stations and keys remain for access checks. No residents are spawned here. |
| maintenance | patched, kept, derelict | Window finish, door eaves and waste collection |
| wealth | working, poor, prosperous | Material within room partitions. Verify the repeating phases beneath actual original roofs. |
| technology | grid, salvaged, unpowered | Grid or salvaged lamp supports, number of rooms lit and source-powered sign |
| security | watched, open, fortified | Freight gate duty key or free access, protected stores. Interior stock permissions remain independent. |
| scarcity | rationed, plentiful, empty | Supply fittings, trough condition and yard loads |

- The manifest ties each surface unit to its roles, active fittings, withdrawals with reasons, lighting, sign contact if available and finish. Its district proof separates a second worker face from a waiting position at a shared desk. Test paths with the other pads occupied. Thresholds and staff pads remain reserved for subsequent operations.
- `bearing(scene,id)` in Mapper's `loc02/working.mjs` returns native hex contacts, depth, working sides, usable approaches and physical channels. `refit(map,reg,{id,op:'move',cell:[col,row]})` validates a detached copy. Pick an actual approach with `use`, add a local stop with `extend`, or omit cell and call `reset` for the original bounds. Commit a successful command once in ordinary history. Revalidate any dependent routes and bindings after editing. In the 281500 jail study move `unit-watch-0` to 112,148 and choose 112,149. A move onto spawn must fail. Undo and compare the door path. Keep the locker's back on its supported right wall and walk up to the handle on its left.
- Keep paired wall hardware registered. A sign has a required wall ID and offset. A missing span leaves a refusal in the unit report. A drafting cut omits both the wall and sign. Audit live roof changes on continuously rendered frames. The renderer advances its fade when drawing.
- Test the clinic key against the freight gate before checking in at receiving. Enter the yard via the authorized second door. Gate proofs compile the open and shut meshes, then test six directed single-hex legs with occupied peer positions. These are path tests for a dog, companion and handler. They do not model a multi-hex vehicle.

## P36–42 · Stages of a town

In **Blackpit · four districts** choose **Settlement history**. Pick the era and compare the crossing, freight door and old pump before moving the camera. The time field controls the light independently. Reopening an old era creates a separate study. A calendar event in a running game never reconstructs a map.

```sh
L=servants/tools/locations.mjs
for era in works collapse refuge boom decline
do
  printf '{"version":2,"recipe":"town/mine","stage":"history","seed":271101,"era":"%s"}\n' "$era" |
    node "$L" author "$D/$era"
done
node --test servants/tools/loc02/history/history.test.mjs
```

The v2.5 projects reserve the same lots and crossings as the v2.4 control. Supply the kit and P10 manifest as before. The history owns its six operating conditions. Mixing a history with explicit condition overrides fails. The history uses the available weathered parts to tell a fictional sequence. Even the early stage shows age. The construction order follows this benchmark's business brief.

| Era | Observable check |
|---|---|
| works | Five original lots, the wired junction and a working transfer pump. Future sites remain clear. |
| collapse | No powered lamps. Approach the motor, enter the lost freight frontage, sort a case of parts and attempt the fused room. The rear leaves stay sealed. |
| refuge | A fire in the cleared bay and a well by the occupied company row. Walk between sleeping positions and water with the other side of the bed occupied. |
| boom | Restored loading slab, freight and western connections in use. A new saloon brings a fifth map. A gate separates stock from service traffic. |
| decline | Duty check at the pen, worn premises and a breach at the western shed. The motor, damaged paving and water supply stay at their earlier positions. |

Use `compare(ctx, results)` in `history/audit.mjs` on five results from `generateLocation` or five pairs of exact export text and manifest. Keep the raw text, including its final newline. This checks input and project pairing, the trunk, native floor samples, utility anchors, footprints and access. The lifetime key is map plus object ID or native floor address. `changes(before, after)` takes two decoded snapshots. It treats a refitted record as an edit and a missing key as a loss. An ID reused after dismantling denotes a rebuilt slot. The environment around later construction can be repopulated. Do not infer that each distant plant is permanent.

The business graph is a plan for all eras. `economic(manifest)` distinguishes the available journeys. The route measurements concern physical access and demand, without a scheduled workforce. A dormant site can carry a street stub and a future reservation. The transit and service landings are never erased. Only the first room can be left open in a breach. The projected frame, occupied front span, lost movement pins, roof course and deep seals are checked separately. An accidental wall loss still fails. GECKSETL's well rim surrounds a zero-neighbor hex. A new well signs this void with the rim so a move cannot reveal a false walkable center. The extra shaft pin is an authoring decision. The sample's drink and salvage actions give feedback only.

## P43–49 · Flights and underground routes

Use `KIT` and the reviewed `P10_MANIFEST` as above. The service test needs only the kit. Create two fresh output paths under the private directory D.

```sh
L=servants/tools/locations.mjs
echo '{"version":2,"recipe":"town/mine","stage":"levels","seed":271101}' |
  node "$L" author "$D/pit"
echo '{"version":2,"recipe":"facility/service","seed":271201}' |
  node "$L" author "$D/lift"
node --test servants/tools/loc02/levels/levels.test.mjs
node servants/tools/vert01/test.mjs "$KIT" "$P10_MANIFEST"
```

The same requests work via `generateLocation`. The town uses the late settlement. Keep the approved porch and the measured lower stair landing free while fitting the lodging, then support every occupied square of its upper storey on the house. Reserve the headworks interface and the saloon hatch before placing furniture. A cover changes visibility only. The conditional travel record and the stationary solid remain present in both states.

- **Depth.** A stack of version 2 uses depth increasing downwards. A negative elevation denotes an upper floor. Map order and door names carry no height information. A directed flight names its operating face, destination landing, companion pad and return link. The manifest lists the *local* face and both incoming pads for easy inspection. Ladder and lift endpoints have no displacement. Descending stairs shift the hardware by (−336, +128) in world coordinates. The inverse flight reverses both signs. The spiral, sloping shaft and mirrored fixture are unsupported. Keep legacy stack 1 projects on their original contract.
- **Excavation.** Index each native floor corner by its four adjacent floor squares. Use measured half-panel sequences with their original empty contacts and movement pins. Refuse diagonal-only contacts, a missing closing course, clipped supports or an unreachable working side. KLARATCV, KLATOXCV, GECKTUNL, VAULT15, MBASE12, DEPOLVA and VCTYVLT supply examples. A reconstructed group can combine several witnessed joints. The generator does not infer an unseen connection from matching paint. The proof lists each joint before local beam substitution plus the exact refits. Watch inside rock returns, especially the CA027 ending before CA028.
- **Access.** The cage is a self-contained VCTYVLT assembly. Open its physical gate, enter and operate the panel. Directed records share a physical switch only when they belong to the same bank. The gate and approach must still be valid at use. Three floors share the selector and have an independent stair path. Use the bunker terminal to authorize the last floor by either route. This is a detached service fixture with a text selector, no simulated car motion or campaign power state. The dry sewer has no fluid simulation.
- **Review.** In Mapper toggle **Landings** and switch floors. Amber, white and mint circles distinguish operator, return and companion. Pink squares mark underground tasks. In F5 let the porter join, test the hidden hatch, register at the counter and search the barrels. Save below and return. Take the mine's second exit up through the air shaft. A waiting occupant on either pad refuses travel. The old post of a recruited companion is free. The actual visible ladder stays registered to the PLAN01 southeast approach. Measuring the projected contacts does not prove exact limb locks or new animation coverage.

## People at work · P50–56

Choose **Residents · 38 people** on Blackpit or run from the repository root with the private inputs above. Keep a new output path. A request for any other capacity fails before construction.

```sh
L=servants/tools/locations.mjs
R=servants/tools/loc02/people
echo '{"version":2,"recipe":"town/mine","stage":"residents","population":38,"seed":271101}' |
  node "$L" author "$D/night-watch"
node --test "$R/duty.test.mjs"
node "$R/controls.mjs" "$D/night-watch/project.json"
node "$R/day.mjs" "$D/night-watch/project.json" > "$D/night-watch/day.json"
```

**Account for places and people.** The v2.7 policy reads each active lot's business and required duties, then counts domestic sleeping surfaces. Its late economy supports 37 posts. Relief adds one person. Trade has 14 workers, headworks nine, company row ten and the old road five. A porter can join the player. A dog can move inside the stock pen. Neither is on the payroll. Medical beds and the abandoned shed do not count as housing. Six boarding rooms add 34 berths behind existing frontages. The shell search reserves a real approach, works around existing lines and refuses an unsupported location. We used a [historical US given-name sample](https://github.com/hadley/data-baby-names) and screened for overlap with the cast. Detached role titles carry the occupation. The same people keep their names across the three alternatives.

**Read the evidence.** Join `manifest.labor.wards` to the corresponding map by ID. Each job records the actual post, household, signed bed, meal cell and, where applicable, patrol, delivery stop, counter and customer side. The public walk proof opens only unkeyed staff leaves. It reserves every other endpoint, each transition and the porter. Each stop has to meet the remaining walk component. An occupied terminal and a person still walking toward the terminal are distinct from an open service. Room assignments include indoor approaches and a standing space beside each bed. The driller receives loads outside the locked freight room.

**Try the shift.** In the trading post, meet the factor at 10. The register issues a waybill. The stock guard checks it for the cage, rear entrance and locker. The duty officer in Company Row can check that key for access to evidence. Barter, treatment and an exchange of one damaged tool plus six caps all use existing visit inventories and transactions. A merchant can be late. The lunch break suspends the offer. Visible on-duty workers check both time and position before completing the transaction.

**Check a day.** The rehearsal runs each populated map separately for 1,440 clock minutes. Each minute receives five seconds of resident updates in 0.1-second slices, equivalent to the local clock advancing during sustained travel. It checks actual edges and exclusive occupancy each step. Every half second it records which stops have been reached. Partial slots at either end are retained. The command fails on unfinished visits, a resident with no movement or a partial patrol. `controls.mjs` introduces blocked, stale and duplicate states in disposable copies. The recovery case unlocks a previously stuck door in place. Leaving a map uses the existing limited offscreen catch-up. A journey never assigns a second copy of the same worker on another map.

**Limits.** The trip uses original work, meal, home, sleep, shop and guard schedules. A delivery is a journey between two posts within the same ward. It does not change the regional economy. The guard's second watch is a separate resident. Beds have signed access cells. Rest uses registered floor poses beside the bed, with a direction preference for the aisle. There is no custom animation on the mattress. Low bodies can be hidden by nearby furniture. A time jump via the journal changes obligations immediately. Watch the walk to the new post before expecting service. The scheduled art path is opt-in for these detached studies. No changes to established characters or story permissions.

## P57–63 · Protected redevelopment

The [Mapper and agent tutorial](revision/README.md) covers the supported stages, three-draft comparison, exact request keys, rebase and conflict rules, diagnostics and recovery. Start from the same resident brief. Use the shared entry `reviseLocation` or `locations.mjs revise`. The [worked example](revision/example.mjs) checks an edited saloon and its occupants while rebuilding the west.

## P64–72 · Field studies

Use the [nine-site guide](benchmarks/README.md) for the same requests in Mapper and Node, primary routes, blocked-state checks and the frozen qualification. The [field orders](benchmarks/BRIEFS.md) define the references, highest-cost alternatives and comparison measures.
