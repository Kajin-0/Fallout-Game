# Local survey workflow

**Play** the private installation with `M01`. Choose `Edit-M01` to edit the
same assembled project. Choose `Survey` to inspect a source level without
a campaign record. Windows launchers use the same names with `.cmd`.
Linux uses `./M01`. A loopback server must serve the game, including artwork,
aliases and installed media. The Python fallback is `python3 Launch.py --m01`
with `--edit-m01` and `--survey` as alternatives.

## Three different records

* The local importer creates one project per input stream. Select a floor
  from the developer shelf. A jump moves only the inspection actor. A
  **Survey return** is an explicit inspection aid at a one-way landing.
  The importer never evaluates scripts or turns an archived person or
  container into a new campaign character or loot source.
* **2274** opens a working map with the original campaign IDs, dialogue,
  items and exit requirements. The project assembles against one exact
  prepared Charter digest. F7 accepts current M01 journeys. Older
  development saves require a new character. Keep the originals separate.
* **World Mapper** keeps drafts and project JSON separate from journeys.
  Select a floor under World. Hold **Source** or **F8** to compare the
  unedited floor at the same zoom. Release to return. Use **R** for roofs,
  **C** for collision, **P** for paths, **F7** to change physical layers,
  **F5** to rehearse or return. Roof tiles can also block the outdoor wind
  under World settings. Use **Ctrl+Shift+S** to export a separate project
  before regenerating the kit. Reopen a draft with Import. New conversions
  never merge hand edits into new source geometry automatically.

## Comparing a doorway

On a survey floor the two ground axes are (126, −32) and (84, 64). A native
160 × 72 panel therefore covers 210 × 96, and a default 148-unit figure
uses 197 units on every local field. Play compilation brings loose,
unadjusted kit props onto that basis once. Retain the authored pitch of
jointed runs and the fitted heights of mounted parts. Source frames
already have survey dimensions. The editor
can place either type beside the other. Only a hand-painted ground cut
receives a backing of its own material under clipped corners.

In play, the camera follows the boundaries marked on each floor. Where
there are no markers it uses the ground. An outlying landing, exit or
restored character can draw the view beyond a stop. The editor can still
inspect the whole sheet. Solid MultiHex fixtures occupy the centre and
its six neighbours. The importer reads the message number in the typed
prototype for container names and uses that name alone if the description
is missing. An old project export retains its own labels and geometry.

## Rebuild in a new private directory

Use a fresh copy of the approved base kit with its prepared Charter project,
catalog, thumbnails and art. Keep a second copy of the original inputs.
Use Python 3 with Pillow and NumPy plus Node. The checked conversion used
Python 3.13, Pillow 12.1 and NumPy 2.4. Run from `servants/mapper`.

Set `KIT` to the new kit, `D` to the authorized local archive, `PACK` to
the supplied remaster ZIP, `R` to private review receipts and `V` to a
new private working directory. Locations, numbered guide annotations,
layout bindings and media stay outside the repository. The binding recipe
requires the matching private receipts. A public checkout alone can run
the format reader but cannot reproduce a private campaign.

```sh
export S="$PWD" A="$KIT/survey" KIT
mkdir -p "$V"
test ! -e "$A" || exit 1
python3 survey/convert.py "$D" "$A" "$V"
python3 survey/joins.py "$KIT" "$V"
python3 survey/visibility.py "$D" "$A" "$V/index.json"
cp "$V/index.json" "$A/index.json"
python3 survey/door_frames.py "$D" "$KIT"
python3 survey/labels.py "$PACK" "$KIT" "$R/lettering.json" "$V/labels.json"
python3 survey/labels.py "$PACK" "$KIT" "$R/lettering.json" "$V/wide.json" --chains
python3 survey/register.py "$D" "$PACK" "$KIT" "$V" "$V/labels.json" "$R/accepted-adjustments.json" "$V/verified.json" "$V/links.json" --apply
python3 survey/infill.py "$D" "$PACK" "$KIT" "$V" "$V/wide.json" "$V/verified.json" "$R/accepted-adjustments.json" "$V/coats.json" --wings --apply
python3 survey/cycles.py "$D" "$A" "$V" "$R/cycles.json"
node "$R/resettlement.mjs"
node survey/weave.mjs "$KIT" "$R/placement.json" "$V/stitch.json"
node survey/check-edition.mjs "$KIT" > "$V/edition.json"
node survey/test.mjs "$KIT" > "$V/levels.json"
node survey/test-drafts.mjs "$KIT"
node survey/test-projection.mjs "$KIT"
node survey/test-ward.mjs "$KIT"
node survey/circulation.mjs "$KIT" > "$V/doors.json"
python3 survey/report.py "$KIT" "$V" "$V/verified.json" "$V/coats.json" "$V/tables"
```

The level report separates empty floors, geometry, walls and recorded
crossings. Check the unsupported ports table before adding any return.
The circulation test opens physically approachable leaves in waves. It
cannot approve quest gates or guarantee NPC traffic in a busy room.
Material receipts distinguish verified registrations, source frames and
unresolved matches. One painted piece can serve several definitions.
Counting definitions or repeated placements as new art overstates coverage.

