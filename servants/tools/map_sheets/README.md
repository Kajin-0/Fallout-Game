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

## AR01 JPEG returns and private build integration

Use Pillow and NumPy. Keep the original ZIP. Inspect every sheet against the original grid before using a byte-preserving copy with corrected filenames. For the first AR01 Gemini return, the terminal and mainframe names were transposed. The private working directory is AR01/return-gemini under the Fallout-Game artifacts root.

    python jpeg_review.py ../release reordered.zip fresh-review

Review the pairs, especially structure, letters, shadows, thin parts and palette effects. A silhouette score alone cannot approve an image. Record only reviewed cell IDs and their exact raw RGBA SHA-256 values in a private JSON object. The first selection is in approved.json with exclusions in held.json. Keep reviewed/ and ../release/ with the selection.

For subsequent private builds, after staging the current campaign and before verification, run from the private working directory with the tool directory in TOOLS and a disposable installation in STAGE.

    python "$TOOLS/apply_review.py" ../release reviewed approved.json "$STAGE" > applied-next.json
    cmp applied.json applied-next.json
    (cd "$STAGE" && ./WorldMapper --verify)

Use a fresh stage on failure. Include the changed survey index of pieces and new coat files in the next cumulative update. Preserve original mode, existing local city overrides, animation strips and native editor art. Run the private check.cjs against the staged game via the local Mapper harness. A campaign snapshot is only evidence for its recorded inventory. Reapply to later builds before shipping.

### Static frame registration

In a disposable private kit, run `python frame_fit.py KIT REVIEWS.json OUTPUT.json`.
The output must be new. Verify it before atomically replacing the staged
catalog and rebuilding the inventory. Review keys are editor IDs. Each
entry pins a survey alias, frm, signed cumulative offset, paint and inkHash
(decoded RGBA SHA-256), sheet align and an evidence note. The alias must be
a static first-facing frame, with matching sheet transfer and pivot. Review
other views separately. A control reason preserves the old drawing.
Only opt into optical fitting for a complete static silhouette where crop
margins disagree. No structural seams, rotations or animation frames.

The private catalog carries versioned frameFit records. Source pins use
floor(width/2) minus X offset and height minus one minus Y offset.
Divide survey extents by kitX and kitY once. Map the pin through the paint
rectangle or the reviewed visible bounds using a single uniform scale.
Keep art offsets separate from collision. Survey coats still draw inside
their existing original masks. Rebuild and review again after a hash change.

For keyed PNG and JPEG returns, use jpeg_review.py on matching sheets to
produce **candidates only**. Inspect all edges, nearby joints and contact
in the original scene. Only approved hashes can pass apply_review.py with
the exact original mask at triple resolution. Run `python -m unittest`
here and `node servants/mapper/test-frame-fit.mjs KIT` from the root.

### AR03 reviewed walls and tables

Use a fresh disposable private stage with current merged runtime modules and
installation checksums. Apply AR01 and finish frame calibration first. Retain
the unoverlaid donor for later calibration. Never edit a live build or feed
reviewed paint back into frame fitting. From the private AR03/return-gemini
directory, with STAGE an absolute path and REPO the merged checkout, run

```sh
set -eu
for module in servants/mapper/render.mjs servants/mapper/survey/finishes.mjs
do
  cmp "$REPO/$module" "$STAGE/$module"
done
bindings=$(mktemp)
"$HOME/numpy_venv/bin/python" -B "$REPO/servants/tools/map_sheets/stage_review.py" \
  ../release aligned seam/approved.json "$STAGE" > "$bindings"
cmp seam/applied-full.json "$bindings"
(cd "$STAGE" && ./WorldMapper --verify)
```

Require the reviewed 44 survey bindings and 24 editor brushes. Stop and
recheck source pins and rendered hashes on mismatch. Discard the disposable
stage if verification fails. Keep all inputs, output art and receipts private.
For partial strips on scrap and braced, the reviewed plan blends only the
interior join over 32 and 20 editor pixels respectively. Survey sections
retain the full remaster. Keep these edge settings with the pinned hashes. Preserve
the original-art toggle and test both render paths after staging.

