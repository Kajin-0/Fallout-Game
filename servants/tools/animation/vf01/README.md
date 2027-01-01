# VF01 offline diagnostics

The retained P05 and P05-R01 surface solvers are diagnostic only. There is no runtime registration or asset installer. The native skin, pose stream, UVs and binding stay authoritative. Both corrections run on copies after native deformation. Omit the second correction to recover P05. Omit both to recover the native mesh.

The manifest pins the public modules, historical source fingerprints, parameter order and canonical private configuration digest. Private values, meshes, motion and reports stay outside Git. Keep the original private recovery archive with its checksums. A checkout alone cannot reproduce calibrated output.

## Replay from a verified private recovery

Use an isolated working directory on the original platform with the original native library build, input checksums and access to the accepted female masters. Set PYTHONPATH to include the checkout's servants/tools/animation directory. Pin the original Python 3.13.7, NumPy 2.4.2 and SciPy 1.17.0 environment and single-thread numerical libraries. Run from the directory containing body_skin.so.

```sh
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
python -m unittest vf01.test_frozen
python -m vf01.parity "$MASTERS" "$ARCHIVED_RENDERS" "$R01_RECOVERY" --workers 4
```

The last argument is the verified original private directory containing p05.py, fix.py, poses.npz and comparison.json. The loader checks historical hashes before reading numeric tokens as data. It never imports the private scripts. To save the sidecar locally, serialize vars(vf01.configuration(original_directory)) to private JSON. Frozen(mesh, path) accepts the directory or sidecar. Instantiate once, then call pair(pose, native_vertices) for the P05 and R01 outputs.

Parity requires byte-identical pose and full vertex array digests for both surfaces on 433 pilot samples and 112 original keys across 11 actions. Repeated poses reuse their result after verifying matching reference hashes. Treat missing inputs, a changed digest or a platform mismatch as an unverified replay. No changes to the live installation are needed.

## P06 offline harness

Use the same environment and private working directory. The P06 recovery adds the external matrix, pose banks, timing records, reserved motion locks and per-pose audit files. Verify their original checksums separately before replay. Keep those files private.

```sh
python -m unittest vf01.test_frozen vf01.test_harness
python -m vf01.replay "$MASTERS" "$ARCHIVED_RENDERS" "$R01_RECOVERY" "$P06_RECOVERY" --geometry
```

Replay checks the complete A, B and C schedule, shared neutral endpoints, rigid transforms, pilot and reserved motion identities and original D action keys. With the geometry option it also regenerates every distinct native, P05 and R01 surface and checks their full digests. Omit that option for a motion-only check. Check the independent reserved hashes before scoring, and report the three groups separately with split_results. The private action key map points into the original archives. indices samples exposure centres across repeated cycles, including short exposures.

The numerical helpers use caller-supplied geometry, neutral poses, bind edges, contact intervals, camera bases and projection scale. A released foot has no drift score. Pass root travel for in-place locomotion. Motion second differences include clip boundaries and can flag intentional holds or cuts. Review their neighbours before interpreting them as defects.

The contact detector needs a C++17 compiler. Build crossings.cpp as a position-independent shared library in the private working directory and pass the absolute path to Crossings. Each tested segment is the first edge of a face in spatial order. Stride reduces the sampled set. Every tested edge is queried against all triangle bounds, skipping shared endpoints and close bind neighbours. Counts identify strict crossings grouped by region. They exclude tangencies and coplanar overlap, may miss small intersections, and do not measure penetration depth. Compare with intended contact pairs separately. No vertex or gameplay updates are made.

### Optional surface experiments

The offline module `vf01.surface` solves a screened Poisson problem on
an explicit triangle mask. Supply a mesh with NumPy arrays `world` and
`faces`, a Boolean domain and two positive cotangent bounds. Use local
vertex order `domain.ids` throughout. Call `setup` once with weights
summing to one per vertex, lengths and a cutoff. Short lengths and the
outer ring act as hard constraints. For each pose pass boundary and soft
targets plus one 3×3 rotation per weight column to `reconstruct`. Scatter
the result only to `domain.ids[domain.j]`. For local rotation fitting,
call `local_setup` once and then `refine` with the same targets.

Run `python -m unittest vf01.test_surface` from the animation tools
directory with NumPy and SciPy. Fixtures are synthetic. The caller owns all
pose data, support masks, parameter choices and contact interpretation.
The frozen replay path and game do not import this experiment.

### Guided bending on a masked surface

For offline comparisons, construct a `surface.Domain` in a common rest space.
`bending.Extension(domain, bend, tether)` factors a screened thin plate
system once. Both lengths use the rest mesh units and can be scalars or
arrays in domain order. Increasing bend resists curvature changes.
Decreasing tether keeps free vertices closer to their target positions.

Pass a target position and a proper rotation for every domain vertex to
`fit(anchors, rotations, steps)`. The first pass transports the rest
gradient and curvature. Further steps estimate local rotations from the
last solution. Assign the result only at `extension.ids`. The adjacent
fixed ring supplies the boundary conditions. The caller owns the mask,
pose controls, falloff and checks for contacts and material distortion.
The solver makes no collision or injectivity guarantee.

### Offline joint isolation

Use `isolation.neutral_joint` to construct a matched control for a leaf
joint. Evaluate the same surface stack twice, once per pose. Keep the
original pose for rendering. Use `expand_guard` to protect the rigid core
and a topological margin. Build a `Domain` for the intervening flexible
strip with both boundaries excluded. Give `JointStrip` the guard and
rotation influence in domain order. Pass the control surface in parent
space, the joint pivot and the original relative rotation to `solve`.
Only the free vertices are returned. Assemble with rigid vertices from the
original and parent-following vertices from the control. Recheck boundary
strain, collisions and independent motions on the target mesh. All masks,
calibration and motion banks remain external. No runtime code loads this tool.

### Offline flexible interfaces

Use `transport.transport` on offsets from a moving joint's pivot, then
restore the joint rotation and translation. A bounded attachment field
can vary through space. The integrator evaluates the field along the
moving path and carries no state across poses, holds or cuts.

For two materials joined on a single surface, `transport.ContactBand`
can insert two distinct rows of vertices across selected mixed edges.
The intervening triangles maintain coverage and allow independent motion
of the rows. This is a compliant connection. It cannot reconstruct an
occluded second surface or provide frictionless sliding. Append
`rails(points)` to the original vertices and use `corners(uv)` with the
refined faces. Test correspondence and intersections on both topologies.
All masks, motion inputs and actor parameters stay outside this library.

### Separate skinned surfaces

Use `shells.check_closed` on each indexed surface before splitting UV
corners. It verifies paired edges, orientation, vertex fans and connectivity.
It does not detect geometric intersections. Test those in bind and in motion.
`split_corners` returns a source index for each draw vertex. Carry this
mapping through export and verify triangles and UVs again after import.
`pack_weights` prepares up to four normalized influences per vertex for
interchange. Keep higher precision weights and pose corrections separately
and compare evaluated outputs when testing motion.
