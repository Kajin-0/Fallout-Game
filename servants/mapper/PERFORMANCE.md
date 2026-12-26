# Field timing

## Reproduce on a desktop

Start the Dry Wells launcher. In a browser on the same computer append `?benchmark=5` to the address ending in `/mapper/game.html`. From the source checkout first run the local server described in [README](README.md). Windows also supports `py -3 Launch.py --game` from an extracted installation. Use the same browser, display size, power profile and zoom for both runs. Keep the game visible and close other graphics workloads.

The trial uses a fresh disposable visit. It sends Shift+Use clicks to the real signs for five loops from the yard through the square, works, yard, works, square, old shaft, lift and yard. Seed 227404. A route may cost an extra step around a worker. No position writes, accelerated simulation, campaign slots or network telemetry. Choose **Export JSON** at the end. One to eight circuits are supported. If the route is interrupted the report stops at the last complete crossing.

For manual input, append `?profile=1&stall=150` instead. This is ordinary play, including normal saves. Use F9 to download a snapshot without quitting. Choose a stall threshold from 16 to 2,000 ms. A report contains timing, counts, map keys and memory estimates. It omits names, dialogue, inventory and saved games. Inspect the file before sharing.

## Interpretation

- Intervals are distances between browser animation callbacks. A new input is measured from its event timestamp to the next callback. This excludes display scan-out. The automated sign tour cannot measure physical input.
- Isolated CPU samples include movement, residents, route search, scene submission and transfer. Some samples nest. Never add the scene and its own actor draws. Transfers include elapsed waits. A warm transfer reuses a cached ground and roof set. For a paired external test separate the first circuit from subsequent ones even when a surface was reused within that first circuit.
- The last 8,192 samples per category, 160 slow frames, 64 transfers and 120 memory samples are retained. Cumulative stall counts include older events. Hidden tabs suspend interval sampling. JavaScript heap is optional, browser-specific and distinct from process memory. Resident graphics memory cannot be measured from the Canvas API.
- Decoded source estimates and current tile estimates overlap. Surface and sprite caches belong to a single play session. CPU masks and fully decoded image sizes are upper estimates. Tiled standing and movement copies are at source resolution. The clock, gait, visibility graph and interaction radii do not depend on load time.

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
```

To test a local patch, repeat the first command at a new revision with `--base "$NEW" --dest "$DELTA"`. Apply with `python3 servants/mapper/portable/install.py apply "$NEW" "$DELTA" "$FRESH"` to create another directory. Read the counts for added, reused, shared and written bytes. The delta carries a complete target inventory and only its changed files. Copy from a verified local base. The installer never replaces that base or modifies browser records. Roll back by stopping the local server, starting the prior directory on its original port and importing its matching save export.

The installed `dependencies/` tables describe static region art, optional pages and source digests. Runtime gear, edits, standing and visual access can change what is requested. The launchers resolve byte-identical files through `ART-ALIASES.json`. A direct file URL cannot provide this service. Run the local launcher with `--verify` for an integrity check. This detects an incomplete extraction. It does not authenticate an unknown distributor. Audio is excluded from the pack inputs.
