'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const load = name => fs.readFileSync(require.resolve('../dist/' + name + '.js'), 'utf8');
const {newLoadout, order, consume, takeCache, prime, equip, unequip, cycle, handAction, goods} =
  vm.runInThisContext('(()=>{' + load('items') +
    ';return {newLoadout,order,consume,takeCache,prime,equip,unequip,cycle,handAction,goods}})()');

test('empty items 1 and 2 give Punch and Kick, including after a swap', () => {
  const s = newLoadout();
  assert.deepEqual(s.hands, [null,null]);
  assert.deepEqual(s.bag, {shot:2,radio:1});
  assert.equal(handAction(s), 'punch');
  cycle(s);
  assert.equal(handAction(s), 'kick');
  cycle(s);
  assert.equal(handAction(s), 'punch');
});

test('each hand can be cleared independently without consuming the item', () => {
  const s = newLoadout();
  const before = {...s.bag};
  assert.ok(equip(s,'radio',0));
  assert.ok(equip(s,'shot',1));
  assert.equal(handAction(s), 'shot');
  assert.ok(unequip(s,0));
  assert.equal(handAction(s), 'punch');
  assert.equal(handAction(s,1), 'shot');
  assert.ok(unequip(s,1));
  assert.equal(handAction(s), 'kick');
  assert.deepEqual(s.bag, before);
});

test('moving a stack empties its previous slot and leaves displaced gear in the pack', () => {
  const s = newLoadout();
  equip(s,'radio',0);
  equip(s,'shot',1);
  equip(s,'shot',0);
  assert.deepEqual(s.hands, ['shot',null]);
  assert.deepEqual(s.bag, {shot:2,radio:1});
  assert.equal(s.active, 0);
  assert.equal(handAction(s,1), 'kick');
  cycle(s);
  equip(s,'radio');
  assert.deepEqual(s.hands, ['shot','radio']);
  cycle(s);
  assert.equal(handAction(s), 'shot');
});

test('out-of-range slots and unowned items cannot alter the loadout', () => {
  const s = newLoadout();
  equip(s,'radio',1);
  const before = structuredClone(s);
  for (const i of [2,-1,0.1,'0',null]) {
    assert.equal(equip(s,'shot',i), false);
    assert.equal(unequip(s,i), false);
  }
  for (const id of ['kick','wrench','unknown',null]) assert.equal(equip(s,id), false);
  assert.equal(unequip(s,0), false);
  assert.deepEqual(s, before);
});

test('exhausting a stack restores only its unarmed action, even from the other hand', () => {
  for (const slot of [0,1]) {
    const s = newLoadout();
    s.hp = 1;
    equip(s,'shot',slot);
    equip(s,'radio',1-slot);
    consume(s,'shot');
    assert.equal(handAction(s,slot), 'shot');
    consume(s,'shot');
    assert.equal(handAction(s), 'radio');
    assert.equal(handAction(s,slot), slot===0?'punch':'kick');
    assert.deepEqual(order(s), ['radio']);
    assert.equal(equip(s,'shot'), false);
    cycle(s);
    assert.ok(equip(s,'radio'));
    assert.ok(unequip(s));
    assert.deepEqual(s.hands, [null,null]);
  }
});

test('equipping, clearing and cycling leave the combat budget unchanged', () => {
  const s = newLoadout();
  s.combat = {active:true,ap:0};
  equip(s,'radio',1);
  cycle(s);
  equip(s,'shot',0);
  unequip(s,1);
  unequip(s,0);
  assert.deepEqual(s.combat,{active:true,ap:0});
});

for (const [id, gain] of [['shot',25], ['super',60], ['soda',5]]) {
  test(goods[id].name + ' heals ' + gain + ' HP, caps healing and saves a dose at full health', () => {
    const s = newLoadout();
    takeCache(s);
    s.hp = 10;
    const count = s.bag[id];
    assert.ok(consume(s,id).includes('+' + gain + ' HP'));
    assert.equal(s.hp, 10 + gain);
    assert.equal(s.bag[id], count - 1);
    const full = newLoadout();
    takeCache(full);
    full.hp = full.maxHP;
    equip(full,id,1);
    const before = structuredClone(full);
    consume(full,id);
    assert.deepEqual(full,before);
    full.hp -= 2;
    assert.ok(consume(full,id).includes('+2 HP'));
    assert.equal(full.hp, 90);
    assert.equal(full.bag[id], count - 1);
    assert.equal(handAction(full), count===1?'kick':id);
  });
}

test('the cache grants items once and never changes either hand', () => {
  const s = newLoadout();
  equip(s,'radio',1);
  assert.ok(takeCache(s));
  assert.deepEqual(s.bag, {shot:2,radio:1,soda:1,wrench:1,super:1});
  assert.deepEqual(s.hands, [null,'radio']);
  assert.equal(s.active, 1);
  consume(s,'soda');
  const before = structuredClone(s);
  assert.equal(takeCache(s), false);
  consume(s,'soda');
  assert.deepEqual(s,before);
});

test('the key gates both pump methods and a wrench prevents steam injury', () => {
  const withTool = newLoadout(), byHand = newLoadout();
  takeCache(withTool);
  assert.equal(prime(withTool,true), false);
  assert.equal(prime(byHand,false), false);
  withTool.key = byHand.key = true;
  assert.equal(prime(byHand,true), false);
  assert.ok(prime(withTool,true));
  assert.equal(withTool.hp, 65);
  assert.equal(withTool.bag.wrench, 1);
  assert.ok(prime(byHand,false));
  assert.equal(byHand.hp, 55);
  assert.equal(prime(byHand,false), false);
  assert.equal(byHand.hp, 55);
  for (const [ac,damage] of [[0,35],[30,5],[40,0]]) {
    const s = {...newLoadout(), key:true, ac};
    assert.ok(prime(s,false));
    assert.equal(s.hp, 65 - damage);
  }
});

test('the six item cells are unique and the service tag has its own stamp', () => {
  const cells = {shot:0,soda:1,wrench:2,key:3,super:4,radio:5};
  assert.deepEqual(Object.fromEntries(Object.entries(goods)
    .filter(([,item]) => item.cell !== undefined).map(([id,item]) => [id,item.cell])),cells);
  assert.equal(goods.tag.verb, 'READ');
  assert.match(goods.tag.description, /6 bar/i);
  const s = newLoadout();
  takeCache(s);
  s.bag.key = s.bag.tag = 1;
  assert.equal(order(s).length, 7);
  for (const id of ['radio','tag','key','wrench']) {
    equip(s,id);
    assert.equal(handAction(s), id);
    const before = structuredClone(s);
    consume(s,id);
    assert.deepEqual(s,before);
  }
});
