# Courier motion and proportions

Press **C** in the yard and open **Style**. Choose Walk, Punch or Kick and turn with the arrows. Idle on the southeast view uses the supplied [full-height render](../dist/art/T-51b.webp). The [six-angle reel](../rig/Courier_motion.mp4) shows the registered frames before the game adds shadows. Its top row is NE, E, SE. The bottom row is NW, W, SW.

![Southeast idle, steps and guard at a shared scale](../rig/Courier_proportions.png)

## What changed

The new walk, guard and punch sequences use rigid articulated parts. Of 228 cells, 119 have new renders. These include five additional resting views, 48 steps, 60 punch poses and six guard poses. The southeast rest retains the original portrait. The roundhouse, recoil and defeat cells keep their earlier illustrations. A change in surface detail is still visible at those transitions.

The [front projection](../rig/walk3d/README.md) maps the supplied portrait onto 39 rigid parts, preserving the asymmetric shoulder plates and the helmet. The [two side renderers](../rig/profile) use a separate texture for each profile. The [rear renderer](../rig/rear) uses a rear reference, alternate shoulder geometry and a reflected camera for the opposite angle. These camera-specific models approximate surfaces hidden in the original view. [Source views and prompts](../rig/masters) are included.

The supplied [walk](../references/actors/walk-detail.webp), [punch](../references/actors/punch-detail.webp) and [roundhouse](../references/actors/roundhouse.webp) sheets guide pose order, views and clip lengths. Timing and the paths of joints between poses are interpretations. The source rasters have no joint or event metadata.

## Measurements

The table records visible outer width in the shoulder area as a share of crown-to-lowest-sole height. The reference estimates are medians across eight frames per heading. The output is measured again from each packed WebP at alpha 150. The width band covers 9.5–29.5% of visible height. The belt detector uses the horizontal run of dark red leather and adjacent rows. Limb overlap, camera angle and knee flexion affect the measurements.

| Heading | Reference width | Packed median | Packed belt range from crown |
| --- | ---: | ---: | ---: |
| NE | 48.4% | 48.7% | 41.7–43.5% |
| E | 32.6% | 32.7% | 40.3–42.1% |
| SE | 49.4% | 49.2% | 39.4–41.0% |
| SW | 48.7% | 49.2% | 39.5–41.0% |
| W | 30.8% | 30.5% | 39.9–41.8% |
| NW | 47.5% | 47.8% | 41.7–43.2% |

[Measurements](../rig/measurements.json) include the file hashes and individual frames. The southeast idle measures 39.2% at the belt. The southeast step heights range from 215 to 223 px. The highest point of the silhouette moves by 2–3 pixels in each eight-frame walk. All twelve punch endpoints match the guard alpha mask. The [tests](../test/proportion.test.cjs) verify these measurements and the final sheet hashes. Wide swings and foreshortening still require visual review in the reel. Small lighting, edge and armor-detail variations remain across painted poses.

## Pipeline

1. [render.py](../rig/render.py) builds the armored figure with 186 meshes and 18 keyed controls. [pose.py](../rig/pose.py) articulates the suit through 228 exposures. The camera projects the origin to (224, 272.83) px. Frame 77 opens on the reference view.
2. The archived [guide cards](../rig/guides) document the first fit used with the supplied full-height render for the [twelve image prompts](../rig/prompts.json). The resulting [paintings](../rig/illustrations) are intermediate sources. They retain the first fit for reproducibility. The current Blender file contains the subsequent proportion correction. To make fresh guides from that corrected file, run the optional command below.
3. [anchors.py](../rig/anchors.py) exports the corrected rig's camera landmarks. [exposures.cjs](../rig/exposures.cjs) separates contiguous silhouettes within each painting and measures their landmarks. [illustrate.cjs](../rig/illustrate.cjs) registers the crown, trunk, waist, legs and boot ranges to the revised exposures before packing. In a high kick, the support boot anchors the horizontal position. The NW contact mask excludes a stray limb. The southeast idle comes directly from the same portrait mask as the inventory.
4. [refit.sh](../rig/refit.sh) replaces the new movement cells with separate articulated renders. Guard and punch share a stance, and the sixth punch exposure aligns with the raised claw. The downhill contact check samples the projected glove at the three scale settings.
5. [pack.cjs](../rig/pack.cjs) verifies margins and compares every alpha value after WebP encoding. The six atlases total 2,740,270 bytes. Minimum clearance is 38 px. [check.cjs](../rig/check.cjs) then measures the decoded files and generates the comparison above.

No live mesh or pose scaling is needed during play. Each heading occupies an eight-column sheet with 448 × 336 cells. Two cells at the end are empty. The game uses a constant (224, 273) pivot and scales the whole frame by the selected height divided by 222.

| Motion | Zero-based cells | Playback |
| --- | --- | --- |
| Idle | 0 | Static |
| Walk | 1–8 | One cycle per 0.48 actor heights horizontally or 0.425 on diagonals |
| Punch | 9–18 | 15 fps, impact on frame 6 |
| Roundhouse | 19–34 | 16 fps, impact on frame 8 |
| Guard, recoil, defeat | 35–37 | One pose each |

## Rebuild the art

The game already includes the six finished sheets. To rerender, use Blender 4.3.2, Node 22 or newer, sharp 0.35.6 and FFmpeg with libx264. Use a working branch if changing the rig. From the repository root run

```sh
cd rig
npm install --no-save --package-lock=false sharp@0.35.6
SAMPLES=18 blender -t 8 -b -noaudio --python-exit-code 1 -P render.py
blender -b build/Courier.blend -t 6 --python-exit-code 1 -P verify.py
blender -b build/Courier.blend -t 6 --python-exit-code 1 -P anchors.py
node illustrate.cjs
sh refit.sh
node pack.cjs
node check.cjs
node reel.cjs
cd ..
npm test
npm run build
```

For a direct edit in Blender, render the edited file with `blender -b Courier.blend -o //build/#### -s 1 -e 228 -a` and use that same file for verification and anchors. The optional `GUIDES=build/new-guides node guides.cjs` command creates fresh pose cards without overwriting the original guidance. It runs from rig/. New image generation is optional. The stored source images suffice for the build.

On the initial Blender rig, verification found a maximum change of 3.37 × 10⁻⁷ scene units in tested joint spans. At the standard 148 px scale the maximum sampled flat-stance slip in the model was 1.98 px on a horizontal walk and 2.38 px diagonally. These are model checks. Final sprite measurements are reported separately above.
