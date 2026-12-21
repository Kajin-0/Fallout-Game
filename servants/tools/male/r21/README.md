# Standard male armor motion

R21 applies a pose layer over the R20 registrations. It uses the existing hands, prop dimensions, rest matrices, camera, ground locks, clips and animation durations. There are no replacement materials or body geometry.

* `posture.py` contains the four standing presets. Advance is positive along character Y. Pitch changes the sagittal tilt around X. A zero factor passes the source transforms through untouched. The walk uses a fraction of the standing corrections. Planted foot and toe matrices are constrained to the same track.
* `transfer.py` uses the Vault wipe markers and transported forearm roll. It keeps each target's trigger wrap stable through the weight shift. Rifle carry and catch are constrained by the active outfit's palm socket, bore and guard clearance. All three sidearms and all long-gun aliases still use their existing action clocks.
* `replate.py` is the offline CPU stage. Run once per armor in the existing male bake environment after the shift pass. It reads the pinned source registrations, rejects changed firing sockets, validates unchanged keys and repacks the four affected pages with transparent gutters.
* `stencils.py` projects head, occlusion and skin records for each affected cell. It reuses the guide's existing head orientation only for the new wipe keys and checks the encoded Metal exclusion. The project retains only the runtime pages and tables. Working registrations, diagnostic poses and source captures stay outside Git.

The active male jumpsuit is Vault. Gate and Field Post clerks use fixed C and B looks. Legacy save previews are suppressed until resaved. The current portrait artwork and outfit previews share the active cast. The release checks reject obsolete artwork by content, including packed aliases.

From `servants`, use `node tools/qa_retired.cjs <standalone>`, `node tools/qa_cast.cjs <standalone> <scratch> [parent-standalone]` and `node tools/qa_pose21.cjs <standalone> <scratch>` with the existing browser environment. The optional parent file exercises migration and produces matched captures. The negative test reads the historical bytes from Git without restoring them to the active tree.
