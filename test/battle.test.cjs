'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { yard } = require('../tools/yard.cjs');
const { simulate } = require('../tools/simulate.cjs');
const vm = require('node:vm');

test('the balance simulator reproduces each seed independently in all three modes', () => {
  const batch = simulate(2, 8);
  assert.equal(batch.totalFights, 6);
  const a = simulate(1, 8), b = simulate(1, 9);
  for (const [i, result] of batch.results.entries()) {
    assert.equal(result.victories + result.defeats, 2);
    assert.equal(result.victories, a.results[i].victories + b.results[i].victories);
    assert.equal(result.meanRounds, (a.results[i].meanRounds + b.results[i].meanRounds) / 2);
    assert.equal(result.meanEndHP, (a.results[i].meanEndHP + b.results[i].meanEndHP) / 2);
  }
  assert.throws(() => simulate(0), RangeError);
  assert.throws(() => simulate(2, 0xffffffff), RangeError);
});

test('the courier cycles each hand independently before combat at no AP cost', () => {
  const {game, state} = yard();
  const c = state.combat;
  const {level, strength, agility, unarmed} = state.profile;
  assert.deepEqual([level, strength, agility, unarmed], [5, 8, 10, 75]);
  function mode(name, aimed, ap) {
    const m = game.currentMode();
    assert.deepEqual([m.name, m.aimed, m.ap], [name, aimed, ap]);
  }
  mode('Strong Punch', false, 3);
  game.aimAttack();
  mode('Strong Punch', true, 4);
  game.aimAttack();
  mode('Jab', false, 3);
  game.cycleItem();
  mode('Strong Kick', false, 4);
  game.aimAttack();
  mode('Strong Kick', true, 5);
  game.cycleItem();
  mode('Jab', false, 3);
  game.aimAttack();
  mode('Jab', true, 4);
  game.aimAttack();
  mode('Strong Punch', false, 3);
  game.cycleItem();
  mode('Strong Kick', true, 5);
  assert.ok(!c.active && !c.ap && !game.modal.open);
  game.useActive();
  assert.ok(c.active && c.turn === 'player' && !game.modal.open);
  assert.equal(c.ap, 10);
  mode('Strong Kick', true, 5);
  game.useActive();
  assert.ok(game.modal.open);
  assert.equal(game.modal.aim.mode.ap, 5);
  assert.equal(game.modal.aim.moveAP, 5);
  game.hide(); // Cancel without walking or spending AP.
  assert.ok(!c.action && !c.queue && c.ap === 10);
});

test('the direct aim shortcut preserves the selected secondary technique', () => {
  const {game, state, until, aimAt} = yard();
  game.aimAttack();
  game.aimAttack();
  game.useActive();
  for (let i = 0; i < 2; i++) {
    game.attackTarget(true);
    const mode = game.modal.aim.mode;
    assert.ok(mode.aimed && mode.secondary && mode.name === 'Jab');
    assert.equal(state.combat.ap, 10);
    if (!i) game.hide();
  }
  aimAt('carapace');
  until(() => state.combat.action);
  assert.equal(state.combat.action.mode.name, 'Jab');
  assert.equal(state.combat.ap, 1);
});

test('the swing sound precedes the contact frame and only one impact sound plays', () => {
  for (const [id, contact] of [['punch', 5/15], ['kick', 7/16]]) {
    const {game, state, until, sounds} = yard();
    const c = state.combat, hp = c.foe.hp;
    if (id === 'kick') game.cycleItem();
    game.attackTarget();
    until(() => c.action);
    sounds.length = 0;
    game.battleTick(contact - 0.001);
    assert.deepEqual(sounds, [id]);
    assert.ok(!c.action.contact && c.foe.hp === hp);
    game.battleTick(0.002);
    assert.ok(c.action.contact && c.foe.hp < hp);
    assert.ok(['impact', 'critical'].includes(sounds[1]));
    until(() => game.canManage());
    assert.equal(sounds.length, 2);
  }
});

