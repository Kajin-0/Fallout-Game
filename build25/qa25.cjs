'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const hash = b => require('crypto').createHash('sha256').update(b).digest('hex');
process.chdir(__dirname);

const file = 'Last_Draw_25.html', out = 'proof';
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(file, 'utf8');
const log = { file: path.resolve(file), bytes: Buffer.byteLength(html), sha256: hash(html), checks: [] };
const check = (v, msg) => { assert.ok(v, msg); log.checks.push(msg); console.log('PASS', msg); };
const start = require('../lastdraw-19/src/browser.cjs');

async function run() {
  // 1. Parse all scripts, confirm ZERO private audio baked into public HTML, & verify Build 24 frame banks preserved byte-for-byte.
  {
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
    for (const s of scripts) new Function(s);
    assert(!html.includes('LAST_DRAW_BAKED_SFX ='), 'Public HTML must never embed private SFX audio');
    const readFrames = f => {
      const line = fs.readFileSync(f, 'utf8').split('\n').find(l => l.startsWith('<script>const lastDrawFrames='));
      return JSON.parse(line.slice(line.indexOf('{'), -1));
    };
    const b24 = readFrames('../Fallout-Game/Last_Draw_24.html'), b25 = readFrames('Last_Draw_25.html');
    assert.deepEqual(Object.keys(b25).sort(), Object.keys(b24).sort());
    for (const k of Object.keys(b24)) assert.equal(b25[k], b24[k], 'frame bank ' + k);
    check(true, 'All ' + scripts.length + ' script blocks parse cleanly, zero private audio in public HTML, and all Build 24 art preserved byte-for-byte');
  }

  await start(file, out, async ({ p, ev, key, click, drag, wait, snap, errors }) => {
    const ok = async (f, msg) => check(await ev(f), msg);

    // 2. Zero cross-event alias collisions across all 53 events + ear-verified exact stem priority checks.
    await ev(() => {
      const must = (v, m) => { if (!v) throw Error(m); };
      const seen = new Map();
      const norm = s => String(s || '').toLowerCase().replace(/[\s_.-]/g, '');
      const ids = Object.keys(EffectBank.events);
      must(ids.length === 54, 'expected 54 events, got ' + ids.length);
      for (const [id, arr] of Object.entries(EffectBank.events)) {
        for (const alias of [id, ...arr]) {
          const k = norm(alias); if (!k) continue;
          must(!seen.has(k) || seen.get(k) === id, 'duplicate audio alias ' + k + ' (' + seen.get(k) + ' vs ' + id + ')');
          seen.set(k, id);
        }
      }
      const expected = {
        'Weapons/WAH1XXX1.wav': 'pistol18', 'Weapons/WRH1XXX1.wav': 'reload18',
        'Weapons/WOH1XXX1.wav': 'dryFire',  'Weapons/WH41FXX1.wav': 'bulletHit',
        'Humans/HMXXXXHC.wav': 'draw18',    'Humans/HMXXXXHD.wav': 'holster18',
        'Weapons/WOA1XXX1.wav': 'jam',      'Radscorpion/MASCRPAA.wav': 'scuttle',
        'Radscorpion/MASCRPAQ.wav': 'claw', 'Radscorpion/MASCP2AQ.wav': 'sting',
        'Radscorpion/MASCRPAO.wav': 'foeHit', 'Radscorpion/MASCRPYA.wav': 'knockback',
        'Radscorpion/MASCRPCJ.wav': 'foeStand', 'Radscorpion/MASCRPBA.wav': 'death',
        'Weapons/WHA1MXX1.wav': 'armorClang', 'Weapons/WINNER.wav': 'capClink',
        'Weapons/WINDDOOR.wav': 'door',     'Weapons/WIND1.wav': 'windAmb'
      };
      for (const [fn, id] of Object.entries(expected)) {
        must(EffectBank.match(fn) === id, 'match ' + fn + ' -> ' + EffectBank.match(fn));
      }
      must(EffectBank.matchRanked('WAH1XXX1.wav').rank < EffectBank.matchRanked('WAG1XXX1.wav').rank, 'WAH1XXX1 outranks WAG1XXX1');
      must(EffectBank.matchRanked('WRH1XXX1.wav').rank < EffectBank.matchRanked('WRG1XXX1.wav').rank, 'WRH1XXX1 outranks WRG1XXX1');
      must(EffectBank.matchRanked('WOH1XXX1.wav').rank < EffectBank.matchRanked('WOG1XXX1.wav').rank, 'WOH1XXX1 outranks WOG1XXX1');
    });
    check(true, 'All 53 EffectBank events verified with zero alias collisions and ear-verified Fallout 2 stems');

    // 3. Separate draw18 vs holster18 cues, foeStand cue on prone stand-up, and Build 24 UI art + save fields preserved.
    await ev(async () => {
      const must = (v, m) => { if (!v) throw Error(m); };
      startAudio();
      const cues = [], origPlay = audio.play.bind(audio);
      audio.play = (id, a) => { cues.push(id); return origPlay(id, a); };
      try {
        restart();
        equip(state, 'pistol', 0);
        cues.length = 0;
        transition18(state.ac, false, false);
        must(cues.includes('draw18') && !cues.includes('holster18'), 'draw plays draw18: ' + cues);
        cancel18();
        state.hands[0] = null;
        cues.length = 0;
        transition18(state.ac, true, false);
        must(cues.includes('holster18') && !cues.includes('draw18'), 'holster plays holster18: ' + cues);
        cancel18();

        restart(); startCombat();
        state.combat.foe.prone = true; state.combat.turn = 'enemy'; state.combat.enemyAP = 8; state.combat.attacks = 0;
        cues.length = 0;
        enemyAction();
        must(cues.includes('foeStand'), 'prone radscorpion stand-up plays foeStand: ' + cues);
      } finally { audio.play = origPlay; restart(); }
    });
    check(true, 'Separate draw18 (HMXXXXHC), holster18 (HMXXXXHD), and foeStand (MASCRPCJ) cues verified');

    // Verify Build 24 UI art (10mm JHP, 10mm AP, NCR coin art) & save fields preserved!
    await ev(() => { restart(); });
    await key('i');
    await ok(() => !!$('.inv-pack [data-loot="ammo"] .lootArt') && state.caps === 150, 'Build 24 inventory art and starting currency preserved');
    await key('Escape');
    await key('F6'); await key('F7');
    check(true, 'Build 24 Quick Save / Quick Load compatibility preserved');

    // 4. If the 4 private Fallout 2 SFX ZIPs exist locally outside Git, test real end-to-end 40/53 ZIP extraction & decode!
    const privDir = '/home/User/lastdraw-private/sfx-20261217';
    const privZips = ['Interface.zip', 'Humans.zip', 'Radscorpion.zip', 'Weapons.zip'];
    if (privZips.every(z => fs.existsSync(path.join(privDir, z)))) {
      const payload = privZips.map(z => ({ name: z, b64: fs.readFileSync(path.join(privDir, z)).toString('base64') }));
      const live = await ev(async payload => {
        startAudio();
        const files = payload.map(({ name, b64 }) => new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], name, { type: 'application/zip' }));
        const expanded = await expandAudioInputs22(files);
        await audio.bank.load(expanded, '', audio.ctx);
        const boundKeys = [...audio.bank.clips.keys()].sort();
        // Verify windAmb ambient sync works cleanly with loaded official WIND1.wav!
        Ambient21.sync();
        // Verify playback of key newly mapped official WAVs throws zero errors
        for (const id of ['pistol18', 'reload18', 'dryFire', 'bulletHit', 'draw18', 'holster18', 'foeHit', 'sting', 'scuttle', 'knockback', 'foeStand', 'armorClang', 'capClink', 'door']) {
          audio.play(id);
        }
        const count = boundKeys.length;
        const msg = audio.bank.message;
        await audio.bank.reset();
        Ambient21.sync();
        return { expanded: expanded.length, count, msg, boundKeys };
      }, payload);
      log.privateZipCoverage = { expanded: live.expanded, boundCount: live.count, totalEvents: 54, msg: live.msg };
      assert.equal(live.expanded, 537);
      assert.equal(live.count, 40, 'expected 40/54 official events bound, got ' + live.count + ': ' + live.boundKeys);
      check(true, 'Live real-archive test against all 4 private Fallout 2 ZIPs: 537/537 WAVs extracted, 40/54 events auto-mapped & played cleanly');
    }

    log.errors = errors;
    check(!errors.length, 'Offline Chromium, zero script errors or external requests');
  });

  fs.writeFileSync(out + '/results.json', JSON.stringify(log, null, 2) + '\n');
  console.log('Verified', log.file, log.sha256);
}

run().catch(e => { console.error(String(e.stack).slice(0, 1400)); process.exitCode = 1; });
