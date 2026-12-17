'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const hash = b => require('crypto').createHash('sha256').update(b).digest('hex');
process.chdir(__dirname);

const file = 'Last_Draw_20.html', out = 'proof';
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(file, 'utf8');
const log = { file: path.resolve(file), bytes: Buffer.byteLength(html), sha256: hash(html), checks: [], rolls: [] };
const check = (v, msg) => { assert.ok(v, msg); log.checks.push(msg); console.log('PASS', msg); };
const nap = ms => new Promise(r => setTimeout(r, ms));
const start = require('../lastdraw-19/src/browser.cjs');
const prior = require('../lastdraw-19/src/prior.cjs');

async function run() {
  // 1. Verify all script blocks parse cleanly & Build 19 embedded assets survived untouched.
  {
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
    for (const [i, s] of scripts.entries()) new Function(s);
    const readFrames = v => {
      const f = v === 20 ? 'Last_Draw_20.html' : '../lastdraw-' + v + '/Last_Draw_' + v + '.html';
      const line = fs.readFileSync(f, 'utf8').split('\n').find(l => l.startsWith('<script>const lastDrawFrames='));
      return JSON.parse(line.slice(line.indexOf('{'), -1));
    };
    const b19 = readFrames(19), b20 = readFrames(20);
    assert.deepEqual(Object.keys(b20).sort(), Object.keys(b19).sort());
    for (const k of Object.keys(b19)) assert.equal(b20[k], b19[k], 'frame bank ' + k);
    check(true, 'All ' + scripts.length + ' script blocks parse cleanly and all Build 19 frame banks are preserved byte-for-byte');
  }

  await start(file, out, async ({ p, ev, key, click, loc, point, snap, drag, errors }) => {
    const pack = '.inv-pack', armor = '.inv-armor', h0 = '[data-hand="0"]', h1 = '[data-hand="1"]', done = '.inv-done';
    const bag = k => pack + ' [data-loot="' + k + '"]';
    const wait = f => p.waitForFunction(f, null, { timeout: 6500 });
    const quiet = () => wait(() => !gate18 && !modal.open);
    const fresh = () => ev(() => restart());
    const ok = async (f, msg) => check(await ev(f), msg);
    const right = q => click(q, { button: 'right' });
    const inventory = async () => { await key('i'); await wait(() => modal.open && pack18 !== null); };
    async function hold(q, label) {
      const src = await point(q); await p.mouse.move(...src); await p.mouse.down();
      const cmd = p.locator('.popup16 button').getByText(label, { exact: true });
      await cmd.waitFor(); await p.mouse.move(...await point(cmd), { steps: 4 }); await p.mouse.up();
    }

    // Hook Build 18 audio & pistol flash capture after boot.
    await ev(() => {
      window.cues18 = []; const play = audio.play.bind(audio);
      audio.play = (id, ...args) => { if (['draw18', 'reload18', 'pistol18'].includes(id)) cues18.push(id); return play(id, ...args); };
      window.events18 = [];
      const effect = flash18;
      flash18 = function (a) {
        effect(a);
        if (!a || a.kind !== 'pistol' || !a.contact || a.recorded) return;
        a.recorded = true;
        const pt = flashPoint18(a), d = heading(player.dir, player.row), rgb = Array.from(ctx.getImageData(...pt, 1, 1).data);
        events18.push({
          skin: playerSkin(), row: d, high: a.high, at: a.t, pose: pose18(player, state.combat, 0), pt, rgb,
          ap: state.combat.ap, rounds: state.rounds, hit: a.result.hit, damage: a.result.damage
        });
        const cv = document.createElement('canvas'); cv.width = 890; cv.height = 500; const g = cv.getContext('2d');
        const bx = Math.round(player.x) - 230, by = Math.round(player.y) - 367;
        for (const im of [document.getElementById('plate'), ctx.canvas]) g.drawImage(im, bx, by, 890, 500, 0, 0, 890, 500);
        window.effect18 = cv.toDataURL('image/png').split(',')[1];
      };
    });

    // === A. Build 18 Core Inventory, AC Ticker Gate & 10mm Pistol Combat ===
    await ok(() => state.ac === 35 && state.rounds === 12 && state.bag.ammo === 24 && state.armor === 'power' && handAction(state) === 'punch', 'Offline boot and starting loadout');
    await snap('yard'); await click('#pack'); await snap('pack');
    await click(bag('jacket')); await click(armor); await click(bag('pistol')); await click(h1);
    await ok(() => state.armor === 'power' && state.active === 0 && state.hands.every(x => !x) && !$('.commands16 button'), 'Plain clicks cannot equip, change hands or reveal equip buttons');
    const row = await ev(() => $('.inv-portrait canvas').dataset.row);
    await wait('document.querySelector(".inv-portrait canvas").dataset.row!=="' + row + '"');
    check(true, 'Portrait rotates while gameplay is paused');
    await right(bag('pistol')); await hold(bag('pistol'), 'Examine');
    await ok(() => $('.inv-display').textContent.includes('10mm pistol') && !$('.inv-display button') && $('.bag16.command16'), 'Command cursor, hold and Examine');
    await hold(bag('pistol'), 'Unload');
    await ok(() => !state.rounds && state.bag.ammo === 36, 'Unload preserves every round');
    await right(bag('ammo')); await drag(bag('ammo'), bag('pistol'));
    await ok(() => state.rounds === 12 && state.bag.ammo === 24, 'Ammo dropped on bag pistol');
    await drag(bag('combat'), armor); await drag(bag('leather'), armor); await drag(bag('jacket'), armor);
    await ok(() => state.armor === 'jacket' && state.ac === 18 && state.profile.strength === 5 && loose16(state, 'combat') === 1 && loose16(state, 'leather') === 1 && loose16(state, 'power') === 1 && $('.inv-portrait canvas').dataset.skin === 'Jacket' && +$('#ac').textContent === 35, 'Displaced armor returned, live ST and AC, frozen HUD');
    await drag(bag('power'), armor); await drag(bag('pistol'), h1); await key('Escape');
    await ok(() => !modal.open && !gate18 && !cues18.length && handAction(state) === 'punch' && state.hands[1] === 'pistol', 'Escape with no net AC or active change has no gate or draw');
    await key('b'); await ok(() => gate18?.gear === 1 && state.active === 1, 'B draws active pistol');
    await key('b'); await quiet(); await inventory();
    await drag(bag('radio'), h0); await drag(h1, h0);
    await ok(() => state.active === 1 && state.hands.join() === 'pistol,radio' && loose16(state, 'radio') === 0, 'Hand swap preserves active index and radio');
    await drag(h1, pack); await drag(bag('shot'), h1);
    await click('.quantity button:text-is("Done")');
    await ok(() => amount16(state, 1) === 1 && loose16(state, 'shot') === 1, 'Partial medical stack');
    await drag(bag('shot'), h1); await drag(h1, pack); await click('.quantity button:text-is("Cancel")');
    await ok(() => amount16(state, 1) === 2 && loose16(state, 'shot') === 0, 'Restack and cancel partial return');
    await drag(h1, '.inv-portrait');
    await ok(() => state.hp === 90 && state.bag.shot === 1 && amount16(state, 1) === 1, 'Use on portrait consumes exactly one');
    await drag(h1, pack); await drag(h0, pack); await key('i');
    await ok(() => gate18?.gear === -1 && handAction(state) === 'kick', 'I closes and holsters to kick');
    await quiet(); await key('u'); await inventory();
    await ok(() => state.combat.ap === 6 && state.combat.turn === 'player', 'Combat INV spends 4 AP once');
    await drag(armor, pack);
    await ok(() => state.ac === 10 && +$('#ac').textContent === 35 && $('.inv-display').innerText.includes('10') && state.combat.ap === 6, 'Pack changes leave outside AC and AP alone');
    await snap('live-stats');

    async function ticker(from, to, exit, interrupt) {
      await ev(() => {
        window.trace18 = { v: [+$('#ac').textContent], times: [0], before: state.combat.ap };
        const q = trace18;
        const close = () => { q.start = performance.now(); };
        const obs = new MutationObserver(() => {
          if (!q.start) close();
          const n = +$('#ac').textContent;
          if (n !== q.v.at(-1)) {
            q.v.push(n); q.times.push(Math.round(performance.now() - q.start));
            if (gate18 && (state.combat.ap !== q.before || state.combat.turn !== 'player' || state.combat.action)) q.leak = true;
          }
        });
        obs.observe($('#ac'), { subtree: true, childList: true });
        window.endTrace = () => { obs.disconnect(); return q; };
        modal.addEventListener('beforetoggle', e => { if (e.newState === 'closed') close(); }, { once: true });
      });
      await exit();
      await ok(() => !!gate18 && !modal.open && !canManage(), 'Ticker blocks gameplay ' + from + ' to ' + to);
      if (interrupt) { await key('i'); await key('b'); await key('Space'); await key('Escape'); await ev(() => window.dispatchEvent(new Event('blur'))); }
      await quiet();
      const t = await ev(() => endTrace()); log.rolls.push(t);
      console.log('Displayed', t.v.join(','), t.times.join(','), t.times.at(-1) + ' ms');
      assert.deepEqual(t.v, Array.from({ length: 26 }, (_, i) => from + Math.sign(to - from) * i));
      check(!t.leak && t.times.at(-1) >= 300 && t.times.at(-1) <= 550, 'All 25 visible AC steps and bounded time ' + from + ' -> ' + to);
    }
    await ticker(35, 10, () => click(done), true);
    await key('b'); await ok(() => state.active === 0 && state.combat.ap === 6 && canManage(), 'Immediate input, no exit spam, no turn leak');
    await inventory(); await drag(bag('power'), armor); await ticker(10, 35, () => key('Escape'));
    await key('i'); await ok(() => !modal.open && state.combat.ap === 2, 'Insufficient AP blocks re-entry');
    await key('Space'); await ok(() => state.combat.guard === 2 && +$('#ac').textContent === 37, 'Remaining AP becomes guard');
    await wait(() => state.combat.turn === 'player');
    await ok(() => !state.combat.guard && state.combat.ap === 10 && +$('#ac').textContent === 35, 'Next round clears guard');
    await ev(() => { state.combat.ap = 4; renderVitals(); });
    await inventory(); await drag(armor, pack); await key('i');
    await ok(() => gate18 && state.combat.ap === 0 && state.combat.turn === 'player' && !state.combat.action, 'AP zero waits for inventory exit and AC');
    await wait(() => state.combat.turn === 'enemy');
    await ok(() => !gate18 && +$('#ac').textContent === 10 && state.combat.guard === 0, 'Enemy resumes after last point');
    await fresh(); await inventory(); await drag(armor, pack, false);
    await ev(() => window.dispatchEvent(new Event('blur'))); await p.mouse.up();
    await ok(() => state.armor === 'power' && !$('.ghost16'), 'Focus loss cancels drag');
    await drag(armor, pack); await key('i'); await fresh(); await nap(480);
    await ok(() => !gate18 && !pack18 && +$('#ac').textContent === 35 && canManage(), 'Restart cancels old ticker');

    await inventory(); await drag(bag('pistol'), h0); await snap('armed-pack'); await click(done); await quiet();
    await snap('armed-yard'); await key('a'); await snap('armed-hud');
    await ev(() => { window.oldRand = Math.random; Math.random = () => .32; });
    await click('#enemy'); await wait(() => !state.combat.action);
    const writeFX = async name => fs.writeFileSync(out + '/' + name + '.png', Buffer.from(await ev(() => window.effect18), 'base64'));
    await writeFX('low');
    await ok(() => state.rounds === 11 && state.combat.ap === 5 && state.combat.foe.hp < 36 && events18[0].at === .16 && events18[0].pose === 330 && $('#event').textContent.includes('shoot Radscorpion'), 'Real enemy click, low fire, AP, ammo, damage at 160 ms, and Fallout 2 gun prose');
    await key('r'); await ok(() => state.rounds === 12 && state.bag.ammo === 23 && state.combat.ap === 3, 'R reloads for 2 AP');
    await key('u'); await key('r'); await ok(() => state.rounds === 12 && state.combat.ap === 3 && !state.combat.action, 'Insufficient fire AP and full magazine reject cleanly');
    await key('Space'); await wait(() => state.combat.turn === 'player');
    await right('#slot'); await click('#enemy'); await click('[data-part=tail]'); await wait(() => !state.combat.action);
    await writeFX('high');
    await ok(() => events18[1].at === .24 && events18[1].pose === 328 && state.rounds === 11 && state.combat.ap === 4 && cues18.filter(k => k === 'pistol18').length === 2, 'Aimed raised tail, 240 ms high event and one sound per shot');
    await key('d'); await click('#slot');
    await ok(() => state.rounds === 12 && state.bag.ammo === 22 && state.combat.ap === 2 && state.gunMode === 0, 'Reload via panel and D');
    await ev(() => restoreDuel()); await ok(() => state.rounds === 12 && state.bag.ammo === 24 && state.hands[0] === 'pistol' && state.combat.ap === 10, 'Retry restores ammo and hands');
    await fresh(); await inventory(); await drag(armor, pack); await drag(bag('pistol'), h1); await key('i'); await quiet(); await key('b'); await quiet();
    await key('a'); await key('u'); await wait(() => !state.combat.action); await writeFX('vault-fire');
    await ok(() => state.active === 1 && events18.at(-1).skin === 'Vault' && state.rounds === 11 && state.combat.ap === 5, 'Vault low fire from second hand');
    await inventory(); await drag(bag('ammo'), h1); await key('i');
    await ok(() => state.rounds === 12 && state.bag.ammo === 23 && state.combat.ap === 1 && !gate18, 'Inventory reload on equipped pistol, no draw or extra AP');
    await ev(() => { Math.random = oldRand; restart(); });

    // === B. Build 19 Silver T-51b, Peasant Civilian & Metal Armor Checks ===
    const cmp = await prior.compare({ snap, drag, ev, key, loc, p }, out, 20);
    log.icons = cmp;
    for (const t of Object.values(cmp)) {
      assert(t.alpha && t.bound && t.opaque > 10000 && t.opacity === '1' && t.blend === 'normal' && !/sepia|hue-rotate|saturate|brightness/.test(t.filter), JSON.stringify(t));
    }
    assert.deepEqual(cmp.slot.source, cmp.pack.source);
    check(cmp.slot.edges === 0 && cmp.slot.redMinusBlue < 7, 'Silver T-51b helmet shape, transparent border, neutral item binding in both wells');

    const trail = await ev(() => {
      restart();
      const result = {}; const t = walker19;
      const s = player.cell, e = state.combat.foe.cell;
      const route = () => findPath(s, e).map(c => [c.x, c.y]).join('|');
      result.before = route(); const steps = [];
      for (let i = 0; i < 334; i++) {
        walkYard19(.016);
        if (!steps.length || steps.at(-1).pose !== t.pose || steps.at(-1).row !== t.row) steps.push({ ms: i * 16, row: t.row, pose: t.pose, x: +t.x.toFixed(2) });
        if (route() !== result.before || t.x < t.lo || t.x > t.hi) throw Error('Changing route');
      }
      result.steps = steps;
      result.crew = crew.map(c => c.name);
      result.blocker = Object.values(targets).some(c => c.skin === 'Peasant');
      result.directions = [];
      const cv = document.createElement('canvas'); cv.width = 180; cv.height = 210;
      const g = cv.getContext('2d', { willReadFrequently: true });
      for (let d = 0; d < 6; d++) {
        const poses = new Set();
        for (let i = 1; i <= 8; i++) {
          g.clearRect(0, 0, 180, 210); castFrame(g, 'Peasant', d, i, 90, 181, 167);
          let n = 0, h = 1; const rgba = g.getImageData(0, 0, 180, 210).data;
          for (let j = 3; j < rgba.length; j += 4) if (rgba[j] > 100) { n++; h = (Math.imul(31, h) + j) | 0; }
          if (n < 1200) throw Error('Empty walking key'); poses.add(h);
        }
        result.directions.push(poses.size);
      }
      restart(); return result;
    });
    check(trail.crew.length === 3 && !trail.blocker && trail.directions.every(v => v === 8) && trail.before, 'Peasant civilian 48 distinct walking cells by direction, original cast and navigation preserved');
    await wait(() => walker19.pose > 0 && walker19.row === 1); await inventory();
    const wBefore = await ev(() => JSON.stringify(walker19)); await p.waitForTimeout(210);
    check(await ev(() => JSON.stringify(walker19)) === wBefore, 'Live inventory freezes civilian mid-stride');
    await key('i'); await quiet(); await key('a');
    const wBattle = await ev(() => JSON.stringify(walker19)); await p.waitForTimeout(210);
    check(await ev(() => JSON.stringify(walker19)) === wBattle && await ev(() => inBattle()), 'Combat suspends civilian without changing targets');

    await fresh(); await inventory();
    await ok(() => state.bag.metal === 1 && $('.weight16').textContent.includes('158/225') && $('.inv-pack').scrollHeight > $('.inv-pack').clientHeight, 'Metal starts in scrolling pack and contributes 35 lb');
    await right(bag('metal')); await click(bag('metal'));
    const details = await ev(() => { const el = $('.inv-display'); return [el.innerText, el.scrollHeight - el.clientHeight, goods.metal]; });
    assert.deepEqual(details[2].resist, { normal: [4, 30], laser: [6, 75], fire: [4, 10], plasma: [4, 20], electrical: [0, 0], explosive: [4, 25] });
    check(details[2].pid === 2 && details[2].value === 1100 && details[2].weight === 35 && details[0].includes('Electrical') && details[0].includes('1,100') && details[1] <= 1, 'Metal PID, price, all DT/DR pairs and inspection fit');
    await right(bag('metal')); await drag(bag('metal'), armor); await drag(bag('pistol'), h0); await click(done); await quiet();
    await ev(() => { window.heldRand = Math.random; Math.random = () => .32; });
    await key('a'); await snap('metal-pistol'); await click('#enemy'); await wait(() => !state.combat.action);
    await writeFX('metal-low');
    await ok(() => events18.at(-1).skin === 'Metal' && events18.at(-1).at === .16 && state.rounds === 11 && state.combat.ap === 5, 'Metal low-target shot, ammo and AP');
    await key('Space'); await wait(() => state.combat.turn === 'player'); await right('#slot'); await click('#enemy'); await click('[data-part=tail]'); await wait(() => !state.combat.action);
    await writeFX('metal-high');
    await ok(() => events18.at(-1).skin === 'Metal' && events18.at(-1).at === .24 && state.rounds === 10 && state.combat.ap === 4, 'Metal raised-tail shot, ammo and AP');
    await inventory(); await drag(armor, pack); await key('i'); await quiet(); await ev(() => restoreDuel());
    await ok(() => state.armor === 'metal' && state.rounds === 12 && state.hands[0] === 'pistol' && state.combat.ap === 10 && +$('#ac').textContent === 20, 'Combat checkpoint restores worn Metal and pistol');
    log.events = await ev(() => events18); log.audio = await ev(() => cues18);
    check(log.events.length === 5 && log.events.every(e => e.rgb[0] > 245 && e.rgb[1] > 215), 'Five live shots show bright muzzle flash at projected point');
    await ev(() => { Math.random = heldRand; restart(); });

    // === C. Build 19 Full Coverage (36 transitions, 3,276 cells, 72 muzzles, 36 kick + 6 Vault punch contacts) ===
    await require('../lastdraw-19/src/coverage.cjs')({ p, ev, key, click, snap, wait, fresh, log, check, out });

    // === D. Build 20 Fallout 2 CE Remaster Checks (HUD, Cursors, Action Bar, Run, Combat Depth, Skilldex, Audio/Music Auto-Mapper) ===
    await p.setViewportSize({ width: 1440, height: 960 });
    await p.waitForTimeout(120);

    // D1. Mechanical HUD: odometers, shutterClose SFX, AP preview (melee + 10mm pistol shoot/reload), aimed bullseye, status pills, armor footsteps.
    await ev(() => {
      const must = (v, m) => { if (!v) throw Error(m); };
      restart();
      const cues = [], origPlay = audio.play;
      audio.play = function (id, ...rest) { cues.push(id); return origPlay.call(this, id, ...rest); };
      try {
        state.hp = 52; renderVitals();
        must($('#hp').textContent === '052', 'sync hp odometer text');
        must(!!$('#hp em.roll-down[data-prev]'), 'hp roll-down class');
        must(cues.includes('reel'), 'reel audio cue on HP roll');
        startCombat();
        must($('#event').textContent.includes('Sequence'), 'sequence prose on combat start');
        endTurn();
        must($('#ac').textContent === '045' && !!$('#ac em.roll-up[data-prev]'), 'ac roll-up on guard');
        state.combat.turn = 'player'; state.combat.action = null; state.combat.ap = 6; renderVitals();
        previewAP16(4);
        must($('#points').querySelectorAll('.lit.spend').length === 4, 'amber spend pips');
        previewAP16(9);
        must($('#points').querySelectorAll('.short').length === 9, 'red short pips');
        previewAP16(0);
        aimAttack(); must($('#slot').classList.contains('aimed'), 'aimed bullseye class (unarmed)');
        // Also verify aimed bullseye class for 10mm pistol aimed shot!
        equip(state, 'pistol', 0); state.gunMode = 1; renderSlot();
        must($('#slot').classList.contains('aimed'), 'aimed bullseye class (10mm pistol)');
        cues.length = 0; state.combat.foe.hp = 0; endCombat();
        must(!inBattle() && cues.includes('shutterClose'), 'shutterClose SFX on leaveBattle');
        restart(); state.poison = 3; state.sneak = true; state.hp = 14; alwaysRun16 = true; renderVitals();
        const pills = [...document.querySelectorAll('#status16 .pill16')].map(el => el.textContent.trim());
        must(pills.includes('POISONED') && pills.includes('SNEAK') && pills.includes('CRITICAL') && pills.includes('RUN'), 'status pills ' + pills);
        alwaysRun16 = false;
        const origOneShot = audio._oneShot, shots = [];
        audio._oneShot = function (id) { shots.push(id); };
        const savedEnabled = audio.enabled, savedCtx = audio.ctx;
        audio.enabled = true; audio.ctx = { currentTime: 10 }; audio.last = {};
        try {
          wear(state, 'metal'); audio.play('step', 'L');
          audio.ctx.currentTime = 11; wear(state, 'power'); audio.play('step', 'R');
        } finally { audio._oneShot = origOneShot; audio.enabled = savedEnabled; audio.ctx = savedCtx; }
        must(shots[0] === 'bootStep' && shots[1] === 'stepAlt', 'armor-aware footsteps ' + shots);
      } finally { audio.play = origPlay; alwaysRun16 = false; restart(); }
    });
    check(true, 'Pillar 1: Odometers, reel & shutterClose SFX, AP preview, aimed bullseye (melee & pistol), status pills, armor footsteps');

    // Proof screenshot: combat HUD with Metal Armor + 10mm pistol aimed shot + amber AP preview + POISONED pill + prose + floats.
    await ev(() => {
      restart(); wear(state, 'metal'); equip(state, 'pistol', 0);
      state.poison = 4; state.hp = 54; startCombat();
      state.gunMode = 1; renderSlot(); renderVitals(); previewAP16(6);
      update('You critically shoot Radscorpion in the tail for 18 hit points. Its tail is crippled!');
    });
    await p.waitForTimeout(280);
    await ev(() => {
      floats16 = [];
      spawnFloat16(state.combat.foe, '−18', 'crit');
      spawnFloat16(player, 'POISONED', 'poison');
      renderScene16(0);
    });
    await snap('remaster-hud');

    // D2. 3-mode right-click cursors, left-hold Action Drop-Down Bar (NPCs + armed Radscorpion), double-click run, Shift highlight.
    await fresh();
    const yardBox = await p.locator('#field').boundingBox();
    await p.mouse.move(yardBox.x + 200, yardBox.y + 200);
    assert.equal(await ev(() => yardMode16), 'move');
    await p.mouse.click(yardBox.x + 200, yardBox.y + 200, { button: 'right' });
    assert.equal(await ev(() => yardMode16), 'command');
    assert(await ev(() => field.classList.contains('cmd-mode')));
    await p.mouse.click(yardBox.x + 200, yardBox.y + 200, { button: 'right' });
    assert.equal(await ev(() => yardMode16), 'move');

    // Hold left mouse on Ma Tibbett -> Action Drop-Down Bar.
    const keeperPt = await ev(() => {
      const r = field.getBoundingClientRect(), t = targets.keeper;
      return [r.left + offsetX + ((t.box[0] + t.box[2]) / 2) * sceneScale, r.top + offsetY + ((t.box[1] + t.box[3]) / 2) * sceneScale];
    });
    await p.mouse.move(...keeperPt);
    await p.mouse.down(); await p.waitForTimeout(410); await p.mouse.up();
    await p.locator('#yardMenu16:not([hidden])').waitFor();
    const menuItems = await p.locator('#yardMenu16 button').allInnerTexts();
    assert(menuItems.includes('Look') && menuItems.includes('Talk') && menuItems.includes('Cancel'), 'yard menu ' + menuItems);
    await snap('remaster-menu');
    await p.locator('#yardMenu16 button:has-text("Look")').click();
    assert((await ev(() => $('#event').textContent)).includes('gauntlet'));
    assert(await ev(() => !yardMenuOpen16));

    // Hold left mouse on Radscorpion while 10mm pistol is armed -> Shoot / Aimed Shot!
    await ev(() => { equip(state, 'pistol', 0); renderSlot(); });
    const enemyPt = await ev(() => {
      const r = field.getBoundingClientRect(), f = state.combat.foe;
      return [r.left + offsetX + f.x * sceneScale, r.top + offsetY + (f.y - 44) * sceneScale];
    });
    await p.mouse.move(...enemyPt);
    await p.mouse.down(); await p.waitForTimeout(410); await p.mouse.up();
    await p.locator('#yardMenu16:not([hidden])').waitFor();
    const foeItems = await p.locator('#yardMenu16 button').allInnerTexts();
    assert(foeItems.includes('Shoot') && foeItems.includes('Aimed Shot'), 'armed enemy menu ' + foeItems);
    await p.locator('#yardMenu16 button:has-text("Cancel")').click();

    // Push worker via Action Drop-Down Bar.
    const cookPt = await ev(() => {
      const r = field.getBoundingClientRect(), t = targets.cook;
      return [r.left + offsetX + t.x * sceneScale, r.top + offsetY + (t.feet - 80) * sceneScale];
    });
    const cookX0 = await ev(() => targets.cook.x);
    await p.mouse.move(...cookPt);
    await p.mouse.down(); await p.waitForTimeout(410); await p.mouse.up();
    await p.locator('#yardMenu16 button:has-text("Push")').click();
    assert.notEqual(await ev(() => targets.cook.x), cookX0, 'push shifted worker');

    // Double-click clear ground hex triggers running speed.
    await fresh();
    const runPt = await ev(() => {
      const r = field.getBoundingClientRect();
      const clear = c => !Object.values(targets).some(t => { const [a, b, x2, y2] = t.box; return c.x > a && c.x < x2 && c.y > b && c.y < y2; });
      const cell = cells.find(c => clear(c) && c !== state.combat.foe.cell && findPath(player.cell, c, state.combat.foe.cell).length === 3 && findPath(c, state.combat.foe.cell).length > 5);
      return { x: r.left + offsetX + cell.x * sceneScale, y: r.top + offsetY + cell.y * sceneScale, cx: cell.x, cy: cell.y };
    });
    await p.mouse.dblclick(runPt.x, runPt.y);
    assert.equal(await ev(() => player.running), true, 'double-click run active');
    await p.waitForFunction(([cx, cy]) => !player.moving && player.cell.x === cx && player.cell.y === cy, [runPt.cx, runPt.cy]);

    // Combat cursor cycle (attack -> move -> command -> attack) for BOTH unarmed AND 10mm pistol!
    for (const withGun of [false, true]) {
      await ev(g => { restart(); if (g) equip(state, 'pistol', 0); startCombat(); }, withGun);
      assert.equal(await ev(() => yardMode16), 'attack');
      await p.mouse.click(yardBox.x + 200, yardBox.y + 200, { button: 'right' });
      assert.equal(await ev(() => yardMode16), 'move');
      await p.mouse.click(yardBox.x + 200, yardBox.y + 200, { button: 'right' });
      assert.equal(await ev(() => yardMode16), 'command');
      await p.mouse.click(yardBox.x + 200, yardBox.y + 200, { button: 'right' });
      assert.equal(await ev(() => yardMode16), 'attack');
    }
    check(true, 'Pillar 2: 3-mode cursors (unarmed & 10mm pistol), Action Drop-Down Bar, Push, double-click run');

    // D3. Combat depth & real Skilldex rolls.
    await ev(() => {
      const must = (v, m) => { if (!v) throw Error(m); };
      const origRand = Math.random;
      try {
        restart();
        const seqRolls = [.99, 0]; Math.random = () => seqRolls.shift() ?? .5;
        startCombat(true);
        must(state.combat.turn === 'enemy', 'ambush enemy initiative');
        const mode = Unarmed.modes('punch', state.profile)[0];
        const f1 = [.98, .9, .1]; Math.random = () => f1.shift() ?? .5;
        must(Rules.strike(mode, 'body', state.profile).fumble === 'slip', 'fumble slip');
        const f2 = [.98, .9, .5]; Math.random = () => f2.shift() ?? .5;
        must(Rules.strike(mode, 'body', state.profile).fumble === 'turn', 'fumble turn');
        const f3 = [.98, .9, .9, .5]; Math.random = () => f3.shift() ?? .5;
        const selfFumble = Rules.strike(mode, 'body', state.profile);
        must(selfFumble.fumble === 'self' && selfFumble.selfDamage >= 1, 'fumble self');

        restart(); state.profile = { ...state.profile, level: 9, strength: 8, agility: 10, unarmed: 100, luck: 10 };
        startCombat();
        const c = state.combat, f = c.foe;
        const adj = player.cell.near.find(q => q.x > player.x && q.y === player.y);
        Object.assign(f, { cell: adj, x: adj.x, y: adj.y, hp: 36 }); positionFoe();
        const beforeCell = f.cell;
        const heavyKick = Unarmed.modes('kick', state.profile)[0];
        makeImpact({ kind: 'kick', mode: heavyKick, part: 'body', pending: { hit: true, damage: 14, critical: true } });
        must(f.cell !== beforeCell || f.hp < 22, 'knockback or wall slam applied');
        must(f.prone === true, 'heavy critical knocks foe prone');
        c.turn = 'enemy'; c.enemyAP = 8; c.attacks = 0;
        enemyAction();
        must(c.action?.kind === 'stand' && c.enemyAP === 6, 'prone foe spends 2 AP to stand');
        battleTick(.35);
        must(!f.prone, 'foe stands up after stand action');

        restart(); wear(state, 'jacket'); startCombat();
        Math.random = () => .9;
        makeImpact({ kind: 'sting', reaction: 'hit1', pending: { hit: true, damage: 12, critical: false } });
        must(state.poison === 2, 'sting injects poison when damage > 0');
        const hpBeforeTick = state.hp;
        tickPoison16(true);
        must(state.hp === hpBeforeTick - 1 && state.poison === 1, 'poison ticks at start of player turn');
        state.bag.super = 1;
        const msg = consume(state, 'super', -1);
        must(state.poison === 0 && msg.includes('Venom purged'), 'super stimpak purges poison');

        restart();
        must(sneakRange16() === 5, 'base detection 5 hexes');
        toggleSneak16();
        must(state.sneak && sneakRange16() <= 4, 'sneak shrinks detection');
        toggleSneak16(); must(!state.sneak, 'sneak toggle off');

        restart(); state.hp = 40; state.poison = 3;
        Math.random = () => .01;
        useFirstAid16(); must(state.hp > 40 && state.firstAidUses === 2, 'First Aid heals');
        const hpAfterFA = state.hp;
        useDoctor16(); must(state.poison === 0 && state.hp > hpAfterFA && state.doctorUses === 1, 'Doctor cures poison and heals');
        useLockpick16('hatch'); must(state.picked && state.key, 'Lockpick unlocks station');
        useRepairOnPump16(); must(state.primed, 'Repair primes main pump safely');
        useScienceOnConsole16(); must(state.tag, 'Science extracts 6-bar telemetry');
        useRepairOnPump16(); must(state.reserve && state.bars === 6, 'Repair balances reserve regulator');
        const shotsBefore = state.bag.shot;
        useSpeechKeeper16(); must(state.persuaded && state.bag.shot === shotsBefore + 1, 'Speech earns spare Stimpak');
      } finally { Math.random = origRand; restart(); }
    });
    check(true, 'Pillar 3: Sequence ambush, critical fumbles, melee knockback/prone, poison & cures, real Skilldex rolls');

    await ev(() => { restart(); state.poison = 2; renderVitals(); });
    await key('s'); await p.waitForTimeout(100);
    await snap('remaster-skilldex');
    await key('Escape');

    // D4. Fallout 2 SFX & Music Auto-Mapper (including 10mm Pistol stems!).
    await ev(() => {
      const must = (v, m) => { if (!v) throw Error(m); };
      const seen = new Map();
      const norm = s => String(s || '').toLowerCase().replace(/[\s_.-]/g, '');
      for (const [id, arr] of Object.entries(EffectBank.events)) {
        for (const alias of [id, ...arr]) {
          const k = norm(alias); if (!k) continue;
          must(!seen.has(k) || seen.get(k) === id, 'duplicate audio alias ' + k + ' (' + seen.get(k) + ' vs ' + id + ')');
          seen.set(k, id);
        }
      }
      const expectedSfx = {
        'Interface/IB1P1XX1.wav': 'ui', 'Interface/IB2LU1X1.wav': 'buttonUp',
        'Interface/BUTOUT2.wav': 'tick', 'Interface/IISXXXX1.wav': 'select',
        'Interface/IACCUXX1.wav': 'denied', 'Interface/ISDXXXX1.wav': 'skillOk',
        'Interface/ICSXXXX1.wav': 'lift', 'Interface/IPICKUP1.wav': 'pickup',
        'Interface/IPUTDOWN.wav': 'drop', 'Interface/IOCNTNRA.wav': 'lootOpen',
        'Interface/ICIBOXX1.wav': 'engage', 'Interface/ICIBCXX1.wav': 'shutterClose',
        'Interface/ICOMBAT1.wav': 'turn', 'Interface/ICOMBAT2.wav': 'ready',
        'Weapons/WAG1XXX1.wav': 'pistol18', 'Weapons/WAJ1XXX1.wav': 'pistol18',
        'Weapons/WAG1XXXR.wav': 'reload18', 'Weapons/WAG1XXXD.wav': 'draw18',
        'Humans/HAPOWRAB.wav': 'step', 'Humans/HMXXXXAB.wav': 'bootStep',
        'Humans/HMXXXXAQ.wav': 'punch', 'Humans/HMXXXXZQ.wav': 'impact',
        'Humans/HMXXXXAR.wav': 'kick', 'Humans/HMXXXXZR.wav': 'kickImpact',
        'Humans/HMXXXXAN.wav': 'dodge', 'Humans/HMXXXXAO.wav': 'recoil',
        'Humans/HMXXXXAP.wav': 'brace', 'Humans/HMXXXXBD.wav': 'defeat',
        'Radscorpion/MASCRPAB.wav': 'scuttle', 'Radscorpion/MASCRPAQ.wav': 'claw',
        'Radscorpion/MASCRPAR.wav': 'sting', 'Radscorpion/MASCRPBA.wav': 'death'
      };
      for (const [fn, id] of Object.entries(expectedSfx)) {
        must(EffectBank.match(fn) === id, 'sfx match ' + fn + ' -> ' + EffectBank.match(fn));
      }
      must(EffectBank.matchRanked('IB1P1XX1.wav').rank < EffectBank.matchRanked('BUTIN1.wav').rank, 'ui rank priority');
      must(EffectBank.matchRanked('HMXXXXAQ.wav').rank < EffectBank.matchRanked('HAPOWRAQ.wav').rank, 'punch rank priority');
      must(EffectBank.matchRanked('WAG1XXX1.wav').rank < EffectBank.matchRanked('WAJ1XXX1.wav').rank, 'pistol18 rank priority');
      must(MusicBank16.match('24REDD.mp3')?.zone === 'yard', '24REDD -> yard');
      must(MusicBank16.match('07DESERT.ogg')?.zone === 'yard', '07DESERT -> yard');
      must(MusicBank16.match('12JUNKTN.wav')?.zone === 'room', '12JUNKTN -> room');
      must(MusicBank16.match('08VATS.mp3')?.zone === 'room', '08VATS -> room');
      must(MusicBank16.match('05RAIDER.mp3')?.zone === 'combat', '05RAIDER -> combat');
    });
    await key('Escape');
    await p.locator('.choices button:has-text("Sound effects.")').click();
    await p.locator('#fx-dir').waitFor({ state: 'attached' });
    await p.locator('.choices button:has-text("Back.")').click();
    await p.locator('.choices button:has-text("Music tracks.")').click();
    await p.locator('#mu-dir').waitFor({ state: 'attached' });
    await key('Escape');
    await fresh();
    check(true, 'Fallout 2 SFX (43 events incl. 10mm pistol) & Music auto-mapper + folder import dialogs');

    log.errors = errors;
    check(!errors.length, 'Offline Chromium, zero script errors or external requests');
  });

  fs.writeFileSync(out + '/results.json', JSON.stringify(log, null, 2) + '\n');
  console.log('Verified', log.file, log.sha256);
}

run().catch(e => { console.error(String(e.stack).slice(0, 1200)); process.exitCode = 1; });
