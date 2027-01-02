# Build a location

[Runtime selection and review checks](../../servants/RUNTIME.md) · Verify the installed baseline, source changes and actual character banks before recording.

Use this page to get from a one-paragraph brief to an editable project and a repeatable playtest. The [design brief](README.md), [copyable template](TEMPLATE.md) and [construction checklist](../../servants/mapper/BUILDING-PLACES.md) cover creative decisions. The [location tool](../../servants/tools/locations.mjs) exposes the existing generators through one command. It only writes detached studies. A generated district carries no permission to change campaign travel, story, actors or saves.

## Make a first block without a terminal

Use a [Builder-enabled Mapper](#location-builder--detached-previews) with the reviewed library. The User can work entirely in the editor after setup.

1. In a fresh profile choose **New** and **Save** the empty yard. Open **Build → Location Builder → New map · custom block**.
2. Try **Settled**, **Repair workshop**, **Farm terraces** and seed **1**. Preview, inspect **Streets** and **Cutaway**, then **Apply**. To require sleeping space and an enclosure, set **Extra beds** to **8** and **Stock pen** to **Required** before preview. Undo returns to the empty yard and Redo restores the block.
3. Open **Map settings**, change the map title, then use **Set start on map** on clear ground. Save and reopen from local saves. Press **F5** to walk it and return to the editor. Export the edited project. A saved specification reproduces the proposal only.
4. Try **Loose** for fewer ancillary buildings and wider clearings. **Block conditions** control stock, maintenance, furnishing and power. The custom preset produces a single unnamed district without a cast. Compatible staffed studies also offer Development. Choose **Classic layout** for legacy generation. Only the existing town revision workflow rebases manual changes and locks. Applying a new proposal creates a separate project.

For an agent in the [reproducible setup](#first-reproducible-build), the same default workshop request is

```sh
printf '%s\n' '{"version":2,"recipe":"study/custom","seed":1}' |
  node "$L" author "$D/custom"
```

For a workshop with eight extra places to sleep and a gated stock yard, use a new output directory.

```sh
printf '%s\n' '{"version":2,"recipe":"study/custom","seed":1,"bunks":8,"stockPen":true}' |
  node "$L" author "$D/boarding"
```

Choose 0–14 additional beds beyond the main dwellings. Each boarding house holds up to seven. The pen belongs to the primary lot. The facilities stay vacant until the author adds occupants. Use the primary work station in F5 to obtain access to a secured yard. Check the work side, trough, threshold and return lane. A refusal leaves your draft intact. Check the reason and change the brief explicitly. Keep the full project for manual edits and the original generator version.

Import `$D/custom/project.json` or `$D/boarding/project.json`. Use [LOC03](LOC03.md) for validation limits. Try another design deliberately if a scheme is refused.

### Connect a work yard to the sidewalk

For a paved street start from an empty yard as above. Choose **Row lots**, **Settled** and **Repair workshop** with seed **1**, eight extra beds and a required stock pen. The same agent brief is

```sh
printf '%s\n' '{"version":2,"recipe":"study/custom","seed":1,"profile":"row_lots","purpose":"workshop","bunks":8,"stockPen":true}' |
  node "$L" author "$D/row-workshop"
```

The builder extends compatible sidewalk courses toward working entrances. Open rails mark the edge of a yard. The gated enclosure is separate. Check both ends of each rail at player zoom. Try the public approach, stock return and road crossing in F5. Watch the actor's feet beside the new contacts. Use **Loose** for more breathing room or **Farm terraces** for unpaved ground. A saved project keeps its actual placements. A brief alone starts a new proposal on the current generator. For an exact R01 replay of a bare brief, use the archived source at `a0f730ca`.

## First walk in Mapper

1. Open the private Mapper in a disposable profile with `/mapper/?references=1`. Use the URL and port of the matching installation. Keep the player and existing local saves separate. For local Builder and F5 use the [source server below](#location-builder--detached-previews) and open `http://127.0.0.1:8174/mapper/?references=1`.
2. **Without a terminal** choose **Build → Environment → Landscape → New bare project → Desert road**. Return to Landscape, enter seed 24, preview the protected route, then **Bake on this floor**. Try **Environment → Groups** for a grass patch off the lane. Undo and redo. See [groups](../../servants/mapper/environment/README.md), [brushes](../../servants/mapper/environment/BRUSHES.md) and [landscapes](../../servants/mapper/environment/LANDSCAPES.md).
3. **With a generated project** use **Open → Import** and select a project listed in `build.json`. Do not import the report itself. Save under a fresh identity, reload, reopen, then press **F5**. Walk in from the street, open a door, use the workstation, return outside and close it. F5 ends preview. Compare `?references=1&original=1` in a separate profile. Export the edited JSON under a new name.
4. For manual construction use **Build → Recover original assemblies**. Search by place or function, inspect the actual source room and place a complete supported assembly. Check roof cut, door swing and collisions after editing. See the [Mapper controls](../../servants/mapper/README.md) and [survey workflow](../../servants/mapper/survey/README.md). Preserve the original scale, pivots and opening hardware.

## First reproducible build

Run from the repository root with Node 22 or newer and Git. Use the verified private M01 kit including the survey registry and unbound sites. The optional P10 manifest needs its adjacent projects directory. Keep generated data and the [approved art overlays](../../servants/tools/map_sheets/README.md) private. The repository alone supports discovery and public tests. An agent with only GitHub access cannot render the supplied environment.

```sh
set -eu
umask 077
L=servants/tools/locations.mjs
node "$L" list
# On the location VPS these are the existing private inputs.
# On other hosts substitute the paths to equivalent verified copies.
A="$HOME/artifacts/Fallout-Game"
KIT=$(python3 servants/mapper/runtime_policy.py --kit) || exit 1
export KIT
export P10_MANIFEST="$A/GEN02-P01-P10/library/manifest.json"
node "$L" doctor
D=$(mktemp -d /tmp/location-study.XXXXXXXX)
node "$L" build building/workshop 271501 "$D/first"
node "$L" check "$D/first/draft/project.json"
node "$L" build building/workshop 271501 "$D/replay"
cmp "$D/first/draft/project.json" "$D/replay/draft/project.json"
printf '%s\n' "$D"
```

If the library is unavailable, unset `P10_MANIFEST` and start with `build terrain/road 227404 "$D/road"`. Its file is `$D/road/project.json`. The [P10 instructions](../../servants/tools/gen02/README.md) cover rebuilding the reviewed library. A different kit or source requires its own review. Never bypass a pin to force a match.


## Location Builder · detached previews

Start the **source** server from the repository root. Use Node 22+, Git and a POSIX host. The installed editor alone lacks the generator sources. Keep the existing private kit and game files in their reviewed installation. Serving F5 requires the matching private game assets too.

Resolve the [reviewed runtime](../../servants/RUNTIME.md) in the same checkout used for authoring. Verify every byte once per new installation or after a change. Keep that full check with the handoff. Reuse it while the inputs are unchanged. A sparse checkout must include the game entry page, Mapper, engine and data directories. Keep the P10 library separate.

```sh
python3 servants/mapper/runtime_policy.py --full
KIT=$(python3 servants/mapper/runtime_policy.py --kit) || exit 1
export KIT
python3 servants/mapper/serve.py --kit "$KIT" --editor --builder --installed-game --library "$P10_MANIFEST"
```

The server verifies the private installation, serves the checkout’s interface and interaction logic, and retains the installed animation data. Save the served runtime receipt from `/mapper/runtime-receipt.json` with the source SHA, project hash and art mode. Check the browser result using `qa_runtime_policy.cjs` and a real exported project. Label these results **detached F5**. Historical kits stay in isolated comparison studies. A detached walk cannot establish installed campaign behavior.

Open `http://127.0.0.1:8174/mapper/?references=1` in a disposable profile. Choose **Build → Location Builder**. Save any edits first. Start with **Branching intake** and 271501. **Preview** opens a temporary camera on the same canvas. Drag, use the wheel, try **Cutaway** or **Switch floor** on a cellar. Check reachable hexes per floor and warnings. **Cancel** interrupts generation. **Reject** or Escape discards the proposal. **Reroll** previews the next unsigned seed, wrapping to zero. Refusals never advance it automatically.

**Apply** starts an independent project with one history entry. Undo and redo work across the change. A different browser save with the same ID gets its own numbered copy for the incoming draft. Keep the saved original and use a fresh profile for exact CLI comparisons. Use the normal inspector, Save, Open, Export and F5. Cutaway in the editor deliberately removes near faces for editing. During play the modular walls stay up with the local foreground mask. In generated native modules, the committed hex controls the side test and roof selection while the mask follows the moving player. See the [F5 wall and roof checks](../../servants/mapper/survey/README.md#detached-modular-interiors-in-f5).

**Save spec** downloads a JSON recipe and remembers the last exported recipe in this browser. **Load spec** reads it back. The spec describes the initial draw. It carries no edits, art, map paths or output names. Save or export the actual project separately. A newer generator or different kit can change output. Keep the build receipt with the original project.

### Landform and approaches

Choose **Landscape & approaches**, then **Rocky valley** and seed 271101. In the preview select **Suitability** to see green buildable ground, red exclusions, ivory public way, amber service spur and the receiving plot. Change **Dressing** alone to keep both paths. Set **Start** for F5 lighting. Try 271102 and 271103 to compare new approaches.

```sh
node "$L" capabilities 2
printf '%s\n' '{"version":2,"recipe":"landscape/terrain","profile":"rocky_valley","seed":271101}' > "$D/valley.json"
node "$L" author "$D/terrain-271101" < "$D/valley.json"
node "$L" check "$D/terrain-271101/project.json"
```

Use a new private output directory. Keep brief, manifest, fields and audit beside the project. [Geography rules and API](../../servants/tools/loc02/README.md#p0713--geography) describe units, exclusions, replay and the limits of floor studies. The version 1 presets remain available.

### Four linked districts

Select **Blackpit · four districts** in Location Builder. Preview 271101 with **Streets** on. The pale roads connect to the amber haul route and blue-green service lanes. The labels mark reserved uses. Walk east from Company row to the repair junction, then follow the haul road north to the scales. The abandoned block offers an alternate path. A new seed can put the mine on the other side. Try the same brief at night. The ordinary P20 street study uses recovered shell interiors. Keep later stages distinct from this control.

For automated authoring, use `{"version":2,"recipe":"town/mine","seed":271101,"stage":"streets"}` with the [shared command](../../servants/tools/loc02/README.md#p1420--a-connected-street-study). Keep the returned manifest. It includes the work graph, parcel assignments, pole offsets, observed route lengths and terrain contact limits.

### Building studies and the saloon cellar

Choose **Building · by use** and a purpose. Preview a **Hotel** with seed 280701. Toggle **Cutaway** for the court and two front doors. A staff door should refuse entry until you sign in at reception. Apply to a saved workspace, export and reopen the copy. In F5, walk through the public door first. Check the linen entrance independently and return to the street.

For an integrated example choose **Blackpit · four districts**, **Buildings and cellar**, 271101. Supply the approved kit and the reviewed P10 manifest. Follow the saloon frontage, test the staff door, sign in at the counter and test the lock again. Use the ladder itself on each floor. Keep the exterior on the same map as the bar. Crossing an edge area and operating a ladder are separate actions. Check the [parcel API and tests](../../servants/tools/loc02/README.md#p2128--buildings-and-cellar) for replay.

### Rebuild an occupied block

For a detached Blackpit study, use **Compare three seeds** in Location Builder. Select a proposal, review its streets, lighting, site scores and collision, then apply. Choose **Revise this town** to protect a lot or change just one district. Click a piece or find a door by ID to see the placement evidence. Keep the exported project together with its location metadata and any private diagnoses. The [protected redevelopment tutorial](../../servants/tools/loc02/revision/README.md) gives the stage and command matrix, rollback rules, and an executable example. It follows the same 271101 town through the west-block rebuild at 632101.

### Play a complete field study

Choose **Field studies** in Location Builder, or use the staffed mine for Blackpit. The [field guide](../../servants/tools/loc02/benchmarks/README.md) lists the nine recipes and their trips. Start with Dusthaven 271001 for water, shade and trade, or The Hollows 271401 for two routes through the same block. Compare three seeds, read the cost and hard conflicts, then apply the exact choice. Save, reopen and run F5. The primary is identified by seed. Ranking can put another choice first. See [P72 results and limitations](../../servants/tools/loc02/benchmarks/RESULTS.md) before relying on a new draw.

If F5 fails at startup, compare the runtime receipt with `servants/mapper/runtime-pin.json`, check the browser error and verify the installation. An older actor bank can lack `maleMotion.classPose`. Keep the project and the historical inputs intact. Resolve the pinned kit again before restarting the editor.

### Agent example

```sh
node "$L" capabilities
printf '%s\n' '{"version":1,"recipe":"plan/A","seed":271501}' > "$D/intake.location.json"
node "$L" preview < "$D/intake.location.json" > "$D/private-preview.json"
node "$L" build plan/A 271501 "$D/intake"
node "$L" check "$D/intake/draft/project.json"
node "$L" build plan/ladder 271501 "$D/levels"
```

The preview envelope contains the spec, encoded project text, SHA-256 and audit. Compare the digest to a clean Mapper project export, preserving whitespace. Node callers can import `generateLocation(spec)` from `servants/tools/locations.mjs` with the same environment. It is synchronous. Run it outside the render loop. The editor uses the same CLI on loopback, then repeats the audit against the loaded registry in a worker. No build runs in play. Omit the library for terrain and single-district presets. Native catalog recovery remains under Build. Multi-output highway studies and full cities stay CLI-only.

[PLAN01](../../servants/tools/plan01/README.md) presets cover A branching intake, B L wing, C work yard, D open court, home, shop, workshop, street, ladder and stairs. Try the front door and receiving desk in A, both court doors in D and all three entrances in street. For plan/ladder visit the workroom, descend, inspect the lower stores, try the barred hatch, release it, return and climb the main ladder. The older building and cellar presets remain available separately. Do not assume that independently drawn sites can be overlaid on an existing map.

For a directional fitting, try `plan/shop 271501`. Enter the front door in F5 and click the rusted locker on the right. The player walks to its left-facing handle to inspect it. New trade and repair rooms prefer a matching wall and reserve the approach before placing more furniture. See the [furnishing rule and fallback](../../servants/tools/gen02/modular/README.md#loc01--left-facing-rusted-lockers). Reopening a previous draft preserves its placements.

### A building with surroundings

In **Build → Location Builder**, choose **Building and surroundings**. With seed 271501, compare **Paved street**, **Paved crossroads**, **Service yard**, **Dirt junction**, **Rocky wilderness** and **Woodland**. Keep **Enclosed court** to compare the same structure. Change **Building** for a shop, workshop or house. **Upkeep** changes the boarded bays, eave, lighting and service clutter. **Start** sets the opening hour in F5. The drawing canvas stays at drafting brightness. Reopen the saved draft in F5 to review lighting. See the [street fixture evidence and night rendering contract](../../servants/tools/loc01/README.md#night-rendering-and-street-fittings) before choosing a street silhouette or moving its light.

```sh
node "$L" build site/crossroads 271501 "$D/intersection"
printf '%s\n' '{"version":1,"recipe":"site/paved","seed":271501,"site":{"brief":"shop","upkeep":"patched","time":"night"}}' > "$D/shop.location.json"
node "$L" preview < "$D/shop.location.json" > "$D/shop-preview.json"
node -e 'process.stdout.write(JSON.parse(require("node:fs").readFileSync(0)).text)' < "$D/shop-preview.json" > "$D/night-shop.json"
node "$L" check "$D/night-shop.json"
```

Load the small spec to reroll. Import the project to keep exact output. Follow the track from the road through the door and use the counter. Look at the pools beside the curb and the rear wall after dark. Check the [site contracts and limitations](../../servants/tools/loc01/README.md) before changing access. For `plan/ladder`, `cellar/ladder` and the two stair variants, move both ends of each new stack together and recheck the party pads. Older drafts retain their directed links.

## Choose a starting point

Pass each example after `node "$L" build`, followed by a **new** output directory. The parent must exist outside Git and the inputs. Each row starts independently. A city seed does not automatically incorporate a separate building or cellar. Use only supported placement operations on a copy.

| Example | Choices and result | What to check |
| --- | --- | --- |
| `terrain/road 227404` | [ENV01](../../servants/tools/env01/P30.md) road, wood, rock, yard, bank. One editable exterior. | Lock approaches and sight lines. Check substrate transitions, diamonds and empty space. The eight historical studies are benchmarks, not eight public presets. |
| `highway/stores 270101` | [GEN01](../../servants/tools/gen01/README.md) highway control and three alternate drafts. | Compare amber, ochre and slate by lane, store approach and receiving side. Preserve rejection receipts. |
| `settlement/hamlet 271101` | [Single district](../../servants/tools/gen01/settlement/README.md) hamlet, mine, caravan. | Check resident routes, service faces and terrain by eye. Terrain transfer remains experimental. |
| `city/mine 271101` | [Three connected districts](../../servants/tools/gen01/city/README.md) hamlet, mine, caravan. | Walk from the center to the resource and works areas, then back. Test both ends, the bend and occupied arrivals. |
| `native/inn` | Run `node "$L" catalog` for 99 reviewed GEN02 keys. One translated assembly per request. No seed. | Inspect the tier. An open shell offers no closed room. A certified shell does not establish access after adding furniture. |
| `building/compound 271501` | [GEN02 modular](../../servants/tools/gen02/modular/README.md) home, shop, workshop, compound. | P15 supports one entrance and connected timber bays. Use plan/A for the branching intake. |
| `plan/A 271501` | Furnished room networks, mixed street and two-floor workshops. | Use the PLAN01 walkthrough above. |
| `cellar/ladder 271501` | [VERT01](../../servants/tools/vert01/README.md) ladder or stairs. Two editable levels, primary fixture and gated hatch. | Recruit the porter. Check facing and alignment throughout use. Try the barred exit, release it, return by hatch, descend and use the main way back. F6 and Shift+F7 exercise the temporary slot during preview. |

Use decimal seeds from 0 to 4294967295. The table gives tested starting points. Unsupported draws can fail. Record the failure and reason alongside alternatives. A first-pass yield counts every requested draw. Give regenerated and manually edited copies distinct identities.

## From generated study to a place worth visiting

**Worked brief.** A mining operation must move damaged tools from the cut to a repair bench without sending deliveries through living quarters. The public road stays open. Someone on foot can find the office, reach the repair counter and leave without entering stock. The cellar is a separate design study until the receiving building has a validated connection.

- Compare `city/mine` seeds 271101 and 271102. Trace the cut, weigh station and repair yard. Mark public, staff, closed and deliberately empty ground. For an alternate building use `building/workshop` or `cellar/stairs` as a separate prototype. Record conflicts with the brief instead of assuming the current layout solves them.
- Check the [native lot and furniture contracts](../../servants/tools/gen01/city/R02.md) before attaching rooms. Programmatic work can use [city revision and furniture editing](../../servants/tools/gen01/city/city.mjs) or [adjacent lots](../../servants/tools/gen02/modular/lots.mjs). Keep the original, edit a copy, and repeat all proofs. Arbitrary JSON concatenation loses native contacts, IDs and permissions.
- Ground-floor travel stays on the same map. Keep the walk boundary, camera backing, painted apron and real [exit grids](../../servants/mapper/EXIT-GRIDS.md) distinct. Use connected strips at the correct edge or corner. Never use a floating arrow hex. Preserve the signed trigger and first entered cell. A grid apron grants no additional movement. Use explicit ladder or stair actions with independent operating, arrival and party pads. Survey returns and lift markers confer no travel rights.
- Use [registered fittings](../../servants/tools/gen01/city/fittings.mjs) and [editable bounds](../../servants/tools/gen01/city/furniture.mjs). Preserve object-local contacts. Test approach, inspection and reverse paths at player scale with a companion. Move a desk and undo it. Check traversability behind tables, door channels, roof reveal, occlusion, shot lines and denied entry. Reopen after every structural edit.
- For returning locations, complete the [historical audit](../../AGENTS.md#required-historical-audit-for-every-returning-location) and [story review](../story/r16/PLAN.md) before changes. Use the [Vault City registers](vault-city/README.md) as an example. Record the actual entrance, occupants, services, inventory, consequences, dependencies and saved positions. Keep story-bound data separate from detached geometry. Campaign acceptance requires the [M01 launch and save gate](../../servants/mapper/LEGACY01.md).

## Read the evidence

- `list` prints machine-readable choices. `doctor` loads the combined registry, checks the sites directory and, if configured, the manifest and project hashes. Individual generators check their own sources. This is no substitute for the private installation inventory.
- A successful run writes `build.json` last with project paths relative to the run directory, seed, revision, input hashes, warnings and project SHA-256. Keep the exact source checkout, kit inventory, sidecar files and generator log. Use a clean committed tree for replay. A seed cannot recover changes to source or art. Keep human edits in separate exports.
- `check FILE` reads a Mapper project with both catalogs, validates it and runs the Mapper audit. It returns JSON on successful decoding. Review errors, warnings, reachable counts, rooms and exits per map. A roof group may cover several rooms. For a failed command read stderr, `failure.json` when present and `generator.log`. Never promote a partial directory. A missing registry or mismatched prototype is a setup failure.
- Compare reference, baseline and candidate at matched camera and art settings. Verify an uninterrupted arrival → intended action → refusal → alternate path → return. Check save/reload and both original and approved art. A browser import check does not exercise every route. Measure live first movement and the first 1.5 seconds after transfer separately from steady movement, without recording. Report p50/p95/p99, longest interval and stalls over 50 and 100 ms. See [R03](../../servants/tools/gen01/city/R03.md) and [performance](../../servants/mapper/PERFORMANCE.md).
- Keep unresolved issues attached to the handoff. ENV01 P30 passed density checks but material adjacency remains limited. VERT01 P08 uses discrete stairs, refuses combat transfers and has no playable lift. Verify ladder alignment visually. The old Vault City folded-list failure in `qa_exit_grids.cjs` line 76 was present at VERT01 P08. Verify against the current baseline before classifying any failure.

## Copyable agent task

> Read AGENTS.md, docs/locations/AUTHORING.md and the location brief. Build two detached alternatives for [purpose] using [recipe and fixed seeds]. Use [reference map and elevation] for comparison. Hold [actors, plot conditions, existing routes, registered fittings and protected ground] fixed. State what the player can choose, what should remain inaccessible and where a companion must stand. Run doctor, build into fresh private directories, reopen, audit and replay. Walk both alternatives from a real approach. Compare footprint, internal routes, interaction faces and return paths. Report every refused draw, the seed, SHA, build and kit revision, evidence, untested cases and recommended choice. Leave campaign integration for its authorized scope.

## Keep this entry point current

For each newly accepted tool, update this table with a tested command, limitations and a playable review route. For a new generator add its choices and invocation in the location tool, then exercise a representative draft in a fresh folder. Run `node --test servants/tools/test-locations.mjs` without KIT for discovery and parser checks, and with KIT for generation, replay and refusal checks. Keep historical campaign notes for provenance. New work should be discoverable from this page without a tmux transcript or prior chat.


With both private inputs set, run `LOCATION_MATRIX=1 node --test servants/tools/test-locations.mjs` to exercise the example seeds and one native assembly. This creates temporary drafts and removes them on completion. Expect 29 examples, 32 projects and 42 maps including PLAN01. The hamlet at seed 271101 reports four isolated hexes with doors open. Inspect those before reuse. Warnings remain visible even when generation succeeds.

## Work areas and condition

At **Blackpit · four districts → Interiors and yards**, start with seed 271101. Select **Block conditions** and compare sparse, occupied and abandoned versions at the same clinic or receiving door. Keep the same lighting time. Keyed stores, the stock gate and the street lights have separate controls. Try the supply door, check in at the front desk, then visit the rear delivery lane. Inspect the stock fence from both sides.

In a detached building study, select a signed desk to see its occupied hexes, depth, light channel and usable faces. Move it or add a stop, test the working side and undo. See [editable fittings and paired examples](../../servants/tools/loc02/README.md#p2935--working-interiors) for the shared API, limitations and a concrete move.

## Follow a building through time

Use **Settlement history** under the Blackpit preset to compare the same road in five eras. At 271101, look across the motor at receiving. During Collapse test the gap, salvage and sealed rear door. In the last stage check the patch in the stockroom approach and the well in company row. Compare the frontage with a roof cut in Mapper, then with normal roof reveal in F5. Each selection is a separate editable snapshot. Keep its specification, manifest and project together. See [order of construction](../../servants/tools/loc02/README.md#p3642--stages-of-a-town).

### Upper floors and the mine

In **Blackpit · four districts → Lodging, cellar and mine** use seed 271101. **Landings** shows the operating hex in amber and the two separate arrival hexes in white and mint. Try **Switch floor** before Apply. Check the public door, key, barrel catch and floor cover in the saloon. Visit the upstairs room in company row. On the mine page descend at the headworks, then return through the other shaft from the lower seam. Recruit the porter to exercise the second landing. Save on the lower level and reload before climbing.

For a second exercise choose **Service lift · five levels**, 271201. Follow the stairs to the control bunker. Open the lift gate and try the secured stop, then register at the terminal and try again. The stairs obey the same seal. The [agent examples and coordinate contract](../../servants/tools/loc02/README.md#p4349--flights-and-underground-routes) cover the same presets.

### Staff the working town

Choose **Blackpit · four districts → Residents · 38 people** with seed 271101. Toggle **Landings** on the trade floor. Blue squares are bedside stops. Pink squares on the street floor mark duty positions. The 37 positions support 38 people because two guards cover a single watch. The porter and dog are separate.

Apply to an empty project. Save, open it and press **F5**. Walk to the stock guard by the trading post. Try the key request before and after signing the waybill inside. At the clinic try treatment twice. In the workshop bring the broken tool from the returns locker. Save and reload to check costs and stock. Use **L → Rest here** to advance to the midday break. Follow the factor into the yard and back. Services resume only when the worker returns. Try the [day rehearsal and fault controls](../../servants/tools/loc02/README.md#people-at-work--p5056) before retaining a modified roster.
