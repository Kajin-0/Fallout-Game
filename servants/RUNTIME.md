# Which game am I looking at?

Start with [current project rules](../AGENTS.md), [progress](../PROGRESS.md) and the one [installation pin](mapper/runtime-pin.json). The pin identifies the private asset donor and installed player baseline. It does not certify that its bundled source has every change on main. See the [interim approval scope](../docs/asset01-r03-checkpoint.md). Compare against fetched main before claiming a change shipped.

| Evidence | Launch | What it establishes |
| --- | --- | --- |
| Installed M01 | Verified installation, normal M01 launch, new game, [review gate](mapper/LEGACY01.md) | Campaign behavior on the named installed revision |
| Detached F5 | Current checkout plus pinned private inputs, commands below | Editable projects and interactions on that specific combination |
| Historical comparison or prototype | Isolated revision, its matching inputs, separate storage | Only the explicitly labelled baseline or experiment |

Never infer current gameplay from an old artifact folder, an export name, newest mtime, successful launch, or matching geography. A working source branch and installed release may differ. A terrain kit, standalone HTML, art study, test fixture or detached recording cannot establish campaign behavior. Keep old material available for rollback and previous comparisons.

## Resolve and check

Use a fresh shell from the repository root. The VPS has a private per-host pointer at ~/.config/servants/m01-root. On another machine set M01_ROOT to the directory containing SHA256SUMS and kit. Never commit paths or private media. A missing or mismatched installation is a staging problem. Keep the last verified baseline, repair the installation or use a labelled study.

```sh
git fetch origin main
git merge-base --is-ancestor origin/main HEAD
git status --short
python3 servants/mapper/runtime_policy.py --full
KIT=$(python3 servants/mapper/runtime_policy.py --kit) || exit 1
export KIT
```

Run the full byte check once per new installation or after a change and before handoff. Builder startup verifies the inventory identity and critical assets. The full check covers every listed file. Record the Git revision, uncommitted changes, exact inventory, project hash, seed, mode, art setting and actual route. Reuse unchanged checks. Restart after edits.

## Builder and agent rehearsal

Use the [authoring guide](../docs/locations/AUTHORING.md) for the reviewed P10 library. Keep that analysis input distinct from the installed game. Set PROJECT to a real exported project and use a fresh disposable browser profile.

```sh
python3 servants/mapper/serve.py --editor --builder --installed-game --kit "$KIT" --library "$P10_MANIFEST" --port 8174
# In another shell with Playwright and CHROME_BIN
node servants/mapper/qa_runtime_policy.cjs "$PROJECT" http://127.0.0.1:8174/mapper/
```

The server uses current entry HTML, HUD, engine logic, dialogue, items and Mapper. Private animation tables, audio and baked scripts stay paired with their art. Two private JSON banks and fauna registrations attach to current logic in memory. Missing source files do not fall through to older scripts. Save the loopback /mapper/runtime-receipt.json and the browser result with the review. The smoke test checks served hashes, reopens F5 and separately loads J16. It does not create a resident or prove a specific NPC used a clip.

For every visual review, name the interface and exercise a real interaction relevant to the change. Compare HUD, cursor, action menu, talk, barter, container, item use, transitions and save/return as applicable. Compare the same route and camera in both builds. Report missing behavior and distinguish generated service dialogue from authored conversations. Recheck the installed campaign before claiming parity. Do not silently change a frozen test midway.

## Character evidence

| Key | Role | Required distinction |
| --- | --- | --- |
| VaultFemale | Blue suit, sheet 133 | Verify the approved R05 lineage and selected action in the actual bank. A player body is not an NPC outfit. |
| Vault13Female | Workwear resident, sheet 153 | Count separately even when the display names resemble each other. |
| RoadLocal | J16 Junkie, sheet 106 | Independent NPC, [four restored actions](mapper/A06.md#reusing-the-j16-junkie-for-a-map-npc). Other actions may use native strips. |

For every generated cast report counts by key and role, unavailable or excluded models and reasons. Inspect actual runtime action selection including rest, movement, interaction, hit, combat and required work or sleep poses. Record unsupported actions and observed fallback by direction. Distinguish installed, assigned, loaded and actually drawn. A missing intended model or unintended fallback blocks that claim. Keep approved native exceptions and never force a character into an unsuitable role to fill a count.

## Promoting a replacement

1. Stage a new cumulative build separately. Verify against approved inputs and the source checkout, including private overlays, sounds, actor registrations and item routes. Check the packed code for drift against main. Identify every difference, including generated data. A build revision label alone is insufficient.
2. In an isolated review branch update the one pin from the independently verified release. Use the full REVISION.txt commit, SHA-256 of SHA256SUMS, source hashes of each baked counterpart and installed hashes for the listed runtime files from the verified inventory. Never rebaseline from a failed preview. Reconcile changed baked logic before updating its hashes. Keep the former pin in Git history.
3. Run the checks below, the browser smoke test and [M01 review](mapper/LEGACY01.md) including its independent layout checks. Preserve the previous install. Promote the pin and evidence together, then switch the local pointer on each host. Older before captures use their own matching reviewed checkout. No automatic promotion from a running campaign.
4. Keep one release and one installed evidence record per revision. Report what remains detached. Update the authoring examples if any command changes.

```sh
python3 -B servants/mapper/test_runtime_policy.py
python3 servants/mapper/portable/test_cache.py
node --test servants/mapper/test_road106.mjs
node servants/mapper/test_runtime_review.cjs
# With the verified M01 launcher running, also check served bytes
node servants/mapper/test_runtime_review.cjs "$M01_URL"
```
