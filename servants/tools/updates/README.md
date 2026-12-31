# Cumulative M01 update

The private VC01 build uses the two preserved releases as provenance for
private index data and the packed core. It checks their adjacent SHA256SUMS
files, reads the approved engine module from Git and requires the exact
final Annex inventory. Only the release builder needs these source inputs.
Keep inputs, inventories, scratch trees and output outside the checkout.

Run from this directory on Linux with Git history, Python 3.10 or later,
the verified base and a new output directory. The QA command needs pwsh,
a non-root account and a new scratch path on the base filesystem. Unchanged
assets are hard-linked. Keep the game and base closed during staging.

```sh
python3 complete.py "$M01" "$P02A_ZIP" "$P02B_ZIP" "$OUTPUT"
python3 test_complete.py "$M01" "$P02A_ZIP" "$P02B_ZIP" \
  "$OUTPUT/VC01-P02B-Complete.zip" "$SCRATCH"
"$SCRATCH/A M01/M01" --port 8175
```

The test extracts the delivery and runs the PowerShell commands from both
launchers. It covers the four input inventories, repeat use, rollback,
unknown files and a mid-write failure. The Linux verifier reads the same
inventory. Test native Windows separately. Follow the [survey checks](../../mapper/survey/README.md)
with a real Annex save before delivery.

Keep the cumulative folder and its validated Backup with the game.
Rollback restores replaced files and removes only listed additions that
still match the release. Earlier patch backups are independent. If automatic
recovery cannot verify the installation, stop and preserve the error, Backup
and Rollback.txt. Never bypass a hash mismatch.

## C01 cumulative road update

Use a clean isolated source revision containing the P02E, 9193ad5 and C01 merges. The build reads the verified corrected base, the two original update ZIPs and their sibling inventories, the P02C inventory and a verified private P02D installation. It reconstructs P02E including the packed overlays and checks the exact released inventory digest. The original C01-Complete inventory is also a supported start. Use Python with Pillow and WebP support, and set GATE_CHARACTERS to the supplied characters ZIP. The builder checks each member digest and embeds a temporary atlas only in the private installation. GATE_INTERFACE_ZIP must point at the original supplied Interface.zip. The update extends the shipped bank to match the four locker cues in the main packer, preserving the previous samples, score and extras. All outputs and scratch stay private. Use an empty output folder and an unused scratch path on the same filesystem as the base.

```sh
python3 encounters.py "$M01" "$P02A_ZIP" "$P02B_ZIP" "$P02C_SUMS" "$P02D" "$OUTPUT"
python3 test_encounters.py "$M01" "$P02A_ZIP" "$P02B_ZIP" "$P02C_SUMS" "$P02D" "$OUTPUT/C01-Creatures.zip" "$SCRATCH"
"$SCRATCH/M01/M01" --port "$PORT" --open=false
```

Qualification uses pwsh and the installed verifier. It covers corrected M01, A, both B states, C, D, E and the original C01 release, including repeat install and individual rollback. Retain the extracted Backup. Do not run older installers on the updated game.

## C02 road detection

Use an independent disposable corrected M01 for installer tests. Keep the survey, C01 creatures, X01, A05, A06 and A05-R02 installation donors read-only. Supply their verified full inventories, including the original private SFX and approved overlays. Build from a clean commit including 37996c5 and C02. Use the existing Python environment for original sheets, Git history, PowerShell and private interface input described above. Prepare a fresh private output directory outside Git.

```bash
inputs=("$M01" "$P02A_ZIP" "$P02B_ZIP" "$P02C_SUMS" "$P02D" "$CREATURES" "$X01" "$A05" "$A06" "$R02" "$OUTPUT")
python3 detection_update.py "${inputs[@]}"
python3 detection_update.py "${inputs[@]}" --test
(cd "$OUTPUT/install/M01" && ./WorldMapper --verify)
```

