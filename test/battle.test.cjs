'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Run the real hex map, movement and combat clock without drawing frames.
function yard(seed = 1) {
  const noop = () => {};
  const modal = { open: false };
  const element = () => ({
    clientWidth: 1672, clientHeight: 941, style: {}, dataset: {},
    getContext: noop, append: noop, addEventListener: noop, setAttribute: noop
  });
  const game = vm.createContext({
    document: { createElement: element, querySelector: id => id === '#modal' ? modal : element() },
    window: { addEventListener: noop }, ResizeObserver: class { observe() {} },
    matchMedia: () => ({ matches: false }), Soundscape: class { play() {} },
    performance: { now: () => 0 }, clearTimeout: noop, startAudio: noop, positionFoe: noop,
    restart: noop, modal, hide() { modal.open = false; },
    show(_area, _title, _body, options) { modal.open = true; modal.options = options; },
    update(line) { if (line) game.state.history.push(line); },
    random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
  });
  for (const name of ['rules', 'items', 'combat', 'field', 'hud']) {
    const file = require.resolve('../dist/' + name + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), game, { filename: file });
  }
  game.renderVitals = game.renderSlot = noop;
  game.state = { ...game.newLoadout(), history: [] };
  const { player, cells, Rules } = vm.runInContext(
    'Math.random = random; ready = true; resetField(); initCombat(); ({player, cells, Rules})', game);
  function until(done) {
    for (let frame = 0; frame < 400; frame++) {
      if (done()) return;
      assert.ok(!modal.open, 'Unexpected dialog during simulation');
      // A change to the number of dust particles must not change combat rolls.
      const combatSeed = seed;
      game.advance(0.05);
      seed = combatSeed;
      game.battleTick(0.05);
    }
    assert.fail('Still waiting after 20 simulated seconds for ' + done);
  }
  function choose(label) {
    const option = modal.options?.find(([text]) => label.test(text));
    assert.ok(modal.open && option, 'Missing option ' + label);
    option[1]();
  }
  return { game, player, cells, Rules, state: game.state, until, choose };
}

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
  const { game, player, state, until, choose } = yard();
  const c = state.combat, hp = c.foe.hp;
  game.aimAttack();
  game.attackTarget();
  choose(/^Tail/);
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
  until(() => c.action.contact);
  const damage = c.action.result.damage;
  assert.ok(damage > 0 && c.foe.tail);
  until(() => game.canManage());
  game.attackTarget(); // Too few AP to repeat.
  assert.equal(c.ap, 1);
  assert.equal(c.foe.hp, hp - damage);
  assert.equal(c.action, null);
  assert.equal(c.queue, null);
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
  const { game, state, player, until, choose } = yard();
  const c = state.combat;
  game.cycleItem();
  game.aimAttack();
  game.useActive();
  choose(/^Claws/);
  until(() => c.action);
  assert.equal(c.action.kind, 'kick');
  assert.equal(c.ap, 0);
  until(() => c.turn === 'enemy');
  for (let i = 0; i < 30 && c.active; i++) {
    until(() => !c.active || game.canManage());
    if (!c.active) break;
    if (c.ap >= 4) game.useActive();
    else game.endTurn();
  }
  assert.ok(!c.active && state.hp > 0);
  assert.equal(c.foe.hp, 0);
  assert.equal(game.startCombat(), false);
  game.navigate(c.foe.cell);
  until(() => !player.moving);
  assert.equal(player.cell, c.foe.cell);
});

test('defeat and retry restore the entry checkpoint, including supplies and both positions', () => {
  const { game, state, player, Rules, until, choose } = yard();
  const c = state.combat, start = player.cell, enemy = c.foe.cell;
  game.equip(state, 'shot', 1);
  game.startCombat();
  game.useActive();
  assert.equal(state.hp, 90);
  assert.equal(state.bag.shot, 1);
  assert.equal(c.ap, 8);
  game.cycleItem();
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
  assert.equal(retry.foe.cell, enemy);
  assert.equal(player.cell, start);
  assert.equal(state.hp, 65);
  assert.equal(state.bag.shot, 2);
  assert.equal(state.active, 1);
  assert.equal(game.handAction(state), 'shot');
  assert.equal(state.history.length, 1);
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
