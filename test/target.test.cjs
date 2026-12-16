'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../dist/target.js'), 'utf8');

// Exercise the live dialog handlers without a browser or rendering dependency.
function open({move = 5, ap = 10, blocked = ''} = {}) {
  const canvas = {
    width: 400, height: 400,
    getContext: () => ({
      drawImage() {},
      getImageData: () => ({ data: new Uint8ClampedArray(400 * 400 * 4) }),
      putImageData() {}
    })
  };
  const nodes = {}, events = [], buttons = [];
  const modal = { open: false };
  let html;
  function $(selector) {
    return nodes[selector] ??= {
      isConnected: true,
      setAttribute(key, value) { this[key] = value; },
      querySelectorAll: () => buttons,
      querySelector: () => canvas,
      getBoundingClientRect: () => ({ left: 10, top: 20, width: 200, height: 200 })
    };
  }
  const ctx = vm.createContext({
    $, modal, art: { creature: [{ width: 314, height: 287 }] },
    state: { combat: { ap, foe: { hp: 52 } } },
    aimChance(id) { return id === blocked ? 0 : 73; },
    show(area, title, body, actions, content, type) {
      assert.equal(type, 'targeting');
      modal.open = true;
      html = content;
      $('.targeting .close').click = ctx.hide;
      for (const [tag, part] of html.matchAll(/<button[^>]*data-part="(\w+)"[^>]*>/g)) {
        buttons.push({
          dataset: { part }, classList: new Set(), disabled: /disabled/.test(tag),
          focus() { this.onfocus(); },
          click() { if (!this.disabled) this.onclick(); }
        });
        buttons.at(-1).classList.remove = Set.prototype.delete;
      }
    },
    hide() { modal.open = false; events.push('hide'); }
  });
  vm.runInContext(source, ctx);
  ctx.showAim({ name: 'Punch', ap: 4, aimed: true }, move, part => events.push(part));
  function key(key, repeat = false) {
    $('.targeting .cap').onkeydown({ key, repeat, preventDefault() {}, stopPropagation() {} });
  }
  const lit = () => buttons.filter(b => b.classList.has('lit')).map(b => b.dataset.part);
  return { buttons, html, key, events, lit, $, modal };
}

test('the eight location shortcuts commit the correct location once, after the dialog closes', () => {
  const ids = ['tail', 'carapace', 'hindlegs', 'forelegs', 'brain', 'eyes', 'head', 'claw'];
  ids.forEach((part, i) => {
    const {buttons, html, key, events} = open();
    assert.equal(buttons.length, 8);
    assert.equal((html.match(/<b>73%<\/b>/g) || []).length, 8);
    assert.match(html, /9 \/ 10 AP/);
    key(String(i + 1), true);
    assert.deepEqual(events, []);
    key(String(i + 1));
    buttons[i].click();
    assert.deepEqual(events, ['hide', part]);
  });
});

test('touch preview, hover, keyboard focus and Cancel never commit an action', () => {
  const {buttons, key, events, lit, $} = open();
  assert.deepEqual(lit(), ['carapace']);
  $('.aim-scan').onpointerdown({ clientX: 87, clientY: 58 });
  assert.deepEqual(lit(), ['tail']);
  buttons[2].onpointerenter();
  assert.deepEqual(lit(), ['hindlegs']);
  key('ArrowRight');
  assert.deepEqual(lit(), ['head']);
  key('ArrowDown');
  assert.deepEqual(lit(), ['claw']);
  $('.targeting .close').click();
  buttons[7].click();
  assert.deepEqual(events, ['hide']);
});

test('zero chance shows two dashes and insufficient AP blocks every choice', () => {
  const dialog = open({ blocked: 'eyes', move: 0 });
  assert.match(dialog.html, /Eyes --/);
  assert.doesNotMatch(dialog.html, /Move /);
  dialog.key('6');
  assert.deepEqual(dialog.events, []);
  dialog.buttons[0].click();
  assert.deepEqual(dialog.events, ['hide', 'tail']);
  const short = open({ ap: 8 });
  assert.ok(short.buttons.every(b => b.disabled));
  short.key('1');
  assert.deepEqual(short.events, []);
});
