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
