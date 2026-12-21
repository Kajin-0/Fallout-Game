# Vault City working details

## Story boundary

The [1998 strategy guide, Vault City map entries 10, 12 and 18–20](https://it.scribd.com/document/775841013/Fallout-2-Official-Strategies-Secrets-1998-text) describes Joshua awaiting sale at Servant Allocation. Corrections is a detention facility. A city day pass and permission to enter the Vault are separate. See also the [Vault City walkthrough](https://jansimek.github.io/fallout2-guide/walkthrough/vault-city/). These sources establish context only. They prescribe no uniform or universal pattern of confinement.

The Stacks, Second Auction, medical escort exception and these shift orders belong to this game's 2274 story. Halvorsen signs Lot 09 out to carry laundry tallies. Vance counts tags on return. The order covers the yard, Stacks and Courtyard barracks. It confers no Annex, underground or Inner City credentials. Other outer errands remain playable. The existing clock governs the story. Jora is a security detainee in Cell B pending transfer. She keeps her original identity in both placements.

## Bindings

| Private source stem | Character | Place and role | Combat |
| --- | --- | --- | --- |
| PrimitiveFemale | Nadia | Courtyard barracks, laundry | Unarmed, flees when wounded |
| PrimitiveMale | Rico | Stacks, water carrier and lookout | Unarmed |
| LongHairJacket | Vex | Stacks, Bell runner at the shed | Shared pistol |
| Vault13Female | Mira | Courtyard freight lane, free caravan hand hauling Redding freight | Unarmed, flees when wounded |

The four source keys are technical identifiers. The game displays individual names. Only the player has a Vault 13 connection in this cast. Mira's source key remains stable for saved games. The bake applies olive workwear with an unmarked back in rest space, leaving the supplied mesh and material intact. She gives an optional pass hint and carries no required item. Routine interactions with these four use overhead lines. Vex opens dialogue for the choice to report the sabotaged relay. The two reference WebPs are for visual comparison only.

The 11-zone roster and gate bindings are recorded by `qa_city.cjs`. The shipped Enclave sheet has no current world NPC assignment. Metal and T51b have no standing NPC assignment here but remain player equipment. Vest, Skirt and the other original actor sheets still have assignments. No additional Resident skin is registered in this snapshot. The audit covers the game's loaded banks and these four supplied models, without inferring what else may exist in a private library.

## Bake

Run from `servants`. Set `BL` to Blender 4.4.3, `PY` to Python with NumPy, SciPy and Pillow, `MODELS` to the checked source copies named above and `R` to the existing male pipeline reference directory containing `profile_targets.json`. The shared prop module loads that file during import. Keep source meshes, reference images and scratch outside the checkout.

```sh
set -eu
umask 077
export O=$(mktemp -d /dev/shm/vc-cast.XXXXXXXX)
export TMPDIR="$O" PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
export PYTHONPATH="$PWD/tools/city:$PWD/tools/male:${PYTHONPATH:-}"
export R
g++ -std=c++17 -O3 -fPIC -shared tools/male/plates.cpp -o "$O/plates.so"
for m in PrimitiveMale PrimitiveFemale Vault13Female LongHairJacket
do
  "$BL" --factory-startup -b --disable-autoexec -t 2 "$MODELS/$m.blend" \
    --python-exit-code 1 -P "$PWD/tools/city/extract_city.py" -- "$m"
done
"$PY" tools/city/atlas_city.py bake
"$PY" tools/city/atlas_city.py register
"$PY" tools/city/atlas_city.py portraits
```

Blender evaluates an unsaved decimated copy. The original UV coordinates and packed color map feed the shared CPU renderer. The caravan material is applied to the render copy before posing. The bake uses geometric normals and the game lights, with no source normal or roughness map pass. The Python rig solves legs against the ground, fits the upper limbs by connected sections and blends bone transforms with dual quaternions. Each sheet has 29 poses in six directions with separate half-resolution shadows at a common pivot. Portraits use a second high-density render with the full albedo. These are NPC sequences. They have no player equipment or identity swaps.

## Tests

Set `O` and `TMPDIR` to a private scratch directory, `CHROME_BIN` to Chromium and `NODE_PATH` to the Playwright installation. `node tools/city/qa_city.cjs` checks all packed addresses, real marker handlers, AI, impact, loot, migration, map and walking gates. It uses deterministic impacts and controlled fixture positions. The `clip` argument records real approaches and marker clicks at 20 fps using `FFMPEG`. No audio is captured. Keep all test output outside Git.

The full `tools/qa_servants.cjs` suite also needs the repository's `build22/browser.cjs` and an external `GATE_PROOF` directory. Its isolated save, combat and auction setup uses restoration to position the player. Admission is exercised separately in the city suite and the Stacks descent uses the real hatch button. `node tools/qa_vault_deaths.cjs "$O/deaths"` checks the preserved Vault combat animations.
