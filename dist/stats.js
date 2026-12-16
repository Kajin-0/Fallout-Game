'use strict';
// Character sheet calculations and transactional skill allocation.
// Source references and encounter-specific defaults are in docs/stats-v7.md.
const CharacterStats = (() => {
  const presets = Object.freeze([[1,35],[5,75],[6,80],[9,100],[12,115],[16,130]].map(Object.freeze));
  const levels = new Map(presets);
  const ranks = ['Very Bad','Bad','Poor','Fair','Average','Good','Very Good','Great','Excellent','Heroic'];
  const attributes = [
    ['strength', 'ST', 'Strength', 'Physical power. Raises carrying capacity and the upper end of unarmed damage.'],
    ['perception', 'PE', 'Perception', 'Attention to sights and sounds. Affects Sequence and several technical skills.'],
    ['endurance', 'EN', 'Endurance', 'Stamina and resilience. Sets natural resistances and healing rate.'],
    ['charisma', 'CH', 'Charisma', 'The impression you make on others. Governs Speech and Barter.'],
    ['intelligence', 'IN', 'Intelligence', 'Reasoning and learning. Sets the starting values of several skills and the training allowance.'],
    ['agility', 'AG', 'Agility', 'Coordination and speed. Affects movement, physical skills and available techniques.'],
    ['luck', 'LK', 'Luck', 'Your knack for catching a break. Sets base critical chance and Gambling.']
  ];
  // The same coefficients drive the calculation and the displayed formula.
  // Each row contains the flat bonus, multiplier and summed attribute codes.
  const training = [
    ['smallGuns', 'Small Guns', 5, 4, ['AG'], 'The basic ranged combat skill. Its starting rating depends on Agility.'],
    ['bigGuns', 'Big Guns', 0, 2, ['AG'], 'A separate rating for heavy equipment. Training here leaves other combat skills unchanged.'],
    ['energyWeapons', 'Energy Weapons', 0, 2, ['AG'], 'A specialist combat skill for prewar energy technology.'],
    ['unarmed', 'Unarmed', 30, 2, ['AG','ST'], 'Improves your chance to connect. Level, Strength, Agility and skill determine your available techniques.'],
    ['meleeWeapons', 'Melee Weapons', 20, 2, ['AG','ST'], 'A close combat specialty separate from the Unarmed skill.'],
    ['throwing', 'Throwing', 0, 4, ['AG'], 'Hand coordination when tossing an object at a distant spot.'],
    ['firstAid', 'First Aid', 0, 2, ['PE','IN'], 'Care for minor injuries. Perception and Intelligence contribute equally.'],
    ['doctor', 'Doctor', 5, 1, ['PE','IN'], 'Medical expertise for serious injuries and damaged limbs.'],
    ['sneak', 'Sneak', 5, 3, ['AG'], 'Moving quietly and keeping out of sight. The yard still uses a fixed detection distance.'],
    ['lockpick', 'Lockpick', 10, 1, ['PE','AG'], 'A talent for stubborn locks. The station pump still needs the keeper’s key.'],
    ['steal', 'Steal', 0, 3, ['AG'], 'Sleight of hand. A measure of how easily a character can take something unnoticed.'],
    ['traps', 'Traps', 10, 1, ['PE','AG'], 'Awareness of concealed hazards and the ability to deal with them.'],
    ['science', 'Science', 0, 4, ['IN'], 'Understanding computers, research and unfamiliar technology.'],
    ['repair', 'Repair', 0, 3, ['IN'], 'Practical knowledge of broken machinery. A wrench still protects your hands at the pump.'],
    ['speech', 'Speech', 0, 5, ['CH'], 'Persuading someone to see your side of a disagreement.'],
    ['barter', 'Barter', 0, 4, ['CH'], 'Judging a fair exchange and negotiating a better deal.'],
    ['gambling', 'Gambling', 0, 5, ['LK'], 'Your feel for games of chance. A high rating still leaves room for bad luck.'],
    ['outdoorsman', 'Outdoorsman', 0, 2, ['EN','IN'], 'Reading terrain, finding resources and surviving long trips through the wastes.']
  ];
  const skillIds = new Set(training.map(row => row[0]));
  const limit = 300;
  const cost = value => value >= limit ? 0 : value <= 100 ? 1 : value <= 125 ? 2 :
    value <= 150 ? 3 : value <= 175 ? 4 : value <= 200 ? 5 : 6;
  const xpForLevel = level => 500 * level * (level - 1);
  function integer(name, n, min, max) {
    if (!Number.isInteger(n) || n < min || n > max) throw new RangeError('Invalid ' + name);
    return n;
  }
  function derived(state, p) {
    const ap = typeof Rules === 'undefined' ? 5 + Math.floor(p.agility / 2) : Rules.maxAP;
    return [
      ['ac', 'Armor Class', state.ac + (state.combat?.guard || 0), 'Reduces the chance of being hit. Unspent AP add to armor class for the enemy turn.'],
      ['ap', 'Action Points', ap, 'The full allowance for each combat turn. Walking one hex costs one point.'],
      ['carryWeight', 'Carry Weight', 25 * (p.strength + 1), 'Carrying capacity in pounds. This trip has no encumbrance penalty.'],
      ['meleeDamage', 'Melee Damage', p.meleeDamage ?? Math.max(1, p.strength - 5), 'Added to the upper damage limit of an unarmed attack. Techniques have their own bonuses.'],
      ['damageResistance', 'Damage Res.', '0%', 'Percentage of incoming damage absorbed. The courier’s suit grants armor class only.'],
      ['poisonResistance', 'Poison Res.', 5 * p.endurance + '%', 'Natural poison resistance. The station encounter tracks damage without a poison meter.'],
      ['radiationResistance', 'Radiation Res.', 2 * p.endurance + '%', 'Natural resistance to radiation exposure. There is no radiation hazard at this station.'],
      ['sequence', 'Sequence', 2 * p.perception, 'Initiative in a group encounter. The courier takes the first turn in the yard.'],
      ['healingRate', 'Healing Rate', Math.max(1, Math.floor(p.endurance / 3)), 'Natural recovery while resting. The courier relies on supplies during this shift.'],
      ['criticalChance', 'Critical Chance', (p.criticalChance ?? p.luck) + '%', 'Base chance of a critical. Your success margin, technique and chosen location can improve it.']
    ].map(([id,name,value,description]) => ({id,name,value:String(value),description}));
  }

  // Optional defaults fill missing profile fields. The existing encounter
  // always takes precedence. Opening and dismissing never write to state.
  function open(state, defaults = {}) {
    const original = state.profile;
    const snapshot = JSON.stringify(original);
    const p = {strength:8, agility:10, level:5, ...defaults, ...original};
    const special = attributes.map(([id,code,name,description]) => {
      const value = p[id] = integer(id, p[id] ?? 5, 1, 10);
      return {id,code,name,description,value,rank:ranks[value-1]};
    });
    const stats = Object.fromEntries(special.map(s => [s.code, s.value]));
    const tags = p.tags ?? ['repair','speech','outdoorsman'];
    if (!Array.isArray(tags) || tags.length !== 3 || new Set(tags).size !== 3 ||
        !tags.every(id => skillIds.has(id))) throw new RangeError('Invalid tag skills');
    const startLevel = integer('level', p.level, 1, 99);
    if (p.xp != null) integer('experience', p.xp, 0, 2147483647);
    const startPoints = integer('skill points', p.skillPoints ?? 5 + 2 * p.intelligence, 0, 2147483647);
    const history = {...p.unarmedByLevel};
    const values = {}, undo = {};
    const meta = training.map(([id,name,bonus,multiplier,codes,description]) => {
      const base = bonus + multiplier * codes.reduce((sum,code) => sum + stats[code], 0);
      const tagged = tags.includes(id);
      const term = codes.length > 1 && multiplier > 1 ? '(' + codes.join(' + ') + ')' : codes.join(' + ');
      const formula = (bonus ? bonus + '% + ' : '') + (multiplier > 1 ? multiplier + ' × ' : '') + term;
      const initial = id === 'unarmed' ? p.unarmed ?? p.skills?.unarmed ?? levels.get(startLevel) : p.skills?.[id];
      values[id] = integer(id, initial ?? base + (tagged ? 20 : 0), 0, limit);
      undo[id] = [];
      return {id,name,base,formula,description,tagged};
    });
    const byId = new Map(meta.map(row => [row.id,row]));
    history[startLevel] = values.unarmed;
    let level = startLevel, points = startPoints, closed = false;
    const locked = () => closed || !!state.combat?.active || !!state.ending || state.hp <= 0 || state.profile !== original;
    const dirty = () => level !== startLevel || points !== startPoints;
    const xp = () => level === startLevel && p.xp != null ? p.xp : xpForLevel(level);
    function row(skill) {
      const {id, tagged} = skill, value = values[id], price = cost(value);
      const step = Math.min(limit - value, tagged ? 2 : 1);
      return {...skill, value, cost:price, step, canAdd:!locked() && step > 0 && points >= price,
        canRemove:!locked() && undo[id].length > 0};
    }
    function change(id, delta) {
      if (locked() || !byId.has(id) || (delta !== 1 && delta !== -1)) return false;
      const skill = row(byId.get(id));
      if (delta === 1) {
        if (!skill.canAdd) return false;
        undo[id].push([skill.value,skill.cost]);
        values[id] += skill.step;
        points -= skill.cost;
      } else {
        if (!skill.canRemove) return false;
        const [previous,refund] = undo[id].pop();
        values[id] = previous;
        points += refund;
      }
      return true;
    }
    function preset(next) {
      if (locked() || !levels.has(next)) return false;
      if (next === level) return true;
      const rating = integer('Unarmed preset', history[next] ?? levels.get(next), 0, limit);
      // Changing presets must not buy high-level training at a lower price.
      while (undo.unarmed.length) change('unarmed', -1);
      level = next;
      values.unarmed = rating;
      return true;
    }
    function profile() {
      return {...p,level,xp:xp(),unarmed:values.unarmed,skills:{...values},skillPoints:points,
        tags:[...tags],unarmedByLevel:{...history,[level]:values.unarmed}};
    }
    function commit() {
      if (closed || state.profile !== original || JSON.stringify(original) !== snapshot) return false;
      if (dirty()) {
        if (locked()) return false;
        state.profile = profile();
        if (state.combat && (level !== startLevel || values.unarmed !== history[startLevel])) {
          state.combat.modes = [0,0];
        }
      }
      closed = true;
      return true;
    }
    return Object.freeze({
      get hp() { return state.hp; }, get maxHP() { return state.maxHP; },
      get points() { return points; }, get level() { return level; },
      get xp() { return xp(); }, get nextXP() { return xpForLevel(level + 1); },
      get profile() { return profile(); }, get locked() { return locked(); },
      get dirty() { return dirty(); }, get skills() { return meta.map(row); },
      get special() { return special.map(s => ({...s})); }, get derived() { return derived(state,p); },
      change,preset,commit
    });
  }
  return Object.freeze({open,presets,cost,xpForLevel});
})();
