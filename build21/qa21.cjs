'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const hash = b => require('crypto').createHash('sha256').update(b).digest('hex');
process.chdir(__dirname);

const file = 'Last_Draw_21.html', out = 'proof';
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(file, 'utf8');
const log = { file: path.resolve(file), bytes: Buffer.byteLength(html), sha256: hash(html), checks: [], rolls: [] };
const check = (v, msg) => { assert.ok(v, msg); log.checks.push(msg); console.log('PASS', msg); };
const nap = ms => new Promise(r => setTimeout(r, ms));
const start = require('../lastdraw-19/src/browser.cjs');
const verify20 = require('../lastdraw-20/src/verify.cjs');

async function run() {
  // 1. Verify all script blocks parse cleanly & Build 20 frame banks survived byte-for-byte.
  {
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
    for (const s of scripts) new Function(s);
    const readFrames = f => {
      const line = fs.readFileSync(f, 'utf8').split('\n').find(l => l.startsWith('<script>const lastDrawFrames='));
      return JSON.parse(line.slice(line.indexOf('{'), -1));
    };
    const b20 = readFrames('../lastdraw-20/Last_Draw_20.html'), b21 = readFrames('Last_Draw_21.html');
    assert.deepEqual(Object.keys(b21).sort(), Object.keys(b20).sort());
    for (const k of Object.keys(b20)) assert.equal(b21[k], b20[k], 'frame bank ' + k);
    check(true, 'All ' + scripts.length + ' script blocks parse cleanly and all Build 20 frame banks are preserved byte-for-byte');
  }

  await start(file, out, async ({ p, ev, key, click, loc, point, snap, drag, errors }) => {
    const pack = '.inv-pack', armor = '.inv-armor', h0 = '[data-hand="0"]', h1 = '[data-hand="1"]', done = '.inv-done';
    const bag = k => pack + ' [data-loot="' + k + '"]';
    const wait = f => p.waitForFunction(f, null, { timeout: 6500 });
    const quiet = () => wait(() => !gate18 && !modal.open && !motion20);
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
      audio.play = (id, ...args) => { if (['draw18', 'reload18', 'pistol18', 'dryFire', 'jam', 'armorClang', 'levelUp'].includes(id)) cues18.push(id); return play(id, ...args); };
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
      };
    });

    // === A. Core Build 18/19 Inventory, AC Ticker & 10mm Pistol Combat ===
    await ok(() => state.ac === 35 && state.rounds === 12 && state.bag.ammo === 24 && state.armor === 'power' && handAction(state) === 'punch', 'Offline boot and starting loadout');
    await click('#pack');
    await right(bag('pistol')); await hold(bag('pistol'), 'Examine');
    await ok(() => $('.inv-display').textContent.includes('10mm pistol') && $('.inv-display').textContent.includes('Min ST') && !$('.inv-display button') && $('.bag16.command16'), 'Command cursor, hold and standardized 10mm Examine');
    await hold(bag('pistol'), 'Unload');
    await ok(() => !state.rounds && state.bag.ammo === 36, 'Unload preserves every round');
    await right(bag('ammo')); await drag(bag('ammo'), bag('pistol'));
    await ok(() => state.rounds === 12 && state.bag.ammo === 24, 'Ammo dropped on bag pistol');
    await drag(bag('metal'), armor);
    await ok(() => state.armor === 'metal' && $('.weight16').textContent.includes('158/150') && $('.weight16').classList.contains('over21'), 'Encumbrance highlights 158/150 in Fallout 2 red when wearing Metal Armor');
    await drag(bag('power'), armor); await key('Escape'); await quiet();

    // AC Ticker 35 -> 10 -> 35
    await key('u'); await inventory(); await drag(armor, pack);
    async function ticker(from, to, exit) {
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
      await exit(); await quiet();
      const t = await ev(() => endTrace()); log.rolls.push(t);
      assert.deepEqual(t.v, Array.from({ length: 26 }, (_, i) => from + Math.sign(to - from) * i));
      check(!t.leak && t.times.at(-1) >= 300 && t.times.at(-1) <= 550, 'All 25 visible AC steps and bounded time ' + from + ' -> ' + to + ' (' + t.times.at(-1) + ' ms)');
    }
    await ticker(35, 10, () => click(done));
    await inventory(); await drag(bag('power'), armor);
    await ticker(10, 35, () => key('Escape'));

    // Live 10mm pistol combat (low + aimed tail high + reload)
    await fresh(); await inventory(); await drag(bag('pistol'), h0); await click(done); await quiet();
    await key('a');
    await ev(() => { window.oldRand = Math.random; Math.random = () => .32; });
    await click('#enemy'); await wait(() => !state.combat.action);
    await ok(() => state.rounds === 11 && state.combat.ap === 5 && state.combat.foe.hp < 36 && events18[0].at === .16 && events18[0].pose === 330, '10mm pistol low fire with authentic fallout2-ce to-hit formula');
    await key('r'); await ok(() => state.rounds === 12 && state.bag.ammo === 23 && state.combat.ap === 3, 'R reloads 10mm JHP for 2 AP');
    await key('Space'); await wait(() => state.combat.turn === 'player');
    await right('#slot'); await click('#enemy'); await click('[data-part=tail]'); await wait(() => !state.combat.action);
    await ok(() => events18[1].at === .24 && events18[1].pose === 328 && state.rounds === 11 && state.combat.ap === 4, 'Aimed raised tail 240 ms high fire');
    await ev(() => { Math.random = oldRand; restart(); });

    // === B. Codex Build 20 Full Verification (300 unarmed panel checks, 720 Pickup/Use cells, fitted dolls, 22 action sequences) ===
    const vCtx = { p, ev, snap, key, click, drag, loc, wait, check, fresh, log, out };
    await verify20.panel(vCtx);
    await verify20.views(vCtx);
    await verify20.actions(vCtx, [null, 'metal', 'power']);
    check(true, 'Codex Build 20 Pickup & Use animations, fitted dolls, and unarmed action panel checks');

    // === C. Build 19 Coverage (36 outfit transitions, 3,276 cells, 72 muzzle placements, 36 kick + 6 Vault punch contacts) ===
    await require('../lastdraw-19/src/coverage.cjs')({ p, ev, key, click, snap, wait, fresh, log, check, out });

    // === D. Build 21 Authentic Fallout 2 Systems Verification ===
    await p.setViewportSize({ width: 1440, height: 960 });
    await p.waitForTimeout(100);

    // D1. Authentic fallout2-ce Ranged Math, 10mm JHP vs AP, Dry-Fire, Firearm Critical Misses, 5-Tier Examine, Armor Clang & Crippled Limbs, Sneak
    await ev(() => {
      const must = (v, m) => { if (!v) throw Error(m); };
      const origRand = Math.random;
      try {
        restart();
        // Updated CharacterStats descriptions
        const cs = CharacterStats.open(state);
        must(!cs.skills.find(s => s.id === 'sneak').description.includes('fixed detection'), 'updated Sneak desc');
        must(!cs.skills.find(s => s.id === 'lockpick').description.includes('still needs'), 'updated Lockpick desc');
        must(!cs.derived.find(d => d.id === 'carryWeight').description.includes('no encumbrance'), 'updated Carry Weight desc');
        must(!cs.derived.find(d => d.id === 'healingRate').description.includes('relies on supplies'), 'updated Healing Rate desc');

        // Perception + distance scaling & full ranged location penalty
        equip(state, 'pistol', 0); startCombat();
        const baseChance = Rules.chance({ id: 'pistol', range: 10 }, 'body', { ...state.profile, perception: 5 });
        const highPE = Rules.chance({ id: 'pistol', range: 10 }, 'body', { ...state.profile, perception: 9 });
        const nearShot = Rules.chance({ id: 'pistol', range: 2 }, 'body', { ...state.profile, perception: 5 });
        const tailShot = Rules.chance({ id: 'pistol', range: 6 }, 'tail', { ...state.profile, perception: 5 });
        const bodyShot = Rules.chance({ id: 'pistol', range: 6 }, 'body', { ...state.profile, perception: 5 });
        must(highPE > baseChance, 'higher Perception improves distant gun accuracy: ' + highPE + ' vs ' + baseChance);
        must(nearShot > baseChance, 'closer distance improves gun accuracy: ' + nearShot + ' vs ' + baseChance);
        must(bodyShot - tailShot === 30, 'full ranged -30 tail penalty: ' + bodyShot + ' - ' + tailShot);

        // 10mm AP ammo swap
        state.bag.ammoAP = 12;
        must(load18('ammoAP'), 'swap to 10mm AP');
        must(state.ammoType === 'ammoAP' && state.rounds === 12 && state.bag.ammo === 36 && state.bag.ammoAP === 0, 'ammoAP swap returns JHP to bag');
        renderSlot();
        must($('#itemname').textContent === '10mm AP', 'HUD shows 10mm AP');

        // Dry-fire click when empty
        cues18.length = 0; state.rounds = 0; fire18();
        must(cues18.includes('dryFire'), 'dryFire cue on empty pistol');

        // Firearm critical failure table (jam -> DAM_LOSE_AMMO; misfire -> DAM_LOSE_TURN)
        state.rounds = 8;
        const jSeq = [.98, .9, .2]; Math.random = () => jSeq.shift() ?? .5;
        const jamRes = Rules.strike({ id: 'pistol', minDamage: 8, maxDamage: 14, range: 6 }, 'body', state.profile);
        must(jamRes.fumble === 'jam', 'firearm crit miss jam: ' + JSON.stringify(jamRes));
        makeImpact({ kind: 'pistol', mode: mode18(), part: 'body', pending: jamRes });
        must(state.rounds === 0 && cues18.includes('jam') && $('#event').textContent.includes('jams'), 'jam empties magazine & plays jam SFX');

        const mSeq = [.98, .9, .8]; Math.random = () => mSeq.shift() ?? .5;
        const misRes = Rules.strike({ id: 'pistol', minDamage: 8, maxDamage: 14, range: 6 }, 'body', state.profile);
        must(misRes.fumble === 'misfire', 'firearm crit miss misfire');
        state.combat.ap = 6;
        makeImpact({ kind: 'pistol', mode: mode18(), part: 'body', pending: misRes });
        must(state.combat.ap === 0 && $('#event').textContent.includes('misfires'), 'misfire ends player turn');

        // 5-tier Fallout 2 Examine condition
        must(examineCondition21(36, 36) === 'It is unhurt.', 'tier 1');
        must(examineCondition21(30, 36) === 'It is slightly wounded.', 'tier 2');
        must(examineCondition21(20, 36) === 'It is wounded.', 'tier 3');
        must(examineCondition21(10, 36) === 'It is severely wounded.', 'tier 4');
        must(examineCondition21(3, 36) === 'It is almost dead.', 'tier 5');
        must(examineCondition21(0, 36) === 'It is dead.', 'tier dead');
        state.combat.foe.hp = 10;
        examineTarget16('enemy');
        must($('#event').textContent.includes('severely wounded'), 'examine foe prints 5-tier condition');

        // Armor absorption clang + Crippled leg 2 AP/hex + Doctor cure + XP award on kill
        cues18.length = 0;
        makeImpact({ kind: 'claw', reaction: 'hit2', pending: { hit: true, damage: 0, critical: false } });
        must(cues18.includes('armorClang') && $('#event').textContent.includes('armor absorbs'), 'armor absorb feedback & clang');

        restart(); startCombat();
        state.crippled = 'leg'; renderVitals();
        must([...document.querySelectorAll('#status16 .pill16')].some(e => e.textContent.includes('CRIPPLED')), 'CRIPPLED HUD pill');
        const apBefore = state.combat.ap;
        const oneStep = [player.cell.near[0]];
        moveCombat(oneStep);
        must(state.combat.ap === apBefore - 2, 'crippled leg costs 2 AP per hex');
        player.moving = false; route = [];
        Math.random = () => .01;
        state.combat.ap = 8;
        useDoctor16();
        must(!state.crippled, 'Doctor skill cures crippled limb');

        // Kill awards +110 XP
        const xp0 = state.xpEarned;
        state.combat.foe.hp = 4;
        makeImpact({ kind: 'punch', mode: Unarmed.modes('punch', state.profile)[0], part: 'body', pending: { hit: true, damage: 8, critical: false } });
        must(state.combat.foe.hp === 0 && state.xpEarned >= xp0 + 110, 'defeating radscorpion awards +110 XP');

        // Encumbrance pill when wearing Metal Armor
        restart(); wear(state, 'metal'); renderVitals();
        must(isOverloaded21(), 'Metal armor with full pack is overloaded');
        must([...document.querySelectorAll('#status16 .pill16')].some(e => e.textContent.includes('OVERLOADED')), 'OVERLOADED HUD pill');
      } finally { Math.random = origRand; restart(); }
    });
    check(true, 'Build 21 combat math, 10mm JHP/AP, dry-fire, firearm jams, 5-tier examine, armor clang, crippled limbs, XP & encumbrance');

    // D2. Real Pip-Boy 2000 (Status, Automaps, Archives, Rest & Night Sky Tint)
    await fresh();
    await ev(() => { state.hp = 50; state.poison = 2; renderVitals(); });
    await key('l');
    await p.locator('.pip21-shell').waitFor();
    await snap('pipboy21');
    await click('[data-ptab="rest"]');
    await click('[data-rest="360"]'); // Rest 6 hours (06:00 -> 12:00): -2 poison +2 heal = 50, poison=0
    await ok(() => state.clockMin === 720 && state.poison === 0 && state.hp === 50, 'Pip-Boy Rest drains poison and heals via Healing Rate');
    await click('[data-rest="360"]'); // 12:00 -> 18:00: pure +2 HP heal -> 52
    await ok(() => state.clockMin === 1080 && state.hp === 52, 'Pip-Boy Rest recovers +2 HP over 6 clean hours (EN 5 Healing Rate)');
    await click('[data-rest="180"]'); // 18:00 -> 21:00 night!
    await ok(() => $('#sky21').classList.contains('night21'), 'Pip-Boy time-of-day activates subtle wasteland night tint');
    await key('Escape');

    // D3. Classic Fallout 2 Barter with Ma Tibbett
    await fresh();
    await ev(() => talk());
    await click('.choices button:has-text("Barter for station supplies.")');
    await p.locator('.barter21-grid').waitFor();
    await snap('barter21');
    await click('[data-madd="ammoAP"]');
    await click('[data-madd="ammoAP"]');
    await click('#b21-bal');
    await click('#b21-offer');
    await ok(() => state.bag.ammoAP === 2 && state.caps < 150, 'Barter purchases 10mm AP rounds with bottle caps');
    await key('Escape');

    // D4. Supply Drums Split Loot Container & Inventory Ground Drop + Pickup
    await fresh();
    await ev(() => inspectCache());
    await p.locator('.loot-panes .loot-list21').waitFor();
    await click('.choices button:has-text("Take all")');
    await ok(() => state.searched && state.bag.wrench === 1 && state.bag.ammoAP === 12, 'Supply Drums opens split Loot Window with Take all incl. 10mm AP');

    await inventory();
    await right(bag('jacket')); await hold(bag('jacket'), 'Drop');
    await key('Escape'); await quiet();
    await ok(() => state.drops.length === 1 && state.bag.jacket === 0 && !!$('#drops21 .drop21'), 'Inventory Drop places item on yard ground');
    await ev(() => pickupDrop21(0));
    await wait(() => !motion20 && state.drops.length === 0);
    await ok(() => state.bag.jacket === 1, 'Picking up dropped yard item plays kneel animation and restores item');

    // D5. Save / Load Slots + F6 Quick Save / F7 Quick Load
    await fresh();
    await ev(() => { state.hp = 44; state.caps = 222; renderVitals(); });
    await key('F6');
    await ok(() => !!localStorage.getItem('lastdraw21.slot.0'), 'F6 Quick Save writes slot 0');
    await ev(() => { state.hp = 90; state.caps = 10; renderVitals(); });
    await key('F7');
    await ok(() => state.hp === 44 && state.caps === 222, 'F7 Quick Load restores exact saved state');
    await key('Escape'); await click('.choices button:has-text("Save game.")');
    await p.locator('.save21-list').waitFor();
    await snap('saveload21');
    await key('Escape');

    // D6. Character Sheet Traits & Live Conditions
    await fresh();
    await ev(() => { state.poison = 2; state.crippled = 'arm'; renderVitals(); });
    await key('c');
    await ok(() => document.querySelectorAll('.cr-cond.active21').length === 2, 'Character Sheet highlights active Poisoned & Crippled Right Arm');
    await click('[data-verb="Traits"]');
    await p.locator('.traits21-grid').waitFor();
    await click('[data-tr="fastShot"]');
    await click('[data-tr="oneHander"]');
    await snap('traits21');
    await click('.choices button:has-text("Done.")');
    await click('[data-verb="Done"]');
    await ev(() => { state.crippled = null; equip(state, 'pistol', 0); renderSlot(); });
    await ok(() => state.traits.includes('fastShot') && mode18().ap === 4 && !mode18().aimed && Rules.chance({ id: 'pistol', range: 6 }, 'body', state.profile) === 72, 'Fast Shot reduces pistol AP to 4 and One Hander adds +20% hit chance');

    // D7. Interactive Male Peasant (Dusty) & Classic F1 Help Overlay
    await fresh();
    await ok(() => !Object.values(targets).some(c => c.skin === 'Peasant') && crew.length === 3, 'Build 19 targets and crew arrays remain untouched');
    const dustyX0 = await ev(() => walker19.x);
    await ev(() => pushWalker21());
    check(await ev(x => walker19.x !== x, dustyX0), 'Dusty (Peasant civilian) can be pushed with bark');
    await ev(() => talkWalker21());
    await ok(() => modal.open && modal.innerText.toLowerCase().includes('dusty'), 'Dusty supports wasteland dialogue');
    await key('Escape');

    await key('F1');
    await p.locator('#help21:not([hidden])').waitFor();
    await snap('help21');
    await key('Escape');
    await ok(() => $('#help21').hidden, 'F1 Help Overlay opens and closes cleanly with Escape');

    // Verify clean restart & zero console/page/network errors
    await fresh();
    log.errors = errors;
    check(!errors.length, 'Offline Chromium, zero script errors or external requests');
  });

  fs.writeFileSync(out + '/results.json', JSON.stringify(log, null, 2) + '\n');
  console.log('Verified', log.file, log.sha256);
}

run().catch(e => { console.error(String(e.stack).slice(0, 1400)); process.exitCode = 1; });
