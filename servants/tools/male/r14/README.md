# Vault fit and generic props

The Vault branch in `rig.py` applies `lower.fit` after bind cleanup, the original sculpt and the sleeve weight solve. Input coordinates are metres with +Y forward. The analytic fields use millimetres, mirrored across X. The high hip is at Z 915, the seat at 966, the saddle at 824–888, the inner thigh at 765 and the quadriceps sweep at 635–843. The soft gate runs from Z 536 to 1046 and ends at |X| 273. All offsets disappear below the thigh and above the waistband. `surface8.py` separately softens the two side folds in the cloth UV paint. No angle-dependent shaping is used.

`surface_check.py final` exports full-size coordinate and weight differences from the original Vault fit in `Vault-R14.npz`. The indices are a diagnostic set of affected triangle vertices. Use the arrays directly on the same prepared topology, adding to apply and subtracting to remove. The Blender shape key is relative to R9 sculpt. The rest matrices and UVs stay fixed. Use the weight difference separately to reverse the pelvis and thigh blend. Keep the wipe shapes relative to R9. Build damage alternatives after fitting.

For a later outfit, first register the waistband, inseam, greater trochanter, knee centres and rear seat in that outfit's dressed bind space. Map the envelope using local distances and exclude hanging hands, belt plates, hard shells and boots. Evaluate the field on garment vertices. Transfer only the local pelvis and ipsilateral thigh fractions. Check opposing seams, knees, stretching and garment clearances before making any new bank. Do not copy vertex indices across outfits.

`props.model` opts only Vault pistol and huntingRifle into the rigid section models. The input lengths, trigger origin, balance point and muzzle markers come from `arms.py`. The right hand sweeps the stock in `inspect_rifle.py`. The off hand uses the Vault-only underhand curl in `hands.py`. `brace.py` adds editable wrist and elbow keys between the stored samples. Each mesh remains a single rigid socket attachment. To opt another outfit in later, test its glove thickness, contact offsets, support grip, stock clearance, run and muzzle markers before baking. Rebuild light layers and any overlapping face masks with the same meshes.

## Rebuild order

Use a new private output directory, a separate temporary directory, the original R9 inputs, R10 poses and an unchanged R13 checkout. The private review package contains the executable sequence in `rebuild.sh`. The remaining files here contain no source sheets, private music or effects.

1. Prepare the rig and original pose cache. Build cloth maps and validate bind-space changes.
2. Run all four `batch9.py` groups, `classic8.py`, `bake10.py Vault` and `layers5.py Vault`. Join the groups.
3. Run `register.py`, then `identity/masks.py Vault`, `identity/masks.py join` and `register.py check`. This verifies the old camera catalog and reuses each other outfit's spans byte for byte.
4. Apply `master14.py` to a copy of the previous editable cast. Reopen for `identity/reopen.py` and `meshqa.py` separately. The latter writes hand samples for `audit.py`. Run `stride.py` in Blender and `rings.py` in the analysis environment.
5. Pack and exercise the game. `audit.py` verifies actual packaged images and tip coordinates. `study.py final`, `profiles.py` and `reel.py` use the stored rectangles and original sheets for review.
