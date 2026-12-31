# Vault carry and cloth

The dressed bind surface is in metres with +Y forward. Apply `form.refine` after R14 on prepared Vault topology, before deriving any damage variants. It returns a new position and weight array. The narrow panel follows the waistband, lifts near the adductors, and gives the pelvis more influence along the joined rise. `form.cloth` defines the related UV paint field in millimetres. Faces, UVs, rest lengths, feet and the original wipe controls are retained. The private export `Vault-R15.npz` contains the two differences from R14. Reverse both for a complete comparison. The master’s shape slider alone changes the bind shape.

The rigid rifle carries from one socket 52 mm forward and 105 mm above the trigger origin. `carry.py` solves the eight-key track using shoulder rotation and the overhand wrist solver. Each interruptible stop starts with this socket. The receiver changes hands in the four-key stop. Raised and firing tracks retain their R14 transforms. `inspect_rifle.py` seats the support at 95 mm and adjusts the working pads on the two sweeps. `hands.py` adjusts only the sidearm index and thumb. The retired pistol surface and detail pass have been removed. Use the [shared sidearm](../../fidelity/shared_pistol.md) for held models. The rifle mesh is unchanged.

For another body, remap the panel to its own seam, waistband and inner thighs. Exclude rigid plates and recalculate each glove’s radius, sleeve and hip clearance. Fit the arm targets in actor space. Test all interrupts and the wrap at 7→0, including exposed and occluded sides. Check the shared seam independently from opposing thighs.

## Reproduction

Use the private R14 source inputs and the R15 review package’s `rebuild.sh` in a fresh scratch environment. The order matters.

1. Cache prepared R14 vertices, weights, prop meshes, tables and motion from the parent revision. Prepare original actor data and compile the local renderers.
2. Build UV maps with `surface8.py`. Bake all Vault groups, classic actions, R10 runs and lights. Reindex against the existing head catalog. Rebuild only Vault masks and reuse other outfits verbatim.
3. Create the temporary action library from `editable.py` with the ten affected rifle actions. Apply `master15.py` to the previous packed cast. The solver in `seat.py` adds intermediate elbow and wrist rotations, leaving all game sample times fixed.
4. Run `actions.py` in Blender against the reopened master. The 108 actions have 796 stored samples plus seven closure checks. The four additional free-run gather poses are runtime transitions. Run `seam.py` first on all 800 matrices, then on the evaluated cast with `-- between`. Both checks use the same original face IDs on both editions. The joined region contains inherited internal intersections and is reported separately.
5. Compare decoded banks, generated masks, hand and prop contacts and actual offline draws. Keep all source sheets, masters, recordings, standalone builds and audio outside version control.
