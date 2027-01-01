# ENV01 | Outdoor reference measurements

For the final authoring contract, headless example and verification steps see [P30 handoff v1](P30.md). The research protocol below covers the earlier source study.

Bounded research for the User, P01 to P10 only. Base c8d3f60. The private review belongs under the ENV01 artifact folder. No playable content, generator, art or imported project data belong here.

## Native census

Use Python 3.11 or newer with NumPy, SciPy and Pillow. From this directory use an independently verified local DAT copy, the unbound sites directory of the reviewed kit, and a private output path. The sibling bound document is used for a separate comparison.

```sh
python native.py "$DAT" "$SITES" "$OUT"
ENV01_DAT="$DAT" python -m unittest -v test_env
```

The reader validates object count and stream exhaustion on every MAP. CE reference e97087b9582f37075db347a89898887320753f8b, especially map.cc 1703–1735, tile.cc 581–598, 675–714 and 1097–1195, object.cc 1445–1463, 2337–2351, 2387–2433 and 2572, art.cc 832 and 1034–1141, obj_types.h 46–89. See the private methods for coverage, inferred masks, sample selection and limits. Arrays under zones are NumPy archives of big-bit-first packed masks indexed by native hex. They overlap by design.

No original data is required for the synthetic tests. Never put a DAT, extracted frame, survey, derived table, kit, review link or image in this tree.

## Reproduction

Set DAT to the verified independent MASTER.DAT copy, SITES to the original kit survey/sites path, CE to the src directory at the exact commit above and ROOT to a new private output directory. Set OUT to "$ROOT/data". Install SciPy, NumPy, Pillow, Matplotlib, ReportLab and Playwright in a temporary virtual environment. Use Node 22 and a local Chromium executable specified by CHROMIUM. The browser intercepts local module and image requests without starting a server. No package installs are needed in the checkout.

```sh
set -eu
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
export OUT="$ROOT/data"
mkdir -p "$OUT"
python native.py "$DAT" "$SITES" "$OUT"
node mapper.mjs "$SITES/../../catalog.json" > "$ROOT/examples.json"
python study.py "$DAT" "$OUT" "$ROOT/examples.json"
python diagnostics.py "$DAT" "$CE" "$ROOT"
python views.py "$DAT" "$CE" "$ROOT"
python capture.py "$SITES/../.." "$ROOT/views/mapper"
python plots.py "$ROOT"
ENV01_OUT="$OUT" ENV01_DAT="$DAT" python -m unittest -v test_env
```

* **P01–P04** retain floor, roof, composite part, saved facing, static flag, pin and signed offset separately. Compare raw positions as multisets, including duplicates. Zero-ink wall and scenery controls are excluded from visible matches. Preserve their physical effects. A shared foreground can survive a change of surface.
* **P05–P06** select one representative per linked family for the reference and check sets. Extra cases illustrate dependencies and sensitivity. They carry no additional votes. The conservative core contains reachable open exterior and blocking faces beside it, two steps inside camera limits. It is a sampling mask. Broader reach, edges and backdrop remain separate. Report same-type placement distances including stacks and occupied-site distances separately.
* **P07** use a finite lattice pair correlation estimator. For each nonzero displacement divide directed pair counts by translated mask overlap, then average over supported vectors in each annulus and divide by the expected pair probability. Exclude vectors retaining less than a tenth of the mask. Compare with fixed-count uniform sites, surface-conditioned sites and random labels on observed sites. Pointwise envelopes are descriptive.
* **P08–P09** retain both floor axes, graph routes and distance fields summarized at marks and at available cells. Visibility uses roof-off MAP/FRM composites and a fixed body rectangle. Foreground pixels approximate potential obscuration before any dynamic cutaway. Movement uses static scenery and wall flags. No runtime actor or script state is inferred.
* **P10** invoke the authoring modules and the ordinary unbound fallback, then compile in memory with the play geometry. Survey-backed destinations, hand-edited pages and the campaign overlay are separate sources. Do not use generated samples as original observations.

The study is descriptive. A repeated asset or a coincident prototype does not prove function. The review package documents the selection rules, alternative windows, known failure modes and validation criteria.
