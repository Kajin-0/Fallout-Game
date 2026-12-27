'use strict';
// Focused regression suite for R06 Halvorsen multi-clip talking head (text-matched),
// DistrictLife branches (probate.js wardPardon/swallow, asides.js palm), anti-bleed,
// mute/replay/scroll, packer HALVORSEN_R06_DIR + HALVORSEN_R05_DIR fallback, and other NPCs.
//
// Usage:
//   Default (temp symlink fixture using rig05/voice.mp4 + servants/index.html, zero repack):
//     node servants/tools/qa_halvorsen_r06.cjs
//   Against a packed Private SFX R06 HTML:
//     node servants/tools/qa_halvorsen_r06.cjs /path/to/Gate-R06.html
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { loadPrivateTalkingHeads, serializePrivateTalkingHeads } = require('./pack_singlefile.cjs');

const targetArg = process.argv[2] || '';
const indexHtml = path.resolve(__dirname, '../index.html');
const rig05Dir = process.env.HALVORSEN_R05_DIR || path.join(os.homedir(), 'artifacts/Fallout-Game/halvorsen-base/fit/rig05');

// Canonical 13 spoken Halvorsen dialogue lines across dialogs.js, probate.js, and asides.js.
const HALVORSEN_R06_LINES = [
  {
    id: 'greeting_chief',
    file: 'greeting_chief.mp4',
    text: 'Lindner speaks highly of your pragmatism, Thirteen. Step up to the lectern — Vault City rewards servants who understand order.'
  },
  {
    id: 'greeting_exposed',
    file: 'greeting_exposed.mp4',
    text: 'Wearing Vault 13 colors inside First Citizen Lynette’s own Council Chamber… outrageous. Four hundred caps puts you back behind the outer perimeter fence where unclassified salvage belongs, before the NCR ruins this city.'
  },
  {
    id: 'greeting_covered',
    file: 'greeting_covered.mp4',
    text: 'Covering your issue jumpsuit won’t change your file, Lot #09. Vault City survived thirty-three years since the Chosen One by keeping strict registry lines, not handing citizenship to every wasteland stray the NCR wants to count.'
  },
  {
    id: 'answer_blackmail',
    file: 'answer_blackmail.mp4',
    text: '…Lower your voice, Thirteen. Two hundred caps from my private stipend and your Heat file goes straight into the incinerator. Speak one word about Guthrie on the floor and neither of us walks out clean.'
  },
  {
    id: 'answer_frame_hollis',
    file: 'answer_frame_hollis.mp4',
    text: 'A rogue Vault 8 supply officer using clinical sedatives? Tidy… remarkably tidy, Thirteen. Take a hundred caps — Security will arrest Hollis within the hour.'
  },
  {
    id: 'answer_enclave_coords',
    file: 'answer_enclave_coords.mp4',
    text: 'Active Enclave power armor right above our perimeter wall?! Security heavy patrols move at dusk — take one hundred forty caps and a clean Heat slate, Thirteen.'
  },
  {
    id: 'answer_calloway_charter',
    file: 'answer_calloway_charter.mp4',
    text: 'Calloway’s drawer was supposed to be sealed pending probate! Step up to the lectern if you dare — the Council won’t let a dead reformist’s parchment upend Section 9!'
  },
  {
    id: 'answer_citizenship_exam',
    file: 'answer_citizenship_exam.mp4',
    text: '*His jaw tightens visibly.* A statistical anomaly! Probably tampered with the stylus or popped New Reno chems before sitting down! My emergency stay holds until the gavel drops — step onto the floor and test it if you dare!'
  },
  {
    id: 'answer_low_int',
    file: 'answer_low_int.mp4',
    text: '*Turns bright crimson.* “Angry prune”?! Clerk Swanson — double the outer-wall maintenance bid immediately! Put this mutant imbecile behind ten feet of concrete!'
  },
  {
    id: 'answer_revoke_pass',
    file: 'answer_revoke_pass.mp4',
    text: 'Insolent piece of salvage! Clerk Swanson — revoke Lot #09’s Inner City Pass immediately! Step out that airlock and Sergeant Stark won’t let you back past the wall!'
  },
  {
    id: 'probate_ward_pardon',
    file: 'probate_ward_pardon.mp4',
    text: 'Write it down? Dear child. If I wrote things down you’d be on your third auction by now. The doctor has my word.'
  },
  {
    id: 'probate_swallow',
    file: 'probate_swallow.mp4',
    text: 'A pass. The fourth one. He walks the park every night at two fif— I don’t believe I’ve granted you an audience.'
  },
  {
    id: 'aside_palm',
    file: 'aside_palm.mp4',
    text: 'Longer than I’ve had one. Abstains on everything except water.'
  }
];

