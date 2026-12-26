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
| [Project](project.mjs) | A `servants.project` v1 envelope names an entry, revision and 1–32 maps. It owns shared prototype defaults, hero, conversation, quest, token and assembly tables. IDs of people are unique across maps. Door and prop targets are local. Standalone `servants.map` v1 still opens unchanged. |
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
