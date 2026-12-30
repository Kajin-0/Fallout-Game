# SCALE04 · Support points, tank paint and Workshop storage

Partial calibration for manual review. The gameplay baseline was 9b62664. The last change to the player was 8013107. The later translucent-edge fix runs at import. No change to the camera, actor registrations, campaign maps, plot or save version.

## Reproduce

* Use the [ARCH01 examples](ARCH01.md) with the reviewed private kit. Generate the seed 24 two-room farm. In F5 walk through both doors and click the locker. Cancel a deposit, put one cap inside, close, press F6, reopen, retrieve it and close. Shift+F7 restores the preview quicksave. Verify the player is down a cap, take it back and reopen the empty box. F7 still cycles the debug grid. Leaving the preview discards the session.
* Generate the seed 24 pump house. Open the street door, inspect the lower tank rim and use the tool locker. The former sheet number should be gone. The tank still occupies its authored footprint. Visit the irrigation turnout to check the dry stalk and the bunkhouse. Inspect the agricultural trees in Modoc.
* In campaign play use an ordinary Courtyard store from its working side. A deposit should remain in that store after closing. The two-way quantity checks are shared with the preview. Scripted inventory, ownership, locks, traps, one-way loot and quest callbacks stay with their original handlers.

The Workshop fallback used a dialogue about salvage and a transient set of open lids. The replacement stores empty or occupied stock in preview state by zone and placement. It checks reach and current ownership of the session again at transfer. Spatial fixtures use the existing body action and available lid/audio callbacks. Anchor-only maps retain their exact approach test. There is no import of preview goods into a campaign.

## Frozen population and decision log

The [indexed table](SCALE04.tsv) uses SCALE03 open placements, ordered by frequency and prototype ID. All 2,372 map and placement keys still resolve to the same prototype. Only the barn fair-flags-u placement had a rectangle change since that audit. Measurements here start from the integrated baseline. Its 1,398 catalog contacts, 742 scaled installations and 232 offsets are counted once each.

| Disposition | Definitions | Changed uses | Open uses |
| --- | ---: | ---: | ---: |
| Fully corrected | 3 | 11 | 0 |
| Mixed | 12 | 91 | 63 |
| Open throughout | 388 | 0 | 2,207 |
| Verified unchanged, fallback or retired | 0 | 0 | 0 |
| Total | 403 | 102 | 2,270 |

400 definitions still have open uses. The target of 380 resolved and at most 23 open was missed. No credit for a plausible fit or a retained installation. The separate tank repair is outside the table.

* All uses of console-back, pump-other and chimney received the fitted print. Selected loose uses of garden-tree, dry-plant, relay-press, plank-table, campbed, sunk-car, halfshaft, radio, relay-front, shelf-u, smashed-fence-section and staff-car changed. The last debris view is a complete wreck, independent of fence construction.
* Examples in native visible height units include 39.6 to 93.3 for the dry plant, 55.1 to 84.4 for the bed and 66.5 to 110.5 for the shelf. Separate scale overrides and mounts remain intact. 25 compact installations retain their old projected brush because nearby objects share the space. The shared berth test catches a lost projection on this path.
* 344 definitions and 1,869 uses have a frame and paired sheet. Another 21 and 229 have uncertain crop or paint. Both sets were fitted for diagnosis. 36 and 270 lack a verified native key. Nearest candidates from shape and intensity, including a crate for bottles, remain unconfirmed. The two Act I references are project artwork. The three siding-rail placements and one grant-board retain their existing addressing. A historical size for either has not been established.
* In the table the first remaining concern per use is listed. No key, Act I and Cell refer to the source groups above. Motion needs other keys or orientations. Outline indicates low silhouette agreement, Aspect over 2% residual and Support over one native pixel of lower-edge residual. Size and Mount need the local scale or supporting assembly. Seat marks a crowded placement. Join needs a complete group, Access needs a working-side test and Role needs confirmation of subject or physical use. A sparse tree can pass visual review of the trunk while an installed use remains open.
* No new certification for joined wall, pipe or rail families. A good front mask of a compact rotary pump cannot establish the pipe union. A file cabinet needs open states and clearance. A lever with pipe artwork, the basin with urinal artwork and a cot used as a garden bed cannot be assigned new roles from their names. Their story bindings remain in place.

## Measurement and replacement

The supplied archives passed their checks. The frozen character, projected grid and 197 reference are unchanged. One native pixel spans two compact units, then the independent grid projections give 84/32 and 32/12 world units. At the classic reference this gives 31 and two thirds intervals above the HUD and 31.5 horizontal pixels against a 32 pixel reference. Authored supports and the signed offsets of the original hex are different addresses.

