# Last Draw character sheet

[CharacterStats](../dist/stats.js) reads the active courier. A new shift starts at level 5 with 65/90 HP, armor class 25 and 75% Unarmed. Spending one point on Unarmed raises the normal contact chance against the yard's radscorpion from 82% to 83%. The cap is 95%. [Technique selection](combat-v5.md) also checks level, Strength, Agility and the new rating.

## Profile defaults

Use `CharacterStats.open(state, defaults)` to supply missing fields. The encounter's `state.profile` takes precedence. All scores describe the equipped courier. They are unsuitable as a point budget for creating a new character.

| Field | Default | Basis |
| --- | --- | --- |
| Strength, Agility | 8, 10 | Existing encounter profile |
| Perception, Endurance, Charisma, Intelligence, Luck | 5 each | Average for each unspecified attribute |
| Tags | Repair, Speech, Outdoorsman | Three specialties selected for the courier's work |
| Skill points | 15 | One training allowance of 5 + 2 × Intelligence |
| XP | 10,000 at level 5 | Level floor of 500 × level × (level − 1) |
| Next level | 15,000 at level 5 | Same formula at the next level |

The six existing level presets retain their effective Unarmed ratings of 35%, 75%, 80%, 100%, 115% and 130% for levels 1, 5, 6, 9, 12 and 16. Strength 8 and Agility 10 give an Unarmed base of 30 + 2 × (10 + 8) = 66%. A tag would push the starting rating to 86%, exceeding the existing 75% default. The presets override the formula, including the low 35% training example. No perks or traits are assumed.

The supplied character screenshot guides the order and names of the fields. Its save-specific character, perks and totals do not carry over. XP gives context for the presets. The station has no automatic leveling or repeatable XP rewards.

## Skill allocation

Each of the 18 rows uses the same coefficients for its base rating and displayed formula. A tagged skill receives +20 percentage points at initialization and normally gains two points per purchase. Other skills gain one. A saved skill rating already includes the tag bonus. The purchase price uses the current rating before the increase.

| Current rating | Cost per purchase |
| --- | ---: |
| 0–100% | 1 |
| 101–125% | 2 |
| 126–150% | 3 |
| 151–175% | 4 |
| 176–200% | 5 |
| 201–299% | 6 |
| 300% | At cap |

For example, a tagged skill costs one point to move from 99% to 101%, then two points to reach 103%. At 299% only one percentage point remains available. Undo restores the exact price and rating, including at band boundaries.

- Open a draft with `CharacterStats.open(state)`. Use `change(id, 1)` to buy and `change(id, -1)` to reverse purchases made in that draft. Discard the draft to cancel.
- `preset(level)` switches training examples. Unconfirmed Unarmed purchases are refunded when changing presets. Confirmed Unarmed ratings persist per preset. The point balance and other skills are shared. Switching presets grants no additional points.
- `commit()` applies valid changes to `state.profile` once. A change to level or Unarmed resets both hand mode selections. Combat, death and endings lock edits. A stale draft cannot replace a newer profile.
- The remaining 17 skills retain purchased ratings within the run. The station currently checks Unarmed in combat. Other skills have no new quest checks, trading rules or medical effects.

## Derived statistics

Current and maximum HP come directly from the loadout. Armor Class includes any remaining turn guard. The combat engine fixes the full turn allowance at 10 AP. The suit contributes no percentage damage resistance. Melee Damage defaults to the greater of 1 and Strength minus 5. Critical Chance defaults to Luck. Both honor explicit combat profile values.

Carry Weight is 25 × (Strength + 1) pounds. Poison and radiation resistance are 5 × Endurance and 2 × Endurance percent. Sequence is twice Perception. Healing Rate is the greater of 1 and Endurance divided by 3, rounded down. These five values are informational. The yard has no encumbrance, poison, radiation or resting systems, and the courier has the first turn.

## Evidence and verification

- The supplied *Fallout 2* English manual covers SPECIAL ranks and tags on printed pp. 22–30, sheet controls on pp. 49–56, derived stats and skills on pp. 85–99, and experience and skill points on pp. 115–116. The 200% limit on p. 91 differs from the game's 300% cap. The sheet follows the Community Edition calculation.
- Fallout 2 Community Edition, revision `e97087b9` — [skill order and tag count](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/skill_defs.h#L9-L31), [base coefficients](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/skill.cc#L78-L97), [tag bonuses and cap](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/skill.cc#L236-L266), [charge timing](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/skill.cc#L309-L324), [cost bands](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/skill.cc#L352-L370), [derived formulas](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/stat.cc#L554-L578) and [experience thresholds](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/stat.cc#L651-L674).
- Run `node --test test/stats.test.cjs test/unarmed.test.cjs test/rules.test.cjs` from the project root. The data tests include purchases from every integer rating below 300%, reverse refunds, all presets, stale writes, combat locks, the Jab eligibility threshold and the encounter's actual hit calculation.
