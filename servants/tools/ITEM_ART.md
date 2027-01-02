# Item artwork and verification

[The registry](../data/item-art.json) uses embedded FO2 PIDs as decimal keys. A PRO filename can have a different number. The custom section uses local IDs. A null runtime ID keeps a catalog entry outside the game.

The three numbers in `fo2` are inventory FID, ground FID and weapon animation class. A null class means a nonweapon. Class zero is meaningful. Check the base edition first and record patch differences separately. In Fallout2-CE e97087b9 see the item and weapon readers in `src/proto.cc`, the animation getter in `src/item.cc` and the enum in `src/art.h`. Check both art lists and the source artwork. Local role and original identity can differ.

## Imports and approvals

1. Preserve the original bytes, provenance, dimensions, alpha, hashes and variant history. Keep protected source files outside Git. Catalog and manifest rows describe provenance. Require explicit approval to switch variants.
2. Compare active and proposed art, including base goods, overrides, CSS data URLs, atlas cells, dialog icons, slots, drops and private overlays. Count identities, variants, conversions and exact copies separately. Preserve the accepted binding when uncertain.
3. Use `retained` for existing selections, `catalogActive` for a matching activeArt entry, `approved` for a reviewed substitution, `shared` for an intentional alias and `reviewProxy` for shared art awaiting a decision. Use `aliasOf` to name the owner. Preserve gameplay, costs, weapon state and timing.
4. A null HUD means no hand route. The world policy `inventoryProxy` records an existing UI drop. A separate world path requires verified media. The animation code drives the item record. Both player and secondary selectors use `vaultFamily` via `servantsHeldFamily`. Retain the documented exceptions for PID 241 (pistol) and 118 (rifle). Reject any new divergence. Check the actor bank separately from the family code.
5. Review the registry diff against the decision record. Record the SHA-256 of Node’s UTF-8 `JSON.stringify` of the parsed registry in `tools/item-art-lock.json`. Never refresh this lock to silence a test. Generate the offline projection with `node servants/tools/item_art.cjs --write --stage`. Inspect the diff. Generated art stays ignored. Commit only public-safe code, metadata, checks and instructions.
6. Build a fresh private candidate. Retain the previous build, sources, approval evidence, manifests, probes and restore instructions. Keep the active installation untouched until approved.

## Required gates

The portable assembler obtains its item file list from the checked registry. It excludes loose uploads and superseded icons and copies approved WebP and PNG files without transcoding. Keep the private lossless FO2 ground conversions in one directory. Use the basename of each registered world path. Include the original 17 by 10 CLUB conversion as `Crowbar20-items.webp` in this directory. The assembler verifies their digests. Keep private inputs and outputs outside Git.

Run from the repo root. Check the 20261225 acquisition manifest and all original copies on the import host. Retain that receipt separately when the raw batch is unavailable on a build host.

```sh
node --test servants/tools/test_item_art.cjs
node servants/tools/item_art.cjs --stage
node servants/tools/item_art.cjs --incoming "$ACQUISITION_REPO"
node servants/tools/check_ce_items.mjs "$MASTER_DAT"
export GATE_MELEE_BANK="$PRIVATE_INPUTS/melee"
export GATE_CLUB_WORLD="$PRIVATE_INPUTS/Crowbar20-items.webp"
node --test servants/tools/test_item_art.cjs
python3 servants/mapper/portable/install.py build --kit "$SOURCE_KIT" --support "$SUPPORT" --cache "$CACHE" --dest "$NEW_BUILD" --revision "$(git rev-parse HEAD)"
node servants/tools/item_art.cjs --installed "$NEW_BUILD/servants"
node servants/tools/check_ce_items.mjs "$MASTER_DAT" "$NEW_BUILD/servants"
(cd "$NEW_BUILD" && ./WorldMapper --verify)
```

Use the source kit before painting for a clean assembly. Use the calibrated environment overlays and normal cumulative staging for actual gameplay. Run the installed checks again after overlays. Check every resolved media path and alias.

Start the private M01 candidate on loopback. Supply Playwright and Chromium as in the Mapper checks. Use an empty proof directory outside the checkout.

```sh
GATE_PROOF="$PROOF" node servants/tools/qa_item_draws.cjs http://127.0.0.1:8175/mapper/
node servants/tools/item_art.cjs --installed "$NEW_BUILD/servants" --held "$VAULT_SELECTIONS"
```

The browser test uses a disposable equipment fixture. It checks source bytes, visible inventory wells, slots and paired catalog pixels with a hidden-image negative control. Source hashes must match exactly. Screen comparisons tolerate one level of channel rounding on at most 0.5% of pixels. For the calibrated Vault candidate supply actual held observations as a JSON array with `id`, `hand`, `skin`, `code`, `pose` and `field` from the selected item, hand, skin, animation code, drawn pose and secondary cast selector. Use the matching bank. Check the actual drop and animation in a guarded campaign separately.

PID 20 uses the approved Crowbar illustration in both UI contexts, CLUB.FRM on the ground and the class 2 stick in the hand. Tool retains its pliers. Punch and Kick remain text only.

## New goods and held-class reviews

Use the embedded prototype PID and flags for attack modes. Validate armor and magazine combinations and run the combat and save tests. Keep carry permissions separate from shop stock and resident loadouts. Exercise loot, drop, pickup, wear, equip, use and journal reload in a disposable campaign. PID 85 uses the Plastic Explosives PNG and PLSTIC ground art. The campaign mine remains a separate item.

Compare the primary player path, the same path without its priority review bank, and the registered secondary cast in all six headings. Record actual source rectangles, including transitions, release and recovery. A selector match alone cannot prove the actor has a clip. Require full-resolution modeled D, E and F takes on both player selectors. Validate the six directions, contact keys, physical scale, manifest and every page digest with mapper/portable/melee.py during assembly. The two male transfers retain their registered takes and fill gaps from their own modeled banks. Keep Ripper on its dedicated equipped rule. Never substitute an original actor strip for a modeled action. Flag missing clips and holds. Do not use another outfit's sprites. Keep source archive extracts and review-only overlays outside the repository.

For modeled melee changes, run `python3 servants/mapper/portable/test_melee.py`.
Collect the final body blits in the guarded campaign, varying both attack modes
where available and advancing the real reaction clock through Dodge. Use the
eight-field array documented in `servants/tools/check_melee_draws.py`. Pass
the private bank directory, installed servants directory and receipt file
to that script. It requires all five items across both transfer actors and
the five standard male banks, including the incoming and outgoing equipment
keys. Test the primary player and the independent backup entry separately.
Check the installed actor takes and cast templates against their public
counterparts whenever refreshing a cumulative player archive.

### Class E battery handling and armor DF

PID 160 keeps the same E staff as the other clubs. Its battery is a reload
accessory. There is no matching E reload in the checked critter banks.
The authored 13-key exchange follows the existing paid reload or NPC wait.
A successful free hand reload has a cancellable presentation clock. Inventory
management stays instantaneous. Do not put a second ammo or AP event in a
pose selector. The issue-suit page is an independent modeled add-on, outside
the original sheet registry. Check all 13 cells, the rejected reload cases,
empty and partial magazines, and both layers of each draw.

The four standard armor DF clips have 11 keys. Sample both sides of contact
4 separately and retain the duration of the existing order. Check the
ordinary and alternate knife controls, Ripper's own equipped rule, and
throw release independently. Include combatKnife thrust and the blue
VaultFemale exchange in check_melee_draws.py input alongside the previous
five-item matrix. Keep unaided NPC encounters separate from tests which
supply a weapon or pose. A successful scripted attack does not establish
that a resident has the item.