For a fresh private distribution, retain its packed actor, identity, sound
and frame banks. Apply the approved aftermath installer once to a compatible
pre-upgrade stage. Run the [private dialogue installers](../../../docs/talking-heads.md)
for the approved R05 Escrow, R04 courier and R08 scout takes on that stage.
The matching installers live in `servants/tools` as `install_lenora.py`,
`install_buzzer.py` and `install_latch.py`. Preserve the dialogue frame they
share. Test the freight desk separately from the later mine conversation.
Rebuild both native launchers and check the Python fallback before creating
the final inventory.
Run `node survey/dependencies.mjs "$GAME"` on the installation for the
per-floor scenery files and hashes. The stock region manifest and this
supplement have different scopes. Actor motion pages are accounted for
separately. Check the extracted copy with `WorldMapper --verify`.

With Playwright and Chromium, set `GATE_PROOF` outside Git, set
`CHROME_BIN` if needed and pass the launcher's loopback URL ending in
`/mapper/` as the first argument to `qa_survey_scale.cjs`,
`qa_survey_panels.cjs`, `qa_survey_foreground.cjs`, `qa_survey_compare.cjs`,
`qa_survey_machines.cjs` and `qa_survey_fire.cjs` using Node. Set
`GATE_M01_TEST=1` for campaign checks, including
`../tools/aftermath/qa_live_stacks.cjs`. The fire check controls its die
roll and initial equipment. Keep it separate from ordinary journeys.

The M01 stock edition assembles the intake ward before validation. Saved
Mapper documents retain their own layouts. The plain F06 project remains
available for authoring only. The door importer adds only local strips to the
private index. Without them, the same doors use their two endpoint frames.
For recovery, restore the previous matching index and application together.

For the private M01 kit, run `node survey/test-ward.mjs "$KIT"` from
the Mapper directory to compare live doors with full reloads. Run
`node qa_intake_ward.cjs "$URL"` against the loopback address above for
preview, housing access and deliberate return checks.
Set GATE_ANNEX_SAVE to a real Annex export to check the indoor draw list
after import. A floor and clickable hotspot can coexist with a missing wall.

In the stock M01 start, the records wing and the three Stacks doorways
use the native grid. Only those two districts opt into city prints on
native pieces. Keep the reviewed private index with the kit. No survey
conversion or new art bank is needed. Preserve the Annex permit route.
From the Mapper directory, run `node survey/test-receiving.mjs "$KIT"`
for entrances, shots, reachable work and saved objects, then
`node qa_receiving.cjs "$URL"` for actual atlas draws, room cuts and
an indoor quick save. Optionally set `GATE_WARD_IMPORT` to earlier
intake and housing save paths separated by the platform path delimiter.

For corrected M01 on Windows use **VC01-P02B-Complete** alone. Close the
game and server. Put the extracted folder beside M01.cmd and run its
Install.cmd. It includes the Annex correction. Keep the folder for
Rollback.cmd. Preserve older patch backups. A verified current game
needs no changes. See the [private build procedure](../../tools/updates/README.md).

## Optional local Vault City print review

Start with a disposable copy of the verified cumulative M01 kit. Keep the
review ledger, guides, atlas pages and game data private. From this directory
use a C++ compiler, Python with NumPy and Pillow with lossless WebP support.

```sh
c++ -O3 -shared -fPIC guide_scan.cpp -o "$V/guide_scan.so"
python3 test-correspond.py "$V/guide_scan.so"
python3 test-transfer.py
python3 transfer.py "$D/MASTER.DAT" "$PACK" "$KIT" "$V/reviewed.json"
node ../qa_survey_transfer.cjs "$URL"
```

For new candidates use `correspond.original` and `search` on the old guide,
then `predict` with held-out landmarks reserved for verification. Check faint
tiles across repeats and narrow panels against adjoining cuts. Only reviewed
VERIFIED rows with matching page, frame and result digests enter the atlas.
A separate restore list selects original frames for incompatible kit coatings.
Keep the old index for recovery. Refresh the private inventory on the test
copy. Resuming from the old index disables the additional paint. The source
comparison, other towns, editing geometry and animated doors stay independent.

## Detached modular interiors in F5

Check the project at a closed door, on both sides, during the crossing and after walking away. Compare at equal camera scale with the original art switch. Editor cutaway remains a deliberate full wall cut. During play the detached GEN02 and PLAN01 unit courses, prefixed street lots and translated native shells with matching group and cap IDs retain the actual walls. A corner can still obscure a person. A whole frontage fading when the cap opens is a defect.

- Use the last committed player cell for the foreground side tests. Move the intensity mask with the interpolated player, including between two hexes. Use the object pin for the side test and the registered FRM pivot for painting. Apply prototype defaults to new walls. Only an actual placement exception can establish a transparency end. A corner label alone does not establish it.
- For the moving view, invert the native hex projection and pair original columns and rows independently. The eastern foot can project onto an adjacent painted diamond. A four-connected roof should have one distinct generated group. Keep the directional wall test independent of that group's reveal value. The roof gets its own local mask where it overlaps the player.
- Keep custom groups and imported sites on their existing paths. A recovered or renamed assembly may lack the generated group and cap convention. Check the actual play view after editing. The correction changes no serialized objects, travel rules, interaction contacts or floor geometry.

The reference is fallout2-ce e97087b, object.cc 1442–1483, 2815–2844 and 4949–5062, tile.cc 675–715, 854–889 and 1221–1430, and animation.cc 2568–2638. Mapper uses canvas alpha, a short roof fade and authored groups. CE uses indexed color mixing, tile flags and flood fill. Older kits without the egg data keep their soft fallback. Pixel values and animation timing can differ.

From servants/mapper, run `node --test test_survey_visibility.mjs test_module_layers.mjs test_survey_stamps.mjs`. The controls cover the complete source grid, directional cases including explicit ends, a moving mask, a translated non-unit roof, an intentional editor cut and stable depth.
