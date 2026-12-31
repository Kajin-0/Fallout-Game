# ENV01 · Compose landscape

See [local brushes and regions](BRUSHES.md) for painting and local regeneration.

This local tool bakes native floor IDs and editable scenery into a detached, spatial, outdoor survey draft at ground level. A seed is an unsigned 32-bit integer. Composition never runs in the game. The five bare layouts supply the buildings, road or shoreline, playable boundary and walk. No seed includes hand-placed dressing.

## Try it

Open the private Mapper with `?references=1` in a separate browser profile. Use **Build → Environment → Landscape → New bare project** and choose **Desert road**. Save any other project before switching. On the new floor open **Landscape** again, choose seed 24 and **Preview**. The route is gold. Keep its rust buffer open. Grey marks fixed or unavailable ground. Brighter green means stronger attraction. White dots show accepted scenery contacts.

Pick a region mode and click a floor tile in the diagram. The preview recomputes. **Bake on this floor** applies the preview in one ordinary transaction. Use Ctrl Z and Ctrl Y, drag a group, Ctrl-drag a member, or detach with Ctrl Shift G. Save, reopen from Local saves and use F5. Compare 77 and 329 on fresh copies. Original paint is accessible with `&original=1`.

The default mask repaints only soil listed in the draft. On an existing detached draft with no mask, opt into **Allow all exposed EDG soil** if appropriate. This authorizes replacement of *existing* unmarked EDG ground. Mark custom tiles **keep** first. Once baked, changed tiles, moved or altered groups, split groups, new objects and cleared group footprints survive reseeding. A member edit freezes the assembly. Painting the identical floor ID leaves no detectable change. Use **keep** to preserve it explicitly. Undo or reopen your saved bare input to discard inherited edits.

## Authoring recipe

Use a registry from the private kit with its survey prototypes loaded. From a module beside studio.mjs run

```js
import {examples,example} from './environment/layouts.mjs'
import {compiler,compose,sources} from './environment/compose.mjs'
import {sourceLevel} from './survey/load.mjs'
import {encode,decode} from './project.mjs'

async function landscape(reg,profile='road',seed=24){
  const site=examples[profile].source
  const ids=[...new Set([...sources,site])]
  const originals=Object.fromEntries(await Promise.all(ids.map(async source=>
    [source,await sourceLevel({source,level:0})])))
  const root=example(reg,profile,originals[site])
  const make=compiler(reg,originals)
  const {map,plan,stats}=compose(root.maps[0],reg,make,{profile,seed})
  const text=encode({...root,maps:[map]},reg)
  return {plan,stats,text,project:decode(text,reg)}
}
```

Supply your detached map in place of the example. The input stays untouched. Cache the compiler only within one registry and evidence set. Use only unbound original levels. The descriptor and layout checks reject changed donors. Avoid publishing encoded projects, source levels, local captures or review builds.

### Constraint units

Place options in `map.landscapeInput` or pass `constraints` alongside profile and seed. Each supplied field replaces that field in the saved options. Omit a field to inherit it. Use the same ordered map, registry, source set and recipe for reproducibility.

| Field | Unit and meaning |
| --- | --- |
| paint, lock, interior | Arrays of signed floor keys such as `"38,51"` in U,V. A tile is never invented outside the floor footprint. Only approved EDG ground can change. |
| zones | Floor key to auto, keep (freeze), clear (exclude props), sparse, grove (increase mass), wear (roughen), back or inside (exclude from play statistics and dressing). These annotations do not change collision. |
| routes | Array of polylines of [col,row] hexes. The planner expands each leg through actual connected cells. All waypoints must be playable outdoors. |
| keep, crossings, work | Arrays of [col,row] hexes. Reserve one hex around anchors and two around working sides. Spawn, exits, residents, doors and usable objects are automatic. |
| sight | Array of endpoint pairs in hexes. Preserve the sight and shot blocker and a one-hex envelope. Tall foreground rectangles also guard the route and working positions. |

The plan separates missing supports, water, roof coverage, interiors, denied and disconnected hexes. Use explicit exclusions where the floor name does not establish an interior. Distances propagate on the supported hex lattice. They are distinct from path lengths. `plan.tiles` carries legal ground, mass and corner masks. `plan.cells` carries classification, distance and clearance. Neither graph is serialized.

### Composition limits

| Profile | Reference and use |
| --- | --- |
| road | DESERT1 and DESERT2 open runs plus a KLATRAP shell. Additional roadside stone and debris can raise local density above open desert. |
| wood | ARGARDEN tree islands. The rear belt needs pinned backing. Usable groves and backing are measured separately. |
| rock | KLATRAP mixed rock and grove groups. The rocky profile emphasizes stones. It is not a model of a mountain interior. |
| yard | GECKSETL working edges. Service props use existing walls and ground access. |
| bank | COAST1 strand. Shore objects need matching water-edge supports. The recipe never synthesizes a waterline. |

Native support and context tests have priority over member budgets. Soil uses shared vertices, broad fields at six floor intervals, finer variation around two to three intervals and signed adjacency choices. Worn lanes and shoulder disturbances bias those choices. Edge prints are empirical and can repeat. Stamps are weighted by mass, route distance and support proximity. A later small-stone pass favors previous features. Independent natural contacts can shift by one hex. Joined structures retain their pins. A failed connectivity or interaction check bisects a batch and drops the offending assembly. An empty result is valid.

The original outdoor panel in ENV01 provides density and spacing references. Rates in compose.mjs are design budgets per hundred core hexes, including utility pieces. They are not fitted probabilities. See [the group evidence](README.md) for the independent 43-group library. Sampling uses the subset applicable to these drafts. Profiles do not invent missing roads, buildings, cliffs, water, NPCs or exits.

### Recheck

Run in servants/mapper with an external private proof directory and a local reference-enabled server.

```sh
node test-landscape.mjs "$KIT"
node validate-landscape.mjs "$KIT" > "$GATE_PROOF/landscapes.jsonl"
node qa_landscape.cjs "$LOCAL_MAPPER_URL"
node test-environment.mjs "$KIT"
node validate-environment.mjs "$KIT" > "$GATE_PROOF/groups.jsonl"
node qa_environment.cjs "$LOCAL_MAPPER_URL"
```

The randomized run uses stream 227421. Ten full seeds per profile and 190 clipped asymmetric windows per profile exercise different routes, masks and no-fit cases. Only full layouts feed the comparative statistics. The core uses reachable outdoor ground before placement, two hex rings inside the margin. Report intentional blocked cells separately. The original MAP panel includes exposed obstacle faces and uses a different boundary reconstruction. Treat cross-layout differences as descriptive. The browser check uses a disposable profile and measures animation callbacks during a live walk. That rate is machine and load dependent.
