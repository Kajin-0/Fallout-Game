# Reference fit for the merged R19 armor

These tools are for the registrations and actor banks in b80bd3a7ed5def27f33f7e36940c40b427b65502. The same rig, meshes, vertex order, weights, materials, UVs, cameras, poses and clocks drive all views. There is no runtime scaling or gameplay change.

## Bind coordinates

Use the existing male tool environment with r20, r19 and r18 on PYTHONPATH. Start with the original ordered registration for the desired outfit and render resolution. Weight columns follow the same 20 bones as the preceding fits. Coordinates are in metres with x to anatomical right, y forward and z up. The local fields in lean.py are in millimetres. The final coefficient is 1 on every outfit. Use the default trial for production.

```python
from lean import compose, slider
from shape import apply

patch = compose("Metal", v, weights, faces)
current = slider(v, patch, 1)
merged_parent = slider(v, patch, 0)
original = apply(v, patch, 0)
```

The patch is a total offset from the original bind. Apply it once. The separate slider blends from the stored merged R19 positions to the current fit. Use a separate patch for each registration, including both historical Jacket proxy paths. The trial names soft, medium and strong select different combinations of the local controls. The final field includes additional contact and contour adjustments.

* Metal opens the arm gap at the side straps, seats the back closer to the body and reduces thigh width and depth. The central front contact, shoulder construction, belt and greaves stay in place.
* Jacket adjusts the depth on either side of the zip, softens the transitions into the sleeves and narrows the outer thighs.
* Leather eases the exposed arms and the back of the hide, with separate fields above and below the diagonal strap.
* Combat reshapes the sleeve and trouser transitions under the fixed shell.

## Rendering

Use the same local source maps as the previous fit. W is an isolated checkout, W16 the original registration checkout, PIN the merged R19 hash, Q the private work directory and O the render scratch directory. The separate private batch driver contains the original scene selection, motion extraction, conventional rendering and QA. Its recovery script checks all three bind positions in Blender.

After the six conventional banks for an actor are complete, run `python tools/male/r20/registered.py Metal` from servants, substituting the actor name as needed. The driver loads the merge's actual crop tables before using the existing CPU baker and stencil projector. A rectangle may only grow into unused space with a corresponding pivot adjustment. The atlas-space origin, timing, pose, scale and page size stay fixed. Keep the render and stencil records across actors. Once all four are complete, run `python tools/male/r18/visibility.py join` then `python tools/male/r20/registered.py lower`. Package the matching frames, appearance data and WebP pages together.
