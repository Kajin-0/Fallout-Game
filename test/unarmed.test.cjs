'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../dist/unarmed.js'), 'utf8');
const { modes } = vm.runInThisContext('(() => {' + source + ';return Unarmed})()');
const trained = { level: 6, strength: 6, agility: 7, unarmed: 75 };
const names = (id, profile) => modes(id, profile).filter(m => !m.aimed).map(m => m.name);

test('basic techniques have one ordinary mode and one aimed mode each', () => {
  for (const id of ['punch', 'kick']) {
    const [move, aimed, ...rest] = modes(id);
    assert.equal(move.id, id);
    assert.equal(move.secondary, false);
    assert.equal(move.aimed, false);
    assert.equal(move.ap, 3);
    assert.deepEqual(aimed, { ...move, aimed: true, ap: 4 });
    assert.equal(rest.length, 0);
  }
  assert.deepEqual(modes('radio', trained), []);
});

test('upgrades use inclusive gates and fall back if any single requirement is missed', () => {
  const thresholds = [
    ['punch', 'Strong Punch',    1, 1, 6,  55],
    ['punch', 'Hammer Punch',    6, 5, 6,  75],
    ['punch', 'Haymaker',        9, 5, 7, 100],
    ['punch', 'Jab',             5, 5, 7,  75],
    ['punch', 'Palm Strike',    12, 5, 7, 115],
    ['punch', 'Piercing Strike',16, 5, 7, 130],
    ['kick',  'Strong Kick',     1, 1, 6,  40],
    ['kick',  'Snap Kick',       6, 1, 6,  60],
    ['kick',  'Power Kick',      9, 6, 6,  80],
    ['kick',  'Hip Kick',        6, 6, 7,  60],
    ['kick',  'Hook Kick',      12, 6, 7, 100],
    ['kick',  'Piercing Kick',  15, 6, 8, 125]
  ];
  for (const [id, name, level, strength, agility, unarmed] of thresholds) {
    const profile = { level, strength, agility, unarmed };
    assert.ok(names(id, profile).includes(name), name);
    for (const [key, value] of Object.entries(profile)) {
      if (value <= 1) continue;
      const below = { ...profile, [key]: value - 1 };
      assert.ok(!names(id, below).includes(name), name + ' requires ' + key);
    }
  }
});

test('right-click order is primary, aimed primary, secondary, aimed secondary', () => {
  const shape = m => [m.name, m.aimed, m.secondary, m.ap, m.bonus, m.critical];
  assert.deepEqual(modes('punch', trained).map(shape), [
    ['Hammer Punch', false, false, 3, 5, 5],
    ['Hammer Punch', true, false, 4, 5, 5],
    ['Jab', false, true, 3, 3, 10],
    ['Jab', true, true, 4, 3, 10]
  ]);
  assert.deepEqual(modes('kick', trained).map(shape), [
    ['Snap Kick', false, false, 4, 7, 0],
    ['Snap Kick', true, false, 5, 7, 0],
    ['Hip Kick', false, true, 7, 7, 0],
    ['Hip Kick', true, true, 8, 7, 0]
  ]);
});

test('Fast Shot omits aiming, Bonus HtH Attacks reduces each AP cost once', () => {
  const fast = { ...trained, fastShot: true };
  assert.deepEqual(modes('kick', fast).map(m => m.ap), [4, 7]);
  assert.deepEqual(modes('punch', fast).map(m => m.ap), [3, 3]);
  const perk = { ...trained, bonusHthAttacks: true };
  assert.deepEqual(modes('kick', perk).map(m => m.ap), [3, 4, 6, 7]);
  assert.deepEqual(modes('punch', { ...perk, fastShot: true }).map(m => m.ap), [2, 2]);
});

test('advanced tiers replace lower ones and raw damage includes the technique bonus once', () => {
  const master = { level: 16, strength: 10, agility: 8, unarmed: 130 };
  assert.deepEqual(names('punch', master), ['Haymaker', 'Piercing Strike']);
  assert.deepEqual(names('kick', master), ['Power Kick', 'Piercing Kick']);
  const shape = m => [m.minDamage, m.maxDamage, m.critical, m.penetrating, m.ap];
  assert.deepEqual(shape(modes('kick', master)[3]), [13, 19, 50, true, 10]);
  assert.deepEqual(shape(modes('punch', master)[2]), [11, 17, 40, true, 8]);
  assert.deepEqual(shape(modes('punch', master)[0]), [8, 14, 15, false, 3]);
  const specialized = { ...master, level: 12, meleeDamage: 7 };
  assert.deepEqual(shape(modes('punch', specialized)[2]), [8, 16, 20, true, 6]);
  assert.deepEqual(shape(modes('kick', specialized)[2]), [10, 18, 10, true, 7]);
});
