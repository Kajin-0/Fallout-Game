# Front oblique walk and punch

Use Blender 4.3.2 from the project root with the original
`dist/art/T-51b.webp` (2048 × 2048) and `rig/Courier.blend`. These commands
create transparent 448 × 336 PNGs. They leave the source scene unchanged.

```sh
for frames in 77,78,79,80,81,82,83,84,85,112 115,116,117,118,119,120,121,122,123,150
do
    FRAMES="$frames" CHECK=1 SAMPLES=16 OUTPUT=/tmp/courier-walk \
        blender -b rig/Courier.blend --python-exit-code 1 -P rig/projection.py || exit 1
done
```

Use `CHECK=only` for geometry checks without rendering. Each set includes one
rest pose, eight walking poses, and one guard. The walk uses 39 rigid pieces
and 29,428 triangles. The verifier checks face area, edge manifoldness,
positive signed volume, unit scale, and the fixed root. It measures floor
clearance from the lowest vertex of each boot assembly. On the supplied
poses, maximum absolute contact error is 1.00 mm and swing clearance is
45.98–79.23 mm. These measurements cover authored keyframes. Each shoulder
cap sits 12 mm inboard on its own rail. The median ratio of shoulder width
to silhouette height across each walk is 0.492 at the atlas resolution.

## Guard and contact

```sh
for frames in 86,87,88,89,90,91,92,93,94,95 124,125,126,127,128,129,130,131,132,133
do
    FRAMES="$frames" CHECK=1 SAMPLES=16 OUTPUT=/tmp/courier-walk/punch \
        blender -b rig/Courier.blend --python-exit-code 1 -P rig/projection.py || exit 1
done
```

The first and last keys of each punch match guard. The transition blends
local joint rotations over three intervals (200 ms) at each end, then
restores tread contact. The original central keys stay intact. Contact
lands on the sixth exposure (91 or 129), 333 ms after the clip begins.

With a punch frame selected, `CHECK=only` also evaluates contact using
cell index 5 in `dist/art/scorpion.png`. For each of 512
knuckle and curled-finger vertices, the test projects its world position
into the target's raised claw image and samples alpha. It reports ideal
coordinates and the game's rounded player coordinates. One fifth of the
40-pixel row pitch gives 8 pixels of additional claw lift. The test
requires positive overlap at each scale.

| Suit height | SE samples over claw | SW samples over claw |
| --- | ---: | ---: |
| 96 px | 124 | 141 |
| 148 px | 92 | 411 |
| 214 px | 363 | 292 |

These are projected samples, including hidden vertices. The counts describe
screen alignment and do not measure contact area. Keep the transform in
`check_impact.py` synchronized with `unit()` and `scorpion()` in
`dist/motion.js` when changing the camera or character scales.

## Fitting a panel

Each row in `castings.py` records source y, left x, right x, optical center
depth, and depth radius in portrait texels. Each closed solid has 64 points
per cross section. Source pins align a segment's length and direction with
the rig once, at bind time. The mesh, UVs and brightness weights remain
fixed during playback. The original sole pieces supply the tread, and
guard poses use the closed fists from the scene.

For southwest the opposite joints carry the reflected parts. The pauldron
charts exchange painted details so that the fluted cap stays on the actor's
left. The original portrait contains only one view. Occluded areas reuse
nearby material and the lighting is mostly baked into the source. Restrict
these fits to the two oblique views above. Side, back and large torso
rotations need their own references.