The build retains the verified A05-R02 actor pack and all A06 banks. It applies the travel edits against their common public ancestor and the private modules, including private road and survey eligibility. Unexpected runtime paths, donor changes and merge conflicts stop the build. Keep the single cumulative archive, its embedded inventory and the original backup together. After rollback use a save from that edition. Never chain releases.

## A07 road actors

Use the C02 inputs above, the original character archive in `GATE_CHARACTERS`, and the reviewed private pages described in [A07](../../mapper/A07.md). Use a fresh output directory. The builder includes the published C02 modules and accepts an installed C02 game in addition to the earlier bases.

```bash
actors=("$M01" "$P02A_ZIP" "$P02B_ZIP" "$P02C_SUMS" "$P02D" "$CREATURES" "$X01" "$A05" "$A06" "$R02" "$PAGES" "$OUTPUT")
python3 road_update.py "${actors[@]}"
python3 road_update.py "${actors[@]}" --check
python3 road_update.py "${actors[@]}" --test
(cd "$OUTPUT/install/M01" && ./WorldMapper --verify)
```

The check rebuilds the expected payload in private scratch space and compares every archive member under Payload. The installation test exercises each supported starting state, repeat installation and independent rollback. Keep the entire archive and its backup private.

## A08 road recovery

Use [the private completion recipe and test cases](../../mapper/A08.md) with
`recovery_update.py`. Keep the A07 actor pages and the unarmed rest correction.
The builder reconstructs the verified C02 and VC02 starting states. It accepts
the earlier M01 histories directly, without installing an intermediate release.
The input receipt for each starting state remains separate from the new file
inventory. The packed source is limited to the reviewed runtime changes,
including the civic files. If a later release changes a source path, reconcile
the overlays before accepting that release as an input. Verify installation,
repeat installation, rollback and the actual game after a cold restart.

## Cleanup

Keep the whole `ProtectedAssets` tree, all accepted production masters and any tree marked by `DO-NOT-DELETE.md` outside deletion, replacement, archiving and regeneration. Preserve rollback files, source archives, other installations and active work. Verify source checksums read-only and create independent outputs. Use `stage_guard.writable` before creating generated views and `retire_link` for obsolete temporary page links. Never walk a common ancestor for pruning. After verification record the owned scratch paths and evidence for each retirement. The guard covers path aliases. It cannot infer who owns an unmarked file.

Run `python -m unittest discover -s servants/tools -p test_stage_guard.py` from the project root.

## Restored cast

Run `restored_update.py --help` in the offline update environment. Use the verified road recovery installation and the private selection directory containing reviewed per-action metadata and pages. The installer reconstructs the stock ward from Git and checks its published inventory before combining it with the private cast. The source tree by itself has no plates.

- Use `--overlay` for a fresh private directory of replacements plus the complete target inventory. Create independent files for every write target.
- Use `--qualify` with a different empty output directory for one cumulative archive. It verifies the bytes in the archive independently of extraction, then exercises real install, repeat and rollback commands for each starting inventory. The retained installation is the browser target.
- For a previously built archive, use `--check` for a comparison with source and the reviewed pages. Use `--test` only with an unused install destination.

Verify the installed manifest, check the retained alias table and run the [character checks](../animation/restored/README.md). Keep the original strips, earlier private model banks, footage and the resulting game private. Report the application revision independently of later tests and notes.

### Standard Super Mutant and shared shadow layers

Use `mutant_update.py BASE WALK PALETTE COMBAT OUTPUT` with a verified private
M01, the three reviewed 109 directories and a fresh external directory.
For the cumulative installer supply `--prior A08-Restored.zip` and repeat
`--start M01_DIRECTORY` for intervening verified installations. Start with
the frame-calibrated AR01 and AR03 game including both partial editor walls.
The generator preserves the current catalog, aliases, sound and unrelated
registrations. It requires the packed source layout at 79427a5 and stops on
drift. Reconcile later source changes before rebuilding over another base.
Verify with WorldMapper and exercise install, repeat and rollback privately.

