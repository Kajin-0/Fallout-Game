# SCALE01 · Local world registration

Manual review · integrated baseline `0e1a308` → filmed code `1683184`. The baseline includes the grounded Super Mutant work after [P06R3](../../docs/locations/vault-city/p06r3.md). The private comparison uses the same reviewed environment layers, actor pages, FX and SFX on both sides.

## P01 · Reference

The 640 × 480 reference devotes 380 pixels to the field. At 12 pixels per row this gives 31⅔ intervals or 1,013⅓ world units. CAM01 still multiplies both axes by field height × 12 / (380 × 32). The 84 × 32 grid projects to 31.5 × 12 at this reference. The horizontal pitch is 0.5 px short of 32 (1.56%). Extra width shows more ground. The 197-unit human registration, equipment and species factors, HUD and travel map are unchanged.

Measured the supplied archives at fixed direction and key, compared the old sheet cell and reviewed crop, then measured paint alpha. A source hex lies at floor(width / 2) minus signed x, height minus one minus signed y. An installed prop may instead use a specific contact. Preserve both. An ink box counts nontransparent pixels including drawn shadows. It does not measure standing height or clear passage.

| Source example, turn 0 key 0 | Ink px | Height relative to jumpsuit |
|---|---:|---:|
| Jumpsuit male / female | 28 × 63 / 19 × 60 | 1 / 0.95 |
| Wooden door / wall opening | 32 × 83 / 57 × 111 | 1.32 / 1.76 |
| Metal desk / upright locker | 82 × 55 / 34 × 87 | 0.87 / 1.38 |
| Double bed / rail | 105 × 95 / 32 × 56 | 1.51 / 0.89 |
| Brahmin / vehicle | 53 × 58 / 138 × 92 | 0.92 / 1.46 |
| Cart / pump | 72 × 55 / 147 × 120 | 0.87 / 1.90 |

## P02–P04 · Coverage and triage

| Compiled floors | Survey | Constructed |
|---|---:|---:|
| District records including old destinations | 4 | 14 |
| Other interiors | 41 | 108 |
| Other local floors | 44 | 123 |
| Published encounters | 0 | 86 |
| Total published | 89 | 331 |
| Generated layouts / alternate companies | 0 | 81 / 81 |

All 420 published floors compiled at 84 × 32 and 197. 138 have nonzero elevation. 226 of 656 directed edges change elevation. Three additional Courtyard snapshots cover legacy, work street and integrated buildings. Counts across these 585 cases include repeated locations. They cover 895,531 terrain placements, 121,520 object placements and 1,015 static actor records. Runtime visitors and spawned combatants are separate. Only a sample was played.

The 7,442 definitions comprise 1,441 catalog pieces, 5,997 survey pieces and four landmarks. 5,313 have a published reference, 5,378 have any counted reference and 2,064 have none in this inventory. Counted 1,902 registered survey coats, 446 city paint overrides, 188 prior catalog frame fits, 88 opening references, nine cycles and 142 strip keys including six leaf and four fixture strips. One source tile has empty alpha. Its 263 uses were preserved. The audit retains its identity without inventing bounds.

Two independent compilations on opposite sides of the change produced byte-identical map records, including hashes of movement graphs, collision, input objects, actors, exits and triggers. 114,379 published objects include 1,713 explicit image transforms. Every placement records its branch and override fields. Of 115,949 records with any listed override across all cases, many set only physics, ownership of a prefab or visibility. Categories overlap.

**Evidence still open.** A branch reason explains how a record renders. It cannot establish artistic intent. Among published objects, 2,347 still use default catalog contact, 1,052 retain a legacy scale and 239 use an installed offset. These 3,638 placements span 493 definitions. The private audit identifies them individually. The visual correctness of every one remains unproven. An identical key alone cannot prove that a fitted or mounted instance equals a freestanding one.

## P05–P07 · Changes

