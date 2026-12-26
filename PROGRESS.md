# Servants of the Gate | Active progress

Updated 2026-12-26 · F01 World Mapper · [Master plan and F01 brief](MASTER_PLAN.md)

## Resume here

**F01 in progress.** One original roadside workshop. Edit individual pieces, save, reopen, walk through it in Servants, change it and replay. No other campaign is active here.

| Field | Current value |
|---|---|
| Project | Fallout-Game · [Servants](servants/README.md) |
| Recovery point | Main and origin/main fetched and matched `46dd910f2bed4363fcc78f23f484c38ebfd6f2e4`. Tracked tree clean, local inputs and unrelated work left in place |
| Last known implementation | Act I vertical slice, separate from the historical Last Draw builds |
| Narrative | [Revision 15](docs/story/) included in synced base. Later acts remain designs |
| Owner / branch / worktree | F01 · `feature/f01-world-mapper` · `gate-f01-mapper` |
| Start / deadline UTC | 2026-12-26 01:18:19 / 04:18:19. Feature freeze 03:53:19. Commit by 04:13:19 |
| Phase | Candidate · +39 min · 15 browser groups green, preparing portable review |
| Evidence | Private artifact ID `F01.i5kuWjl6` · CLOCK.txt, logs, proof and checkpoints |
| Next operation | Build from the committed tree, test the extracted copy and recheck main |

### Inputs inherited from prior inspection

- Private archive `_incoming_map_assets_20261225/Map.zip` in the original checkout, approximately 1.6 GB. Read `Map/README_MAP.txt`. A separate worktree may lack untracked material. Reference the original read-only by configured path.
- 52 files excluding directory markers. 19 original JPEG references in Map/Old, 1 README and 32 PNGs (13 item sheets, 8 scenery, 5 tiles, 4 walls, 1 miscellaneous, 1 projectiles). Decoding all PNGs together would take about 4.85 GiB of RGBA pixels. Process incrementally. Header and image checks complete. Old layout references and numbered sections compared visually.
- Original sheets help identify distorted labels and details. Prefer detailed numbered item sections over the master where appropriate. No inferred source IDs, hitboxes or trustworthy geometry from labels alone. Protect existing manually approved inventory and armor assets.
- Existing 13 Act I zones, character banks and private audio remain the fallback. Verify sources in the current checkout. Never commit private source archives, audio or playable private HTML. Future C01 uses the User's Meshy face references, location and inventory still to verify.
- Prior regression areas to recheck include cursor occlusion, door entry, shooting through walls, locker collisions, character layering, audio activation/combat hitch, standard pistol, arm distortion, identity and armor texture preservation.

## F01 acceptance ledger

Unchecked means unverified in this assignment. Add a command, fixture, result or artifact reference beside each pass. Count only verified checks. A timeboxed shortfall remains visible. 12 of 15 verified.

- [x] F01-01 · Baseline preserved with exact commit, worktree and repeatable legacy smoke result · 147 PASS, exit 0, logs/legacy-before.log
- [x] F01-02 · All archive entries inventoried by type, dimensions and source · source/inventory.json and source/sources.jpg
- [x] F01-03 · Stable individual IDs, source locators and thumbnails available · kit/catalog.json and kit/thumb
- [x] F01-04 · At least 30 usable environmental pieces, 65 distinct cutouts · kit/contact.png and proof/alpha.png
- [x] F01-05 · Projection, inverse selection and hex round-trip fixtures pass · logs/geometry.log
- [x] F01-06 · Versioned map schema and instance/prototype references validated · test_world.mjs
- [x] F01-07 · Place, select, move and delete visually · qa.cjs, proofs 03–05
- [x] F01-08 · Terrain edits leave independent scenery intact · in-place terrain equality and undo/redo
- [x] F01-09 · Save, reopen and compare semantic map state without unintended changes · reopened JSON equality in qa.cjs
- [x] F01-10 · Existing playable character loads and moves on the editor-authored map · logs/first-play.log
- [x] F01-11 · Solid obstacle blocks movement, alternate route remains walkable · feet.json, wall detour both ways
- [x] F01-12 · Original small setting with terrain and enterable building, entry and exit tested · Mile Nine, roof switches 0 → 1 → 0
- [ ] F01-13 · Automated results and visual evidence preserved, baseline rechecked
- [ ] F01-14 · Reproducible editor and gameplay review package with launch instructions
- [ ] F01-15 · Commit, evidence, metrics, limitations, rollback and next operation recorded

**Decision times from actual start** — 60 min manual sample fallback, 105 simplify editor, 135 narrow runtime adapter, 155 feature freeze, 175 final handoff, 180 hard stop. Stop earlier on success. No automatic next campaign.

## Program board

