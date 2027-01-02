# A01 character motion tools

[Runtime selection and review checks](../../RUNTIME.md) · Verify the installed baseline, source changes and actual character banks before recording.

This directory contains the adapters, evaluators, renderers and private review application for the A01 branch. The normal game can run without the review application. The executable pack step has a separate private input for two corrected Combat spear pages.

## What is live

* In `male.js`, the planted Vault walk and run use a small additional draw offset in the rear diagonal views. The original stride clock, collision and destination logic own movement. Apply the residual once inside `maleMotion.gait.adjust`. Never add it to a master pose or serialized position.
* In `modules.js`, `drawCast` uses the same suit's ready plate on the final rifle equip key for Metal, Leather and Jacket. The clock still reports equip key 5. The scorpion's `stingPoint31` uses six corrected projected tip heights for particles.
* The private Combat spear overlay is checked against both the repository pages and the registered body. `registered_patch.py` and `pack_view.py` retain the original page addresses. A checkout with no overlay still has the approved pre-A01 spear images.
* `rig_city.py` exposes the existing body binding step and `props.py` lets a study supply a rigid accessory. Ordinary callers retain their original path.
* All additional motion studies and playback sequences are for review. They register no inventory items, attack types, AP costs, handlers or saves.

## Starting point and locks

For an existing actor, select the accepted project state for the particular action. Current Vault Male uses the R16 sculpt with the registered later controls. The original run, fitted fields, R21 weapon work and later fixes have separate provenance. Filenames, raw generations and modification dates do not establish authority.

Keep the approved Vault rest mesh, face, proportions, materials and maps unchanged. Preserve every established face in its approved local space. For new sources use the supplied face. Protected vertices never enter the body weight table, the fit, a corrective or smoothing pass. Attach the protected part by a proper rigid transform. Reject a reflection, scale, changed UV or material, altered protected topology, drift at a posed key or an unproven mapping. Never derive a new face from a sprite. A different historical face is outside the comparison.

## Working sets

The private package supplies the registered inputs and an environment file. Keep masters, game builds, extracted art, sound, review media, caches and evidence outside the checkout. Use a fresh destination for every experiment. The ordinary workflow is as follows.

1. `inventory.py`, `grids.py`, `originals.py` and `aliases.py` record bytes, decoded images, captions, grid boundaries, ambiguity and source correspondence. `catalog.py` binds confirmed blocks to tracks. A heading on a reference strip may be inferred. A missing exposure stays missing.
2. `rigid_source.py`, `project_rig.py`, `body_motion.py` and `native_body.py` load separate rest spaces. The body solver handles skinning. The rigid attachment receives only translation and rotation. `test_project.py` checks seven project registrations.
3. `tracks.py` reads shared controls and per-character overrides. `collect_tracks.py` assembles explicit versioned layers. Revisions select a particular action and preserve all other tracks. Keep creature clips on their own bindings. Check the appropriate contact, transfer, plate and surface probes before baking.
4. `action_bake.py` caches a complete take using its control revision and renderer inputs. An explicit `--keys` list limits the render. Recompute silhouettes, projected joints, intersections and the editorial playback after any pose edit. A good contact result alone cannot certify the performance.
5. `blender_actions.py` creates the controller scene. `viewport_inputs.py` and `viewport_scene.py` build and recheck a separate mesh scene. The controller clock uses one frame per millisecond, with the first key at frame 1. `native_blender.py` exports separate native rigs. Use factory startup and disabled autoexec when opening private copies. Keep terminal carriers and floor effects with their sidecars.
6. `source_panes.py`, `review_bank.py` and `support_panes.py` construct the local inspection set. `comparison_audit.py`, `contact_marks.py` and `landmark_pages.py` measure registered plates or picked joints. `lineup.py` and `reel.py` build the silent comparison media. A missing comparison has no score.

## Repeating a targeted bake

From the dedicated checkout, with the private environment loaded and the registered kit available, the following uses a fresh scratch directory. The campaign's private replay script also verifies the generated receipts and repeats the bake to test cache hits.