The R02 body and face are already in the approved bakes. Keep R08's held
page and eleven intermediate pages interleaved at twelve samples per anchor.
Use R10 once for the material bank, including Idle and the secondary Walk.
Override only blocks 4–8, 10, 11 and 40 with R11.2. Preserve native contact
5 for the punch and show extension 4 at that tick. Neither combat nor
movement reads back from the animation. An unavailable walk set falls back
as a unit. No atlas repacking, palette switch or runtime recoloring.

Run `node --test servants/mapper/test_{walk109,actor_layers,restored}.mjs`
and the Mapper browser check `qa_actor_layers.cjs` against the local M01
server. The test stages the existing relief road. Verify actual movement,
attack, recovery and reaction selection on this road after a cold start.
Keep all manifests, source art, packed data and evidence outside Git.

For the full installed receipt check, export `GATE_109_WALK`,
`GATE_109_PALETTE` and `GATE_109_COMBAT` to the same three input directories.
Run `qa_walk109.cjs` with the local Mapper URL and the usual external
`GATE_PROOF`. This exercises all 720 travel samples and 2,940 other cells.
Equipment checks use temporary actor copies, without granting new gear.

### Approved 109 equipment and dodges

For the R12.5 release start with the verified full SFX M01 containing
A08-109, completed frame calibration, AR01, AR03 and AR02. Check that
installed runtime modules correspond to the checkout. Keep the historical
A08-109 builder for reproducing that earlier installation.

Run the following with Pillow and lossless WebP support. REVIEWS contains
the five sealed A08-R12 through A08-R12.5 review directories. OUTPUT must
be a fresh private directory outside the repository.

```sh
python3 servants/tools/updates/equipment109.py "$M01" "$REVIEWS" "$OUTPUT" \
  --prior "$PRIOR/A08-109.zip" --start "$LD08" --start "$AR02"
```

Repeat `--start` for each additional verified intermediate full installation.
The cumulative installer requires matching M01 verifiers. Omit `--prior`
for the overlay alone. Retain actions.json and registrations.json privately.
Copy only the contents of overlay into an independent copy of the base,
verify its SHA256SUMS and run WorldMapper --verify. Qualify the complete
archive including repeat installation and rollback on a disposable copy.

The approval replaces blocks 4 and 12 through 37. Use the page digest
in the first review's registered JSON for R12. Its Actions.csv digest
identifies the previous production page. Follow the subsequent old and
new digest pairs through R12.5. Resolve unchanged pages to their reviewed
parents. Keep each action independently loadable. The packer counts
existing transparent margins toward a two-pixel filter guard, preserves
the entire sample rectangle and signed origin and independently checks
decoded RGBA. Identical cells can share storage even with different pins.
Timing arrays retain all holds. Existing per-class preparation, native
fallback, cast cache, two-plane shadow drawing and contact clocks apply.
Heavy Shot3 is registered for explicit requests. The M60 uses Burst.

Run the earlier 109 checks plus the following. Use the same three review
environment variables as above and set GATE_PROOF outside Git.

```sh
python3 servants/tools/updates/test_atlas109.py
node --test servants/mapper/test_equipment109.mjs
GATE_109_EQUIPMENT="$OUTPUT/registrations.json" node servants/mapper/qa_walk109.cjs "$MAPPER_URL"
node servants/mapper/qa_restored_loss.cjs "$MAPPER_URL"
```

Expect 4,440 registered directional exposures and 720 distance samples,
including 552 dodge exposures and 198 dodge anchors. Verify the first
landing and weapon returns in play. Keep any staged equipment local to
the browser fixture. This release does not grant items or enable loadouts.

## FX01 shared launcher presentation

Use the verified A08-109-R125 installation with its original signed pins,
equipment banks, map overlays and private audio. Build outside the checkout.

