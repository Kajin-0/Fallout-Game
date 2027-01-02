# LOC03 · General location authoring

Detached Mapper and shared authoring API only. The User reviews the results after P08.
Preserve the signed street, work access, real doors, off-street resting space, companion
and exit grid contracts. Keep old recipes replayable. No production content changes.

## P01 · Comparison freeze

LOC02 09b7f7b7 with a6210f20, installed R03 via runtime_policy, MASTER.DAT
1c7507ef59d90f74b3cf39db68b8be9fc82ba589fce801ea157dd7b917096c85,
CE e97087b (tile.cc floor and connected roof handling, object.cc occupancy).
Use LOC02's native census, independently grouped regional bands and unchanged exterior scorer.
Preserve street clearings and roof boundaries. The three comparisons exercise different
land uses and workers on the same ordinary street and service routes.

| Test | Native floor | Primary deep open % | Regional p10–90 % | Bases |
|---|---|---:|---:|---:|
| Blackpit trade | REDDOWN 0 |55.54|15.39–26.67|3|
| The Hollows row | NEWR2 0 |63.48|22.27–59.40|8|
| Ashford farm | MODMAIN 0 |76.49|15.85–41.17|4|

[Register](../../servants/tools/loc03/register.json) fixes the first 20 ordinary rows
per site in LOC02 register order, including the first film seed. Reuse archived
controls including refusals. Score each candidate once, no replacement. These are
development cases. Target 19/20 first draws, six functional configurations per site,
regional open ground, zero invalid collisions, inaccessible required faces or unapproved
model substitutions. Separate room connectivity from physical partitions and decoration.

## Execution

* P02–03 · Cluster margins around legitimate uses, property edges, setbacks and utility spaces.
* P04–06 · Vary working plans and infrastructure, use registered occupation models and verify pose limits.
* P07 · Exercise the same settings through Builder and CLI, check served game, actors and player actions.
  Pair the frozen primary outward and return street legs, approved art at 10 and 22.
  Use the durable [reservation](../../servants/tools/loc03/slots.cjs) before every benchmark
  launch including failures. Twelve total, one per site/time/build. No pilots or retries.
  Report median paired FPS change against −5%, intervals and host noise. Film separately.
* P08 · Compare evidence, record misses, publish scoped source and hand off for manual review.

## P02–06 · Implementation checkpoint

* P02 adds small clusters outside protected ground. Each new solid must leave
  its remaining walkable neighbours connected. Preserve native contact and sight.
* P03–04 fit setbacks by use and optional working outbuildings by supply,
  frontage, space and seed. Reuse the native parcel, work and delivery proofs.
* P05 keeps powered curb markers separate from fixture art, preserves broken
  poles and adds edge stores, scrub, copses and scree from signed source pieces.
* P06 keeps resting workers on registered rest poses. RoadLocal is an unarmed
  non-sleeping porter. Vault13Female is workwear, VaultFemale is the player.
* Draw freeze e0ed1e7b. The first Blackpit housing refusal revealed a conflict
  between preferred setbacks, required boarding footprints and reserved stock
  yards. Give beds priority over setbacks, keep the compact frontage as an
  alternate placement and reserve a crowded pen before adding optional rooms.
  Retain all original scores. Check the corrected primary separately at its
  registered seed without counting another draw.

## P07 · Qualification

