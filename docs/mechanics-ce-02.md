# MECH02 mechanics checks

P01 through P20 cover the current Servants of the Gate campaign. Numeric comparisons use CE revision `e97087b9582f37075db347a89898887320753f8b` and the supplied base item archive. No matching official US 1.02d executable or patch overlay was verified. Patch-specific behavior remains unconfirmed. The optional local checks accept a later overlay after the base, with path replacement before PID lookup. Never distribute the game archives or saved games with the tests.

## Trading and equipment

CE `inventory.cc` 4673 and 5091 scale the merchant's whole tray. At equal Barter 40 a 100-cap lighter and seven caps cost 207, or 157 with Master Trader. Try taking a stronger negotiator along, then leaving them behind. The [72-case trade check](../servants/mapper/qa_mech02_barter.cjs) includes partial boxes, loaded magazines, reaction and payment. The [market check](../servants/mapper/qa_mech02_market.cjs) covers refusal, closing, companion exchange and the original three-day restock.

[The equipment check](../servants/mapper/qa_mech02_equipment.cjs) verifies hand-only shades, armor removal and Geiger counter charge per copy. Use the counter again to turn it off. Unused devices in old saves start at prototype capacity. A local run of `tools/check_ce_items.mjs` with `CE_ITEM_CATALOG` set to an unused external filename writes the item classification. The six .44, 5mm and 9mm ammunition records have no consumers among 39 campaign weapons. Existing ammunition, equipment classes and stock distribution are preserved.

## Dialogue and consequences

The [dialogue check](../servants/mapper/qa_mech02_dialogue.cjs) sends three explicit tones and an unmarked reply through each presenter. Empathy reads authored tone only. Existing field choices without that metadata remain neutral. Review retains the transcript across trade. A current detail stays open on return when it is still eligible, and a speaker who can no longer respond closes the exchange.

[Personal exchanges](../servants/mapper/qa_mech02_pockets.cjs) settle against the actor's actual inventory on acceptance. [Services](../servants/mapper/qa_mech02_services.cjs) and [wagers](../servants/mapper/qa_mech02_games.cjs) recheck funds. No stake, payout, dialogue gate or plot reward changed. [Witness tests](../servants/mapper/test_mech02_witnesses.mjs) separate anonymous noise, identification, standing and karma. [Receipt checks](../servants/mapper/qa_mech02_quest.cjs) exercise refusal, payment, follow-up and completed work across area changes and reloads.

## On the road

Compare a freight quote at 17:59 with the same route at 18:00. Night encounter rates start at 18:00. Movement, lighting and city access still use their own schedules. Walking benefits from Pathfinder. Freight keeps the quoted schedule. [Journey checks](../servants/mapper/test_mech02_journey.mjs) exercise the time boundaries, fractional travel, separate draws and spotting rewards. The [road notes](../servants/mapper/C02.md) give the matched sample and the limits of the comparison.

The best available tracker contributes Outdoorsman. A sensor in the player's pack adds 20 once, even if someone else is the tracker. Cap this total at 95 before any verified tile adjustment. Campaign tiles currently have no assigned adjustment. The roll must be below the threshold. A sighting pays 100 minus the threshold in XP, once. A saved reservation keeps its original decision. [Return checks](../servants/mapper/qa_mech02_return.cjs) follow the fare, time and cargo through a stop, a retreat and a victory.

## Automap and controls

Check the player map before entering a room and again after leaving. The district, Pip-Boy and field views remember discovered ground by location and elevation. The editor keeps the full map. Older saves keep their recorded discoveries and start recording local observations where none exist.

For a local scan, put a charged motion sensor in either hand, open the map and press **S**. A sweep uses one charge on that device. Redrawing the map costs nothing. [Sensor checks](../servants/mapper/qa_mech02_sensor.cjs) cover the last charge, both hands and transfer. [Field checks](../servants/mapper/qa_mech02_survey.cjs) cover departure, return and a browser restart.

[Command checks](../servants/mapper/qa_mech02_commands.cjs) verify selection, eligibility and cancellation. [Options](../servants/mapper/qa_mech02_options.cjs) exercise difficulty, Always Run, keyboard focus and reload. [Voiced review](../servants/mapper/qa_mech02_replay.cjs) checks the caption when returning from barter and the end of speech on exit.

