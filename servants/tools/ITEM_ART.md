# Item artwork and verification

[The registry](../data/item-art.json) uses embedded FO2 PIDs as decimal keys. A PRO filename can have a different number. The custom section uses local IDs. A null runtime ID keeps a catalog entry outside the game.

The three numbers in `fo2` are inventory FID, ground FID and weapon animation class. A null class means a nonweapon. Class zero is meaningful. Check the base edition first and record patch differences separately. In Fallout2-CE e97087b9 see the item and weapon readers in `src/proto.cc`, the animation getter in `src/item.cc` and the enum in `src/art.h`. Check both art lists and the source artwork. Local role and original identity can differ.

## Imports and approvals

1. Preserve the original bytes, provenance, dimensions, alpha, hashes and variant history. Keep protected source files outside Git. Catalog and manifest rows describe provenance. Require explicit approval to switch variants.
2. Compare active and proposed art, including base goods, overrides, CSS data URLs, atlas cells, dialog icons, slots, drops and private overlays. Count identities, variants, conversions and exact copies separately. Preserve the accepted binding when uncertain.
3. Use `retained` for existing selections, `catalogActive` for a matching activeArt entry, `approved` for a reviewed substitution, `shared` for an intentional alias and `reviewProxy` for shared art awaiting a decision. Use `aliasOf` to name the owner. Preserve gameplay, costs, weapon state and timing.
4. A null HUD means no hand route. The world policy `inventoryProxy` records an existing UI drop. A separate world path requires verified media. The animation code drives the item record. The separate `vaultFamily` is the regression expectation for the calibrated review bank. A divergent secondary selector appears in `fieldAlias`. Verify real selection before changing any route.
5. Review the registry diff against the decision record. Record the SHA-256 of Node’s UTF-8 `JSON.stringify` of the parsed registry in `tools/item-art-lock.json`. Never refresh this lock to silence a test. Generate the offline projection with `node servants/tools/item_art.cjs --write --stage`. Inspect the diff. Generated art stays ignored. Commit only public-safe code, metadata, checks and instructions.
6. Build a fresh private candidate. Retain the previous build, sources, approval evidence, manifests, probes and restore instructions. Keep the active installation untouched until approved.

## Required gates

The portable assembler obtains its item file list from the checked registry. It excludes loose uploads and superseded icons and copies the approved WebP without transcoding. A full build requires the 17 by 10 lossless CLUB.FRM conversion. The digest is pinned. Keep private inputs and outputs outside Git.

Run from the repo root. Check the 20261225 acquisition manifest and all original copies on the import host. Retain that receipt separately when the raw batch is unavailable on a build host.

```sh
node --test servants/tools/test_item_art.cjs
node servants/tools/item_art.cjs --stage
node servants/tools/item_art.cjs --incoming "$ACQUISITION_REPO"
node servants/tools/check_ce_items.mjs "$MASTER_DAT"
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

The browser test uses a disposable equipment fixture. It checks source bytes, visible inventory wells, slots and paired Crowbar pixels with a hidden-image negative control. For the calibrated Vault candidate supply actual held observations as a JSON array with `id`, `hand`, `skin`, `code`, `pose` and `field` from the selected item, hand, skin, animation code, drawn pose and secondary cast selector. Use the matching bank. Check the actual drop and animation in a guarded campaign separately.

PID 20 uses the approved Crowbar illustration in both UI contexts, CLUB.FRM on the ground and the class 2 stick in the hand. Tool retains its pliers. Punch and Kick remain text only.
