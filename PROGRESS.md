# Servants of the Gate | Active progress

Updated 2026-12-25 · Initial documentation handoff · [Master plan and F01 brief](MASTER_PLAN.md)

## Resume here

**Next proposed assignment is F01. Await the User's start instruction.** No F01 clock has started. No session is claimed by this file. On authorization, verify the current checkout and active ownership, fetch before branching, preserve local work, open an isolated worktree and record a baseline. The first proof is a small editor-authored map played with the existing character.

| Field | Current value |
|---|---|
| Project | Fallout-Game · active entry [servants](servants/README.md) · VPS checkout `~/Fallout-Game` |
| Baseline observed before handoff | Local main `d1a9bfe144ff3e4c618c681c2e2042c25f07e64b`, one ahead of local origin/main tracking ref. Recheck remote before implementation |
| Last known implementation | Playable Act I vertical slice, historical standalone Last Draw builds separate. No fresh runtime certification in this documentation handoff |
| Narrative | [Revision 15](docs/story/) committed locally at d1a9bfe. All eight document headings checked. Later acts are designs. Full editorial approval and runtime delivery unverified |
| Active owner / worktree / base | Unclaimed / pending / resolve at start |
| Start UTC / deadline UTC / elapsed | Unset / unset / 0 min of proposed 180 |
| Phase / last passing checkpoint | Preflight pending / none recorded for F01 |
| Tests, measurements and review artifacts | Pending. No new game build in this handoff |
| Blockers | None established. Verify source availability, runtime dependencies and competing checkouts |
| Next operation | On authorization start F01-01. Read the last section of MASTER_PLAN.md and set the hard deadline |

### Inputs inherited from prior inspection

- Private archive `_incoming_map_assets_20261225/Map.zip` in the original checkout, approximately 1.6 GB. Read `Map/README_MAP.txt`. A separate worktree may lack untracked material. Reference the original read-only by configured path.
- 52 files excluding directory markers. 19 original JPEG references in Map/Old, 1 README and 32 PNGs (13 item sheets, 8 scenery, 5 tiles, 4 walls, 1 miscellaneous, 1 projectiles). Decoding all PNGs together would take about 4.85 GiB of RGBA pixels. Process incrementally. Six sheets sampled previously. Extraction and asset-level quality remain unverified.
- Original sheets help identify distorted labels and details. Prefer detailed numbered item sections over the master where appropriate. No inferred source IDs, hitboxes or trustworthy geometry from labels alone. Protect existing manually approved inventory and armor assets.
- Existing seven Act I zone plates, character banks and private audio remain the fallback. Verify sources in the current checkout. Never commit private source archives, audio or playable private HTML. Future C01 uses the User's Meshy face references, location and inventory still to verify.
- Prior regression areas to recheck include cursor occlusion, door entry, shooting through walls, locker collisions, character layering, audio activation/combat hitch, standard pistol, arm distortion, identity and armor texture preservation.

## F01 acceptance ledger

Unchecked means unverified in this assignment. Add a command, fixture, result or artifact reference beside each pass. Count only verified checks. A timeboxed shortfall remains visible. At creation 0 of 15 verified.

- [ ] F01-01 · Baseline preserved with exact commit, worktree and repeatable legacy smoke result
- [ ] F01-02 · All archive entries inventoried by type, dimensions and source
- [ ] F01-03 · Stable individual IDs, source locators and thumbnails available
- [ ] F01-04 · At least 30 usable environmental pieces, actual count and exclusions recorded
- [ ] F01-05 · Projection, inverse selection and hex round-trip fixtures pass
- [ ] F01-06 · Versioned map schema and instance/prototype references validated
- [ ] F01-07 · Place, select, move and delete visually
- [ ] F01-08 · Terrain edits leave independent scenery intact
- [ ] F01-09 · Save, reopen and compare semantic map state without unintended changes
- [ ] F01-10 · Existing playable character loads and moves on the editor-authored map
- [ ] F01-11 · Solid obstacle blocks movement, alternate route remains walkable
- [ ] F01-12 · Original small setting with terrain and enterable building, entry and exit tested
- [ ] F01-13 · Automated results and visual evidence preserved, baseline rechecked
- [ ] F01-14 · Reproducible editor and gameplay review package with launch instructions
- [ ] F01-15 · Commit, evidence, metrics, limitations, rollback and next operation recorded

**Decision times from actual start** — 60 min manual sample fallback, 105 simplify editor, 135 narrow runtime adapter, 155 feature freeze, 175 final handoff, 180 hard stop. Stop earlier on success. No automatic next campaign.

## Program board

| Stream | State at handoff | Next proof |
|---|---|---|
| Narrative Rev 15 | Local documents committed | Review against code and route assumptions before implementation |
| P0–1 · F01 | Proposed | Baseline, shared geometry and playable round-trip |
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
