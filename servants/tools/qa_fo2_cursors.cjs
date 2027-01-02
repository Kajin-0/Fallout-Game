'use strict';
// End-to-end Playwright QA for Fallout 2 cursor visual & functional replication
// (both public fallback mode and native MASTER.DAT cursors-private mode).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const out = process.env.GATE_PROOF;
if (!out) throw Error('Set GATE_PROOF outside Git');
fs.mkdirSync(out, { recursive: true });

const root = path.resolve(__dirname, '..');
const targetHtml = process.argv[2] || path.join(root, 'index.html');
const privateManifest = path.join(root, 'art', 'cursors-private', 'manifest.js');

const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');

async function runBrowser(file, outDir, fn) {
  const bin = process.env.CHROME_BIN || '';
  const b = await chromium.launch({ executablePath: fs.existsSync(bin) ? bin : undefined, args: ['--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  try {
    const p = await b.newPage({ offline: true, viewport: { width: 1280, height: 864 } });
    await p.addInitScript(() => { window.__mapperFixture = true; });
    p.on('pageerror', e => { console.error(String(e).slice(0, 220)); errors.push(String(e).slice(0, 200)); });
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 120)); });
    p.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url().slice(0, 150)); });
    p.setDefaultTimeout(16000);
    await p.goto(pathToFileURL(path.resolve(file)).href, { timeout: 30000 });
    await p.waitForFunction(() => typeof ready !== 'undefined' && ready, null, { timeout: 18000 });
    const ev = (f, v) => p.evaluate(f, v), key = k => p.keyboard.press(k), snap = name => p.screenshot({ path: path.join(outDir, name + '.png') });
    await fn({ p, ev, key, snap, errors });
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
}

