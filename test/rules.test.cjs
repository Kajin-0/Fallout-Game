'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = ['unarmed', 'rules'].map(name =>
  fs.readFileSync(require.resolve('../dist/' + name + '.js'), 'utf8')).join('\n');
const { Rules, Unarmed } = vm.runInThisContext('(() => {' + src + '; return { Rules, Unarmed } })()');
const courier = { level: 1, strength: 8, agility: 10, unarmed: 74, luck: 5 };
const [fist, aimed] = Unarmed.modes('punch', courier);
const [kick] = Unarmed.modes('kick', courier);
const rolls = (...values) => () => {
  assert.ok(values.length, 'Unexpected random roll');
  return values.shift();
};
const miss = { hit: false, damage: 0, critical: false };

test('combat AP budget and prices for untrained attacks, inventory and prepared items', () => {
  assert.equal(Rules.maxAP, 10);
  assert.equal(Rules.foeHP, 36);
  const base = { punch: 3, kick: 3, inventory: 4, heal: 2, shot: 2, super: 2, soda: 2, swap: 0, move: 1 };
  for (const [id, cost] of Object.entries(base)) {
    assert.equal(Rules.price(id), cost);
    assert.equal(Rules.price(id, true), cost + Number(id === 'punch' || id === 'kick'));
  }
  assert.equal(kick.ap, 4, 'Strong Kick differs from the untrained fallback');
});

test('each displayed chance is the exact frequency on 100 distinct hit rolls', () => {
  const odds = { body: 81, carapace: 81, eyes: 51, head: 61, claw: 66,
    brain: 66, tail: 66, forelegs: 71, hindlegs: 71 };
  for (const [part, percent] of Object.entries(odds)) {
    const mode = part === 'body' ? fist : aimed;
    assert.equal(Rules.chance(mode, part, courier), percent, part);
    let hits = 0;
    for (let i = 0; i < 100; i++) {
      const result = Rules.strike(mode, part, courier, rolls((i + 0.5) / 100, 0.99, 0.2));
      if (i < percent) {
        assert.ok(result.hit && !result.critical && !result.effect);
        hits++;
      } else assert.deepEqual(result, miss);
    }
    assert.equal(hits, percent);
  }
  assert.equal(Rules.chance(fist, 'body', { unarmed: 150 }), 95);
  assert.equal(Rules.chance(fist, 'eyes', { unarmed: 20 }), 0);
  assert.equal(Rules.chance(fist, 'claws', courier), 0);
  assert.deepEqual(Rules.strike(null, 'body', courier, rolls()), miss);
});

test('raw technique bonuses are counted once, then the shell absorbs one point', () => {
  for (const [mode, low, high] of [[fist, 3, 7], [kick, 5, 9]]) {
    assert.equal(Rules.strike(mode, 'body', courier, rolls(0, 0.9, 0)).damage, low);
    assert.equal(Rules.strike(mode, 'body', courier, rolls(0, 0.9, 0.999)).damage, high);
  }
  const master = { ...courier, level: 16, unarmed: 130 };
  const piercing = Unarmed.modes('punch', master)[2];
  const result = Rules.strike(piercing, 'body', master, rolls(0, 0.9, 0.9, 0));
  assert.equal(result.damage, piercing.minDamage);
  const extraCrit = Rules.strike(piercing, 'body', master, rolls(0, 0.9, 0.39, 0, 0));
  assert.ok(extraCrit.critical);
  assert.equal(extraCrit.damage, Math.floor(1.5 * piercing.minDamage));
});

test('critical checks apply the full location bonus and one point per ten margin', () => {
  // Body hit roll 1 against 81, margin 80. Luck 5 raises the critical chance to 13%.
  assert.equal(Rules.strike(fist, 'body', courier, rolls(0, 0.125, 0, 0)).critical, true);
  assert.equal(Rules.strike(fist, 'body', courier, rolls(0, 0.135, 0)).critical, false);
  // Tail hit roll 66 against 66. No margin, but a full 30-point bonus.
  assert.ok(Rules.strike(aimed, 'tail', courier, rolls(0.655, 0.345, 0, 0)).critical);
  assert.ok(!Rules.strike(aimed, 'tail', courier, rolls(0.655, 0.355, 0)).critical);
});

test('only a sufficient critical tier and a failed save can disable a body part', () => {
  for (const [part, effect] of Object.entries({ head: 'stun', claw: 'claws', tail: 'tail',
    brain: 'stun', eyes: 'blind', forelegs: 'slow', hindlegs: 'slow' })) {
    const weak = Rules.strike(aimed, part, courier, rolls(0, 0, 0, 0));
    assert.ok(weak.critical && !weak.effect);
    const severe = Rules.strike(aimed, part, courier, rolls(0, 0, 0.8, 0.99, 0.99));
    assert.equal(severe.effect, effect);
    assert.ok(severe.critical && severe.damage > weak.damage);
  }
  const saved = Rules.strike(aimed, 'tail', courier, rolls(0, 0, 0.8, 0.05, 0.99));
  assert.ok(saved.critical && !saved.effect);
  const armorGap = Rules.strike(aimed, 'carapace', courier, rolls(0, 0, 0.3, 0));
  assert.equal(armorGap.damage, Math.floor(fist.minDamage * 1.5));
  assert.equal(armorGap.effect, undefined);
});

test('retaliations account for guard, disability, blindness and the hit cap', () => {
  assert.deepEqual(Rules.counter('claw', 0, false, rolls(0.95)), miss);
  for (const [id, odds, low, high] of [['claw', 0.75, 5, 8], ['sting', 0.69, 7, 12]]) {
    assert.deepEqual(Rules.counter(id, 25, false, rolls(odds)), miss);
    assert.equal(Rules.counter(id, 25, false, rolls(odds - 0.005, 0.9, 0)).damage, low);
    assert.deepEqual(Rules.counter(id, 26, false, rolls(odds - 0.005)), miss);
    assert.equal(Rules.counter(id, 25, false, rolls(0, 0.9, 0.999)).damage, high);
    assert.deepEqual(Rules.counter(id, 25, true, rolls(odds - 0.1)), miss);
    assert.deepEqual(Rules.counter(id, 25, false, rolls(odds - 0.1), true), miss);
    assert.deepEqual(Rules.counter(id, 25, true, rolls(odds - 0.4), true), miss);
    assert.deepEqual(Rules.counter(id, 25, true, rolls(0, 0)),
      { hit: true, damage: Math.round(low * 0.6), critical: false });
  }
});
