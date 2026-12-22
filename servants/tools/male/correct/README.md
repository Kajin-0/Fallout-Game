# Combat and sidearm bake

The parent registration is 3c99c1e. The offline tools use the established male
bake environment. Inputs include the original full Combat armature, its game
registration, the R10 run matrices, accepted R20 fields for the three other
fitted suits, and R21 upper-body poses. The private preparation script provides
the captures, paths and native rasterizers. Set W16 to the extracted parent
tree and W to the destination. Run from servants with correct first on PYTHONPATH.

* render.py checks the fixed performance matrices before rendering the five
  other looks. pages.py retains the existing crops when possible. The Peasant
  bank shares cells that are no longer identical and is repacked.
* combat.py and shell_weights.py change pose and weights on working copies.
  perform.py produces complete depth-tested exposures. reactions.py carries
  hands and the held item into hits and dodges as a unit.
* publish.py packs the new crops, projects stencils, restores aliases, and
  renders local discharge lighting. Alias page paths remain addressable by the
  release checker. Their image bytes are identical to the corresponding
  standard pistol page. The engine resolves the old numeric frames before
  appearance compositing and never loads the retired numeric gun pages.
* export.py and master.py write the action library and original-resolution
  Blender master privately. Select a Fit action. The master uses one timeline
  sample per key. Weapon attachments are separate non-deforming bones. The
  game renderer uses the registered hand surfaces and its existing lighting.

Run these checks after packaging. The receipt pins the material and geometry
buffers, decoded crop addresses, sockets and compressed sheets. Register new
receipts only after reviewing intentionally changed motion and image output.

```sh
"$PY" tools/male/correct/verify.py
node tools/qa_sidearm.cjs "$PRIVATE_HTML"
node tools/qa_pose21.cjs "$PRIVATE_HTML" "$O/pose21"
node tools/qa_motion.cjs "$PRIVATE_HTML" "$O/motion"
```
