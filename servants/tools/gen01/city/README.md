# GEN01 P23–35 | Linked survey drafts

Headless, experimental and detached. Each editable project comprises a street-level receiving court, its source and its works. No actor, quest, travel script, live map, deployment or editor patch. [Scope](SCOPE.md) · [Frozen P22 controls](freeze.json) · [Parent briefs](../settlement/places.json) · [Economies](supply.json) · [Supported forms](forms.json).

[R02 perimeter planning, object bounds and edit transactions](R02.md)

[R01 contracts and additional tests](R01.md) · [Outdoor crossing rule](../../../mapper/EXIT-GRIDS.md)

## From repository root

Use Node 22 and fresh private output directories. KIT is a verified M01 kit with catalog, signed survey registry, unbound original ground maps and approved art. The planning test requires no assets. Supply P22 as the private parent containing the original seed directories. Omit the last argument to compare if only measuring new city pairs.

```sh
set -eu
umask 077
Y=servants/tools/gen01/city
node "$Y/test.mjs"
node "$Y/certify.mjs" "$KIT"
node "$Y/single.mjs" "$KIT" "$PRIVATE/revised"
node "$Y/cli.mjs" "$KIT" "$PRIVATE/final"
node "$Y/compare.mjs" "$PRIVATE/final" "$P22"
node "$Y/test.mjs" "$KIT" "$PRIVATE/final"
```

A bounded individual draw uses `node "$Y/cli.mjs" "$KIT" "$OTHER" mine 271102`. The other briefs are `hamlet` and `caravan`. The default command uses exactly 271101 and 271102. It validates each candidate in memory and renames a private staging directory after successful encoding. An existing target or a refusal sets a nonzero status. Other candidates remain independent. Keep both the logs and any earlier good project. Run in a dedicated folder with one writer.

## Contract

* P23. SHA-256 covers the exact serialized P22 primaries. The previous case still runs via [the settlement CLI](../settlement/README.md). P26 standalone projects use the revised center plan. Linking reserves arrivals and endpoints before the city bake, so the public core keeps its identity while local surface decisions can change.
* P24–25. The manifest names exact donor elevation-zero maps, eaves, wall and fixture contact counts, approved furnishing IDs and exterior door ordinal. Rectangular reservations include the back and right anchor courses even on a stepped roof. Native tile translations preserve prototype and hex phase. Stock admits front or left entrances only. The compiler removes scripting and containers, imports adjacent contact pins, and groups foreground cuts by roof. A door can be used only if its closed interaction faces lie in two components. From the street each opened join must gain a new room with a real roof reveal. Both local paths traverse the leaf. Exercise lock, occupied closure, seven channel changes, reverse closure and the work path with a reserved worker.
* P26. Candidate ground is graded for water and relief. Lot depth, threshold and side determine clearances. A through lane, approach, loading circuit and service side precede ENV01. The third lot can occupy an alley, spur or second frontage. Plantable garden prints stay outside the repaint mask. Travel points avoid garden beds, closed contacts and roofed cells. Two party spaces stay clear at each end. The well face is on the visible side. For a canopy at least three hex pitches wide and three tile rises high, choose a forward arrival along the trunk. Reserve the direct service walk and require both shortest paths to stay in front of its pin. Refuse an unavailable apron. This is a coverage heuristic, so inspect the rendered walk for other occluders.
* P27–32. Independently named streams drive the regional fields, street, history, land use, lots, substrate and weathering. Rank the two ends by water and rock for farming, by exposure for mining or by grade for wagons. Site priority allocates supply and processing to opposite ends. The supply ward is shallower in program and has a larger setback. A second connection serves the processing yard. Each ward has its own lot solution and footprints. The transfer graph is deliberately a three-node chain. Links use stock project exits, distinct landings and two nearby reserved cells. The supply bond checks cash on hand, spends nothing and leaves an unconditional way home. The transfers are discrete. Floors continue along a common V axis with fixed signed highway supports at Split Mile. Within a map every entrance is a working door. Load and return tags express design intent only. There is no economic simulation.
* P33. `generate` expects the same unaltered in-memory scaffold. `test` checks a reopened project against a fresh scaffold. The built-in audit and the ENV01 audit compare directed edges, contacts, floors, protections, exits, supports and paths. The local distance matrix uses shortest walked hex steps between spawn, landmark, crossings and arrivals with all four companion slots occupied. Work paths and internal doors have separate certificates. `passage` is a conservative headless preflight. It refuses an occupied exact arrival. The R01 runtime also refuses occupied exact arrivals on the new strips. The tests run the actual predicate with insufficient and sufficient funds. No fences are requested or imported. Negative controls damage the door graph, masks and joins. No certification of arbitrary fences or dense crowds.
* P34–35. Open each detached copy with references enabled, save, reload and explicitly reopen it. Use F5 at normal zoom. Visit the landmark, use the street door, walk to the fitting and out, close, take each crossing, visit that ward and return to the court. Repeat with original art. Compare fixed-step positions and reveals, and separately sample live requestAnimationFrame intervals for identical walks in the two primary project files. `prior.json` uses the inherited ENV01 soil model on the same architecture. `project.json` uses exposure-v1. This is a soil pairing, separate from the P22 design comparison.

## API from this directory

```js
import {library} from './shell.mjs'
import {graph,scaffold,generate,revise} from './city.mjs'

const ctx=library(process.env.KIT)
const g=graph('caravan',271101)
const frame=scaffold(ctx,g)
const {root,receipt,data}=generate(ctx,g,frame)
const change=revise(ctx,g,root,'center',271102)
if (!change.ok) console.error(change.reason) // change.root is the prior object
```

Use `data` for a fresh project and `receipt` for its chosen lots, vetoes, protected paths and checks. Stable IDs are scoped by district and role. Use `revise` for one district's environment only. Removed or edited members and local tiles remain protected. Other maps must survive byte-equivalent object comparisons. Changes to a structural part, header, exit or reservation cause a refusal. A geographic reroll creates a separate project. It never migrates handwork between different lot plans.

## R01 decision and historical limits

Use R01 for supervised detached drafts. It expands to nineteen courses, nine per project, with multi-cell departures. Use revision 3eb2b8d to reproduce the historical figures below. Keep historical projects immutable.

The six P35 experimental cities had eight forms each, drawn from thirteen certified assemblies. Across the two seeds 23 of 24 corresponding lot origins change. Street turnover is one minus intersection over union of unique undirected consecutive reserved hex edges in local coordinates. It includes shifts, bends and spurs. P35 building selection stayed fixed by role. The three district roles and trunk topology repeat. The mining relief is an outcrop field, the irrigation is well and bed geometry, and most lanes are dirt. The sparse outskirts and large service courts can read as empty. Door and work reach are physical measurements. They do not rule out visual overlap with wide furniture or a detached-looking leaf on a cutaway frame.

Keep the failed P15 transfer gate. Editable terrain adjacency passed 0/17 defined comparisons in that trial. Neither an accessible city nor a replay match certifies original density, spacing or surface fidelity here. Manual review only.

[District edge painting and movement start checks](R03.md) cover the backing beyond each registered road, including outside turns, and the detached F5 audio path.