```bash
set -euo pipefail
dest=$(mktemp -d "$D/tmp/plate-test.XXXXXXXX")
a01pose 500 "$PY" "$X/action_bake.py" "$D/masters" "$D/masters/reach-v3" \
  "$dest" Vault Leather --keys spear/Drive huntingRifle/Seat
```

The source and registration checks use the same private environment.

```bash
a01pose 120 "$PY" "$X/test_sources.py"
a01pose 240 "$PY" "$X/test_project.py"
```

## Packaging and tests

The packer must receive two distinct private paths, a receipt and a verified overlay. Stage the inspector separately in the playable directory. The loader in `field_build.py` is restricted to file URLs with both opt-in parameters. Normal play does not load motion data. Opening the inspector and choosing Game view supplies the selected actor, key, heading and rate. The comparison copy carries reference images and has no game launcher.

Use the local Chromium executable in `CHROME_BIN` and Playwright in `NODE_PATH`. The scripts launch isolated offline browser contexts. Provide a separate private proof directory to each invocation.

```bash
node "$X/qa_current.cjs" "$play/A01.html" "$proof/standard" standard
node "$X/qa_current.cjs" "$play/A01-Private.html" "$proof/private" private
node "$X/qa_inspector.cjs" "$play" "$proof/desk"
node "$X/qa_field.cjs" "$play/A01.html" "$proof/seat" Jacket huntingRifle/Seat
node "$X/qa_coverage.cjs" "$prior" "$proof/old" 148
node "$X/qa_coverage.cjs" "$play/A01-Private.html" "$proof/new" 148
python3 "$X/compare_coverage.py" "$proof/old/coverage.json" "$proof/new/coverage.json" "$proof/diff.json" 148
```

The full static sweep counts actor images and explicit shadow lookups separately. Its fingerprints detect unexpected raster differences. Use the dedicated gait and socket checks for moving and particle-only changes. The memory readings are sampled Linux proportional set sizes of the isolated browser processes, so they are lower bounds on the true peaks. Project QA remains independent of these checks.

## Registration diagnostics

`socket_audit.py` projects the recorded 3D muzzle and tip positions onto all six registered game views. It checks the actual actor-specific rifle landing and spear-release frame. A flash layer may be partly occluded by armor. Its nearest nontransparent pixel is a separate diagnostic from its socket position.

`idle_height.py` measures median visible height by direction using the existing pixels-per-metre calibration. A reference silhouette may include a baked shadow or a different posture. Treat those results separately from the neutral-mesh and source-integrity checks.

```bash
a01pose 150 "$PY" "$X/socket_audit.py" "$W/servants" "$D/masters" "$proof/sockets"
a01pose 150 "$PY" "$X/idle_height.py" "$review/Inspector" "$proof/idle-height.json"
```

For a private offline release with the same baked bank, test decoded PCM identity by stable cue ID. This compares a pre-change private build, the staged private game, its independently extracted copy and the standard game. Store the resulting cue digests in the private proof directory only. Parallel audio decoding can change map insertion order.

```bash
node "$X/qa_audio_identity.cjs" "$proof/pcm" "$prior" "$play/A01-Private.html" \
  "$unpacked/A01-Private.html" "$play/A01.html"
```

## Approved Vault male unarmed baseline (UM07 P05 R04)

The classic movement bank and game action clock stay unchanged. The R04
bake decouples the rigid skull from the suit on the registered 76-frame
driver. For the actual carrier, evaluate the existing private lower stack
with the requested controls, then again with only the three cervical links
and skull neutral in the upper chest frame. Keep the same shoulder and
lower-body processing for both evaluations.

Put tools/animation and tools/hs01 on PYTHONPATH. Call
`vault_unarmed.bind(rig, centres, rest, rigid_head, red_channel)` once per
registered surface. Call the result with `('Vault', action, p, a, evaluate)`.
The callback takes joint centres and bases and returns corresponding
vertices in metres. Use action None only for offline diagnostic sweeps.
The R16 head mask must include the original inherited collar selection.
Face, hair and jaw remain on the original rigid head. The method transports
a separate rotation field across the blue lip and preserves the carrier at
the shoulder. Extreme contacts can remain on kick, hit and rise.

