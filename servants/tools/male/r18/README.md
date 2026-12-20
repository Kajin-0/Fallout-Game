# Reversible armor fit

These tools target the equipped actors in b2d9580806f69036e8b2fba92e32934c611791ff. The runtime keeps the original pose tables, clocks, attachments, cameras and cast code. Only the four outfits' WebP banks and their crop-local appearance stencils are regenerated.

## Edit

`shape.offsets` takes the original actor name, bind positions in metres and its original weight matrix. The functions select local areas in real coordinates. Amplitudes are in millimetres. `sparse` rounds once into the basis precision, records the exact difference and retains each touched original coordinate. `apply` validates the basis hash. At zero the result must equal the unmodified basis. The recorded sliders are Metal 0.98, Jacket 0.87, Leather 0.94 and Combat 0.90. Do not apply one resolution's indices to another.

* Metal rounds the outside upper arm and quadriceps and eases the elbow and the cloth below the belt.
* Jacket gives the front panels slightly more depth, with a slight change at the ribs and sides above the hem.
* Leather adjusts the upper arm and forearm transition and the short strip of hide above the pouches.
* Combat affects a band of trouser cloth above the knee. The shell, pack and limb plates stay fixed.

## Render

Use the project's existing male and identity modules, the original registered actor files, and the archived action, pose and run exports. The private recovery package holds the source manifest, fitted patches, Blender wrappers for the six older banks and a driver. No source art or private audio is required by the game beyond its packed assets.

`banks.py` processes a single actor, one bank at a time. It compares joint and prop transforms with the archived takes. It reads the old registration before substituting the fitted vertices for rasterization. Terminal variants retain their original face sets and receive offsets only where the original position is still present. The existing renderers produce the regular, run, light and ground pages. Existing page numbers and pivots are fixed, including shared rectangles.

`visibility.py` keeps the original material classification and projects skin and occlusion spans against the fitted surfaces. The join stage reuses the original head anchors, angle keys and unrelated actors. The lower-body check uses the project's separate leg ownership audit.

The environment uses the existing male tool conventions. Put this directory, the male modules, r14 and identity on PYTHONPATH. W points to an isolated working tree, W16 to the read-only basis checkout, O to private scratch, Q and R to the recovery workspace and R10 to the archived run sources. The private driver sets these and resolves the existing Blender, Python and Node dependencies. Keep the original sources and recovery output separate from Git.
