# Talking head production

Follow this workflow for original dialogue portraits. Read [project direction](../AGENTS.md) and the [continuity gate](../MASTER_PLAN.md) first. For an existing character, start with the last accepted components and resume at the earliest affected stage. Keep the master portrait, source models, textures, renders and private evidence outside public Git.

## Production sequence

| Stage | Work | Evidence before moving on |
| --- | --- | --- |
| 1. Master portrait | Establish identity, expression, hair, costume, room, lighting, framing and intended dialogue angle. | Save the approved image and a brief identifying the story role, closest classic presentation and distinctive features. |
| 2. Anatomical views | Generate bald front, 35°, profile, rear and overhead views. Preserve brows and anatomy. Use relaxed closed lips, diffuse light, fixed scale and orthographic projection where possible. | Label each view and side. Check for mirroring, pose drift, different ages or changed features. |
| 3. Calibration | Align the views to a common head frame and audit shared dimensions before fitting anything. | Save camera transforms, scale, reference marks, disagreement and confidence per view. |
| 4. Head measurements | Mark 60–80 dimensions plus continuous silhouette contours. | Save versioned targets and masks. Mark occluded landmarks as missing. |
| 5. Head construction | Fit a reusable animation-compatible base. FaceFit and MPFB2 are starting tools. Refine in clay for up to three passes. | Review all five clay views, silhouettes and residuals. Freeze the accepted head. |
| 6. Body references | Use the frozen head to anchor front, 35°, profile and rear clothing studies. Add overhead for diagnosis when available. | Confirm head position, collar, shoulder line, back slope and costume construction. |
| 7. Body measurements | Record the 40 garment observations below for a uniform and additional head-to-body relationships. Adapt absent garment features to the costume and explain substitutions. | Freeze view weights and matched cameras before comparing versions. |
| 8. Body construction | Build torso, neck transition, garment shell, collar, sleeves, piping, seams, fasteners and insignia as separable parts. Refine for up to three passes. | Inspect the head junction and clothing in clay, check clearances and freeze the body. |
| 9. Materials | Apply skin, eyes, mouth, fabric, metals and surface detail. Allow up to two passes. | Compare neutral and dialogue light. Check seams, eyes, missing maps and baked shadows. |
| 10. Hair | Derive hairline, recession, crown, direction, density, volume and facial hair from the master and matching hair studies. Groom in 3D. Allow up to two passes. | Check silhouette first, then clumps, strand variation, brows and flyaways. |
| 11. Qualification | Inspect geometry, silhouette, topology, component versions and appearance. | Report measurements, exclusions, intersections and unresolved issues. |
| 12. Portrait recreation | Match the master camera, room, lighting, pose, framing and grading. Allow one presentation pass. | Compare at actual dialogue size and full resolution. Identify expression differences awaiting rigging. |
| 13. Freeze | Record the accepted components and archive the reproducible scene. | Stop for review before animation unless that work is already authorized. |

## Calibration and fitting

Use a consistent sagittal plane, crown datum, forward axis and scale. Estimate camera pose and projection before changing anatomy. Keep the dramatic master camera separate from measurement cameras. Never stretch individual axes to force agreement. Record model millimeters or normalized head units and any conversion. Generated images do not establish physical scale.

Compare cranial height across front/profile/rear, width across front/rear/top, depth across profile/top, ear and eye elevation, jaw width and neck diameter where visible. For two positive lengths use disagreement = 200 × |a − b| / (a + b) percent. For signed offsets use absolute differences relative to a stable head dimension. Start with high confidence below 2%, ordinary confidence from 2% to under 5%, reduced confidence from 5% through 10%, and investigate or regenerate above 10%. These are provisional thresholds.

| View | Head | Body |
| --- | ---: | ---: |
| Front | 35% | 25% |
| 35° | 20% | 20% |
| Profile | 30% | 40% |
| Rear | 10% | 15% |
| Overhead | 5% | 0% |

Adjust the defaults for documented confidence before optimization and renormalize active weights. Keep overhead diagnostic for the body. Hold reference coordinates, masks, cameras and weights fixed across comparisons. If recalibration is necessary, rescore the baseline too.

