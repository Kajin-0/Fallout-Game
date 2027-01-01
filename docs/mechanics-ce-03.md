# MECH03 · P00–P05 | Current campaign mechanics

Baseline `3eb2b8d` includes VC03 P13 and MECH02 P20. The player target is the private cumulative M01 SFX release. No changes to story, terrain, actor placement, kit, charter, road risk or encounter frequency.

## Reproducing the player checks

Follow [the M01 review instructions](../AGENTS.md#current-m01-gameplay-review) with [review_m01.cjs](../servants/mapper/review_m01.cjs). Launch M01, use its printed URL, start Nolan with an empty profile and preserve the original F6 data. Carry the clinic parcel, earn the day pass, walk Downtown, restart there and walk back. Compare work street and building flags in both story and resolved geometry, terrain, live collision and the camera. Document the exact door states before review. A worker opening a door can change the mask. The frozen M01 release could resolve an old source record to a current district. The guard refused that source even after loading.

[LEGACY01](../servants/mapper/LEGACY01.md) landed during the private comparison. Its campaign projection on main rejects retired layouts before restore and preserves their slots. It redirects old entry addresses to the player launch. The recording wrapper checks the originally requested address as well as the live page. The compatibility update based on the frozen VC03 installation retains that installation’s reader. Keep its matched review separate from qualification of the combined source. Neither mechanics change needs a new save format.

Three positive routes covered the wash, Downtown and return after restart. The four negative controls were standalone, Dry Wells, developer entry and an archived save of the old street. The guard also rejected changes to terrain, collision and flags. Keep the rejection tests separate from filming.

| Current M01 path | What to check on both builds |
|---|---|
| Trade | Offer three caps for a bottle, then four. Reopen to check the completed transfer. |
| Clinic | Pay 25 caps at 18/29 HP. Return at full health and check that the refusal costs nothing. |
| Automap | Four discovered addresses survive reopening. Scan requires the sensor. |
| Combat | A punch leaves one AP. A second punch cannot spend it. Save and restart on the player turn. |
| Road | Check the missing stamp, obtain clearance, book the walk to Gecko, resume the same trip and decline the detected encounter. This seed rolled 5 against 26 and earned 74 XP. |

## Rules and evidence

The [US 1.02d readme mirror](https://github.com/BGforgeNet/Fallout2_Unofficial_Patch/blob/master/data/readme.txt) records particular Push and saving fixes. It supplies neither a general script permission list nor the notice formula. The checks below use supplied world data and [CE e97087b](https://github.com/alexbatalov/fallout2-ce/tree/e97087b9582f37075db347a89898887320753f8b/src). No matching original patched executable or PATCH000.DAT was verified. CE is corroborating evidence. Campaign-specific choices are identified below.

### P03 · Encounter detection

[worldmap.cc](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/worldmap.cc#L3456-L3487) applies a carried sensor bonus once, caps skill with bonus at 95, then adds the signed tile modifier. A roll **below** the threshold succeeds. Scheduled calls resolve the cell at the due minute in travel order. Exploration and ordinary deployments use the current position. The lookup adds no random draws.

Each caller was checked at threshold −1, exact and +1 with skill 80, zero or two sensors and tile values 0 and −15 from the supplied world data. The test sets one in-memory cell at a time. The baseline omitted 18 modifiers, affecting 12 decisions. All 36 checks passed after the change with the same ordered 476 draws. **Live nonzero geography remains blocked.** There is no approved correspondence from [the campaign chart](../servants/mapper/C02.md) to the original tile indices. Unmapped cells stay neutral. A route's danger, surface or name does not establish a tile value.

### P04 · Travel persistence

Twelve histories combined foot, freight and open travel with decline, acceptance, reload at the decision and return from the field. Each retained a single decision and the correct fare, elapsed time and XP. Existing receipts with fewer details remain valid. No change was necessary.

One comparison of 120,000 paired legs on the actual chart found zero differences. Each side had 129,996 stops, 53,460 detections, 2,092,860 XP, 470,400 caps in fares and 308,160,000 elapsed minutes. The controller harness models immediate return at the trail marker. It measures reservation, persistence and clock behavior separately from rendered combat.

### P05 · Push

Hold on a distant worker from the wash. Previously the menu offered Push and could displace the worker. That command is now absent. This is the visible correction in the paired review. The checks above show unchanged live outcomes.

[actions.cc](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/actions.cc#L1996-L2125), critter.cc, animation.cc, combat.cc and game_mouse.cc inform actor, handler, attacker, landing and movement checks. This campaign requires adjacency and an existing order or lane handler. Two legacy work lanes retain their own out-of-combat vetoes. Only a present party member with a Step Aside order and a valid turn can be pushed during combat. Recheck at release and exclude occupied and reserved steps, blocked edges and exits. The moving companion pays once. An earlier actor spends remaining guard. A later actor carries an optional, validated pending cost until dispatch. Old records require no migration.

The matrix crosses six target conditions with two modes and open or sealed destinations. It improved from 16 to 24 passes, including four legal steps. In an isolated combat check a temporary companion received seven of eight AP once after a mouse hold, save and restart. The player retained one AP. These fixtures run separately from review and provide no permission for additional story actors.

## Focused checks

Run from `servants/mapper` against an authorized local install. Set `M01` to the directory containing the launcher and kit.

```sh
node test_mech03_thresholds.mjs "$M01/kit"
node test_mech03_receipts.mjs "$M01"
node --test test_detection.mjs test_mech02_journey.mjs test_mech02_saves.mjs test_mech03_push.mjs
```

Use [qa_mech03_push.cjs](../servants/mapper/qa_mech03_push.cjs) on disposable copies of the two genuine Courtyard checkpoints, the fresh wash and the one-AP player turn. Pass the active game frame to `matrix`, combine the two results and call `verify`. Never include these temporary targets in player evidence.