## Restoring a party and using field tools

Older saves can contain a party with no training sheets. The [party checks](../servants/mapper/test_mech02_party.mjs) cover the active slot, other followers, returning reserves and a custom recruit. The engine restores missing skills and AP before a first action. It preserves trained ranks, wounds and ammunition on subsequent loads.

The [device checks](../servants/mapper/test_mech02_devices.mjs) distinguish ordinary mechanical jams from scripted lockouts and verify independent midnight resets. A shovel requires a reachable, inspectable burial site. The object must have both burial tags and a compatible label. A sign reusing a grave marker, a nearby character or a locked fitting stays ineligible. The object's address identifies a previous excavation. The [installed check](../servants/mapper/qa_mech02_shovel.cjs) also exercises the normal inventory command and repeat use.

## Character development

Of 119 reference rows, 76 have usable level and rank fields. The picker contains the original 46 and 28 additions. Two have no approved consumer. All 104 selectable ranks have a comparison against rank zero. See [installed effect checks](../servants/mapper/qa_mech02_perks.cjs) for 100 ranks, [travel checks](../servants/mapper/test_mech02_exploration.mjs) for four and additional road consumers, and [training and gate checks](../servants/mapper/test_character_progression.mjs) for 4,684 original and 3,594 additional gate comparisons.

The creation profile owns trait-adjusted attributes. The campaign keeps its 16–45 age range, while the CE editor stops at 35. Gain ranks are permanent and count once. Armor, drugs, withdrawal, sickness and conditional perks enter effective attributes. These drive skills, ordinary perk requirements, carry capacity, melee damage, AP, AC, Sequence and dialogue. Smooth Talker adds one dialogue Intelligence per rank. Gain checks both the natural and effective ceilings. Base HP and level awards use intrinsic attributes. No retroactive HP or training is granted. Training costs use the current skill and save only purchased changes. Fourth tags double trained increases. Only the first three tags receive starting points.

The main references are `perk.cc` 56–174 and 628–732, `stat.cc` 248–366 and 567–577, `character_editor.cc` 5685–5721, `skill.cc` 230–267, `interpreter_extra.cc` 3866, `combat.cc` 4619–4654 and 6343–6506, `light.cc` 50, and `worldmap.cc` 3592. Presence, Cult of Personality and Karma Beacon use campaign reactions. Original patched scripts were unavailable for comparison. Neither local standing nor personal history gets rewritten. Road choices operate within the existing encounter pool after exposure. Pathfinder locks walking time at departure, leaves freight alone and preserves in-progress journeys.

## Level choices

The last column starts with the control, then shows each successive rank. Commas separate outcomes within a rank. Each row uses its own fixture.

