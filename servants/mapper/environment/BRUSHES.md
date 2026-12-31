# Environment tools in Build

Use the local private Mapper with `?references=1` and a separate profile. Save other work first. **Build → Environment → Landscape** opens a new bare outdoor project. To start from a dressed layout, open Landscape again and preview a whole floor. **Groups** opens the original 43-group tool for one stamp or a practice yard. Local tools require a detached outdoor survey floor at level zero with a reachable start. Keep campaign projects separate.

| Tool | Gesture | Effect |
| --- | --- | --- |
| Terrain | Click or drag | Paint broken, packed or mixed exposed soil. |
| Cluster | Click or drag | Choose a supported composition. Radius and density control a budget of complete groups. |
| Fill | Click at least three corners | Fill eligible tile centres inside the closed outline. |
| Path | Click a start, turns and an end | Draw a packed track with broken shoulders and rounded ends. |
| Transition | Click at least two points | Choose the material on the positive U/V side. Reverse direction to swap sides. |
| Region | Click at least three corners | Lock, unlock, clear generated work or regenerate with the selected profile and seed. Change the action to reuse a selection. Select Region again for a new outline. |

The map displays the candidate before **Apply** or Enter. Each application is one history step. Mint borders indicate a valid footprint, rust tint marks unchanged cells and blue outlines mark region locks. The counts include skipped tiles and candidate vetoes. A veto counts a placement attempt, so one tile can contribute to several attempts. A stamp too large for the available floor may produce no change. Step back or Backspace removes a point. Cancel or Esc returns to Select. Use shortcuts with the map focused. Pan with the middle button or Space and drag. The wheel only changes editor zoom.

**D** toggles density of environment objects within two hex steps, including the centre. **O** toggles a read-only original artwork crop at the same zoom and pan. It shows the named unbound site on level 0. Layouts use their native floor coordinates. A custom draft aligns the example centre with the spawn. Panning beyond the crop can show blank ground. The independent original-art switch remains `?references=1&original=1`.

Drag a placed group or Ctrl-drag a member. Ctrl Shift G splits a member. Ctrl Z and Ctrl Y traverse history. Save and reopen the project to keep edits. F5 plays committed work and returns to the editor. Pending previews stay out of the save. There is no generation callback in play.

## Programmatic authoring

Use the installed survey registry and unbound source maps described in [Landscape](LANDSCAPES.md). Read each required site once. Keep the project, map and inputs private.

```js
import {sourceLevel} from './survey/load.mjs'
import {groups} from './environment/library.mjs'
import {compiler} from './environment/compose.mjs'
import {preview,density} from './environment/brushes.mjs'

const sites = [...new Set(groups.map(d => d.site))]
const levels = Object.fromEntries(await Promise.all(sites.map(async source =>
  [source, await sourceLevel({source, level: 0})])))
const make = compiler(reg, levels)
const path = preview(input, reg, make, {
  tool: 'path', size: 2, seed: 105, points: [[35,55],[34,58],[37,59],[39,61]]
})
const next = path.ok ? path.map : input
const cluster = preview(next, reg, make, {
  tool: 'cluster', group: 'grass-tongue', density: 44, size: 4, seed: 85,
  points: [[31,55],[32,56],[34,56]]
})
const dressed = cluster.ok ? cluster.map : next
const counts = density(dressed)
const local = preview(dressed, reg, make, {
  tool: 'region', action: 'regenerate', profile: 'road', seed: 263,
  points: [[26,51],[35,51],[35,58],[26,58]]
})
```

Import `sourceLevel` from `./survey/load.mjs` in the local Mapper. In Node use the private loader in `test-brushes.mjs`. The returned map is a transaction candidate. Check `ok`, `mask`, `changed` and `stats`. Discard invalid or stale candidates. Use the normal editor transaction to commit against the exact input revision. Never persist the compiled scene. Seeds span unsigned 32-bit integers. A fresh input and the same gestures reproduce a preview. Applying another cluster to an occupied input is another placement.

* Points use signed floor coordinates, up to 256 per gesture. Polygons use grid corners. Other tools use tile indices and radii of 1–10 floor intervals. Line unions use distance to the nearest segment. Shared vertices select the measured, oriented EDG families used by the composer. Very narrow paths can lose a shoulder at a protected edge. Obstacles can interrupt a stroke.
* Terrain and fill take `material` of `rough`, `packed` or `mixed`. Transition takes rough or packed. Only exposed EDG is paintable. Native roads, water, slabs, occupied supports and buffers remain fixed. Cluster density 1–100 scales a contact target of up to 20 per 100 eligible hexes. Whole groups can overshoot or fall short. Bank, cliff, crop and belt choices still require matching supports and backing.
* Region actions are `lock`, `unlock`, `clear` and `regenerate`. Only eligible generated work is retired. Selection applies to physical supports, including multi-hex neighbours. Ink can overhang. An edited, removed, partially selected or locked assembly reserves its old contacts. Nearby groups can remain intact too. Original prints under generated ground are restored where legal. A small region can legitimately regenerate only ground.
* Keep the landscape ledger and landscapeInput in the project. Region locks protect against composition and brushing. Unlock only removes these temporary locks. Use normal layer locks for direct editing. The paint list allows eligible ground changes. It does not fence object placement. Mark earlier hand-authored ground explicitly with planner lock or keep zones on imported projects. Without provenance the editor cannot identify older intentional EDG choices. Keep group IDs and ownership snapshots unchanged after manual edits.
* Run `node test-brushes.mjs "$KIT" --beds` and `GATE_PROOF="$PRIVATE" node qa_brushes.cjs "$MAPPER_URL"` alongside both inherited suites. ENV_PROOF=1 additionally stores private screenshots and reopened disposable projects in the selected proof directory. Use an empty external directory.
