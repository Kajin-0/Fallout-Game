# ENV01 | Outdoor reference measurements

Bounded research for the User, P01 to P10 only. Base c8d3f60. The private review belongs under the ENV01 artifact folder. No playable content, generator, art or imported project data belong here.

## Native census

Use Python 3.11 or newer with NumPy, SciPy and Pillow. From this directory use an independently verified local DAT copy, the unbound sites directory of the reviewed kit, and a private output path. The sibling bound document is used for a separate comparison.

```sh
python native.py "$DAT" "$SITES" "$OUT"
ENV01_DAT="$DAT" python -m unittest -v test_env
```

The reader validates object count and stream exhaustion on every MAP. CE reference e97087b9582f37075db347a89898887320753f8b, especially map.cc 1703–1735, tile.cc 581–598, 675–714 and 1097–1195, object.cc 1445–1463, 2337–2351, 2387–2433 and 2572, art.cc 832 and 1034–1141, obj_types.h 46–89. See the private methods for coverage, inferred masks, sample selection and limits. Arrays under zones are NumPy archives of big-bit-first packed masks indexed by native hex. They overlap by design.

No original data is required for the synthetic tests. Never put a DAT, extracted frame, survey, derived table, kit, review link or image in this tree.