function makeTempSymlinkFixture({ withBark = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-halvorsen-r06-fixture-'));
  for (const name of ['frame.webp', 'lit.png']) {
    const src = path.join(rig05Dir, name);
    assert(fs.existsSync(src), 'Missing rig05 fixture source: ' + src);
    fs.symlinkSync(src, path.join(dir, name));
  }
  const voiceSrc = path.join(rig05Dir, 'voice.mp4');
  assert(fs.existsSync(voiceSrc), 'Missing rig05 voice.mp4 fixture source: ' + voiceSrc);
  for (const row of HALVORSEN_R06_LINES) {
    fs.symlinkSync(voiceSrc, path.join(dir, row.file));
  }
  if (withBark) fs.symlinkSync(voiceSrc, path.join(dir, 'bark.mp4'));
  // Reverse manifest order to ensure runtime never depends on manifest/option order.
  const manifest = [...HALVORSEN_R06_LINES].reverse().map(({ id, text, file }) => ({ id, text, file }));
  fs.writeFileSync(path.join(dir, 'lines.json'), JSON.stringify(manifest, null, 2));
  return dir;
}

function testPackerContract(fixtureWithBark, fixtureNoBark) {
  assert.equal(loadPrivateTalkingHeads({}), null, 'Empty env returns null');

  // R06 loading without optional bark.mp4 (13 main clips only)
  const r06NoBark = loadPrivateTalkingHeads({ HALVORSEN_R06_DIR: fixtureNoBark });
  assert.equal(r06NoBark.mode, 'r06', '13-clip-only R06 loads cleanly');
  assert.equal(r06NoBark.halvorsen.lines.length, 13, 'All 13 lines loaded without bark.mp4');
  assert.equal(r06NoBark.halvorsen.barkClipIdx, undefined, 'Optional bark omitted when bark.mp4 absent');
  const r06NoBarkScript = serializePrivateTalkingHeads(r06NoBark);
  assert(!r06NoBarkScript.includes(',bark:'), 'Serialized 13-clip-only bundle omits bark property');

  // R06 loading with optional 14th bark.mp4 + SHA-256 clip deduplication
  const r06 = loadPrivateTalkingHeads({ HALVORSEN_R06_DIR: fixtureWithBark, HALVORSEN_R05_DIR: rig05Dir });
  assert.equal(r06.mode, 'r06', 'HALVORSEN_R06_DIR takes precedence over HALVORSEN_R05_DIR');
  assert.equal(r06.halvorsen.lines.length, 13, 'All 13 lines loaded from lines.json');
  assert.notEqual(r06.halvorsen.barkClipIdx, undefined, 'Optional bark.mp4 loaded into halvorsen.bark');
  assert.equal(r06.clips.length, 1, 'Identical symlinked MP4 clips (incl. bark) deduplicated once in pack');
  assert(r06.halvorsen.frame.startsWith('data:image/webp;base64,'), 'frame.webp encoded');
  assert(r06.halvorsen.lit.startsWith('data:image/png;base64,'), 'lit.png encoded');
  assert(r06.clips[0].startsWith('data:video/mp4;base64,'), 'voice mp4 encoded');
  const r06Script = serializePrivateTalkingHeads(r06);
  assert(r06Script.startsWith('window.SERVANTS_TALKING_HEADS = '), 'R06 script header matches public-pack guard');
  assert(r06Script.includes(',bark:_c[0]'), 'Serialized R06 bundle exposes halvorsen.bark data URI');

  // R05 fallback loading
  const r05 = loadPrivateTalkingHeads({ HALVORSEN_R05_DIR: rig05Dir });
  assert.equal(r05.mode, 'r05', 'HALVORSEN_R05_DIR fallback preserved');
  assert.deepEqual(Object.keys(r05.halvorsen).sort(), ['frame', 'lit', 'voice'], 'R05 wire keys preserved');
  const r05Script = serializePrivateTalkingHeads(r05);
  assert(r05Script.startsWith('window.SERVANTS_TALKING_HEADS = '), 'R05 script header preserved');

  // Negative validation checks in isolated temp dir
  const badDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-halvorsen-r06-bad-'));
  try {
    fs.symlinkSync(path.join(rig05Dir, 'frame.webp'), path.join(badDir, 'frame.webp'));
    fs.symlinkSync(path.join(rig05Dir, 'lit.png'), path.join(badDir, 'lit.png'));
    fs.writeFileSync(path.join(badDir, 'lines.json'), JSON.stringify([
      { id: 'dup', text: 'One', file: '../rig05/voice.mp4' }
    ]));
    assert.throws(() => loadPrivateTalkingHeads({ HALVORSEN_R06_DIR: badDir }), /escapes rig dir/,
      'Rejects path traversal in lines.json');
    fs.writeFileSync(path.join(badDir, 'lines.json'), JSON.stringify([
      { id: 'dup', text: 'One', file: 'missing.mp4' }
    ]));
    assert.throws(() => loadPrivateTalkingHeads({ HALVORSEN_R06_DIR: badDir }), /Missing HALVORSEN_R06_DIR clip/,
      'Rejects missing MP4 clip');
    fs.symlinkSync(path.join(rig05Dir, 'voice.mp4'), path.join(badDir, 'a.mp4'));
    fs.writeFileSync(path.join(badDir, 'lines.json'), JSON.stringify([
      { id: 'dup', text: 'One', file: 'a.mp4' },
      { id: 'dup', text: 'Two', file: 'a.mp4' }
    ]));
    assert.throws(() => loadPrivateTalkingHeads({ HALVORSEN_R06_DIR: badDir }), /Duplicate lines\.json id/,
      'Rejects duplicate line IDs');
  } finally {
    fs.rmSync(badDir, { recursive: true, force: true });
  }
  console.log('PASS packer HALVORSEN_R06_DIR contract, dedup, validation & HALVORSEN_R05_DIR fallback');
  return { r06Script, r05Script };
}

async function withPage(file, initScript, fn) {
  const bin = process.env.CHROME_BIN || '';
  const b = await chromium.launch({
    executablePath: fs.existsSync(bin) ? bin : undefined,
    args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required']
  });
  const errors = [];
  try {
    const p = await b.newPage({ offline: true, viewport: { width: 1280, height: 864 } });
    if (initScript) await p.addInitScript(initScript);
    p.on('pageerror', e => { console.error(String(e).slice(0, 220)); errors.push('pageerror: ' + String(e).slice(0, 200)); });
    p.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text().slice(0, 120)); });
    p.on('request', r => { if (/^https?:/.test(r.url())) errors.push('network: ' + r.url().slice(0, 150)); });
    p.setDefaultTimeout(16000);
    await p.goto(pathToFileURL(path.resolve(file)).href, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForFunction(() => typeof ready !== 'undefined' && ready, null, { timeout: 90000 });
    const ev = (f, v) => p.evaluate(f, v);
    const key = k => p.keyboard.press(k);
    await fn({ p, ev, key, errors });
    assert.deepEqual(errors, [], 'Zero browser/console/network errors');
  } finally {
    await b.close();
  }
}

