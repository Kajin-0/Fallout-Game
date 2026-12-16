'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { yard } = require('../tools/yard.cjs');

// yard() runs the shipping HUD, item and combat scripts together in a fresh VM.
// Exercise the actual button bindings so a missed repaint fails the test too.
function panel() {
  const { game, state } = yard();
  const el = game.document.querySelector;
  const slot = el('#slot');
  function rightClick() {
    let prevented = false;
    slot.oncontextmenu({ button: 2, preventDefault() { prevented = true; } });
    assert.equal(prevented, true, 'suppress the browser context menu');
  }
  function expectHand(name, aimed = false, cost = '') {
    assert.equal(el('#slotart').innerHTML, '');
    assert.equal(el('#slotart').hidden, true);
    assert.equal(el('#verb').textContent, name);
    assert.equal(el('#itemname').textContent, '');
    assert.equal(el('#stack').textContent, '');
    assert.equal(el('#cost').textContent, cost);
    assert.equal(slot.classList.contains('unarmed'), true);
    assert.equal(slot.classList.contains('aimed'), aimed);
  }
  function expectStack(count, cost = '') {
    assert.equal(el('#slotart').hidden, false);
    assert.ok(el('#slotart').innerHTML);
    assert.equal(el('#slotart').innerHTML, game.icon('shot'));
    assert.equal(el('#verb').textContent, 'USE');
    assert.equal(el('#itemname').textContent, 'Stimpak');
    assert.equal(el('#stack').textContent, '×' + count);
    assert.equal(el('#cost').textContent, cost);
    assert.equal(slot.classList.contains('unarmed'), false);
    assert.equal(slot.classList.contains('aimed'), false);
  }
  return { game, state, slot, swap: () => el('#swap').onclick(), rightClick, expectHand, expectStack };
}

test('empty hands show only the selected technique and retain separate right-click cycles', () => {
  const { game, state, swap, rightClick, expectHand } = panel();
  assert.equal(game.icon('punch'), '');
  assert.equal(game.icon('kick'), '');
  expectHand('STRONG PUNCH');
  rightClick();
  expectHand('STRONG PUNCH', true);
  rightClick();
  expectHand('JAB');
  swap();
  expectHand('STRONG KICK');
  rightClick();
  expectHand('STRONG KICK', true);
  swap();
  expectHand('JAB');
  rightClick();
  expectHand('JAB', true);
  rightClick();
  expectHand('STRONG PUNCH');
  swap();
  expectHand('STRONG KICK', true);
  rightClick();
  expectHand('STRONG KICK');
  assert.equal(state.combat.active, false);
});

test('combat adds the current AP price to primary, secondary and aimed techniques', () => {
  const { game, state, swap, rightClick, expectHand } = panel();
  Object.assign(state.profile, { level: 16, unarmed: 130 });
  game.renderSlot();
  expectHand('HAYMAKER');
  game.startCombat();
  const before = state.combat.ap;
  expectHand('HAYMAKER', false, '3 AP');
  rightClick();
  expectHand('HAYMAKER', true, '4 AP');
  rightClick();
  expectHand('PIERCING STRIKE', false, '8 AP');
  rightClick();
  expectHand('PIERCING STRIKE', true, '9 AP');
  swap();
  expectHand('POWER KICK', false, '4 AP');
  rightClick();
  expectHand('POWER KICK', true, '5 AP');
  rightClick();
  expectHand('PIERCING KICK', false, '9 AP');
  rightClick();
  expectHand('PIERCING KICK', true, '10 AP');
  assert.equal(state.combat.ap, before);
  game.leaveBattle('Retreat');
  expectHand('PIERCING KICK', true);
});

test('a stack replaces the aimed label and art clears on swap, unequip and depletion', () => {
  const { game, state, slot, swap, rightClick, expectHand, expectStack } = panel();
  rightClick();
  assert.ok(game.equip(state, 'shot'));
  game.renderSlot();
  expectStack(2);
  rightClick();
  expectStack(2);
  swap();
  expectHand('STRONG KICK');
  swap();
  expectStack(2);
  assert.ok(game.unequip(state));
  game.renderSlot();
  expectHand('STRONG PUNCH', true);

  // Use both charges from a wounded state so the second use empties the hand.
  state.hp = state.maxHP - 50;
  assert.ok(game.equip(state, 'shot'));
  game.startCombat();
  expectStack(2, '2 AP');
  slot.onclick();
  expectStack(1, '2 AP');
  slot.onclick();
  assert.equal(state.hands[state.active], null);
  expectHand('STRONG PUNCH', true, '4 AP');
});

test('the attack cursor and end-combat button follow the active hand and hostility', () => {
  const { game, state, field } = yard();
  const el = game.document.querySelector;
  const targeting = () => field.classList.contains('attack-mode');
  assert.ok(game.equip(state, 'shot', 1));
  game.startCombat();
  assert.equal(targeting(), false);
  assert.equal(el('#peace').disabled, true);
  el('#swap').onclick();
  assert.equal(targeting(), true);
  el('#swap').onclick();
  assert.equal(targeting(), false);
  el('#swap').onclick();
  state.combat.foe.hp = 0;
  game.update();
  assert.equal(targeting(), false);
  assert.equal(el('#peace').disabled, false);
});
