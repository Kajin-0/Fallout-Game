# Building a connected settlement

[Launch and basic controls](README.md) · [Dry Wells field plan](DRY_WELLS.md) · [Environment standard](ENVIRONMENTS.md)

## A first project

1. Open a blank yard. Under **World → Start project**, give it a unique ID. Use lowercase letters, digits and hyphens, starting with a letter. Keep IDs below 57 characters. Keep your exported files outside the installation.
2. In **Build**, place a shop on level ground. Use **R** to check both the street and interior. Ctrl-click a single panel to set an opening. A compatible panel has the same axis and span. Drag a wall from a joint to extend it. Choose the other wall direction to turn the corner.
3. Paint a floor or a road. Try a wide brush, fill or the polygon tool. **Enter** finishes a polygon, **Backspace** drops its last point and **Esc** cancels. Use **E** then click to sample a piece, Shift-click to sample the ground. Keep machine stains and traffic wear tied to a source.
4. Select a group, press **Z** to frame it or **T** to change to an available orientation. **Build → Capture** stores a pattern in this project. Capture a changed copy to update future placements. Installed copies keep their own objects, door targets and room IDs. Select related pieces together when copying a switch and its door. Use the hierarchy to find a member hidden under a roof.
5. Press **I** for the source, native size, placement preview, anchor and prototype defaults. Compare with the older reference if present. Editing the prototype affects copies throughout this document unless overridden on an instance. Unlock affected layers before applying or undoing such changes. A prototype edit never writes into the kit.
6. Under **World**, add a second map at level −1. Place an exit and its counterpart. Check **Show destination**, move the return end if needed and set the time or condition on each direction. Keep a safe landing and space for a companion. The map level describes a separate floor. Crossing between floors always needs a link.
7. **World → Validate** checks the graph. **P** shows the route to a pointed cell and the direct sight line. **F7** cycles masks in the editor and preview. Check both sides of every door with the actual character. The structural check permits unlocking doors and cannot prove that a player can earn a key.
8. Save, export the project, reopen and use **F5**. Return with **F5**. For a persistent test choose **World → Play saved project**. This starts at the entry in World settings. Increment the revision before an incompatible change to map, person, item or job identities. Keep the old project JSON to reopen earlier saves.

## Put work on the map

The **People** tools include Player, Resident, Event, Conversations and Jobs. Choose an existing body, face where supported, stance, equipment, faction, stats and routine. A merchant's stock is separate from their pack. Put patrol points on the walking grid. Test an interruption mid-route, walk through the same door with a companion and return after dismissing them. The routines are local responses and waypoint travel. Unloaded sites keep their state without running a distant combat simulation.

Select a fixture and open its **Use** form. A container can have stock, a lock, a trap and an effect. A switch can operate a door on the same site. A terminal can start a conversation or require a targeted skill. To try a repair, choose Repair on an ordinary prop and enter this effect.

```json
{"once":"relay","set":{"power":true},"note":"The relay clicks shut."}
```

Enter play and try Use first. Pick Repair in Skilldex and target the same prop. The actor should approach before the flag changes. Test a subsequent exchange gated by `{"flags":{"power":true}}`. Keep each claim ID unique in the whole project. [The field test](qa_author.cjs) builds this relay, a merchant, a light repair job and a booby-trapped locker through the visible controls.

- Write the short label, choices and lines in the structured forms. The longer lists and effects are JSON. [Content rules](content.mjs) list valid names and ranges. [The sample](dry-wells.json) gives the complete documents. No JavaScript expressions are run from these fields.
- The first matching opening selects the node. Use `any`, `all` and `not` for alternatives. The [ledger](ledger.mjs) checks flags, known deaths, visits, previous claims, goods, tokens, caps, skills, time and standing. A physical item in the pack uses `bag`. Local story objects such as a water sample use `tokens`.
- Start a job with `{"quest":{"id":"job-id","state":"open"}}`. Gate later choices on evidence rather than the order in which it was found. Set a declared ending and use `done` or `failed` for a final decision. Reward once on that transition. Try finishing before speaking to the first source, losing that source, returning after collecting payment and importing a save after the decision.
- For lamps, enable local lighting under World settings. Assign a tint and outage condition to a fixture. Preview a daylight and night hour. Verify in play that a flag switches the desired circuit, including any backup lamps.

