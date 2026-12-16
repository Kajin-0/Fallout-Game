'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync(require.resolve('../dist/rules.js'), 'utf8');
const rules = vm.runInThisContext('(() => {' + src + ';return Rules})()');
const rolls = (...values) => () => {
  assert.ok(values.length, 'Unexpected random roll');
  return values.shift();
};
const miss = { hit: false, damage: 0, critical: false };

test('combat AP budget, active actions and aimed surcharges', () => {
  assert.equal(rules.maxAP, 10);
  assert.equal(rules.foeHP, 62);
  const base = { punch: 3, kick: 4, inventory: 4, heal: 2, shot: 2, super: 2, soda: 2, swap: 0, move: 1 };
  for (const [id, cost] of Object.entries(base)) {
    assert.equal(rules.price(id), cost);
    assert.equal(rules.price(id, true), cost + Number(id === 'punch' || id === 'kick'));
  }
});

test('all six displayed percentages match exact hit-roll boundaries', () => {
  for (const [id, base] of [['punch', 90], ['kick', 82]]) {
    for (const [part, penalty] of [['body', 0], ['claws', 15], ['tail', 20]]) {
      const limit = (base - penalty) / 100;
      assert.equal(rules.chance(id, part), base - penalty);
      assert.ok(rules.strike(id, part, rolls(limit - 0.001, 0.9, 0)).hit);
      assert.deepEqual(rules.strike(id, part, rolls(limit)), miss);
    }
  }
  assert.equal(rules.chance('punch'), 90);
  assert.equal(rules.chance('radio'), 0);
});

test('damage bounds, aimed critical bonuses and integer rounding', () => {
  for (const [id, low, high] of [['punch', 9, 14], ['kick', 14, 20]]) {
    assert.equal(rules.strike(id, 'body', rolls(0, 0.9, 0)).damage, low);
    assert.equal(rules.strike(id, 'body', rolls(0, 0.9, 0.999)).damage, high);
    for (const [part, rate] of [['body', 0.10], ['claws', 0.25], ['tail', 0.35]]) {
      assert.equal(rules.strike(id, part, rolls(0, rate, 0)).critical, false);
      assert.deepEqual(rules.strike(id, part, rolls(0, rate - 0.001, 0)),
        { hit: true, damage: Math.round(low * 1.5), critical: true });
    }
  }
});

test('AC, saved AP, 95% cap and disabled limbs affect enemy turns', () => {
  assert.deepEqual(rules.counter('claw', 0, false, rolls(0.95)), miss);
  for (const [id, odds, low, high] of [['claw', 0.75, 7, 11], ['sting', 0.69, 10, 15]]) {
    assert.deepEqual(rules.counter(id, 25, false, rolls(odds)), miss);
    assert.equal(rules.counter(id, 25, false, rolls(odds - 0.005, 0.9, 0)).damage, low);
    assert.deepEqual(rules.counter(id, 26, false, rolls(odds - 0.005)), miss);
    assert.equal(rules.counter(id, 25, false, rolls(0, 0.9, 0.999)).damage, high);
    assert.deepEqual(rules.counter(id, 25, true, rolls(odds - 0.1)), miss);
    assert.deepEqual(rules.counter(id, 25, true, rolls(0, 0, 0)),
      { hit: true, damage: Math.round(low * 0.6), critical: false });
  }
});
