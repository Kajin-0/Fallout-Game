'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), assert = require('assert/strict');
const hash = b => require('crypto').createHash('sha256').update(b).digest('hex');
process.chdir(__dirname);

const file = 'Last_Draw_23.html', out = 'proof';
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(file, 'utf8');
const log = { file: path.resolve(file), bytes: Buffer.byteLength(html), sha256: hash(html), checks: [] };
const check = (v, msg) => { assert.ok(v, msg); log.checks.push(msg); console.log('PASS', msg); };
const start = require('../lastdraw-19/src/browser.cjs');

// Build a real, spec-compliant WAV buffer (mono 22050 Hz 16-bit PCM) + real ZIP archive (method 8 deflate!)
function makeWav(hz = 440, dur = 0.05) {
  const rate = 22050, samples = Math.floor(rate * dur), dataLen = samples * 2;
  const b = Buffer.alloc(44 + dataLen);
  b.write('RIFF', 0); b.writeUInt32LE(36 + dataLen, 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(dataLen, 40);
  for (let i = 0; i < samples; i++) b.writeInt16LE(Math.round(Math.sin(2 * Math.PI * hz * i / rate) * 16000), 44 + i * 2);
  return b;
}

function makeZip(entries) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c >>> 0;
  }
  const crc32 = buf => { let c = 0xffffffff; for (const x of buf) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const locals = [], centrals = [];
  let offset = 0;
  for (const [name, data, deflate = true] of entries) {
    const nb = Buffer.from(name, 'utf8');
    const comp = deflate ? zlib.deflateRawSync(data) : data;
    const method = deflate ? 8 : 0;
    const crc = crc32(data);
    const lh = Buffer.alloc(30 + nb.length);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0, 6); lh.writeUInt16LE(method, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nb.length, 26); nb.copy(lh, 30);
    locals.push(lh, comp);

    const ch = Buffer.alloc(46 + nb.length);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(method, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(offset, 42); nb.copy(ch, 46);
    centrals.push(ch);
    offset += lh.length + comp.length;
  }
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(entries.length, 8); eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, eocd]);
}