async function runR06Suite(file, initScript, isPackedRelease) {
  await withPage(file, initScript, async ({ p, ev, key }) => {
    await ev(() => { restart(); hide(); });

    const info = await ev(() => ({
      version: window.SERVANTS_TALKING_HEADS?.halvorsen?.version,
      lineCount: window.SERVANTS_TALKING_HEADS?.halvorsen?.lines?.length || 0,
      sfxCount: Object.keys(window.LAST_DRAW_BAKED_SFX || {}).length,
      extraCount: Object.keys(window.LAST_DRAW_BAKED_EXTRAS32 || {}).length
    }));
    assert.equal(info.version, 'r06', 'R06 talking-head bundle present');
    assert(info.lineCount >= 13, 'At least 13 R06 lines present, got ' + info.lineCount);
    if (isPackedRelease) {
      assert.deepEqual([info.sfxCount, info.extraCount], [78, 4], 'Complete private SFX bank');
    }

    const assertVoicedLine = async (expectedScript, label) => {
      await p.waitForFunction(() => {
        const v = modal.querySelector('video[data-th-video]');
        const f = modal.querySelector('.th-frame');
        return modal.open && f?.complete && f.naturalWidth >= 1536 && v && v.readyState >= 1 && v.videoWidth > 0;
      });
      const res = await ev(script => {
        const stage = modal.querySelector('.th-stage');
        const videos = [...document.querySelectorAll('video[data-th-video]')];
        const v = videos[0];
        const npcText = stage.querySelector('.th-npc')?.textContent || '';
        const match = window.matchTalkingHeadLine('halvorsen', window.SERVANTS_TALKING_HEADS.halvorsen, script, {});
        return {
          videoCount: videos.length,
          voiced: stage.dataset.thVoiced,
          lineId: stage.dataset.thLineId || '',
          videoLineId: v?.dataset.thLineId || '',
          expectedId: match?.id || '',
          srcMatches: !!(v && match && v.src === match.voice),
          posterMatches: !!(v && v.poster === window.SERVANTS_TALKING_HEADS.halvorsen.lit),
          hasStill: !!stage.querySelector('img[data-th-still]'),
          npcText,
          dim: v ? [v.videoWidth, v.videoHeight] : [0, 0],
          duration: v ? v.duration : 0,
          muted: v ? v.muted : null
        };
      }, expectedScript);
      assert.equal(res.videoCount, 1, label + ': exactly one active <video> (no leftover audio bleed)');
      assert.equal(res.voiced, '1', label + ': data-th-voiced="1"');
      assert.equal(res.hasStill, false, label + ': no still <img> when voiced');
      assert(res.expectedId, label + ': script must exist in lines.json');
      assert.equal(res.lineId, res.expectedId, label + ': stage matched exact lines.json id');
      assert.equal(res.videoLineId, res.expectedId, label + ': video matched exact lines.json id');
      assert.equal(res.srcMatches, true, label + ': video.src matches lines.json entry voice');
      assert.equal(res.posterMatches, true, label + ': video.poster matches lit.png');
      assert(res.dim[0] > 0 && res.dim[1] > 0 && res.duration > 0.5, label + ': decodable video metadata');
      assert(res.npcText.includes(expectedScript), label + ': exact displayed NPC text preserved');
      return res;
    };

    const enterFreshChamber = (setupFn) => ev(fnStr => {
      restart();
      hide();
      if (!wantSound) toggleSound();
      travelToZone('vcCouncilChamber', [940, 530], true);
      hide();
      state.caps = 300;
      (new Function(fnStr))();
      window.runZoneAction('vcCouncilChamber', 'chamberCorvus');
    }, setupFn.toString().replace(/^[^{]*\{|\}[^}]*$/g, ''));

    if (await ev(() => !!window.SERVANTS_TALKING_HEADS.halvorsen.idle)) {
      await key('Shift');
      await enterFreshChamber(() => { state.story.chiefServant = true; });
      await p.waitForFunction(() => modal.querySelector('[data-th-video]')?.currentTime > .1);
      assert.equal(await ev(() => audio.score.gain.value), 0);
      for (const sel of ['.th-review', '.th-barter']) {
        await p.hover(sel);
        const styles = await p.locator(sel).evaluate(el => {
          const css = getComputedStyle(el);
          return [css.backgroundColor, css.boxShadow];
        });
        assert.deepEqual(styles, ['rgba(0, 0, 0, 0)', 'none']);
      }
      await ev(() => {
        const v = modal.querySelector('[data-th-video]');
        v.currentTime = v.duration - .25;
      });
      await p.waitForFunction(() => {
        const v = modal.querySelector('[data-th-idle]');
        return v && v.loop && v.muted && !v.hidden && v.currentTime > .25;
      });
      assert.equal(await ev(() => audio.score.gain.value), 0);
      await key('r');
      await p.waitForFunction(() => modal.querySelector('[data-th-idle]').hidden &&
        modal.querySelector('[data-th-video]').currentTime > .1);
      await key('Escape');
      await p.waitForFunction(() => audio.score.gain.value === 1 && !modal.querySelector('video'));
      console.log('PASS score isolation, idle transition, replay, exit and hardware hover');
    }

    // 1. All 3 greetings (chiefServant FULL greeting, Vault 13 suit exposed, suit covered)
    await enterFreshChamber(() => { state.story.chiefServant = true; });
    await assertVoicedLine(HALVORSEN_R06_LINES[0].text, '1a greeting_chief');

    await enterFreshChamber(() => {
      state.story.chiefServant = false;
      state.armor = null;
    });
    await assertVoicedLine(HALVORSEN_R06_LINES[1].text, '1b greeting_exposed');

    await enterFreshChamber(() => {
      state.story.chiefServant = false;
      state.bag.leather = 1;
      wear(state, 'leather');
    });
    await assertVoicedLine(HALVORSEN_R06_LINES[2].text, '1c greeting_covered');

    // Contextual prefix + outer quotes matching (via DistrictLife.greetings.push, NEVER option index)
    await ev(() => {
      window._r06TestPrefix = (c, who) => who === 'chamberCorvus' ? 'The chamber clock strikes the hour.' : null;
      window.DistrictLife.greetings.push(window._r06TestPrefix);
      state.story.chiefServant = true;
      window.runZoneAction('vcCouncilChamber', 'chamberCorvus');
    });
    const pref = await assertVoicedLine(HALVORSEN_R06_LINES[0].text, '1d contextual_prefix_greeting');
    assert(pref.npcText.startsWith('“The chamber clock strikes the hour. Lindner speaks highly'),
      'Contextual prefix preserved in displayed NPC box while still matching greeting_chief');
    await ev(() => {
      const idx = window.DistrictLife.greetings.indexOf(window._r06TestPrefix);
      if (idx >= 0) window.DistrictLife.greetings.splice(idx, 1);
      delete window._r06TestPrefix;
    });
    console.log('PASS 1 all 3 Halvorsen greetings + contextual prefix text matching');

    // 2. All 7 dialogs.js answers (tested via real UI clicks/keys, verifying anti-bleed & caps/effects)
    // 2a. Blackmail (+200 caps) via keyboard '1'
    await enterFreshChamber(() => {
      state.story.chiefServant = true;
      state.story.murderStage = 1;
      state.story.murderClues = { a: true, b: true };
      state.story.murderOutcome = null;
      state.caps = 412;
    });
    await assertVoicedLine(HALVORSEN_R06_LINES[0].text, '2a pre-blackmail greeting');
    await key('1');
    await assertVoicedLine(HALVORSEN_R06_LINES[3].text, '2a answer_blackmail');
    assert.deepEqual(await ev(() => ({ caps: state.caps, capsLabel: modal.querySelector('.th-caps').textContent })),
      { caps: 612, capsLabel: '$612' }, '2a blackmail updates caps live to $612');

    // 2b. Frame Dr. Hollis (+100 caps)
    await enterFreshChamber(() => {
      state.story.chiefServant = false;
      state.story.murderStage = 1;
      state.story.murderClues = {};
      state.story.murderOutcome = null;
      state.story.chemDilemma = null;
      state.caps = 300;
    });
    await p.locator('.th-stage .choices button').filter({ hasText: 'Dr. Hollis' }).click();
    await assertVoicedLine(HALVORSEN_R06_LINES[4].text, '2b answer_frame_hollis');
    assert.equal(await ev(() => modal.querySelector('.th-caps').textContent), '$400', '2b Hollis frame updates caps to $400');

    // 2c. Sell Relay 04 Enclave coordinates (+140 caps)
    await enterFreshChamber(() => {
      state.story.chiefServant = false;
      state.story.haleOutcome = null;
      state.story.metHalden = true;
      state.caps = 300;
    });
    await p.locator('.th-stage .choices button').filter({ hasText: 'Relay 04' }).click();
    await assertVoicedLine(HALVORSEN_R06_LINES[5].text, '2c answer_enclave_coords');
    assert.equal(await ev(() => modal.querySelector('.th-caps').textContent), '$440', '2c Enclave sale updates caps to $440');

    // 2d. Citizen Calloway's Estate Charter (contains "Step up to the lectern" too — must match Charter clip, NOT chief greeting!)
    await enterFreshChamber(() => {
      state.story.chiefServant = true;
      state.story.patronCharterFound = true;
    });
    const chiefPre = await assertVoicedLine(HALVORSEN_R06_LINES[0].text, '2d pre-charter chief greeting');
    await p.locator('.th-stage .choices button').filter({ hasText: 'Citizen Calloway' }).click();
    const charterRes = await assertVoicedLine(HALVORSEN_R06_LINES[6].text, '2d answer_calloway_charter');
    assert.notEqual(charterRes.lineId, chiefPre.lineId, 'Charter clip id must differ from chief greeting id');

    // 2e. Proconsul Mercer 100% Citizenship Exam (contains *His jaw tightens visibly.*)
    await enterFreshChamber(() => {
      state.story.chiefServant = false;
      state.story.citizenshipPassed = true;
    });
    await p.locator('.th-stage .choices button').filter({ hasText: 'Citizenship Exam' }).click();
    await assertVoicedLine(HALVORSEN_R06_LINES[7].text, '2e answer_citizenship_exam');

    // 2f. Low-INT "angry prune man" (contains *Turns bright crimson.* and inner curly quotes)
    await enterFreshChamber(() => {
      state.story.chiefServant = false;
      state.profile.intelligence = 3;
    });
    await p.locator('.th-stage .choices button').filter({ hasText: 'angry prune man' }).click();
    await assertVoicedLine(HALVORSEN_R06_LINES[8].text, '2f answer_low_int');

    // 2g. Section 9 is legalized slavery (revokes pass)
    await enterFreshChamber(() => {
      state.story.chiefServant = false;
      state.bag.downtownPass = 1;
    });
    await p.locator('.th-stage .choices button').filter({ hasText: 'legalized slavery' }).click();
    await assertVoicedLine(HALVORSEN_R06_LINES[9].text, '2g answer_revoke_pass');
    assert.equal(await ev(() => !!state.story.passRevoked && !state.bag.downtownPass), true, '2g pass revoked effect preserved');
    console.log('PASS 2 all 7 dialogs.js answers match exact R06 clips (incl. stage directions & inner quotes)');

    // 3. All 3 DistrictLife branches (probate.js wardPardon, probate.js swallow, asides.js palm)
    // 3a. probate.js wardPardon
    await enterFreshChamber(() => {
      state.story.chiefServant = false;
      state.story.murderStage = 1;
      state.story.murderClues = { knife: true, doorLog: true };
      state.story.murderOutcome = null;
      state.story.chemDilemma = null;
    });
    await p.locator('.th-stage .choices button').filter({ hasText: 'Hollis’s clinic' }).click();
    await assertVoicedLine(HALVORSEN_R06_LINES[10].text, '3a probate.js wardPardon');
    assert.equal(await ev(() => state.story.murderOutcome === 'blackmailed' && state.story.districtLife.acts.wardPardon === 1),
      true, '3a wardPardon story effect preserved');

    // 3b. probate.js swallow (CH <= 3, murderStage === 1, < 2 clues, no doorLog, !chiefServant)
    await enterFreshChamber(() => {
      state.story.chiefServant = false;
      state.story.murderStage = 1;
      state.story.murderClues = { knife: true };
      state.story.murderOutcome = null;
      state.profile.charisma = 3;
    });
    await p.locator('.th-stage .choices button').filter({ hasText: 'Stumble through the accusation' }).click();
    await assertVoicedLine(HALVORSEN_R06_LINES[11].text, '3b probate.js swallow');
    assert.equal(await ev(() => !!state.story.murderClues.doorLog), true, '3b swallow unlocks doorLog clue');

    // 3c. asides.js palm (sight 'sitting' inspected -> 'How long has the palm had a seat on the Council?')
    await enterFreshChamber(() => {
      state.story.chiefServant = false;
      state.story.districtLife = { version: 1, acts: {}, outcomes: {}, meetings: {}, sights: { sitting: true } };
    });
    await p.locator('.th-stage .choices button').filter({ hasText: 'palm had a seat' }).click();
    await assertVoicedLine(HALVORSEN_R06_LINES[12].text, '3c asides.js palm');
    console.log('PASS 3 all 3 DistrictLife branches (wardPardon, swallow, palm) use R06 media & effects');

    // 4. Unmapped Halvorsen line -> graceful lit.png still fallback (NO <video>) in live DOM
    await ev(() => {
      const th = window.SERVANTS_TALKING_HEADS.halvorsen;
      const saved = th.lines;
      try {
        th.lines = saved.filter(e => !e.text.includes('Covering your issue jumpsuit'));
        travelToZone('vcCouncilChamber', [940, 530], true);
        hide();
        state.story.chiefServant = false;
        state.bag.leather = 1;
        wear(state, 'leather');
        window.runZoneAction('vcCouncilChamber', 'chamberCorvus');
        const stage = modal.querySelector('.th-stage');
        if (!modal.open || !stage || stage.dataset.thVoiced !== '0' || stage.querySelector('video[data-th-video]') || !stage.querySelector('img[data-th-still]')) {
          throw Error('Unmapped Halvorsen line failed to fall back to lit.png still');
        }
        hide();
      } finally {
        th.lines = saved;
      }
    });
    console.log('PASS 4 unmapped Halvorsen text falls back cleanly to lit.png still');

    // 5. Scroll (8-choice stress), mute sync across transitions, replay (Review + R), no audio bleed
    await enterFreshChamber(() => {
      state.story.chiefServant = true;
      state.story.murderStage = 1;
      state.story.murderClues = { knife: true, doorLog: true };
      state.story.murderOutcome = null;
      state.story.chemDilemma = null;
      state.story.patronCharterFound = true;
      state.story.citizenshipPassed = true;
      state.story.metHalden = true;
      state.story.districtLife = { version: 1, acts: {}, outcomes: {}, meetings: {}, sights: { sitting: true } };
    });
    await assertVoicedLine(HALVORSEN_R06_LINES[0].text, '5 stress-case greeting');
    const scrollInfo = await ev(() => {
      const list = modal.querySelector('.th-stage .choices');
      const btns = [...list.querySelectorAll('button')];
      const rects = btns.map(b => b.getBoundingClientRect());
      list.scrollTop = 999;
      const topAfter = list.scrollTop;
      list.scrollTop = 0;
      return {
        count: btns.length,
        flexShrinkZero: btns.every(b => getComputedStyle(b).flexShrink === '0'),
        noOverlap: rects.every((r, i) => i === 0 || r.top >= rects[i - 1].bottom - 0.5),
        scrollable: list.scrollHeight > list.clientHeight && topAfter > 0
      };
    });
    assert(scrollInfo.count >= 8, 'Stress case has >=8 choices, got ' + scrollInfo.count);
    assert.equal(scrollInfo.flexShrinkZero, true, 'All reply buttons have flex-shrink: 0');
    assert.equal(scrollInfo.noOverlap, true, 'Long reply list scrolls without overlap');
    assert.equal(scrollInfo.scrollable, true, 'Reply box scrolls cleanly');

    // Replay via REVIEW button and R hotkey
    await ev(() => { const v = modal.querySelector('video[data-th-video]'); v.pause(); v.currentTime = 3.5; });
    await p.locator('.th-review').click();
    assert(await ev(() => modal.querySelector('video[data-th-video]').currentTime < 1.0), 'Review button replays from 0:00');
    await ev(() => { const v = modal.querySelector('video[data-th-video]'); v.pause(); v.currentTime = 3.5; });
    await key('r');
    assert(await ev(() => modal.querySelector('video[data-th-video]').currentTime < 1.0), 'R hotkey replays from 0:00');

    // Mute live toggle + persists into next Halvorsen clip (zero unmuted bleed!)
    await key('m');
    assert.deepEqual(await ev(() => ({ wantSound, muted: modal.querySelector('video[data-th-video]').muted })),
      { wantSound: false, muted: true }, 'M mutes active clip immediately');
    await p.locator('.th-stage .choices button').filter({ hasText: 'palm had a seat' }).click();
    const mutedReply = await assertVoicedLine(HALVORSEN_R06_LINES[12].text, '5 muted transition to palm');
    assert.equal(mutedReply.muted, true, 'Next clip stays muted while sound is off');
    await key('m');
    assert.deepEqual(await ev(() => ({ wantSound, muted: modal.querySelector('video[data-th-video]').muted })),
      { wantSound: true, muted: false }, 'M unmutes active clip immediately');

    // Escape & travelToZone stop and strip <video> cleanly (no audio bleed)
    await key('Escape');
    assert.deepEqual(await ev(() => ({ open: modal.open, vids: document.querySelectorAll('video[data-th-video]').length })),
      { open: false, vids: 0 }, 'Escape closes and destroys <video>');

    await ev(() => window.runZoneAction('vcCouncilChamber', 'chamberCorvus'));
    await assertVoicedLine(HALVORSEN_R06_LINES[0].text, '5 pre-travel greeting');
    await ev(() => travelToZone('vcCouncil', [945, 535], true));
    assert.deepEqual(await ev(() => ({
      zone: window.ACTIVE_ZONE_ID,
      open: modal.open,
      vids: document.querySelectorAll('video[data-th-video]').length
    })), { zone: 'vcCouncil', open: false, vids: 0 }, 'Zone transition closes & strips <video>');
    console.log('PASS 5 scroll, replay (button + R), mute persistence, anti-bleed on Escape & travel');

    await ev(() => {
      hide();
      travelToZone('outerCourtyard', [900, 750], true);
      hide();
      window.runZoneAction('outerCourtyard', 'courtyardTrader');
    });
    assert.equal(await ev(() => modal.querySelector('.th-world').dataset.actor), 'courtyardTrader');
    await p.click('.th-barter');
    assert(await ev(() => modal.classList.contains('barter21')));
    await ev(() => hide());
    console.log('PASS in-world trader and Barter routing');

    // Menu instructions mention both tools. Only the actual tool may toggle closed.
    await ev(() => menu());
    for (const shortcut of ['s', 'p', 'l', 'z']) {
      await key(shortcut);
      assert(await ev(() => modal.open && !!pane.querySelector('#track')), shortcut + ' closed the game menu');
    }
    await key('Escape');
    for (const [shortcut, panel] of [['p', 'pip21'], ['i', 'inventory']]) {
      await key(shortcut);
      assert(await ev(c => modal.open && modal.classList.contains(c), panel), panel + ' opens');
      await key(shortcut);
      assert.equal(await ev(() => modal.open), false, panel + ' closes');
    }
    console.log('PASS scoped menu, Pip-Boy and inventory shortcuts');

    // 6. Other NPCs (incl. chamberMarsh + chamberRook + auctionClerk) share frame, Skilldex unchanged
    await ev(() => {
      travelToZone('vcCouncilChamber', [940, 530], true);
      hide();
      window.runZoneAction('vcCouncilChamber', 'chamberMarsh');
    });
    assert.deepEqual(await ev(() => ({
      open: modal.open, talkhead: modal.classList.contains('talkhead2274'),
      hasCanvas: !!modal.querySelector('canvas.th-world'), hasStage: !!modal.querySelector('.th-stage')
    })), { open: true, talkhead: true, hasCanvas: true, hasStage: true }, 'chamberMarsh uses shared dialogue');
    await key('Escape');

    await ev(() => window.runZoneAction('vcCouncilChamber', 'chamberRook'));
    assert.deepEqual(await ev(() => ({
      open: modal.open, talkhead: modal.classList.contains('talkhead2274'),
      hasCanvas: !!modal.querySelector('canvas.th-world')
    })), { open: true, talkhead: true, hasCanvas: true }, 'chamberRook uses shared dialogue');
    await key('Escape');

    await ev(() => window.runZoneAction('vcCouncilChamber', 'auctionClerk'));
    assert.deepEqual(await ev(() => ({
      open: modal.open, talkhead: modal.classList.contains('talkhead2274'),
      hasCanvas: !!modal.querySelector('canvas.th-world')
    })), { open: true, talkhead: true, hasCanvas: true }, 'auctionClerk uses shared dialogue');
    await key('Escape');

    await key('s');
    assert.equal(await ev(() => modal.open && modal.classList.contains('skilldex') &&
      modal.dataset.plate === 'ui_skilldex_plate' && pane.querySelectorAll('output').length === 8),
      true, 'Existing Skilldex UI preserved');
    await key('s');
    assert.equal(await ev(() => modal.open), false, 'Skilldex closes cleanly');
    console.log('PASS 6 other NPCs (Marsh, Castellano, Swanson) share frame, Skilldex unchanged');

    // 7. Optional ambient map bark (rig06/bark.mp4 -> halvorsen.bark) on chamberCorvus tickFloats16
    const hasBark = await ev(() => typeof window.SERVANTS_TALKING_HEADS?.halvorsen?.bark === 'string' &&
      window.SERVANTS_TALKING_HEADS.halvorsen.bark.startsWith('data:video/mp4;base64,'));
    if (hasBark) {
      const triggerAmbientBarkFor = (actorId) => ev(targetId => {
        const z = window.SERVANTS_ZONES.vcCouncilChamber;
        const eligible = z.zoneActors.filter(a => !a.buildingId && !(a.hiddenWhen?.()) && !(a.showWhen && !a.showWhen()) &&
          !isNpcDead(a.id, 'vcCouncilChamber') && !state.npcCombat?.[npcKey('vcCouncilChamber', a.id)]?.hostile &&
          (a.ambientRole || ['auctionClerk', 'chamberMarsh', 'chamberCorvus', 'chamberRook'].includes(a.id)));
        const idx = eligible.findIndex(a => a.id === targetId);
        if (idx < 0) throw Error('Actor not in ambient bark pool: ' + targetId);
        const origRandom = Math.random;
        const pick = (idx + 0.01) / eligible.length;
        Math.random = () => pick;
        try {
          floats16 = [];
          nextBark16 = 0;
          tickFloats16(0.05);
        } finally {
          Math.random = origRandom;
        }
        const el = window.getTalkingHeadBark2274?.();
        return {
          modalOpen: modal.open,
          floats: floats16.map(f => ({ id: f.who?.id, text: f.text, kind: f.kind })),
          hasBarkEl: !!el,
          barkSrcMatches: !!(el && el.src === window.SERVANTS_TALKING_HEADS.halvorsen.bark),
          barkPaused: el ? el.paused : null,
          barkMuted: el ? el.muted : null,
          musicLabel: musicBank16.activeLabel(audio) || ''
        };
      }, actorId);

      await ev(() => {
        restart(); hide();
        if (!wantSound) toggleSound();
        travelToZone('vcCouncilChamber', [940, 530], true);
        hide();
      });
      const musicBefore = await ev(() => ({ label: musicBank16.activeLabel(audio) || '', enabled: audio.enabled }));

      // 7a. Unrelated NPC bark (chamberMarsh) spawns float text ONLY, never triggers Halvorsen bark
      const marshBark = await triggerAmbientBarkFor('chamberMarsh');
      assert.equal(marshBark.modalOpen, false, '7a unrelated bark opens no popup');
      assert(marshBark.floats.some(f => f.id === 'chamberMarsh' && f.text === 'Stand steady under the skylight.'),
        '7a Marsh float text preserved');
      assert.equal(marshBark.hasBarkEl, false, '7a unrelated bark must not trigger Halvorsen voice');

      // 7b. chamberCorvus ambient bark spawns exact float text + voice-only audio (no popup, music untouched)
      const corvusBark = await triggerAmbientBarkFor('chamberCorvus');
      assert.equal(corvusBark.modalOpen, false, '7b Halvorsen ambient bark opens no modal/popup');
      assert(corvusBark.floats.some(f => f.id === 'chamberCorvus' && f.text === 'Section 9 shall not be diluted.'),
        '7b Halvorsen map float text preserved');
      assert.equal(corvusBark.hasBarkEl, true, '7b Halvorsen bark audio created');
      assert.equal(corvusBark.barkSrcMatches, true, '7b bark src matches halvorsen.bark data URI');
      await p.waitForFunction(() => {
        const el = window.getTalkingHeadBark2274?.();
        return !!el && !el.paused && el.readyState >= 1;
      });
      assert.equal(await ev(() => musicBank16.activeLabel(audio) || ''), musicBefore.label, '7b music unchanged');

      await ev(() => {
        const playing = window.getTalkingHeadBark2274();
        modal.dispatchEvent(new Event('close'));
        if (!playing || playing.paused || playing !== window.getTalkingHeadBark2274())
          throw Error('Delayed close interrupted a fresh ambient line');
      });

      // 7c. Anti-overlap: triggering chamberCorvus bark again while playing keeps single instance
      const noOverlap = await ev(() => {
        const first = window.getTalkingHeadBark2274();
        const second = window.playTalkingHeadBark2274('halvorsen');
        return first === second && !first.paused;
      });
      assert.equal(noOverlap, true, '7c active bark refuses overlapping second playback');

      // 7d. Mute stops active bark immediately and prevents bark audio while muted (float text still shows!)
      await key('m');
      assert.equal(await ev(() => window.getTalkingHeadBark2274()), null, '7d mute stops active bark immediately');
      const mutedBark = await triggerAmbientBarkFor('chamberCorvus');
      assert(mutedBark.floats.some(f => f.id === 'chamberCorvus' && f.text === 'Section 9 shall not be diluted.'),
        '7d map float text still shows while muted');
      assert.equal(mutedBark.hasBarkEl, false, '7d no bark audio plays while muted');
      await key('m');

      // 7e. Opening dialogue (other NPC OR Halvorsen) stops active bark immediately
      await triggerAmbientBarkFor('chamberCorvus');
      await p.waitForFunction(() => { const el = window.getTalkingHeadBark2274?.(); return !!el && !el.paused; });
      await ev(() => window.runZoneAction('vcCouncilChamber', 'chamberMarsh'));
      assert.equal(await ev(() => window.getTalkingHeadBark2274()), null, '7e opening dialogue stops bark immediately');
      await key('Escape');

      // 7f. Zone transition stops active bark immediately
      await triggerAmbientBarkFor('chamberCorvus');
      await p.waitForFunction(() => { const el = window.getTalkingHeadBark2274?.(); return !!el && !el.paused; });
      await ev(() => travelToZone('vcCouncil', [945, 535], true));
      assert.equal(await ev(() => window.getTalkingHeadBark2274()), null, '7f zone transition stops bark immediately');
      console.log('PASS 7 optional ambient bark (halvorsen.bark): text preserved, no popup/overlap, mute/dialogue/travel stop');
    } else {
      console.log('PASS 7 optional halvorsen.bark absent (13-clip-only build): ambient map bark unaffected');
    }
  });
}

