# ENV01 | Native environment groups

See [local brushes and regions](BRUSHES.md) for direct editing and [Compose landscape](LANDSCAPES.md) for planning and baking a full detached floor.

Use the private Mapper installation with the current Charter, the survey kit and reviewed overlays. Open the editor with `?references=1`, then choose **Build → Environment → Groups**. Choose a composition and a 32-bit unsigned seed. **Open a new practice yard** starts a detached project with that group already placed. A dirty previous document gets the usual recovery prompt. In an existing practice yard choose **Place on this floor** for a live placement preview. Click to commit. Unsupported locations give a refusal. The preview shows the objects. The final surface variants depend on the clicked floor.

Try **Depot · staggered drums** with seed 24. Drag the assembly. Ctrl-drag a drum. Ctrl Shift G detaches the selection. Ctrl Z undoes an edit, Ctrl Y repeats it. Add **Grass · tapering tongue** with seed 77 away from the entry. Save, reload, open the saved project and use F5 to walk through the yard. Use `?references=1&original=1` to inspect original paint. Use separate browser profiles for independent drafts.

## API

From an editor module with a prepared survey registry, the following creates a standalone project in memory.

```js
import {groups,prepare,demonstrate,place} from './environment/library.mjs'
import {sourceLevel} from './survey/load.mjs'
import {encode,decode} from './project.mjs'

async function recipe(reg,id){
  const d=groups.find(item=>item.id===id)
  return prepare(reg,id,await sourceLevel({source:d.site,level:d.level}))
}

const mound=await recipe(reg,'outcrop')
const {root}=demonstrate(reg,mound,24)
const restored=decode(encode(root,reg),reg)
const map=restored.maps[0]
const edge=await recipe(reg,'seed-pair')
const stamp=edge.generate(77)
const result=place(map,reg,stamp,{x:mound.focus.x+460,y:mound.focus.y-110})
console.log(result.instance,result.tiles,stamp.evidence)
```

Pass a world point in native Mapper units. Optional fifth argument `{keep,route,sight}` takes arrays of [column, row] reservations, every cell of a protected route, and pairs of endpoints for sight and shot checks. Place inside the normal editor transaction or on a disposable copy. For scripted object moves call `adjustGround(before,after,reg,options)` from `environment/edit.mjs` on the candidate before installing it. On error discard the candidate. Authored route and ray constraints are call inputs. Supply them again on later scripted edits. Interactive checks use the document's start, exits, actors, door swings, working approach and connectivity. Mark any additional authored lanes in the calling tool.

## Evidence and limits

* Only detached spatial drafts on the survey lattice accept stamps. Keep campaign pages, named surveys and the smaller loose-kit projection separate. Unbound level identity, prototype selection, saved placement metadata and the ground plane are checked before recovery. The level fingerprint detects drift. The private installation inventory authenticates the assets separately.
* One descriptor specifies the supporting site, elevation, example hex, role, orientation set and layout function. The example hex locates a reference window. The nearest matching static specimen on that level supplies each art choice. Its actual source hex is returned with the plan. Poses, registration, channel flags and offsets survive through the same recovery and construction path as original assemblies. Generated coordinates use the six axial directions and a fixed native square phase. No source IDs, actors, events or loot are copied.
* P01–P10 measured one-step neighbours among sparse clumps, longer empty stretches, species-specific scale, working corridors, surface boundaries and repeated assets. The patterns implement local compositions only. They do not infer a map-wide population. Use the shorter grass groups more often on open ground. The long windrow, double tree belt and dense maize are deliberate local extremes. Preserve space between groups. The belt requires a closed rear margin. Soil patches transfer only across compatible prints. A repainted tile or detached member drops the binding. Joined road, furrow, mountain and shore treatments stay on the original axes.
* Practice beds borrow continuous ground around the reference with unrelated materials replaced by suitable local substrate. The mountain yard preserves the original six-piece cliff and its stop pins as a fixed reference. Only its approach is procedural. Do not move that backing independently. The rear belt is visually separate from accessible tree groups. The well, news boxes and other objects are scenery. No service or quest logic is added.
* Only the editor imports the placement tools. A saved map uses ordinary survey floor addresses, prefabs, bundles and editable objects. Regeneration starts from the same clean draft with the same seed and position. A second stamp allocates new IDs. No runtime reseeding occurs.

## Recheck

Run from servants/mapper. Keep all output, installed surveys and visual evidence outside Git.

```sh
node test-environment.mjs
node test-environment.mjs "$KIT"
node validate-environment.mjs "$KIT" > "$PRIVATE/runs.jsonl"
python ../tools/env01/group_checks.py "$ENV01/data" "$PRIVATE/runs.jsonl" "$PRIVATE/held-out.csv"
GATE_PROOF="$PRIVATE/editor" node qa_environment.cjs "$MAPPER_URL"
```

The last command needs the local Mapper server and Playwright. Add ENV_PROOF=1 to retain the annotated action log and captures. The randomized check uses 24 reproducible seeds per descriptor and an additional deliberately invalid placement per seed. The six-family check uses mark-centred six-step windows intersected with the historical core. It compares a single group to nearby source marks of the same class. Overlapping windows and multiple seeds are dependent. The private gallery identifies the samples, limitations and cases where the fit is poor.
