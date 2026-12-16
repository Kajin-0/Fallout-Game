'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Compile once but give every fight a fresh global scope and independent state.
const scripts = ['unarmed', 'rules', 'items', 'combat', 'field', 'hud', 'loot'].map(name => {
  const filename = require.resolve('../dist/' + name + '.js');
  return new vm.Script(fs.readFileSync(filename, 'utf8'), { filename });
});

// Run the real hex map, movement and combat clock without drawing frames.
function yard(seed = 1, width = 1672, height = 941) {
  const noop = () => {};
  const modal = { open: false };
  const sounds = [];
  const nodes = new Map([['#modal',modal]]);
  function element() {
    const classes = new Set();
    return {
      clientWidth: width, clientHeight: height, style: {}, dataset: {}, handlers: {},
      getContext: noop, append: noop, setAttribute: noop,
      getBoundingClientRect: () => ({ left: 0, top: 0 }),
      addEventListener(name, fn) { this.handlers[name] = fn; },
      classList: {
        toggle(name, on) { if (on) classes.add(name); else classes.delete(name); },
        contains: name => classes.has(name)
      }
    };
  }
  function querySelector(id) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  }
  const game = vm.createContext({
    document: { createElement: element, querySelector },
    window: { addEventListener: noop }, ResizeObserver: class { observe() {} },
    matchMedia: () => ({ matches: false }), Soundscape: class { play(cue) { sounds.push(cue); } },
    performance: { now: () => 0 }, clearTimeout: noop, startAudio: noop, positionFoe: noop,
    restart: noop, modal, hide() { modal.open = false; modal.aim = null; },
    show(_area, _title, _body, options) { modal.open = true; modal.options = options; },
    showAim(mode, moveAP, select) {
      assert.ok(mode.aimed && !modal.open);
      modal.open = true;
      modal.aim = { mode, moveAP, select };
    },
    update(line) {
      if (line) game.state.history.push(line);
      game.renderVitals();
      game.renderSlot();
    },
    random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
  });
  for (const script of scripts) script.runInContext(game);
  game.state = { ...game.newLoadout(), history: [] };
  const { player, cells, Rules, field, targets } = vm.runInContext(
    'Math.random = random; ready = true; fit(); resetField(); initCombat(); ({player, cells, Rules, field, targets})', game);
  game.update();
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
  function aimAt(part) {
    assert.ok(modal.open && modal.aim, 'Missing targeting dialog');
    const {select} = modal.aim;
    game.hide();
    select(part);
  }
  // Force the rolls for an impact only, never for walk particles or enemy AI.
  function impact(...rolls) {
    const action = game.state.combat.action;
    assert.ok(action?.wind && !action.contact);
    game.impactRoll = () => {
      assert.ok(rolls.length, 'Unexpected combat roll');
      return rolls.shift();
    };
    vm.runInContext('Math.random = impactRoll', game);
    try { game.battleTick(action.wind); }
    finally { vm.runInContext('Math.random = random', game); }
    assert.ok(action.contact);
    return action.result;
  }
  return { game, player, cells, Rules, field, targets, state: game.state, until, choose, aimAt, impact, sounds };
}

module.exports = { yard };
