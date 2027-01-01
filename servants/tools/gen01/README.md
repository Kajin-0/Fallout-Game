# GEN01 · Highway stores · detached study v1
See also [GEN01 P11–22](settlement/README.md) for the native intent adapter, paired terrain experiment and three single-map briefs.


Authorization by the User ends at P10. [Acceptance gates](../env01/GEN01-BRIEF.md) and [location input](brief.json). No release or campaign binding.

P01 exercises the existing survey-aware examples and ordinary CLI separately. P02 freezes a flat, empty highway document and its exact catalog, survey and environment inputs in [evidence.json](evidence.json). The control is a single spur beside the highway. Freeze its export before the three comparison IDs. Allocate through frontage, back lane and divided lots without replacement using ranked topology streams. Compare geography before decoration. Repeat all arms with the listed unseen seeds. No search. Use the original desert and industrial yard holdout families as separate comparators. Treat any unmatched evidence as descriptive.

P03–05 allocate named draws, stage copy-on-write, then prove the empty public lane, branch connections, service faces, party landing and a future plot before construction. P06 checks the recovered KLATRAP ground-floor store envelope with native material, signed supports, open and shut access and cutaway. The comparable is a weathered timber shack with stored fuel and boxes. No copied jobs, actor, stock, still, events or story. P07 uses ENV01 for the arrival apron and local ecology. P08–09 cover invariants, controls, references and actual saved play. P10 records findings for manual review.

## Run from the repository root

Use Node 22 and a fresh private output path. KIT points to the verified installation's kit directory including the unbound survey. Verify the parent inventory and installed overlays per [the P30 contract](../env01/P30.md). No game server is needed for the planner. The tests without KIT cover stream allocation only.

```sh
set -eu
umask 077
: "${KIT:?verified private kit}"
N=servants/tools/gen01
D=$(mktemp -d /tmp/gen01.XXXXXXXX)
node "$N/test.mjs"
node "$N/cli.mjs" "$KIT" "$D/main"
node "$N/cli.mjs" "$KIT" "$D/replay" 270101
for k in control amber ochre slate; do
  cmp "$D/main/$k.json" "$D/replay/$k.json"
done
DEEP=1 node "$N/test.mjs" "$KIT"
for seed in 803173 1953081 27914007; do
  node "$N/cli.mjs" "$KIT" "$D/$seed" "$seed"
done
```

Read index.json first. Each -empty file is a usable bare project. The matching -receipt records the grammar, draws, named stops, stage hashes, source IDs, graph, editing constraints, veto histogram and final SHA-256. The hash covers project.encode including its newline. The -diff lists changed floors, members, invisible pins and reservations against the same seed's control. No-op retries are unnecessary. On a rejected proposal read the reason, retain the -rollback document and stop. A kit hash or immutable control mismatch aborts the batch. Reusing an output directory fails. Generated documents and receipts stay private.

### Programmatic revision

Run this from the repository root after the first example. A new structural ID always starts at the untouched substrate. For an existing stop only soil and dressing are eligible. Earlier hand edits outside the closed schema must stay in their original project.

```sh
export KIT D
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as X from './servants/mapper/project.mjs'
import {kit,program,propose,revise} from './servants/tools/gen01/stop.mjs'
const ctx=kit(process.env.KIT)
const trial=propose(ctx,program(270101,'amber'))
assert(trial.ok,trial.reason)
const folder=process.env.D
const base=X.decode(fs.readFileSync(folder+'/main/amber.json','utf8'),ctx.reg)
const revision=revise(ctx,trial,base,{
  ecology:71,points:[[24,36],[54,36],[54,62],[24,62]]
})
assert(revision.ok,revision.reason)
fs.writeFileSync(folder+'/local.json',X.encode(revision.root,ctx.reg),{flag:'wx',mode:0o600})
console.log(revision.report.sha256,revision.diff.length)
JS
```

