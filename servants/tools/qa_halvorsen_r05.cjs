'use strict';
// Focused regression test for R05 Halvorsen (chamberCorvus) talking head & graceful fallback.
// Usage: node servants/tools/qa_halvorsen_r05.cjs [path/to/index_or_packed_private_sfx.html]
// Optional GATE_PROOF=/tmp/dir saves proof screenshots strictly outside Git.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const target = process.argv[2] || path.resolve(__dirname, '../index.html');
const proofDir = process.env.GATE_PROOF || '';
const runDir = proofDir || fs.mkdtempSync(path.join(os.tmpdir(), 'qa-halvorsen-r05-'));
fs.mkdirSync(runDir, { recursive: true });

async function withPage(file, out, fn) {
  const bin = process.env.CHROME_BIN || '';
  const b = await chromium.launch({
    executablePath: fs.existsSync(bin) ? bin : undefined,
    args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required']
  });
  const errors = [];
  try {
    const p = await b.newPage({ offline: true, viewport: { width: 1280, height: 864 } });
    p.on('pageerror', e => { console.error(String(e).slice(0, 220)); errors.push('pageerror: ' + String(e).slice(0, 200)); });
    p.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text().slice(0, 120)); });
    p.on('request', r => { if (/^https?:/.test(r.url())) errors.push('network: ' + r.url().slice(0, 150)); });
    p.setDefaultTimeout(16000);
    await p.goto(pathToFileURL(path.resolve(file)).href, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForFunction(() => typeof ready !== 'undefined' && ready, null, { timeout: 90000 });
    const ev = (f, v) => p.evaluate(f, v);
    const key = k => p.keyboard.press(k);
    const snap = name => p.screenshot({ path: path.join(out, name + '.png') });
    await fn({ p, ev, key, snap, errors });
    assert.deepEqual(errors, [], 'Zero browser/console/network errors');
  } finally {
    await b.close();
  }
}