async function run() {
  // 1. Parse all scripts & confirm Build 21 frame banks preserved byte-for-byte.
  {
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
    for (const s of scripts) new Function(s);
    const readFrames = f => {
      const line = fs.readFileSync(f, 'utf8').split('\n').find(l => l.startsWith('<script>const lastDrawFrames='));
      return JSON.parse(line.slice(line.indexOf('{'), -1));
    };
    const b22 = readFrames('../Fallout-Game/Last_Draw_22.html'), b23 = readFrames('Last_Draw_23.html');
    assert.deepEqual(Object.keys(b23).sort(), Object.keys(b22).sort());
    for (const k of Object.keys(b22)) assert.equal(b23[k], b22[k], 'frame bank ' + k);
    check(true, 'All ' + scripts.length + ' script blocks parse cleanly and all Build 22 frame banks (incl. Vault roundhouse kicks) are preserved byte-for-byte');
  }

  const testZipB64 = makeZip([
    ['Weapons/WA41XXX1.wav', makeWav(330), true],
    ['Weapons/WR41XXX1.wav', makeWav(520), true],
    ['Weapons/WO41XXX1.wav', makeWav(880), false],
    ['Weapons/WH41FXX1.wav', makeWav(260), true],
    ['Radscorpion/MASCRPAO.wav', makeWav(660), true],
    ['Humans/HMXXXXAQ.wav', makeWav(440), true],
    ['Humans/HMXXXXZQ.wav', makeWav(220), true],
    ['Humans/HMXXXXAR.wav', makeWav(390), true],
    ['Humans/HMXXXXZR.wav', makeWav(180), true]
  ]).toString('base64');

  await start(file, out, async ({ p, ev, key, click, loc, snap, drag, errors }) => {
    const wait = f => p.waitForFunction(f, null, { timeout: 6500 });
    const fresh = () => ev(() => restart());
    const ok = async (f, msg) => check(await ev(f), msg);

    // 2. Verify custom PCM acoustic quality for every rebuilt combat sound (pistol18, bulletHit, punch, kick, impact, kickImpact, critical, foeHit, miss).
    const pcmStats = await ev(() => {
      startAudio();
      const ids = ['pistol18', 'bulletHit', 'punch', 'kick', 'impact', 'kickImpact', 'critical', 'foeHit', 'miss'];
      const stats = {};
      for (const id of ids) {
        audio._oneShot(id, 1);
        const buf = audio.samples.get(id);
        if (!buf) throw Error('missing sample buffer ' + id);
        const d = buf.getChannelData(0);
        let peak = 0, sum2 = 0;
        for (let i = 0; i < d.length; i++) {
          const v = d[i];
          if (!Number.isFinite(v)) throw Error('NaN/Inf in ' + id);
          const av = Math.abs(v);
          if (av > peak) peak = av;
          sum2 += v * v;
        }
        const tail = Math.abs(d[d.length - 1]);
        stats[id] = { ms: Math.round(buf.duration * 1000), peak: +peak.toFixed(3), rms: +Math.sqrt(sum2 / d.length).toFixed(3), tail: +tail.toFixed(4) };
        if (peak > 1.001) throw Error('clipped ' + id + ' ' + peak);
        if (tail > 0.03) throw Error('un-faded end ' + id + ' ' + tail);
      }
      if (stats.pistol18.peak < 0.7) throw Error('weak pistol18 ' + JSON.stringify(stats.pistol18));
      if (stats.impact.peak < 0.7 || stats.kickImpact.peak < 0.75) throw Error('weak melee hit');
      if (stats.punch.peak < 0.45 || stats.kick.peak < 0.5) throw Error('weak melee swing');
      if (stats.foeHit.peak < 0.65) throw Error('weak radscorpion pain ' + JSON.stringify(stats.foeHit));
      return stats;
    });
    log.pcmStats = pcmStats;
    check(true, 'Rebuilt Fallout 2 combat PCM buffers verified (pistol peak ' + pcmStats.pistol18.peak + ', kickHit ' + pcmStats.kickImpact.peak + ', foeHit ' + pcmStats.foeHit.peak + ')');

    // 3. Verify exact combat audio separation & Radscorpion injured cry sequencing!
    const seqReport = await ev(async () => {
      const must = (v, m) => { if (!v) throw Error(m); };
      const nap = ms => new Promise(r => setTimeout(r, ms));
      startAudio();
      const fired = [], origPlay = audio.play.bind(audio);
      audio.play = function (id, action) { fired.push([id, action || '']); return origPlay(id, action); };
      try {
        // A. 10mm Pistol HIT (non-lethal): pistol18 -> bulletHit -> foeHit (NO melee impact or miss!)
        restart(); equip(state, 'pistol', 0); startCombat();
        fired.length = 0;
        makeImpact({ kind: 'pistol', mode: mode18(), part: 'body', pending: { hit: true, damage: 10, critical: false } });
        await nap(120);
        const pHitIds = fired.map(x => x[0]);
        must(pHitIds.includes('pistol18') && pHitIds.includes('bulletHit') && pHitIds.includes('foeHit'), 'pistol hit cues: ' + pHitIds);
        must(!pHitIds.includes('impact') && !pHitIds.includes('miss'), 'no melee cue on pistol hit: ' + pHitIds);

        // B. 10mm Pistol MISS: ONLY pistol18 (NO melee miss/impact/foeHit!)
        fired.length = 0;
        makeImpact({ kind: 'pistol', mode: mode18(), part: 'body', pending: { hit: false, damage: 0, critical: false } });
        await nap(120);
        const pMissIds = fired.map(x => x[0]);
        must(pMissIds.length === 1 && pMissIds[0] === 'pistol18', 'pistol miss plays clean pistol18 only: ' + pMissIds);

        // C. Punch HIT (non-lethal): punch swing in battleTick + impact + foeHit!
        restart(); startCombat();
        const adj = player.cell.near.find(q => q.x > player.x && q.y === player.y);
        Object.assign(state.combat.foe, { cell: adj, x: adj.x, y: adj.y, hp: 36 });
        fired.length = 0;
        state.combat.action = { kind: 'punch', mode: Unarmed.modes('punch', state.profile)[0], part: 'body', t: 0, wind: 4.5 / 15, span: 10 / 15, contact: false };
        battleTick(0.2); // triggers punch swing
        state.combat.action.pending = { hit: true, damage: 8, critical: false };
        battleTick(0.15); // triggers contact impact + scheduled foeHit
        await nap(100);
        const punchIds = fired.map(x => x[0]);
        must(punchIds.includes('punch') && punchIds.includes('impact') && punchIds.includes('foeHit'), 'punch cues: ' + punchIds);

        // D. Kick HIT (non-lethal): kick swing + impact('kick' -> kickImpact) + foeHit!
        fired.length = 0;
        state.combat.action = { kind: 'kick', mode: Unarmed.modes('kick', state.profile)[0], part: 'body', t: 0, wind: 6.5 / 16, span: 1, contact: false };
        battleTick(0.25); // triggers kick swing
        state.combat.action.pending = { hit: true, damage: 9, critical: false };
        battleTick(0.2); // triggers contact + foeHit
        await nap(100);
        const kickIds = fired.map(x => x[0]);
        must(kickIds.includes('kick') && kickIds.includes('impact') && kickIds.includes('foeHit'), 'kick cues: ' + kickIds);

        // E. Lethal hit does NOT trigger foeHit (death plays instead)
        fired.length = 0;
        state.combat.foe.hp = 5;
        makeImpact({ kind: 'punch', mode: Unarmed.modes('punch', state.profile)[0], part: 'body', pending: { hit: true, damage: 10, critical: false } });
        await nap(100);
        must(!fired.some(x => x[0] === 'foeHit'), 'no foeHit on killing blow');

        return { pHitIds, pMissIds, punchIds, kickIds };
      } finally { audio.play = origPlay; restart(); }
    });
    log.seqReport = seqReport;
    check(true, 'Combat audio sequencing verified (pistol clean bark+bulletHit+foeHit, punch/kick swings+hits+foeHit, clean lethal cutoff)');

    // 4. Verify exact fallout2-ce EffectBank stems & zero cross-event collisions across all events!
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
      const expected = {
        'Weapons/WA41XXX1.wav': 'pistol18', 'Weapons/WAG1XXX1.wav': 'pistol18',
        'Weapons/WR41XXX1.wav': 'reload18', 'Weapons/WO41XXX1.wav': 'dryFire',
        'Weapons/WH41FXX1.wav': 'bulletHit', 'Humans/HMXXXXAD.wav': 'draw18',
        'Radscorpion/MASCRPAO.wav': 'foeHit', 'Radscorpion/MASCRPAP.wav': 'foeHit',
        'Humans/HMXXXXAQ.wav': 'punch', 'Humans/HMXXXXZQ.wav': 'impact',
        'Humans/HMXXXXAR.wav': 'kick', 'Humans/HMXXXXZR.wav': 'kickImpact'
      };
      for (const [fn, id] of Object.entries(expected)) {
        must(EffectBank.match(fn) === id, 'match ' + fn + ' -> ' + EffectBank.match(fn));
      }
      must(EffectBank.matchRanked('WA41XXX1.wav').rank < EffectBank.matchRanked('WAG1XXX1.wav').rank, 'WA41XXX1 priority over WAG1XXX1');
    });
    check(true, 'Exact fallout2-ce game_sound.cc weapon & radscorpion stems mapped with zero cross-event collisions');

    // 5. Test real in-browser .zip extraction (deflate + store) -> EffectBank auto-mapping!
    const zipMapped = await ev(async b64 => {
      startAudio();
      const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const zipFile = new File([bin], 'Fallout2_Official_SFX.zip', { type: 'application/zip' });
      const expanded = await expandAudioInputs22([zipFile]);
      if (expanded.length !== 9) throw Error('expected 9 wavs from zip, got ' + expanded.length);
      await audio.bank.load(expanded, '', audio.ctx);
      const keys = [...audio.bank.clips.keys()].sort();
      await audio.bank.reset();
      return keys;
    }, testZipB64);
    assert.deepEqual(zipMapped, ['bulletHit', 'dryFire', 'foeHit', 'impact', 'kick', 'kickImpact', 'pistol18', 'punch', 'reload18']);
    check(true, 'In-browser .zip pack extraction (deflate + store) auto-mapped all 9 official Fallout 2 WAV stems cleanly');

    // 6. Verify Sound effects & Music tracks dialogs advertise & accept .zip packs!
    await fresh();
    await key('Escape');
    await click('.choices button:has-text("Sound effects.")');
    await ok(() => $('#fx-files').accept.includes('.zip') && pane.innerText.includes('WA41XXX1') && pane.innerText.includes('MASCRPAO'), 'Sound effects dialog accepts .zip packs and lists WA41XXX1 & MASCRPAO');
    await snap('sfx-dialog23');
    await click('.choices button:has-text("Back.")');
    await click('.choices button:has-text("Music tracks.")');
    await ok(() => $('#mu-files').accept.includes('.zip'), 'Music tracks dialog accepts .zip packs');
    await key('Escape');

    // 7. Regression smoke check: Pip-Boy, Barter, Save/Load, 10mm combat, zero errors!
    await fresh();
    await key('l'); await p.locator('.pip21-shell').waitFor(); await key('Escape');
    await key('F1'); await p.locator('#help21:not([hidden])').waitFor(); await key('Escape');
    await key('F6'); await key('F7');
    log.errors = errors;
    check(!errors.length, 'Offline Chromium, zero script errors or external requests');
  });

  fs.writeFileSync(out + '/results.json', JSON.stringify(log, null, 2) + '\n');
  console.log('Verified', log.file, log.sha256);
}

run().catch(e => { console.error(String(e.stack).slice(0, 1400)); process.exitCode = 1; });
