# GEN02 · Location survey and native buildings · 1

P01–P10 only. Preserve the approach, scale, camera room and indoor reveal of the original Fallout 2 locations. Compare the Den, Modoc, Vault City, Redding and Gecko with the encounter perimeter method and GEN01 R03. Separate the actual floor, reachable hexes, camera stops, travel cells and paint. Use native unbound records for complete translation-only roof and wall courses. Only detached copies may receive proposed camera guides or assemblies. No campaign wiring or runtime changes.

Use the original MASTER.DAT, the CE source at e97087b, matching unbound site surveys and local approved reference kit. Keep private inputs, selectors, derived drafts and review images outside Git. Reserve the existing ENV01 holdout families for descriptive checks. Count related foundations once for inference. Certification is a separate engineering census across all eligible sources.

## Rebuild privately

Use Node 22 or newer with ES modules, Python 3.13, NumPy, SciPy and Pillow. Use writable output directories outside the repo. Run in this directory with KIT pointing to the local survey kit, DAT to the supplied archive, PANEL to the audited ENV01 panel.csv, ENCOUNTERS to the private RE02 P04B R02 drafts directory and CITIES to the archived GEN01 P35 R03 cities directory. Check the approved kit inventory and the original reference digests first. The completed review used the MASTER digest beginning 1c7507ef59d90f74. Changes to the donor or installed prototype registry require review.

```sh
node test.mjs
mkdir -p "$OUT/native" "$OUT/metrics"
python ../env01/native.py "$DAT" "$KIT/survey/sites" "$OUT/native"
python geography.py "$DAT" "$OUT/native" "$PANEL" "$OUT/metrics"
node stops.mjs "$KIT" "$ENCOUNTERS" "$CITIES" "$OUT/edge"
node scan.mjs "$KIT" "$OUT/library"
node certify.mjs "$KIT" "$OUT/library"
node test.mjs "$KIT" "$OUT/library" "$OUT/edge"
python tables.py "$OUT/library" "$OUT/edge" "$OUT/metrics"
node cli.mjs list "$OUT/library/manifest.json"
node cli.mjs place "$OUT/library/manifest.json" "$KIT" 80cc36e837a55790 "$OUT/court.json"
```

The architectural path can start at scan.mjs and omit the final edge argument on test.mjs. The CLI creates a new file exclusively. A reviewed result is an ordinary version-one detached project. Keep the manifest and projects private. Open the project with the compatible Mapper survey references, save a copy under its own ID, reopen, F5, walk from outside, operate each intended leaf, confirm the work side and roof reveal, return, reclose and return to Mapper. Check both art paths. A successful JSON check cannot establish the player's view.

## What the census counts

All 155 native files have different bytes. There are 221 stored levels, including two unpainted ENCFITE levels. 155 original surveys cover 219 levels. The extra resettlement study and bound pages do not contribute. Normalize the survey's hyphen to underscore for V13_ORIG and V15_ORIG. MAP names and elevations are primary identifiers. Registry names, header indices and links can disagree. Negative targets remain special records. Never infer a playable district link from a target number alone.

Use [ENV01](../env01/) core, reach, void, roof and backdrop masks. On the native 200 by 200 hex lattice, open3 means all three surrounding rings are in the reachable outdoor set. Six-neighbour components after removing road and curb give open fields. Road ribbons use four-way connected squares on the 100 by 100 tile plane. These are surface proxies. For example the brick approach at Vault City scores zero road hexes. Neither a large field nor a small road count establishes missing access. Keep these proxies separate from the unbound Mapper graph, which can reach backing ground.

The 132 foundation families include 55 with nonempty outdoor samples. Use within-family medians first. In that set the median reachable area was 2,182 hexes and the median open3 fraction was 32.4%. Desert was 80.3% across three families within that stratum. Ruined terrain was 52.0% across two. Family tags can span strata. The six ENV01 holdout families stay separate for descriptive checks. They have already been seen and supply no blind estimate of future fit.

Closed-door components in scan.mjs are potential rooms or exterior spaces. Count links between two distinct interactable components and record ambiguous leaves. Course scope includes one support column to the right and one row above the eave bounds in native U,V. Distances are between projected tile-index rectangles, in tile steps. Median nearest gap was two steps across 570 groups with neighbours. Bounding overlap, shared boundaries and a connected roof do not certify an independent room. A label stem is a material hint. Use tags are proposed reuse based on construction, site and fittings. No occupations or script state were inferred.

## Camera and travel contract

