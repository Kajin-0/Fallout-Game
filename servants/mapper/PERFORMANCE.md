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
