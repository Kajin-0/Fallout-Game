# Historical animation source

These files are for recovery in a disposable checkout. They are outside the game and packaging paths. Some tools replace generated banks and require private references, Blender and historical dependencies. Do not run them against a live checkout.

- studies contains source from Rig 01–07, the T-51b study, Vault reference measurements and earlier armor and pose tools. Overlapping studies use the Rig 07 tree first. Shell home paths were made portable. Restore checks/*.cjs as test/*.test.cjs and rig/rig07/check-viewer.mjs as test-viewer.mjs for historical test discovery.
- r22 contains the previously untracked authoring and QA tools. In a clean disposable checkout at d96c0f7, copy r22/servants over servants and apply source.diff with git apply. The diff preserves the exact tracked source changes including context whitespace. Private binary changes remain on the VPS. This experiment references phases22 and identityUnderlays without corresponding generated definitions. Rebuild and validate them before porting individual features. Do not replace current weapon, identity or animation routing wholesale.

See servants/tools/aftermath/BRANCH_AUDIT.md for provenance. Source syntax checks do not certify historical renders or gameplay.
