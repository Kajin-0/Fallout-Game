# Outstanding animation and world branches

Snapshot against 51195f6, before A04 integration. Compared each tip with
its merge base and checked file contents against main and its object history.
There were 16 distinct unmerged tips. The three on origin also existed locally.
Counts overlap across successive studies. Different bytes alone do not imply
missing gameplay.

| Feature branch | Tip | Finding |
| --- | --- | --- |
| a04-deaths-coverage | d803936 | 27 commits, 58 changed paths. Integrated here with a separate private bank install and live stance selection. |
| a01-character-animation | 10279d7 | Ported in 10139d7. Of 147 changed files, 142 match main, 3 other versions occur in history. Only male.js and modules.js lack exact historical matches. Audit individual behaviors before any selective recovery. |
| m01-world | 3617191 | Active separate geography work. Preserve nearest-cell acceleration in modules.js. No changes made to this worktree. |
| vault-idle-wipe | 371f08b | Eight changed paths. Separate brow repair 3b53c2b in main. Compare poses before considering the older variant. |
| vault-death-strips | b6a31be | Six paths, older rear-facing variants. Six-direction deaths in 3f80511 are already ancestors of main. |
| gate-armor-r17 | e2324c4 | 110 legacy armor paths differ. Later R19 and R21 fits include 4f37384 and 0cb1e5d. Do not overwrite later fits. |
| enclave-facing-20261216 | 988ca74 | 19 prototype paths including courier and Enclave art, tests and rig inputs outside servants. No exact upstream copy found. Live equivalence unconfirmed. |
| last-draw-rig-01 through 07 | 6bad404, 0ce6dbd, 678b1c7, 1b9d7de, 0ee357b, 2104ae3, ecf6296 | Seven overlapping local rig and proof branches outside servants. Keep source and compare selectively. |
| t51b-motion-study-20261216 | 6ca4e04 | Local T-51b motion study outside servants. Live equivalence unconfirmed. |
| vault13-reference-20261216 | d3cde3f | Local six-view reference and archive branch outside servants. No direct campaign patch. |

A02 and A03 tips were already ancestors. Runtime availability still depends on
the private bundle. Keep the original branches. Do not publish legacy reference
art or interpret a successful branch push as a release test.

## Convergence after the initial audit

A01 and A04 history, published M01 work through bd64249, and 114 parallel
Frontier writing files are incorporated. The combined checks covered 81
mapper test files, a 155-site survey and a fresh character's Stacks trip
with both A04 idle sheets and 96 walk selections. M01 is still developing.
Private release packaging remains separate from source publication.

The 13 local historical study branches retain their original media and
commit history on the VPS. Selected authoring source is in tools/recovery.
The original R11 index and R22 tracked and untracked files have separate
verified private backups. R11 predates the current city and campaign.
R22's partial bank changes are preserved for recovery, not installed.
Shared checkout intake folders and local task notes stay private.