Use [New map](AUTHORING.md#make-a-first-block-without-a-terminal) or call
`generateLocation` in `servants/tools/locations.mjs`. A v2 `study/custom`
uses purpose, profile, time, seed, layout and block conditions. Existing surface
studies and residential towns accept optional `layout` with values `settled`
and `loose`. Omission on old briefs retains the old algorithm. Upper floors
and streets still use the existing travel and clearance checks.

The checked custom example started with a saved empty yard. The proposal,
CLI project and API bytes shared SHA-256
`3cd11fc3ca9a0df15f90737903069bc191c25f5d5c6d0354a598d4f3fd1e3d4b`.
Automation applied, undid and redid the proposal, changed title and spawn,
saved, reopened, entered F5 and returned. This is a functional check. The
User's usability review is pending.

### Single draw per registered seed

| Site | LOC02 / 20 | LOC03 / 20 | Room sets | LOC02 open median | LOC03 min / median / max | In band |
|---|---:|---:|---:|---:|---:|---:|
| Blackpit |16|12|12|55.51%|33.49 / 35.16 / 37.10%|0/12|
| The Hollows |20|15|4|64.10%|43.56 / 49.19 / 51.99%|15/15|
| Ashford |20|20|9|75.78%|28.35 / 31.52 / 34.97%|20/20|

Open ground is the share of walkable exterior cells left after three
six-neighbour erosions. Each median uses its accepted set. Bands are small
descriptive samples. Room sets hash the multiset of program and room edges
including access class on all surface lots. Ignore doors moving on the same
wall, placement, footprint and furnishings. The historical composite measure
also counts underground changes, giving 12, 6 and 9. The strict six-layout
target fails in The Hollows. Some core buildings repeat across both versions.

The 47 accepted projects passed the reopened contacts, work faces and
route checks. Seven stock-yard conflicts and six boarding conflicts refused
construction. The housing correction at 71c6fe04 passed a separate unscored
recovery at 271101. Its trade district remained 31.25% deep open. Do not
extrapolate a new acceptance rate. No score replacement or broad retest.

For a future independent audit use the pinned draw revision, private inputs
and a new private destination. `servants/tools/loc03/draw.mjs` takes a
registered site and an existing output directory. It reserves each request
with exclusive creation. Never reissue an existing case. Its witness decodes
the project, validates credentials, openings, work access and landings and
computes the archived LOC02 measures. Keep all output private.

### Movement

Detached F5, R03, approved art, 1120 × 720, scale 0.527683. The 18-step
outbound and return paths matched in all six pairs. Count movement render
completions from input, excluding unchanged positions. Aggregate each
launch as 1000 times interval count divided by elapsed milliseconds.
No recording during measurement. Each cell has one observation.

| Site | Time | LOC02 FPS | LOC03 FPS | LOC03 p50 / p95 / p99 ms |
|---|---|---:|---:|---:|
| Blackpit |10|60.03|60.05|16.7 / 18.1 / 19.2|
| Blackpit |22|55.90|59.43|16.7 / 19.7 / 24.6|
| The Hollows |10|46.28|59.67|16.6 / 18.2 / 20.6|
| The Hollows |22|55.52|56.58|16.7 / 19.4 / 56.5|
| Ashford |10|57.70|58.97|16.7 / 20.5 / 24.0|
| Ashford |22|59.68|60.03|16.7 / 18.6 / 20.0|

The median paired change was +2.05%, meeting the −5% gate. CPU steal
ranged from 0.21% to 11.70% with the highest reading on the daytime
Hollows control. The candidate had ten intervals over 50 ms on the
Hollows night walk. No interval exceeded 100 ms. Initial F5 readiness
took longer for each candidate. These observations do not establish a
speedup. The cap of twelve is exhausted. There is no repeat run.

## P08 · Decision and evidence limits

Keep the development options experimental. 47/60 first draws compared with
56/60 archived controls misses the 57/60 gate. Only Ashford met all three
site-level design targets. In Blackpit even the denser rock groups leave
excessive open ground. Building count, working-room variety and margin
density are separate measures. On accepted draws the validation covered
3,368 fittings, 1,289 work stations and 6,417 paths. No unresolved
credentials or warnings were reported. Static walkability cannot guarantee
freedom from transient crowding.

Detached F5 used the R03 installation at 09ecee23 and the sources at
09b7f7b7 and 71c6fe04. Each daytime candidate adds a porter conversation,
a doorway, a work face and a return after the matched walk. Duty keys
came from the clinic and garage. The cookstove returned an inspection
message. The return at the farm waited 18 capture frames for the porter.
Each threshold sequence included five concealed samples. Inspect the
moving overlaps in context. Film cadence is 24 fps and independent of
live measurements.

Across the accepted projects there were 47 RoadLocal assignments. The
three filmed candidates drew the restored Idle and Walk actions for the
porter. Hit and Punch loaded but were not exercised in these encounters.
RoadLocal lacks a compatible sleep action. Workers with a cot require a
supported resting pose. The player bank probe does not resolve individual
unarmed cells. No unexpected substitution was detected on these walks.
Action coverage is partial. The sample establishes neither exhaustive
animation coverage nor human usability approval.

Use the [authoring example](AUTHORING.md#make-a-first-block-without-a-terminal)
and the checks below in a source checkout. They run no performance trials.
The reservation test uses its own temporary database with synthetic keys.

```sh
node --test servants/tools/loc03/*.test.* servants/tools/loc02/revision/revision.test.mjs servants/mapper/test_road106.mjs
node servants/mapper/test_shifts.mjs "$(python3 servants/mapper/runtime_policy.py --kit)"
(cd servants/mapper && python3 -m unittest test_location_server)
```

## R01 · Housing and stock access

Keep the 60 requests in the original register. Separate the scored draw
(e0ed1e7b) from the compact frontage and six-lot exclusion already merged
at 40742853. Inspect the refused class and the outbuildings affected by
the exclusion. Use the same native ARVILLAG fence courses, GECKSETL jambs,
bedside stops and service proofs. A limited plot calls for a joint fit
before dressing. An impossible fit must fail atomically with a reason.
Preserve usable original proposals and protect saved layouts on revision.

Check a generic block with the author controls and CLI, then check reopened
work access, sleeping capacity, stock containment, routes and room signatures.
Count one final proposal per registered seed. Compare sets on common successes
as well as the full cohort. Keep the existing open-ground denominator. No
performance tests, release or changes to campaign projects.

### R01 outcome · the User · 2027-01-02

The scored 47/60 above stays frozen. At the 40742853 starting point we
checked all 13 refusals and the nine successful requests with secondary
buildings affected by the six-lot exclusion. One retained proposal and
21 generated controls passed. Reuse the other 38 unchanged cases. The
earlier repair already cleared the refusals. It also suppressed 17 viable
outbuildings across those nine successes.

R01 reserves alternatives for every required pen before it commits
boarding houses. The fit includes the gate, service apron and paving.
Buildings, their return paths, furrows and optional uses must leave a
complete placement. The deterministic search considers the preferred
frontage, the compact frontage and at most two further compact assignments.
The enclosure search has a 32,768 probe limit per fit. A refusal describes
a failed bounded search. It does not prove that every possible plan fails.
Hardware, collision and access errors still stop generation.

Inspect `districts[].priority` for reasons, assignment ranks and stock
options. Declined placements count local conflicts within a proposal.
A compact single-worker berth may have a trade-specific front and a
private bedroom. The planner tests both supported proportions before
using a single sleeping room. `proof.housing` records extra bedside cells,
`proof.pens` records gate traversals and `checks[].stock` reports occupied
cells and keeper routes. The [custom block example](AUTHORING.md#make-a-first-block-without-a-terminal)
uses the same checks for vacant capacity. Keep complete projects for
revision. A saved loc03/v1 town retains the merged construction rules,
including the previous frontage exclusion. A bare brief uses current rules.
Use the original revision for any historical basis mismatch.

| Site | Scored → R01 | Common room sets | R01 total | Deep open min / median / max % | In band |
|---|---|---|---|---|---|
| Blackpit | 12 → 20 | 12 → 12 | 20 | 31.25 / 35.48 / 38.57 | 0/20 |
| The Hollows | 15 → 20 | 4 → 4 | 8 | 43.56 / 49.15 / 51.99 | 20/20 |
| Ashford | 20 → 20 | 9 → 9 | 9 | 28.35 / 31.52 / 34.97 | 20/20 |

One draw per unchanged request on e91f3667. All 47 original accepted
projects matched SHA-256 after normalizing only the generation tag.
Of 120 surface districts, 114 used preferred frontage and six needed
compact placement. No seed changes. The reopened checks covered 900
resident beds, including 720 extra boarding places, 40 occupied pens,
240 gate traversals and 80 keeper legs with stock in place. No unresolved
witnesses or warnings. Four detached F5 samples covered a locked gate,
cattle, working quarters and a vacant workshop block. This small sample
leaves other live behavior and pose coverage unqualified. Blackpit's
open ground remains outside the historical band. No performance runs.

For focused placement checks run
`node --test servants/tools/loc03/reserve.test.mjs servants/tools/loc02/interiors/pen.test.mjs`.
Keep private kit, saved projects and detailed evidence outside Git.

## R02 · Working frontages

Freeze a0f730ca and the 60 saved R01 requests. REDDOWN 0, NEWR2 0 and
MODMAIN 0 are physical precedents for detached fiction. Preserve native
scale and open through routes. In the R01 low, lower-middle and high
Blackpit samples, paving accounts for 1811/3129, 1862/3317 and 1918/3896
deep-open cells. The exterior is much larger than the three-base Redding
sample and the natural contact rate is already higher. Investigate the
connection between the shop, the walk and the service yard. Compare
equivalent player views, exterior erosion, material and contact counts,
legibility and access. Hold the existing functional signatures and use
one registered comparison with no timing runs.

### Street contract

The shared author path uses `loc03/v3` for settled, paved developments.
It reads the plot edges, entrance and delivery axes, printed sidewalk
supports and street arms. The native carriageway stays clear. Short
courses of curb16 can continue an existing walk through compatible earth
to a building. Open yard rails use the registered straight fence members
on their own native phase. Paired rails leave open ends. They cannot
replace the complete gated enclosures required by a stock brief.

A public fixture requires a matching support. REDDOWN carries FIREHY on
curb02 and curb08, MAILBX on curb02 and newspaper boxes on curb16.
NEWR2 carries STOP1 on curb13 and STOP2 on curb14. The commercial use of
a bay, its setback, available frontage, vacancy and stock availability
affect selection. All solid street additions have a visible, editable
object. No new collision-only pins. The planner retains a connected ring
beside each newly occupied cell, reserves shift positions and return
paths, and checks the final walk mesh again. The original street, duty,
building, pen and travel checks remain authoritative.

Inspect `manifest.districts[].frontage` for the named stream seed, new
pavement squares, rails and sidewalk groups with their supports. The
build is finished before play. R01 projects retain the v2 basis for
town revision. Unpaved, loose and classic proposals skip this pass. Use
the [Row lots author example](AUTHORING.md#connect-a-work-yard-to-the-sidewalk)
for a single unstaffed block. Keep the finished project to retain edits.

### R02 measured outcome

Saved R01 projects at a0f730ca compared with f9d63af3 on the same
reviewed R03 installation. All 60 original requests passed without a
seed change. A signal interrupted the last Blackpit request (1939766695)
before it produced a result. Only its reserved bytes were submitted
again. The other 59 completions were retained. These are known draws.

| Surface district | Median deep open | Within regional p10–90 | Distinct functional plans |
| --- | --- | --- | --- |
| Blackpit | 35.48% → 25.12% | 0 → 15 of 20 | 20 → 20 |
| The Hollows | 49.145% → 37.045% | 20 → 20 | 8 → 8 |
| Ashford | 31.52% → 31.52% | 20 → 20 | 9 → 9 |

Three successive six-neighbour erosions use the same walkable exterior
definition. New visible solids change the raw cell count. The independent
regional samples have only 3, 8 and 4 bases. Blackpit still has five high
draws (26.84–28.13%), long unpaved setbacks and heavy natural margins.
Its median largest connected deep area fell from 3,234 to 2,089 cells.
The median like-family fraction across adjacent floor squares rose
from 51.865% to 52.815%. Natural contact density and local neighbour
counts did not change. All 20 Ashford files were identical.

All 1,532 approach legs remained reachable. Twenty-three gained one or
two steps. The housing, pen, duty and travel audits still passed. On
the Blackpit 271101 detached F5 walk, foreground rectangle flags rose
from 292 to 340 of 1,577 simulation samples. This does not measure
opaque pixel loss. Roof reveal flags stayed at seven. The walk reached
the work face and crossed both ways. The paired town and blank project
checks used the same goals with some different intermediate paths.
The blank example also passed apply, undo, redo, an edit, reopen and F5.
No performance trials. Visual acceptance remains with the User.

## R03 · Foreground review

Start with the R02 projects at 4a5893a0. Keep the registered requests,
working approaches, exits, work faces, normal zoom and daytime light.
Use the real F5 draw queue. A rectangle meeting the standing line can
be almost entirely transparent. The screen also misses other walkers.
Measure the player silhouette against the opacity of later draws,
including the live roof and wall masks. Separate head, trunk and
lower body, consecutive obstructions and single-frame changes.

Compare fallout2-ce e97087b object.cc 1442–1467 and 4949–5062 with
tile.cc 854–889. Preserve depth on the far side, the foreground egg,
the committed cell for the side test and the separate roof reveal.
The supplied egg and 2,806 prototype rules match the installed survey
index. Check 3,989 original placements with a rule in REDDOWN, NEWR2
and MODMAIN elevation zero, including three placed overrides in MODMAIN.
Do not infer a screen-space occlusion rate from a wall flag.
