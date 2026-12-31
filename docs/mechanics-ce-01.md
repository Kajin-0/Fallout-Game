# MECH01 · Combat, equipment and character rules

The User requested a mechanics comparison for Servants of the Gate. This pass starts at e0a7195. It follows the project's [Fallout 2 CE pin](https://github.com/alexbatalov/fallout2-ce/tree/e97087b9582f37075db347a89898887320753f8b/src) and the supplied base MASTER.DAT (SHA-256 1c7507ef59d90f74b3cf39db68b8be9fc82ba589fce801ea157dd7b917096c85). The game continues to use its own campaign, actors, geography and quest rules. No new meetings, assets or scripted choices.

## What to try

* **Ammunition and armor.** Load the 10mm SMG with JHP, keep only AP in reserve and press R. The old magazine stays intact and costs no AP. Hold on the gun in inventory, choose Unload, then drag AP onto it. Check the returned JHP and the loaded weight. An incomplete ammunition box counts separately in a weapon and in reserve. AP halves base damage and reduces resistance by 25 points. JHP doubles damage and adds 25 points to resistance. Neither changes threshold. Penetrating attacks reduce threshold alone. Critical bypass reduces both defenses. EMP leaves the human inside power armor protected. T-51b weighs 42 lb under the original integer weight rule and adds 30 points of radiation resistance. Combat armor adds 20.
* **Attacks.** Check aim cycling on a burst-only gun and with Fast Shot. Compare the AP preview of an aimed punch after moving against the actual charge. Automatic-only guns fire a short last burst, including on AI turns. Load 30 small energy cells into a Ripper or 25 into a Mega Power Fist. A strike consumes one or two cells respectively, including a miss. One final cell powers the last punch. Both stay melee weapons.
* **Character development.** Train a skill, choose an eligible perk, undo the training and confirm. The stored draft should preserve the perk. Educated gives its immediate award. Unspent points cap at 99 on new awards. Tag! counts prior training without folding temporary modifiers into the sheet. Reading takes 11 minus effective Intelligence hours, advances the district clock and grants no XP. An old balance above a new limit remains available.
* **Recovery.** Use the Pip-Boy for one hour and two hours without closing it. One three-hour interval heals the player and eligible companions at their own rates where authored. Normal waiting gives no rest credit. Venom loses two points per event and costs one HP, with delay in seconds equal to 505 minus five times the current level. A combat round contributes five seconds. Closing a menu or waiting on a paused frame cannot trigger wall-clock venom. At low health poison interrupts rest. Morning on the alarm is 08:00. The local gate's 07:00 curfew lift and 21:00 night shift stay intact.
* **Medicine.** A Stimpak heals 10–20 HP, a Super Stimpak heals up to 75 before 3 and 6 HP of delayed damage. Antidote reduces venom by 25 at each of three stages. RadAway removes up to 25, 50 and 75 at injection, two hours and four hours. Rad-X loses half its effect after a day and the rest after two. Chem Resistant halves the delays. Check a save between doses.

## Trace and repeat

| Evidence | What was checked |
|---|---|
| CE item.cc 757–804, 1438–1714, 1823–1842 and 2598–2680, proto.cc item reader | Weight, same-type reload restrictions, AP and aiming, delayed doses and their random bounds |
| CE combat.cc 3071, 3847–3903, 4330–4491, 4528–4630 and 5643–5679 | Round duration, critical checks, perception, ammo and defense order, charge spending |
| CE perk.cc 56–174, stat.cc 556–576 and 737–777, skill.cc 238–267, character_editor.cc 5685–5721 and 5943–5958, proto_instance.cc 776–809 | Eligibility and ranks, skill progression, tags and books |
| CE critter.cc 327–401, pipboy.cc 1798–1832 and 2177–2195, party_member.cc 828–845 | Poison resistance and events, alarms and recovery |
| MASTER.DAT base item records by embedded PID, PIPBOY.MSG 302–315, MISC.MSG 3000–3003 | 21 ammunition and 38 weapon mappings, armor 1/2/3/17/74 and medical items 40/48/49/109/144 |

Run from the repository root. Supply a private path for the base archive, the CE src directory at the pinned revision, and a verified private M01 installation. The item reader works in memory. Neither reference belongs in Git.

```sh
node servants/tools/check_ce_items.mjs "$MASTER" "$M01/servants"
FALLOUT2_CE_SRC="$CE_SRC" node --test servants/mapper/test_{medical_clock,fallout2_mechanics,ce_combat,ammo_inventory,character_progression,rocket,dialogue_persistence,dialogue_surface,tactics,road_tactics,originals,sheet_rules}.mjs
for group in saves sm01 expeditions roads road_watches regional_companies
do
  node "servants/mapper/test_$group.mjs" "$M01/kit" || exit 1
done
```

Start the installed M01 launcher on loopback, set GAMEURL to the Mapper URL and GATE_PROOF outside Git. The browser checks use isolated profiles. The skirmish matrix steps the live simulation by 50 ms per step. It measures rule outcomes, without measuring rendering performance.

```sh
node servants/mapper/qa_mechanics_ce.cjs "$GAMEURL"
node servants/mapper/qa_character_progression.cjs "$GAMEURL"
node servants/mapper/qa_traits.cjs "$GAMEURL"
node servants/mapper/qa_exit_combat.cjs "$GAMEURL"
node servants/mapper/qa_skirmish.cjs "$GAMEURL" --full
```

## Evidence from this pass

| Check | Result |
|---|---|
| Selected item fields in the previous private build and MECH01 | 34/59 to 59/59. Compare box or magazine capacity, weight and value, AC, DR, damage, attack costs, strength, range, handedness, burst fields and compatible calibers where applicable. The campaign's separate throwing spear is outside these 59. |
| Perk prerequisites at natural SPECIAL, skill and level boundaries | 129 differences across 16 perks reduced to zero in 4,684 comparisons over 46 implemented perks |
| Targeted Node run with CE present | 73 passed, plus 88 save validation and recovery checks |
| Installed Chromium checks | 8 creation pairs through reload, 137 trait combinations, skill draft and quicksave, timed treatment, mixed magazines, powered melee inventory and road escape |
| Controlled combat | 600 engagements in five fields, 3,162 rounds, 2,104 enemy shots and zero enemy shots flagged through blocked lines by the harness |
| Private delivery | 13,647 installed files and 160 aliases verified. All 27 prior inventories replayed forward and back. PowerShell installed, repeated and rolled back on a disposable RE02-P04 copy on Linux. Native Windows remains untested. |

## Remaining differences

The campaign has a dedicated thrown spear, abbreviated AI burst patterns and its own simplified critical injury and fumble tables. Day-one critical timing and exact stray-round trajectories still need comparison. Magazines are tracked per owner and weapon type. Trading a loaded weapon between party members still needs per-instance transfer semantics. The district clock has minute precision, a one-day rest limit protects story checks, and out-of-combat venom has a one-HP safety floor. Radiation sickness still uses the campaign's existing severity model. These results cover the named scenarios and records only.