[Silhouette fitting](../tools/map_sheets/silhouette_fit.py) uses half-alpha masks, a uniform scale and translation scored on the body and perimeter. Native contact is transferred through that transform. The [registration table](contact-prints.mjs) binds the resulting print to source, view, paint digest, pixel size, signed offsets and support. [Physical placement](physical.mjs) shares it across Mapper placement and play. The legacy footprint and cover profile remain authoritative. Auto-origin in [registered paint](../tools/map_sheets/registered_paint.py) is opt-in via JSON `"origin": "auto"`. Asset identity, view, state, declared density, reviewed digest, all alpha samples and frame checks still apply. For translucent edges that fail colour comparison after premultiplication, only a byte-identical enlargement passes the extra check.

| Samples | Median larger axis error | p95 | Worst | Median lower edge error | p95 | Worst |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 365 trial fits | 1.051% | 38.873% | 65.782% | 0.507 | 16.708 | 39.432 |
| 15 applied prints | 0.415% | 1.566% | 1.838% | 0.181 | 0.675 | 0.873 |

These are native mask extents and lower-edge residuals in pixels. The maximum computed support drift over 102 uses was below 0.000001 native pixels. This precision describes the transform. Irregular paint, shadows, true structural landmarks and inaccessible joints still require visual judgment. All six directional addresses and frame indices were decoded for 365 keyed views, giving 3,414 reads and 566 distinct-within-subject masks or rasters. 38 multi-key definitions remain held. No universal subpixel claim for joints or rendered animations.

## Tank and construction

On a private staging copy after the reviewed art overlays, run `python3 repair_tank.py KIT MASTER.DAT NEW_OVERLAY` from this directory. Merge its three outputs by atomic replacement into the isolated kit and refresh the install manifest. Never modify the masters or linked files in place. The approved overlay is required for generation with the tank. Existing documents still load. The original WATRTANK view has no printed sheet number. Only the affected 75 by 36 raster strip uses supplied native detail. The rest of the repaint stays intact. The corrected Workshop print uses the visible body with a 0.19 native pixel lower-edge residual. Older installed tank variants keep their separate size.

The generator checks reviewed paint identities, including leaves and floor pieces, and rejects stale fits and excluded paint even with a local approval flag. A whole-library heuristic screen covered 7,438 images. It found 780 edge and 139 separated-ink signals, which can overlap and include ordinary signs and thin supports. Selected risks were inspected. Only the confirmed tank number was removed. This is not proof of a contamination-free library.

## Verification and limits

* The private M01 installation verified 13,538 files and 174 aliases. All 1,441 catalog RGBA identities passed. Only the tank catalog entry changed. Source-kit QA fails on thumbnail bounds on both installed builds. Both omit 125 named thumbnail files and have 48 over the source limits. This source test was kept intact.
* Renderer placement transforms and editor rectangles agreed on 2,372 uses. Graphs, physical shapes, interaction bindings, collision, exits and strips compared unchanged across 420 published floors, 81 generated layouts, 81 alternate companies and three compatibility scenes. This is compiled coverage. Only representative views were inspected in the browser.
* 36 Node suites passed after extending the count test to check the previous 139 and the 15 new registrations separately. Six importer tests passed. Padded synthetic 1×, 2×, 4× and 8× trials passed for all 16 prints with unchanged metadata. The joined housing, moving leaf, incomplete replacement fallback and cutaway passed the browser checks. Camera round trips covered 1024×768, 1280×720, 1920×1080 and 1536×960.
* ARCH01 accepted 357 of 384 trials across four purposes. 27 constrained drafts were rejected. Browser QA covered undo, edit, export, reimport, F5, the seed 24 storage drill and a copied campaign save. The 13 inherited browser checks gave 12 passes. The Station merchant bookkeeping assertion in qa_save failed with identical baseline output. Journal creation, overwrite, deletion, restart, malformed import and export passed separately.
* Three unrecorded Courtyard walks per revision on the shared Linux host gave pooled moving median FPS of 17.89 then 20.66. p95 was 134.4 then 117.4 ms, p99 was 204.6 then 161.2 ms. Each had one stall over 250 ms. Load differed across runs. These results cannot establish a speedup.
* The review movies use deterministic 30 Hz input and rendering. Courtyard, Processing, same-map Stacks and the Gecko passages include unchanged controls. The detached legacy Stacks placement is separate. The most visible changes are in the farm areas and Workshop. No live Windows, every-quest, all-door, seat-by-seat reach or exhaustive visual clearance claim.
