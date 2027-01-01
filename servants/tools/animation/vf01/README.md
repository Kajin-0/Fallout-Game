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
