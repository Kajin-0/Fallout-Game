# GEN01 P11–22 • three detached settlements

**Experimental headless authoring.** The native compatibility path is usable for the supported one-room requests. The terrain transfer gate failed. No campaign installer or editor wiring is provided. See [scope](SCOPE.md), [frozen trial](trial.json), [place briefs](places.json) and [P10](../README.md).

## Run from repository root with Node 22

Use a verified private installation with the signed catalog, calibrated unbound survey pieces, levels and reviewed AR overlays. Point KIT at its kit directory. Keep outputs outside Git. Each invocation creates a new directory. The public-only tests need no art.

```sh
set -eu
umask 077
C=servants/tools/gen01/settlement
node "$C/test.mjs"
node "$C/test-exposure.mjs"
node "$C/test-native.mjs" "$KIT"
for seed in 271101 271102 271103
do
  node "$C/cli.mjs" "$KIT" "$PRIVATE/$seed" "$seed"
done
node "$C/test.mjs" "$KIT" "$PRIVATE"
```

Omit the final test argument to compare independent rebuilds in memory. Add a single final place argument to the CLI after the seed to limit generation to hamlet, mine or caravan. A nonzero exit and refusal record mean that candidate did not qualify. Do not substitute another draw. A successful folder includes the frozen foundation, prior terrain arm, candidate, graph receipt and sparse change list. The baseline uses the same lot geometry, reservation graph, weather, kit, soil seed and full terrain input. Only the opt-in composition model differs. Times exclude initial registry preparation and subsequent audit. Use project.json for an editable draft. Load through a disposable Mapper profile with references enabled. The ordinary catalog alone is incomplete.

## Scope of the compatibility fix

P11 at 4173d00 reproduced the P10 comparison digest in trial.json, a catalog-only load failure at the first survey tile and a closed-door bypass on deletion of invisible contacts. An ordinary ARCH01 print passes its own compact-grid inspection. Its axes do not match the survey draft. Keep both registries and lattice contracts explicit.

P12–13 call architecture.generate on a closed intent schema. The 6 by 6 square, one-room working proposal with sheet cladding is a semantic request. No compact course lengths, contacts or pixels cross the boundary. Destination dimensions come exclusively from the native assembly. Only these defaults from intent(type, seed) are accepted.

| Type | Purpose / entrance | Native ground floor | Eave cells | Unpainted movement pins | Work face |
| --- | --- | --- | ---: | ---: | --- |
| counter | trade / front | MODMAIN | 20 | 13 | table |
| farm | farm / left | GSTFARM | 28 | 9 | locker |
| office | office / left | GECKSETL | 48 | 20 | desk |
| depot | trade / right | KLATRAP | 28 | 13 | stored supplies |

Each source is hash checked. Preserve the full foundation and rear course, original relative offsets and physical flags, one real door, roof group and selected supported fittings. Exclude unrelated fences, inventories, scripts and actors. Quarter turns, multiroom joins, pumps and alternate profiles have no adapter. No walk through an unverified fence or side opening is accepted. These trials have no fence circuit. Only working faces, labor pads and two companion landings are reserved. There is no population simulation or item transfer.

P14 introduces context exposure-v1, opt-in on compose and carried through local regeneration. An exposed interior offers less shelter to tufts than an equal area of fragmented working frontage. Estimate dry fetch from deep free earth minus fringe, wet and cultivated support. Adjust the fixed directional soil prior with observed frequencies at the immediate border, smoothing small samples toward the full substrate. Keep the default renderer, sampler, scorer and existing drafts unchanged. No scene ID or target count enters these functions.

## Terrain trial

P15 uses the P10 scored mask, scales and contact roles. With the same private original DAT, CE source and ENV01 data directory, prepare an empty scratch directory and a detached copy of the historical card code. Use the Python environment documented by ENV01.