```sh
python3 servants/tools/updates/rocket_update.py "$M01_R125" "$FRESH_OUTPUT" \
  --prior "$R125_UPDATE" --start "$VC03_P04" --start "$VC03_P05" --start "$VC03_P05R"
node --test servants/mapper/test_rocket.mjs servants/mapper/test_equipment109.mjs
```

The three earlier directories supply original manifest ordering for rollback.
Omit the archive options for a staging overlay alone. Verify the copied game
with WorldMapper and exercise a cold NPC launch before equipping the player.

The combat resolver owns contact, spending, sounds, damage and eligibility.
The renderer samples the firing socket and target before reactions, then uses
the confirmed result or obstruction. The projectile reaches the destination
176.8 ms after release. Hits and wall stops use eight 48 ms blast cells.
An ordinary miss flies past without a blast. Check both shooters in all six
directions, a third-party target and the closed door on the QA range. When
replacing launcher art, recheck the native tube marks and joined 109 key 2
pins in modules.js against the new registration. Keep fixtures out of the game.

## Standard 109 falls and recoveries

Use the private VC03-P06R3 stage, approved R13.4 pages and verified FX03
archive. Supply each supported intervening installation with another
`--start`. Include VC03-P04, P05 and P05R for their original inventory
ordering, the FX03 installation itself, CAM01 and the later district releases.

```sh
python3 servants/tools/updates/falls109.py "$M01_CURRENT" "$R134_PAGES" "$NEW_OUTPUT" \
  --prior "$FX03_UPDATE" --start "$VC03_P04" --start "$VC03_P05" --start "$VC03_P05R" \
  --start "$FX03_BUILD" --start "$CAM01" "${ADDITIONAL_STARTS[@]}"
```

Omit the update arguments to stage only. Copy the contents of overlay onto
a disposable full copy of the input, then run WorldMapper --verify there.
Use qa_falls109.cjs with that copy and the source pages. The builder checks
the parent inventory, registration hashes and original WebPs. Each action
keeps its own page with a content hash in the filename. The existing 109
packer deduplicates identical rectangles, keeps the logical crop and signed
pin, reserves a two-pixel margin and checks every decoded cell. Publish the
inventory last. Keep the overlay, art, measurements and update private.

### Selective 109 replacement

Run from a private staging area with the verified J11 installation, sealed
registered-cell directory, J11 cumulative ZIP and a fresh output directory.

```sh
python3 "$REPO/servants/tools/updates/hybrid109.py" "$J11" "$SELECTED" "$OUT" --prior "$ZIP"
node "$REPO/servants/mapper/qa_hybrid109.cjs" "$INSTALLED"
```

Use the integrated revision with the five verified Downtown runtime files.
The cumulative update also accepts the parallel P10D installation directly.
The compiler checks donor and source digests, round-trips the decoded
exposures with signed registration, and preserves previous update paths
for rollback. Keep the generated overlay, inventory and cumulative ZIP
private. Use the combined browser check on this release. The earlier
walk and fall capture tools assume their original page layouts.

## Passenger J16

The frozen J16 source is at `4efc6fd`. Its original builder uses the RE01-P04 installation and cumulative ZIP. Keep the frozen J16 inventory and ZIP for the next package.

For the field idle update, build the [field stage](../animation/road106/README.md) from RE01-P04 and the approved private walk. Run the following against the frozen J16 installation and its cumulative ZIP. Use a new private output file named `M01-FieldIdle.zip`.

```sh
PYTHONPATH=servants/tools:servants/tools/updates python servants/tools/updates/passenger_update.py "$J16_INSTALL" "$J16_ZIP" "$NEW_STAGE" "$NEW_ZIP"
```

The builder checks the previous package and both inventories. It folds every starting state into a direct update with rollback to that state. Test install, repeat and rollback in disposable private stages. Keep the complete extracted update folder and Backup beside the game launcher. Never publish the package or its payload.
