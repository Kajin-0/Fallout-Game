# Talking head production

Follow this workflow for original dialogue portraits. Read [project direction](../AGENTS.md) and the [continuity gate](../MASTER_PLAN.md) first. For an existing character, start with the last accepted components and resume at the earliest affected stage. Keep the master portrait, source models, textures, renders and private evidence outside public Git.

Read the [mandatory production benchmarks](#mandatory-production-benchmarks) before stage 1 or a revision. Apply their checks at freeze, before full coverage and at delivery.

## Production sequence

| Stage | Work | Evidence before moving on |
| --- | --- | --- |
| 1. Master portrait | Establish identity, expression, hair, costume, room, lighting, framing and intended dialogue angle. | Save the approved image and a brief identifying the story role, closest classic presentation and distinctive features. |
| 2. Anatomical views | Generate bald front, 35°, profile, rear and overhead views. Preserve brows and anatomy. Use relaxed closed lips, diffuse light, fixed scale and orthographic projection where possible. | Label each view and side. Check for mirroring, pose drift, different ages or changed features. |
| 3. Calibration | Align the views to a common head frame and audit shared dimensions before fitting anything. | Save camera transforms, scale, reference marks, disagreement and confidence per view. |
| 4. Head measurements | Mark 60–80 dimensions plus continuous silhouette contours. | Save versioned targets and masks. Mark occluded landmarks as missing. |
| 5. Head construction | Fit a reusable animation-compatible base. FaceFit and MPFB2 are starting tools. Refine in clay for up to three passes. | Review all five clay views, silhouettes and residuals. Freeze the accepted head. |
| 6. Body references | Use the frozen head to anchor front, 35°, profile and rear clothing studies. Add overhead for diagnosis when available. | Confirm head position, collar, shoulder line, back slope and costume construction. |
| 7. Body measurements | Record the 40 garment observations below for a uniform and additional head-to-body relationships. Adapt absent garment features to the costume and explain substitutions. | Freeze view weights and matched cameras before comparing versions. |
| 8. Body construction | Build torso, neck transition, garment shell, collar, sleeves, piping, seams, fasteners and insignia as separable parts. Refine for up to three passes. | Inspect the head junction and clothing in clay, check clearances and freeze the body. |
| 9. Materials | Apply skin, eyes, mouth, fabric, metals and surface detail. Allow up to two passes. | Compare neutral and dialogue light. Check seams, eyes, missing maps and baked shadows. |
| 10. Hair | Derive hairline, recession, crown, direction, density, volume and facial hair from the master and matching hair studies. Build the hair silhouette in 3D. Choose shaped locks, modeled clumps or a strand groom according to the playback test. Allow up to two passes. | Check silhouette first, then clumps, strand variation, brows and flyaways. |
| 11. Qualification | Inspect geometry, silhouette, topology, component versions and appearance. | Report measurements, exclusions, intersections and unresolved issues. |
| 12. Portrait recreation | Match the master camera, room, lighting, pose, framing and grading. Allow one presentation pass. | Compare at actual dialogue size and full resolution. Identify expression differences awaiting rigging. |
| 13. Freeze | Record the accepted components and archive the reproducible scene. | Stop for review before animation unless that work is already authorized. |

## Calibration and fitting

Use a consistent sagittal plane, crown datum, forward axis and scale. Estimate camera pose and projection before changing anatomy. Keep the dramatic master camera separate from measurement cameras. Never stretch individual axes to force agreement. Record model millimeters or normalized head units and any conversion. Generated images do not establish physical scale.

Compare cranial height across front/profile/rear, width across front/rear/top, depth across profile/top, ear and eye elevation, jaw width and neck diameter where visible. For two positive lengths use disagreement = 200 × |a − b| / (a + b) percent. For signed offsets use absolute differences relative to a stable head dimension. Start with high confidence below 2%, ordinary confidence from 2% to under 5%, reduced confidence from 5% through 10%, and investigate or regenerate above 10%. These are provisional thresholds.

| View | Head | Body |
| --- | ---: | ---: |
| Front | 35% | 25% |
| 35° | 20% | 20% |
| Profile | 30% | 40% |
| Rear | 10% | 15% |
| Overhead | 5% | 0% |

Adjust the defaults for documented confidence before optimization and renormalize active weights. Keep overhead diagnostic for the body. Hold reference coordinates, masks, cameras and weights fixed across comparisons. If recalibration is necessary, rescore the baseline too.

Fit all views jointly. Minimize weighted per-view landmark, contour and dimension losses normalized to a common scale, with bounded controls and regularization for anatomy, smoothness and topology. Report mean absolute error (MAE) separately. Average absolute residuals within each view, then sum the view means times their weights. For silhouette intersection over union (IoU), divide overlapping mask area by union area on the same visible crop. Exclude hair from bald-head comparisons. Fit residuals measure agreement with the supplied targets. Record visual likeness independently.

## Measurement and refinement plan

**Head.** A 78-mark starting allocation uses cranium 10, brow and forehead 7, eyes and sockets 12, nose 9, cheeks and temples 6, lips and mouth 10, jaw and chin 9, ears 8 and neck 7. Preserve vertex order, UVs, eyelid and lip loops, eye centers, mouth interior, teeth, tongue, jaw pivot and neck attachment where available. Flag missing structures before rigging. Test transfer before declaring any character the universal template.

1. Fit skull, principal proportions and silhouettes.
2. Fit sockets, ears, nose, lips, jaw and intermediate curvature in 35° view.
3. Add individual asymmetry, aging and folds on reversible layers. Protect the accepted likeness.

**Uniform.** Halvorsen's 40 observations use depth toward the nose, horizontal offset to image right and drop down from the crown. Trace trim centerlines. The sample stations below are model mm for this character. Scale stations for another character and document them.

| View | Count | Observations |
| --- | ---: | --- |
| Profile | 16 | Depth and drop of front and back ends of both collar rims (8), front piping root (2), back and chest depths at 289.5 drop (2), depth and drop of sleeve junction and arch guide (4). |
| Front | 9 | Both collar spans, both center rim drops, piping junction span and root drop, placket width, shoulder drops at 121.5 and 146.5 left. |
| 35° | 10 | Left and right offsets at both collar rims (4), placket top offset and drop (2), placket base drop (1), near piping junction offset and drop (2), near shoulder drop at 129 left. |
| Rear | 5 | Nape rim and base drops, rear piping span, shoulder drops at 121.5 and 146.5 left. |

Also check head/shoulder width ratio, head-to-torso center offset, chin clearance, ear-to-shoulder height, neck insertion, sternum relative to chin, occiput relative to back, shoulder slope, torso inclination and collar clearance. Mark cropped widths unobservable. Keep these checks separate from the 40-row series.

1. Fit torso volume, head placement and shoulder slope.
2. Resolve collar, neck junction, back and garment silhouette. Keep approved facial anatomy locked.
3. Refine seams, piping and accessories. Check intersections again after subdivision and displacement.

**Surface.** First treat skin, eyes and lips, then clothing and accessories. Suggested master sizes are 8K for facial albedo and displacement, 4K for roughness and clothing, 2K for eyes and accessories. Use source detail and dialogue size to choose final maps. Separate pigmentation, roughness, normals, displacement, scattering and specular response. Avoid lighting baked into albedo.

## Acceptance and handoff

Provisional review targets are head MAE ≤2.5 model mm, body MAE ≤4 model mm and major silhouette IoU ≥95% with compatible references. Require manual likeness review. Inspect for unintended intersections, eye penetration, UV seams and missing materials. Check topology before animation. Static clearance alone cannot establish motion clearance.

Pass budgets are ceilings. Stop when accepted, when further changes harm approved features, or when inconsistent evidence dominates. Follow the project's two-attempt or 20-minute limit on unproductive minor polish. Two consecutive gains below 3% without a visible benefit also end refinement. At the cap, report residual defects and preserve the best version. Flag critical anatomy or rigging failures separately.

Archive the master, references, camera settings, masks, measurements, weights, scripts, parameter files, scene, materials and component versions privately. Deliver matched reference / accepted / candidate boards for all five angles, close-ups and per-row target, baseline, candidate, absolute errors and change. Include renders at dialogue size when available. Label studies separately from in-game verification. Record what changed, what stayed fixed, untested items and the next authorized step.

**Halvorsen precedent.** Use the V11.1 face, chin and neck with V11.2 shoulders and Council uniform. The V11.2 chin and neck sculpt was rejected despite improved garment measurements. Keep future changes to the chin, nape and clothing independently reversible. Preserve both parents and compare evaluated meshes before adopting a combined scene.

## Mandatory production benchmarks

Use **Councilor Halvorsen V11.3 / R07** and **Dottie V2 / R05** together on every new speaker and revision. Review both at normal speed in the dialogue aperture. Use their production methods to reproduce what works while preserving the new speaker’s identity. Latch is useful for seated poses, grips and texture repairs. He is a secondary reference. Do not copy a flat torso into a new talking head.

The comparison below comes from the private fit, animation, rendering and playback sources and decoded review media. Keep those sources private. The two reference routes are alternatives for rendering. Every route follows stages 1–19, with the existing rules for accepted work, revisions and scope.

### Technical comparison

| Decision | Halvorsen | Dottie | Required practice |
| --- | --- | --- | --- |
| Identity | The low view emphasizes a broad chin, controlled mouth and measured gaze. V11.3 removed the V11.2 submental sculpt while retaining the better uniform. | The master supplies the facial asymmetry, weathered surface, eye sockets, copper roll and expression. The neutral sheet interprets the master. | Record the features that make the speaker recognizable. Compare neutral and expressive poses. Reject face drift even when a garment or contour metric improves. |
| Fit and scale | Separate the accepted head from the shoulder yoke, facing, rolled edge and braid. V11.3 tests their intersections against the evaluated head. | Reindex an MPFB base, calibrate view angles, offsets and scale, then fit smooth displacements to contours. The original study recorded 75 silhouette observations and 15 approximate readings separately. | Follow the earlier measurement tables. Label inferred depth, scale assumptions and noisy readings. Rescore both versions after any camera change. Keep head and costume independently reversible. |
| Body and attachment | A neck pivot and rib-cage control move the head over a modeled collar and shoulders. | A shaped jacket, sleeves, gasket and rolled collar use tailored cross sections. Neck weights blend through the face mesh. Breathing offsets the body while the shelf stays fixed. The goggles rest on the collar. | Model the head, neck, shoulders, visible torso and clothing in 3D. Show a neutral clay turn and moving shoulder, jaw, collar and prop contacts. Keep the room separate. Check that a turn reveals plausible side surfaces and that stationary scenery stays still. |
| Surface and hair | Preserve the face-to-neck transition and the hairline under the chamber light. The stabilization script tracks depth and pose to filter a masked region across neighboring frames. | Project the portrait onto the fitted surface. Repair texture near openings, supply the back of the cranium and separate neck UVs. Use shaped hair masses, comb lines and modeled accessories. | Check projected UV stretch, exposed sides, background bleed and doubled shadows at pose extremes. Start with hair volume and directional detail. Add strands only where visible. Test shimmer in motion and ghosting around lids and lips before applying filtering. |
| Speech and eyes | R02 and R04 supply lid follow, gaze, jaw hinge and oral articulation. R07 audits phone timing against the earlier performance. | Paired lip rims share a contact curve. Recessed lining closes mouth corners. Phone cues drive opening, rounding and tongue motion. Audio level modulates opening. | Coordinate jaw, lips, teeth, gums, tongue, cheeks and eyes. Test bilabial closure, lower-lip contact on F/V, open vowels and pauses. Inspect the visible mouth as well as control values. |
| Acting | Per-line beats specify pitch, roll, yaw, expression and gaze. A glance toward security can precede the order. | Per-take blink times, glances, brow offsets and smile changes combine with breath. A glance leads the head turn by about 130 ms. Controls ease back to neutral. | Direct the thought change and listener for each take. Use speaker-specific timing. Check the transition in both directions and reject repetitive head bobbing or identical blink schedules. |
| Rendering | Blender Cycles, three samples, persistent scene data, approximately 248 × 296 moving pixels in the 624 × 320 shot. The camera and room remain locked. | Deform 3D vertices, project them in perspective and shade textured triangles using normals and a depth buffer. Render into the 1248 × 640 room, then area-downsample to 624 × 320. | Choose by visible result and measured cost. Maintain an editable scene and the exact scripts, atlas, controls and renderer used for delivery. Check parity if the editable scene uses a different renderer. |
| Coverage | 13 spoken dialogue clips, one separate ambient bark and a 240-frame idle. | Five spoken clips and a 241-frame idle with the collar goggles. | Both verified sets use 624 × 320 at 24 fps. Derive coverage from the current script. Keep stage directions silent, barks separate and the original voice locked. Test actual playback and unknown text. |

### Reproduction notes

Private source locations are relative to each character’s production archive. For Halvorsen inspect `v113/build.py` and `verify.py`, then `rig07/bench.py`, `render.py`, `idle.py`, `beats.py`, `audit.py` and `stabilize.py`. The R07 rig reuses R06 controls. For Dottie inspect the V2 fit and body studies, then `r05/model.py`, `draw.cpp`, `act.py`, `qc.py` and `produce.sh`. The R05 movie path uses the compiled rasterizer. The sample count in `blend.py` describes the companion Blender scene. Do not infer movie settings from it.

For new speakers try Dottie’s route first when a projected atlas holds up through the required angles. Use Halvorsen’s route when lighting, silhouette or contact needs scene rendering. With a crop, bound all intended poses including shoulder movement, hair and accessories. Check the alpha edges and moving shadows. The historical crops, camera values, sample counts and gestures belong to those particular shots. Adapt them to the new shot.

### Required checks before and during coverage

1. **At freeze**, record the approved component versions and hashes, camera, control rig, material sources, projection and render path. Show the head and clothed torso in clay and textured views. Verify depth under a turn and a breath. A projected texture is valid on moving geometry. A stationary room plate may contain scenery only. Reuse unchanged evidence from accepted versions.
2. **Before stage 17**, screen a short hold, one representative recorded line and the return to listening. Include a blink, glance, head turn, shoulder motion and challenging mouth contacts. Use an additional excerpt if needed. Compare the approved master, both reference characters and the candidate at the actual 624 × 320, 24 fps playback size. Check the same shot inside the hardware frame. Lightweight previews may use fewer samples or frames. Always check brief closures on the full timing track.
3. **Measure the candidate.** Record machine, renderer, effective crop, samples or raster scale, frame count, cold start, elapsed render and encode times, sustained seconds per frame and bytes per second. Estimate remaining wall time from unique missing frames times measured seconds per frame plus startup, encoding and validation. Include idle once. Estimate storage for intermediates and delivery. Record assumptions and available space. Never infer speed from sample counts alone.
4. **Decide once.** Save a short comparison showing which defects are visible at playback size and which setting fixes them. Isolate geometry, UVs, timing, sampling and compression before changing settings. Retain the cheapest passing route. A larger master, dense groom or high-sample batch needs an observable gain and an estimate within the authorized budget. Apply the existing pass limits. When quality passes, finish coverage. When blocked, preserve the best version and identify the failed check.
5. **Verify the delivered frames.** Step through P/B/M closures and F/V contact. Dottie’s ID pass tested two samples per bilabial event, with no exposed tooth pixels in 52 observations. Halvorsen’s audit checks duration, finite controls and contact timing. Pair these checks with the actual decoded frames. Test blinks, pupils, neck and collar clearance, stable hair shading, clipped silhouettes and two idle wraps. Inspect the first and last frames of each batch for lighting or material failures.
6. **Checkpoint each line.** Use durable private storage for unattended work. Confirm the runner survives disconnection. Save the source hash, node, exact text, take hash, frame range, render settings, final checksum, validation and rollback location. Verify each clip decodes, has the expected frame count and has no unintended audio offset. On restart reuse verified ranges and rerender only missing or failed work. Keep private clips and masters out of Git.
7. **Release only after the existing integration checks.** Verify all reachable routes, replay, mute, exit, interruption, text fallback, listening and save reload. Record the pack hashes and tested commit. Report standalone review, source merge and playable verification separately. Never add an encounter or rewrite a line to make an asset easier to test.

<a id="halvorsen-as-the-gold-standard"></a>

## Accepted reference versions

Use the [mandatory comparison](#mandatory-production-benchmarks) with these component locks. For Dottie, keep the V2 calibrated head and garment studies as the fitting record. R05 is the delivery reference for the fitted jacket and collar goggles, projected detail, performance controls, five takes and listening loop. See [Gecko playback](#broken-hills-and-gecko) for the pack and test entry points.

### Halvorsen

Use Halvorsen alongside Dottie to judge recognizability, acting, voice continuity, scene composition and game behavior. Give each speaker a distinct posture, tempo, eye line and emotional range. A frightened witness might hold still through a threat and exhale afterward. Halvorsen can instead cut his eyes toward security and deliver the order with one small chin drop.

| Layer | Accepted reference | What to preserve |
| --- | --- | --- |
| Model | V11.3 | V11.1 face, chin and neck plus V11.2 shoulders and uniform. |
| Idle and speech rig | R02 and R04 | Breathing, eyelid contact, living gaze, jaw hinge and articulated mouth interior. |
| Shot | R05 | Locked Council Chamber composition, low camera, skylight and warm practicals. |
| Playable dialogue | R07 | Upscaled hardware frame, dynamic text, 13 dialogue performances and one ambient line. |

R07 is the accepted acting reference. Use its line-specific gaze, expression, head motion and contact timing, with the silent listening loop after speech. Retain R06 for regression comparisons. Record subsequent approvals by component so a new performance never silently replaces the approved model, voice or shot.

## Animation and dialogue production

| Stage | Work | Review evidence |
| --- | --- | --- |
| 14. Idle (R01–02) | Parent eyes, teeth, hair and accessories to the correct moving parts. Rig eyelid follow, brows, forehead, chest and a neck pivot. | Show a long silent hold and a loop boundary. Check closed lids, eye convergence, hair shimmer, collar clearance and drift. |
| 15. Speech test (R03–04) | Choose one representative line. Establish voice, jaw hinge, lip seals, cheeks, gum line, tongue contacts and expression. | Review at normal speed with sound, then step through closures, pauses and transitions. Save the approved voice settings and take. |
| 16. Dialogue shot (R05) | Recreate the master framing around the speaking rig. Separate the room plate, portrait, hardware frame and live UI. | Compare alongside the master and inside the game aperture. Check headroom at motion extremes and readable choices at different viewport sizes. |
| 17. Coverage (R06) | Pass the [speech and cost checks](#required-checks-before-and-during-coverage) first. Inventory greetings, branches, quest overrides, asides and ambient lines. Finish all distinct takes and verify the exact text mapping. | Produce a chaptered reel and line inventory. Exercise every route, including unknown text. |
| 18. Acting revision (R07) | Revise only weak beats. Keep accepted timing, voice and camera fixed for an animation comparison. | Show synchronized accepted and candidate views with one audio track, matching crops and chapter markers. Also supply the full shot. |
| 19. Integration | After approval, package the selected clips and test the private playable build. | Record the revision, asset checksums, route coverage, playback tests and rollback version. |

These are production stages, not required revision counts. Reuse approved work and skip redundant passes.

### Direct a line

1. Record a stable ID, trigger, visible text, spoken transcript, silent directions, listener, intent, turning word, recovery, audio take and frame count. Preserve punctuation and interrupted words. Distinguish contextual prefixes and stage directions from voiced text.
2. Lock the final mix before alignment. Decode the shipped audio and check onset, stressed vowels and final release against it. Split difficult phrases at real pauses and inspect partial words by ear. Keep word and phone times, energy envelopes and frame-indexed controls with the scene.
3. Anticipate rounding and jaw openings slightly. Seal P/B/M, bring the lower lip to upper teeth for F/V and keep tongue contact inside the mouth. Use energy to shape vowels within each phoneme. Relax through silence. At 24 fps one frame is 41.7 ms. Inspect the neighboring frames as well as the target.
4. Mark where the speaker changes intention. Let the eyes find the listener before the head follows. Combine asymmetric brows, eyelids, cheek tension and small neck rotations. Leave room for stillness. Avoid a repeating nod or blink schedule across lines.
5. Review the rendered face with the sound muted to check intent, then with sound for timing. Check for sliding hair, double edges, teeth through lips and frozen pauses. Stabilize only the affected region in head coordinates. Never mix samples across cuts. Report seal hits and timing outliers as control diagnostics alongside visible defects.

### Halvorsen implementation reference

The Council Chamber camera uses a 63 mm lens on a 36 mm sensor looking up about 9.8°. The 624 × 320 portrait plays at 24 fps with H.264 video and 48 kHz mono AAC. Its aperture is (300, 46, 944, 484) in the 1536 × 1170 layout. Keep the moving portrait behind the hardware and draw dialogue, choices, money and interaction states live.

Keep the private R07 asset directory outside Git. It contains `frame.webp`, `lit.png`, `lines.json` with `id`, `text` and `file` per dialogue entry, the referenced videos and the separate `bark.mp4`. The map bark plays as audio without opening dialogue. For another speaker, use a separate manifest and routing. If text has no matching take, retain readable dialogue without playing the wrong line.

For the accepted Halvorsen build, set `HALVORSEN_R06_DIR` to that directory, `GATE_PYTHON` to the Pillow environment and `out` to a private HTML output path. Configure Playwright and Chromium for the QA runner. From the repo root run

```sh
node servants/tools/pack_singlefile.cjs --private-only "$out"
node servants/tools/qa_halvorsen_r06.cjs "$out"
```

Check all three greetings, seven follow-ups, three district interactions and the ambient bark. Exercise scrolling, mute, replay, Review, exit and travel. Check that switching speakers stops stale media, other NPCs retain their own dialogue and the Skilldex still works. A review video alone cannot verify these behaviors.

### Dialogue playback and listening

Follow the [Fallout 2 manual](https://cdn.akamai.steamstatic.com/steam/apps/38410/manuals/Fallout2_manual_EN.pdf#page=67) sections on Chatting and Extended Dialogue. Route conversations with replies through the shared dialogue layout. A speaker without a head gets a crop of the world plate and current actor layer. Include the correct moving-layer offset on large maps. Leave ambient lines in the world. Keep the green reply hover. Keep the hardware artwork unchanged on hover. Route Barter through an existing eligible trade choice so stock, opening hours and quest conditions still apply.

Keep the score silent from entry into a talking-head conversation until exit, including the time spent choosing a reply. Route zone tracks, the base track and procedural score through the same music gain. Keep effects and speech independent. Preserve global mute and restore the music level on exit. Check switching to a regular NPC, travel, replay and Escape.

Pack a silent, closed-mouth `idle.mp4` next to the speech files. Match the neutral endpoints, shot, lighting and frame rate. Check the speech-to-idle transition and two loop boundaries. Halvorsen's 240-frame idle at 24 fps includes three blinks, eye motion and breathing. Legacy packs can still use a still image if no idle is supplied.

The approved R07 build uses `HALVORSEN_R06_DIR=$HOME/artifacts/Fallout-Game/halvorsen-base/fit/rig07/review`. The variable describes the compatible manifest format. The Python mapper server also recognizes a private copy of the blank hardware frame at `servants/art/dialogue-private.webp`. Keep it out of Git. Without private art, the shared layout falls back to text labels and a plain backing.

### Broken Hills and Gecko

Latch R08 plays only on the resolved Broken Hills charter lines after water and relief, then on his own tool room reply. Keep the freight stop free of a scout. Leave the seven studio takes intact. Only Unity matches the current script. The riddle, berth and road performances use the same R08 rig and voice with the live wording. The filing, berth costs, whistle and tool keeper remain text.

Run `python3 servants/tools/install_latch.py "$HOME/artifacts/Fallout-Game/latch" "$GAME"` for the private Frontier build. The installer verifies the four clips and silent 241-frame loop. Keep the old studio pack separate. Run `node --test servants/mapper/test_latch.mjs servants/mapper/test_return_pipe.mjs` for speaker and progression checks.

Dottie R05 uses `g-dottie` in Gecko. Keep her collar goggles, five original voice takes and 241-frame silent listening loop together. Set `DOTTIE_R05_DIR` to the directory containing `frame.webp` and `review/` or use the standard Halvorsen R07 path above to detect the sibling `dottie-v2/r05` folder. The Frontier source server uses the ignored pack in `servants/art/dottie-private` with the shared hardware frame. Run `qa_dottie.cjs` against that server for playback checks.

### Buzzer R04 · Vault 26 and Final Delivery

Use T-09 as the mechanical performance and speed reference. Reuse the fitted rigid meshes and their pivots. Rasterize the exported triangles with the existing room plate, animate shutters, independent iris and lens controls, mailbox flag axle, cap, letter clamp and speaker louvers. Drive the grille from measured speech energy. Check movement and synchronized mechanical effects against the 72-second R04 listening loop at 624 × 320 and 24 fps. Keep the loop subject to mute, stop it during speech, and resume it at the end of a take.

The live courier has four dedicated clips. Match exact resolved lines only on letters-sender and porch-hook. Preserve the collection box, return address, ordinary berth, one-day follow and all three outcomes. Leave the letter itself and all narration unspoken. Check test_buzzer.mjs, test_people.mjs and test_march.mjs.

Run `python3 servants/tools/install_buzzer.py "$BUZZER_ROOT" "$GAME"` on a private staging copy before checksums. The inputs are r04/frame.webp, r04/review/{lit.png,idle.mp4} and live/delivery/{collect,name,return,letter}.mp4. Keep the scripted media in courier-private. Remove it and regenerate checksums to roll back to ordinary dialogue. All ten earlier demo lines and the diagnostic stay in the separate studio preview.

Set `BUZZER_R04_DIR=$HOME/artifacts/Fallout-Game/buzzer/r04` explicitly for private pack tests. The default build skips this pack. Run `node servants/tools/qa_private_pack.cjs` to compare the eleven clips and listening loop against the originals. The 72-second listening loop includes mechanical effects. Only packs with `idleSound` enabled play loop audio, subject to global mute.

For the source preview, use the ignored `servants/art/buzzer-private/` files and shared private frame. Start the Frontier server with `BUZZER_R04_PREVIEW=1` and run `qa_buzzer.cjs` like the other district tests. It calls the portrait renderer directly without adding an actor or recording a quest choice.

### Lenora Haskell R05

Use the five approved R05 takes and their silent listening loop. For a private staged mapper game run
`python3 servants/tools/install_lenora.py "$LENORA_R05_DIR" "$GAME"`
before hashing the package, with FFmpeg on PATH and launchers built from the current portable/main.go.
The source directory contains coverage.csv, evidence/script/lines.json, hardware.webp, SHA256SUMS, idle.mp4 and clips/.
Keep this media outside Git. Remove the lenora-private directory and refresh checksums to roll back to ordinary field dialogue.

Match the quoted utterance on the resolved object and node. The AIR timer and dispatch notices remain silent.
The five strings are tested in test_lenora.mjs. A changed line needs a new matching take.
The in-game speech rate is 1.05 with linked pitch to partially compensate for the slower recording clock.
Listening plays at normal speed. Confirm mute, replay and the transition to listening on each clip.
