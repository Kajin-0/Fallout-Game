# Last Draw 18 · Pump Station 07

Open [Last_Draw_18.html](Last_Draw_18.html) locally. This single 60,739,919-byte file includes the level, audio, controls, sprites and inventory. The 16 and 17 inputs and the supplied shot directory were read only. No upload or deployment.

| Deliverable | VPS path |
|---|---|
| Playable build | `/home/User/lastdraw-18/Last_Draw_18.html` |
| Verification | `/home/User/lastdraw-18/proof/results.json` |
| Captures and measurements | `/home/User/lastdraw-18/proof/` |
| Report | `/home/User/lastdraw-18/REPORT.md` |
| Source and rebuild | `/home/User/lastdraw-18/rebuild.sh`, `build18.cjs`, `qa18.cjs`, `src/`, `art/` |
| Checksums | `/home/User/lastdraw-18/SHA256SUMS` |

HTML SHA256 `2051814d377373bd8dca721f55e98cb906f2a57704eb208ab87e3ac9d965fe24`

## Playing and verification

- Press **I**, drag from the pack to armor or either hand, swap between hands or drag back. Hand mode moves items. Right-click switches to command mode. Inspect by hovering or clicking, hold for Examine and contextual actions. Drop medicine on the portrait or rounds on the pistol. DONE, Escape and I close the pack. The current hand stays selected. Empty hands retain punch and kick.
- The [Fallout 2 manual, printed pp. 46–50](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf?t=1572025546) informed cursor, hand, armor, inspection and stack behavior. The [CE inventory entry](https://github.com/alexbatalov/fallout2-ce/blob/main/src/inventory.cc#L518-L576) and [drop handling](https://github.com/alexbatalov/fallout2-ce/blob/main/src/inventory.cc#L2217-L2266) informed the single 4 AP entry charge and item exchanges. Only the demo's relevant actions are provided. No imported engine code or reference cutouts.
- Combat pauses in inventory. The CRT shows current SPECIAL, HP, defenses, hand details and weight immediately. The yard and action panel change on exit. The requested AC roll is a demo feature. Its first step paints on exit and subsequent points advance once per eligible animation frame. Gameplay input and turns resume at completion. The [display trace](proof/results.json) records every integer from 35 to 10 in **426 ms** and 10 to 35 in **417 ms**, including exit spam on the downward run. No net armor change produces no AC roll. Slower displays can take longer to show every point. The test also covers 0 AP, guard, insufficient AP, focus loss, cancellation, immediate controls and restart.
- **B** switches hands. Changing active pistol status plays a six-pose draw or reverse holster. **A** enters combat. Click the radscorpion or press **U** in combat. **D** or right-click the panel cycles shoot, aim and reload. **R** reloads directly. Demo tuning is 12 loaded plus 24 spare, 8–14 base damage, range 25 measured along traversable hexes, 5 AP normal, 6 aimed and 2 to reload outside inventory during combat. The existing hit, armor, critical, injury, enemy-turn and retry systems handle the shot. Accuracy uses Small Guns with demo distance and location adjustments.
- Normal scorpion and lower targets use [low fire](proof/low.png) at 160 ms. Aiming at its raised tail selects [high fire](proof/high.png) at 240 ms. Both follow the supplied 80 ms exposure order. Ammo, impact, synthesized gunshot and muzzle light commit once at the firing key. The repeatable combat test fixes the random stream for the shot checks only. See [Vault in play](proof/vault-fire.png), [inventory](proof/armed-pack.png) and [combat HUD](proof/armed-hud.png).

## Art and evidence

The [material inspection](proof/materials.log) found packed 4096² sRGB color, 2048² non-color material channels and a 4096² non-color normal map. Metallic reads blue and roughness reads green as authored. The muted albedo and brightening gamma of 0.605 weakened the olive color. Low-sample undenoised combat renders compounded the problem with visible speckle. The former independent icon had a different finish.

The local render copy separates neutral metal, olive plate and red-brown waist by texture color in linear-light processing, adjusts gamma to 0.666 and applies OpenImageDenoise across takes. The new icon crops the rendered torso. [Action comparison](proof/t51b-actions.png) and [live Chromium comparison](proof/t51b-live.png) show matched views. Across all six rows, mean green minus blue in opaque interiors changed from 4.42 to 17.71 at idle, 4.33 to 17.39 walking and 4.53 to 18.62 kicking. Mean absolute luminance deviation from a 3×3 median fell from 9.14 to 4.18 on kicks. This measures high-frequency detail including noise. See [data for all seven groups](proof/color.json).

Vault uses Rig 17 draw, walk and idle, the final supplied 400×392 fire plates and the improved 10 punch, 16 kick, 8 dodge and two six-cell hit sequences per direction. Its existing down pose remains. Armor sets use their own rig proportions and the supplied rigid prop. The refreshed take reproduced the supplied muzzle JSON byte for byte. Only Jacket had started on the earlier take. Its 42 firing plates were replaced, preserving draw, idle and walk. All 168 armor firing plates postdate regeneration, each outfit's manifest follows its renders, and the largest distance to opaque art is 0.80 source pixels. See [take record](proof/final-takes.json), [60 marked firing views](proof/fire-views.png) and per-outfit plate hashes.

**Limits.** Armored pistol idle uses a single ready pose. Vault has the full idle sequence. During incoming dodge, hit and down animations all outfits briefly use their existing weaponless reaction plates. The pistol remains equipped through recovery. The game retains its original six-direction projection, including foreshortening. The firing markers establish on-sprite alignment, not continuous projectile simulation.

[Offline Chromium verification](proof/qa.log) passed 43 checks with no external requests or page errors. Coverage includes 25 defense transitions, 2,730 rendered samples including repeated keys, [30 kick contacts](proof/kick.jpg), [six new punch contacts](proof/punch.jpg), both hand slots, quantities, real pointer drags, combat, ammunition, restart and retry. The level, story, other characters and local ending storage are inherited from the pinned Build 16 file.

## Reproduce on this VPS

```bash
cd /home/User/lastdraw-18
sha256sum -c SHA256SUMS
./rebuild.sh
```

The default uses retained atlases and runs the build, QA and color comparisons. For QA alone run `node qa18.cjs`. Use `./rebuild.sh --pack` for retained render plates or `./rebuild.sh --render` for a fresh local render and pack. These depend on the existing sibling builds, Blender 4.4.3, the Python environment and Pillow path defined by Build 16, Node, Playwright and the local Chromium cache. Original capture timings and the delivery checksum index are a record of this run. New captures and timings can vary.
