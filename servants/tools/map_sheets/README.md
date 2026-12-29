# Round trips for private environment sheets

Run from this folder with Python 3 and Pillow. No game or installation is needed. Use separate private directories for all inputs and outputs.

```sh
python -m unittest -v
python sheets.py pack plan.json frames batch
python sheets.py split batch/manifest.json inbox review
```

A plan contains a square side in pixels, an opaque RGB key and full square grids. Each member identifies a single native PNG in `frames` and a source pin in the untrimmed frame. The following plan uses a synthetic fixture.

```json
{"size":768,"key":[141,206,215],"pages":[{"name":"fixture","grid":1,"members":[{"id":"sample","anchor":[12,25]}]}]}
```

Use integer source pixels from the original map palette. For a survey prop of size (w,h) with offset (x,y) use (floor(w/2) − x, h − 1 − y). A mounted fixture's pin can lie outside its visible pixels. Store the original art identifier, hash, facing, aliases and context as extra member fields. Keep the plan, manifest, native masks and actual pixels private. No sprite data belongs in Git.

Packing requires nonempty binary alpha, a distinct key, unique IDs and no repeated or reflected images. The page side must divide evenly by the grid. A page may specify a smaller positive integer `scale` to match related parts. Rectangles exclude the far edge. The forward transform is native point × scale + shift. For a uniformly enlarged return, divide by its enlargement, subtract shift and divide by scale.

Keep the original batch intact. Put only returned PNGs in a new inbox, with original names or an added `_remastered` suffix. Partial batches work. Use a fresh output directory for each run. The splitter accepts opaque square PNGs from the original side up to 8192 pixels. Unchanged cells must restore source hashes and pins. Changed cells retain their raw keyed slots and a provisional transparent crop when nonempty. The crop has its own pin. The key tolerance can miss contamination, erase similar colors or leave fringes. Geometry checks cannot certify identity. A warning or a clean silhouette still requires visual inspection. Compare joins, alpha, lighting and contacts in the source scene before requesting approval. This tool never registers or installs candidates.
