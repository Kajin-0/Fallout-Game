'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml'
};

function serve() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const clean = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
      const full = path.resolve(ROOT, rel);
      if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: 'http://127.0.0.1:' + srv.address().port + '/index.html' }));
  });
}

(async () => {
  const { srv, url } = await serve();
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_BIN || undefined
  });
  let passed = 0;
  function check(cond, msg) {
    if (!cond) throw new Error('FAIL: ' + msg);
    passed++;
    console.log('PASS [' + passed + ']: ' + msg);
  }
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.addInitScript(() => { window.__mapperFixture = true; });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof restart === 'function' && typeof ready !== 'undefined' && ready === true, { timeout: 25000 });
    await page.evaluate(() => { if (modal.open) hide(); });

    // 1. Module 2A: 6 Classic Traits (bruiser, fastMetabolism, jinxed, chemReliant, chemResistant, sexAppeal)
    const traits2A = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      const base = { strength: 6, perception: 6, endurance: 6, charisma: 6, intelligence: 6, agility: 6, luck: 6 };
      // Bruiser: +2 ST, -2 Max AP
      const effBr = effectiveSpecial2274(base, ['bruiser']);
      const derBr = computeDerivedPreview2274(effBr, ['bruiser']);
      state.traits = ['bruiser']; state.profile = { ...base, level: 1, xp: 0, skills: { smallGuns: 50 } }; state.baseStrength = 6;
      syncTraitsToProfile21();
      const apBruiser = effectiveMaxAP2274(state);
      // Fast Metabolism: +2 Heal Rate, 0% base Poison & Rad Res
      state.traits = ['fastMetabolism']; state.profile = { ...base, level: 1, xp: 0 }; state.baseStrength = 6; state.perks = [];
      syncTraitsToProfile21();
      const fmHeal = healingRate2274(state);
      const fmPois = poisonResist2274(state);
      const fmRad = radResist2274(state);
      // Chem Resistant halves chem duration; Chem Reliant halves withdrawal recovery (5040m vs 10080m)
      state.traits = ['chemResistant']; syncTraitsToProfile21();
      state.bag.mentats = 1; state.clockMin = 360;
      useChem2274('mentats');
      const durResistant = (state.chems.active.mentats || 0) - 360;
      const baseDur = goods.mentats.chem.duration;
      state.traits = ['chemReliant']; syncTraitsToProfile21();
      state.chems = { active: {}, addicted: { mentats: true }, addictedAt: { mentats: 360 } };
      state.clockMin = 360 + 5040;
      tickChems2274();
      const reliantRecoveredAtHalf = !state.chems.addicted.mentats;
      // Sex Appeal: +15 opposite sex, -15 same sex
      state.traits = ['sexAppeal']; state.profile = { ...base, sex: 'male', level: 1 }; syncTraitsToProfile21();
      const rxWoman = getNpcReaction2274({ id: 'testF', name: 'Trix', sex: 'female', faction: 'neutral' });
      const rxMan = getNpcReaction2274({ id: 'testM', name: 'Bram', sex: 'male', faction: 'neutral' });
      return {
        totalTraits: TRAITS21.length,
        bruiserST: effBr.strength, bruiserAP: derBr.ap, apBruiser,
        fmHeal, fmPois, fmRad, durResistant, baseDur, reliantRecoveredAtHalf,
        sexAppealDiff: rxWoman - rxMan
      };
    });
    check(traits2A.totalTraits === 16 && traits2A.bruiserST === 8 && traits2A.bruiserAP === 6 && traits2A.apBruiser === 6 &&
          traits2A.fmHeal === 4 && traits2A.fmPois === 0 && traits2A.fmRad === 0 &&
          traits2A.durResistant === Math.round(traits2A.baseDur * 0.5) && traits2A.reliantRecoveredAtHalf &&
          traits2A.sexAppealDiff === 30,
      'Module 2A — 6 classic traits (Bruiser, Fast Metabolism, Chem Reliant/Resistant, Sex Appeal) verified: ' + JSON.stringify(traits2A));

    // 2. Module 2A: Level Cap 99 & Authentic Fallout 2 Skill Books (diminishing, IN-based time, Comprehension)
    const booksAndLevel = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.profile = { ...state.profile, level: 1, xp: 0, intelligence: 6, skills: { smallGuns: 30, science: 91 } };
      state.xpEarned = 0; state.levelUps = 0; state.perks = [];
      awardXP21(120000); // Level 16 needs 500*16*15 = 120,000 XP (> old 10-level cap!)
      const highLevel = state.profile.level;
      // Skill book at 30% -> floor((100 - 30)/10) = +7 -> 37%, advances clock 5 hours at IN 6
      state.clockMin = 360;
      state.bag.bookGuns = 2; state.bag.bookScience = 1;
      useItem('bookGuns');
      const gunsAfter1 = skillVal16('smallGuns');
      const clockAfter1 = state.clockMin;
      // With Comprehension: cur=37 -> base floor(63/10)=6 -> floor(6*1.5)=9 -> 46%
      state.perks = ['comprehension'];
      useItem('bookGuns');
      const gunsAfterComp = skillVal16('smallGuns');
      // At 91% the book and time are spent, but no skill or XP is gained.
      const clockBefore91 = state.clockMin;
      useItem('bookScience');
      const sciAfter = skillVal16('science');
      const sciBookUsed = !state.bag.bookScience;
      const time91 = state.clockMin - clockBefore91;
      return { highLevel, gunsAfter1, clockDelta: clockAfter1 - 360, gunsAfterComp, sciAfter, sciBookUsed, time91, xp: state.xpEarned };
    });
    check(booksAndLevel.highLevel === 16 && booksAndLevel.gunsAfter1 === 37 && booksAndLevel.clockDelta === 300 &&
          booksAndLevel.gunsAfterComp === 46 && booksAndLevel.sciAfter === 91 &&
          booksAndLevel.sciBookUsed && booksAndLevel.time91 === 300 && booksAndLevel.xp === 0,
      'Module 2A — Level 99 cap & classic FO2 Skill Books (IN 6, five hours per book, Comprehension, no XP) verified: ' + JSON.stringify(booksAndLevel));

    // 3. Module 2B: Combat Perks (Bonus Ranged/HtH Dmg, Living Anatomy, Pyromaniac, Demo Expert, HtH Evade, Quick Recovery, Silent Death, Sniper, Slayer)
    const perksCombat = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.traits = []; state.perks = [];
      state.profile = { ...state.profile, strength: 8, perception: 8, endurance: 6, charisma: 6, intelligence: 6, agility: 10, luck: 10, level: 24, skills: { smallGuns: 95, unarmed: 95, bigGuns: 80, doctor: 65, sneak: 90, traps: 80 } };
      syncTraitsToProfile21();
      const human = { x: player.x + 40, y: player.y, isNpc: true, dt: 0, dr: 0, ac: 0, dir: 1, hp: 50 };
      const robot = { x: player.x + 40, y: player.y, isNpc: true, isRobot: true, dt: 0, dr: 0, ac: 0, hp: 50 };
      const gunMode = { id: 'pistol', weapon: 'pistol', skill: 'smallGuns', ammoType: 'ammo9mmBall', minDamage: 10, maxDamage: 10, range: 2 };
      const fireMode = { id: 'pistol', weapon: 'flamer', skill: 'bigGuns', energy: 'fire', ammoType: 'ammo9mmBall', minDamage: 10, maxDamage: 10, range: 2 };
      const expMode = { id: 'spear', energy: 'explode', minDamage: 10, maxDamage: 10 };
      const rocketMode = { id: 'pistol', weapon: 'rocketLauncher', skill: 'bigGuns', energy: 'explode', ammoType: 'ammo9mmBall', minDamage: 10, maxDamage: 10, range: 2 };
      const baseGun = applyAmmoAndTraitsDamage21(gunMode, 10, 0, false, state.profile, human);
      state.perks = ['bonusRangedDmg', 'bonusRangedDmg'];
      const brdGun = applyAmmoAndTraitsDamage21(gunMode, 10, 0, false, state.profile, human);
      state.perks = ['livingAnatomy'];
      const laHuman = applyAmmoAndTraitsDamage21(gunMode, 10, 0, false, state.profile, human);
      const laRobot = applyAmmoAndTraitsDamage21(gunMode, 10, 0, false, state.profile, robot);
      state.perks = ['pyromaniac'];
      const pyroDmg = applyAmmoAndTraitsDamage21(fireMode, 10, 0, false, state.profile, human);
      state.perks = ['demolitionExpert'];
      const demoDmg = applyAmmoAndTraitsDamage21(expMode, 10, 0, false, state.profile, human);
      const demoRocket = applyAmmoAndTraitsDamage21(rocketMode, 10, 0, false, state.profile, human);
      // Living Anatomy selection adds +10% Doctor permanently
      state.perks = [];
      const docBefore = skillVal16('doctor');
      applyPerkSelection2274('livingAnatomy');
      const docAfter = skillVal16('doctor');
      // Slayer forces crit on melee/unarmed; Sniper forces crit on ranged when d10 <= LK (LK=10 -> always)
      state.perks = ['slayer', 'sniper'];
      const meleeMode = { id: 'punch', minDamage: 10, maxDamage: 10 };
      const slayerHit = Rules.strike(meleeMode, 'body', state.profile, () => 0.4, human);
      const sniperHit = Rules.strike(gunMode, 'body', state.profile, () => 0.4, human);
      // Silent Death doubles damage when sneaking behind target
      state.perks = ['silentDeath']; state.sneak = true;
      human.dir = 1; // facing East, player is West -> behind target!
      const sdHit = Rules.strike(meleeMode, 'body', state.profile, () => 0.8, human);
      // HtH Evade: 2× AC per unused AP when both hands unarmed
      state.perks = ['hthEvade']; state.hands = [null, null]; state.sneak = false;
      startCombat(false);
      state.combat.ap = 6;
      endTurn();
      const evadeGuard = state.combat.guard;
      leaveBattle('qa');
      return {
        perkCount: PERKS2274.length,
        brdDelta: brdGun - baseGun,
        laHumanDelta: laHuman - baseGun, laRobotDelta: laRobot - baseGun,
        docDelta: docAfter - docBefore,
        pyroDelta: pyroDmg - 10, demoDelta: demoDmg - 10, demoRocketDelta: demoRocket - 10,
        slayerCrit: slayerHit.critical, sniperCrit: sniperHit.critical,
        silentDeathFlag: !!sdHit.silentDeath, silentDeathDmg: sdHit.damage,
        evadeGuard
      };
    });
    check(perksCombat.perkCount >= 45 && perksCombat.brdDelta === 4 &&
          perksCombat.laHumanDelta === 5 && perksCombat.laRobotDelta === 0 && perksCombat.docDelta === 10 &&
          perksCombat.pyroDelta === 5 && perksCombat.demoDelta === 10 && perksCombat.demoRocketDelta === 0 &&
          perksCombat.slayerCrit && perksCombat.sniperCrit &&
          perksCombat.silentDeathFlag && perksCombat.silentDeathDmg >= 20 &&
          perksCombat.evadeGuard === 12,
      'Module 2B — Combat Perks (Bonus Ranged/HtH, Living Anatomy, Pyro, Demo, Slayer, Sniper, Silent Death, HtH Evade) verified: ' + JSON.stringify(perksCombat));

    // 4. Module 2B: Utility Perks + Interactive Tag! & Mutate!
    const perksUtil = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.traits = ['gifted']; state.perks = [];
      state.profile = { ...state.profile, level: 12, strength: 6, perception: 6, endurance: 6, charisma: 4, intelligence: 6, agility: 8, luck: 6, tags: ['repair', 'speech', 'outdoorsman'], skills: { smallGuns: 40, sneak: 60, steal: 85 } };
      syncTraitsToProfile21();
      // Silent Running preserves Sneak when running
      state.sneak = true;
      const runBreaksBefore = wantsRun16(true) && !state.sneak;
      state.perks = ['silentRunning']; state.sneak = true;
      const runKeepsAfter = wantsRun16(true) && state.sneak;
      // Magnetic Personality +1 party slot; Pack Rat +50 lb; Snakeater +25%/r; RadRes +15%/r; Faster Healing +2/r; Swift Learner +5%/r
      const party0 = partyLimit2274(state);
      const cw0 = carryWeight21(state);
      const pois0 = poisonResist2274(state);
      const rad0 = radResist2274(state);
      const heal0 = healingRate2274(state);
      state.perks = ['magneticPersonality', 'packRat', 'snakeater', 'radResistance', 'fasterHealing', 'swiftLearner', 'swiftLearner'];
      const party1 = partyLimit2274(state);
      const cw1 = carryWeight21(state);
      const pois1 = poisonResist2274(state);
      const rad1 = radResist2274(state);
      const heal1 = healingRate2274(state);
      state.xpEarned = 0;
      awardXP21(100);
      const swiftXP = state.xpEarned;
      // Small Guns starts at 5 + 4×8 − 10 Gifted = 27. Tag! doubles the 13 trained points.
      state.perks = []; // reset so perk slots are free at Level 12
      const sgBefore = skillVal16('smallGuns');
      const tagOk = applyTagPerkChoice2274('smallGuns');
      const sgAfter = skillVal16('smallGuns');
      const cs4TagsOk = CharacterStats.open(state).skills.filter(s => s.tagged).length === 4;
      // Mutate! swaps gifted -> finesse cleanly
      const mutOk = applyMutatePerkChoice2274('gifted', 'finesse');
      const hasFinesse = state.traits.includes('finesse') && !state.traits.includes('gifted');
      return {
        runBreaksBefore, runKeepsAfter,
        partyDelta: party1 - party0, cwDelta: cw1 - cw0, poisDelta: pois1 - pois0, radDelta: rad1 - rad0, healDelta: heal1 - heal0,
        swiftXP, tagOk, sgDelta: sgAfter - sgBefore, cs4TagsOk, mutOk, hasFinesse
      };
    });
    check(perksUtil.runBreaksBefore && perksUtil.runKeepsAfter &&
          perksUtil.partyDelta === 1 && perksUtil.cwDelta === 50 &&
          perksUtil.poisDelta === 25 && perksUtil.radDelta === 15 && perksUtil.healDelta === 2 &&
          perksUtil.swiftXP === 110 && perksUtil.tagOk && perksUtil.sgDelta === 13 && perksUtil.cs4TagsOk &&
          perksUtil.mutOk && perksUtil.hasFinesse,
      'Module 2B — Utility Perks, Tag! (4th tag skill), and Mutate! (trait swap) verified: ' + JSON.stringify(perksUtil));

    // 5. Module 2C: 6-Band Criticals (Instant Death + Arm Weapon Drop), Jinxed Fumbles, 20% DR Bypass & stock AP and JHP damage
    const combat2C = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.traits = []; state.perks = ['betterCriticals'];
      state.profile = { ...state.profile, strength: 6, perception: 8, endurance: 6, charisma: 5, intelligence: 6, agility: 8, luck: 8, level: 10, skills: { smallGuns: 95, unarmed: 95 } };
      syncTraitsToProfile21();
      // Band 6 Instant Death on Eyes with Better Criticals (score = 95 + 20 = 115 -> tier 6)
      const foe = { x: player.x + 20, y: player.y, isNpc: true, dt: 5, dr: 40, ac: 0, hp: 180, endurance: 5, weapon: 'pistol', skin: 'Combat' };
      const pMode = { id: 'pistol', weapon: 'pistol', skill: 'smallGuns', ammoType: 'ammoAP', minDamage: 10, maxDamage: 10, range: 2 };
      const seq6 = [0.05, 0.01, 0.94, 0.99, 0.5, 0.99]; // hit, crit, sev=95(+20=115->6), trauma fail, raw, instantDeath EN save fail
      const r6 = Rules.strike(pMode, 'eyes', state.profile, () => seq6.shift() ?? 0.99, foe);
      // Arm critical forced weapon drop (tier >= 4 vs armed human)
      const seqArm = [0.05, 0.01, 0.75, 0.99, 0.99, 0.5]; // hit, crit, sev=76(+20=96->5), trauma fail, dropWeapon fail
      const rArm = Rules.strike(pMode, 'rightArm', state.profile, () => seqArm.shift() ?? 0.5, foe);
      // Jinxed upgrades ordinary miss (roll=86 > 50% accuracy) into fumble for both player & NPC!
      state.traits = ['jinxed']; state.perks = []; syncTraitsToProfile21();
      const hardTgt = { x: player.x + 20, y: player.y, isNpc: true, dt: 0, dr: 0, ac: 10, hp: 50 };
      const seqJinxP = [0.85, 0.1, 0.1]; // miss (roll 86 > ~50% acc), jinxed 50% passes (roll 11<=50), fumble roll -> jam
      const jinxPlayer = Rules.strike({ ...pMode, skill: 'smallGuns', range: 2 }, 'body', { ...state.profile, skills: { smallGuns: 20 } }, () => seqJinxP.shift() ?? 0.1, hardTgt);
      const seqJinxE = [0.85, 0.1, 0.9]; // miss, jinxed triggers, fumble roll 91 -> selfProne!
      const jinxNpc = Rules.npcAttack({ name: 'Guard', weapon: 'pistol', skill: 40, x: player.x + 20, y: player.y }, 30, state, () => seqJinxE.shift() ?? 0.1);
      // CE combat.cc reduces only DT with Penetrate. Critical bypass also reduces DR.
      state.traits = []; state.perks = []; syncTraitsToProfile21();
      const drTarget = { isNpc: true, dt: 0, dr: 50 };
      const penDmg = applyAmmoAndTraitsDamage21({ id: 'punch', penetrating: true }, 100, 0, false, state.profile, drTarget);
      const bypassDmg = applyAmmoAndTraitsDamage21({ id: 'punch' }, 100, 0, true, state.profile, drTarget);
      // CE combat.cc and prototypes 29–30, 35–36: multiply first, then DT, then DR.
      const unarmored = { isNpc: true, dt: 0, dr: 0 };
      const metalArm  = { isNpc: true, dt: 4, dr: 30 };
      const combatArm = { isNpc: true, dt: 5, dr: 40 };
      const powerArm  = { isNpc: true, dt: 12, dr: 40 };
      const dmg = (ammoType, raw, tgt) => applyAmmoAndTraitsDamage21({ id: 'pistol', weapon: 'pistol', ammoType }, raw, tgt.dt, false, state.profile, tgt);
      return {
        tier6: r6.tier, instantDeath: !!r6.instantDeath, dmg6: r6.damage, bypass6: !!r6.bypass,
        armDrop: !!rArm.dropWeapon,
        jinxPFumble: jinxPlayer.fumble, jinxEFumble: jinxNpc.fumble,
        penDmg, bypassDmg,
        unarmJHP: dmg('ammo', 10, unarmored), unarmAP: dmg('ammoAP', 10, unarmored),
        metalJHP: dmg('ammo', 10, metalArm),  metalAP: dmg('ammoAP', 10, metalArm),
        combatJHP: dmg('ammo', 10, combatArm), combatAP: dmg('ammoAP', 10, combatArm),
        powerJHP: dmg('ammo', 12, powerArm),  powerAP: dmg('ammoAP', 12, powerArm),
        ap5mmCombat: dmg('ammo5mmAP', 10, combatArm), jhp5mmCombat: dmg('ammo5mmJHP', 10, combatArm)
      };
    });
    check(combat2C.tier6 === 6 && combat2C.instantDeath && combat2C.dmg6 >= 180 && combat2C.bypass6 &&
          combat2C.armDrop && !!combat2C.jinxPFumble && combat2C.jinxEFumble === 'selfProne' &&
          combat2C.penDmg === 50 && combat2C.bypassDmg === 90 &&
          combat2C.unarmJHP === 15 && combat2C.unarmAP === 5 &&
          combat2C.metalJHP === 8 && combat2C.metalAP === 1 &&
          combat2C.combatJHP === 6 && combat2C.combatAP === 0 &&
          combat2C.powerJHP === 5 && combat2C.powerAP === 0 &&
          combat2C.ap5mmCombat === 0 && combat2C.jhp5mmCombat === 4,
      'Module 2C — 6-Band Crits, Arm Drops, Jinxed Fumbles, 20% DR Bypass & stock AP and JHP damage verified: ' + JSON.stringify(combat2C));

    // 6. Module 2D: Probabilistic Speech Rolls, Per-NPC Reaction & Karma Badges
    const social2D = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.profile = { ...state.profile, charisma: 6, skills: { speech: 130, barter: 50 } };
      state.traits = []; state.perks = [];
      state.story.karma = 0; state.story.karmaPerks = [];
      // Speech 130% vs -35 penalty still hits 95% cap!
      const highSpeech = attemptSkill2274('speech', -35, () => 0.5);
      // Per-NPC reaction tracking & Karma badges
      const npc = { key: 'outerCourtyard:courtyardTrader', id: 'courtyardTrader', name: 'Bram', faction: 'stacks' };
      const rx0 = getNpcReaction2274(npc);
      modNpcReaction2274(npc, 20);
      const rxWarm = getNpcReaction2274(npc);
      state.merchants = { bram: { name: 'Bram', barter: 40, caps: 200, bag: { shot: 2 } } };
      const priceWarm = merchantBuyPrice21('shot', 40, 'bram');
      modNpcReaction2274(npc, -60);
      const rxCold = getNpcReaction2274(npc);
      const priceCold = merchantBuyPrice21('shot', 40, 'bram');
      // Karma badges: Champion auto-awarded at Karma >= 120; Berserker at 3 innocent kills; Grave Digger via Shovel
      addKarma2274(125);
      const gotChamp = hasKarmaBadge2274('champion');
      for (let i = 0; i < 3; i++) {
        defeatReward({ id: 'civ' + i, name: 'Citizen', assaulted: true, weapon: null, faction: 'vcCitizen' });
      }
      const gotBerserker = hasKarmaBadge2274('berserker');
      state.bag.shovel = 1;
      applyFieldItem2274('shovel', 'oldGrave', { prop: { name: 'Unmarked Grave' } });
      const gotGrave = hasKarmaBadge2274('graveDigger');
      return {
        highSpeechChance: highSpeech.chance, highSpeechOk: highSpeech.ok,
        rx0, rxWarm, rxCold, rxTierCold: reactionTier2274(rxCold),
        priceWarm, priceCold, gotChamp, gotBerserker, gotGrave
      };
    });
    check(social2D.highSpeechChance === 95 && social2D.highSpeechOk &&
          social2D.rxWarm > social2D.rx0 && social2D.rxCold < social2D.rx0 &&
          social2D.priceWarm < social2D.priceCold &&
          social2D.gotChamp && social2D.gotBerserker && social2D.gotGrave,
      'Module 2D — Probabilistic Speech, Per-NPC Reaction & Karma Badges verified: ' + JSON.stringify(social2D));

    // 7. Module 2E: Classic Tools (Motion Sensor, Elec Lockpick, Crowbar, C4, Rope) & Passive Floor Traps
    const tools2E = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      const exist = ['motionSensor', 'electronicLockpick', 'electronicLockpickMk2', 'crowbar', 'plasticExplosives']
        .every(k => !!goods[k] && typeof goods[k].art === 'string' && goods[k].art.endsWith('.webp'));
      state.bag.electronicLockpick = 1;
      const elec1 = toolSkillBonus2274('lockpick', 0, state, { electronic: true });
      state.bag.electronicLockpickMk2 = 1;
      const elec2 = toolSkillBonus2274('lockpick', 0, state, { electronic: true });
      // Motion Sensor Automap integration
      state.bag.motionSensor = 1;
      automap16();
      const sensorHeading = modal.open && pane.textContent.includes('MOTION SENSOR');
      hide();
      // Plastic Explosives C4 arming
      state.bag.plasticExplosives = 1;
      const c4Armed = plantTrap2274('plasticExplosives', 60000);
      const c4Obj = (state.traps || []).find(t => t.id === 'plasticExplosives' && t.armed);
      if (c4Obj) c4Obj.armed = false;
      // Passive floor trap passive spot check with high PE + Traps + Cautious Nature
      state.profile = { ...state.profile, perception: 10, skills: { traps: 100 } };
      state.perks = ['cautiousNature'];
      const hiddenTrap = { id: 'mine', zoneId: window.ACTIVE_ZONE_ID, x: Math.round(player.x + 80), y: Math.round(player.y), armed: true, hidden: true, min: 15, max: 25 };
      state.traps = [hiddenTrap];
      // Deterministic spot check (spotOdds = min(95, 13*5 + 50) = 95%)
      let spotted = false;
      for (let i = 0; i < 5 && !spotted; i++) {
        hiddenTrap._spotChecked = false;
        checkTrapTrigger2274(player);
        if (hiddenTrap.spotted && !hiddenTrap.hidden) spotted = true;
      }
      // Stepping directly onto a hostile floor trap damages player once (not double-damaged!)
      const hpBefore = state.hp;
      const directTrap = { id: 'mine', zoneId: window.ACTIVE_ZONE_ID, x: Math.round(player.x), y: Math.round(player.y), armed: true, hidden: false, min: 10, max: 10 };
      state.traps = [directTrap]; state.armor = null; state.dt = 0; state.dr = 0; state.perks = [];
      checkTrapTrigger2274(player);
      const trapDmgOnce = hpBefore - state.hp;
      // Crowbar pries open Connar's locker
      state.bag.crowbar = 1; state.story.lockerUnlocked = false; state.profile.strength = 5;
      applyFieldItem2274('crowbar', 'cache');
      const crowbarUnlocked = !!state.story.lockerUnlocked;
      return { exist, elec1, elec2, sensorHeading, c4Armed, c4Max: c4Obj?.max, spotted, trapDmgOnce, crowbarUnlocked };
    });
    check(tools2E.exist && tools2E.elec1 === 35 && tools2E.elec2 === 55 && tools2E.sensorHeading &&
          tools2E.c4Armed && tools2E.c4Max === 80 && tools2E.spotted &&
          tools2E.trapDmgOnce === 10 && tools2E.crowbarUnlocked,
      'Module 2E — Classic Tools (Motion Sensor, Elec Lockpicks, C4, Crowbar) & Passive Floor Traps verified: ' + JSON.stringify(tools2E));

    // 8. Module 2F: Combat AI Polish (Enemy leftover-AP AC carryover, dropped-weapon pickup, backup weapon draw)
    const ai2F = await page.evaluate(() => {
      restart({ keepCharacter: false }); hide();
      state.traits = []; state.perks = [];
      state.profile = { ...state.profile, strength: 6, perception: 6, agility: 6, skills: { smallGuns: 70, unarmed: 70 } };
      syncTraitsToProfile21();
      const k = getNpcCombatant('keeper', 'processingGate');
      k.hostile = true; k.hp = 40; k.dead = false; k.guard = 0;
      const baseGunOdds = rangedChance21({ id: 'pistol', weapon: 'pistol', skill: 'smallGuns', ammoType: null, range: 6 }, 'body', state.profile, {}, k);
      const baseMeleeOdds = Rules.chance({ id: 'punch' }, 'body', state.profile, k);
      // Enemy ends turn with 4 leftover AP -> k.guard = 4 -> lowers both ranged & melee hit chance by 4%!
      startCombat(false, k);
      state.combat.enemyQueue = [k];
      state.combat.activeEnemy = k;
      state.combat.enemyAP = 4;
      advanceEnemyQueue();
      const guardSaved = k.guard;
      const guardedGunOdds = rangedChance21({ id: 'pistol', weapon: 'pistol', skill: 'smallGuns', ammoType: null, range: 6 }, 'body', state.profile, {}, k);
      const guardedMeleeOdds = Rules.chance({ id: 'punch' }, 'body', state.profile, k);
      // Disarmed NPC picks up adjacent dropped weapon (2 AP)!
      k.weapon = null; k.disarmed = true; k.arms = false; k.flee = false;
      state.drops = [{ id: 'crowbar', qty: 1, zoneId: window.ACTIVE_ZONE_ID, x: k.x + 10, y: k.y }];
      state.combat.enemyQueue = [k]; state.combat.activeEnemy = k; state.combat.enemyAP = 8; state.combat.turn = 'enemy'; state.combat.action = null;
      enemyAction();
      const pickedUpWeapon = k.weapon === 'crowbar' && state.combat.enemyAP === 6;
      // Disarmed NPC with no adjacent drop draws backup weapon from e.loot (2 AP)!
      k.weapon = null; k.disarmed = true; state.drops = []; k.loot = { spear: 1 };
      state.combat.enemyQueue = [k]; state.combat.activeEnemy = k; state.combat.enemyAP = 8; state.combat.action = null;
      enemyAction();
      const drewBackup = k.weapon === 'spear' && state.combat.enemyAP === 6;
      leaveBattle('qa');
      const guardCleared = k.guard === 0;
      return {
        guardSaved,
        gunDrop: baseGunOdds - guardedGunOdds,
        meleeDrop: baseMeleeOdds - guardedMeleeOdds,
        pickedUpWeapon, drewBackup, guardCleared
      };
    });
    check(ai2F.guardSaved === 4 && ai2F.gunDrop === 4 && ai2F.meleeDrop === 4 &&
          ai2F.pickedUpWeapon && ai2F.drewBackup && ai2F.guardCleared,
      'Module 2F — Combat AI Polish (Enemy leftover-AP AC, dropped weapon pickup & backup draw) verified: ' + JSON.stringify(ai2F));

    check(errors.length === 0, 'Zero page errors during full Tier 2 QA run: ' + JSON.stringify(errors));
    console.log('\nALL ' + passed + ' TIER 2 FALLOUT 2 MECHANICS QA CHECKS PASSED!');
  } finally {
    await browser.close();
    srv.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
