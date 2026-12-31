# Bilateral sleeve study

The offline operator acts on one evaluated pose. It has no animation registry or runtime entry point. Keep the native control vector, rotations, hand shells, garment faces, rigid props and timing. Retain the previous evaluated surface and contact audit for constraints and rollback.

1. On a cast with an independently validated arm snapshot, construct `Register(original, snapshot, hand_weights)` from `smg_adapter`. It checks native body and full indices, bind, faces and effective weights. It uses the cast’s neutralizer before converting to the 76-transform binding. Use `register.work` as the actor. Other outfits retain their native actor.
2. Construct `Sleeves(actor)` and `Tension(sleeves)` once. For each pose, `register.apply(raw, positions, bases)` on the pre-sleeve surface supplies an absolute replacement target. Never add a rest patch in posed space or pass a previous sleeve correction into this adapter.
3. Use `sleeves.fit(previous, positions, bases, prop, previous_audit, target)`. Omit the target on casts with no replacement. Sections locate the elbow region for twist distribution. Shoulder plates use increased stiffness. Weights describe a deformation target, so applying the weights alone would bypass the material and contact constraints.
4. Apply `tension.fit(result.v, positions, bases, prop, result.audit)` and compare its audit against the original. This bounded relaxation acts in the registered material frame and protects contact neighborhoods. Report inherited failures. Store one reversible difference relative to the rollback surface.
5. Compare both neutral references when the neutral changes. Check joint errors independently of skin shape. Evaluate actual neighbors and wrap edges with the same procedure. A finite sample cannot certify continuous deformation.

Run `python -m unittest test_smg_sleeves test_smg_sleeve` here with NumPy and SciPy. The synthetic fixtures require no private assets.