The private page builder projects full extents at each registered density
without changing ground pins. Use `vault_pages.provision` on a disposable
copy of engine/modules.js with the new six-facing cell index and matching
page sizes. Supply the numbered WebP pages under art and rebuild the stage
inventory. Each cell stores page, x, y, width, height, ground x and y, and
pixels per metre. Verify the M01 launch and the observed player blit.
This optional bank targets the default Vault male player only. Alternate
heads need matching appearance spans. NPC, armed, inventory and other
outfits retain the installed art. The unprovisioned engine requires no
new assets. Source checkout alone cannot reproduce protected models.

Run `python -m unittest test_vault_unarmed test_cervical_pair`. Private
qualification also compares every posed surface with the frozen 881
digests and exercises all 918 registered cells in the player build.

The default binding includes the approved proximal sleeve support and
welded collar treatment after the paired neck calculation. Shoulder support
also runs with a neutral neck. Pass `revision="R03"` to bind to reproduce
the previous approved bake for rollback. A page pack must use a single
revision throughout. Rebuild the complete set with its matching index.
The installed classic runtime clock still selects 153 unarmed keys.
Private verification covers the 881 archived inputs and 238 additional
probes. The diagnostic ranges never become gameplay actions.

Include `test_vault_lift_review` and `test_sleeve_section` in the unarmed
test run. Use the same source materials and lower stack for both revisions.
The carrier and its neutral companion must agree outside the isolated chain.

## VF02 blue issue suit

The production standard for the female claimant in the blue suit is
`vf01-p06-r05`. Preserve the earlier registry for rollback. Keep all private
materials, procedural coefficients, manifests and rendered pages outside Git.

1. Start from the verified cumulative M01 installation with the approved
   environment, sound and earlier claimant updates. Check its inventory,
   aliases and environment overlays. Work in a new sibling and replace changed
   files atomically. Keep the starting installation available.
2. Restore the authorized R05 recovery into private scratch. Verify the whole
   recovery ledger and replay its smoke and reload tests. Load the ledger
   against an independent pin with `vault_female.source`. For each archived
   action compare pose, paired surface and projected coverage in six directions.
   Use `attach` to register decoded, lossless body and shadow crops. Start with
   Survey, Walk and Punch. Idle takes the first Survey exposure.
3. For additional performances, match each sheet 133 strip to its own original
   directions, key count and action mark. Use the private female pose bank,
   shared approved props and `solve` with the initialized R05 stack. Verify
   the separate surfaces and contacts before `authored`. Preserve original
   directional effects for the six destructive deaths as unfinished work.
   Exclude unbound studies. The crowbar selects the club family on this suit.
   Retain the simulation clock and the existing reload and shared class routes.
4. Update only the blue cast in the installed field bank, its selector code,
   page metadata and checksums. Set `issueStandard` only for the complete
   verified registration. Keep the private installer and its base digests
   together. Verify each supported install and the unchanged original.
5. Run `python -m unittest test_vault_female` here and
   `node ../aftermath/test_issue_standard.cjs`. Run the adjacent
   `qa_issue.cjs` with VF02=1 against a cold direct M01 launch. Check the
   actual equipped and unarmed pages, release frames, event traces, transitions,
   map guards and reload. A gallery lookup alone cannot establish gameplay use.
   Repeat after integrating main. Roll back by launching the preserved starting
   installation on the same port with the same profile.

### VF03 motion review and recovery through P11

Keep the VF02 installation and its ledger together. Recreate the comparison
from a verified copy. The only revised registrations are free/Run, free/Kick,
free/Throw and free/Hit1. Survey with its shared rest, Walk, Punch, Use,
Pickup, Dodge and the rear reaction retain their original VF02 takes. No
additional registration, item rule, diagnostic clip or alternate rig is needed.

* Verify sheet 133 against its own directional originals. Use the signed
  offsets from each direction and accumulate per-frame deltas. Remove cyclic
  translation for an in-place review and measure origin alignment separately
  from centered overlap. Keep unobservable joints and ambiguous shadow ink
  explicit. The landmarks in `female_audit.py` describe outlines only.
