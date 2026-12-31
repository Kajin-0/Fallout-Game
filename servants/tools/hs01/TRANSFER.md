# Vault pilot   /   transfer contract

Review only. The shoulder study did not pass. Keep original game inputs,
playback, banks and bakes unchanged. No mapping from a live clip has been
qualified for another character.

## Replaying a diagnostic

The pilot uses a fitted HS01 neutral and the existing P06R3 surface, local
influences, binding and shape library. It requires NumPy and SciPy. Add this
directory to the Python import path. Supply the original extended head vertex
indices in the same indexing scheme as the fitted surface.

    from pilot76 import Pilot
    trial = Pilot(fitted_directory, protected_indices)
    positions, axes, vertices = next(trial.samples(controls))

Supply a dictionary of scalar or batch control values from motion.policy().
Omitted controls use the measured standing reference. The evaluator rejects
out-of-envelope inputs before FK. It does not reject or correct collisions.
The C++ surface checker is separate. Use all three outputs from the same row.
Positions are in metres, +X anatomical right, +Y forward and +Z up. The
columns of each world basis are the local axes. Angular inputs use degrees.

## Correspondence with R16

Use the registered standing transforms as zero. Rest coordinates in a
mesh import may differ from the registered standing coordinates. Compute
the local delta from that actor's zero before converting axes. Preserve
root displacement, sample times, ground registration and event metadata.
R16 indices below are zero-based, with right then left indices.

| Source | Full rig | Mapping intent |
|---|---|---|
| 0 pelvis | 0 root, 1 pelvis | Separate heading and translation from local pelvic attitude. |
| 1 trunk | 2–4 lumbar, 5–7 thoracic | Distribute relative rotation across both chains. Check the net thorax frame and pivot independently. |
| 2 neck, 3 head | 8–10 cervical, 11 head | Resolve the neck relative to upper thorax and residual skull rotation relative to the neck. |
| 4 / 8 collar | 12 / 44 clavicle, 13 / 45 scapula | Use socket direction and protraction as guides. Infer blade travel from elevation. |
| 5 / 9 upper arm | 14–16 / 46–48 | Use the shoulder-to-elbow vector in thorax coordinates and recover axial turn from the elbow plane. |
| 6 / 10 forearm | 17–19 / 49–51 | Elbow is the hinge angle. Forearm pronation is distributed 40/60 over its two twist frames. |
| 7 / 11 hand | 20–36 / 52–68 | Solve the two wrist planes after forearm roll. Keep palm and digits at their fitted rest unless controls exist. |
| 12 / 16 thigh | 37–39 / 69–71 | Measure hip-to-knee in pelvis coordinates. Distribute axial turn 50/30/20 as for the upper arm. |
| 13 / 17 shin | 40–41 / 72–73 | Recover knee bend and residual shin turn. |
| 14–15 / 18–19 | 42–43 / 74–75 | Recover ankle angles and toe extension relative to the parent. |

For a unit segment u expressed in the parent reference, set elevation to
acos(−u.z). Multiply it by the normalized pair (u.y, side × u.x) to recover
the forward and outward components. The vertical-down case has zero swing.
Use the calibrated rest hinge plane at straight extension. The sign of
external turn is defined by the side. Preserve rotation continuity through
straight poses. The old matrices alone do not uniquely identify scapular
travel, individual spine turns, twist distribution or finger curl.

The pilot starts from R16 geometry in the measured HS01 standing fit. The
diagnostics drive the full rig directly. For comparison only, the old rig
receives the projected 20 transforms with the torso represented by a mean
rotation and the limbs using the distal twist orientations. This projection
is lossy. The table describes the inverse transfer contract for future use.
No gameplay retargeter is installed.

## Shared and actor-dependent data

The original 76 parents, bind axes, segment offsets, twist and hinge limits
remain authoritative. ThoraxMotion keeps the six existing lumbar/thoracic
frames and measures both scapular guides relative to their top frame.
The posterior rib ellipse is an estimate. Acromial and humeral pivots are
separate. The two link lengths and sternum-to-socket distance stay fixed.
The guide is a moving material landmark, with no extra transform index.

Preserve the common controls across fitted surfaces. Rebuild material
distances, shoulder masks, protected partitions, hand shells, local fields
and corrective deltas for each new topology. Revalidate the scale of the
rib guide, orientation, neutral projection, arm paths and plate rigid
regions. The retained P06R3 garment logic assumes the Vault topology and
material regions. Array indices and corrective offsets cannot be copied
to arbitrary clothing. No other mesh has been calibrated in this pilot.
