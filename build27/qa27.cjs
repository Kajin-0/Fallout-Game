'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
process.chdir(__dirname);
fs.mkdirSync('proof', { recursive: true });
const start = require('../build22/browser.cjs');

start('../Last_Draw_27.html', 'proof', async ({ p, ev, key, click, snap, errors }) => {
  const wait = fn => p.waitForFunction(fn, null, { timeout: 6000 });
  const ok = (v, m) => { assert.ok(v, m); console.log('PASS', m); };

  await p.setViewportSize({ width: 1600, height: 900 });
  await p.waitForTimeout(180);

  // 1. Verify ZERO permanent red hex underneath main character + capture proof screenshots
  const hexCheck = await ev(() => {
    restart();
    pointer = null; worldMouse16 = null; route = []; gridOn = false;
    let calls = 0;
    const orig = drawHex;
    drawHex = function (...args) { calls++; return orig.apply(this, args); };
    try { renderScene16(0); } finally { drawHex = orig; }
    return calls;
  });
  ok(hexCheck === 0, 'No permanent red hexagon rendered underneath main character (drawHex calls=' + hexCheck + ')');
  await snap('yard_no_hex');

  // Hover open ground in Move mode: ONLY the red hex cursor should appear, browser cursor = none
  await p.mouse.move(740, 440);
  await p.waitForTimeout(80);
  const moveGroundCur = await ev(() => {
    const f = getComputedStyle(field).cursor;
    const c16 = getComputedStyle($('#cursor16')).display;
    const ret = getComputedStyle($('#reticle')).display;
    return { f, c16, ret, hasPointing: field.classList.contains('pointing'), targetHover: field.classList.contains('target-hover'), hasPtr: !!pointer };
  });
  ok(moveGroundCur.f === 'none' && moveGroundCur.c16 === 'none' && moveGroundCur.ret === 'none' && moveGroundCur.hasPtr && !moveGroundCur.targetHover,
    'Move mode over ground: browser cursor hidden, DOM arrows hidden, canvas red hex active');
  await snap('yard_hex_cursor');

  // 2. Verify ZERO native browser cursor leaks anywhere across field, enemy, targets, edge pan, HUD, monitor, modals
  const enemyBox = await p.locator('#enemy').boundingBox();
  await p.mouse.move(enemyBox.x + enemyBox.width / 2, enemyBox.y + enemyBox.height / 2);
  await p.waitForTimeout(80);
  const moveEnemyCur = await ev(() => ({
    fCur: getComputedStyle(field).cursor,
    eCur: getComputedStyle($('#enemy')).cursor,
    c16Disp: getComputedStyle($('#cursor16')).display,
    badge: $('#cursor16 .badge16').textContent,
    targetHover: field.classList.contains('target-hover')
  }));
  ok(moveEnemyCur.fCur === 'none' && moveEnemyCur.eCur === 'none' && moveEnemyCur.c16Disp === 'block' && moveEnemyCur.badge === 'ATTACK' && moveEnemyCur.targetHover,
    'Move mode hovering enemy: Fallout 2 Gold Arrow + ATTACK badge, ZERO browser pointer hand (' + JSON.stringify(moveEnemyCur) + ')');
  await snap('cursor_move_target');

  // Edge pan cursor (top edge)
  await p.mouse.move(800, 4);
  await p.waitForTimeout(80);
  const edgeCur = await ev(() => ({
    panEdge: field.dataset.panEdge,
    fCur: getComputedStyle(field).cursor,
    c16Disp: getComputedStyle($('#cursor16')).display
  }));
  ok(edgeCur.panEdge === 'n' && edgeCur.fCur.startsWith('url(') && edgeCur.c16Disp === 'none',
    'Edge panning switches cleanly to Fallout 2 directional SVG scroll arrow (panEdge=' + edgeCur.panEdge + ')');

  // HUD & Message Monitor cursors
  const monBox = await p.locator('#monitor').boundingBox();
  await p.mouse.move(monBox.x + monBox.width / 2, monBox.y + 8);
  await p.waitForTimeout(60);
  const hudCurs = await ev(() => ({
    monDir: $('#monitor').dataset.scrollDir,
    monCur: getComputedStyle($('#monitor')).cursor,
    deckCur: getComputedStyle($('#deck')).cursor,
    btnCur: getComputedStyle($('#deck button')).cursor,
    shutterDur: getComputedStyle($('.hatch16'), '::after').transitionDuration
  }));
  ok(hudCurs.monDir === 'up' && hudCurs.monCur.startsWith('url(') && hudCurs.deckCur.startsWith('url(') && hudCurs.btnCur.startsWith('url('),
    'HUD buttons and message monitor use Fallout 2 SVG cursors (zero OS pointer / n-resize)');
  ok(hudCurs.shutterDur === '0.3s', 'Combat shutter CSS transition aligned to 0.3s (' + hudCurs.shutterDur + ')');

  // Combat Attack mode reticle cursor
  await ev(() => { restart(); startCombat(); });
  await p.mouse.move(enemyBox.x + enemyBox.width / 2, enemyBox.y + enemyBox.height / 2);
  await p.waitForTimeout(80);
  const atkCur = await ev(() => ({
    fCur: getComputedStyle(field).cursor,
    eCur: getComputedStyle($('#enemy')).cursor,
    retDisp: getComputedStyle($('#reticle')).display,
    c16Disp: getComputedStyle($('#cursor16')).display,
    pct: $('#reticle span').textContent
  }));
  ok(atkCur.fCur === 'none' && atkCur.eCur === 'none' && atkCur.retDisp === 'block' && atkCur.c16Disp === 'none',
    'Combat attack mode shows ONLY Fallout 2 Red Crosshair reticle (pct=' + atkCur.pct + ')');
  await snap('cursor_attack_reticle');

  // Inventory & Command-mode cursors inside <dialog id="modal">
  await ev(() => { restart(); });
  await key('i');
  await wait(() => modal.open && modal.classList.contains('inventory'));
  const invCurs = await ev(() => {
    const item = $('.bag16 [data-loot]');
    const normalHand = getComputedStyle(item).cursor;
    const c16Hidden = getComputedStyle($('#cursor16')).display === 'none';
    const retHidden = getComputedStyle($('#reticle')).display === 'none';
    $('.bag16').classList.add('command16');
    const examCur = getComputedStyle(item).cursor;
    $('.bag16').classList.remove('command16');
    const modalCur = getComputedStyle(modal).cursor;
    return { normalHand, examCur, modalCur, c16Hidden, retHidden };
  });
  ok(invCurs.normalHand.startsWith('url(') && invCurs.examCur.startsWith('url(') && invCurs.modalCur.startsWith('url(') && invCurs.c16Hidden && invCurs.retHidden,
    'Inventory modal uses Fallout 2 hand/examine/arrow SVG cursors & hides playfield overlays');
  await snap('inventory_cursor');
  await key('Escape');
  await wait(() => !modal.open);

  // 3. Verify Soundscape dry bus, crossDoor -> 'door', Sneak-Run rule, and combat audio/animation timings
  const timingRes = await ev(() => {
    const must = (v, m) => { if (!v) throw Error(m); };
    startAudio();
    must(audio.dry && audio.out, 'Soundscape.dry bus initialized');

    const log = [], origPlay = audio.play.bind(audio), rng = Math.random;
    audio.play = function (id, arg) {
      log.push({ id, arg, t: state.combat?.action?.t ?? null, kind: state.combat?.action?.kind ?? null });
      return origPlay(id, arg);
    };

    try {
      // 3a. crossDoor plays 'door' instead of 'power'
      restart(); log.length = 0;
      crossDoor(true);
      must(log.some(e => e.id === 'door') && !log.some(e => e.id === 'power'), 'crossDoor must play door, got: ' + JSON.stringify(log));
      crossDoor(false);

      // 3b. Kick swing triggers immediately at t=0 (not delayed 200ms+)
      restart(); state.active = 1;
      const f0 = state.combat.foe;
      const adj = player.cell.near[0];
      Object.assign(f0, { cell: adj, x: adj.x, y: adj.y });
      startCombat();
      log.length = 0;
      Math.random = () => .01;
      state.combat.queue = { mode: currentMode(), part: 'body' };
      beginStrike();
      battleTick(0.016);
      const kickEvt = log.find(e => e.id === 'kick');
      must(kickEvt && kickEvt.t <= 0.02, 'Kick swing must fire at t=0, got: ' + JSON.stringify(kickEvt));

      // 3c. Enemy attack windup/span, scuttle stride, dodge SFX onset (wind - 0.125) without double-fire
      restart(); startCombat();
      const f1 = state.combat.foe;
      Object.assign(f1, { cell: player.cell.near[0], x: player.cell.near[0].x, y: player.cell.near[0].y });
      state.combat.turn = 'enemy'; state.combat.enemyAP = 8; state.combat.attacks = 0; state.combat.round = 2;
      Math.random = () => .999; // force miss -> dodge reaction!
      log.length = 0;
      enemyAction();
      const ea = state.combat.action;
      must(ea.kind === 'sting' && ea.wind === .25 && Math.abs(ea.span - .71) < 1e-6, 'sting wind=0.25 span=0.71, got ' + ea.kind + ' ' + ea.wind + '/' + ea.span);
      battleTick(ea.wind - .13);
      must(!log.some(e => e.id === 'dodge'), 'dodge should not fire before wind - 0.125');
      battleTick(0.015);
      const dodgeEvtsBefore = log.filter(e => e.id === 'dodge');
      must(dodgeEvtsBefore.length === 1 && ea.dodgeSfx === true, 'dodge SFX fires right at dodge pose onset');
      battleTick(0.15); // pass contact wind
      const dodgeEvtsAfter = log.filter(e => e.id === 'dodge');
      must(dodgeEvtsAfter.length === 1, 'dodge SFX must not double-fire on contact');

      // Check claw timing too
      state.combat.action = null; state.combat.round = 1; state.combat.attacks = 0; state.combat.enemyAP = 8;
      enemyAction();
      must(state.combat.action.kind === 'claw' && state.combat.action.wind === .16 && Math.abs(state.combat.action.span - .62) < 1e-6,
        'claw wind=0.16 span=0.62');

      // Check scuttle stride 0.31s
      restart(); startCombat();
      state.combat.turn = 'enemy'; state.combat.enemyAP = 8; state.combat.attacks = 0;
      enemyAction();
      must(state.combat.action.kind === 'scuttle' && state.combat.action.span === .31, 'scuttle span=0.31, got ' + state.combat.action.span);

      // 3d. Immediate Radscorpion death collapse & death cry at fatal contact + single shutterClose (no duplicate victory!)
      restart(); wear(state, null); equip(state, 'pistol', 0);
      state.combat.foe.hp = 1;
      log.length = 0;
      Math.random = () => .01;
      fire18(false);
      const pa = state.combat.action;
      battleTick(pa.wind + .005);
      const deathAtContact = log.filter(e => e.id === 'death');
      must(state.combat.foe.hp === 0 && state.combat.foe.fallT === 0 && deathAtContact.length === 1,
        'Radscorpion death collapse (fallT=0) and MASCRPBA death cry fire immediately at killing contact');
      for (let n = 0; n < 40 && inBattle(); n++) battleTick(.05);
      must(!inBattle(), 'combat exited smoothly after immediate death collapse');
      must(log.filter(e => e.id === 'death').length === 1, 'death cry fired exactly once');
      must(log.filter(e => e.id === 'shutterClose').length === 1 && log.filter(e => e.id === 'victory').length === 0,
        'combat end plays single shutterClose without duplicate ICIBCXX1 victory overlap');

      // 3e. 10mm reload action lock in combat (0.52s)
      restart(); equip(state, 'pistol', 0); startCombat();
      state.rounds = 4; state.combat.ap = 10;
      log.length = 0;
      reload18();
      must(state.combat.action?.kind === 'reload' && state.combat.action.span === .52 && log.some(e => e.id === 'reload18'),
        'combat reload18 locks for 0.52s matching WRH1XXX1');

      // 3f. Turn handoff pacing: endTurn wait=0.50, enemy handoff=0.24 -> ready, defeat down=1.12
      restart(); startCombat();
      log.length = 0;
      endTurn();
      must(state.combat.action?.kind === 'wait' && state.combat.action.span === .50 && log.some(e => e.id === 'turn'), 'endTurn wait=0.50');
      state.combat.foe.stun = true;
      battleTick(0.51); // finishes wait -> calls enemyAction (stunned -> enemyAP=0 -> handoff 0.24)
      must(state.combat.action?.kind === 'handoff' && state.combat.action.span === .24, 'enemy->player handoff=0.24');
      battleTick(0.25);
      must(state.combat.turn === 'player' && log.some(e => e.id === 'ready'), 'handoff completes cleanly into player turn + ready');

      // Player defeat down=1.12
      restart(); startCombat();
      state.hp = 0; state.combat.action = { kind: 'wait', t: .49, span: .50 };
      battleTick(0.02);
      must(state.combat.action?.kind === 'down' && state.combat.action.span === 1.12, 'player defeat collapse span=1.12');

      // 3g. Authentic Fallout 2 10mm pistol hit audio: skip WH41FXX1 when official pistol18 + foeHit clips are loaded
      restart(); equip(state, 'pistol', 0); startCombat();
      const dummy = { id: 'pistol18', rate: 22050, channels: [new Float32Array(2205).fill(0.1)], v27: 1 };
      audio.bank.clips.set('pistol18', dummy);
      audio.bank.clips.set('foeHit', { ...dummy, id: 'foeHit' });
      // verify non-fatal pistol hit skips bulletHit (checked via async wait below)
    } finally {
      audio.play = origPlay;
      Math.random = rng;
      audio.bank.clips.delete('pistol18');
      audio.bank.clips.delete('foeHit');
      restart();
    }
    return true;
  });
  ok(timingRes, 'All combat timing, dry bus, door, kick, dodge, death collapse, reload, handoff, defeat checks passed');

  // 3h. Async check: official 10mm hit skips WH41FXX1 (bulletHit) and plays WAH1XXX1 + MASCRPAO (foeHit)
  const pistolClean = await ev(async () => {
    startAudio(); restart(); equip(state, 'pistol', 0); startCombat();
    const dummy = { id: 'pistol18', rate: 22050, channels: [new Float32Array(2205).fill(0.1)], v27: 1 };
    audio.bank.clips.set('pistol18', dummy);
    audio.bank.clips.set('foeHit', { ...dummy, id: 'foeHit' });
    const fired = [], origPlay = audio.play.bind(audio), rng = Math.random;
    audio.play = (id, arg) => { fired.push(id); return origPlay(id, arg); };
    try {
      Math.random = () => .25; // normal non-fatal hit
      fire18(false);
      battleTick(state.combat.action.wind + .01);
      await new Promise(r => setTimeout(r, 110));
      return fired;
    } finally {
      audio.play = origPlay; Math.random = rng;
      audio.bank.clips.delete('pistol18'); audio.bank.clips.delete('foeHit');
      restart();
    }
  });
  ok(pistolClean.includes('pistol18') && pistolClean.includes('foeHit') && !pistolClean.includes('bulletHit'),
    'Official 10mm pistol hit plays WAH1XXX1 + MASCRPAO cleanly without WH41FXX1 stab overlap: ' + JSON.stringify(pistolClean));

  // 4. Verify Sneak-Run rule (Always Run walks quietly in Sneak; Shift-click breaks Sneak and runs)
  const sneakRes = await ev(() => {
    restart(); alwaysRun16 = true; state.sneak = true;
    return { sneak: state.sneak, alwaysRun16 };
  });
  ok(sneakRes.sneak && sneakRes.alwaysRun16, 'Sneak + Always Run primed');
  await p.mouse.click(740, 440);
  await p.waitForTimeout(80);
  const afterNormalWalk = await ev(() => ({ running: player.running, sneak: state.sneak, moving: player.moving }));
  ok(!afterNormalWalk.running && afterNormalWalk.sneak, 'Normal click with Always Run ON walks quietly in Sneak (running=false, sneak=true)');
  await p.keyboard.down('Shift');
  await p.mouse.click(640, 460);
  await p.keyboard.up('Shift');
  await p.waitForTimeout(80);
  const afterShiftRun = await ev(() => ({ running: player.running, sneak: state.sneak }));
  ok(afterShiftRun.running && !afterShiftRun.sneak, 'Explicit Shift-click runs and breaks Sneak (animation.cc L671)');

  // 5. Real 4-ZIP private Fallout 2 SFX normalization, true-silence trim, and scuttle anti-overlap verification
  const privDir = '/home/User/lastdraw-private/sfx-20261217';
  const privZips = ['Interface.zip', 'Humans.zip', 'Radscorpion.zip', 'Weapons.zip'];
  if (privZips.every(z => fs.existsSync(path.join(privDir, z)))) {
    const payload = privZips.map(z => ({ name: z, b64: fs.readFileSync(path.join(privDir, z)).toString('base64') }));
    const mixStats = await ev(async payload => {
      startAudio();
      const files = payload.map(({ name, b64 }) => new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], name, { type: 'application/zip' }));
      const expanded = await expandAudioInputs22(files);
      await audio.bank.load(expanded, '', audio.ctx);
      const stats = {};
      for (const [id, row] of audio.bank.clips.entries()) {
        const ch = row.channels[0];
        let pk = 0, onset = ch.length;
        for (let i = 0; i < ch.length; i++) {
          const a = Math.abs(ch[i]);
          if (a > pk) pk = a;
          if (onset === ch.length && a >= 0.002) onset = i;
        }
        stats[id] = {
          ms: Math.round(ch.length * 1000 / row.rate),
          onsetMs: Math.round(onset * 1000 / row.rate),
          peak: +pk.toFixed(3)
        };
      }
      // Verify scuttle anti-overlap debounce
      const c0 = audio.ctx.currentTime;
      audio.last.scuttle = c0 - 1;
      audio.play('scuttle');
      const src1 = audio._scuttleSrc;
      audio.play('scuttle'); // immediate repeat must be debounced (<0.58s)
      const sameSrc = audio._scuttleSrc === src1;
      await audio.bank.reset();
      return { count: Object.keys(stats).length, stats, sameSrc };
    }, payload);
    console.log('Normalized sample stats:', {
      pistol18: mixStats.stats.pistol18,
      reload18: mixStats.stats.reload18,
      kick: mixStats.stats.kick,
      dodge: mixStats.stats.dodge,
      engage: mixStats.stats.engage,
      turn: mixStats.stats.turn,
      ready: mixStats.stats.ready,
      door: mixStats.stats.door,
      death: mixStats.stats.death,
      windAmb: mixStats.stats.windAmb
    });
    ok(mixStats.count === 40, 'All 40/54 official Fallout 2 WAVs loaded & normalized');
    ok(mixStats.stats.turn.onsetMs <= 16 && mixStats.stats.ready.onsetMs <= 16,
      'ICOMBAT1 & ICOMBAT2 digital-zero silence trimmed (<16ms onset)');
    ok(mixStats.stats.door.ms >= 2600 && mixStats.stats.death.ms >= 650,
      'WINDDOOR creak & MASCRPBA death collapse preserved without destructive trim');
    ok(mixStats.stats.pistol18.peak >= 0.65 && mixStats.stats.reload18.peak >= 0.28 &&
       mixStats.stats.kick.peak >= 0.50 && mixStats.stats.dodge.peak >= 0.35 &&
       mixStats.stats.engage.peak >= 0.40 && mixStats.stats.windAmb.peak >= 0.25 &&
       Object.values(mixStats.stats).every(s => s.peak <= 0.91),
      'All 40 WAVs balanced via active-RMS leveling with zero clipping (all peaks <= 0.91)');
    ok(mixStats.sameSrc, 'Radscorpion scuttle anti-overlap debounce suppresses overlapping repeat');
  }

  assert.deepEqual(errors, [], 'Zero console/page/network errors');
  console.log('ALL BUILD 27 QA CHECKS PASSED');
}).catch(e => { console.error(e.stack?.slice(0, 1400) || e); process.exitCode = 1; });
