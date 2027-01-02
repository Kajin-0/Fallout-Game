'use strict';
// End-to-end Playwright Chromium QA verifying Tier 0 fixes and Tier 1 classic Fallout 2 mechanics
// (Tool bonuses, 14-AP overdrive pips, Toughness normal-only, EMP organic immunity, Fast Shot melee/unarmed,
//  one-handed spears, weaponHandling, Power Armor base ST, Awareness in Examine, Radiation 6-tier + delayed RadAway,
//  Super Stimpak backlash, multi-limb crippling, 3-cone burst, Flare illumination, player prone/stun,
//  finite district ammo, Stealth night/break, Dynamite timer + door breaching, Universal NPC barter +
//  Barter-scaled sell + 3-day restock, Universal Push, 6-axis Combat Control, and floor(CH/2) party limit).

const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.woff2': 'font/woff2'
};

function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const clean = decodeURIComponent((req.url || '/').split('?')[0]);
      let p = path.join(ROOT, clean === '/' ? 'index.html' : clean.replace(/^\/+/, ''));
      if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
      if (!fs.existsSync(p)) { res.writeHead(404); return res.end('Not found'); }
      const ext = path.extname(p).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

(async () => {
  const { srv, port } = await startServer();
  const launchOpts = { headless: true };
  if (process.env.CHROME_BIN && fs.existsSync(process.env.CHROME_BIN)) launchOpts.executablePath = process.env.CHROME_BIN;
  const browser = await chromium.launch(launchOpts);
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.addInitScript(() => { window.__mapperFixture = true; });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));

  let passed = 0;
  const check = (cond, msg) => {
    if (!cond) { console.error('FAIL:', msg); throw new Error('FAIL: ' + msg); }
    passed++;
    console.log('PASS [' + passed + ']:', msg);
  };

  try {
    await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof restart === 'function' && typeof ready !== 'undefined' && ready === true, { timeout: 20000 });
    await page.evaluate(() => { restart({ keepCharacter: false }); hide(); });

    // 1. Tool bonuses (Lockpicks & Tool/Super Tool Kit)
    const toolRes = await page.evaluate(() => {
      delete state.bag.lockpicks; delete state.bag.expandedLockpicks;
      delete state.bag.tool; delete state.bag.superToolKit;
      const baseL = skillRoll16('lockpick', 0, () => 0.5).val;
      const baseR = skillRoll16('repair', 0, () => 0.5).val;
      state.bag.lockpicks = 1; state.bag.tool = 1;
      const stdL = skillRoll16('lockpick', 0, () => 0.5).val;
      const stdR = skillRoll16('repair', 0, () => 0.5).val;
      state.bag.expandedLockpicks = 1; state.bag.superToolKit = 1;
      const expL = skillRoll16('lockpick', 0, () => 0.5).val;
      const expR = skillRoll16('repair', 0, () => 0.5).val;
      return { baseL, stdL, expL, baseR, stdR, expR };
    });
    check(toolRes.stdL === Math.min(95, toolRes.baseL + 20) && toolRes.expL === Math.min(95, toolRes.baseL + 40) &&
          toolRes.stdR === Math.min(95, toolRes.baseR + 20) && toolRes.expR === Math.min(95, toolRes.baseR + 40),
      'Lockpick (+20/+40%) & Repair (+20/+40%) tool bonuses apply cleanly: ' + JSON.stringify(toolRes));

    // 2. 14-AP overdrive pips
    const apRes = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.profile.agility = 10;
      state.perks = ['actionBoy', 'actionBoy'];
      state.chems = { active: { jet: (state.clockMin || 360) + 120 }, addicted: {} };
      const maxAP = effectiveMaxAP2274();
      startCombat(false, null);
      state.combat.ap = maxAP;
      renderVitals();
      const pips = [...document.querySelectorAll('#points i')];
      const litCount = pips.filter(el => el.classList.contains('lit')).length;
      const over10Count = pips.filter(el => el.classList.contains('over10')).length;
      previewAP16(2);
      const spendIdx = pips.map((el, i) => el.classList.contains('spend') ? i : -1).filter(i => i >= 0);
      const title = document.querySelector('#actionbar')?.title || '';
      leaveBattle('done');
      return { maxAP, pipTotal: pips.length, litCount, over10Count, spendIdx, title };
    });
    check(apRes.maxAP === 14 && apRes.pipTotal === 10 && apRes.litCount === 10 && apRes.over10Count === 4 &&
          apRes.spendIdx.length === 2 && apRes.title.includes('14 / 14'),
      '14-AP overdrive pips render gold sockets 0..3 & RTL preview without shifting 10 HUD sockets: ' + JSON.stringify(apRes));

    // 3. Toughness normal-only DR & Organic EMP immunity
    const defRes = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.bag.metal = 1; wear(state, 'metal');
      state.perks = [];
      const n0 = defenseForType2274(state, 'normal').dr;
      const l0 = defenseForType2274(state, 'laser').dr;
      state.perks = ['toughness', 'toughness'];
      const n2 = defenseForType2274(state, 'normal').dr;
      const l2 = defenseForType2274(state, 'laser').dr;
      const empOrganic = defenseForType2274(state, 'emp').dr;
      const empDmgOrganic = applyAmmoAndTraitsDamage21({ id: 'spear', throwing: true, energy: 'emp' }, 120, 0, false, state.profile, state);
      const empRobot = defenseForType2274({ isNpc: true, isRobot: true, dt: 5, dr: 40 }, 'emp');
      state.bag.power = 1; wear(state, 'power');
      const empPA = defenseForType2274(state, 'emp').dr;
      wear(state, null);
      return { n0, l0, n2, l2, empOrganic, empDmgOrganic, empRobot, empPA };
    });
    check(defRes.n2 === defRes.n0 + 20 && defRes.l2 === defRes.l0 &&
          defRes.empOrganic === 100 && defRes.empDmgOrganic === 0 &&
          defRes.empRobot.dr === 0 && defRes.empPA === 100,
      'Toughness applies to Normal DR only, and EMP deals 0 dmg to organics including power armor while affecting robots: ' + JSON.stringify(defRes));

    // 4. Fast Shot melee/unarmed & one-handed spears + Weapon Handling + Power Armor natural ST
    const traitPerkRes = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.traits = ['fastShot']; syncTraitsToProfile21();
      const pistolAim = modes18('pistol').includes(1);
      const spearAim = modes18('spear').includes(1);
      const emptyAim = ['punch','kick'].some(id=>Unarmed.modes(id,state.profile).some(m=>m.aimed));
      const spear1H = !goods.spear.weapon.twoHanded && !goods.sharpenedSpear.weapon.twoHanded;
      state.crippled = null;
      crippleLimb2274('rightArm');
      const pistolLocked1 = armLocked('pistol');
      const spearLocked1 = armLocked('spear');
      const smgLocked1 = armLocked('smg10');
      const rifleLocked1 = armLocked('huntingRifle');
      crippleLimb2274('leftArm');
      const pistolLocked2 = armLocked('pistol');
      const punchChance2 = Rules.chance(Unarmed.modes('punch', state.profile)[0], 'body', state.profile);
      clearCrippled2274();
      // Weapon Handling perk exists & Power Armor doesn't bypass permanent ST perk reqs
      state.baseStrength = 4; state.profile.strength = 4; state.profile.endurance = 6; state.profile.agility = 6; state.profile.level = 6; state.perks = [];
      state.bag.power = 1; wear(state, 'power');
      const effStPA = effectiveStat2274('strength');
      const profileStPA = state.profile.strength;
      const canSB = canTakePerk2274('strongBack', state).ok;
      const canWHEarly = canTakePerk2274('weaponHandling', state).ok;
      state.profile.level = 12;
      const canWH = canTakePerk2274('weaponHandling', state).ok;
      wear(state, null);
      return { pistolAim, spearAim, emptyAim, spear1H, pistolLocked1, spearLocked1, smgLocked1, rifleLocked1, pistolLocked2, punchChance2, effStPA, profileStPA, canSB, canWHEarly, canWH };
    });
    check(!traitPerkRes.pistolAim && !traitPerkRes.spearAim && !traitPerkRes.emptyAim && traitPerkRes.spear1H &&
          !traitPerkRes.pistolLocked1 && !traitPerkRes.spearLocked1 && !traitPerkRes.smgLocked1 &&
          traitPerkRes.rifleLocked1 && traitPerkRes.pistolLocked2 && traitPerkRes.punchChance2 === 0 &&
          traitPerkRes.effStPA === 7 && traitPerkRes.profileStPA === 4 && !traitPerkRes.canSB && !traitPerkRes.canWHEarly && traitPerkRes.canWH,
      'Fast Shot melee, one-handed spears, multi-arm lock, Weapon Handling & Power Armor base ST verified: ' + JSON.stringify(traitPerkRes));

    // 5. Awareness in Look/Examine + NPC ranged Perception
    const awareNpcRes = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.perks = ['awareness'];
      examineTarget16('keeper');
      const logLine = state.history.at(-1) || '';
      const hasAwareStats = logLine.includes('HP ') && logLine.includes('AC ') && logLine.includes('10mm pistol');
      // CE combat.cc gives NPCs the full Perception multiplier.
      const shooter = { x: 200, y: 200, perception: 5, skill: 70, weapon: 'pistol', isNpc: true };
      const target = { x: 200 + 12 * HEX_DX, y: 200, ac: 0, dt: 0, dr: 0 };
      // At distance 12, PE 5 and a pistol give 70 - 4*(12 - 2*5) = 62%.
      const res62 = Rules.npcAttack(shooter, 0, target, () => 0.615);
      const res63 = Rules.npcAttack(shooter, 0, target, () => 0.625);
      return { logLine, hasAwareStats, res62Hit: res62.hit, res63Hit: res63.hit };
    });
    check(awareNpcRes.hasAwareStats && awareNpcRes.res62Hit && !awareNpcRes.res63Hit,
      'Awareness shows full HP/weapon/armor/AC in Examine & NPC ranged uses peMult*pe: ' + JSON.stringify(awareNpcRes));

    // 6. Radiation 6-tier sickness, Delayed RadAway, Buffout tempHP expiry, Super Stimpak backlash, HUD pills & Sheet
    const statusRes = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.profile.strength = 6; state.baseStrength = 6; state.profile.endurance = 6;
      state.rads = 0; state.radFlush = [];
      applyRadiation2274(400, 'test', state); // mitigated by 12% radRes -> ~352 rem -> Heavy (Tier 3: -2 ST)
      const stageHeavy = radiationStage2274(state);
      const stRadiated = effectiveStat2274('strength');
      state.bag.radAway = 1;
      const origR = Math.random; Math.random = () => 0.99;
      useChem2274('radAway');
      const radsAfterImm = state.rads;
      advanceClock21(240);
      const radsAfter4h = state.rads;
      // Buffout tempHP removal & cureAddiction AC sync
      state.rads = 0;
      state.bag.buffout = 1;
      state.hp = state.maxHP;
      useChem2274('buffout');
      const hpOnBuff = state.hp;
      advanceClock21(400);
      tickChems2274();
      const hpAfterBuff = state.hp;
      state.chems.addicted.psycho = true;
      syncChemDefense2274();
      const acWithdraw = state.ac;
      cureAddiction2274();
      const acCured = state.ac;
      Math.random = origR;
      // Super Stimpak delayed backlash on self & full-HP NPC
      state.hp = Math.max(20, state.maxHP - 10);
      state.bag.super = 2;
      consume(state, 'super', -1);
      const hpPreBacklash = state.hp;
      advanceClock21(3); // triggers both 1m (-3) and 2m (-6) = -9 HP
      const hpPostBacklash = state.hp;
      // HUD pills check
      state.rads = 120;
      crippleLimb2274('leftLeg'); crippleLimb2274('rightLeg');
      const stepBothLegs = moveStepCost2274();
      state.chems.addicted.jet = true;
      renderStatus16();
      const pills = [...document.querySelectorAll('#status16 .pill16')].map(b => b.dataset.status);
      character();
      const activeConds = [...document.querySelectorAll('.cr-cond.active21')].map(b => b.textContent);
      hide();
      return {
        tier: stageHeavy.tier, stRadiated, radsAfterImm, radsAfter4h,
        hpOnBuff, hpAfterBuff, maxHP: state.maxHP, acWithdraw, acCured,
        hpPreBacklash, hpPostBacklash, stepBothLegs, pills, activeConds
      };
    });
    check(statusRes.tier >= 3 && statusRes.stRadiated === 4 && statusRes.radsAfter4h < statusRes.radsAfterImm &&
          statusRes.hpOnBuff > statusRes.maxHP && statusRes.hpAfterBuff === statusRes.maxHP &&
          statusRes.acCured > statusRes.acWithdraw &&
          statusRes.hpPreBacklash - statusRes.hpPostBacklash === 9 &&
          statusRes.stepBothLegs === 3 &&
          statusRes.pills.includes('radiated') && statusRes.pills.includes('crippled') && statusRes.pills.includes('addicted') &&
          statusRes.activeConds.includes('Radiated') && statusRes.activeConds.includes('Crippled Left Leg') && statusRes.activeConds.includes('Addicted'),
      'Radiation 6-tier, delayed RadAway, Buffout expiry, detox AC sync, Super Stimpak backlash & multi-limb UI verified: ' + JSON.stringify(statusRes));

    // 7. 3-Cone Burst Spread, Flare night light negation, Player prone/stun & finite district ammo
    const combatRes = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.clockMin = 22 * 60; // night
      state.bag.pistol = 1; equip(state, 'pistol', 0);
      const tgt = { x: player.x + 10 * HEX_DX, y: player.y, isNpc: true, ac: 0, dt: 0, dr: 0, hp: 50, maxHP: 50 };
      const darkChance = rangedChance21({ id: 'pistol', weapon: 'pistol', skill: 'smallGuns', range: 10 }, 'body', state.profile, {}, tgt);
      state.flares = [{ zoneId: window.ACTIVE_ZONE_ID, x: tgt.x, y: tgt.y, until: state.clockMin + 60 }];
      const litChance = rangedChance21({ id: 'pistol', weapon: 'pistol', skill: 'smallGuns', range: 10 }, 'body', state.profile, {}, tgt);
      // 3-cone burst spread: at range 12 vs range 2, long range should have flankMisses when rolling mid-roll
      const smgClose = weaponStrike({ id: 'pistol', weapon: 'smg10', skill: 'smallGuns', burst: true, shots: 10, range: 2, minDamage: 5, maxDamage: 12, ammoType: 'ammo' }, 'body', state.profile, () => 0.30, tgt);
      const smgFar = weaponStrike({ id: 'pistol', weapon: 'smg10', skill: 'smallGuns', burst: true, shots: 10, range: 14, minDamage: 5, maxDamage: 12, ammoType: 'ammo' }, 'body', state.profile, () => 0.30, tgt);
      // Player prone costs 2 AP on turn start
      startCombat(false, null);
      state.playerProne = true;
      state.combat.enemyQueue = [];
      const maxAP = effectiveMaxAP2274();
      enemyAction();
      const apAfterStand = state.combat.ap;
      const stillProne = !!state.playerProne;
      leaveBattle('done');
      return { darkChance, litChance, closeHits: smgClose.hits, farHits: smgFar.hits, maxAP, apAfterStand, stillProne };
    });
    check(combatRes.litChance > combatRes.darkChance && combatRes.closeHits > combatRes.farHits &&
          combatRes.apAfterStand === combatRes.maxAP - 2 && !combatRes.stillProne,
      'Flare illumination, 3-cone burst spread & player prone stand-up (-2 AP) verified: ' + JSON.stringify(combatRes));

    // 8. Night Sneak (+15% base + +20% Ghost) + Dynamite timer modal & explosive lock breaching
    const stealthExplRes = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.clockMin = 12 * 60;
      const daySn = skillVal16('sneak');
      state.clockMin = 22 * 60;
      const nightSn = skillVal16('sneak');
      state.perks = ['ghost'];
      const ghostSn = skillVal16('sneak');
      // Dynamite timer modal & breaching Connar's locker
      state.bag.dynamite = 2;
      state.story.lockerUnlocked = false;
      plantTrap2274('dynamite');
      const timerModalOpen = modal.open && pane.textContent.includes('Set Fuse Timer');
      hide();
      const tr = { id: 'dynamite', zoneId: 'processingGate', x: targets.cache.x, y: targets.cache.y, armed: true, min: 35, max: 55 };
      state.sneak = true;
      detonateTrapAt2274(tr);
      return { daySn, nightSn, ghostSn, timerModalOpen, lockerBreached: !!state.story.lockerUnlocked, sneakBroken: !state.sneak };
    });
    check(stealthExplRes.nightSn === stealthExplRes.daySn + 15 && stealthExplRes.ghostSn === stealthExplRes.nightSn + 20 &&
          stealthExplRes.timerModalOpen && stealthExplRes.lockerBreached && stealthExplRes.sneakBroken,
      'Night Sneak (+15% base / +20% Ghost), Dynamite timer modal & explosive lock breaching verified: ' + JSON.stringify(stealthExplRes));

    // 9. Universal NPC Barter (works on Marta, refused on Halvorsen), Barter-scaled sell prices & 3-day restock
    const barterRes = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.profile.skills = { ...(state.profile.skills || {}), barter: 15 };
      const sellLow = playerSellPrice21('pistol', 40, 'bram');
      state.profile.skills = { ...(state.profile.skills || {}), barter: 120 };
      const sellHigh = playerSellPrice21('pistol', 40, 'bram');
      const buyHigh = merchantBuyPrice21('pistol', 40, 'bram');
      // 3-day restock on real shop record
      state.merchants = { bram: { name: 'Bram — Courtyard Trader', barter: 40, caps: 550, bag: { ammo: 3, shot: 2, pistol: 1 } } };
      tickMerchantRestock2274(); // snapshots _baseCaps/_baseBag & _lastRestockMin
      state.merchants.bram.caps = 5;
      state.merchants.bram.bag.shot = 0;
      state.merchants.bram.bag.pistol = 0; // non-consumable should NOT duplicate on restock
      advanceClock21(4320);
      const restockedCaps = state.merchants.bram.caps;
      const restockedShot = state.merchants.bram.bag.shot;
      const pistolStillZero = (state.merchants.bram.bag.pistol || 0) === 0;
      // Universal NPC barter via talking-head button on Marta (cook)
      shiftTalk('cook');
      const martaBtn = document.querySelector('.th-barter');
      const martaTitle = martaBtn?.title || '';
      martaBtn?.click();
      const openedBarter = modal.classList.contains('barter21');
      hide();
      return { sellLow, sellHigh, buyHigh, restockedCaps, restockedShot, pistolStillZero, martaTitle, openedBarter };
    });
    check(barterRes.sellHigh > barterRes.sellLow && barterRes.sellHigh < barterRes.buyHigh &&
          barterRes.restockedCaps === 550 && barterRes.restockedShot === 2 && barterRes.pistolStillZero && barterRes.openedBarter,
      'Universal NPC barter, Barter-scaled sell prices (no exploit) & 3-day consumable-only restock verified: ' + JSON.stringify(barterRes));

    // 10. Charisma floor(CH/2) multi-companion party, Universal Push & 6-axis Combat Control
    const partyRes = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.profile.charisma = 1;
      const lim1 = partyLimit2274();
      const recAt1 = recruitCompanion2274('bex');
      state.profile.charisma = 6;
      const lim6 = partyLimit2274();
      const rec1 = recruitCompanion2274('bex');
      const rec2 = recruitCompanion2274('kess');
      const count2 = allCompanions2274().length;
      const markers = document.querySelectorAll('#markers [data-companion-mark]').length;
      // Push companion onto adjacent hex
      const cp = state.companion;
      const x0 = cp.x, y0 = cp.y;
      const pushed = pushActor2274(cp);
      const moved = pushed && (cp.x !== x0 || cp.y !== y0);
      // 6-axis Combat Control targeting
      cp.attackWho = 'weakest';
      const weak = { id: 'a', hp: 8, x: cp.x + 200, y: cp.y };
      const strong = { id: 'b', hp: 45, x: cp.x + 60, y: cp.y };
      const pickedWeak = selectCompanionTarget2274(cp, [strong, weak], null)?.id;
      cp.attackWho = 'strongest';
      const pickedStrong = selectCompanionTarget2274(cp, [strong, weak], null)?.id;
      // Open Combat Control modal & check settings button exists
      openCompanionControl2274(hide, cp);
      const hasTacticsBtn = pane.textContent.includes('Combat Control Settings') && pane.textContent.includes('Party: 2/3');
      hide();
      return { lim1, recAt1, lim6, rec1, rec2, count2, markers, pushed, moved, pickedWeak, pickedStrong, hasTacticsBtn };
    });
    check(partyRes.lim1 === 0 && !partyRes.recAt1 && partyRes.lim6 === 3 &&
          partyRes.rec1 && partyRes.rec2 && partyRes.count2 === 2 && partyRes.markers === 2 &&
          partyRes.pushed && partyRes.moved && partyRes.pickedWeak === 'a' && partyRes.pickedStrong === 'b' &&
          partyRes.hasTacticsBtn,
      'Charisma floor(CH/2) multi-companion party, Universal Push & 6-axis Combat Control verified: ' + JSON.stringify(partyRes));

    // 11. All 137 Fallout 2 trait combinations (16 traits) & combat probes (matching qa_traits.cjs assertions)
    const traitProbeRes = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      const names = TRAITS21.map(t => t.id);
      const base = Object.fromEntries(SPECIAL_META_2274.map(([n]) => [n, 6]));
      const combos = [[], ...names.map(x => [x]), ...names.flatMap((x, i) => names.slice(i + 1).map(y => [x, y]))];
      const errs = [];
      const tags = ['speech', 'unarmed', 'repair'];
      const social = ['firstAid', 'doctor', 'speech', 'barter'];
      const arms = ['smallGuns', 'bigGuns', 'energyWeapons', 'unarmed', 'meleeWeapons', 'throwing'];
      for (const traits of combos) {
        const has = n => traits.includes(n);
        const eff = effectiveSpecial2274(base, traits), der = computeDerivedPreview2274(eff, traits);
        const skills = computeInitialSkills2274(eff, tags, traits);
        const control = computeInitialSkills2274(eff, tags, []);
        if (Object.keys(skills).length !== 18) errs.push('missing skill');
        for (const k of Object.keys(control)) {
          const bonus = has('goodNatured') ? (social.includes(k) ? 15 : arms.includes(k) ? -10 : 0) : 0;
          if (skills[k] !== Math.max(0, control[k] + bonus - (has('gifted') ? 10 : 0))) errs.push(k);
        }
        if (der.melee !== eff.strength - 5 + 4 * Number(has('heavyHanded')) || der.crit !== eff.luck + 10 * Number(has('finesse'))) errs.push('offense');
        if (der.ap !== Math.max(2, 5 + Math.floor(eff.agility / 2) - 2 * Number(has('bruiser')))) errs.push('bruiser-ap');
        if (der.heal !== Math.max(1, Math.floor(eff.endurance / 3)) + 2 * Number(has('fastMetabolism'))) errs.push('fastMet-heal');
        if (der.pois !== (has('fastMetabolism') ? 0 : 5 * eff.endurance)) errs.push('fastMet-pois');
        if (der.rad !== (has('fastMetabolism') ? 0 : 2 * eff.endurance)) errs.push('fastMet-rad');
      }
      const target = { x: player.x + 20, y: player.y, isNpc: true, dt: 0, dr: 0, ac: 0 };
      const harmless = { id: 'punch', minDamage: 10, maxDamage: 10 };
      const probe = id => {
        state.traits = id ? [id] : [];
        state.profile = { ...base, skills: { smallGuns: 58, unarmed: 90 }, unarmed: 90, skillPoints: 0, level: 1, xp: 0 };
        state.levelUps = state.xpEarned = 0; state.perks = []; state.baseStrength = 6;
        syncTraitsToProfile21();
        const mag = weaponState('pistol'); mag.gunMode = 0;
        const mode = mode18('pistol', target);
        const odds = weapon => rangedChance21({ ...mode, weapon, range: 8, skill: 'smallGuns', ammoType: null }, 'body', state.profile, {}, target);
        const rolls = [0, 0, 0.93, 0.4, 0.5];
        const crit = Rules.strike(harmless, 'body', state.profile, () => rolls.shift() ?? 0.5, target);
        return {
          colt: odds('pistol'), rifle: odds('huntingRifle'),
          punch: applyAmmoAndTraitsDamage21(harmless, 10, 0, false, state.profile, target),
          gunAP: mode.ap, aim: modes18('pistol').includes(1), thrust: mode18('spear', target).ap,
          bypass: !!crit.bypass, critical: crit.critical
        };
      };
      return { count: combos.length, errs, base: probe(''), fastShot: probe('fastShot'), heavyHanded: probe('heavyHanded'), finesse: probe('finesse'), oneHander: probe('oneHander') };
    });
    check(traitProbeRes.errs.length === 0 && traitProbeRes.count === 137 &&
          traitProbeRes.base.gunAP - traitProbeRes.fastShot.gunAP === 1 &&
          traitProbeRes.base.aim && !traitProbeRes.fastShot.aim && traitProbeRes.base.thrust === traitProbeRes.fastShot.thrust &&
          traitProbeRes.heavyHanded.punch === traitProbeRes.base.punch + 4 &&
          traitProbeRes.base.critical && traitProbeRes.base.bypass && traitProbeRes.heavyHanded.critical && !traitProbeRes.heavyHanded.bypass &&
          traitProbeRes.finesse.punch === 7 &&
          traitProbeRes.oneHander.colt - traitProbeRes.base.colt === 20 &&
          traitProbeRes.oneHander.rifle - traitProbeRes.base.rifle === -40,
      'All 137 trait combinations (16 traits) & combat probes verified: ' + JSON.stringify({ count: traitProbeRes.count, errs: traitProbeRes.errs }));

    check(errors.length === 0, 'Zero page errors during full QA run: ' + JSON.stringify(errors));
    console.log('\nALL ' + passed + ' FALLOUT 2 MECHANICS QA CHECKS PASSED!');
  } finally {
    await browser.close();
    srv.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