async function runR05FallbackSuite(r05Script) {
  await withPage(indexHtml, r05Script, async ({ p, ev, key }) => {
    await ev(() => {
      restart(); hide();
      travelToZone('vcCouncilChamber', [940, 530], true);
      hide();
      state.story.chiefServant = true;
      state.story.patronCharterFound = true;
      state.story.districtLife = { version: 1, acts: {}, outcomes: {}, meetings: {}, sights: { sitting: true } };
      window.runZoneAction('vcCouncilChamber', 'chamberCorvus');
    });
    await p.waitForFunction(() => {
      const v = modal.querySelector('video[data-th-video]');
      return modal.open && v && v.readyState >= 1 && v.videoWidth === 624;
    });
    assert.equal(await ev(() => modal.querySelector('.th-stage').dataset.thVoiced), '1', 'R05 chief greeting voiced');
    await p.locator('.th-stage .choices button').filter({ hasText: 'Citizen Calloway' }).click();
    assert.deepEqual(await ev(() => ({
      voiced: modal.querySelector('.th-stage').dataset.thVoiced,
      hasVideo: !!modal.querySelector('video[data-th-video]'),
      hasStill: !!modal.querySelector('img[data-th-still]')
    })), { voiced: '0', hasVideo: false, hasStill: true }, 'R05 Calloway follow-up stays still');
    await ev(() => window.runZoneAction('vcCouncilChamber', 'chamberCorvus'));
    await p.locator('.th-stage .choices button').filter({ hasText: 'palm had a seat' }).click();
    assert.deepEqual(await ev(() => ({
      voiced: modal.querySelector('.th-stage').dataset.thVoiced,
      hasVideo: !!modal.querySelector('video[data-th-video]'),
      hasStill: !!modal.querySelector('img[data-th-still]')
    })), { voiced: '0', hasVideo: false, hasStill: true }, 'R05 DistrictLife palm stays still');
    await key('Escape');
    console.log('PASS R05 private fallback preserved in runtime');
  });
}

(async () => {
  if (targetArg) {
    await runR06Suite(targetArg, null, true);
    console.log('PASS ALL R06 Halvorsen checks (' + path.basename(targetArg) + ')');
    return;
  }
  const fixtureWithBark = makeTempSymlinkFixture({ withBark: true });
  const fixtureNoBark = makeTempSymlinkFixture({ withBark: false });
  try {
    const { r06Script, r05Script } = testPackerContract(fixtureWithBark, fixtureNoBark);
    await runR06Suite(indexHtml, r06Script, false);
    await runR05FallbackSuite(r05Script);
    console.log('PASS ALL R06 Halvorsen checks (temp symlink fixture + optional bark + R05 fallback)');
  } finally {
    fs.rmSync(fixtureWithBark, { recursive: true, force: true });
    fs.rmSync(fixtureNoBark, { recursive: true, force: true });
  }
})().catch(err => { console.error(err); process.exit(1); });
