# Field timing

## Reproduce on a desktop

Start the Dry Wells launcher. In a browser on the same computer append `?benchmark=5` to the address ending in `/mapper/game.html`. From the source checkout first run the local server described in [README](README.md). Windows also supports `py -3 Launch.py --game` from an extracted installation. Use the same browser, display size, power profile and zoom for both runs. Keep the game visible and close other graphics workloads.

The trial uses a fresh disposable visit. It sends Shift+Use clicks to the real signs for five loops from the yard through the square, works, yard, works, square, old shaft, lift and yard. Seed 227404. A route may cost an extra step around a worker. No position writes, accelerated simulation, campaign slots or network telemetry. Choose **Export JSON** at the end. One to eight circuits are supported. If the route is interrupted the report stops at the last complete crossing.

For manual input, append `?profile=1&stall=150` instead. This is ordinary play, including normal saves. Use F9 to download a snapshot without quitting. Choose a stall threshold from 16 to 2,000 ms. A report contains timing, counts, map keys and memory estimates. It omits names, dialogue, inventory and saved games. Inspect the file before sharing.

### Across the city boundary

On Windows, extract the whole installation and run **NorthernFrontier.cmd**. On Linux run `./NorthernFrontier`. Append `?profile=1&stall=150` to the printed URL ending in `/mapper/frontier.html`. Use **F9** in the game or on the regional chart to download the current report. This is ordinary campaign play. Work from an exported save if the changes should be disposable.

The report separates the one-time catalog load, engine load, restoring a district, preparing a room and attaching its inhabitants. A total such as **leave city** includes the child stages. Transitions between two regional maps have their own timings under **trips**. The live sample and up to four previous sessions (ending at a restore or district return), plus the latest 128 boundary measurements, are retained until the tab closes. Read the first paint and final visual latency on the target computer. JavaScript completion cannot distinguish a raster or display delay. The report excludes character data, file paths and dialogue.

A delivered Auction ruling can prepare its disclosed departure during the slides. A later journey from the city can prepare a stop after it appears on the chart. This uses the adjacent-map pixel budgets and never applies a visit. Compare with `?profile=1&prefetch=local`, which retains ordinary between-map warming. With an existing Council export from `qa_north.cjs`, run `node servants/mapper/qa_departure.cjs "$url" "$council"` and repeat with `--local`. Both let 45 presented callbacks pass per slide. The game never waits for a minimum reading time. Immediate departure falls back to the usual required loads.

## Interpretation

- Intervals are distances between browser animation callbacks. A new input is measured from its event timestamp to the next callback. This excludes display scan-out. The automated sign tour cannot measure physical input.
- Isolated CPU samples include movement, residents, route search, scene submission and transfer. Some samples nest. Never add the scene and its own actor draws. Transfers include elapsed waits. A warm transfer reuses a cached ground and roof set. For a paired external test separate the first circuit from subsequent ones even when a surface was reused within that first circuit.
- A slow callback carries an `inside` table of synchronous game time since the previous callback. Compare it with `observation.tasks` (up to 256 recent long animation frames or tasks, when exposed). Times share a millisecond origin `t0`. A long interval with little measured work is an unexplained wait until a separate trace identifies its cause. No script URLs, input text or save contents are collected. Pass `--shift --profile` after the server address in `qa_shift.cjs` to record the same timing for the sustained navigation test.
- The last 8,192 samples per category, 160 slow frames, 64 transfers and 120 memory samples are retained. Cumulative stall counts include older events. Hidden tabs suspend interval sampling. JavaScript heap is optional, browser-specific and distinct from process memory. Resident graphics memory cannot be measured from the Canvas API.
- Decoded source estimates and current tile estimates overlap. Surface and sprite caches belong to a single play session. CPU masks and fully decoded image sizes are upper estimates. Tiled standing and movement copies are at source resolution. The clock, gait, visibility graph and interaction radii do not depend on load time.

## First room and camera trials

The first map tells the loader which held weapon, standing residents and walkers will be visible. They share image objects with the regular motion loader. The two highest priority held motion sheets for a Vault pistol use the usual bounded combat cache. The full source remains available. Scouting an exit builds an unoccupied ground plate in small batches. Moving a door invalidates that draft. A cancelled approach cannot change any game state.

