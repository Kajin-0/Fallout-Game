# LOC02 qualification · P72

[Try these briefs](README.md) · [Selection rules](BRIEFS.md) · [Phase ledger](../../../../docs/locations/LOC02-LEDGER.md)

**Decision.** Keep these as editable studies. The nine primary journeys and their predeclared comparisons work in detached Mapper. Six briefs reached the 95% first-draw target. Arbitrary draws still have layout failures, repeated rooms and excessive open ground. The User’s manual review is pending. No story map, player update or production save is approved here.

## A brief through both interfaces

The UI compared the same three requests per brief as the shared Node entry. It applied the declared primary, undid and redid the change, saved, reopened and checked the project. The bytes of all 27 proposals matched. The other walk uses whichever remaining seed has the higher mean-and-longest travel cost, taking the larger seed on a tie.

| Site | Development / 80 | Held out / 20 | Total / 100 | Primary | Other walk | Room sets¹ | Route choices¹ |
|---|---:|---:|---:|---:|---:|---:|---:|
| Dusthaven | 70 | 17 | 87 | 271001 | 271002 | 4 | 23 |
| Blackpit | 64 | 15 | 79 | 271101 | 271103 | 24 | 78 |
| Red Junction | 78 | 20 | 98 | 271201 | 271202 | 1 | 47 |
| Ashford | 80 | 20 | 100 | 271301 | 271302 | 1 | 6 |
| The Hollows | 71 | 16 | 87 | 271401 | 271403 | 3 | 13 |
| Ironworks | 80 | 20 | 100 | 271501 | 271502 | 1 | 6 |
| Fort Mercer | 80 | 20 | 100 | 271601 | 271602 | 1 | 6 |
| Old Providence | 79 | 20 | 99 | 271701 | 271703 | 3 | 12 |
| Station Twelve | 80 | 20 | 100 | 271801 | 271802 | 93 | 93 |

¹ Distinct signatures in the full accepted set, including chamber routes underground. See [the comparison code](variation.mjs) for the precise invariants. Every trio had three arrangements and three functional route signatures. A route signature includes the uses sharing an approach. No accepted pair at a site repeated both its normalized placement and its access signature. Even a small spacing change can distinguish two placements. Ashford, Ironworks and Fort Mercer each have just six access signatures across 100 draws. Forty-two of the trios’ 150 surface buildings are shacks. Rotation and reflection are comparison operations only.

## What broke

The [frozen order](../cases.mjs) predates fitting. The two partitions ran on `1480b144`. Ordinary cases produced **850 accepted exports and 50 refusals**, with zero post-build failures, crashes, timeouts or replacement draws. The 180 held-out cases supplied 168 of the accepted exports. Each accepted export survived decode, encode, a fresh mesh check and independent replay of the project and placement manifest. This covers 2,086 map instances, 13,353 work positions and 3,562 directed links. The 837 rejected room partitions inside successful draws are counted separately.

- Twelve Dusthaven draws lacked compatible frontage. One compound failed to separate its rooms.
- Blackpit lost nine boarding plots, seven stair fits, three bed approaches and two stock pens.
- Two Red Junction draws failed to reach the fork. Thirteen Hollows draws lacked a boarding plot.
- An Old Providence hotel exhausted 16 room partitions with a leak or split. Reproduce with 3470029058. The refusal kept that building out of an editable result.

Among 100 separate negative requests, 91 reached the intended check and correctly refused. Nine failed before fault injection. These included four shifted shafts, two lock conflicts and one each for a missing destination, broken reciprocal and blocked work face. No credit for those nine. Checks on a single map substitute its spawn or a door where a district link is unavailable. The verifier follows access dependencies. It cannot exhaust every possible ordering of consumable items, time gates and moving residents.

The largest systematic visual difference is too much continuous open ground. On the comparison layer, **750 of 750** accepted outdoor drafts exceed the corresponding historical 90th percentile for land surviving three hex erosions. The geographic pools contain one to eight distinct bases. Where there is only one, this is simply a comparison to that base. Even within 12 pitches of the doors Ironworks gives about 54% versus 11% at Gecko. The station has no outdoor score. Keep the refusal and coverage numbers alongside the images when deciding whether to build on a draft.

## Movement and visibility

- Automated F5 after reopening covered two seeds per brief in both art paths. The 36 trips include 22,876 route steps, 144 successful transfers including repeated crossings and 144 observed door operations. The ground route stayed continuous. No requirement for an actor to pass through a locked door was waived.
- The earlier delivery-key loss, a check-in too close to a landing, shift traffic occupying return pads and a worker meeting the player head-on at a door were corrected before final qualification. Exact move records agreed across art modes in 15 of 18 pairs. Blackpit 271103 reached the supply target on two different 67-step paths. Ironworks used different intermediate goals while following a carrier on both seeds. The higher-cost route took six more steps in original art. The Old Providence roof can look like a walkable roof. At the sampled corner all 25 foot positions were outside its interior mask.
- In the clean Blackpit replay, the initial export was byte-identical to P56. The two hand edits, lock and west redevelopment at 632101 matched P63. Seven untouched maps and district landings stayed fixed. The conflicting refit refused. The protected trip after the runtime update replayed the earlier 863 steps, including a reload under the saloon. Among 3,560 sampled actor paints, all issued at least one canvas image draw. This says nothing about later overdraw. The primary towns use 74 roster assignments, including 13 workwear Vault13Female and no blue suit VaultFemale or RoadLocal. A separate clip load check for RoadLocal is independent of the cast. Combat, all poses and unexpected fallback rates beyond this walk remain unqualified.
- The films are controlled captures at 24 steps per second. Alternate and original-art comparison walks also retained stills and their input traces, with fewer intermediate draws. Neither the recording nor an unattended walk establishes performance or manual approval.