| CE | Choice | Catalog | Ranks | Effect tested | Control → ranks |
|---:|---|---|---:|---|---|
| 0 | Awareness | Existing | 1 | Exact HP in Examine | no → yes |
| 1 | Bonus HtH Attacks | Existing | 1 | AP for spear and punch | 4, 3 → 3, 2 |
| 2 | Bonus HtH Damage | Existing | 3 | Melee damage | 10 → 12 → 14 → 16 |
| 3 | Bonus Move | Existing | 2 | Movement-only AP on entering combat | 0 → 2 → 4 |
| 4 | Bonus Ranged Damage | Existing | 2 | Shot damage | 10 → 12 → 14 |
| 5 | Bonus Rate Of Fire | Existing | 1 | Pistol AP | 5 → 4 |
| 6 | Earlier Sequence | Existing | 3 | Initiative | 12 → 14 → 16 → 18 |
| 7 | Faster Healing | Existing | 3 | Three-hour healing | 2 → 4 → 6 → 8 |
| 8 | More Criticals | Existing | 3 | Critical chance | 5 → 10 → 15 → 20 |
| 9 | Night Vision | Existing | 1 | Light at the target | 16384 → 29491 |
| 10 | Presence | Added | 3 | Local reaction score | 0 → 10 → 20 → 30 |
| 11 | Rad Resistance | Existing | 2 | Radiation resistance | 12 → 27 → 42 |
| 12 | Toughness | Existing | 3 | Normal resistance | 0 → 10 → 20 → 30 |
| 13 | Strong Back | Existing | 3 | Carry capacity | 175 → 225 → 275 → 325 |
| 14 | Sharpshooter | Existing | 1 | Range term at 10 hexes | -8 → 8 |
| 15 | Silent Running | Existing | 1 | Sneaking after running | no → yes |
| 16 | Survivalist | Added | 1 | Outdoorsman increase | 0 → 25 |
| 17 | Master Trader | Existing | 1 | Power armor at Barter 0 against 40 | 31250 → 23437 |
| 18 | Educated | Existing | 3 | Training at next level, plus two immediate points on selection | 17 → 19 → 21 → 23 |
| 19 | Healer | Existing | 2 | First Aid minimum and maximum | 1, 5 → 5, 15 → 9, 25 |
| 20 | Fortune Finder | Added | 1 | Initial caps on an ordinary road actor and a city resident | 22, 22 → 44, 22 |
| 21 | Better Criticals | Existing | 1 | Torso severity band | 1 → 2 |
| 22 | Empathy | Existing | 1 | Attitude on an approving reply | none → Approval |
| 23 | Slayer | Existing | 1 | Melee critical | no → yes |
| 24 | Sniper | Existing | 1 | Critical with Luck 5 on rolls 5 and 6 | no, no → yes, no |
| 25 | Silent Death | Existing | 1 | Rear and front damage on ordinary hits | 10, 10 → 20, 10 |
| 26 | Action Boy | Existing | 2 | Maximum AP | 8 → 9 → 10 |
| 28 | Lifegiver | Existing | 2 | Maximum HP at next level from 80 HP | 85 → 89 → 93 |
| 29 | Dodger | Existing | 1 | Unarmored AC | 6 → 11 |
| 30 | Snakeater | Existing | 2 | Poison resistance | 30 → 55 → 80 |
| 31 | Mr. Fixit | Added | 1 | Repair and Science increases | 0, 0 → 10, 10 |
| 32 | Medic | Added | 1 | First Aid and Doctor increases | 0, 0 → 10, 10 |
| 33 | Master Thief | Added | 1 | Steal and Lockpick increases | 0, 0 → 15, 15 |
| 34 | Speaker | Added | 1 | Speech increase | 0 → 20 |
| 35 | Heave Ho | Added | 3 | Maximum throw at Strength 4 and weapon range 33 | 12 → 18 → 24 → 30 |
| 37 | Pickpocket | Existing | 1 | Modifier on a front approach after three attempts | -28 → -3 |
| 38 | Ghost | Existing | 1 | Sneak at raw light 45,875 and 45,876 | 60, 60 → 60, 80 |
| 39 | Cult Of Personality | Added | 1 | Local reaction with −50 karma and −5 personal history | -20 → 10 |
| 41 | Explorer | Added | 1 | Weighted meeting selected at seed 5, minute 173 in both cases | first → second |
| 43 | Pathfinder | Added | 2 | Walking minutes on the Gecko road | 1440 → 1080 → 720 |
| 45 | Scout | Added | 1 | Visible cells after one paid minute | 26 → 45 |
| 46 | Mysterious Stranger | Deferred | 0 | Deferred. No sanctioned stranger event or companion to summon | — |
| 47 | Ranger | Added | 1 | Outdoorsman increase, also changes the seed 3 road draw | 0 → 15 |
| 48 | Quick Pockets | Existing | 1 | Combat inventory AP | 4 → 2 |
| 49 | Smooth Talker | Existing | 3 | Dialogue Intelligence | 6 → 7 → 8 → 9 |
| 50 | Swift Learner | Existing | 3 | XP for a 100 XP award | 100 → 105 → 110 → 115 |
| 51 | Tag | Existing | 1 | Trained Science after the fourth tag | 29 → 34 |
| 52 | Mutate | Existing | 1 | Agility after choosing Small Frame | 6 → 7 |
| 79 | Adrenaline Rush | Added | 1 | Strength at 39 and 40 of 80 HP | 6, 6 → 7, 6 |
| 80 | Cautious Nature | Existing | 1 | Trap spotted on roll 56 | no → yes |
| 81 | Comprehension | Existing | 1 | Science after reading from 30 | 37 → 40 |
| 82 | Demolition Expert | Existing | 1 | Explosive damage | 10 → 20 |
| 83 | Gambler | Added | 1 | Gambling increase | 0 → 20 |
| 84 | Gain Strength | Added | 1 | Strength and Melee Weapons increases | 0, 0 → 1, 2 |
| 85 | Gain Perception | Added | 1 | Perception and First Aid increases | 0, 0 → 1, 2 |
| 86 | Gain Endurance | Added | 1 | Endurance and Outdoorsman increases | 0, 0 → 1, 2 |
| 87 | Gain Charisma | Added | 1 | Charisma and Speech increases | 0, 0 → 1, 5 |
| 88 | Gain Intelligence | Added | 1 | Intelligence and Science increases | 0, 0 → 1, 4 |
| 89 | Gain Agility | Added | 1 | Agility and Small Guns increases | 0, 0 → 1, 4 |
| 90 | Gain Luck | Added | 1 | Luck and Gambling increases | 0, 0 → 1, 5 |
| 91 | Harmless | Added | 1 | Steal increase, requires both skill and karma | 0 → 20 |
| 92 | Here And Now | Added | 1 | Level before and after confirmation | 18 → 19 |
| 93 | HtH Evade | Existing | 1 | Guard with empty hands and with a pistol off hand | 3, 3 → 14, 3 |
| 94 | Kama Sutra Master | Deferred | 0 | Deferred. No existing scene consumes this flag | — |
| 95 | Karma Beacon | Added | 1 | Local reaction with 25 karma | 0 → 10 |
| 96 | Light Step | Existing | 1 | Trap still armed after the step | no → yes |
| 97 | Living Anatomy | Existing | 1 | Living and robotic damage, plus 10 Doctor on selection | 10, 10 → 15, 10 |
| 98 | Magnetic Personality | Existing | 1 | Party limit | 2 → 3 |
| 99 | Negotiator | Added | 1 | Speech and Barter increases | 0, 0 → 10, 10 |
| 100 | Pack Rat | Existing | 1 | Carry capacity | 175 → 225 |
| 101 | Pyromaniac | Existing | 1 | Fire damage | 10 → 15 |
| 102 | Quick Recovery | Existing | 1 | Standing AP | 3 → 1 |
| 103 | Salesman | Added | 1 | Barter increase | 0 → 20 |
| 104 | Stonewall | Existing | 1 | Displacement at 40 damage on draws 49 and 50 of 0–100 | 4, 4 → 0, 2 |
| 105 | Thief | Added | 1 | Sneak, Steal, Lockpick and Traps increases | 0, 0, 0, 0 → 10, 10, 10, 10 |
| 106 | Weapon Handling | Existing | 1 | Weapon penalty three Strength points below minimum | -60 → 0 |