A local experiment on the Dry Wells launcher accepts `?surface=local&benchmark=3`. The scene canvas follows the camera in integer steps. Collision, input, landmarks, shadows and ground share their original coordinates. The small difference at some antialiased edges is measured in `qa_view.cjs`, which also checks for exposed edges across a range of camera sizes. Remove the switch to return to the full canvas. F5 and the original district renderer keep their full scene.

An initial counterbalanced test used the same three-circuit sign tour, headless Chromium, Linux software rasterization and 1536 × 960 window for all four runs. Warm transfer medians were 41 and 42 ms for full size, 16 and 14 ms for the smaller surface. Movement intervals above 150 ms were 3 per 775 steps and 7 per 776 respectively. The full canvas stays the default. Later first-room and floor scheduling changes warrant fresh measurements on each platform.

## Finishing large bitmaps

In the mapper and field, each top-level tab shares a decoder worker. It only receives local encoded blobs and sizing options. It transfers ownership of the result to the original bounded cache. Large resizes use the same high quality option, native crops use the same source rectangle. If transfer is unsupported or the worker fails, the browser decodes directly. No additional atlases are installed. Append `?decode=inline` to an ordinary Dry Wells launch to compare, or use `?benchmark=5&decode=inline`. Inspect `cache.actors.decoder` in the F9 report to verify the path and fallback count.

`node servants/mapper/qa_decode.cjs "$url"` compares native and resized pixels on worker, direct and unsupported-worker paths. See the project README for local browser dependencies. A clean result tests these images in that browser. Compare frame intervals under matching conditions before adopting changes for another target.

### A short descent

The underground entrance is a short walk. Decoding a pair at a time can leave the next images waiting behind one large machine. Each available lane now continues independently within the existing speculative byte and object limits. Rerouting stops replenishment. A crossing may finish the remaining shadows on the same draft after its terrain has been painted. A moved object or a changed door invalidates the draft. The **resumed** flag distinguishes this case from a completed cache hit.

One temporary worker can paint the soft lip of a cave during approach. It receives the boundary and dimensions only. There is no sprite or floor transfer. The output mask is limited to 8,388,608 pixels and closes after use. Very large maps, missing browser support, a busy worker, inline mode and unanticipated crossings use the original fill. Premultiplied RGB can round once in the extra layer. In the Chromium stone test, maximum change was one level, with identical alpha. Asset and actor pixels are unchanged.

The trial records the initial floor under **first**. **warm** still measures trips with a prepared floor, including maps first seen on approach. **returns** measures actual repeat visits, including ones where a changed door or eviction required new work. The summary panel reports return latency and the number of prepared crossings separately.

Two Dry Wells circuits in separate cold profiles on the same software-rendering host put the first square-to-shaft transfer at 223 ms before and 122 ms with preparation. The second transfer took 65 ms in either profile. Both walks had zero moving intervals above 150 ms. The previous run had a 342 ms loading interval, the new one a 164 ms stationary interval in Works. These are observations from one short pair. The compositor and first active lighting pass can still miss a display interval. Use a longer tour for tail behavior.

## Regional pages and local installation

The local playtest bootstrap selects the regional motion loader. Ordinary district builds keep the original loader. Always keep bodies, item-independent overlays, sidearms and approved common run frames. Original district rosters are prepared before their synchronous crossings. Connected maps load specialist poses for residents on approach and for the player or their companion when needed. Restores reserve gear before adopting a character. The outgoing gun must still be available for the holster action on a new suit. Changing scene permits stale specialist pages to retire. The current group may exceed its soft limit. Resident page dimensions estimate potential RGBA, not physical residency.

Append one of these parameters to the mapper, direct game or campaign URL to compare configurations.

- `?quality=source` skips the world-scale combat cache. Native tiles and the full detail sheets remain available.
- `?quality=compact` reduces the budgets for combat and warm motion. It uses the same atlases, animation timing and rules.
- `?animation=eager` uses the complete previous motion loader. Remove the parameter to return to regional loading.

Run `node servants/mapper/test_motion.mjs` on the complete source to verify alias bytes, forced eviction and all original frame references. The browser test `qa_stream.cjs` exercises specialist gear, changing outfit, motion samples and restores with all three parameters. Use `qa_profile.cjs` for the same-origin movement and source pixel trial.

### Offline distribution

Build in a private exported tree. The packer accepts a local kit, a separate support directory with `bin/WorldMapper`, `bin/WorldMapper.exe`, `Launch.py`, `GO-LICENSE.txt`, `START-HERE.txt`, and an exact source revision. Never point it at an unreviewed working directory. Content and executable caches belong outside the source tree.