## Files and runtime boundaries

| Owner | Contract |
|---|---|
| [Project](project.mjs) | A `servants.project` v1 envelope names an entry, revision and 1–80 maps. It owns shared prototype defaults, hero, conversation, quest, token and assembly tables. IDs of people are unique across maps. Door and prop targets are local. Standalone `servants.map` v1 still opens unchanged. |
| [World](world.mjs) and [spatial queries](spatial.mjs) | Each floor is 640–4096 by 480–2560 native pixels. From its origin, tile vectors are (96, −24) and (64, 48). Feet use x = 75 + 84 × column + 42 on odd rows and y = hexY + 32 × row. Roof art rises 194 px. The camera and zoom do not change collision. |
| [Construction](construction.mjs) and [editor workspace](studio.mjs) | Object identities survive save, reopen and group edits. Instancing remaps local references. A bundle handles selection. A room group handles roof and near-wall visibility. A prefab records pattern provenance. Those three concepts can differ. |
| [Renderer](render.mjs) and [lighting](lighting.mjs) | Terrain caches belong to the map. Draw order uses floor geometry and explicit precedence. A roof group reveals locally. Independent lamps use the light mask. The Canvas preview supports cutaway and unlit inspection. |
| [Play bridge](play.mjs), [zone](zone.mjs) and [runtime](runtime.js) | Mount a copy through the local Servants playtest entry. The engine supplies the actual HUD, input, paths, AP, figure banks, weapons and turns. Map callbacks handle doors, travel, actors, field interactions and project storage only in that session. The main game keeps its own saves. |
| [Session](session.mjs), [residents](residents.mjs) and [field interactions](field.mjs) | Unload the local simulation at a crossing. Store changed state against stable IDs, prepare the destination and remount the same player there. Locks, picked-up items and deaths belong to the journey. |
| [Assets](resources.mjs) | A manifest lists per-site pieces. A protected working set can exceed the 96 MiB / 192-image soft cache limits. A neighboring site may be prefetched. The mapper catalog, encoded game sheets and GPU allocations are separate from decoded scenery estimates. The shared game art still has a significant cold load. |

A project map has `spatial: 1`. A prop can have up to 12 convex `footprints`, each a `poly` of 3–32 points and optional `channels`. Start with a small rectangle at the base, then split irregular objects into parts. Movement checks cell interiors and crossed edges. The other masks are `sight`, `shot`, `interact`, `damage`, `cover`, `light` and `sound`. The last three accept fractional attenuation. Fences, glazing and low obstacles have different defaults. A door uses the registered jambs and an optional closed leaf. Authored geometry approximates the depicted object. Check sprites and masks at player scale. An unobstructed ray does not guarantee a hit.

### Save boundaries

`servants.journey` v2 stores a player at rest, the active location and clock, region changes, people, conversations, inventory, standing and journal. The [reader](saves.mjs) also handles the v1 position format. F5 keeps temporary state in memory. The direct launcher uses a release namespace. A saved local project uses another namespace keyed by project ID and revision. Neither replaces the source document.

**F6** quick-saves at rest. **F7** lists automatic, quick and three journal slots, prior entries, export, import and a new game. Autosaves follow travel and about a minute of quiet play when free. A write from another window pauses automatic saving. Export before changing browser, host, port or revision. If an entry is invalid, try its prior copy or import a known good file. The editor's draft recovery is independent.

## Local command line

Use Node 22 and a local kit prepared as in [Launch](README.md). Only render and playcheck require Playwright and a running server. Set `CHROME_BIN` if needed. Use a new writable directory outside Git. CLI writes are exclusive. The edit command expects a list of up to 2,048 operations. Use tile pairs for `at`, hex pairs for `cell`, and native floor pixels for explicit `x` and `y`.