1. Establish storage, populated floor, outdoor play and backing separately. The CE comparison uses tile.cc tileSetBorder and tileSetCenter, object.cc exit and scroll PIDs and the original MAP data. Classic screen limits use a 640 by 480 convention, a player tether during outward scroll and separate blocking objects. The Mapper camera is a reconstruction. Absolute pixel equality with CE is untested.
2. Reserve a readable approach at the walk perimeter. Encounter A, B, D and F cut navigation with pins at screen half-extents 1850 by 815 world units. C uses 2080 by 890. They retain backing. E has a different surveyed stop ring. Across P04B and its first two revisions those floor addresses, pins, scroll markers and perimeter lists agree. R03 uses a slanted 55 by 55 street mask inside a 79 by 79 field. Both unguided systems fall back to per-row walk limits.
3. Keep a local green or world brown registered lip, its actual exit type and reserved reciprocal landing. Traverse only the first legal entered trigger. See [exit grids](../../mapper/EXIT-GRIDS.md). In the encounter trail the apron extends paint. The R03 street also has an explicit dry-floor pointer hit region. Neither extension grants movement. Test both extremes and the bend separately, including denied and occupied landings, click routing, AP, return and hover.
4. Use a distinct view fence. The optional stops.mjs example erodes the intact street rectangle by 312 by 180 Mapper world units on each side in screen space. A six-neighbour rim becomes survey.scroll. These are trial allowances for the studied overscan. Reject existing guides, live sources and exhausted fields. The helper assumes a filled rectangular street with real surrounding terrain. Re-evaluate holes, water, obstacles, irregular edges, actor extensions and new viewport sizes independently. Never infer a universal inset from one street.
5. Probe exterior approaches, registered endpoints, midpoints, diagonal and axis extrema. Count absent floor addresses among 49 by 25 view samples. In originals, restrict extrema to near the reconstructed stop to avoid using remote graph-only corners. Include the actor exception for target visibility. The 0.72 multiplier is a stress simulation. The remaining views use the engine scale law with specified field sizes. Offsets in the tables are Euclidean in coordinates divided by 84 and 32 respectively. The historical arrival distances use hex steps. Counts include repeated probes. A missing sample flags a risk of exposed backing. Inspect actual pixels separately. Compare images and real F5 gates as well.

## Native library v1

Use `catalog` and `place` from cli.mjs. The low-level scanner and qualifier also process rejected donors. A private manifest entry alone is insufficient for approval. The reviewed key, source revision and canonical project digest must agree. Do not make an ID from a seed or treat a second surface registration as another plan.

```js
import {catalog,place} from './cli.mjs'
import {context,pad} from './library.mjs'
const ctx=context(process.env.KIT)
const forms=catalog(process.env.OUT+'/library/manifest.json')
const form=forms.find(d=>d.tier==='closed-fitted' && d.proof.rooms>=2)
const original=pad(ctx,form)
const {root,text,proof}=place(ctx,form,original,[39,40])
```

One complete translated course per empty detached study. Keep the input for undo. A throw must leave it unchanged. No turns, reflection, scaling, new wall joins or populated destinations. Keep the full native floor rectangle and projected wall contacts clear, respect reserved routes and locks, and leave the incoming spawn accessible. Requalify after further edits.

The atlas distinguishes roof masks, wall plans and visual siblings. Plan identity normalizes the set of wall and leaf anchors to its minimum corner. It excludes texture, repeated stacked anchors, furniture and roof registration. The screen tests minimum spans of three tiles, nine roof addresses, four wall records, maximum spans of forty and no foreign eave. Only reviewed records enter the CLI. The 19 R03 forms retain their original build and contact checks. The additional 32 enclosed forms and 48 open structures include ruined wall returns. Open forms have no certified closed compartment. Invisible roof markers in a ruin do not supply a physical roof. No independent underground module passed context review.

Validation requires supported channels on opened and closed leaves, opposing walk links, locked refusal, occupied reclosure refusal, protected pads, exterior routes, connected inner compartments and a reachable covered point. Multi-entry rooms can have another legitimate way out. Both sides of each leaf must be locally reciprocal. The shut graph separates the compartments. An empty shell has no asserted furniture access. A fitted record carries only selected, supported object-local fittings. Shared source stops can belong to multiple pieces. Verify every face override, undo/reset, replay and save hash. Do not shrink contacts. A failed furnishing attempt can yield an explicitly empty shell, with the first failure retained.

## Readiness

Approved for detached placement studies with human visual review. The screen admitted 99 distinct wall plans across 77 roof masks, with 122 door leaves, 112 enclosed components and 210 fittings. Of these plans 25 have multiple rooms and nine have multiple exterior leaves. Inspect return walls, coarse square material boundaries, exposed door leaves during cutaway and any source whose use depends on context. A visual sibling, upper floor, cave lip, perimeter compound or partial canopy stays outside the callable set. Future work would need measured sockets, adjacency contracts, multi-lot collision and working-side tests and fresh held-out locations before combining structures. This version provides no modular construction or runtime generation.

A reviewed `proof.links` entry with `exterior` and `overhead` set to true passed the walk test but intersects the projected eave. Prefer a clear exterior where available. The soft opening over a rear approach can read like standing on a roof. Inspect the view from both sides before choosing a public entrance. Roof occupancy uses the feet. The warning uses the separate shoulder and waist test in the renderer.

## Connected construction

See [the modular studies](modular/README.md) for the separate P11–P15 detached builder, CLI and validation boundaries. The reviewed whole-site registry remains unchanged.
