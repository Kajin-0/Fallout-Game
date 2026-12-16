'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = name => fs.readFileSync(require.resolve('../dist/' + name + '.js'), 'utf8');
const items = source('items');
const { newLoadout, order, consume, takeCache, prime, equip, cycle, goods } =
  vm.runInThisContext('(()=>{' + items + ';return {newLoadout,order,consume,takeCache,prime,equip,cycle,goods}})()');
const hands = s => [s.held, s.spare];

test('swap toggles exactly two equipped items, even with a full bag', () => {
  const s = newLoadout();
  assert.deepEqual(hands(s), ['shot','radio']);
  equip(s, 'wrench'); // unavailable
  assert.deepEqual(hands(s), ['shot','radio']);
  takeCache(s);
  assert.deepEqual(hands(s), ['wrench','shot']);
  equip(s, 'super');
  equip(s, 'super');
  assert.deepEqual(hands(s), ['super','wrench']);
  cycle(s);
  assert.deepEqual(hands(s), ['wrench','super']);
  cycle(s);
  assert.deepEqual(hands(s), ['super','wrench']);
});

test('the last active dose falls back to the spare, including single-item mode', () => {
  const s = newLoadout();
  s.hp = 10;
  consume(s, 'shot');
  assert.deepEqual(hands(s), ['shot','radio']);
  consume(s, 'shot');
  assert.deepEqual(order(s), ['radio']);
  assert.deepEqual(hands(s), ['radio','radio']);
  cycle(s);
  equip(s, 'shot');
  assert.deepEqual(hands(s), ['radio','radio']);
  takeCache(s);
  assert.deepEqual(hands(s), ['wrench','radio']);
});

test('using the last spare selects another owned item and leaves the active slot alone', () => {
  const s = newLoadout();
  takeCache(s);
  equip(s, 'soda');
  equip(s, 'radio');
  assert.deepEqual(hands(s), ['radio','soda']);
  consume(s, 'soda');
  assert.equal(s.held, 'radio');
  assert.notEqual(s.spare, 'radio');
  assert.ok(s.bag[s.spare] > 0);
  const before = hands(s);
  consume(s, 'super'); // inventory use outside both slots
  assert.deepEqual(hands(s), before);
  cycle(s);
  assert.deepEqual(hands(s), before.reverse());
});

for (const [id, gain] of [['shot',25], ['super',60], ['soda',5]]) {
  test(goods[id].name + ' heals ' + gain + ' HP, caps healing and saves a dose at full health', () => {
    const s = newLoadout();
    takeCache(s);
    s.hp = 10;
    const count = s.bag[id];
    assert.ok(consume(s, id).includes('+' + gain + ' HP'));
    assert.equal(s.hp, 10 + gain);
    assert.equal(s.bag[id], count - 1);

    const full = newLoadout();
    takeCache(full);
    full.hp = full.maxHP;
    const before = structuredClone(full);
    consume(full, id);
    assert.deepEqual(full, before);
    full.hp -= 2;
    assert.ok(consume(full, id).includes('+2 HP'));
    assert.equal(full.hp, 90);
    assert.equal(full.bag[id], count - 1);
  });
}

test('the cache grants its three items only once, even after the drink is gone', () => {
  const s = newLoadout();
  assert.ok(takeCache(s));
  assert.deepEqual(s.bag, { shot:2, radio:1, soda:1, wrench:1, super:1 });
  consume(s, 'soda');
  const before = structuredClone(s);
  assert.equal(takeCache(s), false);
  consume(s, 'soda');
  assert.deepEqual(s, before);
  assert.deepEqual(order(newLoadout()), ['shot','radio']);
});

test('the key gates both methods and a wrench prevents the one-time steam injury', () => {
  const withTool = newLoadout(), byHand = newLoadout();
  takeCache(withTool);
  assert.equal(prime(withTool, true), false);
  assert.equal(prime(byHand, false), false);
  withTool.key = byHand.key = true;
  assert.equal(prime(byHand, true), false);
  assert.equal(byHand.hp, 65);
  assert.ok(prime(withTool, true));
  assert.equal(withTool.hp, 65);
  assert.equal(withTool.bag.wrench, 1);
  assert.ok(prime(byHand, false));
  assert.equal(byHand.hp, 55);
  assert.equal(prime(byHand, false), false);
  assert.equal(byHand.hp, 55);
  for (const [ac, damage] of [[0,35], [30,5], [40,0]]) {
    const s = { ...newLoadout(), key:true, ac };
    assert.ok(prime(s, false));
    assert.equal(s.hp, 65 - damage);
  }
});

test('six remastered cells are unique and the reusable service tag has its own stamp', () => {
  const cells = { shot:0, soda:1, wrench:2, key:3, super:4, radio:5 };
  assert.deepEqual(Object.fromEntries(Object.entries(goods)
    .filter(([, item]) => item.cell !== undefined).map(([id, item]) => [id, item.cell])), cells);
  assert.equal(goods.tag.verb, 'READ');
  assert.match(goods.tag.description, /6 bar/i);
  const s = newLoadout();
  takeCache(s);
  s.bag.key = s.bag.tag = 1;
  assert.equal(order(s).length, 7);
  for (const id of ['radio','tag','key','wrench']) {
    equip(s, id);
    assert.equal(s.held, id);
    const before = structuredClone(s);
    consume(s, id);
    assert.deepEqual(s, before);
  }
});

test('the radio, tag, wrench and key can be used back-to-back from the HUD', () => {
  const state = newLoadout();
  takeCache(state);
  state.tag = true;
  state.bag.tag = state.bag.key = 1;
  const calls = [];
  const noop = () => {};
  const env = {
    state, ready:true, $:() => ({}), startAudio:noop, hide:noop, renderVitals:noop, audio:{ play:noop },
    go:id => calls.push(id), update:message => calls.push(message),
    show:(_type, title) => calls.push(title)
  };
  const { useItem, icon } = vm.runInNewContext(items + '\n' + source('hud') + '\n({useItem,icon})', env);
  assert.match(icon('tag'), /6 BAR/);
  const inventory = structuredClone(state.bag);
  useItem('radio');
  useItem('tag');
  useItem('wrench');
  assert.deepEqual(calls.slice(0, 2), ['Field radio','Service tag']);
  assert.match(calls[2], /locked/i);
  state.key = true;
  useItem('wrench');
  useItem('key');
  assert.ok(prime(state, true));
  useItem('key');
  assert.deepEqual(calls.slice(3), ['pump','pump','console']);
  assert.deepEqual(state.bag, inventory);
});

test('inventory, station interactions and walking need no action points or cooldown', () => {
  const s = newLoadout();
  assert.ok(takeCache(s));
  s.hp = 1;
  for (const id of ['shot','soda','super']) {
    equip(s, id);
    consume(s, id);
  }
  assert.equal(s.hp, 90);
  s.key = true;
  assert.ok(prime(s, true));
  for (const key of ['ap','maxAP','turn','cooldown']) assert.ok(!(key in s));
  // Also catch a removed helper that a separate interaction or movement script still calls.
  for (const name of ['field','game','hud','items']) {
    assert.equal(/\b(?:charge|recover)\s*\(|\.(?:ap|maxAP|cooldown)\b/.test(source(name)), false,
      'Retired AP logic in ' + name + '.js');
  }
});
