'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { yard } = require('../tools/yard.cjs');

const filename = require.resolve('../dist/motion.js');
const motion = new vm.Script(fs.readFileSync(filename, 'utf8'), { filename });

function scene() {
  const world = yard();
  const { game, player, state } = world;
  motion.runInContext(game);
  // Keep the real movement, rule and pose clocks. Observe both audio arguments.
  const calls = [];
  vm.runInContext('audio', game).play = (...args) => calls.push(args);
  return { ...world, calls, pose: () => game.poseFor(player, state.combat) };
}

test('boots land on frames 3 and 7 every 320 ms across diagonal and horizontal steps', () => {
  const { game, player, cells, calls, pose } = scene();
  const start = player.cell;
  const dest = cells.find(c => c.row === start.row - 2 && c.col === start.col - 3);
  const path = game.accessiblePath(start, dest);
  assert.deepEqual(Array.from(path, (c,i) => c.y !== (path[i-1] || start).y),
    [true, false, true, false]);
  game.navigate(dest);
  calls.length = 0;
  let ms = 0;
  function advanceTo(at) {
    game.advance((at-ms)/1000);
    ms = at;
  }
  for (const [i, at] of [160,480,800,1120].entries()) {
    advanceTo(at-1);
    assert.equal(calls.length, i);
    assert.equal(pose(), i%2 ? 6 : 2);
    advanceTo(at+1);
    assert.equal(calls.length, i+1);
    assert.deepEqual(calls[i], ['step', i%2 ? 'L' : 'R']);
    assert.equal(pose(), i%2 ? 7 : 3);
  }
  advanceTo(1281);
  assert.equal(player.cell, dest);
  assert.equal(pose(), 0);
  assert.equal(calls.length, 4);
});

for (const [kind, round, wind] of [['claw',1,.125], ['sting',2,.165]]) {
  for (const [cue, reaction, first, damage, rolls] of [
    ['dodge', 'dodge', 40, 0, [.99]],
    ['brace', 'hit2', 52, kind === 'claw' ? 5 : 7, [.1,.9,0]],
    ['recoil', 'hit1', 46, kind === 'claw' ? 8 : 12, [.1,.9,.99]]
  ]) {
    test(kind + ' prepares ' + cue + ' and applies its result once at contact', () => {
      const { game, player, state, until, calls, pose } = scene();
      const c = state.combat, hp = state.hp;
      game.startCombat();
      game.navigate(game.closePath(player.cell, c.foe.cell).at(-1));
      until(() => !player.moving);
      const forward = reaction === 'hit2' ? -1 : 1;
      player.dir = game.facing() * forward;
      player.row = Math.sign(c.foe.y-player.y) * forward;
      c.round = round;
      game.endTurn();
      calls.length = 0;
      // The counter roll belongs to the wind-up. Any reroll at contact fails.
      let count = 0;
      game.roll = () => {
        assert.ok(count < rolls.length, 'unexpected random roll');
        return rolls[count++];
      };
      vm.runInContext('Math.random = roll', game);
      game.battleTick(c.action.span);
      const a = c.action, pending = a.pending;
      assert.equal(count, rolls.length);
      assert.deepEqual([a.kind,a.wind,a.reaction,pending.damage], [kind,wind,reaction,damage]);
      // Only the dodge starts 125 ms ahead of contact, on two lead frames.
      if (kind === 'sting') {
        game.battleTick(wind-.126);
        assert.equal(pose(), 0);
      }
      game.battleTick(wind-.124-a.t);
      assert.equal(pose(), cue === 'dodge' ? 38 : 0);
      game.battleTick(wind-.001-a.t);
      assert.equal(pose(), cue === 'dodge' ? 39 : 0);
      assert.equal(state.hp, hp);
      assert.ok(!a.contact && !a.result && !c.notice);
      assert.deepEqual(calls, [[kind]]);
      game.battleTick(.002);
      assert.ok(a.contact);
      assert.equal(a.result, pending);
      assert.equal(state.hp, hp-damage);
      assert.equal(c.notice.who, player);
      assert.equal(pose(), first);
      assert.deepEqual(calls, [[kind],[cue,kind]]);
      // Check the rest of the baked recovery frames for repeated damage or sound.
      for (let i = 1; i < 6; i++) {
        game.battleTick(1 / (cue === 'dodge' ? 16 : 15));
        assert.equal(pose(), first+i);
      }
      assert.equal(state.hp, hp-damage);
      assert.equal(calls.length, 2);
    });
  }
}
