'use strict';
// Unarmed timing and probabilities refer to the original manual and Fallout 2 CE
// e97087b9 (combat.cc 172–182, 694–776, 3852, 3878, 4102–4138, 4434–4444,
// random.cc 85–127). The creature stats and retaliation are tuned for Last Draw.
const Rules = (() => {
  const foe = { hp: 36, ac: 8, sizeBonus: 15, threshold: 1, endurance: 5, agility: 5 };
  const costs = { move: 1, inventory: 4, heal: 2, shot: 2, super: 2, soda: 2, swap: 0 };
  const penalty = {
    head: 40, tail: 30, claw: 30, carapace: 0, forelegs: 20,
    hindlegs: 20, eyes: 60, brain: 30, body: 0
  };
  const counters = {
    claw:  { accuracy: 100, low: 5, high: 8 },
    sting: { accuracy: 94, low: 7, high: 12 }
  };
  const clamp = n => Math.max(0, Math.min(95, Math.floor(n)));
  const die = (rng, faces = 100) => 1 + Math.floor(rng() * faces);
  const miss = () => ({ hit: false, damage: 0, critical: false });

  function price(id, aimed = false) {
    // Untrained fallback. Trained techniques carry their own final AP cost.
    if (id === 'punch' || id === 'kick') return aimed ? 4 : 3;
    return Object.hasOwn(costs, id) ? costs[id] : 0;
  }

  function chance(mode, part = 'body', profile = {}) {
    if (!['punch', 'kick'].includes(mode?.id) || !Object.hasOwn(penalty, part)) return 0;
    // The full location adjustment matters for criticals, only half for contact.
    return clamp((profile.unarmed ?? 74) + foe.sizeBonus - foe.ac - penalty[part] / 2);
  }

  function severity(rng, better) {
    const score = die(rng) + (better ? 20 : 0);
    return score <= 20 ? 1 : score <= 45 ? 2 : score <= 70 ? 3 : score <= 90 ? 4 : 5;
  }

  function trauma(part, tier, rng) {
    // Keep five severity bands. Convert knockdown and unconsciousness to one
    // status and report at most one injury. A successful save prevents injury.
    const failed = (stat, modifier = 0) => die(rng, 10) > stat + modifier;
    if (tier < 2) return '';
    switch (part) {
      case 'tail':
        return tier === 5 || (tier === 4 && failed(foe.endurance)) ? 'tail' : '';
      case 'claw':
        return tier >= 4 && failed(foe.endurance, tier === 4 ? 2 : 0) ? 'claws' : '';
      case 'forelegs':
      case 'hindlegs':
        if (tier >= 4 || (tier === 3 && failed(foe.endurance))) return 'slow';
        return tier === 3 || failed(foe.agility, 2) ? 'stun' : '';
      case 'head':
        return tier === 5 || failed(foe.endurance, 3 * (3 - tier)) ? 'stun' : '';
      case 'eyes':
        return failed(foe.agility, Math.max(-3, 3 * (3 - tier))) ? 'blind' : '';
      case 'brain':
        return tier >= 4 ? 'stun' : '';
      default:
        return tier === 5 && failed(foe.agility) ? 'stun' : '';
    }
  }

  function strike(mode, part = 'body', profile = {}, rng = Math.random) {
    const accuracy = chance(mode, part, profile);
    if (!accuracy) return miss();
    const margin = accuracy - die(rng);
    if (margin < 0) return miss();

    const crit = (profile.criticalChance ?? profile.luck ?? 5) + penalty[part] + Math.floor(margin / 10);
    const critical = die(rng) <= crit || (mode.critical > 0 && die(rng) <= mode.critical);
    const tier = critical ? severity(rng, profile.betterCriticals) : 0;
    const effect = critical ? trauma(part, tier, rng) : '';
    const bypass = ((part === 'body' || part === 'carapace') && (tier === 2 || tier >= 4))
      || ((part === 'forelegs' || part === 'hindlegs') && tier >= 4);
    let multiplier = 1;
    if (critical) {
      if (part === 'eyes') multiplier = tier <= 2 ? 2 : tier === 5 ? 4 : 3;
      else if (part === 'head') multiplier = tier <= 2 ? 2 : tier === 5 ? 3 : 2.5;
      else multiplier = tier <= 2 ? 1.5 : 2;
    }
    // Bounds already include the technique and strength bonuses.
    const raw = mode.minDamage - 1 + die(rng, mode.maxDamage - mode.minDamage + 1);
    const dt = mode.penetrating || bypass ? Math.floor(foe.threshold / 5) : foe.threshold;
    const damage = Math.max(0, Math.floor(raw * multiplier) - dt);
    return effect ? { hit: true, damage, critical, effect } : { hit: true, damage, critical };
  }

  function counter(id, armorClass = 25, crippled = false, rng = Math.random, blind = false) {
    if (!Object.hasOwn(counters, id)) return miss();
    // Caller includes the player's unused AP in AC for this turn only.
    const attack = counters[id];
    const odds = clamp(attack.accuracy - armorClass - (crippled ? 25 : 0) - (blind ? 25 : 0));
    if (!odds || die(rng) > odds) return miss();
    const critical = !crippled && die(rng) <= 5;
    const raw = attack.low - 1 + die(rng, attack.high - attack.low + 1);
    const damage = Math.round(raw * (crippled ? 0.6 : critical ? 1.5 : 1));
    return { hit: true, damage, critical };
  }
  return Object.freeze({ maxAP: 10, foeHP: foe.hp, price, chance, strike, counter });
})();