* Restore the private pose arrays, frozen R05 stack and paired surface proofs.
  Solve both meshes for each key. Compare an independent replay with the pose,
  body, hair and surface digests. Check lengths, ground contact, bends, strain,
  hand clearance and dense non-adjacent crossings at suspect keys. Retain
  measurements separately from render output. Register decoded crops through
  `vault_female.refinement` against the matching VF02 record. Rebuild only
  the affected pages and index in a separate verified installation.
* Supply the measured stride with the Run take. Project the planted sole in
  each direction, keep flight entries empty and restart the tracker at stops.
  Walking uses its own measurements. The Kick mark comes from the female
  strip. Sample on each side of contact using the combat clock. Do not change
  world travel, damage, AP or projectile events to align a presentation.
  Earlier inventories lack these two fields and retain their prior cadence.
* Run `python -m unittest test_female_audit test_vault_female` and the VF02
  checks above. Verify the served page digests, rectangles, entry and exit
  holds, movement and equipped selection. Compare fresh M01 sessions from
  the same initial quicksave with the campaign review guard. Keep live
  footage separate from controlled timing tests. Preserve the signed-off
  environment overlays and test the complete cumulative archive on each
  supported starting inventory before delivery.

### VF03-R01 motion review

Start from the deployed VF03 registry and its verified page ledger. Walk still
uses the same eight poses, two layers, signed pins and support schedule as VF02
at this baseline. The other controls come from VF03. Keep the approved
vf01-p06-r05 recovery immutable. The private revision changes poses for
Walk, Throw, Run and Kick only. This is a review candidate.

1. Verify the ledger and the original six directional headers. Decode the
   previous page with its own evidence. Check both moving and stopped selectors.
2. Replay the approved procedural surface stack on the revised matrices.
   Check both body and hair separately and the combined surface. Use
   `revise_motion` with the deployed registration, candidate evidence,
   private page directory, baseline evidence, independent replay and reference
   headers. Keep support curves, contact key, order and ending intact.
3. Use `female_audit.orientation_step` on proper world rotations. Compare
   plant positions, trajectory and signed silhouettes as well as centered
   silhouettes. Inspect both inseams. For collision tests distinguish same
   region folds, neighboring joint surfaces and distant contacts. Count edge
   crossings separately from affected poses. Inspect the projected positions.
   Retain stepped gameplay keys and label any subframe probes separately.
4. Stage the four pages, index and registry into a new installation. Compare
   the remaining entries exactly, verify the inventory, cold-load the game and
   replay from the same save with the current map guards. Keep the previous
   installation intact for rollback. Private page banks, actor data, captures
   and the cumulative installer stay outside Git.

### VF03-R02 private weight revision

For sheet 133, start from the installed R01 ledger and the approved R05 solver.
Keep both immutable. The private revision has a separate digest and a reversible
sparse weight table. Do not change the R05 tag or bind export.

1. Verify the old atlas bytes, direction rectangles and decoded layers. Replay
   the original poses on the pinned solver and compare body, hair, pose, prop
   when present, and combined surface digests against each original record.
2. Pass the fixed medial mask, pelvis and thigh channels, source digest and
   sorted sparse table to `female_weights.patch`. Check the reverse pass against
   all original bytes. Use `skin_copy` at the native dual quaternion stage and
   retain the later hip, sleeve, neck, garment and independent hair passes.
3. Compare fixed poses first. For the separate free Throw revision retain the
   release hand transform, foot placements, root and action clock. Compare
   parent-relative and world rotations and the original displayed keys. Include
   loop seams and mark diagnostic subframes separately.
4. Bake each modeled take and replay independently. Use `register` with the
   private proof and derivative digest for each take. Rebind the shared rest
   to the first Survey frame. Preserve effect fallbacks, timing and routing.
   Check the installed pages on a fresh load and compare actual dispatch,
   action contacts and final holds against the previous build.
