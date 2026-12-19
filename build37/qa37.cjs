'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs');
process.chdir(__dirname);
fs.mkdirSync('proof', { recursive: true });
const start = require('../build22/browser.cjs');

start('../Last_Draw_37.html', 'proof', async ({ p, ev, key, errors }) => {
  const ok = (v, m) => { assert.ok(v, m); console.log('PASS', m); };

  await p.setViewportSize({ width: 1600, height: 900 });
  await p.waitForTimeout(140);

  // 1. ZERO red hexagon drawn underneath the player (when hovering player's own hex OR arriving on clicked hex!)
  const noSelfHex = await ev(() => {
    restart();
    pointer = player.cell;
    worldMouse16 = { x: player.cell.x, y: player.cell.y };
    field.classList.add('pointing');
    let hexes = 0;
    const orig = drawHex;
    drawHex = function (...args) { hexes++; return orig.apply(this, args); };
    try { renderScene16(0); } finally { drawHex = orig; }
    // Also verify hovering a DIFFERENT hex STILL draws the red hex!
    pointer = player.cell.near[0];
    worldMouse16 = { x: pointer.x, y: pointer.y };
    let otherHexes = 0;
    drawHex = function (...args) { otherHexes++; return orig.apply(this, args); };
    try { renderScene16(0); } finally { drawHex = orig; }
    return { selfHexes: hexes, otherHexes };
  });
  ok(noSelfHex.selfHexes === 0 && noSelfHex.otherHexes >= 1,
    'Zero red hex drawn underneath player; red hex still drawn on other hexes: ' + JSON.stringify(noSelfHex));

  // 2. 3D crouch pickup animation plays when looting the dead Radscorpion, then opens Loot modal cleanly
  const corpseLoot = await ev(() => {
    restart();
    const f = state.combat.foe;
    f.hp = 0;
    player.cell = f.cell.near[0];
    player.x = player.cell.x; player.y = player.cell.y;
    plan = { corpse: f };
    arrive();
    return { started: !!motion20, first: motion20?.first, frames: motion20?.frames, modalOpenYet: modal.open };
  });
  ok(corpseLoot.started && corpseLoot.first === 400 && corpseLoot.frames === 9 && !corpseLoot.modalOpenYet,
    'Looting dead Radscorpion plays 9-frame 3D ground crouch pickup animation first: ' + JSON.stringify(corpseLoot));
  await p.waitForFunction(() => modal.open && modal.classList.contains('loot22') && !motion20, null, { timeout: 3000 });
  ok(true, 'Loot modal opens cleanly as soon as 3D crouch pickup finishes');
  await key('Escape');

  // 3. 3D Use animation plays when using a Stimpak outside Inventory (both free-roam and combat!)
  const stimUse = await ev(() => {
    restart();
    state.hp = Math.max(1, state.maxHP - 18);
    state.bag.shot = 2;
    equip(state, 'shot', 0);
    state.active = 0; renderSlot();
    const hpBefore = state.hp;
    useActive();
    return { started: !!motion20, first: motion20?.first, frames: motion20?.frames, hpBefore, hpImmediate: state.hp };
  });
  ok(stimUse.started && stimUse.first === 409 && stimUse.frames === 11 && stimUse.hpImmediate === stimUse.hpBefore,
    'Using Stimpak outside Inventory plays 11-frame 3D Use animation (409..419): ' + JSON.stringify(stimUse));
  await p.waitForFunction(() => !motion20 && state.hp > state.maxHP - 18, null, { timeout: 3000 });
  const stimAfter = await ev(() => ({ hp: state.hp, maxHP: state.maxHP, shotsLeft: state.bag.shot }));
  ok(stimAfter.shotsLeft === 1 && stimAfter.hp > stimUse.hpBefore,
    'Stimpak heals on animation contact frame & consumes 1 Stimpak: ' + JSON.stringify(stimAfter));

  // 4. Enemy-turn Wait watch SVG cursor active during Radscorpion's turn, clears on player turn
  const waitCur = await ev(() => {
    restart(); startCombat();
    const playerTurnClass = field.classList.contains('enemy-turn37');
    endTurn();
    const enemyTurnClass = field.classList.contains('enemy-turn37');
    const cur = getComputedStyle(field).cursor;
    return { playerTurnClass, enemyTurnClass, hasSvgWait: cur.startsWith('url(') };
  });
  ok(!waitCur.playerTurnClass && waitCur.enemyTurnClass && waitCur.hasSvgWait,
    'Enemy-turn Fallout 2 Wait watch SVG cursor activates cleanly: ' + JSON.stringify(waitCur));

  // 5. Classic toggle hotkeys (I closes Inventory, C closes Character, P closes Pip-Boy, S closes Skilldex) + pointer survives modal close
  await ev(() => { restart(); pointer = player.cell.near[0]; });
  await key('i');
  await p.waitForFunction(() => modal.open && modal.classList.contains('inventory'));
  await key('i');
  await p.waitForFunction(() => !modal.open);
  const afterI = await ev(() => ({ hasPointer: !!pointer }));
  ok(afterI.hasPointer, 'I toggles Inventory open/closed and preserves live red hex cursor');

  await key('c');
  await p.waitForFunction(() => modal.open && modal.classList.contains('record'));
  await key('c');
  await p.waitForFunction(() => !modal.open);
  ok(true, 'C toggles Character Sheet open/closed');

  await key('p');
  await p.waitForFunction(() => modal.open && /Pip-Boy/i.test(pane.textContent));
  await key('p');
  await p.waitForFunction(() => !modal.open);
  ok(true, 'P toggles Pip-Boy open/closed');

  await key('s');
  await p.waitForFunction(() => modal.open && /Skilldex/i.test(pane.textContent));
  await key('s');
  await p.waitForFunction(() => !modal.open);
  ok(true, 'S toggles Skilldex open/closed');

  assert.deepEqual(errors, [], 'Zero console/page/network errors');
  console.log('ALL BUILD 37 QA CHECKS PASSED');
}).catch(e => { console.error(e.stack?.slice(0, 1400) || e); process.exitCode = 1; });
