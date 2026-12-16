'use strict';
// Empty-hand mode selection. Skill is a percentage, not a fraction.
// Reference values: Fallout 2 manual pp. 92–94 and Fallout 2 CE e97087b9
// (combat.cc 6343–6505, interface.cc 1218–1258, item.cc 1665–1714).
// CE's Jab differs from the printed table. Use its 3 AP, +3 damage, 10% roll.
const Unarmed = (() => {
  // Each list is strongest first. Only its best eligible entry appears.
  //                        level  ST  AG  skill   AP  bonus  crit   pierce
  const punch = [
    [
      ['Haymaker',             9,  5,  7,   100,   3,    7,   15],
      ['Hammer Punch',         6,  5,  6,    75,   3,    5,    5],
      ['Strong Punch',         1,  1,  6,    55,   3,    3,    0],
      ['Punch',                1,  1,  1,     0,   3,    0,    0]
    ], [
      ['Piercing Strike',     16,  5,  7,   130,   8,   10,   40,  true],
      ['Palm Strike',         12,  5,  7,   115,   6,    7,   20,  true],
      ['Jab',                  5,  5,  7,    75,   3,    3,   10]
    ]
  ];
  const kick = [
    [
      ['Power Kick',           9,  6,  6,    80,   4,    9,    5],
      ['Snap Kick',            6,  1,  6,    60,   4,    7,    0],
      ['Strong Kick',          1,  1,  6,    40,   4,    5,    0],
      ['Kick',                 1,  1,  1,     0,   3,    0,    0]
    ], [
      ['Piercing Kick',       15,  6,  8,   125,   9,   12,   50,  true],
      ['Hook Kick',           12,  6,  7,   100,   7,    9,   10,  true],
      ['Hip Kick',             6,  6,  7,    60,   7,    7,    0]
    ]
  ];

  function modes(id, profile = {}) {
    const choices = id === 'punch' ? punch : id === 'kick' ? kick : [];
    const { level = 1, strength = 1, agility = 1, unarmed = 0, fastShot = false,
      bonusHthAttacks = false, meleeDamage = Math.max(1, strength - 5) } = profile;
    const eligible = ([,lv,st,ag,skill]) =>
      level >= lv && strength >= st && agility >= ag && unarmed >= skill;
    const result = [];
    for (const [slot, tiers] of choices.entries()) {
      const selected = tiers.find(eligible);
      if (!selected) continue;
      const [name,,,,,cost,bonus,critical,penetrating = false] = selected;
      // 'critical' is an extra roll after an ordinary hit. The raw bounds
      // include the damage bonus. The encounter can apply its own tuning.
      const mode = {
        id, name, secondary: slot === 1, aimed: false,
        ap: cost - (bonusHthAttacks ? 1 : 0), bonus, critical, penetrating,
        minDamage: 1 + bonus, maxDamage: 2 + bonus + meleeDamage
      };
      result.push(mode);
      if (!fastShot) result.push({ ...mode, aimed: true, ap: mode.ap + 1 });
    }
    return result;
  }
  return Object.freeze({ modes });
})();
