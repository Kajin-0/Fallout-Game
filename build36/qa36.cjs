'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs');
process.chdir(__dirname);
fs.mkdirSync('proof', { recursive: true });
const start = require('../build22/browser.cjs');

start('../Last_Draw_36.html', 'proof', async ({ p, ev, errors }) => {
  const ok = (v, m) => { assert.ok(v, m); console.log('PASS', m); };

  await p.setViewportSize({ width: 1600, height: 900 });
  await p.waitForTimeout(140);

  // 1. Clicking the red hexagon NEVER disappears the cursor (stays visible on click, during walk, and after arrival)
  await ev(() => { restart(); });
  await p.mouse.move(460, 480);
  await p.waitForTimeout(80);
  await p.mouse.click(460, 480);
  const midWalkCursor = await ev(() => {
    let hexes = 0;
    const orig = drawHex;
    drawHex = function (...args) { hexes++; return orig.apply(this, args); };
    try { renderScene16(0); } finally { drawHex = orig; }
    return { hasPointer: !!pointer, moving: player.moving, hexes };
  });
  ok(midWalkCursor.hasPointer && midWalkCursor.moving && midWalkCursor.hexes >= 1,
    'Clicking red hex keeps cursor visible while walking: ' + JSON.stringify(midWalkCursor));

  // Wait for arrival WITHOUT moving mouse; cursor must STILL be visible!
  await p.waitForFunction(() => !player.moving, null, { timeout: 6000 });
  const afterArriveCursor = await ev(() => {
    let hexes = 0;
    const orig = drawHex;
    drawHex = function (...args) { hexes++; return orig.apply(this, args); };
    try { renderScene16(0); } finally { drawHex = orig; }
    return { hasPointer: !!pointer, hexes };
  });
  ok(afterArriveCursor.hasPointer && afterArriveCursor.hexes >= 1,
    'Red hex cursor remains visible after arrival without moving mouse: ' + JSON.stringify(afterArriveCursor));

  // 2. Clicking out of bounds in free-roam still moves player cleanly up to the playable boundary
  await ev(() => { restart(); });
  await p.mouse.move(100, 60);
  await p.waitForTimeout(60);
  await p.mouse.click(100, 60);
  const oobFree = await ev(() => ({
    moving: player.moving,
    routeLen: route.length,
    target: route.at(-1) ? [Math.round(route.at(-1).x), Math.round(route.at(-1).y)] : null
  }));
  ok(oobFree.moving && oobFree.routeLen > 0,
    'Out-of-bounds click in free-roam walks cleanly to nearest boundary hex: ' + JSON.stringify(oobFree));

  // 3. Clicking out of bounds in combat walks to boundary / AP limit AND ticks AP down step-by-step from right to left
  await ev(() => {
    restart();
    startCombat();
    state.combat.ap = 4;
    renderVitals();
  });
  await p.mouse.move(100, 60);
  await p.waitForTimeout(60);
  await p.mouse.click(100, 60);

  const combatStartStep = await ev(() => {
    const pips = [...$('#points').children];
    return {
      moving: player.moving,
      routeLen: route.length,
      apRightOnStart: state.combat.ap,
      totalSockets: pips.length,
      litIndices: pips.map((el, i) => el.classList.contains('lit') ? i : -1).filter(i => i >= 0)
    };
  });
  ok(combatStartStep.moving && combatStartStep.routeLen === 4 && combatStartStep.apRightOnStart === 4 &&
     combatStartStep.totalSockets === 10 && JSON.stringify(combatStartStep.litIndices) === '[0,1,2,3]',
     'Combat out-of-bounds click starts clamped 4-hex move without bulk-draining AP upfront: ' + JSON.stringify(combatStartStep));

  // Sample mid-walk AP drop (verify step-by-step right-to-left depletion)
  await p.waitForFunction(() => state.combat.ap < 4 && state.combat.ap > 0 && player.moving, null, { timeout: 4000 });
  const midCombatAP = await ev(() => {
    const pips = [...$('#points').children];
    return {
      ap: state.combat.ap,
      litIndices: pips.map((el, i) => el.classList.contains('lit') ? i : -1).filter(i => i >= 0)
    };
  });
  ok(midCombatAP.ap >= 1 && midCombatAP.ap <= 3 &&
     midCombatAP.litIndices.length === midCombatAP.ap &&
     midCombatAP.litIndices[0] === 0 &&
     midCombatAP.litIndices.at(-1) === midCombatAP.ap - 1,
     'AP ticks down step-by-step from right to left during combat walk: ' + JSON.stringify(midCombatAP));

  await p.waitForFunction(() => !player.moving, null, { timeout: 5000 });
  const endCombatAP = await ev(() => ({
    ap: state.combat.ap,
    litCount: [...$('#points').children].filter(el => el.classList.contains('lit')).length
  }));
  ok(endCombatAP.ap === 0 && endCombatAP.litCount === 0,
    'Combat walk finishes at exact boundary/AP limit with 0 lit bulbs: ' + JSON.stringify(endCombatAP));

  assert.deepEqual(errors, [], 'Zero console/page/network errors');
  console.log('ALL BUILD 36 QA CHECKS PASSED');
}).catch(e => { console.error(e.stack?.slice(0, 1400) || e); process.exitCode = 1; });
