'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
process.chdir(__dirname);
fs.mkdirSync('proof', { recursive: true });
const start = require('../build22/browser.cjs');

start('../Last_Draw_32.html', 'proof', async ({ p, ev, key, snap, errors }) => {
  const ok = (v, m) => { assert.ok(v, m); console.log('PASS', m); };

  await p.setViewportSize({ width: 1600, height: 900 });
  await p.waitForTimeout(160);

  // 1. Verify Classic HUD unarmed Punch/Kick SVG icons inside #slot & capture proof screenshot
  const unarmedSlot = await ev(() => {
    restart();
    const punchSvg = !!$('#slotart svg');
    state.active = 1; renderSlot();
    const kickSvg = !!$('#slotart svg');
    state.active = 0; renderSlot();
    return { punchSvg, kickSvg, barHidden: getComputedStyle($('#ammoBar32')).display === 'none' };
  });
  ok(unarmedSlot.punchSvg && unarmedSlot.kickSvg && unarmedSlot.barHidden,
    'Unarmed #slot renders Fallout 2 Punch/Kick brass SVG icons and hides ammo bar');
  await snap('hud_unarmed');

  // 2. Verify 10mm Pistol vertical 12-segment ammo gauge & red Aimed crosshair + capture proof screenshot
  const pistolSlot = await ev(() => {
    restart(); equip(state, 'pistol', 0);
    state.rounds = 7; state.gunMode = 1; renderSlot();
    const bar = $('#ammoBar32');
    const lit = [...bar.children].filter(el => el.classList.contains('on')).length;
    const disp = getComputedStyle(bar).display;
    const aimed = $('#slot').classList.contains('aimed');
    state.rounds = 2; renderSlot();
    const critBar = bar.classList.contains('crit');
    state.rounds = 7; renderSlot();
    return { total: bar.children.length, lit, disp, aimed, critBar };
  });
  ok(pistolSlot.total === 12 && pistolSlot.lit === 7 && pistolSlot.disp === 'flex' && pistolSlot.aimed && pistolSlot.critBar,
    '10mm Pistol shows 12-segment vertical ammo bar (7/12 lit, crit red at <=2) and red Aimed crosshair');
  await snap('hud_pistol_ammo');

  // 3. Verify Classic HUD in combat: NO floating damage numbers (only NPC barks), NO golden spark streaks,
  //    NO live enemy HP spoiler on #round shutter, NO CRITICAL/CRIPPLED HUD pills, <=50%/<=25% HP odometer color bands
  const classicHud = await ev(() => {
    const must = (v, m) => { if (!v) throw Error(m); };
    restart(); startCombat();
    floats16 = [];
    spawnFloat16(state.combat.foe, '−12', 'info');
    spawnFloat16(player, 'SNEAK', 'heal');
    spawnFloat16(crew[0], 'Watch that scorpion.', 'bark');
    must(floats16.length === 1 && floats16[0].kind === 'bark', 'Classic HUD allows NPC barks only, suppresses combat floats');

    // Verify #round hides exact enemy HP
    const roundText = $('#round').textContent;
    must(!/Foe\s+\d+\s*HP/i.test(roundText) && /Round\s+1/i.test(roundText), '#round hides enemy HP spoiler: ' + roundText);

    // Verify CRITICAL & CRIPPLED HUD pills absent, HP odometer turns yellow <=50% and red <=25%
    state.hp = Math.floor(state.maxHP * .5);
    state.crippled = 'arm';
    renderVitalsCE16(); renderStatus16();
    must($('#hp').classList.contains('warn'), 'HP odometer yellow at <=50%');
    state.hp = Math.floor(state.maxHP * .25);
    renderVitalsCE16(); renderStatus16();
    must($('#hp').classList.contains('low'), 'HP odometer red at <=25%');
    const pills = [...document.querySelectorAll('#status16 .pill16')].map(el => el.textContent);
    must(!pills.some(t => /CRITICAL|CRIPPLED|OVERLOADED/i.test(t)), 'No non-Fallout-2 HUD pills: ' + JSON.stringify(pills));

    // Verify Esc -> Options toggle for Floating damage works cleanly
    window.classicHUD32 = false;
    spawnFloat16(state.combat.foe, '−9', 'info');
    must(floats16.length === 2, 'Opt-in floating damage toggle restores floats when desired');
    window.classicHUD32 = true; floats16 = [];

    // Verify paintCombat does not stroke golden spark bursts
    state.combat.bursts = [{ x: 400, y: 400, vx: 100, vy: -100, t: .1, light: true }];
    let strokes = 0; const origStroke = ctx.stroke;
    ctx.stroke = function () { strokes++; return origStroke.call(this); };
    try { paintCombat(); } finally { ctx.stroke = origStroke; }
    must(strokes === 0, 'Zero golden spark streaks drawn in paintCombat()');
    return true;
  });
  ok(classicHud, 'Classic Fallout 2 HUD verified (no combat floats, no sparks, hidden enemy HP, <=50%/<=25% HP colors, classic pills only)');
  await ev(() => { restart(); startCombat(); state.hp = Math.floor(state.maxHP * .45); renderVitalsCE16(); });
  await p.waitForTimeout(420);
  await snap('hud_combat_classic');

  // 4. Verify exact Fallout 2 combat math & traits (Finesse +30% DR bypassed on crit, Fast Shot ranged-only, JHP 2x/+25%DR vs AP 0.5x/-25%DR, crit prose)
  const mathOk = await ev(() => {
    const must = (v, m) => { if (!v) throw Error(m); };
    restart();
    // 4a. Fast Shot applies to ranged only (unarmed still has aimed punch/kick)
    state.traits = ['fastShot']; syncTraitsToProfile21();
    const gunM = mode18();
    const punchModes = Unarmed.modes('punch', state.profile);
    must(gunM.ap === 4 && !gunM.aimed, 'Fast Shot reduces 10mm pistol AP to 4 and disables aimed pistol');
    must(punchModes.some(m => m.aimed), 'Fast Shot does NOT disable aimed unarmed attacks (item.cc)');

    // 4b. Finesse adds +30% DR (ignored on armor-bypassing crit!)
    state.traits = ['finesse']; syncTraitsToProfile21();
    const baseMode = { id: 'punch', penetrating: false };
    const noBypassFinesse = applyAmmoAndTraitsDamage21(baseMode, 20, 1, false, state.profile); // (20-1)*(1-0.50)=10
    const bypassFinesse = applyAmmoAndTraitsDamage21(baseMode, 20, 1, true, state.profile);    // (20-0)*(1-0.20)=16
    state.traits = []; syncTraitsToProfile21();
    const noBypassNormal = applyAmmoAndTraitsDamage21(baseMode, 20, 1, false, state.profile);  // (20-1)*(1-0.20)=16
    must(noBypassFinesse < noBypassNormal && bypassFinesse === 16,
      'Finesse adds +30% DR (' + noBypassFinesse + ' vs ' + noBypassNormal + ') and armor-bypass crit ignores it (' + bypassFinesse + ')');

    // 4c. 10mm JHP (2x, +25% DR) vs 10mm AP (0.5x, -25% DR)
    must(AMMO21.ammo.dmgMult === 2 && AMMO21.ammo.drMod === 25 && AMMO21.ammoAP.dmgMult === 0.5 && AMMO21.ammoAP.drMod === -25,
      'PRO_ITEM 10mm JHP/AP exact multipliers');
    state.ammoType = 'ammo';
    const jhpDmg = applyAmmoAndTraitsDamage21({ id: 'pistol' }, 10, 1, false, state.profile); // 20-1=19, 45% DR -> 11
    state.ammoType = 'ammoAP';
    const apDmg = applyAmmoAndTraitsDamage21({ id: 'pistol' }, 10, 1, false, state.profile);  // 5-0=5, 0% DR -> 5
    must(jhpDmg === 11 && apDmg === 5, 'JHP=' + jhpDmg + ' AP=' + apDmg + ' vs Adult Radscorpion 1 DT / 20% DR');

    // 4d. Critical prose includes armor bypass and authentic blind/stun wording
    const log1 = formatCombatLog16(true, { kind: 'pistol', part: 'eyes', mode: mode18() }, { hit: true, damage: 24, critical: true, bypass: true }, 'blind', '');
    must(log1.includes('bypassed its armor') && log1.includes('blinding flash'), 'Authentic Fallout 2 critical prose: ' + log1);
    restart();
    return true;
  });
  ok(mathOk, 'Exact Fallout 2 combat math (Finesse +30% DR/bypass, ranged-only Fast Shot, PRO_ITEM JHP/AP, critical prose) verified');

  // 5. Verify live 4-ZIP import captures all 43 core cues + 4 extras32 sidecar WAVs (MASCRPZQ, MASCP2ZQ, HMXXXXAA, WIND2),
  //    IACCUXX1 menu open sound, WRH1XXX1 inventory unload/load sound, and alternating WIND1+WIND2 buffer
  const privDir = '/home/User/lastdraw-private/sfx-20261217';
  const privZips = ['Interface.zip', 'Humans.zip', 'Radscorpion.zip', 'Weapons.zip'];
  if (privZips.every(z => fs.existsSync(path.join(privDir, z)))) {
    await p.mouse.click(700, 450);
    await key('Escape');
    await p.waitForSelector('.choices');
    await p.locator('.choices button', { hasText: 'Sound effects' }).click();
    await p.waitForSelector('#fx-files', { state: 'attached' });
    await p.setInputFiles('#fx-files', privZips.map(z => path.join(privDir, z)));
    await p.waitForFunction(() => !audio.bank.busy && audio.bank.clips.size === 43 && audio.bank.extras32?.size === 4, null, { timeout: 15000 });
    await key('Escape');
    await key('Escape');

    const audio32 = await ev(async () => {
      const must = (v, m) => { if (!v) throw Error(m); };
      const ex = [...audio.bank.extras32.keys()].sort();
      must(audio.bank.clips.size === 43 && ex.join(',') === 'clawHit,idleHuman,stingHit,wind2',
        '43 core cues + 4 sidecar WAVs: ' + ex.join(','));
      const wb = buildWindBuffer32(audio.ctx);
      const w1Len = audio.bank.clips.get('windAmb').channels[0].length;
      must(wb.length > w1Len + 10000, 'Combined WIND1+WIND2 outdoor buffer built (' + wb.length + ' vs ' + w1Len + ')');

      // Check Action Drop-Down Bar plays IACCUXX1 ('levelUp') + Radscorpion hit plays MASCRPZQ/MASCP2ZQ
      const played = [], extrasPlayed = [];
      const origPlay = audio.play.bind(audio), origExtra = window.playExtra32;
      audio.play = (id, arg) => { played.push(id); return origPlay(id, arg); };
      window.playExtra32 = (id, g) => { extrasPlayed.push(id); return origExtra(id, g); };
      try {
        openYardMenu16('pump', 200, 200);
        closeYardMenu16();
        must(played.includes('levelUp'), 'Action Drop-Down Bar plays IACCUXX1 (game_mouse.cc L1836)');

        // Enemy sting hit plays MASCP2ZQ ('stingHit')
        restart(); startCombat();
        makeImpact({ kind: 'sting', wind: .25, span: .71, t: .25, reaction: 'hit1', pending: { hit: true, damage: 5, critical: false } });
        must(extrasPlayed.includes('stingHit'), 'Enemy sting hit plays MASCP2ZQ');
        makeImpact({ kind: 'claw', wind: .16, span: .62, t: .16, reaction: 'hit1', pending: { hit: true, damage: 4, critical: false } });
        must(extrasPlayed.includes('clawHit'), 'Enemy claw hit plays MASCRPZQ');
      } finally {
        audio.play = origPlay; window.playExtra32 = origExtra;
        await audio.bank.reset();
        restart();
      }
      return ex;
    });
    ok(true, 'All 43 core cues + 4 sidecar WAVs (clawHit, stingHit, idleHuman, wind2), IACCUXX1 menu, and WIND1+WIND2 verified: ' + JSON.stringify(audio32));
  }

  // 6. Verify Inventory pistol Unload (right-click Command mode -> hold 450ms -> Unload) plays 'reload18' (WRH1XXX1)
  await ev(() => { restart(); equip(state, 'pistol', 0); });
  await key('i');
  await p.waitForFunction(() => modal.open && modal.classList.contains('inventory'));
  await ev(() => {
    window._invCues32 = [];
    window._origPlay32 = audio.play.bind(audio);
    audio.play = (id, a) => { window._invCues32.push(id); return window._origPlay32(id, a); };
  });
  const handBox = await p.locator('[data-hand="0"]').boundingBox();
  await p.mouse.click(handBox.x + handBox.width / 2, handBox.y + handBox.height / 2, { button: 'right' });
  await p.mouse.move(handBox.x + handBox.width / 2, handBox.y + handBox.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(450);
  await p.mouse.up();
  await p.locator('.popup16 button', { hasText: 'Unload' }).click();
  const invReload = await ev(() => {
    audio.play = window._origPlay32;
    return { unloaded: state.rounds === 0, cues: window._invCues32 };
  });
  ok(invReload.unloaded && invReload.cues.includes('reload18'),
    'Inventory Unload empties pistol and plays WRH1XXX1 reload18: ' + JSON.stringify(invReload));
  await key('Escape');

  assert.deepEqual(errors, [], 'Zero console/page/network errors');
  console.log('ALL BUILD 32 QA CHECKS PASSED');
}).catch(e => { console.error(e.stack?.slice(0, 1400) || e); process.exitCode = 1; });
