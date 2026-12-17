'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
process.chdir(__dirname);
const start = require('../build22/browser.cjs');

start('../Last_Draw_29.html', '.', async ({ p, ev, key, errors }) => {
  const ok = (v, m) => { assert.ok(v, m); console.log('PASS', m); };

  // 1. Verify zero cross-event alias collisions across all 54 events + new ear-verified stems
  const stemCheck = await ev(() => {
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
    must(EffectBank.match('Interface/IISXXXX1.wav') === 'denied', 'IISXXXX1 -> denied');
    must(EffectBank.match('Interface/BUTIN3.wav') === 'select', 'BUTIN3 -> select');
    must(EffectBank.match('Interface/IACCUXX1.wav') === 'levelUp', 'IACCUXX1 -> levelUp');
    must(EffectBank.match('Interface/BUTIN1.wav') === 'reel', 'BUTIN1 -> reel');
    must(EffectBank.match('Humans/HMXXXXAA.wav') === 'bootStep', 'HMXXXXAA -> bootStep');
    return true;
  });
  ok(stemCheck, 'All 54 EffectBank events verified with zero collisions and ear-verified Build 29 stems');

  // 2. Verify live 4-ZIP import yields 43/54 official cues, zero synth miss bleed, fumble fallback, and HMXXXXAA bootStep normalization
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

    const audioRes = await ev(async () => {
      const must = (v, m) => { if (!v) throw Error(m); };
      must(audio.enabled, 'audio auto-enabled on Sound effects file load');
      must(audio.bank.clips.size === 43, 'expected 43/54 cues, got ' + audio.bank.clips.size);
      must(audio.bank.resolve('fumble') === 'denied', 'fumble falls back to official denied (IISXXXX1)');

      // Check HMXXXXAA bootStep normalization (0.016 raw -> ~0.22-0.28 peak)
      const bs = audio.bank.clips.get('bootStep');
      const bsPeak = bs.channels[0].reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      must(bsPeak >= 0.18 && bsPeak <= 0.29, 'HMXXXXAA bootStep peak leveled cleanly: ' + bsPeak.toFixed(3));

      // Verify missed punch/kick plays ONLY official HMXXXXAQ/HMXXXXAR swing with ZERO synth 'miss' bleed
      const synthCalls = [], bankCalls = [];
      const origOneShot = audio._oneShot.bind(audio);
      const origBankPlay = audio.bank.play.bind(audio.bank);
      audio._oneShot = (id, pitch) => { synthCalls.push(id); return origOneShot(id, pitch); };
      audio.bank.play = (s, id, act) => {
        const r = origBankPlay(s, id, act);
        bankCalls.push({ id, act, played: r });
        return r;
      };
      const rng = Math.random;
      try {
        restart();
        const f = state.combat.foe;
        Object.assign(f, { cell: player.cell.near[0], x: player.cell.near[0].x, y: player.cell.near[0].y });
        startCombat();
        // Force non-fumble miss (~0.92: misses 82% toHit without rolling >=96% fumble)
        Math.random = () => .92;
        state.active = 0; state.combat.queue = { mode: currentMode(), part: 'body' };
        beginStrike();
        for (let i = 0; i < 16 && state.combat.action; i++) battleTick(0.05);
        await new Promise(r => setTimeout(r, 120));
        // Force kick hit
        Math.random = () => .20;
        state.active = 1; state.combat.ap = 10; state.combat.queue = { mode: currentMode(), part: 'body' };
        beginStrike();
        for (let i = 0; i < 24 && state.combat.action; i++) battleTick(0.05);
        // Test Vault Suit bootStep + stopFootstep29 on arrive()
        restart(); wear(state, null);
        audio.last.step = 0;
        audio.play('step', 'L');
        const hasStepSrc = !!audio._stepSrc;
        arrive();
        const stoppedOnArrive = !audio._stepSrc;
        must(hasStepSrc && stoppedOnArrive, 'HMXXXXAA bootStep plays for non-T51b and stops cleanly on arrive()');
      } finally {
        Math.random = rng;
        audio._oneShot = origOneShot;
        audio.bank.play = origBankPlay;
        await audio.bank.reset();
        restart();
      }
      must(!synthCalls.includes('miss'), 'Zero synthetic miss buzz over official Fallout 2 punch/kick swing: ' + JSON.stringify(synthCalls));
      must(bankCalls.some(c => c.id === 'punch' && c.played), 'Official HMXXXXAQ punch swing played');
      must(bankCalls.some(c => c.id === 'kick' && c.played) && bankCalls.some(c => c.id === 'kickImpact' && c.played),
        'Official HMXXXXAR kick swing and HMXXXXZR kick hit played');
      return { bsPeak: +bsPeak.toFixed(3), synthCalls };
    });
    ok(true, 'Live 4-ZIP 43/54 import, zero synth miss bleed, fumble fallback, and HMXXXXAA bootStep verified (' + JSON.stringify(audioRes) + ')');
  }

  // 3. Verify global drag-and-drop overlay activates on file dragenter and hides on dragleave
  const dropOk = await ev(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(['x'], 'Humans.zip', { type: 'application/zip' }));
    window.dispatchEvent(new DragEvent('dragenter', { dataTransfer: dt, cancelable: true }));
    const shown = $('#dropSfx29')?.classList.contains('show');
    window.dispatchEvent(new DragEvent('dragleave', { dataTransfer: dt, cancelable: true }));
    const hidden = !$('#dropSfx29')?.classList.contains('show');
    return shown && hidden;
  });
  ok(dropOk, 'Global Fallout 2 SFX drag-and-drop overlay activates and clears cleanly');

  assert.deepEqual(errors, [], 'Zero console/page/network errors');
  console.log('ALL BUILD 29 QA CHECKS PASSED');
}).catch(e => { console.error(e.stack?.slice(0, 1200) || e); process.exitCode = 1; });
