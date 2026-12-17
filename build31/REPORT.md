# Build 31 · Adult radscorpion

[Six directions in motion](proof/six-views.webp) · [Common ground line](proof/scale.webp) · [Strike contact](proof/contact.webp)

The 204-frame atlas combines the seven supplied adult sheets with the earlier eight-step walk. All rows use the same camera scale. The stance at the end of the hit sheet is the neutral pose. An 11-frame sting reaches its fourth pose at the 250 ms damage cue. The five-frame duck plays out and back for a miss. The claw uses the advancing pincers from that sheet. Damage, reach, AP, turn length and audio scheduling are unchanged.

The rear-left fall and pool strips each show one view. The opposite rear view uses a reflection. Side and front views use the six-way hit, down and pooled art with a timed transition. All bodies settle on the death hex, retaining a fixed orientation in the scene, save file and loot portrait. A stunned living animal can recover without spawning a blood pool.

## Scale

The earlier walk spans about 250 reference pixels in profile. A standing male is roughly 310 pixels tall on the supplied sheets. This is an estimated visual proportion. The camera projects diagonal views differently. The following measurements use the rendered silhouette above half opacity, excluding cast shadows, at the default 214-unit setting.

| Sprite | Width × height |
| --- | --- |
| Adult, east | 162 × 103 |
| Adult, west | 160 × 107 |
| Vault, east | 41 × 200 |
| Leather, east | 42 × 200 |
| Metal, east | 49 × 208 |
| Combat, east | 54 × 205 |
| Jacket, east | 42 × 201 |
| T-51b, east | 57 × 219 |

## Rebuild and verify

Run `node build31.cjs` from this directory with Build 30 in the parent folder. The checked-in WebP and frame table are sufficient. Optional atlas compilation with `python3 pack.py` needs Pillow, NumPy, SciPy and the source files identified by `art/inputs.json`, including the earlier walk from dist/art.

With Playwright and Chromium available, run `node qa31.cjs`, `bash regression.sh` and `node preview.cjs` (Sharp 0.35.6). The preview samples the in-game renderer on a common timeline with brief holds. It shows all six views together. The test suite checks the live attack, every atlas region, save and reload, looting, camera controls, sound and previous player art. The 52-frame preview runs for 5.768 seconds. The public HTML contains no embedded private sound pack.
