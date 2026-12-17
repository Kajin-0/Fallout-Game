# Last Draw 19 · Pump Station 07

Open [Last_Draw_19.html](Last_Draw_19.html) directly. The single offline file contains the original level, soundtrack, stories, controls and all character and item art. No server or network connection is needed. All work is local. Earlier builds and both supplied meshes were read only.

| Delivery | Absolute path |
|---|---|
| Game | `/home/User/lastdraw-19/Last_Draw_19.html` |
| Reusable civilian | `/home/User/lastdraw-19/rigs/Rig19_Peasant.blend` |
| Reusable armored male | `/home/User/lastdraw-19/rigs/Rig19_Metal.blend` |
| Verification | `/home/User/lastdraw-19/proof/results.json` |
| Reproduction | `/home/User/lastdraw-19/rebuild.sh` |
| Checksums | `/home/User/lastdraw-19/SHA256SUMS` |

HTML SHA256 `a47cf801ea58531db1d8fa14cf84935a32c67f4d22b42bd076dd2c89670b7bcf`

## Silver T-51b

The [live inventory comparison](proof/silver-ui.png) separates the equipped figure, action panel, portrait, armor well and loose item. The [motion comparison](proof/silver-actions.png) shows the same actions in the three builds. The original shift, punch, kick and reaction sheets, including dodge and down, are byte-identical to Build 16. The portrait and HUD use the same source poses. For the 132 pistol cells, a temporary in-memory geometry reduction used Rig16_T51b and its original packed material, lights, AgX Medium High Contrast and gamma 0.605. No runtime recoloring is applied. The denoised pistol renders can look smoother than the restored combat sprites. [Atlas hashes and color samples](proof/silver.json)

Both previous helmets were correctly bound, with normal blending, full opacity and only a shadow filter in the pack and worn slot. The color came from the images. Build 16's helmet leaned yellow and had very dark shadows. Build 18 replaced the helmet with a green torso cut off at its lower edge. Build 19 uses the original 284 × 268 helmet with lighter shadows, more neutral highlights and a four-pixel detached speck removed. Mean red minus blue on opaque pixels fell from 14.07 to 6.51. See the [original](proof/helmet16.json), [recolor](proof/helmet18.json) and [current](proof/helmet19.json) measurements.

## Civilian and Metal Armor

- Watch the center apron after starting. [Male Peasant 1](proof/civilian-east.png) crosses east and [returns west](proof/civilian-west.png) with standing pauses. The route adds no marker, clickable area, blocked hex or conversation. It freezes in combat, inventory, dialogue and map view. Reduced-motion mode keeps the civilian standing.
- [Animated reference comparison](proof/walk.webp) and [all 48 walk pairs](proof/walk-48.png) show the supplied guide above the production frames. The walk uses eight exposures at 80 ms each, matching the existing gait cadence. The static reference carries no clock. The rig has a forward lean, shorter stride, bent supporting knee, unequal arm swings and replanted boot soles. The supplied hands and sleeves were fused to the trouser and jacket surfaces. Those joins were split and lined. Some seam shading remains on the thigh and under the arms in close-up.
- Both models retain their packed base color, material and normal textures. The rigs use a 20-bone skeleton, individual section fits, transferred and corrected weights and separate foot placement. The Metal shoulder shell follows the upper body and clavicle. High-flexion poses still compress or stretch the hidden armpit region. [Metal motion sheet](proof/metal-motion.png) · [Reopened Metal](proof/Metal-reopened.json) · [Reopened civilian](proof/Peasant-reopened.json)
- Press **I** and drag the supplied spiked Metal Armor icon to the armor well. Drag worn armor back to the pack to remove it. Right-click for command mode and examine. DONE, I and Escape close inventory. **C → Style** previews the outfit and its actions. [Inspect](proof/metal-inspect.png) · [Worn](proof/metal-pack.png) · [Yard](proof/metal-yard.png) · [Rear view](proof/metal-rear.png)
- Standard Metal Armor follows the supplied PID 2 values. It weighs 35 lb, has value 1,100, gives +10 AC and grants no Strength bonus. At AG 10 and base ST 5 this gives AC 20 and ST 5. DT/DR is Normal 4/30%, Laser 6/75%, Fire 4/10%, Plasma 4/20%, Electrical 0/0%, Explosive 4/25%. The pack starts at 158 lb, over the 150 lb unpowered carry rating. The original demo displays this without an encumbrance penalty.
- **B** swaps hands. **A** enters combat, **U** uses the active slot, **D** cycles attacks and **R** reloads. Leave hands empty for punch and kick. Metal uses its own draw, reverse holster, ready stance, walk, [low shot](proof/metal-low.png) and [raised-tail shot](proof/metal-high.png). As in Build 18, armored pistol idle holds a ready pose and defensive reaction frames briefly omit the prop. Combat retry restores equipment and ammunition. Restart resets the shift. Existing ending storage is unchanged.

## Offline verification

Chromium loaded the 69,321,125-byte file directly with networking disabled. All **61 checks passed** with zero external requests or script errors. [Browser log](proof/qa.log) · [Measured results](proof/results.json) · [Firing positions](proof/fire-views.png) · [Kick contacts](proof/kick.jpg)

The run covered 36 outfit transitions, 3,276 pose samples including repeated keys, 72 muzzle placements, 36 kick and six Vault punch contacts. The visible HUD traversed every point from 35 to 10 in 427 ms and back in 423 ms. A net-zero swap skipped the roll. Tests also exercised scrolling, stacks, both hands, guard, inventory AP, cancellation, retries, civilian pauses and movement. Five live shots checked muzzle pixels in the canvas. The low shot commits at 160 ms and the aimed tail shot at 240 ms. Damage checks use a repeatable random stream.

## Reproduction on this VPS

```bash
cd /home/User/lastdraw-19
sha256sum -c SHA256SUMS
./rebuild.sh
```

The default reopens both rigs, builds from the retained atlases, runs Chromium offline and creates the comparison sheets. Run `node qa19.cjs` for just the browser checks. Use `./rebuild.sh --pack` for retained raw plates or `./rebuild.sh --render` to bind and render from the supplied meshes. The rendering path uses the existing sibling builds, Blender 4.4.3, Python environment and Build 16 dependency path, Node, Playwright and the cached headless Chromium. The [input hashes](proof/inputs.sha256) identify source files. Animated screenshot timing and elapsed values may vary. The checksum index records the delivered run.
