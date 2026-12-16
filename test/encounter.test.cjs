'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Drive real dialogue callbacks without a browser. Only the valve buttons need DOM state.
function encounter(saved = new Map()) {
  const noop = () => {};
  const valves = { children: [], append(button) { this.children.push(button); } };
  const message = {};
  const game = vm.createContext({
    window: { addEventListener: noop }, audio: { play: noop }, boot: async () => {},
    field: { classList: { remove: noop } }, resetField: noop, gridOn: false,
    // Initialize the real combat record while leaving map placement to the battle tests.
    nearest: (x,y) => ({ x, y }), positionFoe: noop,
    localStorage: { getItem: k => saved.get(k), setItem: (k,v) => saved.set(k,v) },
    document: { createElement: () => ({ setAttribute: noop }) },
    $: selector => ({ '.valves': valves, '#regmsg': message })[selector] ||
      { addEventListener: noop, setAttribute: noop }
  });
  for (const name of ['unarmed','rules','items','combat','hud','game']) {
    const file = require.resolve('../dist/' + name + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), game, { filename: file });
  }
  let choices;
  game.renderVitals = noop;
  game.renderSlot = noop;
  game.hide = () => { choices = []; };
  game.show = (_section, _title, _body, options) => { choices = options; valves.children = []; };
  game.keeper = (_lines, options) => { choices = options; };
  game.restart();
  const choice = label => choices.find(([text]) => label.test(text));
  const play = (...steps) => {
    for (const s of steps) {
      if (typeof s === 'string') game.interact(s);
      else if (typeof s === 'number') valves.children.find(b => b.textContent === '+' + s + ' bar').onclick();
      else {
        const option = choice(s);
        assert.ok(option, 'Unavailable choice ' + s);
        option[1]();
      }
      const state = vm.runInContext('state', game);
      assert.ok(!('ap' in state || 'cooldown' in state || 'turn' in state));
      assert.ok(!state.combat.active && state.combat.turn === 'free' && state.combat.ap === 0);
    }
    return vm.runInContext('state', game);
  };
  return { play, choice, message, endings: () => JSON.parse(saved.get('lastdraw.endings') || '[]') };
}

test('one tank requires a key, a primed pump and a confirmed choice', () => {
  const { play, choice, endings } = encounter();
  play('pump', /Find the keeper/, 'console', /Disconnect/);
  const s = play('keeper', /Hand me the key/, 'pump', /Turn by hand/, 'console');
  assert.equal(s.hp, 55);
  assert.ok(!choice(/each line/));
  play(/Dry Lake/, /Reconsider/);
  assert.deepEqual(endings(), []);
  assert.equal(play(/Mercy Clinic/, /Open the line/).ending, 'clinic');
  assert.deepEqual(endings(), ['clinic']);
});

test('bad pressures allow a retry and only 6 bar unlocks both deliveries', () => {
  const { play, message, endings } = encounter();
  const s = play('cache', /Take all three/, 'keeper', /Hand me the key/, 'pump', /Prime with/,
    'hatch', /Take the tag/, 'pump', 2, /Engage/);
  assert.equal(s.hp, 65);
  assert.equal(s.reserve, false);
  assert.match(message.textContent, /too low/i);
  play(8, /Engage/);
  assert.equal(s.reserve, false);
  assert.match(message.textContent, /too high/i);
  play(8, 4, /Engage/);
  assert.equal(s.bars, 6);
  assert.equal(s.reserve, true);
  assert.equal(play('console', /each line/, /Open the lines/).ending, 'both');
  assert.deepEqual(endings(), ['both']);
});

test('replay resets the shift while discoveries persist across reloads without duplicates', () => {
  const saved = new Map();
  const { play, endings } = encounter(saved);
  const run = ['keeper', /Hand me the key/, 'pump', /Turn by hand/, 'console'];
  assert.equal(play(...run, /Dry Lake/, /Open the line/).ending, 'town');
  const fresh = play(/Play again/);
  assert.equal(fresh.ending, '');
  assert.equal(fresh.hp, 65);
  assert.deepEqual([...fresh.combat.modes], [0, 0]);
  assert.equal(fresh.combat.foe.loot.tail, 1);
  assert.ok(!fresh.bag.tail);
  assert.ok(!fresh.key && !fresh.bag.key && !fresh.primed && !fresh.reserve);
  play(...run, /Dry Lake/, /Open the line/);
  assert.deepEqual(endings(), ['town']);
  encounter(saved).play(...run, /Mercy Clinic/, /Open the line/);
  assert.deepEqual(endings().sort(), ['clinic','town']);
});