test('a living foe blocks its hex and movement charges the legal route exactly once', () => {
  const { game, player, cells, state, until } = yard();
  game.startCombat();
  const { combat: c } = state, start = player.cell, occupied = c.foe.cell;
  const far = cells.find(cell => game.accessiblePath(start, cell).length > c.ap);
  assert.ok(far);
  game.navigate(occupied);
  game.navigate(far);
  assert.equal(player.moving, false);
  assert.equal(c.ap, 10);
  const beyond = c.foe.cell.near.find(cell => game.findPath(start, cell).includes(occupied));
  const route = game.accessiblePath(start, beyond);
  assert.ok(route.length && !route.includes(occupied));
  game.navigate(beyond);
  assert.equal(c.ap, 10 - route.length);
  game.navigate(start);
  game.endTurn();
  until(() => !player.moving);
  assert.equal(player.cell, beyond);
  assert.equal(c.ap, 10 - route.length);
  assert.equal(c.turn, 'player');
});

test('aimed approach queues one strike, charges once on arrival and deals one impact', () => {
  const { game, player, state, until, aimAt, impact } = yard();
  const c = state.combat, hp = c.foe.hp;
  game.aimAttack();
  game.attackTarget();
  assert.equal(c.ap, 10);
  assert.equal(game.modal.aim.moveAP, 5);
  assert.equal(game.modal.aim.mode.ap, 4);
  assert.equal(game.aimChance('tail'), 67);
  assert.equal(game.aimChance('eyes'), 52);
  aimAt('tail');
  assert.ok(player.moving);
  assert.equal(c.ap, 5);
  game.attackTarget();
  game.cycleItem();
  until(() => c.action);
  assert.equal(c.action.kind, 'punch');
  assert.equal(c.action.part, 'tail');
  assert.ok(player.cell.near.includes(c.foe.cell));
  assert.equal(c.foe.hp, hp);
  assert.equal(c.ap, 1);
  game.attackTarget();
  game.endTurn();
  const hit = impact(0.1, 0.99, 0.6);
  const damage = hit.damage;
  assert.ok(damage > 0 && !hit.critical && !c.foe.tail);
  until(() => game.canManage());
  game.attackTarget(); // Too few AP to repeat.
  if (game.modal.open) aimAt('tail'); // A stale callback must also fail the AP check.
  assert.equal(c.ap, 1);
  assert.equal(c.foe.hp, hp - damage);
  assert.equal(c.action, null);
  assert.equal(c.queue, null);
});

test('only critical results carrying an effect change creature status, never its loot', () => {
  for (const [part, severity, expected] of [
    ['tail', 0.1, null], ['tail', 0.99, 'tail'], ['claw', 0.99, 'claws'],
    ['eyes', 0.99, 'blind'], ['forelegs', 0.99, 'slow'], ['brain', 0.99, 'stun']
  ]) {
    const {game, state, until, aimAt, impact} = yard();
    const c = state.combat;
    game.aimAttack();
    game.attackTarget();
    aimAt(part);
    until(() => c.action);
    const hit = impact(0.1, 0.01, severity, 0.99, 0.5);
    assert.ok(hit.critical);
    assert.equal(hit.effect ?? null, expected, part);
    for (const key of ['tail', 'claws', 'blind', 'slow', 'stun']) {
      assert.equal(!!c.foe[key], key === expected, part + ' → ' + key);
    }
    assert.equal(c.foe.loot.tail, 1);
  }
});

test('stun skips one enemy turn and slow doubles the movement cost on the next turn', () => {
  const {game, state, player, until} = yard();
  game.startCombat();
  const c = state.combat, f = c.foe, start = f.cell, hp = state.hp;
  assert.equal(game.closePath(start, player.cell).length, 5);
  f.stun = true;
  game.endTurn();
  until(() => c.round === 2 && c.turn === 'player');
  assert.ok(!f.stun);
  assert.equal(f.cell, start);
  assert.equal(state.hp, hp);
  f.slow = true;
  game.endTurn();
  until(() => c.round === 3 && c.turn === 'player');
  assert.equal(game.findPath(start, f.cell).length, 4);
  assert.equal(game.closePath(f.cell, player.cell).length, 1);
  assert.equal(state.hp, hp);
});