### Placement contacts

Use the signed FRM pin for a free original frame. An authored recess may
locate the centre of a drain or the socket of a lamp instead of its remote
hex. In that case include an optional `mount` with a measured `contact`
pair in original frame pixels and a `reason` in the private frame review.
Both paint and original use the same point. Preserve `offset` and `pin`
for the underlying survey. Keep old dimensions for a proven fixed-pitch
instance by including `seats` entries with `id`, `x`, `y` and `reason`.
A different position, new ID or explicit frame edit releases the exception.
Inspect marker priority as well as walkability. Run the Charter look audit,
the frame-fit test and the installed brush and bath checks before delivery.

### AR02 reviewed scenery

Apply once after AR03 on a fresh private stage. The verified LD08 installed
build already has AR01 and AR03. Its inventory must stay unchanged. Use a
disposable copy. From AR02/return-gemini with absolute REPO and STAGE paths

```sh
set -eu
bindings=$(mktemp)
"$HOME/numpy_venv/bin/python" -B "$REPO/servants/tools/map_sheets/stage_review.py" \
  ../release reviewed approved.json "$STAGE" > "$bindings"
cmp applied-full.json "$bindings"
(cd "$STAGE" && ./WorldMapper --verify)
```

Expect 64 survey sprites and 27 editor brushes. Check the original-art
toggle, prior overlays, calibrated frame pins and the installed placement
inventory. Never silently accept a new crop, alias or hash. The older B
manifest lacks layer and editor keys. Its private plan pins each registration,
including explicit absence. Resolve any mismatch against the original sheet
and current editor assembly before renewing approval.

To reproduce review images in an empty directory, use jpeg_review.py
with --pinned, ../release, Remastered_2.zip and a fresh output directory.
Use pinned mode only after checking that cell locations and original sheet
dimensions match. On these sheets it avoids stretching isolated vent marks
or including generated shadows in the tank, drum and pipe boundaries.
Preserve original alpha including internal holes. Keep all art private.

## Registered texture overlay

Keep the calibrated kit and the private review directory immutable. Run this after the ordinary sheet review and environment overlays. A registered replacement adds pixels to the display layer only. Existing paint remains installed for fallback and picking.

1. Identify an entire approved frame, door strip, fixture strip or cycle by its current canonical key. Verify the source cell, view and orientation on the original and paired sheets. Compare silhouettes, extremities, painted shadows, supports and nearby joints at play zoom. Check every key. A crop of one segment cannot stand for a complete object.
2. Prepare a private JSON list with one row per texture. Set `id`, `kind` (`frame`, `leaves`, `fixtures` or `cycle`), `view` (catalog orientation, indexed strip [x,y] or cycle path), `keys`, `source` (original decoded RGBA SHA-256), `approved` (reviewed PNG file SHA-256), `file` relative to the manifest, integer `scale` (1, 2, 4 or 8) and `origin` (signed replacement pixel position of the source canvas upper left). A strip has one origin and constant key stride. Padding may change. Preserve every source alpha cell when reduced by area. Changed contours or substantially different paint require a separate registration review.
3. Run `python3 registered_paint.py KIT MANIFEST NEW_OUTPUT`. The output directory must be new. Stage its catalog and content-addressed PNGs together over an independent copy of that same kit. Replace files atomically and regenerate its verification list. Do not overwrite the canonical PNG, previous stage or any linked file. Rebuild from the unmodified kit for a different trial. Reapplying the same key is an error.
4. Load through Mapper, reopen the saved document and use F5. Compare original fallback, installed art and fresh texture loads. The survey compositor retains ownership of its source alpha and coat transform. Replacing a catalog display layer leaves separately registered historical coats intact. Inspect these independently. Full redrawing, split banks, city-specific masks, survey coats and actor atlases have their own review paths.
5. Run `python3 test_registered_paint.py` and the checks in [SCALE01](../../mapper/SCALE01.md). Log any rejected asset and keep its previous display registration until resolved.

