# Registered performances for Servants of the Gate

The animation layer works with the original Northern Frontier game and the separate Act I standalone. The game keeps ownership of action choice, elapsed time, hits, AP, inventory and sound. The project has six immediate facings. Preserve all current actor meshes, face surfaces, textures, rig weights and identity masks. See the [A01 tools](../animation/README.md) for the inherited controls and Combat spear correction.

## Playing a comparison

* Put a Ripper into the active hand and attack an adjacent foe. Ordinary and aimed attacks both use the ten-key thrust. Walk, switch hands and evade a miss to check the other clips. A loose blade toss, slash and knife throw have no valid command for this item.
* With a spear, attack from the legal near and far hexes. A throwing spear has its own release. Try a thrown grenade to see a separate empty-hand overarm action.
* Fire one round from a 10 mm SMG. Compare low with an aimed shot at the scorpion tail, then use burst. The single uses five poses at either target height. Burst retains the existing repeated fire.
* Try a hunting rifle, combat shotgun and laser rifle. These three use the same generic held rifle. The Bozar, light support weapon, M60 and flamer share the waist-held silhouette. The launcher goes to the shoulder. Preserve separate ammunition, inventory images, projectiles, sounds and effects. Look up models by animation class in `prop_registry.py`.
* With both hands empty, switch Punch and Kick. Take a nonlethal hit from the front or rear, then repeat with a weapon in hand. Check the fitted suits as well as Vault. On ordinary travel the game keeps its immediate facing, silent steps and current hex clock.
* The hammer and short stick sequences are equipment studies only. The study viewer has no route to award gear, resolve a hit or write to a save.

## Private production inputs

Use an isolated clean checkout, a fresh directory outside it and the verified private overlays for this revision. A checkout by itself only contains the core hooks and the existing game assets. Keep private files, images, models, releases, local paths and audio out of Git. Use Python with NumPy, SciPy and Pillow, the existing rig and correction modules, the approved registered masters and the project's CPU renderer. Inspect Blender copies with factory defaults and automatic script execution disabled.

1. Keep the selected action table with its per-row atlas roots and the matching actor rig versions. A family name alone cannot identify a valid pose. Compare original order and visible holds separately from any authored exposures. `render_takes.py` can sample a few keys before rendering full density. Reject a change to protected geometry or head-local points, an attachment failure or a visual regression. Run `geometry.py` against the same rigs and outputs. Keep six views even when the source shows only a subset.
2. Use `stage.py` from the repository root. Supply two registered Combat pages, the selected atlas groups, appearance cache, approved head view map, animal and workwear banks. Its input groups are a directory, comma-separated action keys, and comma-separated actors in each `--add`. The private release recipe groups the selected action table this way. `native_rifle.py` patches the shared rifle in the staged copy. `style_index.py` binds approved donor orientations to the new poses. The stage records page hashes and runtime digests in `build.json`. Keep the original directories in place while using this linked staging view.
3. For the full campaign run `portable.py BASE STAGE NEW_OUTPUT NEW_RECEIPT` with a verified F04 portable installation. The optional `--yard PAGES RECEIPT` supplies the study viewer in practice. Add `--sfx-donor DOCUMENT` only in a second independent destination. The adapter checks the RIFF clip tables and preserves the installed score, region data and aliases. Verify the native launcher and use a private loopback session for tests.
4. For Act I only, invoke the staged single-file packer with **both** new output paths. Feed both intermediate documents to `node servants/tools/fidelity/embed_takes.cjs STAGE STANDARD PRIVATE NEW_DIRECTORY`. Only the resulting documents embed the optional plates. Keep the full Frontier launcher accessible separately.
5. Check `qa_pack_loading.cjs` on the modular stage, `qa_duel.cjs` on the actual documents, and `qa_paced.cjs BEFORE AFTER NEW_JSON` on a directed SMG duel. The latter uses the browser clock. Controlled frame sampling is for pose order and event comparisons. Use `qa_regional.cjs`, `qa_practice.cjs` and `qa_profile.cjs` against an isolated local host. Use a separate browser profile and output folder per run. The profile crop check requires the pistol save used in the release record.

## Integration boundaries