Omit points for whole regeneration. Supply finish alone for a cosmetic substitution among free EDG5000–5008 prints. Changing ecology affects eligible terrain and incidental assemblies. It cannot alter the road, shell, receiving stack, pad or anonymous posts. Region vertices use signed floor corners. The region brush owns its local soil pass. Replay local edits in recorded order against the same input and keep the entire project, including landscapeInput, group ownership, prints, underlay and locks. Retain the old snapshot for undo. Recreate the proposal from the same trusted kit and recipe for each reopened project. A receipt is private generation state, never untrusted external input.

## Why these plans differ

* The through route is five tiles wide along V. Approach and return are points on one continuous map. No travel link is created. Two companion cells remain free at arrival. A third occupied cell represents the receiving worker. A single truckload is represented by the supported crate apron, one three-by-three work plot remains empty and fuel and crates mark the receiving side. No actor, script, loot or trade binding is implied.
* Each ID gets independent 32-bit draws from the first four SHA-256 bytes over a JSON tuple of schema, master seed, ID and role. Rank topology draws in the pinned cohort, then vary side, span and setback from lots and architecture. A spur feeds both jobs in the control. A through frontage has two highway mouths. Divided lots send stock across the road. A bypass feeds the back parcel without crossing the store. These are constrained spatial grammars. The fixed road and cabin orientation intentionally repeat. Predeclare new cohorts before using new ranks.
* Stable role IDs, native member IDs and ENV01 assembly IDs are independent of display order. Survey axes are (126, −32) and (84, 64). Door and wall pins move by an integer floor translation. KLATRAP level zero contributes the complete 5 × 7 support selector, 28 roof prints, 34 structural pieces including the moving leaf, 13 adjacent invisible blockers and three static stored items. The door faces positive U. The surrounding street stays in view. Keep the declared silhouette, floor and lattice together. Never copy an ordinary ARCH01 wall into a survey joint based on a compatible-looking rectangle.
* Walking proofs use compiled movement hexes, bidirectional routes under occupancy, actual interaction contacts and a closed, open, occupied, reclosed and locked door. Inside the receiver must cut the roof. Reach through a closed wall, gaining an unexplained edge, changing a channel on another member, losing a face, disturbing a locked print or crossing a protected waypoint rejects the proposal. Incidental scenery can consume a free cell only through an explicit move mask. Added scenery uses the P30 signed groups and road ecology. Disabled travel, clock, actor, household and multi-district behavior remain outside the planner.

## Compatibility audit

| Exercise | Reuse | Limit |
| --- | --- | --- |
| ENV01 test-example and all 43 plans | Signed supports, native planner, soil, stamps, region brush and ownership ledger | The outdoor example alone does not close the store. Its missing adjacent native blockers allow a bypass. |
| ARCH01 trial suite and a snapped trade shell | 357 of 384 plans fit their own ordinary draft, including 96 pump plans. The additional trade sample checks 61 placed objects. | 27 space or access refusals. Native dimensions and joints differ. GEN01 explicitly refuses cross-lattice deployment. |
| Village and CLI | Nine agricultural layouts, occupied entrances and round trips. Ordinary CLI village and validate succeed. | Ordinary catalog validation fails on the survey substrate at its first native floor. Use the combined registry above. No inherited cast or village economy. |
| Districts | Four graph tests exercise the existing authored reciprocal routes and migrations. World movement and project audit work on the detached stop. | No F05 installer, gate state, permission migration, regional crossing or multi-district generation here. |

### Reproduce reference measurements

Use the private original MASTER.DAT, CE source at e97087b and the ENV01 data directory containing coverage.csv, panel.csv, frames.csv and zones. The historical worktree subset defines the ENV01 scoring masks only. Use the [ENV01 dependencies](../env01/qualification/README.md). Never place extracts in a checkout.

```sh
mkdir "$D/old"
git archive c8d3f608fd4bfd8653d7ed5e163c3d4c0da7abc5 servants/mapper servants/data | tar -xf - -C "$D/old"
python3 "$N/reference.py" "$DAT" "$CE_SRC" "$STUDY" "$D/raw"
node "$N/diversity.mjs" "$KIT" "$D/raw" "$D/main" "$D/803173" "$D/1953081" "$D/27914007" >"$D/diversity.jsonl"
node "$N/compare.mjs" "$KIT" "$D/old" "$D/raw" "$D/scores.json" \
  "$D/main" "$D/803173" "$D/1953081" "$D/27914007"
```

