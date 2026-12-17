# Last Draw · Build 24

The supplied blue-banded 10mm JHP, red-tipped 10mm AP and NCR coins are embedded once per image as the original WebP bytes. The inventory displays the balance beside the character name. Loot shows a transferable stack, barter shows both wallets, and the Pip-Boy displays the player's funds. Existing saves keep the same numeric balance via the original `caps` field. Prices, ammunition rules and the Build 23 audio importer are unchanged.

## Verification

From the repository root, run `node build24/build24.cjs` and `sha256sum -c Last_Draw_24.html.sha256`. The builder checks the Build 23 input and all three source images against pinned SHA-256 digests.

Run `bash build24/regression.sh` with the Build 22 and 23 browser test dependencies and CHROME_BIN configured. The tests target the new standalone HTML. The audio smoke test uses a synthetic ZIP fixture. Private sound archives are separate from this release.

- 11 rendered image checks at 1600 × 900 inspect image bytes, decoding, layout and tint.
- Storing 13 NCR dollars leaves 137 in the wallet. Take All restores 150. Buying one AP round raises the count from 12 to 13, with 650 NCR dollars across both wallets.
- Offline browser checks cover combat, fullscreen, loot, barter, 576 kick cases and eight audio checks.

[Inventory](proof/inventory.png) · [Loot](proof/loot.png) · [Barter](proof/barter.png)