```sh
python3 servants/mapper/portable/install.py build --kit "$KIT" --support "$SUPPORT" --revision "$REV" --cache "$CACHE" --dest "$NEW"
python3 servants/mapper/portable/install.py check "$NEW"
python3 servants/mapper/portable/install.py measure "$NEW" district-outerCourtyard scales yard
```

To test a local patch, repeat the first command at a new revision with `--base "$NEW" --dest "$DELTA"`. Apply with `python3 servants/mapper/portable/install.py apply "$NEW" "$DELTA" "$FRESH"` to create another directory. Read the counts for added, reused, shared and written bytes. The delta carries a complete target inventory and only its changed files. Copy from a verified local base. The installer never replaces that base or modifies browser records. Roll back by stopping the local server, starting the prior directory on its original port and importing its matching save export.

The installed `dependencies/` tables cover the three workshop versions, the four original Dry Wells maps, regional maps including encounters, original districts and two intake pilots. Use `measure` without map names for the complete key list. Its totals count unique installed bytes in declared map dependencies and shared or pinned motion banks. A map record covers its terrain, registered set dressing, actor donors, identities and specialist weapons. District records also cover explicit backplates and roof files. The kit RGBA estimate covers full native source images, before any working-set eviction. Neither measure estimates GPU allocations. UI, code, effects and general inventory have separate costs.

Walking to a local exit scouts one neighbor. On the road the loader prepares a confirmed destination or a stop after it becomes visible. Viewing a quote does no map preparation. A prepared graph can be consumed once, only when the door and fixture key still agrees. Actor occupancy is resolved on arrival. `qa_road.cjs` pauses a trip and checks the exact fare, visit and clock before using the prepared floor.

Runtime gear, edits, standing and visual access can change what is requested. The launchers resolve byte-identical files through `ART-ALIASES.json`. A direct file URL cannot provide this service. Run the local launcher with `--verify` for an integrity check. This detects an incomplete extraction. It does not authenticate an unknown distributor. Audio is excluded from the pack inputs.

## Controlled field tactics

Use the local server with the project kit. Run `node servants/mapper/qa_skirmish.cjs http://127.0.0.1:8175/mapper/ --full` with a fresh GATE_PROOF directory on each revision. Without the switch it runs a 72-case sample. Use `node servants/mapper/skirmish.mjs first/engagements.json second/engagements.json` to match the initial positions, shots, armor, AP, casualties and turn costs. JSON includes the breakdown by arm, armor, loadout pair, site and start. Keep the revision alongside each file.

Each map uses five open or screened starting positions, two dice seeds and twelve gear combinations. One 38 HP player has either fists, pistol, rifle or SMG in the suit, jacket or combat armor. Guns start with seven rounds (sixteen in the SMG) or capacity if smaller, plus four in reserve. The driver approaches the closest clear hostile, bursts when available, switches hands when dry and banks unused AP. In the inspection, both patrol members are deliberately hostile. Play stops on clearance, incapacitation or after eight rounds. This measures pressure on one simple policy. A cautious player can leave. It gives no estimate of human win probabilities.

| Measured | eef6101 | 37471e3 |
|---|---:|---:|
| Cleared / down / unresolved | 153 / 197 / 250 | 149 / 217 / 234 |
| Down in suit / jacket / combat (200 each) | 107 / 89 / 1 | 108 / 99 / 10 |
| Enemy dead / civilian dead | 436 / 0 | 413 / 0 |
| Player shots / lost in jams | 4,480 / 256 | 4,360 / 249 |
| Player immediate AP / delayed step deductions / banked | 19,342 / 1,642 / 7,875 | 17,950 / 2,388 / 7,545 |
| Enemy AP deductions observed | 36,242 | 36,566 |
| Enemy ranged attacks / against cover / through solids | 2,579 / 201 / 0 | 2,364 / 607 / 0 |
| Median / p95 seconds per round within a run | 5.625 / 7.456 | 5.650 / 7.456 |
| Main-thread loop ms per round | 28.58 | 28.20 |

Turn seconds include the game's action timers sampled in 50 ms simulation steps. Loop cost includes decisions and synchronous work without intervening display callbacks. Neither measures desktop rendering. AP observations include reloads and movement. Enemy deductions at handoff are only counted if the same actor retains the turn. Check individual AP with `qa_squad.cjs`. The rig covers a screened line, reply to an ally, short magazine, two-round reload, friendly burst, AP retreat, spear and the driver's own fallback step. The aggregate harness has no companion. Its rifles had no spare ammunition. The revised harness registered 71 screened lines, 400 flanks, 1,299 moves to cover after firing, 122 pressure events, 83 evasive moves and 24 holds. The flour and inspection maps remain dangerous in a frontal exchange. Neither cleared in eight rounds under this policy.

