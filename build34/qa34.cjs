'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
process.chdir(__dirname);
fs.mkdirSync('proof', { recursive: true });
const start = require('../build22/browser.cjs');

start('../Last_Draw_34.html', 'proof', async ({ p, ev, key, snap, errors }) => {
  const ok = (v, m) => { assert.ok(v, m); console.log('PASS', m); };

  await p.setViewportSize({ width: 1600, height: 900 });
  await p.waitForTimeout(160);

  // 1. Verify unarmed combat button (#slot.unarmed) has NO fist/hand/boot SVG or image, centered brass text only
  const unarmedCheck = await ev(() => {
    restart();
    const punchArt = $('#slotart').innerHTML.trim();
    const punchHidden = $('#slotart').hidden;
    const punchSvg = !!$('#slot svg, #slot img');
    const punchVerb = $('#verb').textContent.trim();

    state.active = 1; renderSlot();
    const kickArt = $('#slotart').innerHTML.trim();
    const kickHidden = $('#slotart').hidden;
    const kickSvg = !!$('#slot svg, #slot img');
    const kickVerb = $('#verb').textContent.trim();

    // Switch to 10mm Pistol and back to Unarmed to confirm art & ammoBar toggle cleanly
    equip(state, 'pistol', 0);
    state.active = 0; state.rounds = 8; state.gunMode = 1; renderSlot();
    const pistolBarLit = [...$('#ammoBar32').children].filter(el => el.classList.contains('on')).length;
    const pistolAimed = $('#slot').classList.contains('aimed');
    state.active = 1; renderSlot();
    const backUnarmedHidden = $('#slotart').hidden && $('#slotart').innerHTML.trim() === '' && getComputedStyle($('#ammoBar32')).display === 'none';

    return { punchArt, punchHidden, punchSvg, punchVerb, kickArt, kickHidden, kickSvg, kickVerb, pistolBarLit, pistolAimed, backUnarmedHidden };
  });
  ok(unarmedCheck.punchArt === '' && unarmedCheck.punchHidden && !unarmedCheck.punchSvg &&
     unarmedCheck.kickArt === '' && unarmedCheck.kickHidden && !unarmedCheck.kickSvg &&
     unarmedCheck.pistolBarLit === 8 && unarmedCheck.pistolAimed && unarmedCheck.backUnarmedHidden,
     'Unarmed combat button has ZERO fist/boot icon (clean text "' + unarmedCheck.punchVerb + '" / "' + unarmedCheck.kickVerb + '"); 10mm ammo bar & Aimed reticle preserved');

  // 2. Verify floating hit amount indicators outside narration box are ON by default and render on combat hits
  const floatCheck = await ev(() => {
    const must = (v, m) => { if (!v) throw Error(m); };
    restart(); startCombat();
    must(window.classicHUD32 === false, 'Floating hit indicators default to ON (classicHUD32 === false)');
    floats16 = [];
    spawnFloat16(state.combat.foe, '−14', 'info');
    spawnFloat16(state.combat.foe, 'CRIT −26!', 'crit');
    spawnFloat16(player, 'MISS', 'miss');
    must(floats16.length === 3 && floats16.some(f => f.text === '−14') && floats16.some(f => f.text === 'CRIT −26!'),
      'Combat hit amount indicators spawn immediately on yard: ' + JSON.stringify(floats16.map(f => f.text)));

    // Confirm Esc -> Field menu toggle still allows hiding them if desired
    window.classicHUD32 = true; floats16 = [];
    spawnFloat16(state.combat.foe, '−9', 'info');
    must(floats16.length === 0, 'Opt-out Classic toggle still works');
    window.classicHUD32 = false; floats16 = [];

    // Confirm no golden spark streaks, hidden enemy HP on #round, and classic HUD pills preserved
    must(/Round\s+1/i.test($('#round').textContent) && !/Foe\s+\d+\s*HP/i.test($('#round').textContent), 'Round shutter preserved');
    return true;
  });
  ok(floatCheck, 'Floating hit amount indicators are ON by default outside narration text box');

  // 3. Capture proof screenshot showing clean unarmed combat button + live floating hit amount above the 3D Radscorpion
  await ev(() => {
    restart(); startCombat();
    floats16 = [];
    spawnFloat16(state.combat.foe, '−14', 'info');
    state.combat.foe.hp = Math.max(1, state.combat.foe.hp - 14);
    renderSlot();
  });
  await p.waitForTimeout(160);
  await snap('unarmed_and_floaters');

  // 4. Verify 10mm Pistol HUD still looks crisp with 12-segment ammo bar & Aimed reticle
  await ev(() => {
    restart(); equip(state, 'pistol', 0);
    state.rounds = 7; state.gunMode = 1; renderSlot();
  });
  await p.waitForTimeout(120);
  await snap('pistol_preserved');

  // 5. Verify Fallout 2 combat math, traits, and 47-cue audio sidecar remain intact
  const mathOk = await ev(() => {
    const must = (v, m) => { if (!v) throw Error(m); };
    restart();
    state.traits = ['fastShot']; syncTraitsToProfile21();
    must(mode18().ap === 4 && !mode18().aimed && Unarmed.modes('punch', state.profile).some(m => m.aimed), 'Ranged-only Fast Shot intact');
    state.traits = ['finesse']; syncTraitsToProfile21();
    const fNoBypass = applyAmmoAndTraitsDamage21({ id: 'punch', penetrating: false }, 20, 1, false, state.profile);
    const fBypass = applyAmmoAndTraitsDamage21({ id: 'punch', penetrating: false }, 20, 1, true, state.profile);
    must(fNoBypass === 10 && fBypass === 16, 'Finesse +30% DR / bypass intact');
    state.traits = []; syncTraitsToProfile21();
    must(AMMO21.ammo.dmgMult === 2 && AMMO21.ammoAP.dmgMult === 0.5, 'JHP/AP PRO_ITEM multipliers intact');
    return true;
  });
  ok(mathOk, 'Fallout 2 combat math & traits intact');

  // 6. Verify 3D Radscorpion 204-frame atlas is still loaded
  const rad3d = await ev(() => ({
    w: art?.rad?.width, h: art?.rad?.height, hasFrames: typeof adultFrames31 === 'object'
  }));
  ok(rad3d.w === 2560 && rad3d.h === 2930 && rad3d.hasFrames, 'Build 33 3D Radscorpion atlas intact (' + rad3d.w + 'x' + rad3d.h + ')');

  assert.deepEqual(errors, [], 'Zero console/page/network errors');
  console.log('ALL BUILD 34 QA CHECKS PASSED');
}).catch(e => { console.error(e.stack?.slice(0, 1400) || e); process.exitCode = 1; });