```sh
mkdir "$SCRATCH/old"
git archive c8d3f608fd4bfd8653d7ed5e163c3d4c0da7abc5 servants/mapper servants/data | tar -xf - -C "$SCRATCH/old"
python "$C/extract.py" "$DAT" "$CE_SRC" "$ENV01_DATA" "$SCRATCH/raw"
node "$C/terrain.mjs" "$KIT" "$SCRATCH/old" "$SCRATCH/raw" "$SCRATCH/paired"
```

The table shows the first predeclared seed in each family. N is the count of natural contacts, including coincident contacts. F and E are total variation distance on directed U and V floor family pairs for all and editable edges. Columns with arrows show prior to candidate. The trials started at the MAP header entry.

| Family | Core hexes | N original | N | Editable edges | F | E |
| --- | ---: | ---: | --- | ---: | --- | --- |
| DESERT3 | 1988 | 7 | 15 → 7 | 836 | .209 → .141 | .228 → .157 |
| GECKJUNK | 693 | 7 | 2 → 6 | 29 | .076 → .085 | .448 → .483 |
| MODINN | 756 | 17 | 5 → 4 | 222 | .323 → .265 | .514 → .401 |
| VCTYDWTN | 1423 | 37 | 0 → 0 | 0 | 0 → 0 | undefined |
| CAVE3 | 210 | 3 | 6 → 6 | 58 | .305 → .314 | .517 → .500 |
| COAST5 | 237 | 3 | 1 → 1 | 84 | .457 → .457 | .595 → .595 |

The two known failures used 270101 and three unseen draws. Four fresh GEN01 comparison families used only the three unseen draws after freeze f2dd9a0. COAST5 shares the CAVE2 source foundation family. The four fresh families were already in the study inventory. Seed repetitions share masks. No independent-population inference is justified. Across 20 comparisons the new model passed density 4 times, median nearest spacing 4 times and full adjacency 7 times, including three wholly fixed windows. Neither model met editable TVD on any of 17 measurable windows. Zero transferable passes at the unchanged 10% and 0.10 limits. One additional contact changes a seven-contact result by 14.3%. Overdispersion in industrial ground, missing supported plantings on paved ground and the coarse stone-group granularity remain material problems.

## Geography, ownership and safety

P16–20 derive named draws from brief version, place, seed and stage. Sample relief and moisture on both sides of the corridor. The trade, water source and sequence of building uses determine the accessible bank, street width, work court, frontage and branch or return alignment. Public and supply paths are solved in both directions on the bare walk mesh excluding planned volumes and projecting contacts. Approve buildings at actual destination pins before composing terrain. The same jobs recur across seeds. The geography changes, while the axis of the surviving highway and entrance handedness stay fixed. The mine is a surface work camp. No below-ground map or executable economic behavior is present.

```js
import {registry} from './native.mjs'
import {program,frame,bake,verify} from './place.mjs'
import {revise} from './revision.mjs'
const ctx=registry(process.env.KIT)
const r=program('hamlet',271101)
const fixed=frame(ctx,r)
const {root}=bake(ctx,r,fixed)
verify(ctx,r,fixed,root)
const result=revise(ctx,r,root,271201,[[25,24],[58,24],[58,65],[25,65]])
if(!result.ok)throw Error(result.reason)
```

P21 uses the existing ENV ledger and protection audit. Omit the polygon for full reapplication. A revision only rerolls soil and incidental groups. A moved anchor, missing structural member, blocked receiver, invalid destination or changed lane rejects the transaction. Retain the returned previous project. New street layouts start from the immutable base. Do not transplant edits across different structural plans. The supported workflow covers manual paint, brush locks, edited labels and removed group members on these generated projects. Keep other changes in the original draft.

Use the tests above plus the P10, environment, landscape, brush, project, native geometry, ARCH01 and overlay suites. On each primary save, reopen, F5 and walk from the approach to the supply face and through the three doors in both art modes. Observe entrance, reveal, interior contacts, close and return. Compare unrecorded, alternating live runs on a common approach independently of any fixed-time video. Inspect the strip of unplayable backdrop around the perimeter separately. See the private GEN01-P11-P22 handoff for logs, review links, measured timing and residual issues.
