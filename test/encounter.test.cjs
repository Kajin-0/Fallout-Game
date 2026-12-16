'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { yard } = require('../tools/yard.cjs');
const { finishFight } = require('../tools/simulate.cjs');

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
  for (const name of ['unarmed','rules','items','combat','hud','story','game']) {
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
      assert.equal(state.combat.attackMode, false);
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

test('all three dispatches are reachable after automatic combat on desktop and phone', () => {
  const script = fs.readFileSync(require.resolve('../dist/game.js'), 'utf8');
  for (const [width, height] of [[1672, 941], [390, 649]]) {
    for (const ending of ['town', 'clinic', 'both']) {
      const scene = yard(1, width, height);
      const { game, player, state, until, choose } = scene;
      // Load the actual story callbacks into the initialized yard. Skip the
      // asset loader and retain the fixture's state and headless dialog shell.
      const { show, hide } = game;
      game.boot = async () => {};
      game.modal.addEventListener = () => {};
      vm.runInContext(fs.readFileSync(require.resolve('../dist/story.js'),'utf8'),game);
      vm.runInContext(script, game);
      vm.runInContext('state = globalThis.state', game);
      const valves = game.document.querySelector('.valves');
      valves.append = b => valves.children.push(b);
      game.show = (...args) => { valves.children = []; show(...args); };
      game.hide = hide;
      game.startAudio = () => {};
      game.keeper = (_lines, choices) => game.show('Station', 'Mara', '', choices);
      function walkTo(id) {
        game.go(id);
        until(() => !player.moving);
      }
      walkTo('keeper');
      assert.ok(game.inBattle() && !game.modal.open);
      assert.ok(finishFight(scene).won);
      assert.ok(!game.hasHostile() && !game.modal.open && !state.key);
      walkTo('keeper'); choose(/Hand me the key/);
      walkTo('cache'); choose(/Take all three/);
      walkTo('pump'); choose(/Prime with/);
      if (ending === 'both') {
        walkTo('hatch'); choose(/Take the tag/);
        walkTo('pump');
        valves.children[1].onclick();
        valves.children[2].onclick();
        choose(/Engage/);
      }
      walkTo('console');
      choose({town:/Dry Lake/, clinic:/Mercy Clinic/, both:/each line/}[ending]);
      choose(/Open the line/);
      assert.equal(state.ending, ending);
    }
  }
});

test('the accessible keeper control resolves to Mara and never the hatch behind her',()=>{
  const {game,targets}=yard();
  for(const size of [96,148,214]){
    game.setSize(size);
    for(const [id,t] of Object.entries(targets)){
      const style=t.marker.style;
      const hit=game.locate({clientX:parseFloat(style.left),clientY:parseFloat(style.top),target:{closest:()=>null}});
      assert.equal(hit.id,id);
    }
  }
});

test('each delivery supports all three claim resolutions and persists a single confirmed filing',()=>{
  for(const line of ['town','clinic','both'])for(const filing of ['sign','contest','bond']){
    const saved=new Map(),{play,choice}=encounter(saved);
    const record=()=>JSON.parse(saved.get('lastdraw.proof.v1'));
    const dispatch={town:/Dry Lake/,clinic:/Mercy Clinic/,both:/each line/}[line];
    play('keeper',/Hand me/, 'pump',/Turn by hand/,'hatch',/Take the tag/);
    if(line==='both')play('pump',2,4,/Engage/);
    play('console',/Read the death notice/,/Read the carbon/,/Fold it up/,dispatch,/Open the line/);
    assert.deepEqual(record(),{version:1,route:line,tag:true,read:true,speech:45,filing:null});
    const answer={sign:/Sign as/,contest:/thumbprint/,bond:/Service tag/}[filing];
    play(/Meet the claims/,/identify the body/,/see the form/,answer,/let me think/i);
    assert.equal(record().filing,null);
    play(answer,/File the form/);
    assert.equal(record().filing,filing);
    assert.ok(choice(/Play again/));
    play(/Play again/);
    assert.equal(record().filing,filing);
  }
});

test('reading the wire opens another conversation and an untrained courier needs the service tag to post bond',()=>{
  const {play,choice}=encounter();
  play('keeper',/Hand me/,'pump',/Turn by hand/,'console',/Read the death/,/Fold it up/,/Disconnect/,
    'keeper',/talk about the death/,/see the body/,/ask her/,/check the yard/,
    'console',/Dry Lake/,/Open the line/,/Meet the claims/);
  assert.ok(!choice(/wages/));
  assert.ok(choice(/thumbprint/));
});
