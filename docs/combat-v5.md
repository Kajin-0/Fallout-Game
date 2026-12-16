# Last Draw combat rules

The two empty equipment slots offer punch and kick respectively. The highest eligible primary and secondary techniques replace their earlier versions. Right-click cycles through primary, aimed primary, secondary and aimed secondary, skipping locked modes. Fast Shot removes aiming. Aiming adds 1 AP. Bonus HtH Attacks deducts 1 AP.

## Unarmed techniques

All listed requirements must be met. A dash means no additional requirement. Critical percentages are a separate roll on an otherwise ordinary hit.

| Technique | Slot | Level | Strength | Agility | Unarmed | AP | Damage bonus | Extra crit | Penetrates |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Punch | 1 primary | — | — | — | — | 3 | 0 | 0% | No |
| Strong Punch | 1 primary | — | — | 6 | 55% | 3 | 3 | 0% | No |
| Hammer Punch | 1 primary | 6 | 5 | 6 | 75% | 3 | 5 | 5% | No |
| Haymaker | 1 primary | 9 | 5 | 7 | 100% | 3 | 7 | 15% | No |
| Jab | 1 secondary | 5 | 5 | 7 | 75% | 3 | 3 | 10% | No |
| Palm Strike | 1 secondary | 12 | 5 | 7 | 115% | 6 | 7 | 20% | Yes |
| Piercing Strike | 1 secondary | 16 | 5 | 7 | 130% | 8 | 10 | 40% | Yes |
| Kick | 2 primary | — | — | — | — | 3 | 0 | 0% | No |
| Strong Kick | 2 primary | — | — | 6 | 40% | 4 | 5 | 0% | No |
| Snap Kick | 2 primary | 6 | — | 6 | 60% | 4 | 7 | 0% | No |
| Power Kick | 2 primary | 9 | 6 | 6 | 80% | 4 | 9 | 5% | No |
| Hip Kick | 2 secondary | 6 | 6 | 7 | 60% | 7 | 7 | 0% | No |
| Hook Kick | 2 secondary | 12 | 6 | 7 | 100% | 7 | 9 | 10% | Yes |
| Piercing Kick | 2 secondary | 15 | 6 | 8 | 125% | 9 | 12 | 50% | Yes |

[Unarmed.modes](../dist/unarmed.js) takes effective character stats. Stats and perks are inputs to this calculation. The demo has no full character progression system. Jab follows Community Edition’s 3 AP, +3 damage and 10% extra critical roll. The printed manual lists 6 AP, +5 damage and 5% instead.

## Pump station encounter

[Rules](../dist/rules.js) sets the courier’s turn budget to 10 AP. Movement costs 1 per hex, inventory entry 4, quick healing 2 and swapping 0. Use the selected mode’s AP for attacks.

The radscorpion has 36 HP, AC 8, a +15 large-target modifier, damage threshold 1 and no percentage resistance. These are encounter settings. At 75% Unarmed the normal contact chance is 82%. The full location penalty adds to the critical roll. Only half is deducted from the unarmed hit chance, which is limited to 0–95%.

| Location | Full penalty | Contact at 75% | Possible additional result on a critical hit |
| --- | ---: | ---: | --- |
| Uncalled or carapace | 0 | 82% | Bypass shell or stun |
| Forelegs or hindlegs | 20 | 72% | Slow or stun |
| Tail | 30 | 67% | Weaken sting |
| Claw | 30 | 67% | Weaken claw |
| Brain | 30 | 67% | Stun |
| Head | 40 | 62% | Stun |
| Eyes | 60 | 52% | Blind |

A successful percentile roll gains one critical point per full ten points of success margin. Add the location modifier and the character’s critical chance, defaulting to Luck or 5. An extra technique roll applies only if the first critical check fails.