## Restricted definitions

The five level-310 definitions remain unavailable. They are Mental Block (27), Friendly Foe (36), Scrounger (40), Flower Child (42) and Animal Friend (44). The following 38 definitions are outside the level picker. The item check reads each mapped weapon's intrinsic perk field and the two applicable armor fields. A missing source below means the campaign has no corresponding benefit to grant.

| CE | Definition | Source or disposition |
|---:|---|---|
| 53 | Nuka Cola Addiction | Soda addiction. The base row has no stat penalty. Test the delayed event and removal |
| 54 | Buffout Addiction | Buffout withdrawal modifies Strength, Endurance and Agility |
| 55 | Mentats Addiction | Mentats withdrawal modifies Intelligence and Agility |
| 56 | Psycho Addiction | Psycho withdrawal modifies Intelligence |
| 57 | Radaway Addiction | RadAway withdrawal reduces resistance by 20 |
| 58 | Weapon Long Range | Seven ranged weapons. Verify the longer Perception range modifier |
| 59 | Weapon Accurate | Six weapons including the flare. Accuracy contributes 20 |
| 60 | Weapon Penetrate | Six weapons including the powered fist. Penetration changes the damage threshold |
| 61 | Weapon Knockback | Supported displacement divisor of five. No matching weapon in the 38 mapped prototypes |
| 62 | Powered Armor | Power armor adds three Strength and 30 radiation resistance while worn |
| 63 | Combat Armor | Combat armor adds 20 radiation resistance while worn |
| 64 | Weapon Scope Range | Scoped hunting rifle attachment uses the close-range penalty |
| 65 | Weapon Fast Reload | No mapped fast-reload prototype |
| 66 | Weapon Night Sight | Night Sight light override exists. No mapped prototype |
| 67 | Weapon Flameboy | No mapped Flameboy prototype |
| 68 | Armor Advanced I | Advanced armor I has no local item |
| 69 | Armor Advanced Ii | Advanced armor II has no local item |
| 70 | Jet Addiction | Jet withdrawal reduces AP, Strength and Perception. Use the dedicated antidote |
| 71 | Tragic Addiction | No local Tragic deck addiction source |
| 72 | Armor Charisma | No mapped charisma armor. Mirrored shades remain separate |
| 73 | Gecko Skinning | No local scripted skinning award |
| 74 | Dermal Impact Armor | No Dermal Impact surgery. The local clinic has its own choices |
| 75 | Dermal Impact Assault Enhancement | No upgraded Dermal Impact surgery |
| 76 | Phoenix Armor Implants | No Phoenix surgery |
| 77 | Phoenix Assault Enhancement | No upgraded Phoenix surgery |
| 78 | Vault City Inoculations | No corresponding inoculation branch |
| 107 | Vault City Training | No matching training award. Medical checks alone cannot grant a benefit |
| 108 | Alcohol Raised Hit Points | No permanent alcohol HP award |
| 109 | Alcohol Raised Hit Points Ii | No second permanent alcohol HP award |
| 110 | Alcohol Lowered Hit Points | No permanent alcohol HP loss |
| 111 | Alcohol Lowered Hit Points Ii | No second permanent alcohol HP loss |
| 112 | Autodoc Raised Hit Points | Local conditioning grants 10 HP and one Endurance once. Shares the clinic flag with optical calibration |
| 113 | Autodoc Raised Hit Points Ii | No second Auto-Doc HP award |
| 114 | Autodoc Lowered Hit Points | No permanent Auto-Doc HP loss. Failed unsupervised procedures use the existing wound rule |
| 115 | Autodoc Lowered Hit Points Ii | No second permanent Auto-Doc HP loss |
| 116 | Expert Excrement Expeditor | No corresponding story award |
| 117 | Weapon Enhanced Knockout | Knockout flag is recognized for a critical. No mapped weapon supplies it |
| 118 | Jinxed | The existing Jinxed trait affects misses. No duplicate level pick |

