# Mountain roads and cave passages

With the private survey installed, ordinary pass and canyon appointments use the mountain book. The survey number derives from the existing stamp and card after the encounter, occupants, bearing and detection roll have been chosen. The game checks it again on load. Tickets without this field resolve as before. Desert stamps and mountain stamps are mutually exclusive.

The book uses survey names and elevations. Two different mountain files share a misleading header number. Their names and map addresses keep their contents separate. The roster enters only on the approach. It keeps the same formations and loadouts as other range fields. Inventory, map scripts, historical actors and scripted spawns from the original scenario are excluded.

Use the local passage grids at a cave mouth to descend or return. An interior has no road exit. The two approaches of the last cave connect through the lower level, each with its own return landing. The unused second surface of the first cave has no corresponding link. The road only continues from an outdoor perimeter. Use Home to center the view and F2 at the perimeter to continue the trip.

Keys for sibling levels share the appointment, approach and party. Each floor has its own region, residents, bodies, drops and traps. Changing levels keeps those records. Leaving for another stop retires them together. Crossing a grid costs zero additional minutes. Ordinary movement and combat clocks still run.

Run `node servants/mapper/test_highlands.mjs /path/to/installed/kit` alongside the desert and survey tests. This exercises old and new tickets, formations, walkable exits, paired links, camera bounds, shooting lines and the lifetime of saved regions. Local development builds without the authorized surveys do not exercise this route.
