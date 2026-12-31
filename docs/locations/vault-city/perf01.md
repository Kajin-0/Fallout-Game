# PERF01 · Council rendering and conversations

Based on 81c0eb7 with the current HUD and coastal travel changes. The comparison uses the M01 launcher, private audio, approved appearance and equipment overlays and the P11B Council saves. The older figures from three campaigns on a shared host are context only.

## What players see

The appointment computer and restricted records used the small system prompt. The five service clerks and parlor proprietor already used the green conversation frame in the inspected install. Ordinary actors still built an extra hidden portrait panel and some adapters painted the aperture twice. Removing that path at source keeps one reply list and one focus target. Public information and restricted files now have a read-only tube in the same hardware, with Disconnect and no personal barter. All six readers use this terminal presenter. One-line chatter remains overhead. Inventory, sales and two-pane searches have their own controls.

The production reference is the supplied dialogue plate and the approved heads in the private install. Compare [Fallout 2 CE game_dialog.cc](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/game_dialog.cc#L894) reply (135,225,379,58), options (127,335,393,117) and `gameDialogRenderTalkingHead` for scene fallback. M01 keeps the approved extended layout, green text, response tones, R, barter and the scene crop. Broken optional plates try the other registered frame sources. A failed portrait uses the live scene in the aperture. If an adapter supplies a speaker outside the viewport, the crop falls back to the player or the visible scene and stays inside the painted canvas. With all art absent the same controls and regions get readable labels.

## Dispatch inventory

Static inventory counts call sites, including alternate paths and nested prompts. These are separate from browser observations.

* 171 calls to the game presenter. 110 in city dialogue and actions, 35 engine core, 21 modules, three Mapper runtime, one traveller, one Council reader. These include system, terminal, inventory, ending and character interfaces. Unspecified and unknown interaction kinds take the framed path. The two dynamic character screens and Mapper adapter were checked separately.
* Fourteen Mapper API calls in field, crossfire, session and charter camp or passenger code. Two city handoff calls and two calls to the field menu adapter. Generated dialogue nodes share the field dispatcher. Origin replies, camp company, multi-speaker bids and perimeter challenges have explicit conversation routing without adding a personal trade target.
* 248 direct `speakAs` calls and three recorded-head dispatch sites. These feed the same surface. Seventeen explicit system call sites cover setup, sound, field menu, survey, notes, rest, log, charge timer, regulator, automap and companion equipment or tactics. Editor forms, route chart, save selectors and unrelated historic standalone games are outside the playable campaign.
* The Python and Go servers validate installation content through the local inventory. The native launcher source now passes the separate frame reference to the playtest shell even in a build with no voice packs. Current M01 also supplies that frame via the installed head banks. No save schema, skill checks, media or quest data changed.

## Rendering

Chromium sampled much of the time inside native canvas save and restore, which can flush previously queued painting. Profiling the walking route separately found path searches, door connectivity and Council area work under 2 ms combined per draw on average. GC was about 0.18 ms and layout about 0.14 ms. No repeated witness trace appeared on this walk. A diagnostic crop of the actor sheet sped up submitting commands but did not improve whole frames consistently. That experiment was discarded.

Forcing raster completion in a separate still-scene diagnostic exposed about 250 fractional draws in the gallery. Omitting the scenery queue changed mean draw cost from 42.5 to 9.1 ms there and 43.4 to 13.8 ms in the office. Layer costs overlap. This diagnostic never supplies live FPS.

The shared survey painter now retains static pieces projected at the exact world size with the fractional origin inside each stamp. The 32 MiB working set charges at least 64 KiB per entry. Identity, fraction, dimensions and smoothing participate in reuse. A fresh texture has a fresh identity. Only integer camera translations qualify. Mask evaluation, opacity, depth order, doors, animation, lighting, people, schedules, hit regions and terrain caching remain live. Map coordinates and the camera are unchanged.

## Reproduction

Use the same private quicksave at the Council entrance during business hours on both loopback installs. Only the quick slot goes into the temporary browser context. From the repository root with Playwright available run

```sh
node servants/mapper/qa_perf01.cjs "$MAPPER_URL" "$STATE" "$PRIVATE/run.json"
PERF_OFFICE=1 node servants/mapper/qa_perf01.cjs "$MAPPER_URL" "$STATE" "$PRIVATE/office.json"
# Supply full and office trials separately, always in baseline / candidate pairs.
node servants/mapper/qa_perf01_report.mjs A1.json B1.json A2.json B2.json A3.json B3.json
GATE_PROOF="$PRIVATE/check" node servants/mapper/qa_dialogue_surface.cjs "$MAPPER_URL"
node --test servants/mapper/test_{dialogue_surface,dialogue_persistence,survey_stamps}.mjs
```

Use three fresh runs each, alternating order. Separate cold and immediate warm legs. The benchmark restores approach positions between routes, then uses Shift-click, Home, actual prop clicks and Escape. It records foreground simulation renders with positive dt, start time, work duration, zone, player and camera position, plus renderer thread task time and host pressure. Exclude restores, setup and UI dwell from movement. Report input-to-first-moving-paint separately. Keep gaps between the first moving draw and the first stationary draw, including the district change. The median FPS is the median of three per-run inverse median intervals. Effective FPS is the inverse pooled mean. Use nearest-rank tails. Count failures to move separately. Menus suspend simulation. Report UI readiness in milliseconds.

Investigate a repeatable warm median loss over 10%, p95 growth over 15%, new 250 ms movement stalls or below 30 median FPS in the combined Council walk. Compare control routes and CPU work before attributing host variance. A missing visit, changed population or mismatched projection invalidates a comparison. Never trade fidelity or simulation work for a benchmark result.


## Installed results

Three fresh comparisons of the full walk on Linux, Chromium 153.0.8010.12, software Canvas 2D, 1536×960. All started at 08:37 with 42 active Council actors and 51 Downtown, scale 0.749383. The common walk includes the gate pan, gallery and parlor in both directions. It excludes map setup, office probes and menus.

| Walk | Cold median FPS | Warm median FPS | Warm p95 ms | Warm p99 ms |
|---|---:|---:|---:|---:|
| Gate and pan | 23.8 → 40.5 | 25.8 → 39.4 | 50.6 → 33.8 | 70.2 → 55.5 |
| Gallery | 20.3 → 40.8 | 21.9 → 43.7 | 58.0 → 27.2 | 74.4 → 31.8 |
| Office aisle | 18.1 → 35.4 | 19.6 → 35.1 | 119.6 → 92.0 | 125.7 → 103.6 |
| Parlor | 23.3 → 38.0 | 23.1 → 40.5 | 53.4 → 31.5 | 73.2 → 54.4 |
| Common walk | 22.3 → 39.7 | 24.1 → 41.7 | 55.5 → 31.8 | 73.2 → 50.6 |
| Downtown control | 24.9 → 40.2 | 25.0 → 39.8 | 52.4 → 31.1 | 55.1 → 36.5 |

The common warm walk recorded 892 → 1,509 frame intervals. 117 → 17 exceeded 50 ms. One on each build exceeded 100 ms and none exceeded 250 ms. Average renderer task work per draw dropped from 45.2 to 24.3 ms. Effective FPS increased from 23.9 to 40.3. The worst warm frame still rose from 102.9 to 116.0 ms. Cold launch to the first playable save varied from 13.8 to 14.6 seconds. The first district transfer, including the approach, took 2.46 → 2.35 s. That loading cost remains visible and is reported separately from walking.

The independently measured office aisle covers six open hexes from the same shelf. A guard sometimes occupied the door to the next room, so both builds use the interior aisle. Three additional pairs had a heavier host load. Median warm FPS improved by 79%, with 28.4 effective FPS. The first moving draw after the cold office click worsened from 352 to 464 ms. Cold Downtown input also rose from 52 to 118 ms. Warm input fell on both. Office p95 and startup are still visible problems. No frame in the candidate walking samples exceeded 250 ms.

Live schedules can divert the identical return click around a patron. Counting only the legs with identical endpoints gives 24.1 → 41.3 warm, 22.3 → 40.0 cold. Timing drift of a few game minutes over a trial is possible. These measurements refer to foreground scene paints and simulation progression. They do not measure display scanout or native Windows.

Before and after captures cover the five clerks, parlor and a reply, appointment and refusal. The installed test also compares the exact same office frame with and without static projection reuse. A separate negative case passes an out-of-frame subject. Use the real approach across Claudette’s counter to check person framing. These state fixtures use temporary profiles. No campaign saves are in the repository.

## Qualification and limits

The standard story workflow now runs the source-inventory and static projection tests. The installed tests require the registered private overlays and temporary profiles.

* The story job and additional dialogue persistence suite passed all 24 checks together. The separate 26-file inherited and focused matrix passed 25 files. Both baseline and candidate fail at the same obsolete assertion in `test-citizens.mjs:51` for the removed Maintenance hatch. Its assertion remains intact.
* Installed tests include the clinic approach and review, Claudette, low-IN parlor service and return from barter, companion instructions, barks, Lenora video playback, corrupt local portrait and frame, Gecko speaker, unknown-kind compatibility, foreground and two-pane loot. The archive test failed on both builds because it inspected a list for document text. It now selects Chalk Account and checks both the listing and original passage.
* The Council run opened 20 containers and six terminals. Save and district re-entry preserved the 20 inventories. The roster test covered 44 posts and 39 change points. Installed checks exercised alarm eligibility and restored orders, 352 district grid cells with 18 reverse crossings, combat denial, blocked approaches, foreground stacking, 1024×768 and 1280×720 camera checks and persistent journals including deletion, restart and malformed import.
* Twelve distinct podium fixtures finished with a playable field, including the work-cart chain. Both independent escape actions retained their own costs. Legacy hearing, interrupted load and retry, unknown origin, witnesses, party and post-ruling save checks passed. The first long browser matrix was stopped during the ninth scenario after eight successes. Its renderer had exceeded 8 GiB resident plus 2 GiB swapped during repeated full frame reloads under load. The last four scenarios passed in a separate clean browser. This verifies the outcomes and leaves long-session memory behavior open.
* Samples used disposable saves, real pointer and keyboard controls and explicit state fixtures for conditional branches. These tests do not exhaust every branch of every speaker. Automated checks are separate from performance samples. The launcher cache checks passed with Python and the previous Linux native binary. The Go metadata change was source-checked only.

An extra fresh pair before the concurrent exit changes was kept separate. The warm common walk measured 22.0 → 35.8 median FPS and 57.8 → 38.3 ms p95. The cold parlor click did not start walking on the candidate in this pair. Cold gate and gallery alone measured 20.7 → 36.3. The cold crossing took 1.26 → 2.74 seconds, outside the frame sample. After timing ended, both builds reopened the original 08:37 quicksave twice. Each retained one visible engine frame and 1,070 listeners after each load. With garbage collection confined to this diagnostic, the candidate used 376.6 → 376.5 MB JS heap and the baseline 376.5 → 376.7 MB. This short check cannot rule out longer native memory growth.

## Integration with the exit-grid change

The paired estimates above isolate PERF01 from the concurrent grid work. After integrating aa27ad7 the installed M01 comparison against the extra baseline profile covered the complete walk again. This single check gave 21.3 → 34.7 FPS cold and 22.0 → 38.8 warm, with warm p95 57.8 → 34.4 ms and p99 93.3 → 42.5 ms. The Downtown control measured 23.8 → 37.3 warm. Both quick loads had one game frame and 1,070 listeners each. Six ground and checker mask tests passed. One warm parlor interaction on the combined build opened in 638 ms and returned to the field in 1,224 ms, including two unusually slow redraws. Menu timings are separate from the walking series.
