# Last Draw · Character production plan

**Start with the stance.** The raw courier still stands too narrowly. Fit it to the supplied [full-height portrait](../dist/art/T-51b.webp) before making more animation. Then put both suits on the same moving body and check whether the shoulders, knees and feet stay convincingly attached. The runtime can stay 2D.

## What the original developers documented

[Leonard Boyarsky and Tim Cain](https://www.shacknews.com/article/114982/world-on-fire-the-oral-history-of-fallout-and-fallout-2) describe building the original game around 2D sprites made with 3D tools. [Jason Taylor](https://fallout.fandom.com/wiki/Fallout_at_25_Fallout_Wiki_roundtable#Jason_Taylor) describes a second production stage. His tool Framer ingested rendered GIFs, let artists tune alignment and speed, then wrote the game files. These accounts support prerendering. They leave open how many skeletons the artists used and which characters shared keyframes.

The [Fallout 2 editor guide](https://www.scribd.com/document/322623187/Fallout-Editor-Guide-Official) describes querying an animation's action frame. The [FRM format](https://github.com/rotators/fallout2-docs/blob/master/content/pages/frm.md) stores fps, an action marker, frame count, six base offsets and signed per-frame displacements. The supplied contact sheets establish the poses and their order. They omit those timing and alignment fields.

The following observations come from **Fallout 2 Community Edition**, a reverse-engineered implementation. They inform the design without establishing the exact rates of any particular suit.

| Evidence | Consequence for the prototype |
| --- | --- |
| [Art timing](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/art.cc#L713-L725) and [tick interval](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/animation.cc#L3287-L3309) | Read each clip's rate. Zero falls back to 10 fps. The engine uses integer milliseconds and can accelerate combat walks. |
| [Movement](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/animation.cc#L2537-L2638) | Advance the pose and displacement together. Carry excess motion across a hex boundary. Charge movement once on entry. |
| [Contact and evasion](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/actions.cc#L610-L669) | Time the swing and contact separately. Align the defender's response with the attacker. A missed attack can have a timed dodge. |
| [Grid projection](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/tile.cc#L93-L110) | Original horizontal and downhill steps use (32, 0) and (16, 12). Last Draw uses (84, 0) and (42, 40). Convert world motion to the local grid before judging foot contact. |

## Where v7 loses consistency

Open [the comparison page](../rig/pose-review.html) locally or build the portable version with `node tools/pose-review.cjs`. The checks use the original 448 × 336 cells with a shared pivot and an opacity threshold of 150/255. No automatic recentering is applied.

| Check | Finding | Interpretation |
| --- | --- | --- |
| Southeast idle | 57.71% silhouette overlap. Raw model separation 39.73 px, supplied portrait 69.27 px | The raw lower-leg separation is about 43% too small. Each measurement is the distance between the mean x positions of opaque pixels on either side of x = 224, for y ≥ 215. This measures the silhouette. |
| Punch entering and leaving guard | 100% silhouette overlap at all 12 endpoints | The contour stays continuous. Lighting and internal details need separate visual checks. |
| Kick entering and leaving guard | 61.15–76.87% overlap across 12 endpoints | The change of art is visible. This test compares only frames meant to share guard. It says nothing about how far a kick should extend. |
| Horizontal walk | 8.88 scene px of travel per held pose at 148 px height and 12.84 at 214 px | The current renderer translates a held drawing continuously. Measure the boot separately to establish actual slip. |
| Horizontal hex time | 1.017 s at 96 px, 0.660 s at 148 px and 0.456 s at 214 px | Changing the display size also changes traversal speed. Use one world clock and keep size as a presentation choice. |

The [Blender scene](../rig/Courier.blend) already contains 18 transform controls, 186 meshes and six headings with matching local poses. None of the meshes has a UV map. The game blends several workflows across 228 cells. One cell is the supplied idle, 39 use front projections, 40 use profile parts, 40 use rear parts and 108 use earlier painted poses. Matching a shoulder-width statistic cannot make those approaches agree in motion.

Reproduce the endpoint test with `node rig/audit-motion.cjs` and the optional dependency listed in that file. It calculates silhouette intersection divided by union. See [the current production notes](SPRITES.md) for rig and packing commands.

## The first production test

1. **Fit one unlit body.** Lock an orthographic camera, scale and floor pivot. Adjust the stance and plate shapes against the supplied portrait at full height. Compare crown, visor, shoulder corners, belt, knees, soles and negative space between the legs. Use the walk sheet to check the side and back. Treat hidden surfaces as estimates.
2. **Build one reusable human rig.** Attach rigid armor to moving bones. Skin the joint seals and flexible hoses. Give each suit its own geometry and materials. Keep body lengths, foot constraints, clip timing and contacts shared. Handle bulky silhouettes with local clearance corrections. Give creatures their own rig.
3. **Create surfaces once.** Unwrap the actual plates. Project the supplied detail onto them, remove baked directional highlights, complete unseen surfaces and light the model consistently. AI can draft missing texture details for review. Regenerating every pose independently introduces surface drift.
4. **Prove the motion.** Start with the side walk and rear three-quarter walk, then the full guard-to-guard roundhouse and punch. Match the supplied sheets at the hips, support foot and strike apex. A planted foot can pivot during a roundhouse. Measure the contact point on the sole as the toe swings.
5. **Render the six views.** Turn the character 60° per view under one fixed light rig. Preserve the asymmetry of the shoulder plates in all views. Export transparent cells, a common pivot, signed ground displacement and event markers. One 38-pose library yields 228 views per suit, or 456 for two. The previous low-sample Blender run logged 46.85 seconds summed over 228 frames on the test machine. A textured final pass will need its own benchmark.
6. **Review at game scale.** Compare current and proposed clips side by side at 96, 148 and 214 px. Run an A/B test with identical art and different motion clocks, then a second with identical clocks and different art. Only after those tests expand the library.

**Proposed acceptance targets** for this project are a lower-leg separation within 3 px of the supplied idle on the 448 × 336 grid, identical reusable guard endpoints, at most 1 px of planted contact drift at 148 px height, equal travel time across display sizes and no duplicate sound cues when a browser skips a frame. Record timing errors at 30, 60 and 120 Hz. Check the silhouette and materials by eye before promoting any replacement.

## Recovering timing without guessing

For a supplied uncompressed v4 FRM, the local inspector reads only the header and frame records. It skips every pixel block. It emits raw and effective fps, the unmodified action field, signed x/y deltas per direction and any shared sequences. Measured file length bounds every read. The inspector has been tested with synthetic fixtures. The original suit's files were unavailable for measurement.

```sh
node tools/clip-timing.cjs "path/to/clip.frm" > timing.json
node --test test/clip-timing.test.cjs
```

Keep the source offsets and the rig's crop pivot separate. Record any conversion from the source marker to a playback index explicitly. A value outside the clip needs review. Confirm the mapping against a visible contact before exporting it. [Last Draw's combat clock](../dist/combat.js) currently contacts on displayed pose 6 of 10 at 333 ms for a punch and pose 8 of 16 at 438 ms for a kick. Those numbers describe the prototype.

[Arroyo](https://www.youtube.com/watch?v=VtcEckNbZxM) and the [unarmed playthrough](https://www.youtube.com/watch?v=z8zmZhLJhYM) are possible visual checks. The players stalled during inspection. No timing was inferred from those videos. Prefer a clean native-speed capture with known settings. At 60 fps a video frame spans 16.7 ms. Repeated frames can reveal held poses, while capture and playback settings can obscure the underlying rate.

## Sound and implementation

The current audio consists of [22 synthesized cues](audio-v7.md) and the supplied music. For each clip, record foot plants, movement sounds, contact and recovery. Test both a hit and a miss. Trigger events once when the clock crosses a marker, even when a slow browser skips a drawing. Keep music independent.

To identify a supplied effect in a clean capture, convert both signals to mono at the same sample rate, remove DC, and use normalized cross-correlation around candidate onsets. Compare the top two scores and audition ambiguous matches. Compression, pitch variation and music can depress a true peak. Use spectral onset alignment as a second check. Report residual onset error separately from sound identity. No original effects were matched in this release.

Use Blender and Python for fitting and offline batch renders, and keep the current JavaScript player. Profile before adding C++ to a measured bottleneck. A faster implementation of the same poses preserves any errors in them.

### Implementation prompt for the next pass

> Work in a separate preview. Preserve the shipped sheets. Fit the supplied southeast portrait to the existing rig at the shared pivot, then produce a side walk and rear three-quarter walk with planted boot markers. Demonstrate the same motion on both supplied suits. Render a guard-to-guard roundhouse with no pose-specific scaling. Deliver synchronized current and candidate views, an event manifest with provenance for each rate and contact, and the measured fit, drift and timing results above. Flag unresolved reference data. Keep changes out of the playable build until the comparisons are reviewed.
