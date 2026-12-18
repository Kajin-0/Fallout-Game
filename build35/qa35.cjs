'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs');
process.chdir(__dirname);
fs.mkdirSync('proof', { recursive: true });
const start = require('../build22/browser.cjs');

start('../Last_Draw_35.html', 'proof', async ({ p, ev, key, errors }) => {
  const ok = (v, m) => { assert.ok(v, m); console.log('PASS', m); };

  await p.setViewportSize({ width: 1600, height: 900 });
  await p.waitForTimeout(140);

  // 1. Instant AC odometer roll-up on End Turn & dark AP bulbs out of combat
  const acAndAp = await ev(() => {
    const must = (v, m) => { if (!v) throw Error(m); };
    restart();
    const outLit = [...$('#points').children].filter(el => el.classList.contains('lit')).length;
    must(outLit === 0 && $('#actionbar').hidden, 'AP bulbs stay dark out of combat');
    startCombat();
    const baseAC = state.ac;
    const startAP = state.combat.ap;
    const inLit = [...$('#points').children].filter(el => el.classList.contains('lit')).length;
    must(inLit === startAP && startAP > 0, 'AP bulbs light up when combat starts (' + inLit + ')');
    endTurn();
    const acDigits = meterPrev16.ac || $('#ac').textContent.replace(/\D/g, '').slice(-3);
    const endLit = [...$('#points').children].filter(el => el.classList.contains('lit')).length;
    must(Number(acDigits) === baseAC + startAP && endLit === 0,
      'AC odometer immediately rolls up on End Turn (' + baseAC + ' -> ' + acDigits + ') and AP bulbs go dark');
    return { baseAC, rolledAC: Number(acDigits), startAP };
  });
  ok(acAndAp.rolledAC === acAndAp.baseAC + acAndAp.startAP,
    'Instant AC odometer roll-up on End Turn & darkened AP bar verified: ' + JSON.stringify(acAndAp));

  // 2. Classic Fallout 2 hotkeys: N (cycle mode), P (Pip-Boy), O (Options), F4/F5 (Save/Load), 1 (Sneak), 5 (First Aid)
  await ev(() => { restart(); equip(state, 'pistol', 0); state.active = 0; state.gunMode = 0; renderSlot(); });
  await key('n');
  const nAimed = await ev(() => state.gunMode === 1 && $('#slot').classList.contains('aimed'));
  ok(nAimed, 'N key cycles weapon mode to Aimed Shot');

  await key('p');
  const pOpened = await ev(() => modal.open && /Pip-Boy/i.test(modal.textContent));
  ok(pOpened, 'P key opens Pip-Boy 2000');
  await key('Escape');

  await key('o');
  const oOpened = await ev(() => modal.open && /Field menu/i.test(modal.textContent));
  ok(oOpened, 'O key opens Options menu');
  await key('Escape');

  await key('F4');
  const f4Opened = await ev(() => modal.open && /Save/i.test(modal.textContent));
  ok(f4Opened, 'F4 opens Save Game dialog');
  await key('Escape');

  await key('F5');
  const f5Opened = await ev(() => modal.open && /Load/i.test(modal.textContent));
  ok(f5Opened, 'F5 opens Load Game dialog');
  await key('Escape');

  await key('1');
  const sneak1 = await ev(() => state.sneak === true);
  ok(sneak1, '1 key toggles Sneak directly');
  await key('1');

  // 3. Classic Fallout 2 phrasing: Out of ammo, Not enough Action Points, Radscorpion was killed
  const phrasing = await ev(() => {
    const must = (v, m) => { if (!v) throw Error(m); };
    restart(); equip(state, 'pistol', 0); state.active = 0; state.rounds = 0; renderSlot();
    fire18(false);
    must($('#event').textContent.includes('Out of ammo.'), 'Empty clip logs "Out of ammo."');
    startCombat(); state.combat.ap = 1;
    spend(4);
    must($('#event').textContent.includes('Not enough Action Points.'), 'Low AP logs "Not enough Action Points."');
    state.combat.foe.hp = 1;
    makeImpact({ kind: 'punch', wind: .1, span: .5, t: .1, reaction: 'hit1', mode: { id: 'punch', name: 'Punch', ap: 3 }, pending: { hit: true, damage: 10, critical: false } });
    const logBlob = ($('#prior').textContent + ' ' + $('#oldline').textContent + ' ' + $('#event').textContent);
    must(logBlob.includes('Radscorpion was killed.'), 'Kill log includes "Radscorpion was killed."');
    return true;
  });
  ok(phrasing, 'Classic Fallout 2 combat phrasing ("Out of ammo.", "Not enough Action Points.", "Radscorpion was killed.") verified');

  // 4. Classic Examine health conditions ("uninjured" on Radscorpion & Station NPCs) + Build 34 clean unarmed & floaters preserved
  const examAndB34 = await ev(() => {
    const must = (v, m) => { if (!v) throw Error(m); };
    restart();
    examineTarget16('enemy');
    must($('#event').textContent.includes('It is uninjured.'), 'Examine Radscorpion reports "It is uninjured."');
    examineTarget16('keeper');
    must($('#event').textContent.includes('She is uninjured.'), 'Examine NPC reports "She is uninjured."');
    must(window.classicHUD32 === false, 'Floating hit indicators remain ON by default');
    must($('#slotart').hidden && $('#slotart').innerHTML.trim() === '', 'Unarmed button remains clean without fist/boot SVG');
    must(art?.rad?.width === 2560 && art?.rad?.height === 2930, 'Build 33 3D Radscorpion atlas intact');
    return true;
  });
  ok(examAndB34, 'Classic Examine conditions + Build 34/33 features all intact');

  assert.deepEqual(errors, [], 'Zero console/page/network errors');
  console.log('ALL BUILD 35 QA CHECKS PASSED');
}).catch(e => { console.error(e.stack?.slice(0, 1400) || e); process.exitCode = 1; });
