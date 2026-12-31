# J11 · RoadLocal

Use only the approved private SK01 P08 actor. The supplied Male_Junkie GIF matches the sheet 106 digest in originals.json. See A06 for the existing Passenger. J08 remains an earlier recovery point. The release keeps the native kit for gameplay, action clocks, unsupported actions and missing pages. No story hook or test spawn is installed.

The restored cast uses four body pages with the private registration. The rest bearing relative to the normalized 96-pixel P08 camera is transferred to the corresponding cropped 106 Idle cell once per facing. The model, signed offsets and display scale are shared through the motion. Store two texels per original pixel. The normal controls and game timesteps still drive the selector. Walk completes in one ordinary hex. Map extension to contact key five, not the earlier anticipation. Direct stops and turns use the ordinary pose resolver. The separate entry/exit study is for inspection. Both archive poses and both archive sequences stay outside the runtime.

## Private rebuild

First verify the P08 delivery inventory. Work in a new independent copy of the complete delivery. Set W to this checkout, A to a private output directory and T and TMPDIR to the same empty private scratch directory. Use the approved Blender 4.3.2 distribution on PATH, g++ with OpenMP, and a Python environment with NumPy, OpenCV and Pillow per the delivery. Run in the copy with autoexec disabled.

```sh
tool="$W/servants/tools/animation/road106"
sha256sum -c --quiet delivery.sha256
lib=$(dirname "$(command -v blender)")/lib
g++ -O3 -std=c++17 -fPIC -shared -fopenmp scripts/movie.cpp "$lib/libembree4.so.4" -Wl,-rpath,"$lib" -o "$T/movie.so"
blender -b --factory-startup -Y -t 3 master.blend --python-exit-code 1 -P "$tool/extract.py"
python "$tool/render.py"
python "$tool/pack.py" "$PWD" "$T" "$STAGE" "$A/runtime"
python "$tool/install.py" "$STAGE" "$A/runtime"
```

STAGE must be an independent private SFX M01 with the existing registered environments and cast. The installer accepts the campaign loader and packed cast at e3192be or the J11 versions, verifies the existing inventory, preserves all other banks and verifies the staged output. Only use a disposable stage. Keep the prior installation for rollback. For a newer module layout reconcile it before building. Keep the packed files, plates and production assets outside Git.

Run the mapper tests for road106, original strips, restored cast and actor layers. Verify in the installed game on the existing ford with the standard camera. Test cold landing, the unavailable-page branch and real movement and impact. Never add a showcase encounter.