[Physical frames](physical.mjs) extend [the existing fit registry](frame-fit.mjs). The registry keys a complete view to the reviewed pixel identity, crop, source size, signed offset, measured ink and authored contact. [World placement](world.mjs) supplies the projection, collision, floor address and joint. The scene owns painter order, interaction sides, approach pins and open variants. Historical prints retain their registered grid. An editor pin or size edit keeps the frame basis in the map. Existing unmarked installations keep their authored units. No saves were rewritten.

For a complete newly measured single view, the source silhouette maps to 84/32 world units per native x pixel and 32/12 per y pixel. The measured fraction of the approved crop determines the amount of transparent margin around it. The apparent radius of the cast shadow remains tied to the existing support and foot. The pixel density of new paint never participates in this calculation.

| Corrected free variants | Published placements |
|---|---:|
| Two maize frames | 79 + 44 |
| Pot, stove, barrel and slatted box | 66 + 65 + 31 + 26 |
| Handcart and standing lamp | 42 + 27 |
| Worn and padded chairs | 22 + 18 |
| Tub, mailbox and striped cot | 22 + 18 + 16 |

These thirteen newly measured variants changed 476 placements on 175 published floors, plus 65 generated and 45 alternate placements. The turnout accounts for 24 of these.

**A second source of drift appeared in the brush comparison.** The survey draws approved paint through historical alpha. A freestanding catalog copy used the outer edges of the paint itself. Measuring 132 related pairs at play zoom exposed differences up to nine pixels, even with a constant camera. Registered loose objects now use the same historical canvas and silhouette for display, shadows and picking. The authored mount still wins over a remote ground hex. Raw painting remains available at legacy sockets. A new edit keeps this basis through export and reopening. Existing custom pins keep their saved basis.

The final diff includes 2,012 further changed rectangles on registered assets. Totals are 2,488 rectangles across 180 definitions on 326 published floors, 669 generated placements, 668 alternate-company placements and four in the additional integrated Courtyard snapshot. The turnout has 28 changes including the bunk, chair and storage. Counts measure rectangle changes. They exclude paint or mask changes that leave the rectangle untouched. The largest visible workroom correction is the stove. Its rectangle changed from 68 × 82 to 189 × 219. The slatted box shrank from 74 × 55 to 53 × 37. The cart grew from 173 × 131 to 190 × 148 including margins. Existing registered lockers and complete desk controls keep their own source contacts.

The turnout pump (173 × 146) shares a service bay with a fitted riser (37 × 120). A free pump source spans 386 × 320. Its full width would extend beyond the installed base and across the adjacent fitting. The compact pair stays pending joint clearance review. The 192 × 63 drain is a seated repeating strip. A whole bed cannot use a half-bed crop. The vehicle axle, 96-unit track run, paired elbows, floor runs, sockets, rooftop mounts, historical transfers, animated frames and explicit scale or pivot exceptions retain their recorded constraints. No changes to ground cells, story, fixtures, actors, maps or collision.