Fit all views jointly. Minimize weighted per-view landmark, contour and dimension losses normalized to a common scale, with bounded controls and regularization for anatomy, smoothness and topology. Report mean absolute error (MAE) separately. Average absolute residuals within each view, then sum the view means times their weights. For silhouette intersection over union (IoU), divide overlapping mask area by union area on the same visible crop. Exclude hair from bald-head comparisons. Fit residuals measure agreement with the supplied targets. Record visual likeness independently.

## Measurement and refinement plan

**Head.** A 78-mark starting allocation uses cranium 10, brow and forehead 7, eyes and sockets 12, nose 9, cheeks and temples 6, lips and mouth 10, jaw and chin 9, ears 8 and neck 7. Preserve vertex order, UVs, eyelid and lip loops, eye centers, mouth interior, teeth, tongue, jaw pivot and neck attachment where available. Flag missing structures before rigging. Test transfer before declaring any character the universal template.

1. Fit skull, principal proportions and silhouettes.
2. Fit sockets, ears, nose, lips, jaw and intermediate curvature in 35° view.
3. Add individual asymmetry, aging and folds on reversible layers. Protect the accepted likeness.

**Uniform.** Halvorsen's 40 observations use depth toward the nose, horizontal offset to image right and drop down from the crown. Trace trim centerlines. The sample stations below are model mm for this character. Scale stations for another character and document them.

| View | Count | Observations |
| --- | ---: | --- |
| Profile | 16 | Depth and drop of front and back ends of both collar rims (8), front piping root (2), back and chest depths at 289.5 drop (2), depth and drop of sleeve junction and arch guide (4). |
| Front | 9 | Both collar spans, both center rim drops, piping junction span and root drop, placket width, shoulder drops at 121.5 and 146.5 left. |
| 35° | 10 | Left and right offsets at both collar rims (4), placket top offset and drop (2), placket base drop (1), near piping junction offset and drop (2), near shoulder drop at 129 left. |
| Rear | 5 | Nape rim and base drops, rear piping span, shoulder drops at 121.5 and 146.5 left. |

Also check head/shoulder width ratio, head-to-torso center offset, chin clearance, ear-to-shoulder height, neck insertion, sternum relative to chin, occiput relative to back, shoulder slope, torso inclination and collar clearance. Mark cropped widths unobservable. Keep these checks separate from the 40-row series.

1. Fit torso volume, head placement and shoulder slope.
2. Resolve collar, neck junction, back and garment silhouette. Keep approved facial anatomy locked.
3. Refine seams, piping and accessories. Check intersections again after subdivision and displacement.

**Surface.** First treat skin, eyes and lips, then clothing and accessories. Suggested master sizes are 8K for facial albedo and displacement, 4K for roughness and clothing, 2K for eyes and accessories. Use source detail and dialogue size to choose final maps. Separate pigmentation, roughness, normals, displacement, scattering and specular response. Avoid lighting baked into albedo.

## Acceptance and handoff

Provisional review targets are head MAE ≤2.5 model mm, body MAE ≤4 model mm and major silhouette IoU ≥95% with compatible references. Require manual likeness review. Inspect for unintended intersections, eye penetration, UV seams and missing materials. Check topology before animation. Static clearance alone cannot establish motion clearance.

Pass budgets are ceilings. Stop when accepted, when further changes harm approved features, or when inconsistent evidence dominates. Follow the project's two-attempt or 20-minute limit on unproductive minor polish. Two consecutive gains below 3% without a visible benefit also end refinement. At the cap, report residual defects and preserve the best version. Flag critical anatomy or rigging failures separately.

Archive the master, references, camera settings, masks, measurements, weights, scripts, parameter files, scene, materials and component versions privately. Deliver matched reference / accepted / candidate boards for all five angles, close-ups and per-row target, baseline, candidate, absolute errors and change. Include renders at dialogue size when available. Label studies separately from in-game verification. Record what changed, what stayed fixed, untested items and the next authorized step.

**Halvorsen precedent.** Use the V11.1 face, chin and neck with V11.2 shoulders and Council uniform. The V11.2 chin and neck sculpt was rejected despite improved garment measurements. Keep future changes to the chin, nape and clothing independently reversible. Preserve both parents and compare evaluated meshes before adopting a combined scene.