```sh
tool=servants/mapper/cli.mjs
kit="$REVIEW/kit"
dir=$(mktemp -d "$REVIEW/trial.XXXXXX")
url=http://127.0.0.1:8174/mapper/
node "$tool" create "$dir/start.json" --kit "$kit"
cat > "$dir/ops.json" <<'JSON'
[
  {"op":"spawn","cell":[3,18]},
  {"op":"assembly","pattern":"shop","at":[0,0]},
  {"op":"map","id":"below","title":"Below","level":-1},
  {"op":"link","a":{"map":"new-yard","cell":[4,19],"id":"down"},"b":{"map":"below","cell":[7,9],"id":"up"}}
]
JSON
node "$tool" edit "$dir/start.json" "$dir/ops.json" "$dir/two.json" --kit "$kit"
for task in inspect validate manifest; do
  node "$tool" "$task" "$dir/two.json" --kit "$kit"
done
node "$tool" render "$dir/two.json" "$dir/site.png" --kit "$kit" --url "$url" --cut --mask shot
node "$tool" playcheck "$dir/two.json" "$dir/live.png" --kit "$kit" --url "$url"
```

Use `--map below` to render the destination. Other [edits](cli.mjs) include terrain, wall, panel, room, place, update, remove, person, prototype, content and unlink. Validation exits nonzero for errors. Review warnings and play through conditions. A manifest estimates image costs. It does not measure GPU residency.

### Repeatable checks

From the same shell use a different proof folder per run. These checks include browser restarts, file download and several minutes of actual travel.

```sh
for test in spatial project content resources saves town; do
  node "servants/mapper/test_$test.mjs" "$kit" || exit 1
done
for test in spatial projects author links regions save settlement town outcomes company neighbors tools light workspace; do
  GATE_PROOF="$dir/$test" node "servants/mapper/qa_$test.cjs" "$url" || exit 1
done
for test in guard toll rat; do
  GATE_PROOF="$dir/$test" node servants/mapper/qa_encounter.cjs "$url" "$test" || exit 1
done
GATE_PROOF="$dir/front" node servants/mapper/qa_survey.cjs "$url" yard square
GATE_PROOF="$dir/back" node servants/mapper/qa_survey.cjs "$url" works under
GATE_PROOF="$dir/circuit" node servants/mapper/qa_shift.cjs "$url" --shift
```