`qa_handover.cjs` lends a rifle, six rounds and armor through the trade window, checks the ally walking with visible frame pixels and restores the loans after travel, restart, dismissal and rehire. `node servants/mapper/test_tactics.mjs` checks conservation with spent ammunition and incompatible reserves.

## Keep the port when changing installations

Close the old tabs and stop the launcher. Extract or apply updates into a
separate directory and verify the result. Start that installation with the
same browser profile and port to keep local saves. If an older launcher
served these URLs without cache controls, hard reload each entry point once
(Ctrl+Shift+R in Chromium). Clearing site data would also discard local saves.

The portable servers use the SHA-256 inventory as a strong ETag for each
immutable file, including the target of an art alias. The browser can reuse
unchanged bytes after validation. Timestamps can go backwards on a rollback,
so neither server relies on modification time. A generated playtest document
always comes from the current installation. Use the editor for project changes
or rebuild the inventory when packaging new files. Editing the contents of an
installed file in place would make its content tag incorrect.

Run `python3 servants/mapper/portable/test_cache.py --native /path/to/WorldMapper`
with a compiled launcher. The fixture uses identical timestamps for changed
content, checks fresh and unchanged responses, then rolls back at the same
address. Omit the native option to test only Python.

## Frontier movement at the South Yard

On large regional maps the default journey keeps the moving layer within 1920 by 1152 native pixels. A camera jump outside that layer redraws scenery and actors with zero elapsed time before presentation, even if a stationary character would otherwise wait for the next idle update. The ground and all picks stay in world coordinates. Add `?surface=full` to frontier.html to compare with the map-sized canvas. The district, standalone Dry Wells default and F5 are unchanged.

Use the `yard.frontier.json` export from `qa_frontier.cjs`. Run `node servants/mapper/qa_pavement.cjs URL FILE` and append `--full` for the control. Set a new GATE_PROOF directory for each run. Compare in full, default, default, full order. Check identical cell lists before pooling moving callback intervals. The diagnostic includes a count of scene blits and synchronous method timings. It samples the visible bounds even when stationary.

On one busy Linux software-rendering host, two runs per version, the same 78-step route went from 5,829,120 to 2,211,840 moving pixels. Median / p95 / p99 callback intervals were 35 / 65.2 / 104.2 ms over 1,019 samples and 33 / 62.4 / 101.2 ms over 1,070. Intervals above 150 ms fell from eight to five. The four walking stalls in each version persisted. Walking p99 rose from 102.5 to 107.5 ms. Counts over 75 ms combined rose from 26 to 28. Processor pressure ranged from 75–86% during control runs and 58–67% during bounded runs. The size saving is deterministic. Frame times on this host vary with contention.

## Survey and slot cost

Use one post-Fitch `carbon.frontier.json` export and `node servants/mapper/qa_soundings.cjs URL FILE` on each build. Use the same test harness throughout. This probe opens a separate development profile. Only the live route uses mouse moves, ground clicks and F6. Opening latency includes two callbacks and the driver. Tap latency ends at the next browser callback. Save time covers the synchronous key handler. The independent matrix reads the shipped graph and passes a copy of one fixed journey to the slot decoder. Compare the digest before comparing speed. It covers route points, time through each cell, risk, minutes and use of the passes.

A chart now computes its eight-way departure masks once per price table and retains three predecessor lists. Editing geography invalidates the whole table. The temporary search queue stores no save data.

In four software-rendered Chromium runs, control first and last, each version had 16 live saves, 320 priced routes and 80 fixed decodes. All four route digests matched. Median route time fell from 2.7 to 1.2 ms. Median fixed decode fell from 5.1 to 2.8 ms. Actual F6 median rose from 10.7 to 11.9 ms, worst fell from 43.8 to 23.1. Combined callbacks above 150 ms fell from three to one, but median / p95 / p99 intervals rose from 22.6 / 46.2 / 91.2 ms to 27.2 / 57.5 / 126.9. Process contention was high. End heap samples of 58–63 vs 50–63 MiB include the probe. These results support the search optimization. They do not establish an overall frame rate or heap improvement.