[Import and replacement instructions](../tools/map_sheets/README.md#registered-texture-overlay) cover registered stills and complete strips. The importer checks current frame, view, keys, signed origin, approved file, source identity, ink and per-key differences. The browser verifies the content and canvas, falls back on mismatch and uses the original mask for picking and shadows. Synthetic padded 1×, 2×, 4× and 8× resamples were private trials. Different subjects and substantial silhouette changes still require manual review. Actor banks and independently registered city coats retain their existing paths.

## P08–P10 · Assemblies, people and Mapper

Constructed U/V are (96, −24) and (64, 48), rise 194. Survey U/V are (126, −32) and (84, 64), rise 256. The basis ratios are 21/16 horizontally and 4/3 vertically. Joint pitch controls floor coverage, wall length, openings, roof corners and leaf seats. Neither grid was resized. Retain each joined family until a complete conversion can also move its boundaries. The projection suite checked 987 joins, 34 openings, 204 cameras and 68,734 pins. Browser seam samples had zero ground or roof holes. Foreground panels, mixed floors, cutaways, fixture cycles, door states, alpha and city fallback passed. This is sample coverage for painted junctions.

| CSS viewport | Field height | Projected column × row | Fixed Vault pose at all three stops |
|---|---:|---:|---:|
| 1024 × 768 | 608.50 | 50.44 × 19.22 | 23 × 111 |
| 1280 × 720 | 569.53 | 47.21 × 17.99 | 21 × 104 |
| 1920 × 1080 | 854.28 | 70.82 × 26.98 | 31 × 156 |
| 1536 × 960 | 759.38 | 62.95 × 23.98 | 29 × 139 |

At capture scale all six unarmed facings kept their destination rectangle, rendered height and ground contact through Courtyard → turnout → Courtyard. The table uses the controlled fixed-pose probe. A separate six-facing test missed the one-pixel target for facing 3 when Chromium sampled directly from a full page at one stop and a cached crop at another. At alpha ≥64 its width changed from 62 to 60. Reproduced in isolation with the same source and zero differences in the unscaled alpha samples. The full page and four-pixel-gutter cache are unchanged from baseline. Repeating at the world canvas resolution with medium filtering and then scaling the canvas to the field gave a maximum one-pixel width difference, 60 versus 61. This is a sampled two-stage rendering test. It does not certify every GPU or alignment.

**ENV01 camera check.** A stationary Vault character can still perform the occasional `free/Survey` gesture. At 1280 × 720 the third key reproduced the 73 × 104 px sample in the very same courtyard where the resting frame measured 21 × 104 px. The foot stayed at +8 px. A change of district clears the idle selection. The rendered check now waits for the field idle cue to clear before sampling, then compares source pixels across all stops and sizes. A cached frame can move to a smaller page, so page coordinates alone cannot identify the pose. The one-pixel bounds and contact tolerances still apply on the first eligible draw.

Story walks used ordinary controls. Outfit, equipped, combat and species checks sampled existing banks. The 109 comparison exercised 1,992 draws at both registered heights. No new animation, stride or timing rules were introduced.

[Mapper](editor.mjs), palette preview, ghosts, installation and play use the same display transform. Geometry-only tools can still work in raw document units. Before, 4,827 published rectangles differed between the editor and game, along with 1,031 generated and 1,033 alternate placements. After, all compared rectangles agree. Re-pin, explicit edit, save, reopen, brush and F5 passed. Region export, reopening and legacy draft recovery passed. At matched capture zoom the cart now draws at 139 × 108 in both views. The earlier pair was 96 × 72 versus 127 × 95.

## P11 · Repeatable checks

Run these from the Mapper folder with a complete private M01 kit and a new private report directory. The detailed output includes private placement data.

```sh
node scale-audit.mjs "$KIT" "$REPORT"
python3 ../tools/map_sheets/registration_audit.py "$KIT" "$REPORT"
node test-frame-fit.mjs "$KIT"
node survey/test-projection.mjs "$KIT"
node survey/test-drafts.mjs "$KIT"
node survey/check-edition.mjs "$KIT"
node qa_registration.cjs "$URL"
node qa_contours.cjs "$URL"
node qa_frame_fit.cjs "$URL"
node qa_scale_roundtrip.cjs "$URL"
```

Set `GATE_PROOF` outside the tree for browser checks. For density trials set `PAINT_CONTROL` to the shipping run’s registration JSON, `PAINT_DENSITY` to each factor and use separate evidence directories. The trials cover the cart, locker, door frame, rail, moving locker and door, and a cycle. The replacement trials passed with exact world rectangles, contacts and hit samples, at most one raster pixel variation, and a stable original fallback after reload.

[The paired contour regression](qa_contours.cjs) draws the catalog and corresponding survey subjects through the browser at each of the four field heights. Of 173 complete pairs, 22 use separately reviewed survey paint. At alpha ≥64, before counts within one pixel were 22, 30, 10 and 15 in the viewport order above. The largest discrepancy was 16 pixels. After, 173 of 173 passed at each height. 472 pairs of width and height matched exactly and 220 differed by a pixel. This compares visible dimensions. A deliberately different mounting point remains a different contact. The automated quota does not cover every installed fitting or unresolved variant.

Corrected three stale test assumptions in the survey and street checks. The linked edition includes approved stock dressing, the drum reassignment and Gecko edits. A reviewed coat can supersede its earlier paint. The integrated street has 18 prior stores plus the shared bunkhouse locker. The original projection test also exposed the new measured basis during development. It now checks that basis and matches the actual placement rectangle. The edition passed 45,737 assertions. One earlier Station save check still fails on three merchant restock fields. The baseline and candidate logs match byte for byte. Journal overwrite, cancellation, deletion, restart, empty state and import/export passed separately.

The focused suites exercised AP-limited escape, targeting, exit grids and fallback, the 600-second herd run, four worker crossings and returns, Toma treatment and recovery, female Use and cancellation, access refusal, permitted entry and the Annex terminal. No claim of native Windows coverage, exhaustive combat permutations, every character pose or visual inspection of every room.

## P12 · Delivery and limits

The controlled live test used three out-and-back sets per build, the same disposable morning save, 1536 × 960 Chromium viewport, CAM01 and private effects on the shared Linux host. Timings sample moving animation frames with no capture, encoder or other test from this task running. FPS is 1,000 divided by pooled median interval. Warm passes follow the first traversal in the same browser.

| Build | Moving frames | Median FPS | p95 ms | p99 ms | Over 250 ms |
|---|---:|---:|---:|---:|---:|
| Baseline | 249 | 19.65 | 129.0 | 164.9 | 1 |
| Integrated | 264 | 20.41 | 112.1 | 135.9 | 2 |

The baseline stalled for 361.7 ms on the first moving frame. The candidate stalled for 307.6 and 382.6 ms during the initial departure. Neither build stalled over 250 ms on the two warm runs. The extra initial stall remains unresolved. The shared host was less busy during the second series, so the higher measured FPS cannot be attributed to the code. Neither live run achieved 30 FPS. These complete series replace a terminated wrapper, overlapping measurements and a preliminary run before the contour correction.

The private review includes five initial sheets from the first correction, a contact sheet for the additional contour correction and three H.264 videos. The first sheets document that earlier stage. The final registration video supersedes the first After proof. The final game files match the filmed runtime byte for byte. The harness submits one real rendered frame per 1/30 simulation second, with the ordinary inputs and sound effects. No interpolation, padding, music or scale edits. The first pair starts in the same saved Courtyard and follows the pen, turnout and return. The two Courtyard walks begin at the same clock time. The before and after walk lengths differed by about one hex. The second walk took 67 additional samples and ended one game minute later. Turnout entry / return occur at 27.07 / 36.63 seconds before and 29.30 / 38.87 seconds after. The second take in each loads the same turnout save and runs for 463 frames through the workshops. Its 240 moving positions match, covering 44 traversable hex intervals at median 5.56 intervals per moving second. Separate controlled pose and forced district checks are excluded from the videos.

The stacked regional comparison uses the frozen baseline and final application with the same archived campaign copy. It runs through Gecko, the travel screen and Modoc. Ordinary keyboard pans select distant exits and then track the walk. The regional walks agree at 963 moving positions across 178 hex intervals. While returning from the long pans, the player's foot lies outside the viewport on 140 of those samples in each pane. Both Vault City walks keep the moving player in frame. All crossings are shown at native capture scale. Decoding the three deliverables found no repeated movement holds under the field-difference test. Menus, settled scenes and clock-only changes can be still. Both panes use 2,020 consecutive samples, omitting the candidate’s last settled sample. Three transitions differ by one frame. The game clock and landing positions agree at the final stop.

The change establishes a shared registration path, with measured corrections where the source is sufficiently clear. No blanket certification of physical size is justified. Of the 493 retained candidate definitions, 455 have a readable comparison frame. The other 38 lack a comparable frame in this audit. The private ranking uses per-placement differences in visible extent with extra weight for interactive instances. Examples requiring separate evidence include dry vegetation used at multiple cultivated sizes, the windlass with its connected outlet, an apparent lever sourced from a pipe, mounted lamps with explicit offsets, cropped tank assemblies, and the orchard canopy over approach lanes. Counts measure exposure, not a recommendation to enlarge those objects.