The Vault 8 clinic keeps its existing prerequisites and cost. Either procedure sets one shared flag. Conditioning changes Outdoorsman with Endurance, while optical calibration changes the Perception skills. Neither spends a level choice. The campaign tracks reputation badges separately, including the Champion threshold at 120 karma.

## Reproduction

Use an isolated campaign and a private M01 install. Set `FALLOUT2_CE_SRC` to the pinned source directory for gate comparisons. Set `GATE_PROOF` to a private output directory outside the checkout. The local Mapper URL ends in `/mapper/`.

```sh
node servants/tools/check_ce_items.mjs "$MASTER" "$INSTALL/servants"
node --test servants/mapper/test_mech02*.mjs servants/mapper/test_character_progression.mjs servants/mapper/test_ce_combat.mjs
node servants/mapper/qa_mech02_barter.cjs "$GAMEURL"
node servants/mapper/qa_mech02_dialogue.cjs "$GAMEURL"
node servants/mapper/qa_mech02_return.cjs "$GAMEURL" quiet
node servants/mapper/qa_mech02_sensor.cjs "$GAMEURL"
node servants/mapper/qa_mech02_perks.cjs "$GAMEURL"
node servants/mapper/qa_character_progression.cjs "$GAMEURL"
node servants/mapper/qa_traits.cjs "$GAMEURL"
```
