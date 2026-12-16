'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Exercise the Style controls and their clock independently of atlas layout.
function preview() {
  const elements = new Map();
  const element = () => ({
    children: [], isConnected: true,
    append(b) { this.children.push(b); },
    setAttribute(key, value) { this[key] = String(value); }
  });
  function $(selector) {
    if (!elements.has(selector)) elements.set(selector, element());
    return elements.get(selector);
  }
  $('.suits canvas').getContext = () => ({ clearRect() {} });
  let now = 0, next, sample;
  const paints = [];
  const game = {
    $, document: { createElement: element }, modal: { open: true },
    CharacterStats: { presets: [] }, state: {}, Unarmed: { modes: () => [] },
    audio: { play() {} }, show() {}, armorSize: 148, setSize() {},
    art: { sheets: Array(6).fill('front') },
    performance: { now: () => now },
    requestAnimationFrame(callback) { assert.ok(!next); next = callback; },
    clipFrame(kind, phase) { sample = { kind, phase }; return kind + phase; },
    drawSuit(ctx, row, frame, x, y, height) { paints.push([row, frame, x, y, height]); }
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../dist/courier.js'), 'utf8'), game);
  game.styleView(() => {}, { profile: {} });
  const buttons = $('#motion').children;
  function choose(name) {
    const button = buttons.find(b => b.textContent === name);
    button.onclick();
    assert.deepEqual(buttons.filter(b => b['aria-pressed'] === 'true'), [button]);
  }
  function tick(delta = 0) {
    const paint = next;
    next = null;
    paint(now += delta);
    return sample;
  }
  return { $, game, buttons, choose, tick, paints, pending: () => !!next };
}

test('Style plays each strike and reaction at its own cadence, then holds guard', () => {
  const { choose, tick, buttons } = preview();
  assert.deepEqual(buttons.map(b => b.textContent),
    ['Idle', 'Walk', 'Guard', 'Punch', 'Kick', 'Dodge', 'Stagger', 'Brace']);
  assert.deepEqual(tick(), { kind: 'idle', phase: 0 });
  choose('Guard');
  assert.deepEqual(tick(1200), { kind: 'guard', phase: 0 });
  for (const [name, kind, ms] of [
    ['Punch', 'punch', 10000/15], ['Kick', 'kick', 1000], ['Dodge', 'dodge', 500],
    ['Stagger', 'hit1', 400], ['Brace', 'hit2', 400]
  ]) {
    choose(name);
    assert.deepEqual(tick(), { kind, phase: 0 });
    const mid = tick(ms/2);
    assert.equal(mid.kind, kind);
    assert.ok(Math.abs(mid.phase - .5) < 1e-8);
    assert.equal(tick(ms/2 + 1).kind, 'guard');
    assert.equal(tick(318).kind, 'guard');
    assert.equal(tick(2).kind, kind);
  }
});

test('the same 640 ms walk runs in six directions, with pause and keyboard rotation', () => {
  const { $, choose, tick, paints } = preview();
  choose('Walk');
  for (const row of [2, 3, 4, 5, 0, 1]) {
    assert.deepEqual(tick(320), { kind: 'walk', phase: .5 });
    assert.equal(paints.at(-1)[0], row);
    assert.deepEqual(tick(320), { kind: 'walk', phase: 0 });
    $('.suits .next').onclick();
  }
  tick(160);
  const play = $('.suits .playback');
  play.onclick();
  $('.spec-left').onkeydown({ key: 'ArrowLeft', preventDefault() {} });
  assert.equal($('#bearing').textContent, 'E');
  assert.equal(tick(1200).phase, .25);
  play.onclick();
  assert.equal(tick(160).phase, .5);
  choose('Idle');
  assert.ok(play.hidden);
});

test('a held pose updates when its sheet arrives and stops when the preview closes', () => {
  const { $, game, tick, paints, pending } = preview();
  $('.suits .prev').onclick();
  tick();
  tick();
  assert.equal(paints.length, 1);
  game.art.sheets[1] = 'east';
  tick();
  assert.equal(paints.length, 2);
  $('.suits canvas').isConnected = false;
  tick();
  assert.equal(pending(), false);
});