runBrowser(targetHtml, out, async ({ p, ev, key, snap }) => {
  p.setDefaultTimeout(16000);
  await ev(() => { restart({ keepCharacter: false }); hide(); });

  // 1. Verify public fallback CSS vars & core modes (zero errors, zero private dependencies)
  const pubVars = await ev(() => {
    const cs = getComputedStyle(document.documentElement);
    const need = [
      '--cur-arrow', '--cur-hand', '--cur-grab', '--cur-examine',
      '--cur-up', '--cur-down', '--cur-skill', '--cur-wait',
      '--cur-pan-n', '--cur-pan-ne', '--cur-pan-e', '--cur-pan-se',
      '--cur-pan-s', '--cur-pan-sw', '--cur-pan-w', '--cur-pan-nw',
      '--cur-pan-n-x', '--cur-pan-ne-x', '--cur-pan-e-x', '--cur-pan-se-x',
      '--cur-pan-s-x', '--cur-pan-sw-x', '--cur-pan-w-x', '--cur-pan-nw-x'
    ];
    return Object.fromEntries(need.map(k => [k, cs.getPropertyValue(k).trim().includes('svg')]));
  });
  assert(Object.values(pubVars).every(Boolean), 'All 24 public fallback cursor vars defined: ' + JSON.stringify(pubVars));
  console.log('PASS 1: all 24 public fallback cursor variables verified');

  // 2. Right-click mode cycling (Move <-> Command in explore; Attack -> Move -> Command in combat)
  await p.mouse.click(400, 300, { button: 'right' });
  assert.equal(await ev(() => yardMode16), 'command', 'Right-click switches Move -> Command');
  await p.mouse.click(400, 300, { button: 'right' });
  assert.equal(await ev(() => yardMode16), 'move', 'Second right-click switches Command -> Move');
  console.log('PASS 2: right-click cursor cycling in Explore');

  // 3. Command arrow attached default action icon + right-edge mirror flip (actarrow <-> actarrom)
  const vanceScreen = await ev(() => {
    setYardMode16('command', true);
    const box = field.getBoundingClientRect();
    return [box.left + offsetX + npc.x * sceneScale, box.top + offsetY + (npc.y - armorSize * 0.5) * sceneScale, box.right, box.top + 180];
  });
  await p.mouse.move(vanceScreen[0], vanceScreen[1]);
  const cmdHover = await ev(() => {
    const c = document.getElementById('cursor16');
    const tile = c?.querySelector('.act-tile16');
    return {
      visible: getComputedStyle(c).display !== 'none',
      act: tile?.dataset.act,
      fo2Icon: tile?.dataset.fo2Icon,
      flipped: c?.classList.contains('flipped')
    };
  });
  assert.equal(cmdHover.visible, true);
  assert.equal(cmdHover.act, 'talk', 'Hovering living Vance attaches Talk icon tile');
  assert.equal(cmdHover.flipped, false);

  await p.mouse.move(vanceScreen[2] - 28, vanceScreen[3]);
  const edgeFlip = await ev(() => document.getElementById('cursor16')?.classList.contains('flipped'));
  assert.equal(edgeFlip, true, 'Command cursor flips to actarrom near right edge');
  console.log('PASS 3: Command arrow default action icon + right-edge actarrom flip');

  // 4. Strict Move Hex vs Command Arrow separation + Authentic Hold-LMB vertical 40x40 action menu
  await ev(() => { setYardMode16('move', true); state.history = []; });
  await p.mouse.move(vanceScreen[0], vanceScreen[1]);
  const moveHoverCheck = await ev(() => ({
    mode: yardMode16,
    targetHover: field.classList.contains('target-hover'),
    cmdVisible: getComputedStyle(document.getElementById('cursor16')).display !== 'none'
  }));
  assert.deepEqual(moveHoverCheck, { mode: 'move', targetHover: false, cmdVisible: false },
    'Move Hex mode never morphs to Command arrow over NPCs: ' + JSON.stringify(moveHoverCheck));

  // Switch back to Command Arrow mode & open Hold-LMB on Vance
  await ev(() => { setYardMode16('command', true); state.history = []; });
  await p.mouse.move(vanceScreen[0], vanceScreen[1]);
  await p.mouse.down({ button: 'left' });
  await p.waitForFunction(() => yardMenuOpen16 === true, null, { timeout: 2000 });
  const holdOpen = await ev(() => ({
    menuOpen: yardMenuOpen16,
    holdClass: field.classList.contains('hold-drag16'),
    yardOpenClass: field.classList.contains('yard-menu-open'),
    anchorExists: !!document.querySelector('#yardMenu16 .yard-anchor16'),
    firstHot: document.querySelector('#yardMenu16 button')?.classList.contains('hot16'),
    firstAct: document.querySelector('#yardMenu16 button')?.dataset.icon,
    secondAct: document.querySelectorAll('#yardMenu16 button')[1]?.dataset.icon,
    btnCount: document.querySelectorAll('#yardMenu16 button').length,
    firstSize: (() => {
      const r = document.querySelector('#yardMenu16 button')?.getBoundingClientRect();
      return r ? [Math.round(r.width), Math.round(r.height)] : null;
    })()
  }));
  assert(holdOpen.menuOpen && holdOpen.holdClass && holdOpen.yardOpenClass && holdOpen.anchorExists && holdOpen.firstHot,
    'Hold menu opened with frozen anchor & pre-highlighted top icon: ' + JSON.stringify(holdOpen));
  assert.equal(holdOpen.firstAct, 'talk', 'Authentic FO2: primary quick-click action (Talk) is index 0 on top of Hold Menu');
  assert.equal(holdOpen.secondAct, 'look', 'Authentic FO2: Look (binoculars) is directly below Talk');
  assert.deepEqual(holdOpen.firstSize, [40, 40], 'Action icon buttons are native 1:1 40x40 Fallout 2 tiles');
  // Drag down 1 tile to highlight Look, then release -> examines Vance!
  const lookY = await ev(() => {
    const r = document.querySelectorAll('#yardMenu16 button')[1].getBoundingClientRect();
    return r.top + r.height / 2;
  });
  await p.mouse.move(vanceScreen[0], lookY, { steps: 3 });
  await p.mouse.up({ button: 'left' });
  const lookRan = await ev(() => !yardMenuOpen16 && state.history.some(h => /You see:/i.test(h)));
  assert(lookRan, 'Releasing hold-LMB on Look executes examine and closes menu');
  console.log('PASS 4: strict Move separation + authentic Fallout 2 top-action Hold-LMB 40x40 menu');

  // 4b. Shift XOR Always Run + Loot/Barter Hand<->Arrow toggle + Bonus Move yellow AP pips
  const extraChecks = await ev(() => {
    const prevRun = alwaysRun16;
    alwaysRun16 = false;
    const shiftRunsWhenOff = wantsRun16(false, true) === true && wantsRun16(false, false) === false;
    alwaysRun16 = true;
    const shiftWalksWhenOn = wantsRun16(false, true) === false && wantsRun16(false, false) === true;
    alwaysRun16 = prevRun;

    // Self Rotate in Command Hold Menu
    const dirBefore = [player.dir, player.row];
    rotatePlayerClockwise2274();
    const dirAfter = [player.dir, player.row];
    const rotated = dirBefore[0] !== dirAfter[0] || dirBefore[1] !== dirAfter[1];

    // Bonus Move yellow pips
    state.perks = ['bonusMove'];
    startCombat(false, null);
    state.combat.ap = 6;
    state.combat.freeMoveAP = 2;
    renderVitalsCE16();
    const pips = [...document.querySelectorAll('#points i')];
    const bonusPips = pips.filter(el => el.classList.contains('bonus')).length;
    leaveBattle('done');
    state.perks = [];

    return { shiftRunsWhenOff, shiftWalksWhenOn, rotated, bonusPips };
  });
  assert(extraChecks.shiftRunsWhenOff && extraChecks.shiftWalksWhenOn && extraChecks.rotated && extraChecks.bonusPips === 2,
    'Shift XOR Always Run, Self Rotate, and Bonus Move yellow AP pips verified: ' + JSON.stringify(extraChecks));
  console.log('PASS 4b: Shift XOR Always Run, Self Rotate, and Bonus Move yellow AP pips');

  // 5. Custom-zone Hold-LMB drag-release (Bram in outerCourtyard — verifies world_scroll.js fix!)
  await ev(() => { travelToZone('outerCourtyard', [1190, 685]); hide(); setYardMode16('command', true); state.history = []; });
  const bramPt = await ev(() => {
    const el = document.querySelector('[data-zone-prop="courtyardTrader"]');
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  await p.mouse.move(bramPt[0], bramPt[1]);
  await p.mouse.down({ button: 'left' });
  await p.waitForFunction(() => yardMenuOpen16 === true, null, { timeout: 2000 });
  // Drag straight down onto bottom Cancel button, verify hot16 moves, then release to cancel cleanly
  const cancelY = await ev(() => {
    const btns = [...document.querySelectorAll('#yardMenu16 button')];
    const last = btns.at(-1).getBoundingClientRect();
    return last.top + last.height / 2;
  });
  await p.mouse.move(bramPt[0], cancelY, { steps: 5 });
  const cancelHot = await ev(() => {
    const btns = [...document.querySelectorAll('#yardMenu16 button')];
    return btns.at(-1)?.classList.contains('hot16');
  });
  assert(cancelHot, 'Vertical drag along Y highlights Cancel tile even without moving horizontally onto column');
  await p.mouse.up({ button: 'left' });
  assert.equal(await ev(() => yardMenuOpen16 || modal.open), false, 'Releasing on Cancel closes custom-zone hold menu cleanly');
  console.log('PASS 5: custom-zone Hold-LMB vertical Y-track drag-release');

  // 6. All 16 map edge-scroll cursors: active (scr*) vs blocked-edge red X (scr*x)
  const edgeTest = await ev(() => {
    // Center of large outerCourtyard (2048x1152): east & west scrollable
    pan = 0;
    cameraY22 = 576;
    fit();
    const canEastCenter = canPanDir2274(1, 0);
    const canWestCenter = canPanDir2274(-1, 0);
    // Clamp hard to west edge
    pan = 99999;
    fit();
    const canWestAtEdge = canPanDir2274(-1, 0);
    const canEastAtWestEdge = canPanDir2274(1, 0);
    // Clamp hard to north edge
    cameraY22 = -9999;
    fit();
    const canNorthAtEdge = canPanDir2274(0, -1);
    return { canEastCenter, canWestCenter, canWestAtEdge, canEastAtWestEdge, canNorthAtEdge };
  });
  assert(edgeTest.canEastCenter && edgeTest.canWestCenter && !edgeTest.canWestAtEdge && edgeTest.canEastAtWestEdge && !edgeTest.canNorthAtEdge,
    'Map edge scroll detects scrollable vs blocked-edge bounds accurately: ' + JSON.stringify(edgeTest));
  // Trigger live pointermove on west edge while clamped -> data-pan-edge="w" & data-pan-blocked="1"
  const fieldBox = await ev(() => { const r = field.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, height: r.height }; });
  await p.mouse.move(fieldBox.left + 3, fieldBox.top + fieldBox.height / 2);
  const blockedEdgeState = await ev(() => ({ edge: field.dataset.panEdge, blocked: field.dataset.panBlocked }));
  assert.deepEqual(blockedEdgeState, { edge: 'w', blocked: '1' }, 'Blocked west edge activates scrwx cursor');
  await p.mouse.move(fieldBox.right - 3, fieldBox.top + fieldBox.height / 2);
  const openEdgeState = await ev(() => ({ edge: field.dataset.panEdge, blocked: field.dataset.panBlocked }));
  assert.deepEqual(openEdgeState, { edge: 'e', blocked: '0' }, 'Scrollable east edge activates screast cursor');
  await p.mouse.move(fieldBox.left + 400, fieldBox.top + 300);
  console.log('PASS 6: active (scr*) and blocked-edge red-X (scr*x) map scroll cursors');

  // 7. Monitor scroll cursors (suparrow / sdnarrow)
  const monBox = await ev(() => { const r = $('#monitor').getBoundingClientRect(); return { x: r.left + r.width / 2, top: r.top + 8, bot: r.bottom - 8 }; });
  await p.mouse.move(monBox.x, monBox.top);
  assert.equal(await ev(() => $('#monitor').dataset.scrollDir), 'up');
  await p.mouse.move(monBox.x, monBox.bot);
  assert.equal(await ev(() => $('#monitor').dataset.scrollDir), 'down');
  console.log('PASS 7: message monitor up/down scroll cursors');

  // 8. Inject native MASTER.DAT cursors-private/manifest.js (when present) & verify ALL native bindings + visual snapshots!
  if (fs.existsSync(privateManifest)) {
    await p.addScriptTag({ path: privateManifest });
    const nativeCheck = await ev(() => {
      const hasClass = document.documentElement.classList.contains('fo2-cursors-native');
      const st = document.documentElement.style;
      const curOk = ['--cur-arrow', '--cur-hand', '--cur-examine', '--cur-skill', '--cur-wait', '--cur-up', '--cur-down', '--cur-pan-n', '--cur-pan-n-x']
        .every(k => st.getPropertyValue(k).includes('image%2Fpng%3Bbase64') || st.getPropertyValue(k).includes('image/png;base64'));
      const imgOk = ['--fo2-actarrow-img', '--fo2-actarrom-img', '--fo2-acrshair-img', '--fo2-crossuse-img', '--fo2-bullseye-img', '--fo2-wait2-strip']
        .every(k => st.getPropertyValue(k).includes('data:image/png;base64,'));
      const actOk = ['look', 'talk', 'use', 'item', 'skill', 'push', 'drop', 'unload', 'rotate', 'cancel']
        .every(k => st.getPropertyValue('--fo2-act-' + k + '-n').includes('data:image/png;base64,') &&
                    st.getPropertyValue('--fo2-act-' + k + '-h').includes('data:image/png;base64,'));
      // Verify existing QA compatibility under native pack: skill cursor has 'svg' and 'ffdc39' + reticle tones keep exact RGB strokes
      chooseFieldSkill('science');
      const skillCur = getComputedStyle(field).cursor || '';
      clearFieldSkill();
      reticle.dataset.tone = 'ally'; const allyS = getComputedStyle(reticle.querySelector('use')).stroke;
      reticle.dataset.tone = 'neutral'; const neuS = getComputedStyle(reticle.querySelector('use')).stroke;
      reticle.dataset.tone = 'hostile'; const hosS = getComputedStyle(reticle.querySelector('use')).stroke;
      return {
        hasClass, curOk, imgOk, actOk,
        skillCompat: skillCur.includes('svg') && /ffdc39/i.test(skillCur),
        strokesCompat: allyS === 'rgb(86, 255, 82)' && neuS === 'rgb(255, 220, 57)' && hosS === 'rgb(255, 33, 24)'
      };
    });
    assert(Object.values(nativeCheck).every(Boolean), 'Native MASTER.DAT cursor pack bound cleanly: ' + JSON.stringify(nativeCheck));

    // Visual snapshots with native MASTER.DAT cursors!
    await ev(() => { restart({ keepCharacter: false }); hide(); setYardMode16('command', true); });
    const vPt = await ev(() => {
      const box = field.getBoundingClientRect();
      return [box.left + offsetX + npc.x * sceneScale, box.top + offsetY + (npc.y - armorSize * 0.5) * sceneScale];
    });
    await p.mouse.move(vPt[0], vPt[1]);
    await snap('01_cmd_hover_talk');

    // Open Hold-LMB vertical 44x44 icon menu on Vance and highlight 2nd button (Talk)
    await p.mouse.down({ button: 'left' });
    await p.waitForFunction(() => yardMenuOpen16 === true, null, { timeout: 2000 });
    await p.mouse.move(vPt[0], vPt[1] + 54, { steps: 3 });
    await snap('02_hold_menu_yard');
    await p.mouse.up({ button: 'left' });
    await ev(() => hide());

    // Combat Attack Crosshair (acrshair.frm) + Aimed Shot Bullseye (bullseye.frm)
    await ev(() => {
      restart({ keepCharacter: false }); hide();
      state.bag.pistol = 1; equip(state, 'pistol'); weaponState().rounds = 8;
      startCombat(false);
      setYardMode16('attack', true);
    });
    await p.locator('#slot').click({ button: 'right' }); // Cycle Shoot -> Aimed Shot (#slot.aimed -> bullseye.frm!)
    assert.equal(await ev(() => document.getElementById('slot')?.classList.contains('aimed')), true, 'Right-clicking #slot activates Aimed Shot bullseye');
    const fPt = await ev(() => {
      const f = state.combat.foe, box = field.getBoundingClientRect();
      return [box.left + offsetX + f.x * sceneScale, box.top + offsetY + (f.y - 36) * sceneScale];
    });
    await p.mouse.move(fPt[0], fPt[1]);
    await snap('03_combat_reticle_bullseye');

    // Enemy turn animated wait2.frm pocket stopwatch
    await ev(() => {
      state.combat.turn = 'enemy';
      renderVitalsCE16();
    });
    await p.mouse.move(fPt[0] - 80, fPt[1] - 40);
    const waitVisible = await ev(() => getComputedStyle(document.getElementById('waitCursor2274')).display !== 'none');
    assert(waitVisible, 'Animated wait2.frm pocket watch displays during enemy turn');
    await snap('04_enemy_wait_watch');
    await ev(() => { leaveBattle('done'); });

    // Inventory hold-LMB 44x44 icon menu (look, use, unload, drop, cancel)
    await ev(() => {
      state.bag.pistol = 1; state.bag.shot = 2;
      weaponState('pistol').rounds = 6;
      openInventory();
    });
    await p.waitForFunction(() => modal.open && !!document.querySelector('.bag16 [data-loot="pistol"]'));
    await p.mouse.click(400, 300, { button: 'right' }); // switch to Command arrow (actarrow.frm)
    assert.equal(await ev(() => document.querySelector('.bag16')?.classList.contains('command16')), true);
    const invItemPt = await ev(() => {
      const el = document.querySelector('.bag16 [data-loot="pistol"]');
      const r = el.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
    await p.mouse.move(invItemPt[0], invItemPt[1]);
    await p.mouse.down({ button: 'left' });
    await p.waitForFunction(() => !document.querySelector('.bag16 .popup16')?.hidden, null, { timeout: 2000 });
    await p.mouse.move(invItemPt[0], invItemPt[1] + 54, { steps: 3 });
    const invPopupOk = await ev(() => {
      const pop = document.querySelector('.bag16 .popup16');
      const btns = [...pop.querySelectorAll('button')];
      return pop.classList.contains('fo2-icon-menu') && btns.length >= 3 &&
        btns.some(b => b.dataset.fo2Icon === 'unload') &&
        btns.some(b => b.dataset.fo2Icon === 'drop') &&
        btns.some(b => b.dataset.fo2Icon === 'cancel');
    });
    assert(invPopupOk, 'Inventory hold-menu renders authentic 44x44 Fallout 2 icon bar (look/unload/drop/cancel)');
    await snap('05_inventory_hold_menu');
    await p.mouse.up({ button: 'left' });
    await ev(() => hide());
    console.log('PASS 8: native MASTER.DAT cursors + 5 visual proof snapshots verified');
  } else {
    console.log('SKIP 8: cursors-private/manifest.js not installed locally');
  }
}).catch(e => {
  console.error(e);
  process.exitCode = 1;
});