5. A private recovery includes the delta, motion banks, solver pins, page
   records, replay evidence, inventory, cumulative installer and rollback
   tests. Restore into a fresh directory and compare the entire inventory.
   Keep all of these materials outside the repository.

Run `python -m unittest test_female_weights test_vault_female test_female_audit`
from this directory with the animation tool dependencies available.

### VF04 private equipment motion

The annotated `vf03-r02` tag remains the approved control. VF04 changes
the nine equipment families on VaultFemale sheet 133 and the nine-key
unarmed Punch. Keep the private R02 derivative and independently solved R05
hair. Do not substitute a model export for the procedural bake.

1. Verify the protected control inventory, skin delta, bind, solver and prop
   manifests. Replay the original body, hair and prop before fitting a key.
   Use that female strip's six directional sources and signed origins.
2. Fit a single pose against the held class socket and the original elbow
   guide. Bound wrist deviation, share roll with the forearm and keep limb
   lengths fixed. Restore the old arm if the hair guard changes. Evaluate
   the local finger targets with `female_hands.articulate` in the posed
   palm frame. Use the separate thumb branch and taper the motion to zero
   at the wrist. The four fingers share proximal and distal controls.
3. Independently replay each key. Verify both surface digests and the hand
   controls. Keep the shared prop, firing effects and release windows.
   Review occluded hands with local close-ups and distinguish grip contact
   from body intersections. Compare penetration and wrist motion together.
4. Use `female_hands.register` on the paired decoded layers. Run
   `verify_catalog` on the full prior and candidate banks. It checks 75
   armed registrations with 617 keys plus Punch, and equality elsewhere.
   Preserve frame registration, selector order, holds and event routing.
   The equipped run still uses the female free run. Hammer study strips
   have no independent live family. Do not invent an equipped run or reload
   strip. Test per-item dispatch and reload on the installed player.
5. Reopen the cumulative private installation through M01. Check the
   actual page digests, first draw, six headings, stops, free Throw and
   Walk, combat readiness, impact and recovery. Keep controlled combat
   dispatch separate from ordinary player input and guarded map captures.
   Use a fresh destination for installation. Roll back by reopening the
   retained prior installation.

Run `python3 -m unittest test_female_hands test_female_weights` with the
animation tools on the module path. Keep calibrated targets, archives,
clip banks, actor pages, save records and delivery receipts private.

### VF04-R01 armed motion comparison

Use the installed VF04 sheet 133 pages as controls. Keep each class prop
separate from inventory art. For example, the crowbar uses the stick
motion. Keep the VF04 fist, unarmed Run route, Walk, free Throw, approved
weights and independently solved hair. The source headers and the engine
dispatcher use different clocks. Record both, including shots and release.

1. Read the private sheet and all six matching original directions at each
   key. Keep their signed pins and displacement. Distinguish an uncertain
   weapon edge or an occluded hand from a measured landmark. Use
   `female_fit.triangulate` for weighted point estimates. Preserve depth
   from the control when an observation is weak.
2. Fit a single articulated pose and rigid class mount with
   `rigid_jacobian` and `step`. Move joints by rotation about their
   parents. Check the planted feet, elbow guides, wrist, grip axis, stock,
   muzzle and hair before accepting a take. Replay both private surface
   solvers and measure contact again. Keep comparisons of the registered
   and centered outlines. Review failures in all views and preserve
   stronger VF04 takes by whole strip.
3. Recover from the private fit bank, original inputs and selected strip
   list. Regenerate the body, hair, hand response, prop and effects.
   Run `female_fit.register` with an independent replay and
   `verify_armed` with the exact adoption list. Store pages separately
   and replace the private registration atomically in a fresh build.
   Preserve the prior installation for rollback.
4. Check `python3 -m unittest test_female_fit test_female_hands` here.
   Verify the mounted player, cold page digests, six headings, equipment
   aliases, combat and stop routes separately. Keep selector fixtures
   distinct from map footage. Record the coverage and limitations in
   the private handoff.

### VF04-R02 signed landmark review

