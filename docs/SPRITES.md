# Courier motion

Open **CHAR** in the yard. Use the arrows to rotate through six views, then choose Idle, Walk, Punch or Kick. The [10-second reel](../rig/Courier_motion.mp4) shows the same movement from all six angles at once. The top row looks northeast, east and southeast. The bottom row looks northwest, west and southwest.

## Editable source

[Courier.blend](../rig/Courier.blend) contains 186 rigid meshes on 18 keyed transform controls. The rig uses parented objects with quaternion keys. Select a control in the Outliner and pose it directly. Markers in the timeline identify each facing and clip. The project opens at frame 77, the southeast idle. The file is self-contained.

[render.py](../rig/render.py) assembles the armor, lights and orthographic camera. [pose.py](../rig/pose.py) calculates joint rotations, including a two-link solve for planted legs. The shoulder plates articulate independently. The right leg swings across the body while the left foot pivots. Changes made directly in Blender should be saved under a separate filename before rebuilding from Python.

The [walk](../references/actors/walk-detail.webp), [punch](../references/actors/punch-detail.webp) and [roundhouse](../references/actors/roundhouse.webp) references establish six facings, major poses, sequence lengths and the circular upper back fitting. The supplied [armor portrait](../dist/art/T-51b.webp) guides the materials and forms. The model and timing are interpretations. Still sheets do not establish frame rate or original contact metadata. Both primary and secondary techniques in a family use the same motion. The dark-suited keeper and scorpion use their existing artwork.

## Rebuild

The checked-in atlases are ready to play. For the optional rebuild, use Blender 4.3.2, Node.js 22, sharp 0.35.6 and FFmpeg with libx264. Run these commands from the repository root.

```sh
cd rig
npm install --no-save --package-lock=false sharp@0.35.6
SAMPLES=36 blender -t 8 -b -noaudio --python-exit-code 1 -P render.py
blender -b build/Courier.blend -t 6 --python-exit-code 1 -P verify.py
node pack.cjs
node reel.cjs
```

The render goes to `rig/build/`. To keep a new rig after review, copy `build/Courier.blend` to `Courier.blend`. To use an edited Blender file for rendering, substitute `blender -b Courier.blend -o //build/#### -s 1 -e 228 -a` for the Python render command and verify the file you edited. The build scripts support an OUTPUT directory override. The renderer also accepts PREVIEW=1,53,65,77 for isolated test frames.

## Frame layout

The actor faces NE, E, SE, SW, W and NW in order. Each facing has 38 frames. Blender frame number equals 1 + 38 × heading index + cell index. Each WebP atlas is 3584 × 1680 with eight 448 × 336 cells per row. The last two cells are empty. Each view has its own render to preserve the asymmetric shoulder plates.

| Clip | Cell indices | Playback |
| --- | --- | --- |
| Idle | 0 | One pose |
| Walk | 1–8 | One stride per 0.48 actor heights on horizontal paths or 0.425 on diagonals |
| Punch | 9–18 | 15 fps, contact on frame 6 at 333 ms |
| Roundhouse | 19–34 | 16 fps, contact on frame 8 at 438 ms |
| Guard, recoil, defeat | 35–37 | One pose each |

The camera projects the world origin at (224, 272.848) px. The game uses a fixed (224, 273) pivot and a single scale of actor height divided by 222. All three size settings use this transform. No frame is fitted to its own silhouette. The 125-hex yard uses 84 px horizontal spacing, 42 px offset and 40 px vertical steps. The movement clock weights y distances by 1.9. Stride phase carries over between hexes. Enemy and courier have a small display offset at melee range, independent of AP and hex occupancy.

## Verification

The packer checks every decoded alpha value against the original render and rejects blank or clipped frames. At 36 samples per pixel the six atlases totaled 2,437,204 bytes. The narrowest transparent margin was 32 px. The largest change in any tested span across 228 frames was 2.93 × 10⁻⁷ scene units. This covers shoulder and hip spacing and both upper and lower arm and leg lengths.

The Blender check samples the same point under each ankle on three successive flat-stance poses. It adds the root displacement from a straight path in each of the six directions and measures the greatest pairwise screen distance. It excludes heel strike, toe-off, turns, timing between exposures and camera movement.

| Actor height | Maximum lateral drift | Maximum diagonal drift |
| ---: | ---: | ---: |
| 96 px | 0.373 px | 1.125 px |
| 148 px | 0.575 px | 1.734 px |
| 214 px | 0.832 px | 2.508 px |

The diagonal difference comes partly from the projected hex angle. Fit the camera and gait together if this is visible at a larger zoom. Use `node --test test/motion.test.cjs test/battle.test.cjs` to check runtime heading order, the 228 frame addresses, the pivot at all three sizes and impact timing. Earlier sheets are archived in [references/actors](../references/actors) and stay outside the playable bundle.
