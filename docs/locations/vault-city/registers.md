# Field registers and migration rules
[VC03](README.md) • Source snapshot ad8db852e319862ba71fa9d83e304fd3764a7dbc • CAM01 staged kit

## Downtown

[P10A](p10a.md) supersedes the initial Downtown post proposals on M01. See the district register for live transfers, service times and street links. The original cast and crossing tables remain the source snapshot.

## P05, P04 and P03 overlays

[P05](p05.md) is the active placement delta for new M01 saves. Continue using these source keys for old saves and for the unconverted groups. The short work street does not reclassify a historical container as Connar’s cache.

The [P04 record](p04.md) covers 16 reviewed [source rows](storage.csv) and the extra furniture outside that population. Downtown uses separate P10A dispositions for the occupied open graph. “Verified” covers in-place binding and a staged mouse open, with separate fixture checks for working sides. It makes no claim about human review or future moves.

The original CSVs preserve their source observations. Use [P03](p03.md) for physical destinations and [migration](p03-migration.md) for conditions, original storage constraints and migration holds. Join [cast assignments](p03-cast.csv) to host and placement, [crossings](p03-crossings.csv) to host and exit, [fixtures](p03-fixtures.csv) and [other bindings](p03-objects.csv) to the source host and object ID. The 13 district placements use their own IDs. Two Courtyard trace keys have script aliases. Nothing here marks a move as play-tested.

## How to read the evidence

The tables capture project identifiers and review fields. Blank values mean unresolved. Every row begins open. Review status follows open → proposed → approved → verified, or held with a reason. Record the build, evidence reference and decision in proof. A missing match is a question, not permission to add another object. Keep private source material, media, saves and full coordinates out of Git.

- [Cast](cast.csv) has 91 authored placement rows on 18 records including creatures, alternate states and people bound by district. It excludes special spawns and scripted proxies. Processing and Annex have zero ordinary actor rows. Start the supplement with Toma, Vance (keeper) and every special case found by tracing runtime spawn and entry. Reconcile actual humans at a specific time against identities, never against raw rows.
- [Routes](routes.csv) has 38 directed references. A pair means the named target exit exists and points back to the originating map. It says nothing about guards, reachability, the reverse landing, scripted travel or visual clarity. Compare both ends and include forced and non-grid routes separately.
- [Storage](storage.csv) has 140 survey candidates on six source floors. Use host, source floor and survey key together. The art hint aids lookup only. The 62 deeper Vault rows are reference-only. A match requires equal object ID and prototype on the corresponding bound host. Vault source floor 0 corresponds to campaign medbay even though the campaign elevation differs.

### Reproduce without changing production

1. Record Git SHA, staged edition, overlay versions, camera settings and save schema. Load the matching private kit with [world](../../../servants/mapper/world.mjs) prototypes from the catalog and survey pieces, then [edition](../../../servants/mapper/survey/edition.mjs) with the charter selected by catalog hash and survey bound data.
2. Select the eighteen IDs in [street](street.md). Enumerate actors by placement and script, exits by source and target and compare reverse references. Enumerate physical triggers, district entry effects and separate scripted actors in a second pass. Never assume the first list is exhaustive.
3. For each survey host, read corresponding site maps, select container-marked objects and compare within the correct floor. Identify duplicate, replaced, occluded and unreachable units before proposing use. Check for a second interaction at the same footprint. Preserve manual review fields when refreshing by stable key. Diff orphaned keys instead of dropping them.
4. Check the seven unmatched suffixes individually. Courtyard 74956 and 182032, Downtown 68172, 70328, 89716 and 104140, Council 123288. Identify how each disappeared, what replaced it and whether inventory already exists elsewhere. Inspect visually similar shelves even when the importer found nothing.

## P02 survey overlay

The [survey](p02-survey.md) adds a [room key](p02-rooms.csv), [door key](p02-doors.csv) and [directed crossing crosswalk](p02-crossings.csv) at `ef580e9`. Use the original host and exit to join the routes. Use host, floor 0 and survey suffix to look up storage leads. Keep open fields open until an actual decision. The survey does not change a route, inventory, identity or save.

## P02 and P03 working records

For every building assign a stable project room ID, historical use with evidence, present tenant, story reason, approach, working sides, exits, roof group, restricted face, shift, nighttime behavior and nearest public landmark. Separate closed rooms from inaccessible scenery. Attach an annotated daylight and roof-cutaway view to the private review. Show both candidate opening fits with the same framing. Mark exact entry cells only after access and collision checks.

For every migration add a row with the following fields to the affected pass record. Use separate rows when two old states produce different permissions.

| Field | Required entry |
| --- | --- |
| Source | Old map, room, elevation, binding, stable identity, state predicate and save versions |
| Destination | New room, legal side, facing, nearest validated landing and blocked fallback |
| Events | Entry and exit effects, discovery, crime, time, music, encounter, camera and party |
| Persistence | Item instances, actor health, doors, flags, queues, one-use outcomes and aliases |
| Access | Forward and reverse requirements, bypass, arrest, denied approach and hostilities |
| Verification | Before save, expected state, actual after reload, second reload, rollback result, proof and approval |

### Example that must be resolved before removing the apron

A save beside Vance with no clearance must load on the public side, retain the key and any stored items and be able to walk back to the wash crew. A save behind Vance with authorized access must load inside the secure room. An old save in the conduit must preserve its opening state. Use the same guard identity and existing mortality in all three. A migration that places everyone at the front door fails even if every save loads.

### Retirement rule

Inventory fresh starts, old saves, fast travel, script destinations, return locations, remembered positions, follower paths, map labels, quest text, test fixtures and editor exports. Resolve conflicts before write. Read the old save without touching it, construct a candidate, validate invariants, write separately and reload. Keep an original backup. Repeat the conversion to prove idempotence. If any state lacks a safe destination, preserve the old loader and route. Disable obsolete public entrances only after review. Physical deletion is a separate decision.