The last command runs a real-time circuit for at least 21 minutes. Skip it for a quick editing check. Retain the three Mile Nine tests from the [mapper reference](README.md#recheck) when changing a shared tool or renderer.

## Settlement shells

With the full local kit, use **Build** and search a material such as Nuclear, Adobe or Prewar. Under **Assets** the same twelve building kits filter individual parts. The [block descriptions](frontier/districts/blocks.mjs) contain ordinary floor, wall and roof instances with local handles for the author. Open doors occupy the measured jamb interval. Shut each after a move and check the room again from the road. Ctrl-select a counter or a door to add behavior. No stock or people are supplied by a shell.

The terrain basis is (96, −24) and (64, 48). A grid step is 84 horizontal pixels, or 42 across and 32 vertically. The normal 148-pixel adult stands below a 194-pixel roof. A two-unit front bay spans 192 pixels with a narrower walk opening. A window in the same run keeps its sill and blocks feet. Check sight and shots separately. Adjust a bed to an adult’s length, leave the aisle beside it and place desk tops near the waist. Project foot contact at the base, mount fittings above their support and suppress duplicate shadows. Inspect at normal zoom with and without the roof.

Run `python3 check_kit.py KIT` then `python3 screen_kit.py KIT REPORT.csv --archive MAPZIP` with Pillow and NumPy. Keep the report local. A projected joint residual above eight pixels may identify sloping rubble or an open lintel. Luminance and silhouette scores compare with the old black-backed crop where present. A near color match can be two different floor transitions. Review the pieces together before changing their availability. Never renumber an installed part. Test with `node test_blocks.mjs KIT` and `node qa_blocks.cjs URL` using the usual proof directory.

## Asset review

From this directory run `node test_fittings.mjs "$KIT"` to validate the regional panels, views, doors and project-wide counts. With the editor open on a local server and a separate proof path, `node qa_fittings.cjs "$URL"` captures the two assembled rooms and six placement groups. The rail test checks opacity through the joins on a transparent canvas.

Run `node priority.mjs "$KIT" 75` to print a CSV of rebuild priorities for the current, unedited regional project. It counts authored floor cells, placed objects and active or parked door leaves once each. Hidden foundation copies, unused prefabs and legacy exclusions have no weight. Each line reports its normalized inputs. The five fractions are multiplied by their weights and summed.

| Weight | Input | Interpretation |
|---|---|---|
| 30% | Usage | log(1 + instances) relative to the most frequent type. Logarithms limit the influence of the common ground. |
| 25% | Prominence | 78% from the square root of mean projected rectangle area, saturated at 230 logical pixels. The remaining 22% measures the share of lit or landmark uses with half credit for doors and interactions, capped at one. |
| 20% | Defects | Grade and summed review risks capped at one. Grade B starts at 0.14. Edge cleanup contributes 0.33, a flagged jamb 0.19. See `priority.mjs` for all coefficients. |
| 15% | Structural need | Wall 1, roof 0.83, floor 0.55. Props range from 0.1 up to 0.72 for consistent physical blockers or 0.92 for mechanisms. |
| 10% | Reuse | Fraction of distinct project maps that reference the piece. |

A final optional JSON argument maps prototype IDs to observed severity from 0 to 1, overriding the defect estimate and marking those rows. The default estimates use catalog flags. They cannot measure seam quality under every neighboring asset, transparent margins, play frequency, or how long a character will stand in front of a prop. Review these priorities against actual scenes before commissioning work.

## Regional desk

Open **The Northern Frontier** from Open. Start with the local map filter in World. Pick a map, edit a doorway or a conversation and use **F5** to rehearse the current page. The rehearsal provides starting conditions for local encounters. It never writes to a claimant's campaign. Use **World → Play saved project** to check real travel from character creation with separate local slots. Save the project before doing that. Finish or export active journeys before removing referenced actors, items or roads.

**F4** works across the document. It also opens from World.

**Geography** stages a regional draft. Use **Apply geography**, then **Save** on the main toolbar. Closing the desk without applying discards staged changes. An applied group occupies one ordinary undo step. Export writes the routes and local maps together.

- In **Paint**, drag a ground or obstacle brush. Shift-click samples a cell. Restore removes local strokes and exposes the underlying polygons. A blocked built road, cut-off landing or flooded post disables Apply.
- In **Sites**, choose a pin or an entry in the list. Click to move it or drag the flag. Set the name, approach text, label side and discovery radius with **Set details**. An unlisted landing needs a distinct ID and an existing surface map. Check its local access before adding a shortcut. A marker without a map remains a planning point.
- In **Districts**, choose an area. Drag corners, click to insert on the nearest edge or Alt-click a corner to delete. Set the encounter class and adjustment. A road takes precedence over the district deck. Overlapping districts use the last painted polygon in list order.
- **Test walk** uses the live estimator to show time and prospective sightings. The clock, local light and danger can still change during play. **Travel** adjusts freight links and bends. **Encounters** edits both the road deck and the surface and daylight filters on walking encounters.
- **World → Play saved project** starts the saved edition with its own slots. Export old journeys and matching source projects before changing the regional plate. A trip with a different survey must be resumed with its original geography. F04 files without a survey acquire the current plate the first time they open it.

- **Find & replace** accepts words in any order. Search for a line of speech, resident, floor treatment, item, faction or reference. Select a result to frame it or open its conversation. Floor uses are grouped per page. Choose an alternative piece, scope the change to one map, all maps or the whole library, then preview. The check includes starts, room access, crossings, links, actor homes and the floor stored beneath a room. A new hard error blocks the operation. Check any warnings and inspect the scene. Apply creates one undo point. The check tests geometry. Dialogue, aesthetics and moving characters still need playtesting.
- **Revisions** compares the draft to the last save, last undo point or previous manual regional save if present. Select a change to read both values. **Validation** opens a report in a worker and jumps to the affected page or instance.
- **Travel** edits an existing road or adds a connection between playable places. Click the map to add bends in order. Endpoints with crosses are plan references. Departure controls use the live pricing and draw rules for an isolated first journey. The distribution counts calls from 256 consecutive seeds. A direct summons can precede a random draw. Test an actual claim to include standing and past encounters.
- **Encounters** exposes road descriptions, danger, terrain masks and weight. Go to the map to change obstructions and actors. **Save viewer** searches an exported journey without importing or changing it. Use the game for full save validation.

From **Save viewer**, choose **Inspect visited maps** after loading a campaign export. The map list includes only recorded regions. Pick a person, gate or case by name, ID, condition or position. Compare the authored layout with the recorded visit at the same hour. **Zoom to pin** follows the selection. Clear **Pins** to see the floor beneath them. **Inspect source** opens the authored item, never the visit. **Back to records** returns to the file. **Clear** or closing the desk releases it.

This view checks regional IDs, positions, stock and occupancy before drawing any saved alterations. It uses the actual floor changes, open doors and moved fixtures. Circles indicate recorded feet, including fallen residents. Squares indicate doors, storage and loose objects. The viewer holds people at the last recorded positions, without simulating intervening work shifts. The authored layout uses the original positions. F5 still starts a fresh rehearsal. If the source has been changed since the trip, resolve stale IDs and collisions in a copy before inspecting it.
- **Image** exports the current editorial viewport, or the map at its own resolution with selected roof and light settings. Native export keeps hidden layers hidden and omits editorial markers.
- The regional archive uses IndexedDB. It keeps a manual save, previous save, working draft and a recovery copy when changing a dirty project. A stale second writer must export its JSON and reload. Browser storage can be cleared or restricted. Keep external project exports and campaign saves separately.

The full kit adds 62 editable shells in twelve material groups. Try `customs`, `river`, `crib` and `tipple` for the inspection scale, twin cooling wells, seed loft and mine signal. The [street plans](../../docs/frontier/f05.md) explain the function behind each silhouette. Drop the whole building first, walk the ground, then fit an existing service, conversation or route using the local IDs. A stamp alone never issues permits or creates stock. Repeated instances have independent doors and roof groups.

For a local CLI example, run `node cli.mjs create yard.json --kit "$KIT"`, save these edits in `build.json`, then run `node cli.mjs edit yard.json build.json house.json --kit "$KIT"` and `node cli.mjs validate house.json --kit "$KIT"`.

```json
[
  {"op":"spawn","map":"new-yard","cell":[3,14]},
  {"op":"assembly","map":"new-yard","at":[0,2],"pattern":"block-river"}
]
```

Under **Build**, filter assemblies by name or an included asset. Add a furnished room with a front entrance, then Ctrl-click to change one piece or add a light. The inspector splits props into interior and exterior using the floor beneath their anchor. A roof attachment belongs to the exterior. Eye and lock controls also govern picking, moves and undo. These are editor views. F5 still uses all physical layers.

**Build → + Road** lays cross sections around tile centers. Click turns and press Enter. The longer axis goes first by default. Change the center and shoulders independently. Existing roofed rooms keep their floors. Check uncovered patios by eye. For an ordinary single-material stroke use the terrain shelf.

### Inspect a landmark in isolation

**Open → Street studies** loads either [Pass window](frontier/VAULT-CITY-PLAN.md) or [The changeover](frontier/GECKO-PLAN.md) from the full local kit. These single-page projects have their own save keys. Use F5 to walk into the office or the brake shed and F5 again to resume editing. Closing the lit arch cuts off the north pavement while leaving the queue and clerk's room connected. The two raised pads by the changeover wall use polygon footprints so nobody can stand inside the fittings. The studies confer no permits, quests or campaign progress. Compare the linked plans with [the production reference](../../docs/frontier/README.md) before adapting either to a real district.

### Blend loose ground

Open a road stop such as The Last Knock. Follow the outfall from the stack to the ford. Its channel is ordinary terrain. In exported map JSON, `"banks":{"moss-gravel":["scree",0.82],"clinker":["scree",0.82]}` paints both materials over packed earth at 82% strength. Only the outer boundary fades. Give a neighboring material the same first value for a continuous bank, or a separate name for a broken edge. Values run from 0.05 to 1. Removing the optional dictionary restores the earlier tile treatment. The surfaces have no extra movement penalty.

Pre-verge campaign imports first validate on the original road. If a living person occupied a square covered by the new fixtures, conversion finds a free connected neighbor within three old steps, preserving the other people and leaving the source alone. Invalid prior placements and modern records on a solid still fail.

### Relight the Modoc watch

1. Open the barn in the regional project. Find **bulb** in the object list and open **Light**. Its radius is measured on the floor, the bulb position in percent of the sprite. An angle of zero points east. Positive angles turn clockwise before the vertical floor projection. Ordinary sources reach 32–560 pixels. A directional source reaches up to 1024 and has a spread of 2°–180°.
2. Two switches have separate jobs. `m-truck` shows the headlamp fitting on an otherwise empty patch of ground. `m-beam` powers the light. A local outage takes precedence. Backup protects against the map outage only. A conditional decoration must have no physical or interaction role. Use an actual door or mechanism to change access.
3. Open **F4 → Image**, set Night, clear the switches and turn them on one at a time. Inspect at 1:1, drag to the edges and save a PNG. Or load an exported journey in **Save viewer** and click **Preview this map with saved flags**. This applies the recorded time and local switches to the open page. It leaves people, equipment, door deltas and campaign slots alone. Close the desk to discard this preview.
4. Rehearse with **F5**. At the slate ask the families, move the children, hold the highway and ring the night bell. Return to the editor. Change the beam from 26° to 52°, save and reopen. Repeat the same orders. More ground behind the barricades should now be visible to shooters on both sides. **F4 → Revisions** can show the changed lamp record.

The browser checks are `qa_switches.cjs` (optional exported watch save after the local URL) and `qa_editlight.cjs`. The second compares the exposed and screened cells in the two fights and checks that the rehearsal wrote no campaign data.

### One clue through several routes

Use `"issue":"carbon"` inside an effect to put a unique clue in the pocket only when it is missing. The item must exist in the project token catalog. Use a named once-only award or a quest transition. Don't adjust the same item with `tokens` in that effect. In **Unverified**, taking the document and making a plate impression can happen in either order. The later challenge needs two different deaths. A carbon and a correction count, as do two originals if the player took the service lane.

### Swapping a fitting

The Redding boarding camp has two fittings by the wash house. In **F4 → Image** try the `r-cold` switch at night. The fire, reflected boiler light and wet towel should all respond together. To make a new pair, give two passable, non-interactive props the same decoration flag in **Light**. Check **Hide when set** for the original. The other piece appears only when the flag is true. Any hidden lamp loses its glow and beam. For a third lamp that should stay visible while losing power, enter the same key as a local outage.

### Ground changes on return

Try **Modoc → Spindle creek → F4 → Image**. Clear the switches and tick `m-lifted`. The boards between the banks come up. A single footboard stays in service. Export a PNG or clear the switch to restore the original deck.

In project JSON, a page's optional `variations` array holds up to twelve changes. Each has a distinct `flag` and a `tiles` dictionary of existing terrain addresses mapped to replacement prototype IDs. For a new obstruction use `extend` to name a fixed solid with a custom footprint and `poly` for one more convex part in the same local coordinates. Each solid takes one extension. Objects and their ground addresses are independent. When relocating a crossing, update both.

Use a one-off dialogue effect on another page to set the flag. The change is applied on arrival. Transactions refuse to replace the ground under a resident, waiting companion or dropped item. In Modoc the crew can put the boards back after the watch when somebody still needs the deck. The project audit checks the tightest combination with doors unlocked. The priority CSV counts all authored references in `uses`, including the `alternateTiles` subset. Subtract that column for base allocations. Run `test_modoc.mjs` with the kit directory and `qa_ford.cjs` with the local game URL for a working example covering warm re-entry, saving on the tie, refusal of a submerged position and walking both ways.

### Reproducible village

From the mapper directory with the Frontier kit installed, select new output paths for each command.

```sh
node cli.mjs village lodge.json --seed 227404 --kit "$KIT"
node cli.mjs validate lodge.json --kit "$KIT"
node cli.mjs edit lodge.json changes.json revised.json --kit "$KIT"
node test_village.mjs "$KIT"
```

An example changes.json file contains

```json
[
  {"op":"road","map":"circle","kind":"yard","points":[[7,13],[14,13]]},
  {"op":"update","map":"circle","id":"well","fields":{"label":"Dry season"}},
  {"op":"replace","map":"allotment","from":"tread","to":"beige-rut"}
]
```

Latchwater is an editable sample independent of the regional story. A rope well serves a public kitchen, harness counter and seed store. One side road reaches the irrigation diversion, another the winter stores. A farm track closes the loop. The pattern fixes work sites, seven homes, three shops, five farm buildings and 32 residents. The seed varies construction, furnishing, wear, windbreaks, crops and appearances. All light is local. The generator writes a normal project, so imported changes survive without running it again. Keep the same seed for a baseline. Regenerating a plan cannot merge manual edits.

### Shop hours and daily rounds

In **People**, select a resident and open **Day**. Place a stop on reachable ground, then set the 24-hour time, task, facing and optional line. Pick a time to edit it. Use **Move** for another cell. A day wraps at midnight. Up to 16 distinct times are allowed. For a watch route, mark patrol stops first and insert **Resume patrol**. A scheduled shop opens only on work assignments. Leave critical counters on an untimed shift. The human banks with a supine pose support visible sleep. Other appearances keep a stationary night watch.

Changes to the watch or a person's ties need **Apply ties** before editing destinations. Links are local and one-way. A watch member takes reports. Select the people each resident cares about. Removing a person removes the corresponding links. Quest references still have to be fixed first.

**Only when** takes the same JSON conditions as a dialogue response. For example, `{"flags":{"g-title":"empty"}}` sends a household out to the fence after a sale. The diamond on the clock marks a conditional stop. Leave the field blank for everyday stops. Slots must have distinct times. The clock filters inactive stops before comparing times, including across midnight. With no eligible stop the resident returns to ordinary behavior. Keep the destination open whenever the condition can hold. Check both sides of any conditional door using the player and a resident in F5.

On the active map, a walker reserves both ends of one footstep. A blocked endpoint sends them to a connected neighbor. A closed door can stop a round. When the party returns, the resident can travel one legal edge per minute away up to 90, also capped by time on this shift. This is a coarse catch-up to the current destination, without offscreen combat. Reopening at the same instant gives no extra steps.

### Local reports

Regional projects and maps with ties or watches keep a local account for each observer. A loud impact can draw an investigator for twelve game minutes. Hearing a shot never identifies a shooter. A direct victim or a witness who saw the attacker can seek an appointed watch member for 45 minutes. The witness has to get close with clear sight and sound. A surviving shopkeeper who discovers a friend's body can shut the counter for four hours without knowing who did it. An account of an identified attacker changes prices even after reopening. The same conversation can still settle a job.

Only the strongest recent accusation and first bereavement are remembered per resident. Patrols and contacts run while the map is active. The offscreen simulation handles shift changes and elapsed closures, without inventing witness contact. Try the staged investigations in `qa_conduct.cjs` and `qa_loss.cjs` and the sensor tests in `test_social.mjs`.
