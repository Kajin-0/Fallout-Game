# M01 campaign and review checks

[Runtime selection and review checks](../RUNTIME.md) · Verify the installed baseline, source changes and actual character banks before recording.

Launch the **installed** game with M01, WorldMapper or `python3 Launch.py`.
All default to the loopback address ending in `/mapper/frontier.html?m01=1`.
Use the same browser profile, host and port to reopen your journals.
On a source server use `python3 servants/mapper/serve.py --kit "$KIT" --port "$PORT"`.
A complete private installation needs the matching Charter, survey, approved art
and sound. An incomplete kit must fail at campaign startup. Use `--editor` to
work with a small kit, or `--edit-m01` and `--survey` for the authoring tools.

## What loads

The shared engine document still supplies the playtest iframe. Opening the old
index, Dry Wells game page, pilot or F-series player URL goes to M01. F05/F06
authoring, Dry Wells documents, local drafts, the survey shelf and F5 remain
isolated tools. Their slots and screenshots cannot stand in for a player run.

`frontier/current.mjs` is the release projection between the validated editable
project and the runtime. M01 uses the frontier revision 1 project, edition 5,
Charter 1 and its survey. The launch check validates district IDs, map IDs,
survey sources, elevations and passage endpoints. The engine checks the built
work street, C05 intake, locker, Stacks and hatch. The spawn is hex 121,155 on
outer-court. Keep the native camera. Do not recognize geography by name alone.

| Physical floor | Retired separate implementation | Remaining use |
| --- | --- | --- |
| outer-court | annex, tavern | Processing work room and Spittoon on foot. Stacks was already integrated. The conduit and cellar still reach mains. |
| citizens | service, shops, assignments | D07 street workshop, D08 counters and D03 allocation. Reuse the workbench, action anchors and staff. |
| plaza | chamber | West gallery podium, relay, hatch, delegation, deliberate call and taking the floor. |

The separate processing-apron still has a live margin, named people, hazard
and work interactions. Keep it. The other floors are mains, medbay, lab,
overflow, ridge, gardens and diversion. A script household can still key a
death, trade, conversation, appointment or witness without being a loadable
room. Road travel must attach the exact incoming session zone, including
generated encounters. The authored exit graph excludes scripted actions,
including the integrated conduit, custody, hearing and pipeline handoff.

The audited input had 419 published maps, 652 authored exits and 114,183
objects. M01 retains 413 maps, 638 authored exits and 113,629 objects before
runtime dressing. All 89 surveyed maps remain. The city subset goes from 17
to 11 floors. The campaign also resolves 520 sector addresses across six
terrain groups. Separate encounter survey sources and alternate companies
do not count as additional published towns. The private editable stock stays
intact. Release dependency records follow the projected graph, not the old
pilot and editor catalogs. No original or restored pixels were removed.

## Records

F6 and F7 still use the M01 namespace. Import accepts current campaign records
including city, road and field returns. Standalone v21, Dry Wells, old editions,
missing current street flags or seed, detached addresses and unsupported layout
versions require a new game. Keep original files and slots. The reader checks
before conversion or restore, including previous versions before replacing a
journal. The private iframe serializer still uses the engine's internal v21
shape. It is not a player import format.

## Verification and recording

From the checkout root, set KIT to the installed kit, URL to the printed
loopback server's `/mapper/` directory and GATE_PROOF to private scratch.
Use a disposable Chromium profile and a free private port.

```sh
node servants/mapper/test-tenants.mjs "$KIT"
node servants/mapper/qa_entry_m01.cjs "$URL"
node servants/mapper/qa_current_m01.cjs "$URL"
node servants/mapper/qa_civic_walk.cjs "$URL"
node servants/mapper/qa_continuation.cjs "$URL"
```

`checks.cjs` distinguishes explicitly isolated tests. The classic
`mech02_native.cjs` v21 engine restart, prototype controls and injected branch
fixtures are technical tests only. Use the normal player launch for review.

For recording, import `{entry, review}` from `campaign_review.cjs`, pass
`entry` to `boot` and put the first capture operation inside the callback to
`await review(ctx, options, record)`. Provide an independently approved
layout manifest, source quicksave bytes as text, full commit and inventory
digests, route and side. Preserve the returned receipt. Use the MECH03
`check` function at subsequent landmarks and pair after evidence with before.
Missing guard, wrong entry, synthetic mode, unapproved terrain or collision,
wrong seed and wrong return address must stop capture. Never approve a new
manifest from the run being graded.

Use the checked-in review_m01.cjs and matching runtime-pin.json. The recorder checks the installed commit, inventory and live loopback resources before the first capture.
Set M01_LAYOUT to the approved manifest JSON array path, M01_COMMIT and
M01_INVENTORY to the full source and installed inventory digests when running
`qa_current_m01.cjs` to include the positive and negative review gate checks.

## Handoff checks

The installed player smoke uses a new character, the actual two-level entry
and an independent opening manifest. It checks the three integrated rooms,
manual journals, valid export/import, rejection before slot changes, process
restart and deletion. Source Python and installed Go each routed eight old
and current entries to the same launch. The P12 locker test now checks the
two empty item-copy dictionaries created on transfer. The previous assertion
also failed on the unmodified baseline.

The separate crossing and continuation fixtures used prepared papers or a
hearing state. They exercised four reciprocal surface walks with a companion,
the gallery call, a failed road attachment, retry and a playable scales save.
Other checks covered the clinic, finite trade, bar, Vault 8, sector returns,
Workshop F5 and slot recovery. The earlier v21 restart adapter is still a
technical engine fixture. No private review video or player package was made.
Windows was cross-built only. Match a real route on the same host for timing
comparisons. The shared machine's baseline varied substantially during this pass.

The Cistern check uses the first available player turn if Trix has yet to
cover the party. The previous driver could time out on the baseline when
a scorpion won initiative. The installed check verified the three live
opponents, retreat, return and actual covering fire.
