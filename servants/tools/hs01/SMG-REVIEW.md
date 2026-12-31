# HS01 multi-outfit motion review

This directory contains numerical tooling only. Run the review against an authorised local motion bank and registered neutral surfaces. Keep the entire input and output bank outside the checkout. No action lookup or game renderer imports these modules.

Use Python with NumPy and SciPy. The optional millimetre contact grid uses the Python libigl bindings. Build the two diagnostic libraries in a disposable directory.

```sh
work=$(mktemp -d)
c++ -std=c++17 -O3 -fPIC -shared smg_pairs.cpp -o "$work/pairs.so"
c++ -std=c++17 -O3 -fPIC -shared smg_detail.cpp -o "$work/detail.so"
python test_surface.py "$work/pairs.so"
python test_pose_shapes.py
python test_smg_review.py "$work/pairs.so"
python smg_replay.py "$neutral" "$candidate"
```

The replay expects a neutral HS01 NPZ and one subdirectory per outfit under the candidate directory. Each action archive contains an ordered 93-channel control matrix `x`, `names`, `ms`, 76 rest pivots `rest`, evaluated positions `p` and bases `a`, the shared per-outfit hand calibration `socket`, `held`, rigid exterior `pose`, separate `mag` part transforms and a per-key part `count`. All 3D positions use metres except the first three socket components in millimetres. Channel angles use degrees. The replay fails on inconsistent controls, invalid rotations, nonpositive clock entries or a different FK result. Passing replay verifies reproducibility only.

## Regeneration

1. Obtain each actor's own upstream reference. For native 13- or 27-channel affine deltas use `smg_body.native_tracks` to apply each delta to its own rest anchor. For absolute 20-channel references use the matching neutral matrices. Preserve each take's sampled indices and signed registration.
2. Use `retie` for the native joint centres. Call `solve_body(Motion(rig), targets, neutral)` on upstream transforms. A held orientation target can be given in the wrist channel without moving its centre. Keep reviewed upper-body controls where available. The prop is never an arm-length constraint.
3. Use the approved field on its own original surface. For another outfit call `smg_binding.bind_native` on its own vertex stream and anatomical masks. Supply matching shell topology only for segmented hands. Transfer corrective samples with `transport`, smooth the influence field with `diffuse`, and evaluate `Native.deform`. Use separate regional donors for hands adjacent to the thigh. Check the rigid face and every newly posed surface independently.
4. Verify the operator's approved exterior digest before loading any prop samples. Use `smg_grip.volume` on the immutable receiver and `grasp` on the actual right-hand shell in wrist space. The relaxed option reduces imposed curl preference for tight fits. Confirm the resulting socket by triangle pairs. Integrated hands require a native palm tangent and proxy limits. Their independent pad contacts cannot be certified.
5. Use `finger_track`, `flank`, `inspection_corridor` and `support_contact` from `smg_track` where applicable. Use the source elevation of the lowest sole as the floor target, including airborne keys. Apply a single whole-pose vertical correction. Compose `hold` after FK. Preserve separately authored detached component centres, orientations and ownership changes. Interpolate only corresponding components. Release digit contact once the held component leaves the hand.
6. Preserve authored cue indices. Project the transformed emitter into each heading using the same depth buffer and camera as the posed surface. The detail raster takes projected geometry, face colours and corner illumination for an isolated diagnostic.
7. Enumerate the proposed review transitions with `actions`. Check interpolated controls with `Motion.inspect` before evaluation. Record any constrained backtracking. Check surface pairs with the existing HS01 policy and cross-tree `between` from `smg_pairs.cpp`. Both BVHs must index a single concatenated position buffer. Reserve separate face ranges for detached parts. Count shell joins, inherited cuts, fresh crossings and capsule flags separately. Sampling cannot rule out contacts between evaluations.

The private handoff contains the take resolvers, socket choices, camera adapters, coverage ledger and per-key limitations. An incompatible surface remains a review failure even when all required files decode successfully.