Raw damage ranges from 1 to 2 plus melee damage at the upper end. Add the technique bonus to both bounds. Melee damage defaults to the greater of 1 and Strength minus 5. Apply any critical multiplier before subtracting threshold. Penetration and shell bypass reduce the threshold to one fifth, rounded down. With Strength 8, ordinary Strong Punch and Strong Kick deal 3–7 and 5–9 damage after the shell respectively.

## Simplifications

- Five severity tiers use percentile cutoffs of 20, 45, 70 and 90. Better Criticals adds 20 to the roll. The top tier stops short of automatic death. No critical misses or calendar restrictions apply.
- A critical can trigger one status. Knockdown and knockout map to stun. Leg injuries map to slow. Some effects require a failed ten-sided save against the creature’s Agility or Endurance, each set to 5 before modifiers.
- The creature uses its own attack model. Claw and sting start at 100 and 94 accuracy, minus player AC including saved AP. A damaged attacking part and blindness each subtract 25. A normal claw deals 5–8 damage and a sting 7–12. An impaired attack deals 60% damage and loses its 5% chance of a 1.5× critical.

## Verification

Run the focused checks from the project root with `node --test test/unarmed.test.cjs test/rules.test.cjs`. They cover all upgrade gates, mode order, all 900 target and hit-roll combinations, damage bounds, critical effects and defensive modifiers.

- [Fallout 2 manual](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf?t=1572025546) — printed pages 40–43, 49, 92–94 and 121–125.
- Community Edition [technique values](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L6343-L6505), [selection](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L6598-L6637), [mode order](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/interface.cc#L1218-L1258), [AP modifiers](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/item.cc#L1665-L1714) and [aim eligibility](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/item.cc#L1823-L1842).
- [Target penalties](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L172-L182), [contact modifiers](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L4428-L4491), [critical checks](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L3852-L3884) and [success margin](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/random.cc#L85-L127).
- [Radscorpion critical table](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L694-L776), [severity](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L4102-L4139), [stat saves](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/stat.cc#L708-L722) and [English location labels](https://github.com/BGforgeNet/Fallout2_Unofficial_Patch/blob/master/data/text/english/game/combat.msg).
- [Strength scaling](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/stat.cc#L556-L571), [damage bounds](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/item.cc#L1275-L1290) and [armor resolution](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L4530-L4615).

## Encounter and loot

In this encounter a stun consumes the creature’s next turn, a leg injury raises the cost of walking from 1 to 2 AP per hex and blindness subtracts 25 percentage points from its attacks. The field menu and character panel pause the simulation. Right-click a defeated creature or tap its remains to approach and search. This scorpion carries exactly one [scorpion tail](https://fallout.fandom.com/wiki/Scorpion_tail_%28Fallout_2%29) with weight 20 lb and nominal value $10. Its loot record is independent of any injury. The demo has no encumbrance, trading, antidote manufacture or general drop tables.

The default character is a level 5 preset with Strength 8, Agility 10 and Unarmed 75%. The six presets are for trying unlocks without grinding. Combat locks the selection. An empty first slot cycles through Strong Punch, aimed Strong Punch, Jab, and aimed Jab at the default level. The empty second slot alternates Strong Kick and its aimed version. The aim shortcut on a live foe, automatic approach, time scale, presets, foe balance and guaranteed loot are choices for Last Draw.

### Reproducible playtest

Run `node tools/simulate.cjs 200 1` to compare ordinary attacks in 600 headless fights. Each mode uses the same 200 deterministic seed indices. The courier approaches from the default starting hex, spends available AP attacking, and ends the turn when another attack would cost too much. There is no healing, retreat or targeting. The clock advances in 50 ms steps. Run `node tools/simulate.cjs 1 31` for a single paired replay at index 31.

| Attack | Wins | Mean rounds | Mean final HP |
| --- | ---: | ---: | ---: |
| Strong Punch | 199/200 | 3.835 | 32.680 |
| Jab | 197/200 | 3.710 | 33.675 |
| Strong Kick | 195/200 | 3.890 | 32.180 |

All runs terminated in victory or defeat. These are results for this encounter and strategy only.
