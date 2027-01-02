# World Mapper 4.0 · The Northern Frontier

[Runtime selection and review checks](../RUNTIME.md) · Verify the installed baseline, source changes and actual character banks before recording.

[Build a location](../../docs/locations/AUTHORING.md) · Start from an editable landscape, building, cellar or settlement and verify it in F5.

**Build → Location Builder** · [Source setup, presets and CLI](../../docs/locations/AUTHORING.md#location-builder--detached-previews). Use a references profile for a new detached project. Save the recipe and the editable project separately.

**[M01 · Local survey workflow](survey/README.md)** covers the private geography import, source comparison, editable 2274 project and separate save shelves. Use `M01` for the campaign, `Edit-M01` for its maps and `Survey` for isolated inspections.

**[Recover a source layout](BUILDING-PLACES.md#recovering-a-complete-set)** in Build → Recover original assemblies. The local survey kit is required. In a plain map follow the survey yard link to work in a separate draft. Search by town, function, ID, FRM, PID, level, `paired` or `fallback`. In Assets, try `evidence-a` through `evidence-d` or `evidence-x` for native items. A combines records with contextual review, B is qualified, C needs manual review, D is unresolved and X is damaged. Search by ID to see the clipped collector.

Shift-click a card for the source scene, part selector, original art and named collections. Hover or focus to mark a favorite. Click a card and then the map to place the whole group. Ctrl+D duplicates, Ctrl-drag edits one part, Ctrl+Shift+G separates it and Ctrl+G groups a selection. Use **Capture** in a local project to save an independent variant. Ctrl+S saves in the browser. Reopen and press F5. Only captured project patterns use the 256 slots. Combine larger structures from adjacent units, checking shared walls and keeping each definition within 500 objects. Facing follows the supplied view. The original-art toggle is for comparison.

**[F05 · Four towns](frontier/FOUR-TOWNS.md)** opens the revised settlement project. Choose **Open → F05 · Four towns** or use `/mapper/?edit=f05`.

Open the editor at `/mapper/` on the local server. **Open → The Northern Frontier** loads the connected regional documents. **F4** opens the [regional desk](AUTHORING.md#regional-desk). **Open → Latchwater** composes a three-map agricultural example. To play the regional game from intake use **[M01](LEGACY01.md)** at `/mapper/frontier.html?m01=1`. The map editor and disposable F5 session keep their own work separate from that journey.

[Dry Wells](DRY_WELLS.md) is a connected Mapper study. See [field timing](PERFORMANCE.md) for a local, exportable benchmark. Mile Nine is a set of three independent workshop maps. Both use individual registered tiles and sprites. World Mapper edits the same documents the game opens. No private kit, source archive or audio is distributed here.

**Start a journey** from the M01 launcher. **F6** saves at rest and **F7** manages journeys. Keep the same browser profile, host and port to resume automatically. Keep your original files. Old development campaigns require a new game.

**Edit the town** in [World Mapper](http://127.0.0.1:8174/mapper/). Choose **Open → Dry Wells**, select a site under **World**, make a change and save. **F5** plays a temporary copy of the active site. Press **F5** again to return. Use **World → Play saved project** for a persistent playthrough of your local version. See [connected projects, architecture and CLI](AUTHORING.md) for construction, people, interactions, save compatibility and tests.

## Local launch

Use Python 3.10 or newer with Pillow 12.1 and desktop Chromium. Start at the repository root. Set `MAPZIP` to the read-only source and `REVIEW` to a writable directory **outside the checkout**.

```sh
python3 servants/mapper/import_kit.py inventory "$MAPZIP" "$REVIEW/source"
python3 servants/mapper/import_kit.py build "$MAPZIP" "$REVIEW/kit"
python3 servants/mapper/extend_kit.py "$REVIEW/kit" "$MAPZIP"
python3 servants/mapper/check_kit.py "$REVIEW/kit"
python3 servants/mapper/serve.py --kit "$REVIEW/kit" --editor --port 8174
```

The inventory is optional for launch. The base importer supports F01 through F03. For the regional game use the extension as well. It verifies the source archive and the local pack animal, preserves the original palettes, and appends only missing entries. An unused copy of the F03 kit is a valid starting point. Keep the old installation intact when experimenting. Import once. On subsequent runs only the last command is needed. Open [World Mapper](http://127.0.0.1:8174/mapper/) locally. The server binds to loopback. It needs no internet connection. For a remote desktop use an SSH tunnel to that port. Stop the server with Ctrl C.

### Portable review

For a portable launch, place the imported `kit/` and the tracked `servants/` tree together. Include the game entry, art, data, engine and mapper. Keep this folder private. Build the optional [standalone loopback server](portable/main.go) at the same level with Go 1.24 or newer. For example, from the source checkout with `REVIEW` set to that folder, run

```sh
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -ldflags="-s -w -buildid=" -o "$REVIEW/WorldMapper.exe" servants/mapper/portable/main.go
```

On Windows run **WorldMapper.exe** or **M01.cmd**. On Linux run **./WorldMapper** or **./M01**. The Python fallback is `python3 Launch.py`. All three default to the surveyed M01 campaign and require the corresponding private survey. Use `--editor` for the Mapper or `--edit-m01` for the editable edition. Port 8175 has separate browser storage from the source example above.

## Edit, play, return · Mile Nine

1. A fresh install starts in **Pump Works**. Open also offers the unchanged F01 Workshop and **Open Bay**. The [environment standard](ENVIRONMENTS.md) explains both designs and their acceptance walk. **R** switches between the roof and the cutaway. **C** shows collision. The gold hex marks the player start.
2. Search for a drum or a tyre. Click its card, then click the ground. Press **V** to select. Drag the piece, change its properties or press Delete. Hold Alt for free placement. Space and drag pans. Wheel zooms around the pointer. **F** fits the map.
3. Brush terrain independently. Use **Ctrl Z** to undo a stroke. **Ctrl Shift Z** restores it. **S** chooses a new start hex.
4. **Save** keeps the map in this browser and port. **Open** lists those saves and the original sample. **Export** downloads a JSON file. Open → Import reads it on another installation with the same kit. New starts a blank hardpan yard. The draft is recovered on refresh.
5. **F5** starts the current document, including unsaved edits, with the Vault character. Walk into the wide bay and across to the till. Exit through the narrow door. Click the parts chest outside. In F01 the door sits under the curved pipe and the chest beside the tyres. **F5** returns to the editor. Move a piece and play again.

Playtest keeps its campaign storage in memory. Returning discards the play session. Changes to the map persist in the editor. The campaign opens at `/mapper/frontier.html?m01=1`.

## Working with a larger kit

- Filter by collection, bank or layer. Search also matches IDs, tags and orientations. The set icon next to the collection list opens reusable sets.
- Drag on open ground to select by floor anchors. Shift adds or removes objects. **Ctrl G** links them, **Ctrl Shift G** releases them and **Ctrl-click** picks one member. Paste with **Ctrl V** at the pointer after **Ctrl C**. **Ctrl D** duplicates beside the selection. **Save set** keeps the arrangement in this browser for use on other maps. One drag or stroke is one undo step.
- The padlocks protect layers from picking, painting, pasting and edits, including history steps. Unlock those layers before undoing their changes. Locks are editor state for this document session.
- Select a prop and expand **Anchor & footprint**. Click or drag within its image to pin another point to the floor without moving the image. The ring shows the floor pin. Adjust collision radii in pixels and slope as a percentage. Orange blocks movement. Close the section to resume moving. Offsets alone shift the art.
- Drag a wall along its registered axis. Starts snap to nearby joints, including fractional spans. Ground and roof brushes sweep one, three or five cells wide. Set a shared room ID on the roof and its closing walls. Enable cutaway on the near walls only. Select room works across the wall and roof layers. Move the whole room to keep the tile grid. Pasting a roof makes fresh room identities.
- **P** traces a walking route from the start to the nearest hex in mint. The dashed direct sight line turns red and names the first blocker. The inspector flags isolated hexes, missing cutaway groups and unreachable containers. Sight and solidity are separate.
- **Open → Recovery** keeps one prior save per edited map and the last unsaved draft you switched away from. Save slots are independent of the bundled samples. Unreadable drafts are preserved separately when storage permits. Export a JSON copy before clearing local storage or changing ports.

## Contract

- [kit.json](kit.json) keeps the 65 F01 registrations. [garage-kit.json](garage-kit.json) adds 173. [settlement-kit.json](settlement-kit.json) adds 571. The original numbered cistern remains addressable for compatibility but is excluded from the 808 screened pieces. The importer streams 21 PNG sheets, checks their hashes and old layout references, then writes individual PNGs, thumbnails, category contacts and a catalog. It keeps the first bank in order. Rectangles use left/top inclusive and right/bottom exclusive pixels. Optional `clear` rectangles are relative. `isolate` retains the largest eight-connected shape above alpha 60 plus one pixel of source fringe. Terrain uses the same inset diamond mask as F01.
- [frontier-kit.json](frontier-kit.json) adds 632 registrations. The combined regional kit offers 249 terrain tiles, 54 roof tiles, 329 wall panels and 808 props after the legacy exclusion. The regional browser tests use the complete kit. Repeating track pieces align at one U interval. Use **End of track** for the termination. Wall lamps and framed panels carry a mounting tag and need a supporting wall and height offset. Most one-sided piers and damaged wall edges are trims, so inspect both joints before making a long run.
- The catalog carries SHA-256 pixel fingerprints, bank, family, viewing orientation, tags, review flags, anchors, footprints and logical wall spans. Wall `overhang` covers measured transparent margins beyond a joint without moving the ends. A closed door leaf is solid. An `opening` gives the fractional walking gap between the two jambs. Ground props marked `flat` cast no shadow. Grade B means usable for review, pending approval. Run `python3 servants/mapper/check_kit.py "$REVIEW/kit"` to verify decoded images, alpha and declared openings. Supply an original F01 kit directory as the second argument to compare the old records and bytes.
- [mile-nine.json](mile-nine.json) is an editable example of `servants.map` version 1. Terrain keys are signed tile addresses. Optional v1 fields are `bundle` for linked edits and `pivot`, `foot`, `slope` for per-prop registration. The room ID `group` remains independent. An object has a unique ID, a prototype ID and an anchor on the projected floor. The prototype determines its layer. A wall starts at a joint, a roof at its ground tile corner and a prop at its feet. Art offsets move the drawing alone. Instances can override their label, solidity, sight, cutaway group and parts-container behavior.
- [world.mjs](world.mjs) owns validation and geometry. Tile vectors are (96, −24) and (64, 48) native pixels. Roof tiles sit 194 pixels above their floor. Walk hexes use the Servants 84 × 32 stagger. The grid checks footprint interiors **and** crossings. Play uses the component containing the start. Moving the start can switch components. The editor shows isolated cells in red. A start under a solid object disables Play.
- [render.mjs](render.mjs) builds a transient ground cache from the tiles. The live renderer sorts individual objects and the Vault character, cuts foreground walls on entry and fades the roof locally when passing behind it. For a new room put its roof tiles and near walls in the same group and enable **Cut away on entry** on those walls.
- The local server serves the regular Servants entry with one extra preview bootstrap at `/playtest.html`. Play recompiles the working JSON into a temporary custom zone. It uses the engine's navigation, animation, camera, HUD and approach behavior. A parts container can be inspected and closed. It grants no campaign loot.

## Recheck

The first two tests run in Node alone. The other commands require the local kit, and the browser tools expect the running loopback server, Playwright for Node and Chromium. Set `CHROME_BIN` if needed. Store all proof outside the checkout.

```sh
node servants/mapper/test_world.mjs
node servants/mapper/test_drafting.mjs
node servants/mapper/test_world.mjs "$REVIEW/kit" servants/mapper/mile-nine*.json
node servants/mapper/overview.cjs http://127.0.0.1:8174/mapper/ servants/mapper/mile-nine.json "$REVIEW/overview"
GATE_PROOF="$REVIEW/mapper" node servants/mapper/qa.cjs http://127.0.0.1:8174/mapper/
GATE_PROOF="$REVIEW/edits" node servants/mapper/qa_drafting.cjs http://127.0.0.1:8174/mapper/
GATE_PROOF="$REVIEW/garage" node servants/mapper/qa_garage.cjs http://127.0.0.1:8174/mapper/
GATE_PROOF="$REVIEW/act" node servants/tools/qa_servants.cjs
```

The overview command accepts an exported JSON map and renders both views at native resolution. The browser test starts with a clean storage profile and blocks external network requests. It checks a blank yard, pointer operations, file and browser saves, rejection of invalid input, a real Vault draw, both doorway crossings, the parts chest and the changed road on replay.

## Boundaries

The desktop tool connects independently rendered floors via explicit transitions. Objects use the registered orientations and approximate authored footprints. The editor offers 60 steps of undo within one document. Map versions and kit references are checked on import. Unknown JSON fields survive a round trip. Browser storage belongs to the exact origin, including the port. Keep exported files when moving between installations. Mile Nine remains a disposable playtest. Dry Wells has its own residents, travel, quests and journey slots. Neither writes to the Act I campaign.

## Location Builder verification

With the source editor running as described in the [authoring guide](../../docs/locations/AUTHORING.md), run these checks from this directory. Supply local Playwright, CHROME_BIN and a fresh profile for any manual follow-up. The UI proof creates its own disposable context. Preview requests accept only the fields in [location-spec.mjs](location-spec.mjs). Invalid seeds, missing inputs and refused partitions cannot produce an Apply action. A new preview never patches a campaign document.

```sh
python3 -m unittest test_location_server
node --test test_module_layers.mjs test_survey_stamps.mjs ../tools/test-locations.mjs
node qa_location_builder.cjs http://127.0.0.1:8174/mapper/
BASEART=1 node qa_location_builder.cjs http://127.0.0.1:8174/mapper/
```

The server reserves two jobs with 90 seconds each. A cancelled request closes its connection, retires its process group and releases its private scratch directory. Changes to the current project, floor or workspace invalidate a pending response. Project changes remain normal browser transactions. A saved spec replays the initial draw only. Use project export to preserve edits.