## Live measurements

The User limited timing to round one, with 120 launches and one pair per scene, hour and art path. The steady targets are at least 55 FPS, p95 at most 20 ms and p99 at most 33.3 ms. **15 of 60** conditions met all three. 60 of 60 attempted pairs matched the project, hour, route, art count, light geometry and camera. 60 of 60 conditions therefore have an observation. No within-condition replication was attempted.

| Steady movement | Control FPS | Current FPS | p50 ms | p95 ms | p99 ms | Max ms | >50 / >100 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Six courtyards | 39.51 | 38.42 | 17.0 | 83.0 | 92.608 | 568.0 | 1148 / 48 |
| Nine primary studies | 44.72 | 44.80 | 16.8 | 80.3 | 90.677 | 398.9 | 1128 / 27 |
| Pooled | 42.63 | 42.21 | 16.8 | 81.7 | 91.1 | 568.0 | 2276 / 75 |

A pair was slower when its current steady FPS fell more than 5% below the matched control. That single-pair flag applied to **13 conditions**. The detailed review preserves trial order, host pressure, intervals, cold start, first 1.5 seconds, returns, heap samples and transfer costs. A pooled rate alone cannot qualify any location.

Of the 60 matched conditions, 30 reached 55 FPS, 18 kept p95 within 20 ms and 23 kept p99 within 33.3 ms. The worst relative change was Dirt at 10:00 in approved art (20.67 to 13.47 FPS, -34.8%). The best relative change was Fort Mercer at 10:00 in approved art (35.0%). Each pair combines the outbound and return paths.

Across launches the VM lost 0.6% to 67.1% of CPU time to the host, with a median of 5.2%. Of the 13 flagged pairs, 12 had more CPU time withheld on the current build. In 11 the larger mean interval increase fell inside the scene draw, in 2 between draws. Draw times can themselves include preemption. This is a comparison of these visits to a shared host. It cannot isolate a code regression or predict performance on another computer.

The six earlier courtyards use R01 `a564558` as their engine control. The nine primary studies use P63 `7f7924e8` opening the same saved inputs. The controlled archives keep each renderer and use the identical item catalog from `1480b144` to work with one verified private actor installation. The 1,120 × 720 window and 0.527683 camera scale stayed fixed. A new check caught the runner leaving the right side of the field in the first three launches on the old courtyard framing. Keep those three stops separate. For the full paired comparison, pan halfway along each unchanged walk before input on both builds. The offset now differs from the historical R01 test. All nine films are earlier detached F5 recordings on frozen builds. Only the last Builder recording, protected walk and live timing use the guarded R03 pin.

Separate lighting comparisons on the same backgrounds matched all 1,134 full-resolution samples across both art paths, with 64 occlusion rays per source. These include controls for changed lamps and obstacles. Some changes have no effect in a given view. In a separate Blackpit check four of ten unlocked door changes affected a ray and all ten closures restored the original pattern. These samples cannot establish absence of bleed in every generated room.

## Reproduction and limits

Use [the commands in the guide](README.md#reproduce-the-automated-qualification) in a fresh private directory. Keep the generator version, exact order, kit, plan registry and installation digests with the results. The aggregate report retains unsuccessful draws and separates the three showcase seeds, which already count toward development.

The combined check on `16a33d56` passed 17 of 18 groups. All 62 LOC02 tests passed. The exit-grid suite reached all 62,664 cells on 419 maps. The **inherited dialogue assertion** in `test_dialogue_surface.mjs` left the runtime group at 13/14. The incoming `34132aa2` failed the same predicate on countdown wording in `engine/modules.js`. The unchanged dialogue predicate passed for all ten changed Mapper files. The upstream timer and its assertion were left intact.

The later integration includes the runtime guard at `a6210f20`. It resolves the reviewed installation through `runtime_policy.py`, verifies all 14,319 inventory entries, and uses one kit for authoring and F5. The guarded checks compared 21 resources against the served file receipt. A separate large-request test reproduced an interrupted write with an edit over 3 MiB. The editor helper now passes the complete body through an anonymous temporary input file and releases its execution slot before sending the response. Cancellation, immediate reuse and the protected refit workflow passed. The rank test reads a copy of the browser response because three complete towns exceeded the inspector cache. No production page changed to accommodate that test.

The Builder capture started at 1,440 × 900. Its first scale assertion incorrectly used a smaller timing window. A fresh profile imported the identical export and verified the scale as field height × 12 / (380 × 32), or 0.668200 at 677.109 pixels. Blackpit loaded all 1,423 entry objects. The export hash survived F5 return. The camera remained unchanged.

No priority was given to the showcase seeds during the structural run. A correct refusal protects existing work. Report it as a miss on a feasible brief. Inspect both sides of the threshold, check the actual working face, test denial and return with the porter, and verify the export before adopting any result.