The two predeclared holdout families lack P26 cameras. Center the historical desert and works windows on their header starts. Use the actual ENV01 outdoor cores intersected with those windows. First replay the unmodified composer on each donor foundation. Separately transfer each scoring mask by whole tiles to the central (40,50) of the fictional stop. Preserve the full reference and editable-pair denominators. Report a common-editable diagnostic too. This transfer compares different land uses. Its deltas describe context and cannot certify a matched reconstruction. No score feeds generation. Keep undefined or tiny samples open. Repeating seeds does not increase the number of independent sources.

### Manual review

Open a private loopback Mapper at /mapper/?references=1 with a disposable browser profile. Import each ordinary project, save, reload, explicitly reopen the local file, then F5. Repeat with &original=1. Use the receipt's front, receive, inside, receive, bay and initial spawn, operating the door on each pass. Verify the physical approach and threshold, delay to open, sight of the actor, roof fade and return. Test the same highway segment from spawn to turn on each matched live run. Recording cadence is separate. Confirm the landing with occupied cells in the headless test. Do not infer follower AI performance from empty masks. Manual review remains required for geography, the sparse props and identity of the service frontage.

## P10 decision · structural candidates only

The User can inspect four independent saved drafts. Retain supervision. No production use or automatic promotion. On seed 270101 every branch network differed even after excluding the common through route. The service walk from stock to the exterior receiving face spans 11, 14, 32 and 24 movement hexes respectively. The longest walk crosses traffic. That tradeoff is visible in the divided lots. There is no traffic AI in this exercise.

| Plan | Off-trunk route cells | Stock to plot | ENV groups | Additional move cells consumed | Natural contacts / 3948 outdoor hexes | More than four hexes clear |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Control | 24 | 9 | 12 | 2 | 32 | 77.36% |
| Amber | 49 | 7 | 11 | 5 | 32 | 76.80% |
| Ochre | 24 | 6 | 11 | 5 | 32 | 79.20% |
| Slate | 97 | 11 | 5 | 2 | 31 | 89.21% |

The first eight refusals across four seeds were real. At d46407c the divided plot shared one reserved address with stock and an unconstrained shortest path crossed a future roof on each rear layout. Increase the lateral lot separation and exclude the planned building and stock cells while solving the empty routes. Rerunning the exact cohort gave 16 structurally valid candidates including the unchanged control. The secondary seeds were predeclared. Since their failures informed this correction they are regression evidence, not a blind validation. The 12 primary and secondary variants represent only three structural grammar families.

The four primary projects passed individual edits on 3,807 eligible floor or incidental member records and 280 anchor label changes. Each retained an edited member, an erased contact, an overridden floor and a brush lock in whole and local replay. The geometry test rejects missing supports, unreachable receivers, obstructed returns, locked access, work-side obstruction and a closed-door bypass. A brush crossing a group boundary preserves the full assembly. Creative reworking of locked structure is outside the regeneration contract.

The environment gate remains open. On DESERT3 the paired composer gave 15 contacts against 7 on 1,988 core hexes. Full and editable family TVDs were 0.209 and 0.228. On GECKJUNK it gave 2 against 7 on 693 hexes and TVDs of 0.076 and 0.448. Neither met the density and editable targets. Each one-contact difference already represents 14.3% of a reference count. Only 29 editable edges occur in the second sample. No fictional plan met the joint reference gates either. Repetition, light dirt tracks, sparse context, the exposed edge behind the rear lot and apparent roof overlap on the far approach need human judgment.

Both art modes gave the same routes on the four reopened projects with door operations and return. The unrecorded highway comparisons gave pooled losses of +0.93%, −1.70% and −1.24% respectively for Amber, Ochre and Slate. The 3% check holds on this run. With only two paired runs per comparison and a near-60 Hz ceiling, the differences cannot establish an improvement or predict city performance. No campaign state was loaded. An inherited Charter register test still expects the older heading “The floor you get back”. The stop does not depend on that story assertion.
