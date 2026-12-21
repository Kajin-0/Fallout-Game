# Courtyard dog

The original collared mesh stays private. Its SHA-256 is recorded in the model inventory and checked at bind time. The rig uses all 1,292,999 vertices, the original UVs and all three packed textures. The game camera shades the albedo with its own lights and ground pass.

## Rebuild

Run from `servants/` with Blender 4.4.3, a C++17 compiler, Python 3.11 with NumPy, Pillow and SciPy, and FFmpeg. Set `S` to the verified source directory, `F` to a new empty private output directory outside Git, `O` to a separate empty scratch directory, and `BL` and `PY` to the executables. Export those variables. The two sheets are read only by the review script.

```sh
test -f "$S/READY" && (cd "$S" && sha256sum -c READY) || exit 1
model=$(awk '/\.blend$/ {print $2}' "$S/READY")
g++ -std=c++17 -O3 -fPIC -shared tools/male/plates.cpp -o "$O/plates.so"
"$BL" --factory-startup -t 2 -b --disable-autoexec "$S/$model" --python-exit-code 1 -P "$PWD/tools/dog/bind.py"
"$PY" tools/dog/bake.py
"$PY" tools/dog/review.py
```

`Dog.blend` contains the editable in-place action. Select frames 1–8 for idle, 9–16 for walk or 17–24 for run. Only integer keys are sampled. The game advances the eight phases over 2.75, 0.72 and 0.425 seconds respectively. The sheets contain no playback rates. The locomotion cycles cover one and two standard hexes at the default character scale. Fore and hind pads use separate tracks. The camera projects a diagonal step to 42 by 32 pixels against an 84-pixel lateral step. A separate ground pass keeps the shadow anchored during suspension.

`bake.py` writes `art/dog.webp` and `engine/dog-data.js`. Each entry stores source rectangle and ground origin for the body and half-resolution shadow. The packer checks exact alpha after WebP encoding and transparent borders. The review script assigns each occupied reference pixel once, using connected silhouettes before nominal rows and columns. The comparison holds a fixed display scale per sheet. Stance error measures longitudinal travel of planted sole vertices from one sampled key to the next in world pixels. It excludes turns and changes of gait.

## Offline checks

Set `NODE_PATH` and `CHROME_BIN` for Playwright and Chromium. The movie argument is optional. The packer may generate a second, private audio edition when the local sound banks exist. Always supply both isolated paths.

```sh
node tools/dog/qa.cjs index.html
node --max-old-space-size=5100 tools/pack_singlefile.cjs "$F/Gate-Dog.html" "$F/Gate-Dog-Private.html"
node tools/dog/qa.cjs "$F/Gate-Dog.html" "$F/Courtyard.mp4"
if test -f "$F/Gate-Dog-Private.html"; then node tools/dog/qa.cjs "$F/Gate-Dog-Private.html"; fi
```

The route is in `data/zones.js`. The dog uses the active hex graph, yields to the player, pauses for combat and has no dialogue, inventory, quest or combat target. Saves persist its position, current segment, stop, heading and phase. Older saves initialize it on entering the courtyard.