Keep the actor registry and the code that consumes it together. Generated `male.js` and appearance data belong only in private releases. Do not paste generated pages back into the engine. Keep the F04 region and save hooks in `modules.js`, the existing game deadlines and the original selector when a plate is unavailable. Keep the shared rifle through the outgoing handoff. Preserve the one existing gait offset and its registration correction without adding a second root adjustment.

The offline comparison application reads comparison views generated from paired releases. Its study clips, six-direction projections and captured gameplay timelines serve different purposes. Only the recorded game routes demonstrate a live dispatch. Private release records contain the exact source inventory, per-actor judgments, uncertainties, rebuild order and QA results.

### W01 shared rifle

The private W01 R04 rifle and W05 R02 heavy are selected by digest through `male/shared_rifle.py`. Use the paired hand placements with the unchanged exterior. No procedural proxy is installed on failure.

1. Work on an independent private stage. Verify the approved geometry against the retained indexed mesh and material arrays, including the default and costume paths. Resolve each installed action to its actual production control revision. Fit the original hand shapes with `rifle_fit.refit` and evaluate the joined-glove banks with `resident_fit`. The latter takes a callback that returns one crossing flag per triangle in weapon space. Inspect residual overlap on the evaluated body separately. These are sampled surface tests.
2. Export six headings for every registered key using the native scale, shadows, shot lights, markers and frame order. Keep the existing name of each action JSON and its sibling WebP. Reproject the body masks through `body_spans` with the same poses and crops. Supply each actor's stencil bank as one JSON per action mapping the original pose string to six Base64-encoded run records. Preserve the approved head views.
3. Run `rifle_install.py SERVANTS PLATES RESIDENTS MASKS NEW_DELTA` in the registered bake environment. It installs no files in the input game. Mixed pages retain other classes. The original-only female bridges and original NPC sheets have no separately selectable 3D prop. Keep their approved pixels and never reactivate superseded model pages.
4. Merge the delta into a disposable verified copy. Refresh the media hashes, byte lengths and installation inventory. Verify all source rectangles against their exports, including both native and take pages. Compare the original cue, point, appearance angle and order tables. Exercise the playable player and NPC paths before producing one cumulative private update.

## Equipped Vault male

The private animation bake uses the approved R04 Vault surface. For each
registered action key, pass the archived control frames, rest centres and
registered elbows and wrists to `animation/vault_armed.register`. Keep segment
lengths and the palm sockets in metres. Pass the posed and cervical-neutral
lower-stack sampler to `equip` along with the fitted hand section. Keep
unarmed pages separate. Reproject light, shadow and muzzle metadata with
each page and rebuild appearance masks at the installed resolution.

The rifle and waist-held class selectors require the exact protected W01 R04
and W05 R02 mesh digests. A mismatch aborts export. The M60 support grip is
the high diagonal crossbar. Keep rotary and tube launchers independent.
The projectile and audio slot for PID 396 is populated by
`pulse_pack.stage(engine, pulse_pack.pack(read, decode))` at private staging.
Use the resolved local installation reader and a complete ACM decoder.
Never commit the resulting engine or sample bytes.

For the YK32 volume review, generate the color atlas and projected origins
with `python3 servants/tools/fidelity/bake_pulse.py "$NEW_EXTERNAL_PATH"`.
Use an unused output directory, g++ with OpenMP, Pillow and NumPy. The
bake takes only the field definition in `pulse_volume.cpp`. It traces the
same flight-space state from each actor camera. The packer checks the
resolved projectile ID and art list entry for compatibility, then runs
the same bake without loading any sprite pixels. Keep the atlas, staged
audio and playable build outside Git.

Run `node servants/tools/fidelity/qa_pulse.cjs` from the repository root.
Cells 0–5 are free flight, cell 6 is the release, and 7–8 replace the last
two poses on contact. The projected origin follows the shot independently
of each cell's crop. Check a private playable capture for scene occlusion,
sound timing and the loaded atlas before judging the effect in motion.

For the loopback-only technical scene, set `M01_FIXTURE=1` and `TRAINED=1`
and run `node qa_routes.cjs "$URL" "$OUT" primary Vault all 012345 25`
from this directory. Use the private server's `/playtest.html?animation=eager`
URL and an external output path. This checks a primary attack for each
equippable weapon, including numeric fallbacks, in all six directions.
The launcher records release separately from blast damage. Use the existing
named operations with `TAKES=1 RETURNS=1` to check specific variants.
Keep campaign recording and private fixtures separate.
