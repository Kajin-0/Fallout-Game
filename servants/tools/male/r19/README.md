# Armor fit on the R18 bind

These tools operate on the existing registered and hand-prepared resolutions of Metal, Jacket, Leather and Combat. The stock assets, rig, takes, lighting and cell density are inputs. Use the R18 render environment, adding this directory ahead of r18 on the Python module path. Paths, registration hashes, Blender scene selection and the full batch driver are in the separate local source package.

## Shape controls

`athletic.compose(name, v, weights, faces, strength)` takes the original ordered vertices in metres and the original triangle indices. It reproduces the R18 layer before evaluating the new field in that space. The final coefficients for Metal, Jacket, Leather and Combat are 0.97, 1.05, 0.98 and 0.98 respectively. The optional trial parameter selects the tuned field by default. A non-final label gives the exploration field.

Do not apply the composed offsets to an already fitted actor. The patch contains the original and parent coordinates plus the total displacement on the affected vertex union. The following operations preserve the original float representation.

```python
from athletic import compose, slider
from shape import apply

patch = compose("Metal", v, weights, faces, .97)
fitted = slider(v, patch, 1)
previous = slider(v, patch, 0)
original = apply(v, patch, 0)
```

The mesh in each archived Blender scene is read only. The fit changes horizontal coordinates in bind space. The support is specific to each costume. Hardware limits the available shoulder and torso adjustment. The existing hand substitutions and damaged variants still use their original topology.

## Rendering and registration

From the servants directory, generate the usual six conventional banks using the composed patch. For each of the four actors, run `room.py NAME` then `rebase.py NAME`. Keep one actor active and retain the render logs from earlier actors until completion. After all four, use `../r18/visibility.py join` from the tool directory and `rebase.py lower` with the normal servants working directory.

* room.py uses the R18 CPU baker and the original placements. Where the wider contour would hit a crop boundary it enlarges that rectangle into free atlas gutters. It checks for overlap, any lost alpha, and a change in the sum of atlas origin and pivot offset. The old atlas page dimensions and all pose, scale and timing fields remain intact. The three affected tables are humanFrames, runCells and humanLayers.
* rebase.py reads those enlarged rectangles, projects the original triangle ownership labels against the new rendered frames, and compares each head anchor with the prior one in the same coordinate system. It translates the parent spans only for the comparison. A package with the new art needs the matching frame and identity tables.

No game code or per-view scaling is needed for this fit.
