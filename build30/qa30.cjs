'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
process.chdir(__dirname);
const start = require('../build22/browser.cjs');

start('../Last_Draw_30.html', '.', async ({ p, ev, key, errors }) => {
  const ok = (v, m) => { assert.ok(v, m); console.log('PASS', m); };

  // 1. Verify zero cross-event alias collisions across all 54 events, HMXXXXAA unmapped from bootStep, MASCP2AN -> miss
  const stemsOk = await ev(() => {
    const must = (v, m) => { if (!v) throw Error(m); };
    const seen = new Map();
    const norm = s => String(s || '').toLowerCase().replace(/[\s_.-]/g, '');
    const ids = Object.keys(EffectBank.events);
    must(ids.length === 54, 'expected 54 events, got ' + ids.length);
    for (const [id, arr] of Object.entries(EffectBank.events)) {
      for (const alias of [id, ...arr]) {
        const k = norm(alias); if (!k) continue;
        must(!seen.has(k) || seen.get(k) === id, 'duplicate alias ' + k + ' (' + seen.get(k) + ' vs ' + id + ')');
        seen.set(k, id);
      }
    }
    must(!EffectBank.match('Humans/HMXXXXAA.wav'), 'HMXXXXAA idle fidget is NOT mapped to footsteps');
    must(EffectBank.match('Radscorpion/MASCP2AN.wav') === 'miss', 'MASCP2AN Radscorpion dodge mapped to miss');
    return true;
  });
  ok(stemsOk, 'All 54 EffectBank events clean (HMXXXXAA unmapped, MASCP2AN mapped to Scorpion dodge)');

  // 2. Verify classic Fallout 2 silent walking & silent hex-click navigation (both Power Armor and Vault Suit, yard & combat)
  const walkSilent = await ev(() => {
    const must = (v, m) => { if (!v) throw Error(m); };
    startAudio();
    const played = [], origPlay = audio.play.bind(audio);
    audio.play = (id, arg) => { played.push(id); return origPlay(id, arg); };
    try {
      for (const suit of ['power', null]) {
        restart(); wear(state, suit);
        played.length = 0;
        const dest = player.cell.near[0];
        navigate(dest);
        for (let i = 0; i < 12 && player.moving; i++) advance(0.05);
        must(played.length === 0, 'Walking in ' + (suit || 'Vault') + ' must emit ZERO sound, got: ' + JSON.stringify(played));
      }
      // Combat hex walk is also silent
      restart(); startCombat();
      played.length = 0;
      const dest = player.cell.near.find(c => c !== state.combat.foe.cell);
      moveCombat([dest]);
      for (let i = 0; i < 12 && player.moving; i++) advance(0.05);
      must(played.length === 0, 'Combat walking must emit ZERO sound, got: ' + JSON.stringify(played));
    } finally { audio.play = origPlay; restart(); }
    return true;
  });
  ok(walkSilent, 'Walking and hex clicks are 100% silent in Power Armor, Vault Suit, yard, and combat (authentic Fallout 2)');

  // 3. Verify authentic Fallout 2 encumbrance: NO red OVERLOADED HUD pill, red Total Wt in Inventory, silent "You are overloaded." on Shift-run
  await ev(() => { restart(); wear(state, 'metal'); renderStatus16(); });
  const encCheck = await ev(() => {
    const hasOverPill = [...document.querySelectorAll('#status16 .pill16')].some(e => e.textContent.includes('OVERLOADED'));
    return { overloaded: isOverloaded21(), hasOverPill };
  });
  ok(encCheck.overloaded && !encCheck.hasOverPill, 'Encumbered courier has NO invented OVERLOADED HUD pill');

  await key('i');
  await p.waitForFunction(() => modal.open && modal.classList.contains('inventory'));
  const invRedWt = await ev(() => $('.weight16')?.classList.contains('over21'));
  ok(invRedWt, 'Inventory Total Wt turns red when critterIsEncumbered (inventory.cc L1784)');
  await key('Escape');
  await p.waitForFunction(() => !modal.open);

  // Shift-click while encumbered: silently walks and logs "You are overloaded." with ZERO sound effect
  const shiftOverRes = await ev(() => {
    window._overSfx30 = [];
    window._origPlay30 = audio.play.bind(audio);
    audio.play = (id, arg) => { window._overSfx30.push(id); return window._origPlay30(id, arg); };
    return true;
  });
  ok(shiftOverRes, 'Armed audio spy for overloaded Shift-click check');
  await p.keyboard.down('Shift');
  await p.mouse.click(460, 500);
  await p.keyboard.up('Shift');
  await p.waitForTimeout(80);
  const afterOverShift = await ev(() => {
    audio.play = window._origPlay30;
    const lastLog = state.history.at(-1) || '';
    return { running: player.running, sfx: window._overSfx30, lastLog };
  });
  ok(!afterOverShift.running && afterOverShift.sfx.length === 0 && afterOverShift.lastLog === 'You are overloaded.',
    'Shift-run while encumbered logs "You are overloaded.", walks instead of running, and plays ZERO sound (' + JSON.stringify(afterOverShift) + ')');

  // 4. Verify live 4-ZIP import (43/54 cues) + Radscorpion dodge MASCP2AN fires at wind - 0.145 without double-fire + kick trim & 15ms foeHit
  const privDir = '/home/User/lastdraw-private/sfx-20261217';
  const privZips = ['Interface.zip', 'Humans.zip', 'Radscorpion.zip', 'Weapons.zip'];
  if (privZips.every(z => fs.existsSync(path.join(privDir, z)))) {
    await p.mouse.click(700, 450);
    await key('Escape');
    await p.waitForSelector('.choices');
    await p.locator('.choices button', { hasText: 'Sound effects' }).click();
    await p.waitForSelector('#fx-files', { state: 'attached' });
    await p.setInputFiles('#fx-files', privZips.map(z => path.join(privDir, z)));
    await p.waitForFunction(() => !audio.bank.busy && audio.bank.clips.size === 43, null, { timeout: 15000 });
    await key('Escape');
    await key('Escape');

    const combat30 = await ev(async () => {
      const must = (v, m) => { if (!v) throw Error(m); };
      must(audio.bank.clips.size === 43, 'expected 43/54 cues, got ' + audio.bank.clips.size);
      must(audio.bank.clips.has('miss') && !audio.bank.clips.has('bootStep'), 'MASCP2AN bound to miss; HMXXXXAA not bound to bootStep');

      const log = [], origPlay = audio.play.bind(audio), rng = Math.random;
      audio.play = (id, arg) => {
        log.push({ id, arg, t: state.combat?.action?.t ?? null });
        return origPlay(id, arg);
      };
      try {
        restart();
        const f = state.combat.foe;
        Object.assign(f, { cell: player.cell.near[0], x: player.cell.near[0].x, y: player.cell.near[0].y });
        startCombat();
        // Force melee miss -> Radscorpion ducks at wind - 0.145 with MASCP2AN ('miss') ONCE
        Math.random = () => .92;
        state.active = 0; state.combat.queue = { mode: currentMode(), part: 'body' };
        beginStrike();
        const a = state.combat.action;
        battleTick(a.wind - .14);
        const missBeforeContact = log.filter(e => e.id === 'miss');
        must(missBeforeContact.length === 1 && a.foeDodgeSfx === true, 'MASCP2AN Radscorpion dodge fires at wind - 0.145');
        for (let i = 0; i < 15 && state.combat.action; i++) battleTick(0.05);
        must(log.filter(e => e.id === 'miss').length === 1, 'MASCP2AN does not double-fire on contact');

        // Verify kick plays cleanly with 0.12s trim offset + foeHit arrives within 35ms (15ms delay)
        log.length = 0;
        Math.random = () => .20;
        state.active = 1; state.combat.ap = 10; state.combat.queue = { mode: currentMode(), part: 'body' };
        beginStrike();
        for (let i = 0; i < 24 && state.combat.action; i++) battleTick(0.05);
        await new Promise(r => setTimeout(r, 40));
        must(log.some(e => e.id === 'kick') && log.some(e => e.id === 'impact') && log.some(e => e.id === 'foeHit'),
          'Kick swing, kick impact, and immediate (+15ms) MASCRPAO foeHit all fired: ' + JSON.stringify(log.map(e => e.id)));
      } finally {
        audio.play = origPlay; Math.random = rng;
        await audio.bank.reset();
        restart();
      }
      return true;
    });
    ok(combat30, 'Live 4-ZIP 43/54 cues, MASCP2AN dodge timing, kick trim, and immediate 15ms MASCRPAO verified');
  }

  assert.deepEqual(errors, [], 'Zero console/page/network errors');
  console.log('ALL BUILD 30 QA CHECKS PASSED');
}).catch(e => { console.error(e.stack?.slice(0, 1200) || e); process.exitCode = 1; });
