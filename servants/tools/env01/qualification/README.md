# P26 qualification protocol

Use the eight P01–10 field guide centres in briefs.json, in order, on the original level-zero MAPs. One paired trial per brief. Use the first wilderness card of the matching land type in the pre-ENV01 deck at c8d3f60. Use the historical seed 227404 throughout, including the unmodified P25 tools at e0a7195. Never choose by fit. No encounter scripts, people, loot or travel links.

Give both trials the same native floor addresses, shell, infrastructure, water, surrounding context, entrance, route and protection mask. Translate the actual historical card by floor indices, preserving its directed axes. Project loose placements by converting their continuous U,V coordinates. Retain native object registrations. Record clipping, unavailable ground and vetoes. Include a control rendering of each unrestricted card so the effect of this transfer remains visible.

The P25 profiles are the closest available proxies. Desert uses road without adding a highway. Wilderness uses wood. Mountain uses rock. The yards use yard. Use the P25 corn-furrow brush on existing field supports at radius 10 and default density 50, centred on the median GAR2 plot. Coast uses bank. Do not retry a refusal with a different seed.

Score the intersection of the pre-existing ENV01 outdoor core and the transferred card. Count the same six natural roles per hundred hexes. Use median nearest neighbour in hex steps on the triangular lattice. Use total variation distance between normalized directed U and V floor-family adjacency histograms. Include unchanged supports and report the editable subset separately. Count a missing or undefined comparison as uncertified. Targets are distance at most 0.10 and absolute relative density and spacing differences at most 10%. Also require exact replay and individual round trips, intact routes, zero protection violations or unintended collision changes and at most 3% live FPS loss. Publish every scene and distinguish measurement from interpretation. No generator changes.

## Running privately

Use Node 22 and a clean checkout of the tested source. Keep DAT, the CE checkout, P01 data, the installed private kit and **all** working outputs outside Git. Set Q to this directory, ROOT to the checkout, DAT to the supplied file, CE_SRC to the verified source directory containing cycle.cc at e97087b, STUDY to the P01 data directory, KIT to the installed kit and TMP to an empty private scratch path. The Python extractor uses NumPy, Pillow and SciPy.

```sh
set -eu
umask 077
export PYTHONDONTWRITEBYTECODE=1
mkdir "$TMP/old" "$TMP/photos" "$TMP/checks" "$TMP/projects"
git -C "$ROOT" archive c8d3f608fd4bfd8653d7ed5e163c3d4c0da7abc5 servants/mapper servants/data | tar -xf - -C "$TMP/old"
cd "$Q"
node test.mjs
python3 source.py "$DAT" "$CE_SRC" "$STUDY" "$TMP/raw"
node build.mjs "$KIT" "$TMP/old" "$TMP"
node measure.mjs "$KIT" "$TMP/old" "$TMP" "$TMP/measure.json"
```

Use Playwright with CHROME_BIN set to a compatible headless Chromium executable. URL must be a private loopback Mapper URL ending in /mapper/ with the current private player, aliases and surveyed kit mounted. Run panels.cjs with TMP and URL. Run live.cjs with TMP, the output checks directory, first and last scene numbers (1 and 8 inclusive) and URL. Do not record or encode during live measurements. See the private handoff for the capture driver, media verification, and final trace.mjs and validate.mjs input contracts. Replaying the field documents does not require video or network access.

## Interpretation

* A reference is a static ground, wall and scenery reconstruction from the original archive. It omits actors, scripts, roofs, lighting and animated cycles. Use the old generator and P25 under the same current renderer for both arms. The unmodified historical wilderness generator combines fixed arrangements with seeded detailing. Its native loose card has its own bounds and blends. The paired transfer cannot preserve loose floor blending on the survey lattice. Never interpret its material names as native floor families.
* Keep the pre-existing infrastructure. Replace six classes of natural scenery only in the common core. Preserve context outside it. Choose the longest playable component by cell count and a shortest crossing between the two fixed offset goals on bare ground. Protect its buffer. Flatten only eligible EDG addresses. The route test uses identical legs, all graph waypoints and each restored working side. Count every gained walkable cell or edge and every removal unexplained by a newly placed movement polygon as an unexpected change.
* The field brush uses the middle entry after string sorting all GAR2 plot addresses in the core. Keep the result even on refusal. For scoring count visible source scenery contacts (grass, bush, tree, rock, crop and cactus) and the corresponding generated frame roles. Loose objects use an explicit proxy list. Zero-distance layers count. A zero reference median precludes relative certification. Use unrounded values for gates.
* Also reapply the whole recipe to the already reopened P25 result and compare a second full project digest. The individual edit probe starts over from the reopened document for each operation. Delete one generated member or substitute one eligible EDG address. Validate, serialize and decode with exact document equality. This checks the saved format. It does not time manual editing or test independent removal of fixed architecture.
* Use two full live traversals per arm, alternating ABBA and BAAB by site. Warm up for 35 callbacks, pool interval count over elapsed animation time and compare the after rate with the before rate. These are short headless measurements on a shared machine. The silent movie advances the real walk at a fixed cadence with camera tracking and cannot measure live throughput.


## Observed limits of this fixed set

Every paired route survived. All eight projects regenerated from the fixed inputs and on reapplication. All 206 added members and 1,067 eligible tile addresses passed individual round trips. These are 43 placed instances, not 43 distinct designs. No scene passed the density or adjacency target. Four met the spacing target. Two missed and two could not be certified (one original contact at the foothills, zero median with stacked urban marks). The road proxy left an empty desert crossing, while the yard proxy missed most cultivation. The field brush refused Gecko and placed two groups on the lower Modoc plot. The common mask excludes most of some old cards and preserves much original context, so these comparisons do not rank complete map generators. See the private P26 results for the exact counts and live timing spread. No production defaults were changed.
