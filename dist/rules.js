'use strict';
// Percentages are integer points. Player accuracy includes the creature's AC.
const Rules = (() => {
  const attacks = {
    punch: { ap: 3, accuracy: 90, low: 9, high: 14 },
    kick:  { ap: 4, accuracy: 82, low: 14, high: 20 }
  };
  const parts = {
    body:  { penalty: 0, critical: 10 },
    claws: { penalty: 15, critical: 25 },
    tail:  { penalty: 20, critical: 35 }
  };
  const counters = {
    claw:  { accuracy: 100, low: 7, high: 11 },
    sting: { accuracy: 94, low: 10, high: 15 }
  };
  const costs = { move: 1, inventory: 4, heal: 2, shot: 2, super: 2, soda: 2, swap: 0 };
  const clamp = n => Math.max(0, Math.min(95, n));

  function price(id, aimed = false) {
    if (Object.hasOwn(attacks, id)) return attacks[id].ap + (aimed ? 1 : 0);
    return Object.hasOwn(costs, id) ? costs[id] : 0;
  }
  function chance(id, part = 'body') {
    if (!Object.hasOwn(attacks, id) || !Object.hasOwn(parts, part)) return 0;
    return clamp(attacks[id].accuracy - parts[part].penalty);
  }
  // Roll hit, then critical, then one inclusive damage roll. Misses end early.
  function resolve(attack, accuracy, crit, rng, scale = 1) {
    if (!accuracy || rng() >= accuracy / 100) return { hit: false, damage: 0, critical: false };
    const critical = rng() < crit / 100;
    const base = attack.low + Math.floor(rng() * (attack.high - attack.low + 1));
    return { hit: true, damage: Math.round(base * scale * (critical ? 1.5 : 1)), critical };
  }
  function strike(id, part = 'body', rng = Math.random) {
    return resolve(attacks[id], chance(id, part), parts[part]?.critical, rng);
  }
  function counter(id, armorClass = 25, crippled = false, rng = Math.random) {
    // The caller includes any unspent AP in armorClass for this turn only.
    const attack = Object.hasOwn(counters, id) ? counters[id] : null;
    const accuracy = attack ? clamp(attack.accuracy - armorClass - (crippled ? 25 : 0)) : 0;
    return resolve(attack, accuracy, crippled ? 0 : 5, rng, crippled ? 0.6 : 1);
  }
  return Object.freeze({ maxAP: 10, foeHP: 62, price, chance, strike, counter });
})();
