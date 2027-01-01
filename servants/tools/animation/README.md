# A01 character motion tools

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