| Stream | State at handoff | Next proof |
|---|---|---|
| Narrative Rev 15 | Included in synced main | Review against code and route assumptions before implementation |
| P0–1 · F01 | In progress | Baseline, shared geometry and playable round-trip |
| P2–4 · F02–F04 | Planned | Repeatable import, spatial tests and streaming benchmark |
| P5 · F05–F06 | Planned | Dry Wells and CLI proof |
| P6–8 · F07–F10 | Planned | Save migrations, data-driven content and travel |
| P7 · W01–W05 | Planned | Vault City conversion pilot, expansion and three frontier regions |
| P9–11 | Planned | Campaign through slides, alternate routes, independent content and persistent NPCs |
| P12 · E01–E02 | Deferred | Calibrated Blender comparison on identical placements |
| P13 · C01–C02 | Deferred | Meshy identity comparison after references reviewed |
| P14–17 | Planned | Combat, atmosphere, balance, certification and distribution |

## How to keep this record current

The agent doing the work updates this file manually at start, meaningful checkpoints and handoff. No background monitoring. Re-read before writing, reconcile other branches and append history. Use one owner per active row. Never silently replace another agent's status. Keep approved scope in MASTER_PLAN.md and changing facts here. Use local relative paths or safe artifact identifiers. Keep credentials and personal details out.

1. Record UTC start, deadline, exact base, branch, scope, owner, artifact directory and next executable step. Check actual elapsed time after context recovery. Never restart a budget on resume.
2. Update the relevant checkboxes and checkpoint evidence. Record failures and changed tactics. After two similar failures switch approaches. Keep the last passing revision. For later assignments preserve the F01 results and add the next finite checklist.
3. Record actual counts, hardware, dimensions, timing samples, test command/result, known gaps, reproduction and rollback. Separate functional coverage (tested units / scoped units) from visual quality (approved / reviewed). Leave unknown quantities unmeasured.
4. At handoff classify complete, partial verified, incomplete or blocked. Preserve exact code commit before the tracker-only follow-up if needed. State local, merged, pushed and delivered status separately. Give the next agent one concrete action.

### Append one record per campaign or checkpoint

```text
UTC / ID / owner / status
Branch / worktree / base / tested SHA / recovery SHA
Start / deadline / elapsed / remaining
Objective and acceptance IDs passed, failed, pending
Commands and results including failed checks
Source entries / extracted / usable / reviewed / approved / map instances
Projection errors / collision failures / load times / memory / frame times / hardware
Evidence paths / editor launch / gameplay launch / reproduce / rollback
Blocker / attempted approaches / fallback / remaining risks
Local commit / integration / publication / User approval
Next concrete operation
```

## History

- 2026-12-25 · Narrative · d1a9bfe · Revision 15 present locally in eight story documents. Gameplay verification separate.
- 2026-12-25 · Planning · Master roadmap and progress ledger initialized. No F01 implementation or session interaction.
- 2026-12-26 01:20 UTC · F01 · Signed-off scope started on isolated branch from 46dd910. Legacy suite running with proof redirected outside Git.
- 2026-12-26 01:23 UTC · F01-01/02 · Offline Chromium 156, Node 22.22.2, Playwright 1.64.1. `node servants/tools/qa_servants.cjs` 172.49 s. Python with Pillow 12.1.0, `import_kit.py inventory` 89.27 s, 624,536 KiB peak RSS. 52 files read, SHA-256 per member. Recovery remains 46dd910.
- 2026-12-26 01:29 UTC · F01-03/04 · `import_kit.py build` 15.32 s, 290,596 KiB peak. 70 registered candidates from seven PNGs. Excluded two close alternates, two unreadable signs and a shelf with overlapping type. Tightened the machinery and rack masks after magnified inspection. 18 ground + 11 wall + 35 prop + 1 roof. 65 distinct RGBA hashes, 65 thumbnails reviewed, none marked approved.
- 2026-12-26 01:33 UTC · F01-05/06 · `node servants/mapper/test_world.mjs` passed 375 tile, elevation and zoom cases (max absolute error 4.55e-13), 2,288 hex centers with six neighbors each, bidirectional collision, version and unknown-field checks. Base layout in progress. Recovery for extraction 924697c.
- 2026-12-26 01:44 UTC · F01-10/12 · First playable checkpoint. [Launch guide](servants/mapper/README.md) and private LAUNCH.txt. Clicked from (789,704) through (915,608) to (915,480) and back using the Servants Vault player. F5 initially opened the campaign Load panel. Registered preview-only capture before the default shortcut and repeated the route successfully.
- 2026-12-26 01:49 UTC · F01-07/08/09/11 · `qa.cjs` 11 browser groups green after correcting a test that assumed a new yard had the same height as the sample. Blank creation, zoom placement, entry and exit, container, replayed coupe, collision and Vault canvas draw. Editor 405 ms, Play 4,610 ms and replay 1,902 ms on this trial. Early proof in proof/trial2. Recovery a177d3b.
- 2026-12-26 01:57 UTC · F01 candidate · Corrected cutaway walls, lamp scale, tabletop offsets and dirt borders. Reduced roof fade to the area over a walker on the far side. Import 15.70 s, peak 291,232 KiB. Trial 4 passed 15 browser groups including draft recovery, the blocked start, a trip behind the bay and a 23,487-pixel change on the live scene. Pre-package evidence in proof/trial4.