### Connected paint

For a coupled housing, return and moving fixture, submit a single private manifest to the same importer. Repeat the ordered list of full addresses in `members` on every row, including the moving strip and its matching housing. Use one density throughout. Include each frame's `socket` from `socket(piece)` in the reviewed source catalog and each fixture's original array of x, y and rate. A missing strip, changed joint or altered key count invalidates the review. The runtime checks the declared set before drawing a replacement. Never infer the member list from texture names.

Run [the connected-room checks](../../mapper/SCALE02.md) with the original kit, each candidate density and a missing-member fixture. Inspect the whole lintel throughout motion. A stable outer bounding box can hide a rising corner.

### Native subjects and approved installations

Use [SCALE05](../../mapper/SCALE05.md) when a cell is a fragment, a different state, or a composite. Compare the guide at native pitch and verify the view, orientation, paint hash, and every relevant motion key. Assemble pieces from repeated MAP translations before measuring a complete painted subject. Do not align each piece independently. For a tyre or tree, record the casing or trunk correspondence separately from surrounding grass and crown. Keep the unfiltered comparison.

Use `silhouette_fit.fit` with explicit `regions` and corresponding `landmarks` where needed. Inspect the resulting edges and weighted errors. Keep offsets in native pixels. A passing fit alone does not approve an installation.

Run `python3 native_seats.py private/review.json private/native-views.mjs` and review the diff against the Mapper registry. The input array uses one row per reviewed ID and view, with the following fields.

* `id, source, view, hash, pixels, contact` identify the catalog brush, source frame, exact orientation, RGBA digest, raster dimensions and brush pivot.
* `canvas, subject, ink, pin, origin, unit` are the assembled native size, subject and raster boxes with exclusive upper bounds, native support, mapped raster origin and native pixels per raster pixel. Optional `parts` give companion identities, relative x and y, and the number of supporting observations. Optional `root` gives the native and raster trunk landmark.
* `identity, frames, agreement` are the independently confirmed source identity flag, motion count and measured fill agreement. Only static views are accepted here. Retain an existing animated bank and its offsets until a whole cycle is measured.
* Set `loose` only for verified standalone brushes without an existing shared frame. Each entry in `seats` requires a reviewed `key` (map ID / object ID), the old `scale` and `offset` if present and a positive `checked` decision. Record a physical `support` for an offset and any small `adjust` in world units. Keep clearance evidence private. Skip unresolved uses. Never transfer a seat decision by list position.

For a raster upgrade use registered paint over the existing canvas. Confirm placement with `node test-native-geometry.mjs KIT` from Mapper and compare `scale-audit.mjs` results, including transitions, vision, paths, cutaways and destination pins.

### AR04 production scenery

Apply after AR02 on a fresh private stage. The reviewed inputs live under
the private Fallout-Game artifacts root in AR04/production/review4. Use
that directory's manifest, which pins the installed originals and registered
brushes. Preserve the calibration sheet as a separate trial.

    R=/absolute/checkout ST=/absolute/disposable/stage bash replay.sh

Use the private receipt to check 63 survey coats and 20 editor brushes.
Do not apply twice. Keep the prior chair for D04-02 and the nine editor
exceptions in decision.txt. Verify the original-art switch with check4.cjs
through the local Mapper harness. Run qa_registration.cjs, test-frame-fit.mjs,
test-native-geometry.mjs and scale-audit.mjs on the matching kits. Compare
the full decompressed placement streams, map records, strips and transitions.
D11-03 inherits a fallen fence's cover, light and sound settings from the
registered donor. Map-level collision digests alone missed that difference.
Keep earlier overlay checks and local city overrides. Store every PNG, manifest,
approval, receipt and playable build outside Git.