test('end turn banks AP as AC for the enemy turn only, then retreat requires six hexes', () => {
  const { game, player, state, cells, until } = yard();
  game.startCombat();
  const c = state.combat, start = player.cell;
  game.endTurn();
  assert.equal(c.guard, 10);
  assert.equal(c.ap, 0);
  game.attackTarget();
  game.endCombat();
  until(() => c.turn === 'player');
  assert.equal(c.round, 2);
  assert.equal(c.guard, 0);
  assert.equal(c.ap, 10);
  assert.ok(c.foe.cell.near.includes(start));
  const away = cells.find(cell => cell.row === start.row && cell.col === start.col - 5);
  const path = game.accessiblePath(start, away);
  assert.equal(game.findPath(away, c.foe.cell).length, 6);
  game.navigate(path.at(-2));
  until(() => !player.moving);
  assert.equal(game.findPath(player.cell, c.foe.cell).length, 5);
  game.endCombat();
  assert.ok(game.inBattle());
  game.navigate(away);
  until(() => !player.moving);
  game.endCombat();
  assert.ok(!game.inBattle());
  assert.equal(c.turn, 'free');
  assert.equal(c.checkpoint, null);
});

test('spending the last AP hands off automatically and a full victory reopens the occupied hex', () => {
  const { game, state, player, until, aimAt } = yard();
  const c = state.combat;
  game.cycleItem();
  game.aimAttack();
  game.useActive();
  assert.equal(game.searchableCorpse(state), null);
  game.useActive();
  aimAt('claw');
  until(() => c.action);
  assert.equal(c.action.kind, 'kick');
  assert.equal(c.ap, 0);
  until(() => c.turn === 'enemy');
  until(() => game.canManage());
  game.cycleItem();
  assert.equal(game.currentMode().aimed, false);
  for (let i = 0; i < 30 && c.active; i++) {
    until(() => !c.active || game.canManage());
    if (!c.active) break;
    if (c.ap >= game.currentMode().ap) game.useActive();
    else game.endTurn();
  }
  assert.ok(!c.active && state.hp > 0);
  assert.equal(c.foe.hp, 0);
  assert.equal(game.searchableCorpse(state), c.foe);
  assert.ok(game.takeScorpionTail(state, c.foe));
  assert.ok(!game.takeScorpionTail(state, c.foe));
  assert.equal(state.bag.tail, 1);
  assert.equal(game.startCombat(), false);
  game.navigate(c.foe.cell);
  until(() => !player.moving);
  assert.equal(player.cell, c.foe.cell);
});

test('defeat and retry restore the entry checkpoint, including supplies and both positions', () => {
  const { game, state, player, Rules, until, choose } = yard();
  const c = state.combat, start = player.cell, enemy = c.foe.cell;
  game.aimAttack();
  game.aimAttack();
  assert.equal(game.currentMode().name, 'Jab');
  game.equip(state, 'shot', 1);
  game.startCombat();
  game.useActive();
  assert.equal(state.hp, 90);
  assert.equal(state.bag.shot, 1);
  assert.equal(c.ap, 8);
  game.cycleItem();
  game.aimAttack();
  game.aimAttack();
  assert.equal(game.currentMode().name, 'Strong Punch');
  game.useActive();
  until(() => c.turn === 'enemy');
  assert.ok(c.foe.hp < Rules.foeHP);
  for (let i = 0; i < 30 && !game.modal.open; i++) {
    until(() => game.modal.open || game.canManage());
    if (!game.modal.open) game.endTurn();
  }
  assert.equal(state.hp, 0);
  assert.equal(c.turn, 'down');
  choose(/^Retry fight/);
  const retry = state.combat;
  assert.ok(game.canManage() && retry.active);
  assert.equal(retry.round, 1);
  assert.equal(retry.ap, Rules.maxAP);
  assert.equal(retry.foe.hp, Rules.foeHP);
  assert.equal(retry.foe.loot.tail, 1);
  assert.equal(retry.foe.cell, enemy);
  assert.equal(player.cell, start);
  assert.equal(state.hp, 65);
  assert.equal(state.bag.shot, 2);
  assert.equal(state.active, 1);
  assert.equal(game.handAction(state), 'shot');
  assert.equal(state.history.length, 1);
  game.cycleItem();
  assert.equal(game.currentMode().name, 'Jab');
});

test('after retreat the player can still interact if the enemy occupies a quest anchor', () => {
  const {game, player, state, until} = yard();
  const dest = vm.runInContext('targets.keeper.cell', game);
  Object.assign(state.combat.foe,{cell:dest, x:dest.x, y:dest.y});
  let visited;
  game.interact = id => { visited = id; };
  game.go('keeper');
  until(() => !player.moving);
  assert.ok(dest.near.includes(player.cell));
  assert.equal(visited, 'keeper');
});