Use the installed VF04-R01 registration and page digest for each armed
control. Some registrations still select earlier takes. Check that choice
before reading a pose bank. Keep the free actions, fist, scale, shot timing,
class inventory, VF03-R02 weights, R05 hair and projection unchanged.
A separate held-item study is a routing reference only.

Record the original directional pin and travel. Mark the two arms, boots,
head, torso and physical endpoints on the same exposure. Confidence follows
visibility in that view. Reserve a missing value for a hidden joint and
exclude projected effects and shadows from endpoint tracking. Lock those
observations before solving. Check conspicuous cues by eye. A fitted marker
can be biased toward the starting pose whenever the same pose guided its
search. Keep the old contour and line measurements as separate controls.

Use one rigid weapon path and a length-preserving joint chain across all
headings. Evaluate native steps with `female_tracks.motion`, inspect the
directed and folded axis angles, and compare displacement peaks only on
common support. Keep loop probes distinct from cuts. Never shift the clip
to improve the phase score. Revisit contact and clearance on the procedural
surface after changing the grip. Preserve the better strip when a closer
projection would put the weapon through the character.

Recovery requires the private observation and pose banks, active prior
pages, source action metadata, bind inputs and class props. Check their
ledgers, replay the separated surfaces and verify decoded layer pixels.
Use `female_tracks.register` followed by `female_fit.verify_armed`.
Reinstall into an empty directory, verify the complete inventory, then
check cold selections, contacts and release ticks on both SFX installs.
The calibrated bank and cumulative installer stay private. These offline
helpers do not select a runtime actor or load a new weapon overlay.

### Armed wrist and load review for VF04-R03

Keep the approved female body, detached hair, weight revision, free motion
and Punch control fixed. Compare the installed R02 and trial pages against
the same original directional cues and signed anchors. Work in one joint
chain across headings. Evaluate knuckle direction and the palm plane in
the posed hand frame. A wrist joint rotation of zero can leave the visible
hand bent. Use the private bind markers with `female_posture.palm_axes`
and `wrist`. Review both hands around every change of grip. Use
`hand_phase` as an initial cue and inspect the actual fingers and thumb.

Measure load with `lateral` against each of the pelvis and sternum axes.
Also retain the heading-relative component to distinguish translation from
a chest turn. Measure the socket and barrel separately. Check opposing
hands, shaft, sleeves, hair, boot support and original endpoint errors on
the full procedural replay. Inspect native rotation steps with
`angular_steps` and review loops separately from observed selector cuts.
Intermediate surface probes estimate risk between keys.

Rebuild from the private signed observations, pose and finger controls,
approved input ledgers and class meshes. Verify decoded layers and pose,
hair, body, prop and hand hashes on independent replay. Stage only the
selected pages with `female_posture.register` and rerun
`female_fit.verify_armed`. Verify the two installations, cumulative restore,
cold selection and runtime event traces. The public helpers run offline.
No inventory routing or shared item geometry changes are required.

### VF04-R04 armed motion review

Begin with the verified R03 installation and the approved skin and separate hair.
Keep the female unarmed bank and item registry fixed. Compare original, previous
and candidate from the same signed origin at the source clock. Exercise actual
starts, stops, command changes and release timing separately in the player.

Use `female_stride.steps` with measured root advance between samples. Follow
the same heel or ball point during stance and record clearance during swing.
The centroid of a changing set of low vertices can travel during a pivot.
Compare head direction both in the world and relative to the chest. Mark sight
lines inferred from occluded references and preserve held keys.

For the launcher, isolate the anatomical support arm by its bind indices.
Compare installed layers with clay, texture, the joint chain and edge ratios.
Keep the bind edge set fixed across versions. Use `elbow_plane` to distinguish
a change of pole from an ill-conditioned straight reach. Test rotation alone
and grip placement separately. Reject a strain improvement that leaves the
wrist folded or the mount inside the torso. Record remaining intersections
and label between-key probes separately from displayed frames.

Use `female_stride.register` after replay and decode, then verify the
cumulative installation, selectors and rollback. Keep calibration, fit controls,
source sprites, scene data and generated products in private recovery.
