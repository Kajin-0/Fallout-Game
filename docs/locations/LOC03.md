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
