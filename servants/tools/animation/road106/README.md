# J16 · Passenger 106

The private SFX game uses the approved J15-R01 walk on the A06 road Passenger. Keep J11 P08 Idle, Punch and front Hit, the native strips and the prior atlas. No additional encounter is needed. Resolve other actors and unsupported actions normally.

Use the RE01-P04 cumulative installation with all reviewed environment overlays and the verified R01 private runtime directory. The latter supplies atlas.webp, 106-walk.json, support.json and displacement.mjs. Run from a checkout with Git history. Use a new sibling stage on the donor volume, outside this checkout.

```sh
python servants/tools/animation/road106/install_walk.py "$DONOR" "$APPROVED" "$NEW_STAGE"
node --test servants/mapper/test_{passenger_ce,road106}.mjs
```

The compiler checks the donor and approved inputs, replaces just the Walk row in the packed cast, stages the matching public loader and engine, and verifies the installation. Treat unchanged linked files as read-only. Keep the private motion data out of Git. For the direct cumulative package see the [update procedure](../../updates/README.md#passenger-j16).

Start the new stage and run the browser check below against that instance. Expect 606 modeled and 606 native draws and 810 support entries per heading. On the existing ford, check idle, five legal steps and return to idle in all six directions. Compare the logical trace to the actor’s original signed steps at 83 ms, carrying the remainder through legal consecutive steps. Contact and stop poses affect drawing only. Check AP and occupancy on each crossing, turns, interruption and missing-page fallback. Keep the existing impact times.

## J11 · Historical P08 registration


Use only the approved private SK01 P08 actor. The supplied Male_Junkie GIF matches the sheet 106 digest in originals.json. See A06 for the existing Passenger. J08 remains an earlier recovery point. The release keeps the native kit for gameplay, action clocks, unsupported actions and missing pages. No story hook or test spawn is installed.

The restored cast uses four body pages with the private registration. The rest bearing relative to the normalized 96-pixel P08 camera is transferred to the corresponding cropped 106 Idle cell once per facing. The model, signed offsets and display scale are shared through the motion. Store two texels per original pixel. The normal controls and game timesteps still drive the selector. Walk completes in one ordinary hex. Map extension to contact key five, not the earlier anticipation. Direct stops and turns use the ordinary pose resolver. The separate entry/exit study is for inspection. Both archive poses and both archive sequences stay outside the runtime.

## Private rebuild

First verify the P08 source inventory. After preview retirement, keep the original delivery manifest and use the retained source-only checksum list for the working copy. Work in a new independent copy of the complete delivery. Set W to this checkout, A to a private output directory and T and TMPDIR to the same empty private scratch directory. Use the approved Blender 4.3.2 distribution on PATH, g++ with OpenMP, and a Python environment with NumPy, OpenCV and Pillow per the delivery. Run in the copy with autoexec disabled.

```sh
tool="$W/servants/tools/animation/road106"
sha256sum -c --quiet "$P08_SOURCE_SHA256"
lib=$(dirname "$(command -v blender)")/lib
g++ -O3 -std=c++17 -fPIC -shared -fopenmp scripts/movie.cpp "$lib/libembree4.so.4" -Wl,-rpath,"$lib" -o "$T/movie.so"
blender -b --factory-startup -Y -t 3 master.blend --python-exit-code 1 -P "$tool/extract.py"
python "$tool/render.py"
python "$tool/pack.py" "$PWD" "$T" "$STAGE" "$A/runtime"
python "$tool/install.py" "$STAGE" "$A/runtime"
```

STAGE must be an independent private SFX M01 with the existing registered environments and cast. The installer accepts the campaign loader and packed cast at e3192be or the J11 versions, verifies the existing inventory, preserves all other banks and verifies the staged output. Only use a disposable stage. Keep the prior installation for rollback. For a newer module layout reconcile it before building. Keep the packed files, plates and production assets outside Git.

Run the mapper tests for road106, original strips, restored cast and actor layers. Verify in the installed game on the existing ford with the standard camera. Test cold landing, the unavailable-page branch and real movement and impact. Never add a showcase encounter.

## Qualification on M01

The reviewed actor is the Passenger in A06’s dressings company, sheet 106 in original_roster.mjs. The prior shipping selection was his supplied strip. Use this strip for damage from behind, falls, recovery, evasion and any failed clip. The protected P08 model replaces only unarmed Idle, Walk, Punch and front Hit. Keep both the old J08 recovery set and the complete P08 source. The head study and archival actions are excluded.

Build the combined private SFX installation first. When staging over an older packed restored.mjs, keep the packed data line intact until install.py imports the existing banks. Do not copy the public placeholder over that line. For the browser check set GATE_M01 to the disposable installation, GATE_PROOF to an external folder and NODE_PATH to the Playwright installation. With the local M01 server running on port 8175 use the following commands from the repository root.

```sh
node servants/mapper/test_originals.mjs "$GATE_M01/servants/art/originals"
node servants/mapper/qa_road106.cjs http://127.0.0.1:8175/mapper/
```

The installed qualification covered 648 model and 648 native draws. Bounds, contact selection, six distinct directions, split shadows and the inherited targeting box passed. Test-only orders on the existing ford exercised walking, direct transitions, striking and being hit. The Passenger remains a civilian. No encounter condition or action cost changed. Normal depth order can place the player in front of part of a strike. The short shuffling stride has modest residual shoe motion under load. Keep the native fallback for rollback and beyond the four reviewed actions.

## Field idle cadence

The field clock follows [Fallout 2 CE animation.cc](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/animation.cc#L3020-L3110). On each opportunity, choose one of up to 100 visible standing actors. Wait `clamp(floor(20/N),1,7)` seconds plus 0–3000 ms. With no candidates use seven seconds plus jitter. The initial opportunity can occur immediately. Body clips play once on their authored clocks, then hold frame zero. The renderer estimates visibility from the actor’s world position and height. Scripted work, dialogue portraits and editor previews keep their own clocks.

Private stages must preserve packed takes when updating engine files. Use `install_walk.py` from this revision for a fresh stage. It also migrates the private weapon, civilian and survey timers. Do not overlay a public male.js onto a packed game. Test with `node --test servants/mapper/test_field_fidgets.mjs` and a private field run.