(async () => {
  try {
    await withPage(target, runDir, async ({ p, ev, key, snap }) => {
      await ev(() => { restart(); hide(); });

      const env = await ev(() => ({
        hasTH: !!(window.SERVANTS_TALKING_HEADS && window.SERVANTS_TALKING_HEADS.halvorsen),
        thKeys: Object.keys(window.SERVANTS_TALKING_HEADS?.halvorsen || {}),
        sfxCount: Object.keys(window.LAST_DRAW_BAKED_SFX || {}).length
      }));

      // Mode A: Graceful normal fallback when private talking-head media is absent
      if (!env.hasTH) {
        await ev(() => {
          travelToZone('vcCouncilChamber', [940, 530], true);
          state.story.chiefServant = true;
          window.runZoneAction('vcCouncilChamber', 'chamberCorvus');
        });
        const fb = await ev(() => ({
          open: modal.open,
          talkhead: modal.classList.contains('talkhead2274'),
          hasCanvas: !!modal.querySelector('canvas#speaker'),
          hasStage: !!modal.querySelector('.th-stage'),
          hasVideo: !!modal.querySelector('video[data-th-video]'),
          text: pane.textContent,
          choices: [...pane.querySelectorAll('.choices button')].map(b => b.textContent.trim())
        }));
        assert.equal(fb.open, true, 'Fallback modal must open');
        assert.equal(fb.talkhead, false, 'Fallback must not apply talkhead2274 class');
        assert.equal(fb.hasCanvas, true, 'Fallback must render standard portrait canvas');
        assert.equal(fb.hasStage, false, 'Fallback must not render .th-stage');
        assert.equal(fb.hasVideo, false, 'Fallback must not mount video');
        assert(fb.text.includes('Lindner speaks highly of your pragmatism, Thirteen. Step up to the lectern — Vault City rewards servants who understand order.'), 'Exact chiefServant text preserved in fallback');
        assert(fb.choices.some(c => c.includes('Save your speech for the gavel.')), 'Exact choices preserved in fallback');
        await key('Escape');
        assert.equal(await ev(() => modal.open), false, 'Escape closes fallback dialogue');

        // Verify Skilldex still opens cleanly in fallback mode
        await key('s');
        assert.equal(await ev(() => modal.open && modal.classList.contains('skilldex') && pane.querySelectorAll('output').length === 8), true, 'Skilldex preserved in fallback');
        await key('s');
        assert.equal(await ev(() => modal.open), false, 'Skilldex closes cleanly in fallback');
        console.log('PASS R05 graceful fallback mode (' + path.basename(target) + ')');
        return;
      }

      // Mode B: Packed Private SFX + R05 Halvorsen Talking Head
      assert(env.sfxCount >= 70, 'Private SFX build must have baked SFX, got ' + env.sfxCount);
      assert.deepEqual(env.thKeys.sort(), ['frame', 'lit', 'voice'], 'Packed Halvorsen media keys');

      const enterChamber = () => ev(() => {
        travelToZone('vcCouncilChamber', [940, 530], true);
        hide();
      });

      // 1. Non-chiefServant greeting -> lit.png still ONLY (NO video) + geometry calibration
      await enterChamber();
      await ev(() => {
        state.story.chiefServant = false;
        state.caps = 345;
        window.runZoneAction('vcCouncilChamber', 'chamberCorvus');
      });
      await p.waitForFunction(() => {
        const f = modal.querySelector('.th-frame'), s = modal.querySelector('img[data-th-still]');
        return modal.open && f?.complete && f.naturalWidth === 1536 && s?.complete && s.naturalWidth === 624;
      });
      const stillState = await ev(() => {
        const stage = modal.querySelector('.th-stage');
        const sr = stage.getBoundingClientRect();
        const norm = sel => {
          const r = stage.querySelector(sel).getBoundingClientRect();
          return {
            x: Math.round(((r.left - sr.left) / sr.width) * 1536),
            y: Math.round(((r.top - sr.top) / sr.height) * 1170),
            w: Math.round((r.width / sr.width) * 1536),
            h: Math.round((r.height / sr.height) * 1170)
          };
        };
        return {
          voiced: stage.dataset.thVoiced,
          hasVideo: !!stage.querySelector('video[data-th-video]'),
          hasStill: !!stage.querySelector('img[data-th-still]'),
          frameDim: [stage.querySelector('.th-frame').naturalWidth, stage.querySelector('.th-frame').naturalHeight],
          stillDim: [stage.querySelector('img[data-th-still]').naturalWidth, stage.querySelector('img[data-th-still]').naturalHeight],
          npcText: stage.querySelector('.th-npc').textContent,
          capsText: stage.querySelector('.th-caps').textContent,
          choices: [...stage.querySelectorAll('.choices button')].map(b => b.textContent.trim()),
          aperture: norm('.th-aperture'),
          npcBox: norm('.th-npc'),
          repliesBox: norm('.choices')
        };
      });
      assert.equal(stillState.voiced, '0', 'Non-chiefServant must not be voiced');
      assert.equal(stillState.hasVideo, false, 'Non-chiefServant must NOT mount <video>');
      assert.equal(stillState.hasStill, true, 'Non-chiefServant must render lit.png still');
      assert.deepEqual(stillState.frameDim, [1536, 1170], 'frame.webp dimensions');
      assert.deepEqual(stillState.stillDim, [624, 320], 'lit.png dimensions');
      assert.equal(stillState.capsText, '$345', 'Live caps readout');
      assert(stillState.npcText.includes('Wearing Vault 13 colors inside First Citizen Lynette’s own Council Chamber'), 'Exact non-chiefServant greeting preserved');
      assert(stillState.choices.some(c => c.includes('Section 9 is legalized slavery')), 'Exact choice 1 preserved');
      assert(stillState.choices.some(c => c.includes('Save your speech for the gavel.')), 'Exact exit choice preserved');

      const near = (actual, expected, label) => {
        for (const k of ['x', 'y', 'w', 'h']) {
          assert(Math.abs(actual[k] - expected[k]) <= 4,
            `${label}.${k} expected ${expected[k]}±4, got ${actual[k]}`);
        }
      };
      near(stillState.aperture, { x: 300, y: 46, w: 944, h: 484 }, 'aperture');
      near(stillState.npcBox, { x: 315, y: 566, w: 936, h: 110 }, 'npcPanel');
      near(stillState.repliesBox, { x: 290, y: 812, w: 956, h: 245 }, 'repliesPanel');
      if (proofDir) await snap('r05_still');
      console.log('PASS 1 non-chiefServant still portrait + calibrated geometry', JSON.stringify({
        aperture: stillState.aperture, npcBox: stillState.npcBox, repliesBox: stillState.repliesBox
      }));

      // 2. chiefServant greeting ("Step up to the lectern") -> voice.mp4 + scroll + hover/focus highlight
      await ev(() => {
        if (!wantSound) toggleSound();
        state.story.chiefServant = true;
        state.story.murderStage = 1;
        state.story.murderClues = { a: true, b: true };
        state.story.murderOutcome = null;
        state.story.patronCharterFound = true;
        state.story.citizenshipPassed = true;
        state.story.metHalden = true;
        state.caps = 412;
        window.runZoneAction('vcCouncilChamber', 'chamberCorvus');
      });
      await p.waitForFunction(() => {
        const v = modal.querySelector('video[data-th-video]');
        return modal.open && v && v.readyState >= 1 && v.videoWidth === 624 && v.videoHeight === 320;
      });
      const voicedState = await ev(() => {
        const stage = modal.querySelector('.th-stage');
        const v = stage.querySelector('video[data-th-video]');
        const list = stage.querySelector('.choices');
        const btns = [...list.querySelectorAll('button')];
        const firstBtn = btns[0];
        const bgNormal = getComputedStyle(btns[1]).backgroundColor;
        const rects = btns.map(b => b.getBoundingClientRect());
        const noOverlap = rects.every((r, i) => i === 0 || r.top >= rects[i - 1].bottom - 0.5);
        const flexShrinkZero = btns.every(b => getComputedStyle(b).flexShrink === '0');
        list.scrollTop = 999;
        const scrolledTop = list.scrollTop;
        list.scrollTop = 0;
        return {
          voiced: stage.dataset.thVoiced,
          hasStill: !!stage.querySelector('img[data-th-still]'),
          srcIsMp4: v.src.startsWith('data:video/mp4;base64,'),
          posterIsLit: v.poster === window.SERVANTS_TALKING_HEADS.halvorsen.lit,
          dim: [v.videoWidth, v.videoHeight],
          duration: v.duration,
          muted: v.muted,
          npcText: stage.querySelector('.th-npc').textContent,
          capsText: stage.querySelector('.th-caps').textContent,
          choiceCount: btns.length,
          scrollHeight: list.scrollHeight,
          clientHeight: list.clientHeight,
          scrolledTop,
          noOverlap,
          flexShrinkZero,
          bgNormal,
          firstFocused: document.activeElement === firstBtn
        };
      });
      assert.equal(voicedState.voiced, '1', 'chiefServant lectern greeting must be voiced');
      assert.equal(voicedState.hasStill, false, 'Voiced greeting renders <video>, not <img>');
      assert.equal(voicedState.srcIsMp4, true, 'Video src must be baked MP4');
      assert.equal(voicedState.posterIsLit, true, 'Video poster must be lit.png');
      assert.deepEqual(voicedState.dim, [624, 320], 'voice.mp4 video dimensions');
      assert(voicedState.duration > 5 && voicedState.duration < 20, 'voice.mp4 duration ~10s, got ' + voicedState.duration);
      assert.equal(voicedState.muted, false, 'Audio unmuted when wantSound is true');
      assert.equal(voicedState.capsText, '$412', 'Live caps $412');
      assert(voicedState.npcText.includes('Lindner speaks highly of your pragmatism, Thirteen. Step up to the lectern — Vault City rewards servants who understand order.'), 'Exact chiefServant lectern greeting preserved');
      assert.equal(voicedState.choiceCount, 8, 'All 8 replies present in stress case');
      assert.equal(voicedState.flexShrinkZero, true, 'Reply buttons must have flex-shrink: 0');
      assert.equal(voicedState.noOverlap, true, 'Long reply buttons must scroll without overlapping');
      assert(voicedState.scrollHeight > voicedState.clientHeight && voicedState.scrolledTop > 0, 'Replies box scrolls cleanly');
      await p.locator('.th-stage .choices button').nth(1).hover();
      await ev(() => Promise.all(modal.querySelectorAll('.th-stage .choices button')[1].getAnimations().map(a => a.finished)));
      const hoverBg = await ev(() => getComputedStyle(modal.querySelectorAll('.th-stage .choices button')[1]).backgroundColor);
      assert.notEqual(hoverBg, voicedState.bgNormal, 'Hover highlight changes reply background');
      if (proofDir) await snap('r05_voiced');
      console.log('PASS 2 chiefServant voice.mp4 + scroll + hover highlight + exact text');

      // 3. Respect sound setting (live toggle M + reopen while muted)
      await key('m');
      assert.deepEqual(await ev(() => ({ wantSound, muted: modal.querySelector('video[data-th-video]').muted })),
        { wantSound: false, muted: true }, 'Muting sound immediately mutes talking-head video');
      await ev(() => window.runZoneAction('vcCouncilChamber', 'chamberCorvus'));
      await p.waitForFunction(() => !!modal.querySelector('video[data-th-video]'));
      assert.equal(await ev(() => modal.querySelector('video[data-th-video]').muted), true, 'Re-opened video respects muted setting');
      await key('m');
      assert.deepEqual(await ev(() => ({ wantSound, muted: modal.querySelector('video[data-th-video]').muted })),
        { wantSound: true, muted: false }, 'Unmuting immediately unmutes talking-head video');
      console.log('PASS 3 sound setting live sync & reopen persistence');

      // 4. Review replay (button + hotkey R) & Barter denied feedback
      await ev(() => { const v = modal.querySelector('video[data-th-video]'); v.pause(); v.currentTime = 3.5; });
      await p.locator('.th-review').click();
      assert(await ev(() => modal.querySelector('video[data-th-video]').currentTime < 1.0), 'Review button rewinds voice.mp4');
      await ev(() => { const v = modal.querySelector('video[data-th-video]'); v.pause(); v.currentTime = 3.5; });
      await key('r');
      assert(await ev(() => modal.querySelector('video[data-th-video]').currentTime < 1.0), 'R hotkey rewinds voice.mp4');
      await p.locator('.th-barter').click();
      assert(await ev(() => modal.querySelector('.th-note').hidden && modal.querySelector('.th-npc').textContent.includes('will not barter')),
        'Barter button shows Fallout 2 refusal inside main NPC text box');
      await p.locator('.th-review').click();
      assert(await ev(() => modal.querySelector('.th-npc').textContent.includes('Step up to the lectern')),
        'Review restores NPC dialogue text after barter refusal');
      console.log('PASS 4 Review replay (click + R) & Barter feedback');

      // 5. Follow-up branch ("Step up to the lectern if you dare") MUST stay lit.png still (NO video)
      await p.locator('.th-stage .choices button').filter({ hasText: 'Citizen Calloway' }).click();
      const followUp = await ev(() => ({
        voiced: modal.querySelector('.th-stage')?.dataset.thVoiced,
        hasVideo: !!modal.querySelector('video[data-th-video]'),
        hasStill: !!modal.querySelector('img[data-th-still]'),
        text: modal.querySelector('.th-npc')?.textContent || ''
      }));
      assert.equal(followUp.voiced, '0', 'Calloway Charter follow-up must NOT replay voice.mp4');
      assert.equal(followUp.hasVideo, false, 'Follow-up branch must have zero <video>');
      assert.equal(followUp.hasStill, true, 'Follow-up branch must show lit.png still');
      assert(followUp.text.includes('Step up to the lectern if you dare'), 'Exact follow-up line preserved');
      console.log('PASS 5 follow-up lectern branch uses lit.png still only');

      // 6. Keyboard '1' blackmail choice -> stops video, updates live caps (+200), closes via '1'
      await ev(() => window.runZoneAction('vcCouncilChamber', 'chamberCorvus'));
      await p.waitForFunction(() => !!modal.querySelector('video[data-th-video]'));
      await key('1');
      const blackmail = await ev(() => ({
        caps: state.caps,
        capsText: modal.querySelector('.th-caps')?.textContent,
        voiced: modal.querySelector('.th-stage')?.dataset.thVoiced,
        hasVideo: !!modal.querySelector('video[data-th-video]'),
        hasStill: !!modal.querySelector('img[data-th-still]'),
        text: modal.querySelector('.th-npc')?.textContent || ''
      }));
      assert.equal(blackmail.caps, 612, 'Blackmail awards +200 caps');
      assert.equal(blackmail.capsText, '$612', 'Live caps readout updates to $612');
      assert.equal(blackmail.voiced, '0', 'Quiet Arrangement follow-up uses still');
      assert.equal(blackmail.hasVideo, false, 'Transition stopped & removed <video>');
      assert.equal(blackmail.hasStill, true, 'Follow-up displays lit.png still');
      assert(blackmail.text.includes('Two hundred caps from my private stipend'), 'Exact Quiet Arrangement line');
      await p.locator('.th-stage .choices button', { hasText: 'Pocket 200 caps.' }).click();
      assert.equal(await ev(() => modal.open), false, 'Exit reply closes final follow-up cleanly');
      console.log('PASS 6 keyboard 1 selection, live caps update, video stop on choice');

      // 7. Escape hide & zone travel stop video cleanly
      await ev(() => window.runZoneAction('vcCouncilChamber', 'chamberCorvus'));
      await p.waitForFunction(() => !!modal.querySelector('video[data-th-video]'));
      await key('Escape');
      assert.deepEqual(await ev(() => ({ open: modal.open, vids: document.querySelectorAll('video[data-th-video]').length })),
        { open: false, vids: 0 }, 'Escape closes and cleans up talking-head video');

      await ev(() => window.runZoneAction('vcCouncilChamber', 'chamberCorvus'));
      await p.waitForFunction(() => !!modal.querySelector('video[data-th-video]'));
      await ev(() => travelToZone('vcCouncil', [945, 535], true));
      assert.deepEqual(await ev(() => ({
        zone: window.ACTIVE_ZONE_ID,
        playing: [...document.querySelectorAll('video[data-th-video]')].filter(v => !v.paused).length,
        srcs: [...document.querySelectorAll('video[data-th-video]')].filter(v => v.getAttribute('src')).length
      })), { zone: 'vcCouncil', playing: 0, srcs: 0 }, 'Zone transition stops talking-head video');
      console.log('PASS 7 Escape & zone transition stop video cleanly');

      // 8. Other NPCs (chamberMarsh) & existing Skilldex preserved
      await enterChamber();
      await ev(() => window.runZoneAction('vcCouncilChamber', 'chamberMarsh'));
      assert.deepEqual(await ev(() => ({
        open: modal.open,
        talkhead: modal.classList.contains('talkhead2274'),
        hasCanvas: !!modal.querySelector('canvas#speaker'),
        hasStage: !!modal.querySelector('.th-stage')
      })), { open: true, talkhead: false, hasCanvas: true, hasStage: false }, 'chamberMarsh stays normal dialogue');
      await key('Escape');

      await key('s');
      assert.equal(await ev(() => modal.open && modal.classList.contains('skilldex') &&
        modal.dataset.plate === 'ui_skilldex_plate' && pane.querySelectorAll('output').length === 8 &&
        !!modal.querySelector('.sdx-cancel .sdx-lamp')), true, 'Existing Skilldex UI preserved');
      await key('s');
      assert.equal(await ev(() => modal.open), false, 'Skilldex closes cleanly');

      console.log('PASS ALL R05 Halvorsen talking head regression checks (' + path.basename(target) + ')');
    });
  } finally {
    if (!proofDir) fs.rmSync(runDir, { recursive: true, force: true });
  }
})().catch(err => { console.error(err); process.exit(1); });
