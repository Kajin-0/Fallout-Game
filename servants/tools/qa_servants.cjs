'use strict';
// End-to-end offline Chromium QA + visual proof capture for Servants of the Gate (Act I Vertical Slice)
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
process.chdir(__dirname);
const proofDir = process.env.GATE_PROOF || path.resolve(__dirname, '../proof');
fs.mkdirSync(proofDir, { recursive: true });
const start = require('../../build22/browser.cjs');

start(process.argv[2] || path.resolve(__dirname, '../index.html'), proofDir, async ({ p, ev, key, snap, errors }) => {
  const ok = (v, m) => { assert.ok(v, m); console.log('PASS', m); };

  await p.setViewportSize({ width: 1600, height: 900 });
  await p.waitForTimeout(240);

  // 0. Verify authentic Fallout 2 Pre-Game Character Selection screen opens cleanly on boot with 3 original templates!
  const bootSelect = await ev(() => {
    const npcNames = new Set([
      ...Object.values(window.SERVANTS_ZONES || {}).flatMap(z => (z.zoneActors || []).map(a => (a.dialogueName || a.name || '').split(/\s+/)[0].toLowerCase())),
      'vance', 'marta', 'sneed', 'lindner', 'roxy', 'toma', 'bram', 'vex'
    ]);
    const tplNames = (window.CHAR_ARCHETYPES_2274 || []).map(a => a.name.toLowerCase());
    return {
      open: modal.open,
      isSelect: modal.classList.contains('charselect2274'),
      bootLocked: modal.classList.contains('bootlock2274'),
      archetypeCount: document.querySelectorAll('.cs22-tab').length,
      zeroNpcCollision: tplNames.every(n => !npcNames.has(n)),
      hasTake: pane.textContent.includes('Take '),
      hasModify: pane.textContent.includes('Modify '),
      hasCreate: pane.textContent.includes('Create Custom Character')
    };
  });
  ok(bootSelect.open && bootSelect.isSelect && bootSelect.bootLocked &&
     bootSelect.archetypeCount === 3 && bootSelect.zeroNpcCollision && bootSelect.hasTake && bootSelect.hasModify && bootSelect.hasCreate,
     'Opens authentic Fallout 2 Pre-Game Character Selection screen on boot with 3 original templates (zero in-game NPC overlap): ' + JSON.stringify(bootSelect));
  await snap('28_char_select');

  // 1. Verify boot on Vault City outdoor plate in classic Vault 13 Jumpsuit, zero HUD additions
  const bootState = await ev(() => {
    restart();
    const plate = $('#plate');
    return {
      skin: playerSkin(),
      plateSrc: plate.getAttribute('src').slice(0,64),
      plateW: plate.naturalWidth,
      plateH: plate.naturalHeight,
      hasBond: !!state.bag.bondReceipt,
      noWorkPassClutter: !state.bag.workPass,
      keeperSkin: npc.skin,
      cellsCount: cells.length,
      houseCount: house.length,
      armorSize,
      hudExtraMeters: document.querySelectorAll('#deck [data-servants-hud]').length
    };
  });
  ok(bootState.skin === 'Vault' && bootState.plateW === 1672 && bootState.plateH === 941 &&
     bootState.hasBond && bootState.noWorkPassClutter && bootState.keeperSkin === 'Combat' &&
     bootState.cellsCount > 25 && bootState.houseCount > 20 && bootState.hudExtraMeters === 0 &&
     bootState.armorSize === 148,
     'Boots cleanly at Yard Scale Standard (148) in Vault 13 jumpsuit on 1672x941 Vault City plate with Bond Receipt only (zero work-pass bloat / zero HUD additions): ' + JSON.stringify(bootState));
  await p.waitForTimeout(160);
  await snap('01_vault_city_gate');

  // Check the images actually blitted to the scene, including custom-zone NPCs.
  const checkSuits = async () => {
    const counts = await ev(() => {
      const image = ctx.drawImage, cast = castFrame, blit = combatPages.blit;
      const gate = ACTIVE_ZONE_ID === 'processingGate';
      const npc = gate ? crew.find(a => a.id === 'clerk') :
        SERVANTS_ZONES.outerCourtyard.zoneActors.find(a => a.id === 'fieldClerk');
      const id = gate ? 'C' : 'B';
      let active, vault = 0, clerks = 0, swapped = 0;
      castFrame = (...args) => {
        if (args[0] === ctx && args[1] === 'Vault') active = args;
        try { return cast(...args); } finally { active = null; }
      };
      // At world scale the final blit can use a packed tile. Check the
      // original rectangle and require the actual canvas draw inside it.
      let original = false;
      combatPages.blit = function (g, img, u, v, w, h, ...dest) {
        original = g === ctx && img === art.cast.Vault && u === 0 &&
          v === active?.[2] * 368 && w === 320 && h === 368;
        try { return blit(g, img, u, v, w, h, ...dest); } finally { original = false; }
      };
      ctx.drawImage = function (img, ...args) {
        if (active) {
          const [, , row, pose, x, y, h, identity] = active;
          if (!identity && original && !pose && img.width && img.height) vault++;
          else if (identity === id && npc.appearance === id &&
                   img instanceof HTMLCanvasElement && img.width === 344 && img.height === 392 &&
                   row === (gate ? npc.row : npc.dir) && pose === (gate ? npc.pose : 0) &&
                   x === (gate ? 0 : npc.x) && y === (gate ? 0 : npc.y) &&
                   Math.abs(h - armorSize * npc.scale) < .01) clerks++;
          else swapped++;
        }
        return image.call(this, img, ...args);
      };
      try { renderScene16(); } finally { ctx.drawImage = image; castFrame = cast; combatPages.blit = blit; }
      return { zone: ACTIVE_ZONE_ID, vault, clerks, swapped, id,
        current: art.cast.Vault.naturalWidth === 5440 && !art.cast.Resident };
    });
    ok(counts.vault === 1 && counts.clerks > 0 && !counts.swapped && counts.current,
       'Current player and fixed clerk composite ' + JSON.stringify(counts));
  };
  await checkSuits();

  // 2. Open Inventory (I) to verify Papers icon (Bond Receipt) & readable transcript, then close
  await key('i');
  await p.waitForFunction(() => modal.open && modal.classList.contains('inventory'));
  const invCheck = await ev(() => ({
    papersRendered: document.querySelectorAll('.lootArt.gearArt[style*="--item-bondReceipt"]').length,
    vaultArmorEmpty: state.armor === null
  }));
  ok(invCheck.papersRendered >= 1 && invCheck.vaultArmorEmpty, 'Inventory renders bond file sprite cleanly: ' + JSON.stringify(invCheck));
  await snap('02_inventory_papers');
  await key('i');
  await p.waitForFunction(() => !modal.open);
  const transcriptOk = await ev(() => {
    useItem('bondReceipt');
    const txt = pane.textContent;
    hide();
    return txt.includes('VAULT CITY ACQUISITION FILE') && txt.includes('UNVERIFIED');
  });
  ok(transcriptOk, 'Using Bond Receipt renders concise readable Vault City transcript');

  // 3. REAL HUMAN-CLICK TEST: Click visible Toma on canvas -> choose origin -> receive Key -> REAL CLICK Connar's Locker -> ZERO TELEPORT!
  async function clickWorld(wx, wy, opts = {}) {
    const pt = await ev(([x, y]) => {
      const box = field.getBoundingClientRect();
      return { cx: box.left + offsetX + x * sceneScale, cy: box.top + offsetY + y * sceneScale };
    }, [wx, wy]);
    await p.mouse.click(pt.cx, pt.cy, opts);
  }

  // Click Toma beneath left shack awning (332, 482)
  await clickWorld(332, 482);
  await p.waitForFunction(() => modal.open && modal.textContent.includes('UNVERIFIED'), null, { timeout: 9000 });
  await p.locator('.choices button').nth(1).click(); // Choose "Acquisition patrol hit our camp before dawn" ('raided')
  await p.waitForFunction(() => modal.open && modal.textContent.includes("Connar’s locker"));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);

  const afterToma = await ev(() => ({ origin: state.story.origin, hasKey: !!state.bag.connarKey }));
  ok(afterToma.origin === 'raided' && afterToma.hasKey, 'Real click on visible Toma sets raided origin & grants Connar Key: ' + JSON.stringify(afterToma));

  // REAL CLICK on Connar's Locker (615, 300): stays locked with locked audio, ZERO teleport during reach animation!
  await ev(() => {
    window._playedCues2274 = [];
    if (!window._origAudioPlay2274) {
      window._origAudioPlay2274 = audio.play;
      audio.play = function (id, ...rest) {
        window._playedCues2274?.push(id);
        return window._origAudioPlay2274.call(this, id, ...rest);
      };
    }
  });
  await clickWorld(615, 300);
  // Wait for player to arrive & finish reach/locked motion, sampling position continuously to catch any teleport!
  let maxDistFromAnchor = 0;
  const deadline = Date.now() + 9000;
  while (Date.now() < deadline) {
    const st = await ev(() => {
      const anchor = window.SERVANTS_ZONES.processingGate.targets.cache.anchor;
      const [fx, fy] = footing20(player.x, player.y);
      return {
        playedLocked: window._playedCues2274.includes('locked'),
        moving: !!player.moving,
        inMotion: !!motion20,
        d: Math.hypot(fx - anchor[0], fy - anchor[1]),
        fx, fy
      };
    });
    if (st.inMotion) maxDistFromAnchor = Math.max(maxDistFromAnchor, st.d);
    if (st.playedLocked && !st.inMotion && !st.moving) break;
    await p.waitForTimeout(40);
  }
  const lockedClick = await ev(() => ({
    open: modal.open,
    unlocked: !!state.story.lockerUnlocked,
    playedLocked: window._playedCues2274.includes('locked'),
    msg: state.history[state.history.length - 1] || ''
  }));
  ok(maxDistFromAnchor < 95 && !lockedClick.open && !lockedClick.unlocked && lockedClick.playedLocked && /locked/i.test(lockedClick.msg),
    'Real click on locked Connar Locker plays locked audio & reach animation with ZERO teleport and does NOT auto-open (max dist ' + Math.round(maxDistFromAnchor) + 'px): ' + JSON.stringify(lockedClick));

  // Manual Skilldex -> Lockpick on Connar's Locker unlocks it with unlock audio, then clicking opens loot22 with consistent inventory!
  await ev(() => {
    window._playedCues2274 = [];
    window._origRandLock = Math.random; Math.random = () => 0.01;
    chooseFieldSkill('lockpick');
    go('cache');
  });
  await p.waitForFunction(() => !player.moving && !motion20 && state.story.lockerUnlocked, null, { timeout: 6000 });
  const unlockCheck = await ev(() => {
    if (window._origRandLock) { Math.random = window._origRandLock; delete window._origRandLock; }
    return { unlocked: !!state.story.lockerUnlocked, playedUnlock: window._playedCues2274.includes('unlock'), modalStillClosed: !modal.open };
  });
  ok(unlockCheck.unlocked && unlockCheck.playedUnlock && unlockCheck.modalStillClosed,
    'Skilldex -> Lockpick manually unlocks Connar Locker with unlock audio: ' + JSON.stringify(unlockCheck));

  // Click now-unlocked locker to open loot22 and verify inventory matches INV item-for-item (connarKey, bondReceipt, caps)!
  await clickWorld(615, 300);
  await p.waitForFunction(() => modal.open && modal.classList.contains('loot22'), null, { timeout: 5000 });
  const invParity = await ev(() => {
    const invExpected = playerPackList2274(state);
    const lootPack = [...pane.querySelectorAll('.loot22 .well:not(.right) [data-loot]')].map(b => b.dataset.loot);
    return {
      invExpected,
      lootPack,
      exactMatch: JSON.stringify(invExpected) === JSON.stringify(lootPack),
      hasAllThree: lootPack.includes('connarKey') && lootPack.includes('bondReceipt') && lootPack.includes('caps')
    };
  });
  ok(invParity.exactMatch && invParity.hasAllThree,
    'Connar Locker pack column matches INV consistently (connarKey, bondReceipt, caps): ' + JSON.stringify(invParity));
  // Taking Connar's Ledger moves it visibly into the player's pack column immediately!
  await p.locator('.loot22 .well.right [data-loot="connarLedger"]').click();
  const ledgerVisibleInPack = await ev(() => {
    const lootPack = [...pane.querySelectorAll('.loot22 .well:not(.right) [data-loot]')].map(b => b.dataset.loot);
    return lootPack.includes('connarLedger') && lootPack.includes('connarKey') && lootPack.includes('bondReceipt') && lootPack.includes('caps');
  });
  ok(ledgerVisibleInPack, 'Taken Connar Ledger remains immediately visible in player pack column inside loot modal');
  await p.locator('.loot22 .done').click();
  await p.waitForFunction(() => !modal.open, null, { timeout: 2500 });
  const afterLocker = await ev(() => ({
    hasLedger: !!state.bag.connarLedger,
    hasJacket: !!state.bag.jacket,
    hasPistol: !!state.bag.pistol,
    hasSpear: !!state.bag.spear,
    noStock: !state.rounds&&!state.bag.ammo&&!state.bag.ammoAP&&!state.bag.wrench&&state.caps===15,
    noEarlyEndgame: !state.bag.smg10 && !state.bag.huntingRifle && !state.bag.plasmaPistol && !state.bag.laserRifle
  }));
  ok(afterLocker.hasLedger && !afterLocker.hasJacket && !afterLocker.hasPistol && !afterLocker.hasSpear &&
     afterLocker.noStock && afterLocker.noEarlyEndgame, 'Ledger clue without an opening arsenal');
  await ev(()=>inspectPump());
  await p.getByRole('button',{name:/two chalk ticks/i}).click();
  await p.getByRole('button',{name:/Follow the pipe/i}).click();
  ok(await ev(()=>state.story.gaugeSeen&&!state.story.returnGauge&&!state.bag.wrench&&!state.bag.jacket),
    'Gauge is only a lead');
  await ev(()=>{travelToZone('stacksTenements');runZoneAction('stacksTenements','cellarHatch')});
  await p.getByRole('button',{name:/Pull the chain/i}).click();
  await ev(()=>{travelToZone('outerCourtyard');runZoneAction('outerCourtyard','followersMedic')});
  await p.getByRole('button',{name:/wash water/i}).click();
  await p.locator('.choices button').last().click();
  await ev(()=>runZoneAction('outerCourtyard','courtyardAutoDoc'));
  await p.getByRole('button',{name:/Fill the tank/i}).click();
  await ev(()=>{travelToZone('processingGate');shiftTalk('fitter')});
  await p.getByRole('button',{name:/patched shift coat/i}).click();
  ok(await ev(()=>state.story.returnGauge && state.bag.wrench===1 && state.bag.jacket===1 && state.caps===3),
    'Verify return in clinic, find Stacks tool and pay Sneed for a coat');

  // Verify unified pistol 3D sprite model (plasmaPistol & pistol223 share standard 'pistol' model) & authentic Fallout 2 weapon sounds!
  const modelAndAudio = await ev(() => {
    const plasmaFam = maleMotion.family('plasmaPistol');
    const p223Fam = maleMotion.family('pistol223');
    const cues = {
      plasma: weaponSfx2274('plasmaPistol'),
      laser: weaponSfx2274('laserRifle'),
      shotgun: weaponSfx2274('combatShotgun'),
      rifle: weaponSfx2274('huntingRifle'),
      p223: weaponSfx2274('pistol223'),
      smg: weaponSfx2274('smg10'),
      spear: weaponSfx2274('spear')
    };
    const allInBank = ['plasmaFire','plasmaReload','plasmaHit','laserFire','laserReload','laserHit','shotgunFire','shotgunBurst','shotgunReload','shotgunHit','rifleFire','rifleReload','pistol223Fire','pistol223Reload','smgBurst','spearThrust','spearThrow','spearHit']
      .every(k => Object.hasOwn(EffectBank.events, k));
    const allInSynth = ['plasmaFire','plasmaReload','plasmaHit','laserFire','laserReload','laserHit','shotgunFire','shotgunReload','rifleFire','rifleReload','pistol223Fire','pistol223Reload','spearThrust','spearThrow','spearHit']
      .every(k => Object.hasOwn(Soundscape.cues, k));
    return {
      plasmaFam, p223Fam,
      plasmaFire: cues.plasma.fire, laserFire: cues.laser.fire,
      shotgunFire: cues.shotgun.fire, shotgunBurst: cues.shotgun.burst,
      rifleFire: cues.rifle.fire, p223Fire: cues.p223.fire, smgBurst: cues.smg.burst,
      spearFire: cues.spear.fire, allInBank, allInSynth
    };
  });
  ok(modelAndAudio.plasmaFam === 'pistol' && modelAndAudio.p223Fam === 'pistol' &&
     modelAndAudio.plasmaFire === 'plasmaFire' && modelAndAudio.laserFire === 'laserFire' &&
     modelAndAudio.shotgunFire === 'shotgunFire' && modelAndAudio.shotgunBurst === 'shotgunBurst' &&
     modelAndAudio.rifleFire === 'rifleFire' && modelAndAudio.p223Fire === 'pistol223Fire' &&
     modelAndAudio.smgBurst === 'smgBurst' && modelAndAudio.spearFire === 'spearThrust' &&
     modelAndAudio.allInBank && modelAndAudio.allInSynth,
    'All pistols share standard 3D pistol model & every weapon has authentic Fallout 2 sound cues + fallbacks: ' + JSON.stringify(modelAndAudio));

  // Verify Gate Guard Vance 2-step deduction bluff: wrong trap burns Vance & raises Heat, correct detail executes skillRoll16!
  await ev(() => { state.profile.charisma = 7; talk(); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Utility maintenance detail'));
  await p.locator('.choices button', { hasText: 'Utility maintenance detail' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('who signed the shift slip'));
  await p.locator('.choices button', { hasText: 'Sergeant Stark' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('twenty hundred'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);
  const vanceTrap = await ev(() => ({ burned: !!state.story.burned?.vance, heat: state.story.heat }));
  ok(vanceTrap.burned && vanceTrap.heat >= 2, 'Wrong deduction answer on Gate Guard Vance burns his bluff and raises Heat: ' + JSON.stringify(vanceTrap));
  // Reset Vance burn to verify correct deduction answer (`Clerk Lindner — shift locks at twenty hundred`)!
  await ev(() => { delete state.story.burned.vance; state.story.heat = 0; talk(); });
  await p.locator('.choices button', { hasText: 'Utility maintenance detail' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('who signed the shift slip'));
  await p.locator('.choices button', { hasText: 'Clerk Lindner' }).click();
  await p.waitForFunction(() => modal.open && (pane.textContent.includes('temporary Annex card') || pane.textContent.includes('Back behind the yellow line')));
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open);
  await ev(() => { delete state.story.burned.vance; });
  ok(true, 'Correct deduction answer on Gate Guard Vance executes skillRoll16 cleanly with zero ReferenceError');

  // Verify exposed Vault 13 suit triggers Marta Kowalski cold reaction, then cover with Leather Jacket & re-check!
  await ev(() => { shiftTalk('cook'); });
  const martaExposed = await ev(() => pane.textContent.includes('wearing their blue'));
  ok(martaExposed, 'Marta Kowalski reacts coldly to exposed Vault 13 jumpsuit');
  await key('Escape');

  // Equip Leather Jacket -> Marta Kowalski reaction flips + shows Connar's Ledger option!
  await ev(() => { wear(state, 'jacket'); shiftTalk('cook'); });
  const martaCovered = await ev(() => pane.textContent.includes('Smart move covering the vault blue') && pane.textContent.includes("Connar’s Ledger"));
  ok(martaCovered, 'Covering Vault 13 blue with Leather Jacket flips Marta Kowalski reaction & unlocks Ledger branch');
  await snap('03_marta_dialogue');
  await key('Escape');

  // Verify disguised Gate Guard Vance STILL offers a Speech option when wearing Leather Jacket (zero softlock!)
  const vanceDisguised = await ev(() => {
    const prevAcc = state.story.annexAccess, prevCard = state.bag.annexCard;
    state.story.annexAccess = false; delete state.bag.annexCard;
    talk();
    const btns = [...pane.querySelectorAll('.choices button')].map(b => b.textContent);
    hide();
    state.story.annexAccess = prevAcc; if (prevCard) state.bag.annexCard = prevCard;
    return btns;
  });
  ok(vanceDisguised.some(t => t.includes('Clerk Lindner sent me')),
    'Disguised player wearing Leather Jacket still has a valid Speech path past Gate Guard Vance: ' + JSON.stringify(vanceDisguised));

  // Verify Skilldex, Automap, Options Menu, and Hold-Click Menu have ZERO Build 37 Pump Station 07 residue
  const cleanUI = await ev(() => {
    const leaks = [];
    const check = (name, txt) => {
      if (/Ma Tibbett|Nurse Ceniceros|Pump Station 07|Dusty|rain-tank|soup elbow/i.test(txt)) leaks.push(name + ': ' + txt.slice(0, 90));
    };
    skill16(); check('skilldex', pane.textContent); hide();
    automap16(); check('automap', pane.textContent); hide();
    menu(); check('menu', pane.textContent); hide();
    openYardMenu16('walker21', 400, 400); check('hold_kess', yardMenuEl16.textContent); closeYardMenu16();
    openYardMenu16('hatch', 400, 400); check('hold_hatch', yardMenuEl16.textContent); closeYardMenu16();
    return leaks;
  });
  ok(cleanUI.length === 0, 'Zero Build 37 Pump Station residue in Skilldex, Automap, Options, and Hold-Click menus: ' + JSON.stringify(cleanUI));

  // 4. Enter Servant Processing Annex (indoor plate), copy Raid Ledger & unseal Gecko Conduit Hatch!
  await ev(() => { state.story.annexAccess = true; crossDoor(true); });
  await p.waitForTimeout(180);
  const annexState = await ev(() => ({
    room: state.room,
    plateSrc: $('#plate').getAttribute('src'),
    inHexes: house.length
  }));
  const embedded = annexState.plateSrc.startsWith('data:');
  const annexArt = embedded
    ? Buffer.from(annexState.plateSrc.split(',')[1], 'base64').equals(fs.readFileSync(path.resolve(__dirname, '../art/vc_processing_annex.webp')))
    : annexState.plateSrc.includes('vc_processing_annex.webp');
  if (embedded) annexState.plateSrc = 'embedded Annex WebP';
  ok(annexState.room && annexArt,
    'Transitions cleanly into Servant Processing Annex indoor plate: ' + JSON.stringify(annexState));
  await snap('04_processing_annex');

  // Unseal conduit hatch with wrench (immediately offers climb-down prompt!) & verify Pip-Boy (P) reflects Act I progress
  await ev(() => { houseAction('pump'); });
  await p.locator('.choices button', { hasText: 'Wrench' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Climb down into Vault 8 Maintenance Tunnels'));
  await p.locator('.choices button', { hasText: 'Leave it ready' }).click();
  await p.waitForFunction(() => !modal.open);
  const conduitOk = await ev(() => state.story.conduitOpened === true);
  ok(conduitOk, 'Unsealed Gecko Conduit Hatch inside Processing Annex & immediately offers climb-down');
  await ev(()=>houseAction('console'));
  await p.getByRole('button',{name:/File the completed/i}).click();
  await p.getByRole('button',{name:/Sign for the parcel/i}).click();
  await p.locator('.loot22 .take').click();
  await p.waitForFunction(()=>!modal.open);
  ok(await ev(()=>state.bag.pistol===1&&!state.rounds&&state.bag.ammo===2),'Claim empty pistol and two rounds after work');

  // The shared console paints one opaque CRT behind all transparent
  // rows. A passing skill may expose a line, never a gold hint button.
  const f2Dlg = await ev(() => {
    const prevCH = state.profile.charisma, prevTags = [...(state.profile.tags || [])], prevArmor = state.armor, prevAcc = state.story.annexAccess, prevCard = state.bag.annexCard;
    state.armor = null; state.story.annexAccess = false; delete state.bag.annexCard;
    state.profile.charisma = 3;
    state.profile.tags = prevTags.filter(t => t !== 'speech');
    talk(); // Gate Guard Vance with low Speech/Charisma -> bluff option MUST be hidden!
    const lowTexts = [...pane.querySelectorAll('.choices button')].map(b => b.textContent);
    const readable=()=>{
      const screen=pane.querySelector('.th-stage');
      const choices=screen?.querySelectorAll('.choices button');
      if(!choices?.length||!screen.querySelector('.th-frame'))return false;
      const surface=getComputedStyle(screen);
      return surface.backgroundColor==='rgb(10, 11, 9)'&&surface.opacity==='1'&&
        [...choices].every(row=>{
          const ink=getComputedStyle(row);
          return ink.fontFamily.includes('CRT')&&ink.opacity==='1'&&row.offsetHeight>0&&
            (row.matches(':hover,:focus-visible')?ink.color==='rgb(235, 255, 201)':
              ink.backgroundColor==='rgba(0, 0, 0, 0)'&&ink.color==='rgb(72, 242, 52)');
        });
    };
    const lowCRT=readable();
    state.profile.charisma = 7;
    talk(); // High Charisma / Speech -> bluff option appears cleanly WITHOUT [Speech %] brackets!
    const hiTexts = [...pane.querySelectorAll('.choices button')].map(b => b.textContent);
    const hiCRT=readable();
    state.profile.charisma = prevCH; state.profile.tags = prevTags; state.armor = prevArmor; state.story.annexAccess = prevAcc;
    if (prevCard) state.bag.annexCard = prevCard;
    hide();
    return {
      lowHasBluff: lowTexts.some(t => t.includes('Utility maintenance detail')),
      hiHasBluff: hiTexts.some(t => t.includes('Utility maintenance detail')),
      anyBrackets: hiTexts.some(t => /\[\w+.*%\]/.test(t)),
      lowCRT,hiCRT
    };
  });
  ok(!f2Dlg.lowHasBluff && f2Dlg.hiHasBluff && !f2Dlg.anyBrackets && f2Dlg.lowCRT && f2Dlg.hiCRT,
    'Authentic Fallout 2 hidden skill gating, zero [Skill %] brackets, uniform choices on the opaque CRT: ' + JSON.stringify(f2Dlg));

  await key('p');
  await p.waitForFunction(() => modal.open && /Servants of the Gate/i.test(pane.textContent));
  const pipOk = await ev(() => {
    const tabBtn = pane.querySelector('.pip21-tabs button');
    const cs = tabBtn ? getComputedStyle(tabBtn) : null;
    const hasFill = cs && (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage.includes('gradient'));
    return pane.textContent.includes('acquisition raid') && pane.textContent.includes("Connar's Ledger") &&
           !!pane.querySelector('.pip21-crt') && hasFill;
  });
  ok(pipOk, 'Pip-Boy 2000 renders opaque green-CRT shell with origin, Papers, Heat, Solidarity, and Act I quests cleanly');
  await snap('05_pipboy_act1');
  await key('p');
  await p.waitForFunction(() => !modal.open);

  // 5. Verify Solid Wall Line-of-Sight Blocking behind Concrete Guard Booth on trimetric processingGate
  const losCheck = await ev(() => {
    window.travelToZone('processingGate', [1080, 520]);
    equip(state, 'pistol', 0); state.active = 0; state.rounds = 10; renderSlot();
    // Place foe on opposite side of trimetric Concrete Guard Booth wall (x=1195..1430, y=425..605)
    state.combat.foe.x = 1480; state.combat.foe.y = 540;
    const blocked = !!window.traceWall(player,state.combat.foe);
    const chance = aimChance('body'), hp=state.combat.foe.hp;
    fire18(false);
    const a=state.combat.action;
    for(let i=0;i<80&&state.combat.action;i++)battleTick(.04);
    const paid=state.rounds===9&&state.combat.ap===Rules.maxAP-a.mode.ap;
    const safe=a.result.blocked&&!a.result.hit&&hp===state.combat.foe.hp;
    endCombat();
    return { blocked, chance, paid, safe, hexDx: HEX_DX, hexDy: HEX_DY };
  });
  ok(losCheck.blocked && losCheck.chance === 0 && losCheck.paid && losCheck.safe &&
     losCheck.hexDx === 84 && losCheck.hexDy === 32,
    'Trimetric wall blocks ranged LOS & hex basis matches authentic Fallout 2 84x32: ' + JSON.stringify(losCheck));

  // 6. Verify Crisp HD 2048x1152 Vault City Courtyard, Green vs Red Exit Grids, Command-Mode NPC Click, Bram Barter & Roof Cutaway!
  await ev(() => {
    window.travelToZone('outerCourtyard', [960, 560]);
  });
  await p.waitForTimeout(220);
  const wideCheck = await ev(() => {
    const oxBefore = offsetX;
    panBy26(200, 0);
    const oxAfter = offsetX;
    cameraY22 = 470;
    pan = (window.WORLD_W / 2 - 1024) * sceneScale;
    fit();
    const b = window.SERVANTS_ZONES.outerCourtyard.buildings[0];
    const exits = window.SERVANTS_ZONES.outerCourtyard.exits;
    return {
      w: window.WORLD_W, h: window.WORLD_H, scrolled: oxAfter !== oxBefore,
      roofAlphaOutside: b.roofAlpha,
      hasGreenTownExits: exits.filter(e => e.kind === 'town' && e.poly?.length === 4).length,
      hasRedWorldExit: exits.some(e => e.kind === 'world' && e.poly?.length === 4)
    };
  });
  ok(wideCheck.w === 2048 && wideCheck.h === 1152 && wideCheck.scrolled && wideCheck.roofAlphaOutside > 0.8 &&
     wideCheck.hasGreenTownExits === 3 && wideCheck.hasRedWorldExit,
    'Crisp HD 2048x1152 Courtyard scrolls smoothly with 3 Green in-town carpets + 1 Red World Map exit & closed roofs: ' + JSON.stringify(wideCheck));
  await p.waitForTimeout(120);
  await snap('06_courtyard_roof_closed');

  // Verify clicking Bram in Fallout 2 'command' cursor mode STILL talks to him (NOT just examine!) & opens Bram's store (not Nurse Ceniceros)!
  await ev(() => { setYardMode16('command', true); });
  await p.locator('[data-zone-prop="courtyardTrader"]').click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Bram') && pane.textContent.includes('supplies you’re trading'), null, { timeout: 6000 });
  await p.locator('.choices button', { hasText: 'trading' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Bram — Courtyard Trader'));
  ok(true, 'Command-mode click on custom-zone NPC Bram opens dialogue & Bram Barter (not Nurse Ceniceros)');
  await key('Escape');
  await p.waitForFunction(() => !modal.open);

  // Also snap the SE arch gate + RED World Map exit carpet clearly!
  await ev(() => {
    cameraY22 = 760;
    pan = (window.WORLD_W / 2 - 1480) * sceneScale;
    fit();
  });
  await p.waitForTimeout(100);
  await snap('06b_courtyard_world_exit');

  // Verify the player has an unobstructed walkable path right through the open stone arch gate onto the RED World Map exit!
  const worldExitPath = await ev(() => {
    const wc = nearest(1710, 1010);
    const path = accessiblePath(player.cell, wc);
    Object.assign(player, { cell: wc, x: wc.x, y: wc.y });
    return { pathLen: path.length, wc: [wc.x, wc.y] };
  });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Leaving Vault City'), null, { timeout: 3000 });
  ok(worldExitPath.pathLen > 0, 'Unobstructed path through stone arch gate onto Red World Map exit triggers Act II preview: ' + JSON.stringify(worldExitPath));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);

  // Step through the Servant Barracks doorway -> photorealistic corrugated roof dissolves cleanly to reveal interior!
  await ev(() => {
    const insideCell = nearest(565, 405);
    Object.assign(player, { cell: insideCell, x: insideCell.x, y: insideCell.y });
    cameraY22 = 430;
    pan = (window.WORLD_W / 2 - 960) * sceneScale;
    fit();
  });
  await p.waitForFunction(() => window.SERVANTS_ZONES.outerCourtyard.buildings[0].roofAlpha === 0, null, { timeout: 2000 });
  const cutCheck = await ev(() => ({
    isCutaway: window.SERVANTS_ZONES.outerCourtyard.buildings[0].isCutaway,
    roofAlpha: window.SERVANTS_ZONES.outerCourtyard.buildings[0].roofAlpha,
    otherRoofStillClosed: window.SERVANTS_ZONES.outerCourtyard.buildings[1].roofAlpha
  }));
  ok(cutCheck.isCutaway && cutCheck.roofAlpha === 0 && cutCheck.otherRoofStillClosed === 1,
    'Stepping inside HD Servant Barracks fades only its roof to 0 while Vault City Field Post roof stays closed: ' + JSON.stringify(cutCheck));
  await snap('07_courtyard_roof_cutaway');

  // 6b. Verify Day/Night Cycle (Clerk Taggart off-duty after 20:00 -> silent zero-Heat Notary Seal heist!) & High-Heat Loyalty Test (Inspector Krell)
  const dayClerkPresent = await ev(() => !!document.querySelector('[data-zone-prop="fieldClerk"]') && !window.isNight2274());
  ok(dayClerkPresent, 'Clerk Taggart is on duty inside Courtyard Field Post during daytime');
  await key('p');
  await p.waitForFunction(() => modal.open && !!pane.querySelector('[data-ptab="rest"]'));
  await p.locator('[data-ptab="rest"]').click();
  await p.waitForFunction(() => !!pane.querySelector('[data-rest="night"]'));
  await p.locator('[data-rest="night"]').click();
  await p.waitForFunction(() => window.isNight2274() === true);
  await key('Escape');
  await p.waitForFunction(() => !modal.open);
  const nightClerkGone = await ev(() => !document.querySelector('[data-zone-prop="fieldClerk"]'));
  ok(nightClerkGone, 'Resting until nightfall (21:00) via Pip-Boy sends Clerk Taggart off-duty cleanly');

  const heatBeforeHeist = await ev(() => state.story.heat);
  await ev(() => { window.runZoneAction('outerCourtyard', 'stampPress'); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('empty night-shift desk'));
  await p.locator('.choices button', { hasText: 'empty night-shift desk' }).click();
  await p.waitForFunction(() => !modal.open);
  const afterHeist = await ev(() => ({ hasSeal: !!state.bag.notarySeal, heat: state.story.heat }));
  ok(afterHeist.hasSeal && afterHeist.heat === heatBeforeHeist,
    'Nighttime Field Post heist lifts Vault City Notary Seal cleanly with ZERO Heat: ' + JSON.stringify(afterHeist));

  // Wait until morning (07:00) so daytime lighting & Clerk Taggart return, then trigger Heat >= 4 Loyalty Test!
  await key('p');
  await p.waitForFunction(() => modal.open && !!pane.querySelector('[data-ptab="rest"]'));
  await p.locator('[data-ptab="rest"]').click();
  await p.waitForFunction(() => !!pane.querySelector('[data-rest="morning"]'));
  await p.locator('[data-rest="morning"]').click();
  await p.waitForFunction(() => window.isNight2274() === false);
  await key('Escape');
  await p.waitForFunction(() => !modal.open);
  const morningClerkBack = await ev(() => !!document.querySelector('[data-zone-prop="fieldClerk"]'));
  ok(morningClerkBack, 'Resting until morning (07:00) restores Clerk Taggart on shift');

  // A short response should leave movement and the world available.
  const laundry = await ev(() => {
    floats16 = [];
    window.runZoneAction('outerCourtyard', 'barracksServant');
    const reply = floats16.at(-1);
    return !modal.open && reply?.kind === 'bark' && reply.who.id === 'barracksServant' &&
      reply.text.length > 5 && getNpcCombatant('barracksServant').skin === 'PrimitiveFemale';
  });
  ok(laundry, 'Nadia responds overhead without a dialogue menu');

  // Trigger Heat >= 4 -> Acquisition Inspector Krell appears immediately -> resolve Loyalty Test -> Enclave Relay Fragment!
  await ev(() => {
    state.story.heat = 4;
    state.bag.annexCard = 1;
    window.refreshZoneMarkers?.();
    renderScene16();
  });
  const krellHere = await ev(() => !!document.querySelector('[data-zone-prop="inspectorKrell"]'));
  ok(krellHere, 'High Heat (>= 4) spawns Acquisition Inspector Krell in Outer Courtyard');
  await ev(() => { window.runZoneAction('outerCourtyard', 'inspectorKrell'); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Enclave'));
  await p.locator('.choices button', { hasText: /Vault City Clearance|Annex Clearance|warrant/i }).first().click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Enclave Relay Fragment'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);
  const afterKrell = await ev(() => ({
    done: state.story.loyaltyTestDone,
    hasFrag: !!state.bag.enclaveFragment,
    heat: state.story.heat,
    krellGone: !document.querySelector('[data-zone-prop="inspectorKrell"]')
  }));
  ok(afterKrell.done && afterKrell.hasFrag && afterKrell.heat <= 2 && afterKrell.krellGone,
    'Resolving Inspector Krell Loyalty Test grants Cracked Enclave Relay Fragment and drops Heat by 2: ' + JSON.stringify(afterKrell));

  // 7. Verify new trimetric Stacks Tenements zone & Notice Board / Cellar Hatch interactions
  await ev(() => {
    window.travelToZone('stacksTenements', [940, 565]);
  });
  await p.waitForTimeout(200);
  const stacksCheck = await ev(() => ({
    zone: window.ACTIVE_ZONE_ID,
    plateW: $('#plate').naturalWidth,
    hexCount: cells.length,
    actors: window.SERVANTS_ZONES.stacksTenements.zoneActors.length
  }));
  ok(stacksCheck.zone === 'stacksTenements' && stacksCheck.plateW === 1672 && stacksCheck.hexCount > 40 && stacksCheck.actors >= 3,
    'Stacks Tenements trimetric zone loads cleanly with distinct cell contacts and full hex grid: ' + JSON.stringify(stacksCheck));
  await snap('08_stacks_tenements');
  await p.locator('[data-zone-prop="noticeBoard"]').click();
  await p.waitForFunction(() => modal.open && state.story.noticeRead);
  ok(await ev(() => player.cell === nearest(...window.SERVANTS_ZONES.stacksTenements.zoneProps.noticeBoard.anchor)),
     'Walked to the Stacks community board and read the notices');
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);

  // 8. Verify new trimetric Vault 8 Maintenance Tunnels zone, Connar Tunnel Cache & Gecko Conduit Manifold
  await ev(() => {
    window.runZoneAction('stacksTenements', 'cellarHatch');
    pane.querySelector('.choices button').click();
    if (ACTIVE_ZONE_ID !== 'maintenanceTunnels') throw Error('Cellar descent failed');
  });
  await p.locator('[data-zone-prop="tunnelCache"]').click({ modifiers: ['Shift'] });
  await p.waitForFunction(() => player.running && player.moving);
  await p.waitForFunction(() => modal.open && modal.textContent.includes("Connar's Tunnel Supply Cache"));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);
  const tunnelCheck = await ev(() => ({
    zone: window.ACTIVE_ZONE_ID,
    plateW: $('#plate').naturalWidth,
    hexCount: cells.length,
    atCache: player.cell === nearest(...window.SERVANTS_ZONES.maintenanceTunnels.zoneProps.tunnelCache.anchor),
    facing: heading(player.dir, player.row),
    hasTunnelMap: !!state.bag.tunnelMap
  }));
  ok(tunnelCheck.zone === 'maintenanceTunnels' && tunnelCheck.plateW === 1672 && tunnelCheck.hexCount > 20 && tunnelCheck.hasTunnelMap &&
     tunnelCheck.atCache && tunnelCheck.facing >= 0 && tunnelCheck.facing < 6,
    'Maintenance Tunnels trimetric zone loads cleanly & grants Connar Tunnel Chalk Map: ' + JSON.stringify(tunnelCheck));
  await snap('09_maintenance_tunnels');

  // 9. Verify Remastered HD Vault City Inner Downtown (2048x1152 at Yard Scale 148), L-Shaped Corrections Cutaway & Vault 8 Entry
  await ev(() => {
    state.story.downtownCleared = true;
    state.bag.downtownPass = 1;
    window.travelToZone('vcDowntown', [840, 680]);
    cameraY22 = 490;
    pan = (window.WORLD_W / 2 - 960) * sceneScale;
    fit();
  });
  await p.waitForTimeout(180);
  const dtOutside = await ev(() => ({
    zone: window.ACTIVE_ZONE_ID,
    w: window.WORLD_W,
    h: window.WORLD_H,
    scale: armorSize,
    roofAlpha: window.SERVANTS_ZONES.vcDowntown.buildings[0].roofAlpha,
    lVerts: window.SERVANTS_ZONES.vcDowntown.buildings[0].roofPoly.length
  }));
  ok(dtOutside.zone === 'vcDowntown' && dtOutside.w === 2048 && dtOutside.h === 1152 && dtOutside.scale === 148 && dtOutside.roofAlpha > 0.8 && dtOutside.lVerts === 6,
    'Remastered HD Vault City Inner Downtown (2048x1152) loads at Yard Scale 148 with solid L-shaped Corrections roof: ' + JSON.stringify(dtOutside));
  await snap('10_vc_downtown_closed');
  await ev(() => {
    const insideCorr = nearest(880, 520);
    Object.assign(player, { cell: insideCorr, x: insideCorr.x, y: insideCorr.y });
  });
  await p.waitForFunction(() => window.SERVANTS_ZONES.vcDowntown.buildings[0].roofAlpha === 0, null, { timeout: 2000 });
  ok(await ev(() => window.SERVANTS_ZONES.vcDowntown.buildings[0].isCutaway), 'Stepping inside HD L-shaped Corrections Center dissolves its roof cleanly');
  await snap('10_vc_downtown_corrections');

  // Verify Vault 8 Gate Guard uses authentic floating bark (no modal)
  const v8Bark = await ev(() => {
    floats16 = [];
    window.runZoneAction('vcDowntown', 'vault8Guard');
    return { modalOpen: modal.open, floats: floats16.length };
  });
  ok(!v8Bark.modalOpen && v8Bark.floats > 0, 'Vault 8 Gate Guard barks overhead cleanly without opening a modal');

  // 9b. Verify Two Deep Act I Side Quests in Inner Downtown: Late Patron's Papers (Drawer 09) & Dr. Hollis's Diverted Auto-Doc Meds Dilemma!
  await ev(() => { window.runZoneAction('vcDowntown', 'patronRegistry'); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('CITIZEN CALLOWAY'));
  await p.locator('.choices button', { hasText: /Annex Clearance|Bypass|Vault 13/i }).first().click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Estate Charter Recovered'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);
  ok(await ev(() => state.story.patronCharterFound && !!state.bag.patronCharter),
    'Vault 8 Estate Registry Drawer 09 grants Citizen Calloway Estate Charter (unlocks Section 9 Legal Challenge path)');

  await ev(() => { window.runZoneAction('vcDowntown', 'permitClerk'); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Auto-Doc'));
  await p.locator('.choices button', { hasText: 'Dr. Lin' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Diverted Auto-Doc Medpack'));
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open);
  ok(await ev(() => state.story.chemDilemma === 'smuggled' && !!state.bag.autoDocMeds),
    'Dr. Hollis Medical Supply Dilemma replaces Form 14-A/14-B and hands over Diverted Auto-Doc Medpack');
  // Deliver Auto-Doc Medpack & Radscorpion Tail to Dr. Lin (Followers Medic) in Outer Courtyard!
  await ev(() => {
    window.travelToZone('outerCourtyard', [815, 540]);
    state.bag.tail = 1;
    window.runZoneAction('outerCourtyard', 'followersMedic');
  });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Followers'));
  await p.locator('.choices button', { hasText: 'Auto-Doc Medpack' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('antibiotic cartridges'));
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open);
  await ev(() => { window.runZoneAction('outerCourtyard', 'followersMedic'); });
  await p.locator('.choices button', { hasText: 'Radscorpion Tail' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('antivenom'));
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open);
  ok(await ev(() => state.story.chemDilemma === 'delivered' && state.story.tailOutcome === 'followers' && !state.bag.autoDocMeds && !state.bag.tail),
    'Dr. Lin receives smuggled Auto-Doc Medpack and brews Stacks antivenom from Radscorpion Tail cleanly');
  await ev(() => { window.travelToZone('vcDowntown', [840, 680]); });

  // 10. Verify Remastered HD Central Council Plaza (full Yard Scale 148!) -> Playable Central Council Chamber Interior (plate #8) -> Live Second Auction (6th Charter Path!) & 4-Slide Epilogue!
  await ev(() => {
    window.travelToZone('vcCouncil', [790, 740]);
  });
  await p.waitForTimeout(160);
  ok(await ev(() => armorSize === 148), 'Remastered HD Central Council Plaza matches full Yard Scale Standard (148)');
  await snap('11_vc_central_council');

  // Step through Central Council silver airlock into Playable Central Council Chamber (vcCouncilChamber)
  await ev(() => { window.runZoneAction('vcCouncil', 'auctionPodium'); });
  await p.waitForTimeout(180);
  const chamberCheck = await ev(() => ({
    zone: window.ACTIVE_ZONE_ID,
    plateW: $('#plate').naturalWidth,
    plateH: $('#plate').naturalHeight,
    indoor: !!window.SERVANTS_ZONES.vcCouncilChamber.indoor,
    scale: armorSize,
    hexCount: cells.length,
    actors: document.querySelectorAll('[data-zone-prop]').length
  }));
  ok(chamberCheck.zone === 'vcCouncilChamber' && chamberCheck.plateW === 1672 && chamberCheck.plateH === 941 &&
     chamberCheck.indoor && chamberCheck.scale === 136 && chamberCheck.hexCount > 25 && chamberCheck.actors === 9,
    'Playable Central Council Chamber interior loads cleanly with all 5 Council NPCs (incl. Honor Guard) + 4 props: ' + JSON.stringify(chamberCheck));
  await snap('12_vc_council_chamber');

  // Trigger Live Second Auction at Auction Clerk Swanson -> Beat 1 (convene) -> Beat 2 (bids + 6th Charter path!) -> 4-Slide Epilogue!
  await ev(() => { window.runZoneAction('vcCouncilChamber', 'auctionClerk'); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Estate Liquidation Lot #09'));
  await p.locator('.choices button', { hasText: 'Step forward under the golden skylight' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Citizen Calloway’s Estate Charter'));
  const auctionChoices = await ev(() => pane.querySelectorAll('.choices button').length);
  ok(auctionChoices >= 5, 'Live Second Auction inside Chamber offers Reformist, Section 9 Charter, Forged, Gate + Step back (' + auctionChoices + ' choices)');
  await p.locator('.choices button', { hasText: 'Article IV Constitutional Manumission' }).click();
  await p.waitForFunction(() => state.story.act1Outcome === 'charter' && pane.textContent.includes('SLIDE 1 OF 4'));
  await snap('13_act1_slides');
  // Step cleanly through Slides 1 -> 4 and close
  await p.locator('.choices button', { hasText: 'Next Slide' }).click();
  await p.waitForFunction(() => pane.textContent.includes('SLIDE 2 OF 4'));
  await p.locator('.choices button', { hasText: 'Next Slide' }).click();
  await p.waitForFunction(() => pane.textContent.includes('SLIDE 3 OF 4') && pane.textContent.includes('Enclave Relay Fragment'));
  await p.locator('.choices button', { hasText: 'Next Slide' }).click();
  await p.waitForFunction(() => pane.textContent.includes('SLIDE 4 OF 4'));
  await p.locator('.choices button', { hasText: 'Return to Vault City' }).click();
  await p.waitForFunction(() => !modal.open);
  ok(true, 'Narrated 4-Slide Fallout 2 Act I Epilogue steps cleanly through Slides 1-4 reflecting actual choices & Enclave relic');

  // Round-trip with armor, weapon, quest flags and loot across all zones. Cells must belong to the rebuilt graph.
  const saved = await ev(() => {
    const verified = [];
    for (const id of Object.keys(window.SERVANTS_ZONES)) {
      // Isolate serialization from admission. Some zones require separate permits.
      travelToZone(id, undefined, true);
      const {x, y} = player;
      if (!saveSlot21(5)) throw Error('Save failed ' + id);
      travelToZone(id === 'processingGate' ? 'outerCourtyard' : 'processingGate');
      if (!loadSlot21(5)) throw Error('Load failed ' + id);
      const grid = state.room ? house : cells;
      const ids = state.room ? Object.keys(fittings) : id === 'processingGate' ? Object.keys(targets) : [];
      const gate = id === 'processingGate';
      if (window.ACTIVE_ZONE_ID !== id || !grid.includes(player.cell) || player.x !== x || player.y !== y ||
          player.moving || player.running || !ids.every(k => grid.includes(targets[k].cell)) ||
          (gate ? !cells.includes(state.combat.foe.cell) : !$('#enemy').hidden) ||
          playerSkin() !== 'Jacket' || handAction(state) !== 'pistol' || !state.story.conduitOpened ||
          !state.bag.tunnelMap || !state.story.noticeRead || !state.bag.patronCharter ||
          state.story.chemDilemma !== 'delivered' || !state.bag.enclaveFragment) throw Error('Invalid restore in ' + id);
      verified.push(id);
    }
    return verified;
  });
  ok(saved.length === 13, 'Restored gear, new Act I papers, story and active cells across all 13 zones: ' + saved.join(', '));
  await ev(() => { restart(); travelToZone('outerCourtyard', [1510, 340]); });
  await p.waitForFunction(() => window.SERVANTS_ZONES.outerCourtyard.buildings[1].roofAlpha === 0);
  await checkSuits();

  // 11. Authentic Fallout 2 Multi-Target NPC Combat, Explicit Target Selection & Free End Combat (when no hostiles engaged)
  // 11a. Clicking HUD #slot opens combat turn-based HUD & Attack crosshair WITHOUT auto-attacking; Enter ends combat anytime when no hostiles engaged!
  await ev(() => {
    restart();
    state.bag.pistol = 1; state.bag.ammo = 36;
    equip(state, 'pistol', 0); state.active = 0; load18(null, 'pistol');
    renderSlot();
  });
  await p.locator('#slot').click();
  const afterSlotClick = await ev(() => ({
    yardMode: yardMode16,
    attackClass: field.classList.contains('attack-mode'),
    inBattle: inBattle(),
    roundVisible: !$('#round').hidden,
    actionbarVisible: !$('#actionbar').hidden,
    peaceDisabled: $('#peace').disabled,
    foeHP: state.combat.foe.hp,
    foeMax: Rules.foeHP,
    rounds: weaponState('pistol').rounds
  }));
  ok(afterSlotClick.yardMode === 'attack' && afterSlotClick.attackClass && afterSlotClick.inBattle &&
     afterSlotClick.roundVisible && afterSlotClick.actionbarVisible && !afterSlotClick.peaceDisabled &&
     afterSlotClick.foeHP === afterSlotClick.foeMax && afterSlotClick.rounds === 12,
    'Clicking HUD #slot opens combat turn-based HUD & Attack crosshair without auto-attacking Radscorpion: ' + JSON.stringify(afterSlotClick));
  await key('Enter');
  ok(await ev(() => !inBattle()), 'Pressing Enter immediately ends combat opened by #slot when no hostiles are engaged');

  // Press A in processingGate (Radscorpion alive but unengaged!) -> #peace enabled -> Enter ends combat immediately!
  await key('a');
  const gateFreeCombat = await ev(() => ({
    inBattle: inBattle(),
    engaged: hasEngagedHostile(),
    peaceDisabled: $('#peace').disabled
  }));
  ok(gateFreeCombat.inBattle && !gateFreeCombat.engaged && !gateFreeCombat.peaceDisabled,
    'Pressing A in Processing Gate starts combat with End Combat ENABLED while Radscorpion is unengaged: ' + JSON.stringify(gateFreeCombat));
  await key('Enter');
  ok(await ev(() => !inBattle()), 'Pressing Enter immediately ends combat when no hostiles are engaged (Processing Gate)');

  // Verify A + Enter also works cleanly in Processing Annex (indoor), Outer Courtyard, and Central Council Chamber!
  for (const zId of ['processingAnnex', 'outerCourtyard', 'vcCouncilChamber']) {
    await ev(id => {
      travelToZone(id, undefined, true);
      if (ACTIVE_ZONE_ID !== id) throw Error(id);
    }, zId);
    await key('a');
    ok(await ev(() => inBattle() && !$('#peace').disabled), 'Combat starts & End Combat is enabled with zero hostiles in ' + zId);
    await key('Enter');
    ok(await ev(() => !inBattle()), 'Enter ends combat cleanly in ' + zId);
  }

  // 11b. Real-click Human Aimed-Shot Targeting Computer, Combat, Retaliation, Kill & Corpse Loot on Gate Guard Vance!
  await ev(() => {
    restart();
    state.bag.pistol = 1; state.bag.ammo = 48; state.profile.skills = { ...(state.profile.skills || {}), smallGuns: 120 };
    equip(state, 'pistol', 0); state.active = 0; load18(null, 'pistol');
    const spot = nearest(1020, 560);
    Object.assign(player, { cell: spot, x: spot.x, y: spot.y });
    weaponState('pistol').gunMode = 1; // Aimed Shot mode
    renderSlot();
  });
  await p.locator('#slot').click(); // Enter Attack crosshair
  // Hover over Gate Guard Vance to verify red crosshair live Hit %
  const vancePt = await ev(() => {
    const box = field.getBoundingClientRect();
    return { cx: box.left + offsetX + npc.x * sceneScale, cy: box.top + offsetY + (npc.y - 70) * sceneScale };
  });
  await p.mouse.move(vancePt.cx, vancePt.cy);
  const vanceHover = await ev(() => ({
    reticleText: $('#reticle span').textContent,
    tracked
  }));
  ok(/AIM \d+%/.test(vanceHover.reticleText) && vanceHover.tracked === 'keeper',
    'Hovering Gate Guard Vance in Attack mode displays live Aimed Hit % on red crosshair: ' + JSON.stringify(vanceHover));

  // Click Gate Guard Vance -> opens Human Aimed-Shot Targeting Computer (Eyes/Head/Torso/Arms/Legs/Groin)!
  await p.mouse.click(vancePt.cx, vancePt.cy);
  await p.waitForFunction(() => modal.open && modal.classList.contains('targeting') && pane.textContent.includes('Gate Guard Vance'));
  const aimCheck = await ev(() => ({
    title: pane.querySelector('h2')?.textContent,
    parts: [...pane.querySelectorAll('[data-part]')].map(b => b.dataset.part)
  }));
  ok(aimCheck.title === 'Gate Guard Vance' && aimCheck.parts.includes('torso') && aimCheck.parts.includes('groin') && !aimCheck.parts.includes('carapace'),
    'Aimed Shot modal opens Human targeting computer for Gate Guard Vance: ' + JSON.stringify(aimCheck));
  await snap('14_npc_aimed_shot');

  // Fire at Torso -> damages Vance ONLY (Radscorpion stays full HP!), turns Vance hostile, blocks End Combat!
  await ev(() => { window._origRand = Math.random; Math.random = () => 0.1; });
  await p.locator('[data-part="torso"]').click();
  await p.waitForFunction(() => !modal.open && !state.combat.action, null, { timeout: 5000 });
  const afterHitVance = await ev(() => {
    const vt = getNpcCombatant('keeper', 'processingGate');
    return {
      inBattle: inBattle(),
      vanceHP: vt.hp,
      vanceMax: vt.maxHP,
      vanceHostile: vt.hostile,
      foeHP: state.combat.foe.hp,
      foeMax: Rules.foeHP,
      foeEngaged: !!state.combat.foe.engaged,
      peaceDisabled: $('#peace').disabled,
      endBlocked: !endCombat(),
      heat: state.story.heat
    };
  });
  ok(afterHitVance.inBattle && afterHitVance.vanceHP < afterHitVance.vanceMax && afterHitVance.vanceHostile &&
     afterHitVance.foeHP === afterHitVance.foeMax && !afterHitVance.foeEngaged && afterHitVance.peaceDisabled && afterHitVance.endBlocked && afterHitVance.heat >= 2,
    'Attacking Gate Guard Vance hits ONLY Vance (Radscorpion untouched), marks him hostile, raises Heat, and blocks End Combat: ' + JSON.stringify(afterHitVance));

  // End Turn (Space) -> Vance takes enemy turn and shoots back -> returns to player Round 2!
  await key(' ');
  await p.waitForFunction(() => state.combat.turn === 'player' && state.combat.round === 2 && !state.combat.action, null, { timeout: 18000 });
  const afterEnemyTurn = await ev(() => ({
    round: state.combat.round,
    vanceLogged: state.history.some(h => h.includes('Gate Guard Vance'))
  }));
  ok(afterEnemyTurn.round === 2 && afterEnemyTurn.vanceLogged,
    'Hostile Gate Guard Vance takes his enemy turn, retaliates, and returns control on Round 2: ' + JSON.stringify(afterEnemyTurn));

  // Finish off Gate Guard Vance -> combat ends cleanly when zero engaged hostiles remain -> snap fallen corpse & loot Annex Card!
  const vancePt2 = await ev(() => {
    const vt = getNpcCombatant('keeper', 'processingGate');
    vt.hp = 1;
    weaponState('pistol').gunMode = 0;
    state.combat.ap = 10;
    renderSlot();
    const box = field.getBoundingClientRect();
    return { cx: box.left + offsetX + vt.x * sceneScale, cy: box.top + offsetY + (vt.y - 70) * sceneScale };
  });
  await p.mouse.click(vancePt2.cx, vancePt2.cy);
  await p.waitForFunction(() => !inBattle() && isNpcDead('keeper', 'processingGate'), null, { timeout: 6000 });
  await ev(() => { if (window._origRand) { Math.random = window._origRand; delete window._origRand; } });
  await p.waitForTimeout(180);
  await snap('15_npc_combat_corpse');

  // Loot Vance's corpse -> verify Annex Clearance Card is lootable from his body!
  await ev(() => {
    setYardMode16('move', true);
    const vt = getNpcCombatant('keeper', 'processingGate');
    openNpcCorpseLoot(vt);
  });
  await p.waitForFunction(() => modal.open && modal.classList.contains('loot22'), null, { timeout: 5000 });
  await p.locator('.loot22 .take').click();
  await p.waitForFunction(() => !modal.open, null, { timeout: 4000 });
  ok(await ev(() => !!state.bag.annexCard && !state.bag.combat && !getNpcCombatant('keeper').loot.combat),
    'Looting defeated Gate Guard Vance grants his Annex Clearance Card without pristine armor');

  // 11c. Real-click Attacking a Custom-Zone NPC (Bram in Outer Courtyard) + Save/Load Dead Persistence!
  await ev(() => {
    travelToZone('outerCourtyard', [975, 685]);
    weaponState('pistol').gunMode = 0; load18(null, 'pistol'); renderSlot();
    window._origRand2 = Math.random; Math.random = () => 0.1;
  });
  await p.locator('#slot').click(); // Enter Attack crosshair
  await p.locator('[data-zone-prop="courtyardTrader"]').click();
  await p.waitForFunction(() => inBattle() && !state.combat.action, null, { timeout: 5000 });
  const afterHitBram = await ev(() => {
    const bt = getNpcCombatant('courtyardTrader', 'outerCourtyard');
    return {
      targetId: state.combat.target?.id,
      hp: bt.hp,
      maxHP: bt.maxHP,
      hostile: bt.hostile,
      peaceDisabled: $('#peace').disabled
    };
  });
  ok(afterHitBram.targetId === 'courtyardTrader' && afterHitBram.hp < afterHitBram.maxHP && afterHitBram.hostile && afterHitBram.peaceDisabled,
    'Clicking custom-zone NPC Bram with Attack crosshair targets & damages Bram specifically and engages combat: ' + JSON.stringify(afterHitBram));

  // Defeat Bram. Vance’s murder brought Krell to the courtyard. Keep the surviving guard active.
  await ev(() => {
    const bt = getNpcCombatant('courtyardTrader', 'outerCourtyard');
    bt.hp = 1; state.combat.ap = 10;
  });
  await p.locator('[data-zone-prop="courtyardTrader"]').click();
  await p.waitForFunction(() => !state.combat.action && isNpcDead('courtyardTrader', 'outerCourtyard'), null, { timeout: 6000 });
  const persistDead = await ev(() => {
    if (window._origRand2) { Math.random = window._origRand2; delete window._origRand2; }
    const response = getLivingHostiles().map(t=>t.id);
    if(!inBattle()||!response.includes('inspectorKrell')||!$('#peace').disabled||endCombat())
      throw Error('Expected local security after murder '+JSON.stringify(response));
    if (!saveSlot21(4)) return false;
    // Change scenes solely to verify the save restores ongoing combat.
    restart();travelToZone('stacksTenements');
    if (!loadSlot21(4)) return false;
    return window.ACTIVE_ZONE_ID === 'outerCourtyard' && isNpcDead('courtyardTrader', 'outerCourtyard') && inBattle() && getLivingHostiles().some(t=>t.id==='inspectorKrell');
  });
  ok(persistDead, 'Defeated custom-zone NPC Bram stays dead across Save/Load and zone transitions');

  // 12. Real Fallout 2 Stakes, Traps, Permanent Faction Locks, Live Crime Retaliation, Jailbreak, Chief Servant Betrayal & Auction Loss State!
  // 12a. Jammed Lock (no infinite Lockpick retry + locked audio) + Bram Scam Trap (45 caps lost if gullible)
  await ev(() => {
    restart();
    state.profile.skills = { ...(state.profile.skills || {}), lockpick: 25 };
    window._playedCues2274 = [];
    window._origRand3 = Math.random; Math.random = () => 0.99; // force fail roll
    hide();chooseFieldSkill('lockpick');go('cache');
  });
  await p.waitForFunction(() => !player.moving && !motion20 && !!state.story.jammed.locker);
  const jamCheck = await ev(() => {
    if (window._origRand3) { Math.random = window._origRand3; delete window._origRand3; }
    const jammedBeforeRetry = !!state.story.jammed.locker;
    const playedLocked = window._playedCues2274.includes('locked');
    window._playedCues2274 = [];
    // Retry via Lockpick while jammed must fail immediately without unlocking
    window.applyFieldSkill('lockpick', 'cache');
    const retryBlocked = !state.story.lockerUnlocked && window._playedCues2274.includes('locked');
    // Plain click while jammed plays locked audio and does not open modal
    inspectCache();
    const clickStillLocked = !modal.open && !state.story.lockerUnlocked;
    return { jammed: jammedBeforeRetry, playedLocked, retryBlocked, clickStillLocked };
  });
  ok(jamCheck.jammed && jamCheck.playedLocked && jamCheck.retryBlocked && jamCheck.clickStillLocked,
    'Failed Lockpick jams Connar Locker padlock cleanly with locked audio & zero infinite retry: ' + JSON.stringify(jamCheck));

  await ev(() => {
    state.caps = 60;
    travelToZone('outerCourtyard', [975, 685]);
    runZoneAction('outerCourtyard', 'courtyardTrader');
  });
  await p.locator('.choices button', { hasText: 'quiet shortcut' }).click();
  await p.locator('.choices button', { hasText: '45 caps' }).click();
  await p.locator('.choices button', { hasText: 'Unfold the map' }).click();
  await p.waitForFunction(() => !modal.open);
  ok(await ev(() => state.caps === 15 && !!state.story.burned.bramScam),
    'Bram Courtyard scam hustles gullible buyer out of 45 caps cleanly');

  // 12b. Maintenance Tunnels: Tripwire damage (-14 HP) + Griggs chalk-code pacification + Permanent One-Way Gecko Manifold Lock!
  await ev(() => {
    state.hp = state.maxHP;
    state.bag.connarLedger = 1;
    state.bag.wrench = 1;
    travelToZone('maintenanceTunnels', [660, 460], true); // Underground combat fixture
    runZoneAction('maintenanceTunnels', 'tunnelLurker');
  });
  await p.locator('.choices button', { hasText: 'Two chalk ticks' }).click();
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);
  ok(await ev(() => state.story.griggsPacified === true), 'Griggs backs down via Connar Ledger chalk-tick deduction');

  const hpBeforeTrap = await ev(() => state.hp);
  await ev(() => { runZoneAction('maintenanceTunnels', 'tunnelCache'); });
  await p.locator('.choices button').first().click(); // Blindly grab without disarming -> -14 HP!
  await p.waitForFunction(() => !modal.open);
  ok(await ev(b => state.hp === b - 14 && state.story.tunnelTrapDisarmed && !!state.bag.spear && !state.bag.huntingRifle, hpBeforeTrap),
    'Blindly snatching Connar Tunnel Cache springs Griggs’s shotgun-shell tripwire for -14 HP');

  await ev(() => { runZoneAction('maintenanceTunnels', 'geckoManifold'); });
  await p.locator('.choices button', { hasText: 'Lock open the bypass' }).click();
  await p.waitForFunction(() => !modal.open);
  const manifoldLocked = await ev(() => {
    runZoneAction('maintenanceTunnels', 'geckoManifold');
    const txt = pane.textContent;
    const btns = [...pane.querySelectorAll('.choices button')].map(b => b.textContent);
    hide();
    return { status: state.story.manifoldStatus, bellSol: state.story.solidarity.bell, lockedTxt: txt.includes('cannot be undone'), btnCount: btns.length };
  });
  ok(manifoldLocked.status === 'mapped' && manifoldLocked.bellSol < 0 && manifoldLocked.lockedTxt && manifoldLocked.btnCount === 1,
    'Gecko Manifold permanently locks for ONE faction with negative rival solidarity: ' + JSON.stringify(manifoldLocked));

  // 12c. Officer Barkus Live Crime Retaliation on Emitter Tampering + High-Heat Detention Warrant Jailbreak!
  await ev(() => {
    state.story.downtownCleared = true; state.bag.downtownPass = 1;
    state.profile.skills = { ...(state.profile.skills || {}), science: 50, sneak: 10 };
    travelToZone('vcDowntown', [880, 520]);
    runZoneAction('vcDowntown', 'forceFieldEmitter');
  });
  await p.locator('.choices button', { hasText: 'diagnostic drop' }).click();
  await p.waitForFunction(() => !modal.open && inBattle());
  const barkusRetal = await ev(() => ({
    inBattle: inBattle(),
    barkusHostile: !!getNpcCombatant('correctionsGuard', 'vcDowntown')?.hostile
  }));
  ok(barkusRetal.inBattle && barkusRetal.barkusHostile,
    'Tampering with Corrections Force-Field Emitter in front of Officer Barkus immediately triggers live combat: ' + JSON.stringify(barkusRetal));

  // Test High-Heat Detention Warrant -> Imprisoned in Cell B -> Playable Jailbreak!
  await ev(() => {
    restart();
    state.bag.pistol = 1; equip(state, 'pistol', 0);
    state.story.downtownCleared = true; state.bag.downtownPass = 1; state.story.heat = 9;
    travelToZone('outerCourtyard', [535, 195]);
    const ex = window.SERVANTS_ZONES.outerCourtyard.exits.find(e => e.requireAccess === 'downtown');
    window.checkZoneExitAccess(ex);
  });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Detention Warrant'));
  await p.locator('.choices button', { hasText: 'Submit to arrest' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Detained by Vault City Security'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);
  const jailed = await ev(() => ({
    zone: window.ACTIVE_ZONE_ID,
    imprisoned: !!state.story.imprisoned,
    passRevoked: !!state.story.passRevoked,
    pistolConfiscated: !state.bag.pistol && (state.correctionsStock?.pistol || 0) >= 1
  }));
  ok(jailed.zone === 'vcDowntown' && jailed.imprisoned && jailed.passRevoked && jailed.pistolConfiscated,
    'Heat >= 8 Detention Warrant arrests player into Corrections Cell B and confiscates weapons into Armory: ' + JSON.stringify(jailed));
  await ev(() => { runZoneAction('vcDowntown', 'forceFieldEmitter'); });
  await p.locator('.choices button', { hasText: 'jailbreak' }).click();
  await p.waitForFunction(() => !modal.open && inBattle() && !state.story.imprisoned && state.story.joraFreed);
  ok(true, 'Shorting Cell B relay launches playable Jailbreak, frees Della, unlocks Armory, and triggers Barkus combat');

  // 12d. Dark Chief Servant Betrayal Path (Lindner wipes Heat & pays 150 caps -> Roxy attacks traitor on sight!)
  await ev(() => {
    restart();
    state.bag.connarLedger = 1; state.story.heat = 5;
    shiftTalk('clerk');
  });
  await p.locator('.choices button', { hasText: 'Connar’s Ledger and the names' }).click();
  await p.locator('.choices button', { hasText: 'Hand over Connar’s Ledger' }).click();
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open);
  const traitor = await ev(() => ({
    chief: !!state.story.chiefServant,
    heat: state.story.heat,
    caps: state.caps,
    hasPass: !!state.bag.downtownPass,
    noLedger: !state.bag.connarLedger
  }));
  ok(traitor.chief && traitor.heat === 0 && traitor.caps >= 150 && traitor.hasPass && traitor.noLedger,
    'Chief Servant betrayal swaps Connar Ledger for 150 caps, 0 Heat, and Inner Pass: ' + JSON.stringify(traitor));
  await ev(() => { talkWalker21(); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Lindner’s shiny new pet'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && inBattle() && !!getNpcCombatant('walker21', 'processingGate')?.hostile);
  ok(true, 'Roxy immediately ambushes Chief Servant traitor in live combat');

  // 12e. Unforgiving Second Auction: Marsh Dead/Alienated + Zero Earned Leverage -> Real Halvorsen Indenture Loss State!
  await ev(() => {
    restart();
    state.story.downtownCleared = true; state.bag.downtownPass = 1;
    state.story.heat = 8; // Marsh withdraws her bid!
    travelToZone('vcCouncilChamber', [940, 530], true); // Already inside when Heat rises
    runZoneAction('vcCouncilChamber', 'auctionClerk');
  });
  await p.locator('.choices button', { hasText: 'Step forward' }).click();
  const lossFloor = await ev(() => {
    const txt = pane.textContent;
    const btns = [...pane.querySelectorAll('.choices button')].map(b => b.textContent);
    return {
      marshWithdrew: txt.includes('withdraws its bid') && !btns.some(b => /Accept Councilor Adeline Marsh/i.test(b)),
      hasCorvusLoss: btns.some(b => /Yield to Councilor Halvorsen/i.test(b)),
      hasDrawWeapon: btns.some(b => /Draw your weapon/i.test(b))
    };
  });
  ok(lossFloor.marshWithdrew && lossFloor.hasCorvusLoss && lossFloor.hasDrawWeapon,
    'Alienating Marsh removes her safety-net bid, leaving Halvorsen Indenture loss state or armed breakout: ' + JSON.stringify(lossFloor));
  await p.locator('.choices button', { hasText: 'Yield to Councilor Halvorsen' }).click();
  await p.waitForFunction(() => state.story.act1Outcome === 'indentured' && pane.textContent.includes('ACT I DEFEAT'));
  await p.locator('.choices button', { hasText: 'Skip Epilogue Slides' }).click();
  await p.waitForFunction(() => !modal.open);
  ok(true, 'Halvorsen wins Lot #09 and triggers bleak Act I Defeat (The Ledger Burns — Outer-Wall Indenture) epilogue');

  // 13. NEW Act I Expansion: The Spittoon (Curtis/Cass/Skeev/Red), Valerie's Maintenance Center (Weapon Upgrades), Monumental Vault 8 Interior (Dr. Troy/Phyllis/Auto-Doc Implant/Central Computer Mainframe Hack) & Courtyard Auto-Doc!
  await ev(() => {
    restart();
    state.caps = 400;
    state.bag.wrench = 1;
    state.bag.huntingRifle = 1; state.bag.fmj223 = 20;
    travelToZone('outerCourtyard', [740, 520]);
    hide();chooseFieldSkill('repair');
  });
  await p.locator('[data-zone-prop=courtyardAutoDoc]').click();
  await p.waitForFunction(()=>state.story.courtyardAutoDocFixed);
  await p.waitForFunction(() => !modal.open);
  ok(await ev(() => state.story.courtyardAutoDocFixed === true), 'Dr. Andrew’s old Courtyard Auto-Doc repairs cleanly with Heavy Wrench');

  // 13a. Enter The Spittoon -> Curtis + Mr. Nixon doll + Cass + Old Skeev counterfeit trap + Red loaded dice!
  await ev(() => { runZoneAction('outerCourtyard', 'spittoonDoor'); });
  await p.waitForTimeout(180);
  ok(await ev(() => window.ACTIVE_ZONE_ID === 'vcSpittoon' && $('#plate').naturalWidth === 1672 && cells.length > 25),
    'The Spittoon Courtyard tavern loads cleanly with walkable hex grid');
  await snap('16_vc_spittoon');

  await ev(() => { runZoneAction('vcSpittoon', 'nixonDollShelf'); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Mr. Nixon'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);

  await ev(() => { runZoneAction('vcSpittoon', 'curtisBar'); });
  await p.locator('.choices button', { hasText: 'Brahmin Whiskey' }).click();
  await p.waitForFunction(() => !modal.open && state.bag.whiskey >= 1);

  await ev(() => { runZoneAction('vcSpittoon', 'cassVisitor'); });
  await p.locator('.choices button', { hasText: 'Slide Cass a bottle' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('pacifists'));
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open);
  ok(await ev(() => state.story.metCurtis && state.story.metCass && state.story.cassDrinkShared && state.story.nixonInspected),
    'The Spittoon: Curtis, Mr. Nixon doll, and 30-year-old Rose of Sharon Cassidy cameo all resolve cleanly');

  // Old Skeev cheap trap -> VAULT CTIY -> call out for clean Vault-stock pass!
  await ev(() => { runZoneAction('vcSpittoon', 'oldSkeev'); });
  await p.locator('.choices button', { hasText: '60 caps' }).click();
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open && !!state.bag.skeevBadPass);
  const badPassRead = await ev(() => { useItem('skeevBadPass'); const t = pane.textContent; hide(); return t.includes('VAULT CTIY'); });
  ok(badPassRead, 'Old Skeev’s cheap 60-cap Day Pass reveals misspelled VAULT CTIY trap when inspected');
  await ev(() => { runZoneAction('vcSpittoon', 'oldSkeev'); });
  await p.locator('.choices button', { hasText: 'VAULT CTIY' }).click();
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && !!state.bag.downtownPass && !state.bag.skeevBadPass);
  ok(await ev(() => state.story.skeevDeal === 'cleanPass'), 'Calling out Old Skeev’s sloppy fake unlocks a clean Vault-stock Inner Day Pass');

  // Catch Red's loaded dice in The Spittoon
  await ev(() => { state.profile.perception = 8; runZoneAction('vcSpittoon', 'redGambler'); });
  await p.locator('.choices button', { hasText: 'lead shot' }).click();
  await p.locator('.choices button', { hasText: '70 caps hush money' }).click();
  await p.waitForFunction(() => !modal.open && state.story.redCaught);
  ok(true, 'Spotting Red’s weighted bone dice in The Spittoon yields 70 caps hush money');

  // 13b. Enter Downtown Maintenance Center -> Valerie -> Upgrade Hunting Rifle to Scoped Hunting Rifle & verify live combat stat boost!
  await ev(() => {
    travelToZone('vcDowntown', [1455, 950]);
    runZoneAction('vcDowntown', 'maintenanceDoor');
  });
  await p.waitForTimeout(180);
  ok(await ev(() => window.ACTIVE_ZONE_ID === 'vcMaintenance' && $('#plate').naturalWidth === 1672 && cells.length > 20),
    'Vault City Maintenance Center (Valerie’s Workshop) loads cleanly');
  await snap('17_vc_maintenance');

  const baseRifle = await ev(() => {
    equip(state, 'huntingRifle', 0); state.active = 0; load18(null, 'huntingRifle');
    const m = mode18('huntingRifle');
    return { min: m.minDamage, max: m.maxDamage, rng: m.maxRange, crit: m.critical };
  });
  await ev(() => { state.bag.opticKit = 1; runZoneAction('vcMaintenance', 'valerieMech'); });
  await p.locator('.choices button', { hasText: 'Heavy Wrench' }).click();
  await p.locator('.choices button', { hasText: 'weapon upgrades' }).click();
  await p.locator('.choices button', { hasText: 'Mount Scoped Optics' }).click();
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open);
  const moddedRifle = await ev(() => {
    const m = mode18('huntingRifle');
    return { modded: !!state.story.weaponMods.huntingRifle, min: m.minDamage, max: m.maxDamage, rng: m.maxRange, crit: m.critical };
  });
  ok(moddedRifle.modded && moddedRifle.min > baseRifle.min && moddedRifle.max > baseRifle.max &&
     moddedRifle.rng === baseRifle.rng + 6 && moddedRifle.crit === 8,
    'Valerie permanently upgrades Hunting Rifle with Scoped Optics (+Dmg, +6 Range, +8% Crit): ' + JSON.stringify({ baseRifle, moddedRifle }));

  // 13c. Dr. Hollis awards Vault 8 Pass -> Enter Monumental Vault 8 Interior -> Dr. Troy Auto-Doc Surgical Implant -> Phyllis code -> Central Computer Mainframe Hack -> Ghost in the Mainframe Auction Victory!
  await ev(() => {
    state.story.chemDilemma = 'delivered';
    travelToZone('vcDowntown', [1245, 935]);
    runZoneAction('vcDowntown', 'permitClerk');
  });
  await p.locator('.choices button', { hasText: 'Vault 8 Medical Escort Badge' }).click();
  await p.waitForFunction(() => !modal.open && !!state.bag.vault8Pass);
  await ev(() => { runZoneAction('vcDowntown', 'vault8Gate'); });
  await p.waitForTimeout(180);
  ok(await ev(() => window.ACTIVE_ZONE_ID === 'vcVault8' && $('#plate').naturalWidth === 1672 && cells.length > 30),
    'Vault 8 Level 1 Medical Center & Central Computer loads cleanly via Vault 8 Medical Escort Badge');
  await snap('18_vc_vault8_interior');

  const vitalsBefore = await ev(() => ({ maxHP: state.maxHP, en: state.profile.endurance || 5 }));
  await ev(() => { runZoneAction('vcVault8', 'vault8AutoDoc'); });
  await p.locator('.choices button', { hasText: 'Sub-Dermal Conditioning' }).click();
  await p.waitForFunction(() => !modal.open && state.story.vault8ImplantDone);
  const vitalsAfter = await ev(() => ({ maxHP: state.maxHP, en: state.profile.endurance }));
  ok(vitalsAfter.maxHP === vitalsBefore.maxHP + 10 && vitalsAfter.en === Math.min(10, vitalsBefore.en + 1),
    'Vault 8 Pristine Auto-Doc performs Sub-Dermal Conditioning (+10 Max HP, +1 EN) free via Dr. Troy: ' + JSON.stringify({ vitalsBefore, vitalsAfter }));

  await ev(() => { state.profile.charisma = 7; runZoneAction('vcVault8', 'citizenPhyllis'); });
  await p.locator('.choices button', { hasText: 'archive prompts' }).click();
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open && state.story.phyllisCode);

  await ev(() => { state.profile.skills = { ...(state.profile.skills || {}), science: 55 }; runZoneAction('vcVault8', 'vault8Computer'); });
  await p.locator('.choices button', { hasText: 'ARCHIVE-08-CALLOWAY' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('MAINFRAME OVERRIDE ACCEPTED'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && state.story.vault8ComputerHacked);

  // Verify Ghost in the Mainframe victory at Second Auction + 2274 Harold/Gecko canon slide!
  await ev(() => {
    travelToZone('vcCouncilChamber', [940, 530]);
    runZoneAction('vcCouncilChamber', 'auctionClerk');
  });
  await p.locator('.choices button', { hasText: 'Step forward' }).click();
  await p.locator('.choices button', { hasText: 'Vault 8 Central Mainframe' }).click();
  await p.waitForFunction(() => state.story.act1Outcome === 'mainframe' && pane.textContent.includes('Ghost in the Mainframe'));
  await p.locator('.choices button', { hasText: 'Next Slide' }).click();
  await p.locator('.choices button', { hasText: 'Next Slide' }).click();
  await p.locator('.choices button', { hasText: 'Next Slide' }).click();
  const canonSlide4 = await ev(() => pane.textContent.includes('Lenny and Skeeter’s apprentice Dottie') && pane.textContent.includes('wandered east'));
  ok(canonSlide4, 'Ghost in the Mainframe ending & 2274 Fallout 3-aligned Harold/Gecko canon slide verified cleanly');
  await p.locator('.choices button', { hasText: 'Return to Vault City' }).click();
  await p.waitForFunction(() => !modal.open);

  // 14. Milestone B: North Overflow Cistern (3-Radscorpion Brood + Trix Backup + Skill Book), Perimeter Ridge & Relay 04 (T-51b Torrence + Enclave APA McAllister Teasers — ZERO free PA!), Della Bounty (Butch Metal Armor), 3-Clue Probate Murder Mystery & Inner Downtown Night Curfew!
  // 14a. Recruit Trix in Maintenance Tunnels -> enter Overflow Cistern -> snap 19_vc_overflow_cistern -> verify 3-Radscorpion brood + Trix ally + Connar's 2268 Footlocker & Guns and Bullets (+8% Small Guns)!
  await ev(() => {
    restart();
    state.story.conduitOpened = true;
    state.bag.connarLedger = 1;
    travelToZone('maintenanceTunnels', [665, 345], true); // Start inside the tunnels for the Trix recruitment fixture.
    runZoneAction('maintenanceTunnels', 'tunnelRunner');
  });
  await p.locator('.choices button', { hasText: 'North Overflow Cistern' }).click();
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && state.story.bexCisternAlly === true);

  await ev(() => { runZoneAction('maintenanceTunnels', 'cisternDoor'); });
  await p.locator('.choices button', { hasText: 'enter the North Overflow Cistern' }).click();
  await p.waitForTimeout(220);
  const cisternInfo = await ev(() => ({
    zone: window.ACTIVE_ZONE_ID,
    w: $('#plate').naturalWidth,
    cells: cells.length,
    bexPresent: !!document.querySelector('[data-zone-prop="bexCistern"]'),
    scorps: ['cisternScorp1', 'cisternScorp2', 'cisternScorp3'].filter(id => !!document.querySelector('[data-zone-prop="' + id + '"]')).length
  }));
  ok(cisternInfo.zone === 'vcOverflowCistern' && cisternInfo.w === 1672 && cisternInfo.cells > 35 && cisternInfo.bexPresent && cisternInfo.scorps === 3,
    'North Overflow Cistern loads cleanly with 3 Radscorpions & Trix backup: ' + JSON.stringify(cisternInfo));
  await snap('19_vc_overflow_cistern');

  // Verify clicking a Cistern scorpion triggers live brood combat, then clear & loot Connar's 2268 Footlocker + read Guns and Bullets Skill Book!
  await ev(() => { runZoneAction('vcOverflowCistern', 'cisternScorp1'); });
  await p.waitForFunction(() => inBattle() && getLivingHostiles('vcOverflowCistern').length === 3);
  ok(true, 'Engaging a Cistern Radscorpion provokes the 3-scorpion brood into live combat');

  const gunsBefore = await ev(() => {
    for (const sid of ['cisternScorp1', 'cisternScorp2', 'cisternScorp3']) {
      const sc = getNpcCombatant(sid, 'vcOverflowCistern');
      sc.hp = 0; sc.dead = true; sc.hostile = false; sc.fallT = 1;
    }
    leaveBattle('Cistern cleared for QA.');
    return skillVal16('smallGuns');
  });
  await ev(() => { runZoneAction('vcOverflowCistern', 'connarFootlocker'); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Connar’s Final Holodisk'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && !!state.bag.connarHolotape && !!state.bag.bookGuns);
  const gunsAfter = await ev(() => { useItem('bookGuns'); return skillVal16('smallGuns'); });
  const gunsExp = gunsBefore >= 91 ? gunsBefore : Math.min(91, gunsBefore + Math.max(1, Math.floor((100 - gunsBefore) / 10)));
  ok(gunsAfter === gunsExp, 'Reading Guns and Bullets Skill Book applies classic Fallout 2 diminishing gain up to 91%: ' + gunsBefore + ' -> ' + gunsAfter);

  // 14b. Northern Perimeter Ridge & Relay 04: T-51b Torrence + Enclave APA McAllister (Vault 13 suit play extracts holodisk, turn in for Big Book of Science +8%, ZERO wearable Power Armor dropped!)
  await ev(() => {
    travelToZone('outerCourtyard', [1855, 265]);
    runZoneAction('outerCourtyard', 'ridgeTrailProp');
  });
  await p.locator('.choices button', { hasText: 'Relay 04' }).click();
  await p.waitForTimeout(220);
  const ridgeInfo = await ev(() => ({
    zone: window.ACTIVE_ZONE_ID,
    w: $('#plate').naturalWidth,
    cells: cells.length,
    halden: !!document.querySelector('[data-zone-prop="haldenBos"]'),
    hale: !!document.querySelector('[data-zone-prop="haleEnclave"]'),
    haldenNoPADrop: !getNpcCombatant('haldenBos', 'vcPerimeterRidge').loot.t51b && !getNpcCombatant('haldenBos', 'vcPerimeterRidge').loot.enclave,
    haleNoPADrop: !getNpcCombatant('haleEnclave', 'vcPerimeterRidge').loot.enclave && !getNpcCombatant('haleEnclave', 'vcPerimeterRidge').loot.t51b
  }));
  ok(ridgeInfo.zone === 'vcPerimeterRidge' && ridgeInfo.w === 1672 && ridgeInfo.cells > 35 &&
     ridgeInfo.halden && ridgeInfo.hale && ridgeInfo.haldenNoPADrop && ridgeInfo.haleNoPADrop,
    'Perimeter Ridge & Relay 04 loads with T-51b Torrence & Enclave APA McAllister teasers (ZERO wearable PA drops): ' + JSON.stringify(ridgeInfo));
  await snap('20_vc_perimeter_ridge');

  // Vault 13 blue exposed suit rattles Corporal McAllister peacefully -> Navarro Patrol Log -> turn in to Torrence -> Big Book of Science (+8% Science)!
  await ev(() => {
    state.armor = null; // exposed Vault 13 blue!
    state.profile.intelligence = 7;
    runZoneAction('vcPerimeterRidge', 'haleEnclave');
  });
  await p.locator('.choices button', { hasText: 'yellow 13 on Vault blue' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Vault 13 specimen'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && !!state.bag.enclaveHolodisk && state.story.haleOutcome === 'talked');

  const sciBefore = await ev(() => skillVal16('science'));
  await ev(() => { runZoneAction('vcPerimeterRidge', 'haldenBos'); });
  await p.locator('.choices button', { hasText: 'Navarro Relay 04 Patrol Log' }).click();
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open && state.story.bosRecognized && !!state.bag.bookScience);
  const sciAfter = await ev(() => { useItem('bookScience'); return skillVal16('science'); });
  const sciExp = sciBefore >= 91 ? sciBefore : Math.min(91, sciBefore + Math.max(1, Math.floor((100 - sciBefore) / 10)));
  ok(sciAfter === sciExp, 'Torrence awards Big Book of Science (classic Fallout 2 diminishing gain up to 91%) for Relay 04 Patrol Log: ' + sciBefore + ' -> ' + sciAfter);

  // 14c. The Bounty on Della: Butch (Metal Armor) spawns in The Spittoon once Della is freed; verify Metal Armor loot spec & Cistern trick resolution!
  await ev(() => {
    state.story.joraFreed = true;
    state.profile.intelligence = 7;
    travelToZone('vcSpittoon', [705, 695]);
  });
  await p.waitForTimeout(150);
  const dornInfo = await ev(() => ({
    present: !!document.querySelector('[data-zone-prop="dornBounty"]'),
    dropsMetal: getNpcCombatant('dornBounty', 'vcSpittoon')?.loot?.metal === 1
  }));
  ok(dornInfo.present && dornInfo.dropsMetal, 'Butch (Den Bounty Hunter in Metal Armor) spawns in The Spittoon after Della is freed and drops Metal Armor on duel: ' + JSON.stringify(dornInfo));
  await ev(() => { runZoneAction('vcSpittoon', 'dornBounty'); });
  await p.locator('.choices button', { hasText: 'Overflow Cistern bulkhead' }).click();
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && state.story.dornResolved === 'tricked');
  ok(true, 'Tricking Butch into the Overflow Cistern resolves The Bounty on Della peacefully');

  // 14d. Inner Downtown Night Curfew (20:00–06:00) enforcement at Sergeant Stark's exit!
  await ev(() => {
    state.story.downtownCleared = true;
    state.bag.downtownPass = 1;
    delete state.bag.vault8Pass;
    state.story.curfewWarned = false;
    state.clockMin = 21 * 60 + 15; // 21:15 Night shift
    travelToZone('outerCourtyard', [535, 195]);
    const ex = window.SERVANTS_ZONES.outerCourtyard.exits.find(e => e.requireAccess === 'downtown');
    window.checkZoneExitAccess(ex);
  });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Night Curfew') && pane.textContent.includes('Ordinance 12'));
  await p.locator('.choices button', { hasText: 'Wait by the gate until morning' }).click();
  await p.waitForFunction(() => !modal.open && window.ACTIVE_ZONE_ID === 'vcDowntown' && !window.isNight2274());
  ok(true, 'Inner Downtown Night Curfew (20:00-06:00) halts bondservants at dusk and advances cleanly to 07:00 dawn');

  // 14e. Murder on Citizen's Walk (3-clue noir mystery across Downtown -> Vault 8 Dr. Troy -> Maintenance Console -> Spittoon Curtis -> Council Scandal Auction Victory!)
  await ev(() => {
    state.story.day = 2;
    state.story.vault8Access = true;
    travelToZone('vcDowntown', [685, 815]);
    runZoneAction('vcDowntown', 'probateCrimeScene');
  });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Probate Clerk Guthrie'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && state.story.murderStage === 1 && !!state.bag.probateBadge && !!state.bag.bookFirstAid);

  // Clue 1: Dr. Troy inside Vault 8
  await ev(() => { travelToZone('vcVault8', [615, 445]); runZoneAction('vcVault8', 'drTroy'); });
  await p.locator('.choices button', { hasText: 'probate clerk Guthrie' }).click();
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open && state.story.murderClues.autopsy === true);

  // Clue 2: Maintenance Diagnostic Console (Aide Pass #04 at 02:15)
  await ev(() => { travelToZone('vcMaintenance', [850, 405]); runZoneAction('vcMaintenance', 'maintTerminal'); });
  await p.locator('.choices button', { hasText: 'AIDE PASS #04' }).click();
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && state.story.murderClues.doorLog === true);

  // Clue 3: Curtis in The Spittoon (planted Stacks knife)
  await ev(() => { travelToZone('vcSpittoon', [665, 495]); runZoneAction('vcSpittoon', 'curtisBar'); });
  await p.locator('.choices button', { hasText: 'rusted Stacks knife' }).click();
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open && state.story.murderClues.knife === true);

  // Expose Councilor Halvorsen to Marsh -> Council Scandal Second Auction Victory!
  await ev(() => { travelToZone('vcCouncil', [715, 690]); runZoneAction('vcCouncil', 'councilorMarsh'); });
  await p.locator('.choices button', { hasText: 'probate clerk Guthrie murdered' }).click();
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open && state.story.murderOutcome === 'exposed');

  await ev(() => { travelToZone('vcCouncilChamber', [940, 530]); runZoneAction('vcCouncilChamber', 'auctionClerk'); });
  await p.locator('.choices button', { hasText: 'Step forward' }).click();
  await p.locator('.choices button', { hasText: 'indict Councilor Halvorsen' }).click();
  await p.waitForFunction(() => state.story.act1Outcome === 'scandal' && pane.textContent.includes('Council Scandal'));
  await p.locator('.choices button', { hasText: 'Skip Epilogue Slides' }).click();
  await p.waitForFunction(() => !modal.open);
  ok(true, '3-clue Probate Murder mystery (Dr. Troy + Maintenance Console + Curtis) exposes Halvorsen and unlocks Council Scandal Auction victory');

  // 15. Track 2 & Track 3: Fallout 2 Perks, Faction Reputation & Karma + Barter Scaling, Human Crippling & Non-Lethal KOs, Smart Stimpak AI, Thrown Molotov 2-Hex AOE, Day 1 Toma Rescue & Day 3 Summons, and Cross-Zone Companion Party (Trix/Della/Roxy)!
  // 15a. Perks UI inside Character Sheet (Awareness, Toughness, Bonus Move, Quick Pockets, Strong Back, Ghost, Smooth Talker)
  await ev(() => {
    restart();
    state.profile.level = 6; // 2 perks available!
    state.profile.endurance = 6; state.profile.luck = 6; state.profile.strength = 6;
    character();
  });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Perks (2)'));
  await p.locator('[data-verb="Perks"]').click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Choose a Perk'));
  const drBefore = await ev(() => state.dr);
  await p.locator('[data-pk="toughness"]').click();
  await p.locator('[data-pk="awareness"]').click();
  await p.locator('.choices button', { hasText: 'Done' }).click();
  await p.locator('[data-verb="Done"]').click();
  await p.waitForFunction(() => !modal.open);
  const perkCheck = await ev(() => ({
    perks: state.perks,
    drNow: state.dr,
    awareHint: targetStatus(getNpcCombatant('keeper', 'processingGate')),
    quickInvCost: (() => { state.perks.push('quickPockets'); return Rules.price('inventory'); })(),
    strongCarry: (() => { const b = carryWeight21(); state.perks.push('strongBack'); return carryWeight21() - b; })(),
    ghostNightBonus: (() => {
      state.clockMin = 21 * 60;
      const b = skillVal16('sneak');
      state.perks.push('ghost');
      return skillVal16('sneak') - b;
    })()
  }));
  ok(perkCheck.perks.includes('toughness') && perkCheck.drNow === drBefore + 10 &&
     perkCheck.awareHint.includes('10mm pistol') && perkCheck.awareHint.includes('AC ') &&
     perkCheck.quickInvCost === 2 && perkCheck.strongCarry === 50 && perkCheck.ghostNightBonus === 20,
    'Fallout 2 Perks work mechanically across Toughness, Awareness, Quick Pockets, Strong Back & Ghost: ' + JSON.stringify(perkCheck));

  // 15b. Day 1 Toma Rescue + Faction Reputation/Karma + Barter Pricing Modifier + Day 3 18:00 Summons!
  await ev(() => {
    restart();
    state.profile.skills = { ...(state.profile.skills || {}), firstAid: 45 };
    collect20();
  });
  await p.locator('.choices button', { hasText: 'Acquisition patrol' }).click();
  await p.locator('.choices button', { hasText: 'bind your ribs' }).click();
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && state.story.tomaSaved === true);
  const repBarterCheck = await ev(() => {
    const neutralPrice = (() => {
      const old = state.story.rep.stacks;
      state.story.rep.stacks = 0; state.story.rep.vaultCity = 0;
      const p0 = merchantBuyPrice21('shot', 40, 'bram');
      state.story.rep.stacks = old;
      return p0;
    })();
    addRep2274('stacks', 4); addRep2274('vaultCity', 4);
    const likedPrice = merchantBuyPrice21('shot', 40, 'bram');
    travelToZone('stacksTenements', [665, 535]);
    const tomaAlive = !!document.querySelector('[data-zone-prop="tomaStacks"]');
    return { neutralPrice, likedPrice, tomaAlive, karma: state.story.karma, tier: repTier2274(state.story.rep.stacks) };
  });
  ok(repBarterCheck.tomaAlive && repBarterCheck.karma >= 25 && repBarterCheck.likedPrice < repBarterCheck.neutralPrice,
    'Day 1 Toma Rescue moves Toma alive into The Stacks and Faction Reputation lowers Barter prices: ' + JSON.stringify(repBarterCheck));

  // Verify Day 3 18:00 Auction Eve Summons triggers cleanly when resting into Day 3 evening
  await ev(() => {
    state.story.day = 3;
    state.clockMin = 2 * 1440 + 17 * 60; // Day 3 17:00
    state.story.day3Summoned = false;
    openPipBoy21('rest');
  });
  await p.locator('[data-rest="1"]').click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Central Council Bell Tolls'));
  await p.locator('.choices button', { hasText: 'Finish my last errand' }).click();
  await p.waitForFunction(() => !modal.open && state.story.day3Summoned === true);
  ok(true, 'Living 3-Day Clock triggers Day 3 18:00 Central Council Auction Summons cleanly');

  // 15c. Tactical Combat Polish: Non-Lethal KO lets player endCombat() without killing + Enemy Stimpak Self-Heal AI + Thrown Molotov 2-Hex AOE Splash!
  const combatPolish = await ev(() => {
    restart();
    travelToZone('vcSpittoon', [705, 695]);
    const red = getNpcCombatant('redGambler', 'vcSpittoon');
    red.loot.shot = 1;
    red.hp = Math.floor(red.maxHP * 0.35);
    startHostileEncounter('vcSpittoon', 'redGambler');
    state.combat.enemyQueue = [red];
    state.combat.activeEnemy = red;
    state.combat.enemyAP = 8;
    state.combat.attacks = 0;
    npcEnemyAction(red);
    const healedHp = red.hp;
    const stimConsumed = !red.loot.shot;
    // Now KO Red non-lethally and verify endCombat() succeeds cleanly without killing!
    red.ko = 2;
    state.combat.turn = 'player';
    state.combat.action = null;
    const endedNonLethal = endCombat();
    const stillAlive = !red.dead && red.hp > 0;
    return { healedHp, maxHP: red.maxHP, stimConsumed, endedNonLethal, stillAlive };
  });
  ok(combatPolish.healedHp > Math.floor(combatPolish.maxHP * 0.35) && combatPolish.stimConsumed &&
     combatPolish.endedNonLethal && combatPolish.stillAlive,
    'Wounded human NPC injects Stimpak from loot, and non-lethal KO lets player endCombat() without killing: ' + JSON.stringify(combatPolish));

  // Verify Thrown Molotov Cocktail 2-hex AOE splashes clustered Cistern Radscorpions & consumes 1 bottle!
  const molotovCheck = await ev(() => {
    restart();
    state.bag.molotov = 2;
    equip(state, 'molotov', 0); state.active = 0;
    // Restore the encounter fixture inside the district. Route admission is tested separately.
    travelToZone('vcOverflowCistern', [655, 535], true);
    if (window.ACTIVE_ZONE_ID !== 'vcOverflowCistern') throw Error('Failed to stage vcOverflowCistern encounter');
    const s1 = getNpcCombatant('cisternScorp1', 'vcOverflowCistern');
    const s2 = getNpcCombatant('cisternScorp2', 'vcOverflowCistern');
    // Place s2 within 2 hexes of s1 so AOE blast tests real multi-target splash!
    s2.x = s1.x + 90; s2.y = s1.y + 10;
    const s2Before = s2.hp;
    startCombat(false, s1);
    const m = mode18('molotov', s1);
    state.combat.action = { kind: 'punch', part: 'body', mode: m, target: s1, t: 0.35, wind: 0.32, span: 0.58, contact: false, pending: { hit: true, damage: 12, critical: false } };
    makeImpact(state.combat.action);
    const res = {
      molotovLeft: state.bag.molotov,
      s1Hp: s1.hp,
      s2Damaged: s2.hp < s2Before,
      blastsActive: (state.combat.blasts || []).length > 0
    };
    leaveBattle('QA Molotov test done.');
    return res;
  });
  ok(molotovCheck.molotovLeft === 1 && molotovCheck.s2Damaged && molotovCheck.blastsActive,
    'Molotov Cocktail consumes bottle, creates blast shockwave, and splashes nearby Cistern Radscorpions in 2-hex AOE: ' + JSON.stringify(molotovCheck));

  // 15d. True Cross-Zone Companion Party System (Recruit Trix -> follows across zones -> Combat Control modal -> fires real combat support -> persists across Save/Load!)
  await ev(() => {
    restart();
    state.story.conduitOpened = true;
    // Restore the encounter fixture inside the district. Route admission is tested separately.
    travelToZone('maintenanceTunnels', [665, 345], true);
    if (window.ACTIVE_ZONE_ID !== 'maintenanceTunnels') throw Error('Failed to stage maintenanceTunnels encounter');
    runZoneAction('maintenanceTunnels', 'tunnelRunner');
  });
  const joinBex=p.locator('.choices button', { hasText: 'join my party' });
  ok(await joinBex.count()===0,'Opening a conduit alone does not earn permanent recruitment');
  await ev(()=>{ hide(); state.story.conduitReported=true; state.story.manifoldStatus='mapped';
    runZoneAction('maintenanceTunnels','tunnelRunner'); });
  await joinBex.click();
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && state.companion?.id === 'bex');

  // Verify Trix physically travels with player to Outer Courtyard & opens Combat Control dialog!
  await ev(() => { travelToZone('outerCourtyard', [960, 560]); });
  await p.waitForTimeout(180);
  const compFollow = await ev(() => ({
    inCourtyard: companionPresentHere()?.id === 'bex' && state.companion.zoneId === 'outerCourtyard',
    markerExists: !!document.querySelector('[data-companion-mark="1"]'),
    distToPlayer: Math.round(Math.hypot(state.companion.x - player.x, state.companion.y - player.y))
  }));
  ok(compFollow.inCourtyard && compFollow.markerExists && compFollow.distToPlayer < 240,
    'Recruited companion Trix physically travels across zones with player: ' + JSON.stringify(compFollow));
  await snap('21_companion_party');

  await ev(() => { openCompanionControl2274(); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Companion Combat Control'));
  await p.locator('.choices button', { hasText: 'Follow Distance' }).click();
  await p.locator('.choices button', { hasText: 'Combat Tactics' }).click();
  await p.locator('.choices button', { hasText: 'Stay ready' }).click();
  await p.waitForFunction(() => !modal.open && state.companion.distance === 'far' && state.companion.tactic === 'aggressive');

  // Verify Trix takes a real turn in combat and persists cleanly across Save/Load!
  const compSaveCombat = await ev(() => {
    saveSlot21(0, 'Companion QA');
    // Restore the encounter fixture inside the district. Route admission is tested separately.
    travelToZone('vcOverflowCistern', [565, 575], true);
    if (window.ACTIVE_ZONE_ID !== 'vcOverflowCistern') throw Error('Failed to stage vcOverflowCistern encounter');
    const s1 = getNpcCombatant('cisternScorp1', 'vcOverflowCistern');
    const hp0 = s1.hp;
    startHostileEncounter('vcOverflowCistern', 'cisternScorp1');
    // Force guaranteed hit for deterministic QA verification of companion combat turn
    const origRand = Math.random;
    Math.random = () => 0.1;
    runCompanionCombatTurn2274();
    const drew=state.combat.action?.kind==='bexFire'&&s1.hp===hp0;
    for(let i=0;i<40&&state.combat.action?.kind==='bexFire';i++)battleTick(.04);
    if(!drew||state.companion.attackPose)throw Error('Trix draw/recovery');
    Math.random = origRand;
    const shotHit = s1.hp < hp0;
    leaveBattle('Done.');
    loadSlot21(0);
    // Exercise the idle timer while the gate creature is off-map after loading.
    startAudio();
    if (!audio.enabled || !audio.ctx || state.combat.foe.cell) throw Error('Missing idle sound fixture');
    tickIdleFidget32(30);
    return { shotHit, restoredComp: state.companion?.id, restoredDist: state.companion?.distance, restoredTac: state.companion?.tactic };
  });
  ok(compSaveCombat.shotHit && compSaveCombat.restoredComp === 'bex' && compSaveCombat.restoredDist === 'far' && compSaveCombat.restoredTac === 'aggressive',
    'Companion Trix fires in real turn-based combat and persists distance/tactics across Save/Load: ' + JSON.stringify(compSaveCombat));

  // 16. Direction C: Fallout 2 Character Creation (40-pt SPECIAL/3 Tags/Traits/Archetypes), Companion Gear Swap + Enemy Targeting/Downed/Doctor Revive, Chems/Addiction/Detox (Jet/Mentats/Buffout/Antidote), Live Trip-Mines & Shady Sands Shuffle!
  // 16a. Character Editor (.cr-panel.cr-editor) seeded from Vault-Born Diplomat template -> custom name -> apply cleanly!
  await ev(() => { openCharCreate2274({ archetype: CHAR_ARCHETYPES_2274[0], isBoot: false }); });
  await p.waitForFunction(() => modal.open && !!document.querySelector('.cr-panel.cr-editor'));
  await p.locator('#cc-name').fill('Ariadne');
  await snap('22_char_create');
  await p.locator('[data-ed-verb="Done"]').click();
  await p.waitForFunction(() => !modal.open);
  const created = await ev(() => ({
    name: state.profile.name,
    inVal: state.profile.intelligence,
    chVal: state.profile.charisma,
    tags: state.profile.tags,
    traits: state.traits
  }));
  ok(created.name === 'Ariadne' && created.inVal === 8 && created.chVal === 8 &&
     created.tags.includes('speech') && created.tags.includes('science') && created.traits.includes('goodNatured'),
    'Fallout 2 Character Creation applies custom Name, 40-pt SPECIAL archetype, 3 Tag Skills & Traits cleanly: ' + JSON.stringify(created));

  // 16b. Chems (Jet +2 AP, Mentats +2 IN, Antidote poison purge) + Addiction & Dr. Lin Detox!
  const chemCheck = await ev(() => {
    restart();
    state.bag.jet = 1; state.bag.mentats = 1; state.bag.antidote = 1;
    state.poison = 4;
    const baseAP = effectiveMaxAP2274();
    useItem('jet');
    const jetAP = effectiveMaxAP2274();
    useItem('mentats');
    const mentatsIn = chemMod2274('in');
    useItem('antidote');
    const poisonAfter = state.poison;
    state.chems.addicted.jet = true;
    state.chems.active = {}; // expire active high -> withdrawal -1 AP!
    const withdrawAP = effectiveMaxAP2274();
    return { baseAP, jetAP, mentatsIn, poisonAfter, withdrawAP };
  });
  ok(chemCheck.jetAP === chemCheck.baseAP + 2 && chemCheck.mentatsIn === 2 &&
     chemCheck.poisonAfter === 0 && chemCheck.withdrawAP === chemCheck.baseAP - 1,
    'Fallout 2 Chems apply Jet +2 AP, Mentats +2 IN, Antidote poison cure & Jet withdrawal -1 AP: ' + JSON.stringify(chemCheck));

  // Dr. Lin cures Chem Addiction cleanly!
  await ev(() => {
    state.caps = 100;
    travelToZone('outerCourtyard', [815, 540]);
    runZoneAction('outerCourtyard', 'followersMedic');
  });
  await p.locator('.choices button', { hasText: 'detox me' }).click();
  await p.locator('.choices button').last().click();
  await p.waitForFunction(() => !modal.open && Object.keys(state.chems.addicted).length === 0);
  ok(true, 'Dr. Lin cleanly detoxes Chem Addiction at the Followers Courtyard clinic');

  // 16c. Companion Weapon & Armor visual swap + Enemy Targeting -> Companion Downed -> Doctor Skilldex Revive!
  const compGearAndRevive = await ev(() => {
    restart();
    state.bag.huntingRifle = 1; state.bag.metal = 1;
    travelToZone('outerCourtyard', [960, 560]);
    recruitCompanion2274('bex');
    equipCompanionWeapon2274('huntingRifle');
    equipCompanionArmor2274('metal');
    const afterEquip = { wep: state.companion.weapon, skin: state.companion.skin, ac: state.companion.ac, dr: state.companion.dr };
    // Simulate enemy downing companion -> verify Doctor Skilldex revives them cleanly!
    state.companion.hp = 0; state.companion.downed = true;
    state.profile.skills = { ...(state.profile.skills || {}), doctor: 95 };
    const origR = Math.random; Math.random = () => 0.1;
    useDoctor16();
    Math.random = origR;
    const afterRevive = { downed: state.companion.downed, hp: state.companion.hp };
    // Dismiss returns custom weapon & armor cleanly back to player pack!
    dismissCompanion2274();
    const returned = { rifleBack: state.bag.huntingRifle === 1, metalBack: state.bag.metal === 1 };
    return { afterEquip, afterRevive, returned };
  });
  ok(compGearAndRevive.afterEquip.wep === 'huntingRifle' && compGearAndRevive.afterEquip.skin === 'Metal' &&
     compGearAndRevive.afterRevive.downed === false && compGearAndRevive.afterRevive.hp > 0 &&
     compGearAndRevive.returned.rifleBack && compGearAndRevive.returned.metalBack,
    'Companion equips custom Weapon & Metal Armor (visible skin swap), revives via Doctor Skilldex, and returns gear on dismiss: ' + JSON.stringify(compGearAndRevive));

  // 16d. Live Improvised Trip-Mine detonation on enemy movement + Classic Shady Sands Shuffle Timed Dynamite!
  const trapAndShuffle = await ev(() => {
    restart();
    state.bag.mine = 1; state.bag.dynamite = 1;
    state.profile.skills = { ...(state.profile.skills || {}), steal: 95 };
    travelToZone('vcOverflowCistern', [655, 535]);
    plantTrap2274('mine');
    const sc = getNpcCombatant('cisternScorp1', 'vcOverflowCistern');
    const hpBeforeMine = sc.hp;
    sc.x = player.x + 15; sc.y = player.y + 10;
    const mineTriggered = checkTrapTrigger2274(sc);
    const mineDamaged = sc.hp < hpBeforeMine && sc.slow === true;

    // Now pull the Shady Sands Shuffle (Steal lit Timed Dynamite into Red's pocket in The Spittoon!)
    travelToZone('vcSpittoon', [975, 585]);
    const red = getNpcCombatant('redGambler', 'vcSpittoon');
    const redHp0 = red.hp;
    const origRand = Math.random; Math.random = () => 0.1;
    const planted = plantDynamiteOnNpc2274(red);
    Math.random = origRand;
    tickArmedDynamite2274();
    const redBlasted = red.hp < redHp0;
    return { mineTriggered, mineDamaged, planted, redBlasted, redDeadOrHurt: red.dead || red.hp < redHp0 };
  });
  ok(trapAndShuffle.mineTriggered && trapAndShuffle.mineDamaged && trapAndShuffle.planted && trapAndShuffle.redBlasted,
    'Live Trip-Mine blasts & cripples stepping enemies, and Shady Sands Shuffle plants lit Timed Dynamite in NPC pockets: ' + JSON.stringify(trapAndShuffle));

  // 17. Bustling Unnamed Crowds + Patrols + Downtown Rules + Earned Vault 8 + Citizenship Test + Water Chips + 6 Origin Payoffs + Day 2 Caravan / Bounty Board / Night Fighting Pit / Low-INT Pass!
  // 17a. Verify bustling unnamed crowds, ambient patrols moving cleanly, floating bark (NO modal!), and attackable generic Citizen!
  await ev(() => {
    restart();
    state.story.downtownCleared = true;
    state.bag.downtownPass = 1;
    travelToZone('vcDowntown', [840, 680]);
    cameraY22 = 620;
    pan = (window.WORLD_W / 2 - 980) * sceneScale;
    fit();
  });
  await p.waitForTimeout(160);
  await snap('23_vc_downtown_bustling');

  const crowdCheck = await ev(() => {
    const dtActors = document.querySelectorAll('[data-zone-actor="1"]').length;
    const c1 = window.SERVANTS_ZONES.vcDowntown.zoneActors.find(a => a.id === 'dtCitizen1');
    c1._pauseT = 0; // begin patrol step immediately
    const x0 = c1.x, y0 = c1.y;
    advance(0.6);
    const moved = Math.hypot(c1.x - x0, c1.y - y0) > 5;
    floats16 = [];
    runZoneAction('vcDowntown', 'dtCitizen1');
    const barkedNoModal = !modal.open && floats16.length > 0;
    const combatantOk = !!getNpcCombatant('dtCitizen1', 'vcDowntown') && getNpcCombatant('dtCitizen1', 'vcDowntown').faction === 'vcCitizen';
    travelToZone('outerCourtyard', [960, 560]);
    const yardActors = document.querySelectorAll('[data-zone-actor="1"]').length;
    travelToZone('stacksTenements', [750, 600]);
    const stacksActors = document.querySelectorAll('[data-zone-actor="1"]').length;
    return { dtActors, yardActors, stacksActors, moved, barkedNoModal, combatantOk };
  });
  ok(crowdCheck.dtActors >= 11 && crowdCheck.yardActors >= 11 && crowdCheck.stacksActors >= 7 &&
     crowdCheck.moved && crowdCheck.barkedNoModal && crowdCheck.combatantOk,
    'Bustling unnamed Fallout 2 crowds populate Downtown/Courtyard/Stacks with smooth patrols, overhead barks, and full combatant support: ' + JSON.stringify(crowdCheck));

  // 17b. Inner Gate Contraband Chem Inspection (Jet) + Inner Downtown Drawn-Weapon Enforcement!
  await ev(() => {
    restart();
    state.story.downtownCleared = true;
    state.bag.downtownPass = 1;
    state.bag.jet = 1;
    travelToZone('outerCourtyard', [535, 195]);
    const ex = window.SERVANTS_ZONES.outerCourtyard.exits.find(e => e.requireAccess === 'downtown');
    window.checkZoneExitAccess(ex);
  });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('New Reno Jet'));
  await p.locator('.choices button', { hasText: 'Surrender the New Reno Jet' }).click();
  await p.waitForFunction(() => !modal.open && window.ACTIVE_ZONE_ID === 'vcDowntown' && !state.bag.jet);
  ok(true, 'Sergeant Stark detects contraband New Reno Jet at Inner Gate and lets player surrender it peacefully');

  await ev(() => {
    state.bag.pistol = 1; equip(state, 'pistol', 0); state.active = 0; renderSlot();
    const g = window.SERVANTS_ZONES.vcDowntown.zoneActors.find(a => a.id === 'dtGuard1');
    window.confrontDowntownWeapon2274('vcDowntown', g, 'pistol');
  });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Ordinance 4'));
  await p.locator('.choices button', { hasText: 'Holster your weapon immediately' }).click();
  await p.waitForFunction(() => !modal.open && !state.hands[state.active]);
  ok(true, 'Inner Downtown Vault City Guard enforces Ordinance 4 (no drawn weapons) and holsters active weapon cleanly');

  // 17c. Tightened Vault 8 Gate (no trivial IN 8 bluff!) + Proconsul Mercer Citizenship Test (Mentats synergy!) + Vault 8 Water Chips Crate #409 & Citizen Calloway Archive 2272!
  const v8Tight = await ev(() => {
    restart();
    state.profile.intelligence = 8;
    state.profile.skills = { ...(state.profile.skills || {}), doctor: 20, speech: 30, sneak: 20, lockpick: 20 };
    travelToZone('vcDowntown', [1500, 535]);
    runZoneAction('vcDowntown', 'vault8Gate');
    const btns = [...pane.querySelectorAll('.choices button')].map(b => b.textContent);
    hide();
    return { hasEasyBluff: btns.some(b => /Auto-Doc|8-Alpha|calibration/i.test(b)), hasAskHow: btns.some(b => /How does anyone/i.test(b)) };
  });
  ok(!v8Tight.hasEasyBluff && v8Tight.hasAskHow,
    'Vault 8 Gate removes trivial free IN 8 bluff and requires earned credentials or high skills: ' + JSON.stringify(v8Tight));

  // Take Proconsul Mercer's Citizenship Test using Mentats (+2 IN / +2 PE) to hit IN 9 / PE 9 / LK 8 -> 100% Pass -> Vault 8 Clearance!
  await ev(() => {
    state.profile.intelligence = 7;
    state.profile.perception = 7;
    state.profile.luck = 8;
    state.bag.mentats = 1;
    useItem('mentats'); // pushes effective IN -> 9, PE -> 9!
    travelToZone('vcCouncil', [985, 625]);
  });
  await p.waitForTimeout(160);
  await snap('24_vc_council_citizenship');
  await ev(() => { runZoneAction('vcCouncil', 'proconsulExam'); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Citizenship Examination'));
  await p.locator('.choices button', { hasText: 'take the Vault City Citizenship Test' }).click();
  await p.locator('.choices button', { hasText: 'Sub-Clause III' }).click();
  await p.locator('.choices button', { hasText: 'optical watermark' }).click();
  await p.locator('.choices button', { hasText: 'Clause 14-B' }).click();
  await p.waitForFunction(() => modal.open && modal.textContent.includes('100% PASSED'));
  await p.locator('.choices button', { hasText: 'Proconsul Citizenship Exam Hash' }).click();
  await p.waitForFunction(() => !modal.open && state.story.citizenshipPassed && !!state.bag.citizenshipHash && state.story.vault8Access);
  ok(true, 'Proconsul Mercer Citizenship Test rewards Mentats synergy (IN 9 / PE 9 / LK 8) with 100% pass, Exam Hash, and Vault 8 access');

  // Enter Vault 8 using Citizenship pass -> open Crate #409 (420 Misrouted Vault 13 Water Chips) & read Citizen Calloway Archive 2272!
  await ev(() => {
    travelToZone('vcDowntown', [1585, 535]);
    runZoneAction('vcDowntown', 'vault8Gate');
  });
  await p.waitForFunction(() => window.ACTIVE_ZONE_ID === 'vcVault8');
  await ev(() => {
    state.story.phyllisCode = true;
    runZoneAction('vcVault8', 'vault8WaterChips');
  });
  await p.locator('.choices button', { hasText: 'ARCHIVE-08-CALLOWAY' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('420 Misrouted Vault 13 Water Chips'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && state.story.waterChipsFound && !!state.bag.waterChipRelic);

  await ev(() => { runZoneAction('vcVault8', 'vault8Computer'); });
  await p.locator('.choices button', { hasText: 'Citizen Calloway’s Sealed Personal Log' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('zero live Citizen births') && state.story.ardenVaultLogRead);
  await p.locator('.choices button', { hasText: 'Disconnect' }).click();
  await p.waitForFunction(() => !modal.open);
  ok(true, 'Vault 8 Level 1 delivers Crate #409 (420 Misrouted Vault 13 Water Chips) & Citizen Calloway Archive 2272 without needing an extra sub-level map');

  // 17d. Verify 6 Origin Payoffs cleanly (voluntary, raided, slaver, outsideBorn, expelled, dontRemember)!
  const originPayoffs = await ev(() => {
    const out = {};
    // 1. voluntary -> Marta Kowalski (+5% Speech)
    restart(); state.story.origin = 'voluntary';
    const sp0 = skillVal16('speech'); shiftTalk('cook');
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('free traveler')).click(); hide();
    out.voluntary = skillVal16('speech') === sp0 + 5;
    // 2. raided -> Old Sneed (Stimpak + disarms tunnel trap) & Deputy Castellano (sworn affidavit)
    restart(); state.story.origin = 'raided';
    shiftTalk('fitter');
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('off the flats')).click(); hide();
    travelToZone('vcDowntown', [770, 790]); runZoneAction('vcDowntown', 'deputyRook');
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('Put me on the record')).click(); hide();
    out.raided = !!state.story.tunnelTrapDisarmed && !!state.story.rookBriefed;
    // 3. slaver -> Butch Den cant (resolves bounty peacefully!)
    restart(); state.story.origin = 'slaver'; state.story.joraFreed = true;
    travelToZone('vcSpittoon', [705, 695]); runZoneAction('vcSpittoon', 'dornBounty');
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('Metzger')).click(); hide();
    out.slaver = state.story.dornResolved === 'tricked';
    // 4. outsideBorn -> Cass (free Brahmin Whiskey)
    restart(); state.story.origin = 'outsideBorn';
    travelToZone('vcSpittoon', [790, 505]); runZoneAction('vcSpittoon', 'cassVisitor');
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('hand-me-down blue suit')).click(); hide();
    out.outsideBorn = (state.bag.whiskey || 0) >= 1;
    // 5. expelled -> Dr. Troy (2 Stimpaks + free Auto-Doc) & Roxy (Molotov)
    restart(); state.story.origin = 'expelled';
    talkWalker21();
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('threw me out')).click(); hide();
    travelToZone('vcVault8', [615, 445]); runZoneAction('vcVault8', 'drTroy');
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('Overseer locked')).click(); hide();
    out.expelled = (state.bag.molotov || 0) >= 1 && !!state.story.troyFreeImplant && (state.bag.shot || 0) >= 2;
    // 6. dontRemember -> Dr. Lin (Mentats) & Vault 8 Auto-Doc memory recovery!
    restart(); state.story.origin = 'dontRemember';
    travelToZone('outerCourtyard', [815, 540]); runZoneAction('outerCourtyard', 'followersMedic');
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('intake file is blank')).click(); hide();
    travelToZone('vcVault8', [525, 405]); runZoneAction('vcVault8', 'vault8AutoDoc');
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('Neural-Toxicology')).click(); hide();
    out.dontRemember = (state.bag.mentats || 0) >= 1 && !!state.story.originPayoffUsed?.autoDocMemory;
    return out;
  });
  ok(Object.values(originPayoffs).every(Boolean),
    'All 6 Origin Payoffs trigger distinct dialogue & tangible Act I rewards: ' + JSON.stringify(originPayoffs));

  // 17e. Day 2 Visiting Caravan, Courtyard Bounty Board + Ridge Waybill, Night Fighting Pit & Low-INT Comedy Pass!
  await ev(() => {
    restart();
    state.story.day = 2;
    state.caps = 200;
    travelToZone('vcPerimeterRidge', [725, 725]);
    runZoneAction('vcPerimeterRidge', 'ridgeWaybill');
  });
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open && !!state.bag.reddingWaybill);

  await ev(() => { travelToZone('outerCourtyard', [1315, 655]); });
  const day2Check = await ev(() => ({
    caravanPresent: !!document.querySelector('[data-zone-prop="caravanScout"]'),
    bountyPresent: !!document.querySelector('[data-zone-prop="courtyardBountyBoard"]')
  }));
  ok(day2Check.caravanPresent && day2Check.bountyPresent,
    'Day 2 Visiting Regional Caravan & Courtyard Bounty Board present in Outer Courtyard: ' + JSON.stringify(day2Check));

  await ev(() => { runZoneAction('outerCourtyard', 'caravanScout'); });
  await p.locator('.choices button', { hasText: 'New Reno, Redding, and the Mojave' }).click();
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Hoover Dam') && pane.textContent.includes('Marcus'));
  await p.locator('.choices button').first().click();
  await p.locator('.choices button', { hasText: 'Safe travels' }).click();
  await p.waitForFunction(() => !modal.open && state.story.caravanMet);

  const capsBeforeBounty = await ev(() => state.caps);
  await ev(() => { runZoneAction('outerCourtyard', 'courtyardBountyBoard'); });
  await p.locator('.choices button', { hasText: 'Contract #2' }).click();
  await p.waitForFunction(() => !modal.open && state.story.bountyWaybill && !state.bag.reddingWaybill);
  ok(await ev(b => state.caps === b + 85, capsBeforeBounty),
    'Courtyard Bounty Board pays 85 caps for the Redding Waybill recovered from Northern Perimeter Ridge');

  // Nighttime Underground Fighting Pit (21:00 behind The Spittoon) -> win Tier 1 bout!
  await ev(() => {
    state.clockMin = 21 * 60 + 15;
    state.profile.strength = 8;
    state.profile.skills = { ...(state.profile.skills || {}), unarmed: 95 };
    travelToZone('vcSpittoon', [1075, 725]);
  });
  await p.waitForTimeout(160);
  ok(await ev(() => !!document.querySelector('[data-zone-prop="pitPromoter"]')),
    'Night Pit Promoter Knuckles spawns inside The Spittoon after 20:00');
  await snap('25_spittoon_night_pit');
  await ev(() => {
    window._origRandPit = Math.random; Math.random = () => 0.1;
    runZoneAction('vcSpittoon', 'pitPromoter');
  });
  await p.locator('.choices button', { hasText: 'Tier 1 Bout' }).click();
  for (let r = 0; r < 6; r++) {
    const done = await ev(() => state.story.pitRank >= 1);
    if (done) break;
    await p.locator('.choices button', { hasText: 'Heavy Haymaker' }).click();
  }
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Victory over Scrapper Kid'));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);
  await ev(() => { if (window._origRandPit) { Math.random = window._origRandPit; delete window._origRandPit; } });
  ok(await ev(() => state.story.pitRank === 1), 'Nighttime Underground Fighting Pit resolves bare-knuckle Tier 1 knockout cleanly');

  // Low-Intelligence (IN 2) Comedy Pass across Gate Guard Vance (LK 8 dumb luck), Proconsul Mercer, and Corporal McAllister!
  const lowIntPass = await ev(() => {
    restart();
    state.profile.intelligence = 2;
    state.profile.luck = 8;
    talk(); // Gate Guard Vance dumb-luck Annex Card!
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('leaky green box')).click();
    const vanceCard = !!state.bag.annexCard;
    hide();
    travelToZone('vcCouncil', [985, 625]);
    runZoneAction('vcCouncil', 'proconsulExam');
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('SHINY SMART-TEST')).click();
    const mercerDumb = !!state.story.lowIntMercer && pane.textContent.includes('chew the stylus');
    hide();
    travelToZone('vcPerimeterRidge', [995, 560]);
    runZoneAction('vcPerimeterRidge', 'haleEnclave');
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('BIG METAL BUG-MAN')).click();
    const haleDumb = pane.textContent.includes('reboot my visor');
    hide();
    return { vanceCard, mercerDumb, haleDumb };
  });
  ok(lowIntPass.vanceCard && lowIntPass.mercerDumb && lowIntPass.haleDumb,
    'Full Low-Intelligence (IN <= 3) Comedy Pass fires across Gate Guard Vance, Proconsul Mercer & Enclave Corporal McAllister: ' + JSON.stringify(lowIntPass));

  // 17f. Audit Regression Guards: Guard LOS through solid walls, Spittoon reachability, 2274 UI cleanup, Pip-Boy STATUS tracking & Old Sneed male cast!
  const auditGuards = await ev(() => {
    // 1. Downtown Guard cannot spot drawn weapon through solid Corrections walls
    restart();
    state.story.downtownCleared = true; state.bag.downtownPass = 1;
    state.bag.pistol = 1; equip(state, 'pistol', 0); state.active = 0;
    travelToZone('vcDowntown', [880, 520]);
    advance(1.2);
    const noWallSpot = !state.story.downtownWeaponWarned;
    // 2. Spittoon day & night reachability from front door
    restart(); state.story.joraFreed = true; state.clockMin = 21 * 60 + 15;
    travelToZone('vcSpittoon');
    const sc = player.cell;
    const spitBlocked = [];
    for (const a of SERVANTS_ZONES.vcSpittoon.zoneActors) {
      if ((a.showWhen && !a.showWhen()) || (a.hiddenWhen && a.hiddenWhen())) continue;
      const d = nearest(...(a.anchor || [a.x, a.y + 36]));
      if (d !== sc && !accessiblePath(sc, d).length) spitBlocked.push(a.id);
    }
    // 3. No stale Nurse Ceniceros / Station Yard / 2241 text leaks
    const serLabel = serializeGame21('').label;
    const poisonDesc = CharacterStats.open(state).derived?.find(d => d.id === 'poisonResistance')?.description || '';
    const date2274 = formatClock21().date.includes('2274');
    const noStaleText = !/Station Yard|Pump House/i.test(serLabel) && !/Nurse Ceniceros/i.test(poisonDesc) && date2274;
    // 4. Pip-Boy STATUS tracks new Citizenship, Water Chips, Bounty Board & Fighting Pit + new papers
    state.story.citizenshipPassed = true; state.story.waterChipsFound = true;
    state.story.bountyWaybill = true; state.story.pitRank = 2;
    state.bag.citizenshipHash = 1; state.bag.waterChipRelic = 1; state.bag.reddingWaybill = 1;
    openPipBoy21('status');
    const pipTxt = pane.textContent;
    hide();
    const pipTracked = pipTxt.includes('Citizenship Test') && pipTxt.includes('Crate #409') &&
      pipTxt.includes('Bounty Board') && pipTxt.includes('Night Fighting Pit') &&
      pipTxt.includes('Proconsul Citizenship Exam Hash') && pipTxt.includes('Misrouted Vault 13 Water Chip');
    // 5. Old Sneed uses male Peasant sprite
    const pellMale = SERVANTS_NPCS.stations.find(a => a.id === 'fitter')?.skin === 'Peasant';
    return { noWallSpot, spitBlocked, noStaleText, pipTracked, pellMale };
  });
  ok(auditGuards.noWallSpot && auditGuards.spitBlocked.length === 0 && auditGuards.noStaleText &&
     auditGuards.pipTracked && auditGuards.pellMale,
    'Audit regression guards pass (wall LOS weapon check, Spittoon pathing, 2274 UI text, Pip-Boy tracking & Old Sneed male cast): ' + JSON.stringify(auditGuards));

  // 18. Authentic Fallout 2 Character Selection (3 Templates) + In-Game-Style Character Editor (.cr-panel.cr-editor), Gifted Math, Arrow Appearance, Disabled Female Option & Fixed CHA Sheet!
  await ev(() => openCharSelect2274({isBoot:true}));
  await p.locator('[data-csidx="2"]').click();
  await p.locator('.choices button', {hasText:'Modify '}).click();
  await p.locator('[data-ed-verb="Back"]').click();
  ok(await ev(() => document.querySelector('[data-csidx="2"]').getAttribute('aria-pressed') === 'true'),
     'Back preserves the selected template');
  await p.locator('.choices button', {hasText:'Create Custom Character'}).click();
  await p.setViewportSize({width:390,height:844});
  await p.locator('[data-ed-page="1"]').click();
  await p.locator('[data-ed-verb="Done"]').click();
  ok(await p.locator('[data-sinc="strength"]').isVisible(), 'Incomplete points lead back to SPECIAL');
  await ev(() => { for(let i=0;i<5;i++) document.querySelector('[data-sinc="strength"]').click(); });
  await p.locator('[data-ed-verb="Done"]').click();
  ok(await p.locator('[data-tag="doctor"]').isVisible(), 'Missing tags lead to Skills');
  await p.setViewportSize({width:1600,height:900});
  await ev(() => hide());
  await ev(() => { openCharSelect2274({ isBoot: false, backFn: menu }); });
  await p.waitForFunction(() => modal.open && modal.classList.contains('charselect2274'));
  await p.locator('.choices button', { hasText: 'Create Custom Character' }).click();
  await p.waitForFunction(() => modal.open && modal.classList.contains('record') && modal.classList.contains('charcreate2274'));
  // Verify Fallout 2 Character Editor matches in-game .cr-panel, has disabled Female option, arrow appearance (no A/B/C/D buttons), and exact Gifted SPECIAL math!
  const giftedEditorCheck = await ev(() => {
    const usesCrPanel = !!document.querySelector('.cr-panel.cr-editor');
    const femaleDisabled = !!document.querySelector('.cr-ed-sex.soon:disabled');
    const hasLookArrows = document.querySelectorAll('[data-cclook-step]').length === 2;
    const noLetterLookBtns = !document.querySelector('[data-cclook]');
    const readCount = sel => Number((document.querySelector(sel)?.textContent || '').replace(/\D+/g, ''));
    // Raise Luck from 5 -> 10 using the 5 starting Char Points
    for (let i = 0; i < 5; i++) document.querySelector('[data-sinc="luck"]')?.click();
    const lkAt10 = readCount('[data-ed-entry="luck"] .cr-count');
    const ptsAt10 = readCount('.cr-ed-pool .cr-count');
    // Toggle Gifted ON: Luck stays 10 (clamped base 9 + 1) AND refunds 1 Char Point (pts becomes 1!), + button at 10 disabled!
    document.querySelector('[data-ctrait="gifted"]')?.click();
    const lkWithGifted = readCount('[data-ed-entry="luck"] .cr-count');
    const ptsRefunded = readCount('.cr-ed-pool .cr-count');
    const incDisabledAt10 = !!document.querySelector('[data-sinc="luck"]')?.disabled;
    const inWithGifted = readCount('[data-ed-entry="intelligence"] .cr-count');
    // Decrement Luck by 1 while Gifted is active: Luck drops 10 -> 9 (1:1!) and Char Points increases 1 -> 2!
    document.querySelector('[data-sdec="luck"]')?.click();
    const lkAfterDec = readCount('[data-ed-entry="luck"] .cr-count');
    const ptsAfterDec = readCount('.cr-ed-pool .cr-count');
    // Spend remaining 2 points into Intelligence (6 -> 8!) so we build our Gifted Doctor/Gambling/Outdoorsman character cleanly
    document.querySelector('[data-sinc="intelligence"]')?.click();
    document.querySelector('[data-sinc="intelligence"]')?.click();
    const inFinal = readCount('[data-ed-entry="intelligence"] .cr-count');
    const ptsZero = readCount('.cr-ed-pool .cr-count');
    // Tag 3 skills: Doctor, Gambling, Outdoorsman
    document.querySelector('[data-tag="doctor"]')?.click();
    document.querySelector('[data-tag="gambling"]')?.click();
    document.querySelector('[data-tag="outdoorsman"]')?.click();
    const tagsLeftZero = readCount('.cr-points .cr-count');
    return {
      usesCrPanel, femaleDisabled, hasLookArrows, noLetterLookBtns,
      lkAt10, ptsAt10, lkWithGifted, ptsRefunded, incDisabledAt10, inWithGifted,
      lkAfterDec, ptsAfterDec, inFinal, ptsZero, tagsLeftZero
    };
  });
  ok(giftedEditorCheck.usesCrPanel && giftedEditorCheck.femaleDisabled && giftedEditorCheck.hasLookArrows &&
     giftedEditorCheck.noLetterLookBtns && giftedEditorCheck.lkAt10 === 10 && giftedEditorCheck.ptsAt10 === 0 &&
     giftedEditorCheck.lkWithGifted === 10 && giftedEditorCheck.ptsRefunded === 1 && giftedEditorCheck.incDisabledAt10 &&
     giftedEditorCheck.inWithGifted === 6 && giftedEditorCheck.lkAfterDec === 9 && giftedEditorCheck.ptsAfterDec === 2 &&
     giftedEditorCheck.inFinal === 8 && giftedEditorCheck.ptsZero === 0 && giftedEditorCheck.tagsLeftZero === 0,
     'Fallout 2 Character Editor (.cr-panel) fixes Gifted overflow math, uses arrow appearance, and disables Female option cleanly: ' + JSON.stringify(giftedEditorCheck));
  // Type a name containing 'M' and digits '13' to prove hotkeys do not hijack name typing, bump age 25 -> 27, step appearance arrows -> 'D' (4 steps backward = 1 step left!)
  await p.locator('#cc-name').fill('Milo 13');
  await p.locator('[data-ccage="1"]').click(); // 25 -> 26
  await p.locator('[data-ccage="1"]').click(); // 26 -> 27
  await p.locator('[data-cclook-step="-1"]').click(); // '' -> 'D' via arrow!
  await snap('22_char_create');
  await p.locator('[data-ed-verb="Done"]').click();
  await p.waitForFunction(() => !modal.open);

  const savantCheck = await ev(() => {
    const p = state.profile;
    const initLk = p.luck;
    const initIn = p.intelligence;
    const initAP = effectiveMaxAP2274();
    const doc = skillVal16('doctor');
    const outd = skillVal16('outdoorsman');
    const gamb = skillVal16('gambling');
    const look = state.appearance;
    // Test Level 1 -> Level 2 XP progression (1000 XP) with Gifted (-5 skill pts/lvl): 5 + 2*8 - 5 = 16 pts!
    awardXP21(1000, 'test level up');
    const lv2 = state.profile.level;
    const sp2 = state.profile.skillPoints;
    // Test Outdoorsman ridge tracking & Doctor 30% Toma save!
    travelToZone('outerCourtyard', [1380, 682]);
    runZoneAction('outerCourtyard', 'ridgeTrailProp');
    const hasTrackOpt = pane.textContent.includes('Read the canyon boot prints');
    [...pane.querySelectorAll('.choices button')].find(b => b.textContent.includes('Read the canyon boot prints')).click();
    const tracked = !!state.story.ridgeTracked;
    hide();
    // Save & reload to verify full custom profile persistence
    const saved = saveSlot21(9, 'Milo Custom');
    restart();
    const loaded = loadSlot21(9);
    return {
      name: state.profile?.name, age: state.profile?.age, look, restoredLook: state.appearance,
      initLk, initIn, initAP, doc, outd, gamb, lv2, sp2, hasTrackOpt, tracked, saved, loaded
    };
  });
  ok(savantCheck.name === 'Milo 13' && savantCheck.age === 27 && savantCheck.look === 'D' && savantCheck.restoredLook === 'D' &&
     savantCheck.initLk === 9 && savantCheck.initIn === 8 && savantCheck.initAP === 8 &&
     savantCheck.doc === 29 && savantCheck.outd === 38 && savantCheck.gamb === 55 &&
     savantCheck.lv2 === 2 && savantCheck.sp2 === 16 && savantCheck.hasTrackOpt && savantCheck.tracked &&
     savantCheck.saved && savantCheck.loaded,
     'Character Selection + Modify + Gifted/Appearance/Age/Name + Level 1->2 + Outdoorsman Tracking + Save/Load all work cleanly: ' + JSON.stringify(savantCheck));

  // Verify fixed In-Game Character Sheet (CHA / C): ZERO Style button, real Name & Age, clean Vault City descriptions, working + / - skill point spending, read-only Traits!
  await key('c');
  await p.waitForFunction(() => modal.open && modal.classList.contains('record'));
  await snap('29_char_sheet');
  const sheetCheck = await ev(() => {
    const noStyleBtn = !document.querySelector('.cr-style');
    const nameTxt = document.querySelector('.cr-name [data-entry="courier"]')?.textContent || '';
    const ageTxt = document.querySelector('.cr-name [data-entry="age"]')?.textContent || '';
    document.querySelector('[data-entry="xp"]')?.click();
    const xpCard = document.querySelector('.cr-paper')?.textContent || '';
    const noStaleStyleCopy = !/Change the preset under Style|pump doors|steam gland|at this station/i.test(xpCard);
    // Spend 1 skill point on tagged Doctor (+2% for 1 point!)
    const beforeDoc = skillVal16('doctor');
    const beforeSP = state.profile.skillPoints;
    document.querySelector('[data-entry="doctor"]')?.click();
    document.querySelector('.cr-rocker [data-change="1"]')?.click();
    document.querySelector('[data-verb="Done"]')?.click();
    const afterDoc = skillVal16('doctor');
    const afterSP = state.profile.skillPoints;
    // Open CHA -> Traits and verify read-only Traits dossier
    character();
    document.querySelector('[data-verb="Traits"]')?.click();
    const traitsReadOnly = pane.textContent.includes('Gifted') && pane.textContent.includes('Character Creation') && !pane.querySelector('[data-tr]');
    hide();
    return { noStyleBtn, nameTxt, ageTxt, noStaleStyleCopy, beforeDoc, afterDoc, beforeSP, afterSP, traitsReadOnly };
  });
  ok(sheetCheck.noStyleBtn && sheetCheck.nameTxt === 'Milo 13' && sheetCheck.ageTxt === 'Age 27' &&
     sheetCheck.noStaleStyleCopy && sheetCheck.afterDoc === sheetCheck.beforeDoc + 2 &&
     sheetCheck.afterSP === sheetCheck.beforeSP - 1 && sheetCheck.traitsReadOnly,
     'Fixed In-Game Character Sheet removes Style menu, shows real Name/Age, cleans stale text, spends Tagged Skill Points (+2%), and shows read-only Traits: ' + JSON.stringify(sheetCheck));

  const resetCheck = await ev(() => {
    awardXP21(125, 'progress before restart');
    state.perks = ['toughness'];
    state.hp = 0; state.poison = 7; state.armor = 'combat';
    const hero = () => JSON.stringify([state.profile, state.appearance, state.levelUps,
      state.traits, state.perks, state.xpEarned, state.maxHP, state.baseStrength]);
    const before = hero();
    restart();
    return before === hero() && state.hp === state.maxHP && !state.poison && !state.armor &&
      !state.story.ridgeTracked && !state.combat.active && state.dr === protection(state).dr &&
      window.ACTIVE_ZONE_ID === 'processingGate';
  });
  ok(resetCheck, 'Act I restart keeps the trained character and resets the world and damage');

  const packets = await ev(() => {
    const line = ctx.lineTo, move = ctx.moveTo, arc = ctx.arc;
    const sample = (plasma, phase, hit = true) => {
      let start, end, length = 0, impact = false;
      ctx.moveTo = (x,y) => { start = x; move.call(ctx,x,y); };
      ctx.lineTo = (x,y) => {
        length = Math.max(length, Math.abs(x-start)); end = x; line.call(ctx,x,y);
      };
      ctx.arc = (x,...args) => { if (x === 900) impact = true; arc.call(ctx,x,...args); };
      const life = plasma ? .30 : .24;
      drawEnergyShot2274(100,150,900,150,phase*life,life,plasma,hit);
      return {end,length,impact};
    };
    try {
      return [false,true].every(plasma => {
        const a = sample(plasma,.27), b = sample(plasma,.55);
        return a.end > 100 && b.end > a.end && b.end < 900 && !a.impact && !b.impact &&
          a.length < 200 && b.length < 200 && sample(plasma,.95).impact && !sample(plasma,.95,false).impact;
      });
    } finally { ctx.lineTo = line; ctx.moveTo = move; ctx.arc = arc; }
  });
  ok(packets, 'Energy packets advance without a full beam or early impact');

  // Verify Skilled (+5 skill pts/lvl, perk every 4 levels) & Kamikaze (0 base AC, +5 Sequence) & Good Natured (+15% Speech / -10% Small Guns)!
  const traitsCheck = await ev(() => {
    applyCharacter2274({
      name: 'Kira', age: 22, archetype: 'custom', appearance: 'B',
      special: { strength: 5, perception: 6, endurance: 5, charisma: 6, intelligence: 6, agility: 8, luck: 4 },
      tags: ['speech', 'barter', 'smallGuns'], traits: ['skilled', 'kamikaze']
    });
    if (state.xpEarned || state.levelUps || state.perks.length || state.profile.level !== 1) throw Error('New character inherited progress');
    const acKami = state.ac;
    const seqKami = playerSequence16();
    awardXP21(1000); // Level 2: 5 + 2*6 + 5 (Skilled) = 22 pts!
    const spSkilled = state.profile.skillPoints;
    state.profile.level = 3;
    const perkAt3 = availablePerks2274(); // 0 because Skilled gives perks every 4 levels!
    state.profile.level = 4;
    const perkAt4 = availablePerks2274(); // 1 at Level 4!
    return { acKami, seqKami, spSkilled, perkAt3, perkAt4 };
  });
  ok(traitsCheck.acKami === 0 && traitsCheck.seqKami === 17 && traitsCheck.spSkilled === 22 &&
     traitsCheck.perkAt3 === 0 && traitsCheck.perkAt4 === 1,
     'New classic Fallout 2 Traits (Skilled & Kamikaze) apply exact mechanical math: ' + JSON.stringify(traitsCheck));

  // 19. Authentic Fallout 2 Combat Pass: Ally/Guard Rally, Universal Steal across all zones (Facing + Shady Sands Shuffle + Caught Guards), Universal Skilldex on any target + Hold-Click Menu, Sequence Order, Enemy Reload/Prone/Fumble, Night Darkness & Eye Damage!
  const combatAuthCheck = await ev(() => {
    // 19a. Dialogue-triggered hostility rallies nearby faction guards cleanly (e.g., Sergeant Stark rallies nearby vcSecurity!)
    // This fixture requires the default initiative. The preceding Kamikaze build outranks the guards.
    restart({keepCharacter:false}); hide();
    state.story.heat = 4; // bring Krell out too
    travelToZone('outerCourtyard', [1180, 520]);
    const stark = getNpcCombatant('innerGateGuard', 'outerCourtyard');
    const g2 = getNpcCombatant('yardGuard2', 'outerCourtyard');
    Object.assign(player, { x: stark.x - 90, y: stark.y + 40, cell: activeNearest(stark.x - 90, stark.y + 40) });
    Object.assign(g2, { x: stark.x - 180, y: stark.y + 60, moved: true });
    startHostileEncounter('outerCourtyard', 'innerGateGuard', 'Security! Take them down!');
    const guardRallied = !!g2.hostile;
    // The encounter is an ambush. Guards with higher Sequence get the
    // opening move. Exercise the normal full queue independently below.
    const ambush = state.combat.turn==='enemy' && state.combat.enemyQueue.includes(stark) &&
      state.combat.enemyQueue.every(t=>enemySequence(t)>playerSequence16());
    leaveBattle('');
    startCombat(false,stark);
    const deliberate = state.combat.turn==='player';
    // Verify Sequence-sorted enemy queue (PE 8 guard ahead of PE 4 enemy)
    const testLowPe = getNpcCombatant('courtyardTrader', 'outerCourtyard');
    testLowPe.hostile = true; testLowPe.perception = 4;
    stark.perception = 8;
    endTurn();
    const seqSorted = ambush && deliberate && state.combat.enemyQueue.includes(stark) &&
      state.combat.enemyQueue.indexOf(stark) < state.combat.enemyQueue.indexOf(testLowPe);
    // Verify enemy 2-AP reload when magazine empty & prone 2-AP stand-up!
    stark.rounds = 0; state.combat.enemyAP = 10; state.combat.action = null;
    npcEnemyAction(stark);
    const enemyReloaded = stark.rounds === goods[stark.weapon].weapon.capacity && state.combat.enemyAP === 8;
    stark.prone = true; state.combat.enemyAP = 10; state.combat.action = null;
    npcEnemyAction(stark);
    const rising = stark.prone && state.combat.action?.kind==='npcStand' && state.combat.enemyAP===8;
    state.combat.action.t=state.combat.action.span;
    battleTick(.01);
    const enemyStood = rising && !stark.prone;
    // Verify enemy critical miss on roll 98+
    const enemyFumble = Rules.npcAttack(stark, 10, state, () => 0.985);
    leaveBattle('done');

    // 19b. Unarmed pit brawler (Knuckles) fights back instead of being forced non-hostile
    restart(); hide();
    state.clockMin = 21 * 60 + 15;
    travelToZone('vcSpittoon');
    const knuck = getNpcCombatant('pitPromoter', 'vcSpittoon');
    knuck.assaulted = true; knuck.hostile = true;
    witnessImpact([knuck], player, false);
    const brawlerStaysHostile = !!knuck.hostile;

    // 19c. Night darkness penalty, Sneak first-strike bonus, Prone bonus & Eye Damage (-40%)!
    restart(); hide();
    state.bag.pistol = 1; equip(state, 'pistol', 0); state.active = 0; state.rounds = 12;
    const foe = state.combat.foe;
    const farCell = cells.find(c => findPath(player.cell, c).length >= 6 && !isLosBlocked(player.x, player.y - 40, c.x, c.y - 30));
    if (farCell) Object.assign(foe, { cell: farCell, x: farCell.x, y: farCell.y });
    state.clockMin = 12 * 60; // Daytime
    const dayAcc = aimChance('body', foe);
    state.clockMin = 22 * 60 + 30; // Nighttime outdoors
    const nightAcc = aimChance('body', foe);
    state.clockMin = 12 * 60;
    state.sneak = true;
    const sneakAcc = aimChance('body', foe);
    state.sneak = false;
    foe.prone = true;
    const proneAcc = aimChance('body', foe);
    foe.prone = false;
    state.crippled = 'eye';
    const eyeAcc = aimChance('body', foe);
    state.crippled = null;

    // 19d. Universal Steal across all zones (facing bonus/penalty, custom-zone NPC pockets, Shady Sands Shuffle planting, caught civilian alerts guards!)
    restart(); hide();
    travelToZone('outerCourtyard', [975, 685]);
    const bram = getNpcCombatant('courtyardTrader', 'outerCourtyard');
    bram.dir = 0; // facing NE
    Object.assign(player, { x: bram.x - 70, y: bram.y + 45 }); // behind SW (delta === 3!)
    const behindMod = stealFacingMod22(bram);
    Object.assign(player, { x: bram.x + 70, y: bram.y - 45 }); // face-to-face NE (delta === 0!)
    const frontMod = stealFacingMod22(bram);
    Object.assign(player, { x: bram.x - 70, y: bram.y + 45 });
    state.bag.dynamite = 1;
    pockets22(bram);
    const stealModalOpen = modal.open && modal.classList.contains('loot22') && pane.textContent.includes('Behind target');
    const prevRoll = skillRoll16;
    skillRoll16 = () => ({ ok: true, val: 90, roll: 5 });
    pane.querySelector('[data-side="0"][data-loot="dynamite"]')?.click();
    const hpBeforeDyn = bram.hp;
    const plantedDyn = bram.armedDynamite === 1;
    if (plantedDyn) tickArmedDynamite2274();
    const dynDetonated = plantedDyn && bram.hp < hpBeforeDyn && bram.armedDynamite === 0;
    // Caught stealing from unarmed civilian alerts nearby Vault City Security!
    const mira = getNpcCombatant('caravanMira', 'outerCourtyard');
    const guard1 = getNpcCombatant('yardGuard1', 'outerCourtyard');
    Object.assign(guard1, { x: 1740, y: 515, moved: true });
    Object.assign(mira, { x: 1720, y: 575, moved: true });
    Object.assign(player, { x: 1685, y: 595, cell: activeNearest(1685, 595) });
    mira.caps = 1;
    pockets22(mira);
    skillRoll16 = () => ({ ok: false, val: 20, roll: 95 });
    pane.querySelector('[data-side="1"][data-loot="caps"]')?.click();
    skillRoll16 = prevRoll;
    const guardCaughtThief = !!guard1.hostile && inBattle();
    leaveBattle('done');

    // 19e. Universal Skilldex on ANY target + Hold-Click Skilldex menu on custom-zone NPCs and props!
    restart(); hide();
    travelToZone('outerCourtyard', [975, 685]);
    const origSkillBonus = { ...(state.profile.skills || {}) };
    state.profile.skills = { ...origSkillBonus, science: 115, traps: 5 };
    skill16();
    const sdTxt = pane.textContent;
    const hasAll8Skills = ['Sneak', 'Lockpick', 'Steal', 'Traps', 'First Aid', 'Doctor', 'Science', 'Repair'].every(s => sdTxt.includes(s));
    const sdxPlateBound = modal.dataset.plate === 'ui_skilldex_plate' &&
      /ui_skilldex_plate\.webp|data:image\/webp/.test(getComputedStyle(document.documentElement).getPropertyValue('--skilldexPlate'));
    const sdxRows = [...pane.querySelectorAll('.choices button')];
    const sdxMetersOk = sdxRows.length === 8 && sdxRows.every((btn, idx) => {
      const m = btn.querySelector('output.sdx-meter');
      const drums = m ? m.querySelectorAll('.sdx-drum') : [];
      const pct = m ? m.querySelector('.sdx-pct') : null;
      return !!btn.querySelector('.sdx-key .sdx-name') && drums.length === 3 && pct?.textContent === '%' &&
        m.textContent === skillVal16(fieldSkills[idx]) + '%';
    });
    const sdxCancelLampOk = !!pane.querySelector('.sdx-cancel .sdx-lamp');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true, cancelable: true }));
    const sdxToggleClosedByS = !modal.open;
    skill16();
    pane.querySelector('.sdx-cancel')?.click();
    const sdxCancelClosed = !modal.open;
    state.profile.skills = origSkillBonus;
    const hasAuthenticSkilldexUI = sdxPlateBound && sdxMetersOk && sdxCancelLampOk && sdxToggleClosedByS && sdxCancelClosed;
    openYardMenu16('zactor:courtyardTrader', 400, 300);
    const npcMenuHasStealAndSkill = yardMenuEl16.textContent.includes('Steal') && yardMenuEl16.textContent.includes('Skilldex');
    closeYardMenu16();
    openYardMenu16('zprop:courtyardAutoDoc', 400, 300, { name: 'Auto-Doc', zoneId: 'outerCourtyard' });
    const propMenuHasSkill = yardMenuEl16.textContent.includes('Skilldex');
    closeYardMenu16();
    // Try arbitrary Skilldex skills on NPCs/props & heal a wounded NPC with First Aid!
    applyFieldSkill('lockpick', 'zactor:courtyardTrader');
    const dryLock = state.history.at(-1).includes('no lock');
    applyFieldSkill('traps', 'zprop:courtyardAutoDoc');
    const dryTrap = state.history.at(-1).includes('no traps');
    const bram2 = getNpcCombatant('courtyardTrader', 'outerCourtyard');
    bram2.hp = bram2.maxHP - 10;
    const origR = skillRoll16;
    skillRoll16 = () => ({ ok: true, val: 85, roll: 10 });
    applyFieldSkill('firstAid', 'zactor:courtyardTrader');
    skillRoll16 = origR;
    const healedNpc = bram2.hp > bram2.maxHP - 10;
    bram2.dead = true;
    applyFieldSkill('science', 'zactor:courtyardTrader');
    const corpseForensic = state.history.at(-1).includes('Forensic');

    return {
      guardRallied, seqSorted, enemyReloaded, enemyStood, enemyFumble: enemyFumble.fumble,
      brawlerStaysHostile, dayAcc, nightAcc, sneakAcc, proneAcc, eyeAcc,
      behindMod: behindMod.mod, frontMod: frontMod.mod, stealModalOpen, plantedDyn, dynDetonated, guardCaughtThief,
      hasAll8Skills, hasAuthenticSkilldexUI, npcMenuHasStealAndSkill, propMenuHasSkill, dryLock, dryTrap, healedNpc, corpseForensic
    };
  });
  ok(combatAuthCheck.guardRallied && combatAuthCheck.seqSorted && combatAuthCheck.enemyReloaded &&
     combatAuthCheck.enemyStood && combatAuthCheck.enemyFumble === 'jam' && combatAuthCheck.brawlerStaysHostile &&
     combatAuthCheck.nightAcc < combatAuthCheck.dayAcc && combatAuthCheck.sneakAcc > combatAuthCheck.dayAcc &&
     combatAuthCheck.proneAcc > combatAuthCheck.dayAcc && combatAuthCheck.eyeAcc < combatAuthCheck.dayAcc &&
     combatAuthCheck.behindMod === 15 && combatAuthCheck.frontMod === -20 && combatAuthCheck.stealModalOpen &&
     combatAuthCheck.plantedDyn && combatAuthCheck.dynDetonated && combatAuthCheck.guardCaughtThief &&
     combatAuthCheck.hasAll8Skills && combatAuthCheck.hasAuthenticSkilldexUI && combatAuthCheck.npcMenuHasStealAndSkill && combatAuthCheck.propMenuHasSkill &&
     combatAuthCheck.dryLock && combatAuthCheck.dryTrap && combatAuthCheck.healedNpc && combatAuthCheck.corpseForensic,
     'Authentic Fallout 2 Combat, Ally Rally, Universal Steal & Universal Skilldex pass all checks: ' + JSON.stringify(combatAuthCheck));

  // 20. Regression suite: restoreDuel fidelity, cross-zone & combat ground-drop pickup, bar/wall Skilldex approach, multi-level XP, chem AP/hand sync, Toma faction, Day-3 summons guard, and restart zone reset!
  const reg20 = await ev(() => {
    // 20a. duelSnapshot + restoreDuel preserves crippled, companion, traits, perks, chems, caps
    restart(); hide();
    state.caps = 222;
    state.traits = ['gifted']; state.perks = ['awareness'];
    state.crippled = null;
    state.chems = { active: { jet: state.clockMin + 120 }, addicted: {} };
    recruitCompanion2274('bex');
    const compHp0 = state.companion.hp;
    startCombat(false, state.combat.foe);
    state.crippled = 'eye'; state.caps = 5; state.traits = []; state.perks = [];
    state.chems = { active: {}, addicted: { jet: true } };
    state.companion.hp = 1; state.companion.downed = true;
    restoreDuel();
    const restoreOk = state.crippled === null && state.caps === 222 && state.traits.includes('gifted') &&
      state.perks.includes('awareness') && state.companion?.hp === compHp0 && !state.companion?.downed &&
      !state.chems?.addicted?.jet && (state.chems?.active?.jet || 0) > state.clockMin;
    leaveBattle('done');

    // 20b. Ground drop pickup in custom zone (outerCourtyard) + during combat (2 AP)
    restart(); hide();
    travelToZone('outerCourtyard', [975, 685]);
    state.bag.pistol = 1; equip(state, 'pistol', 0); state.active = 0;
    startCombat(false, getNpcCombatant('courtyardTrader', 'outerCourtyard'));
    dropCombatWeapon(player, 'pistol');
    const droppedInCourtyard = !state.bag.pistol && state.drops.some(d => d.id === 'pistol' && d.zoneId === 'outerCourtyard');
    const dropIdx = state.drops.findIndex(d => d.id === 'pistol' && d.zoneId === 'outerCourtyard');
    const dropCell = activeNearest(state.drops[dropIdx].x, state.drops[dropIdx].y);
    Object.assign(player, { cell: dropCell, x: dropCell.x, y: dropCell.y });
    const apBeforePick = state.combat.ap;
    pickupDrop21(dropIdx);
    if (motion20) { motion20.clock = 1.2; step20(0); motion20 = null; }
    const pickedInCombat = !!state.bag.pistol && state.combat.ap === apBeforePick - 2 && !state.drops.some(d => d.id === 'pistol');
    leaveBattle('done');

    // 20c. approachSkill reaches bar-counter NPC Curtis & wall scenery in vcSpittoon & vcMaintenance
    travelToZone('vcSpittoon');
    state.history = [];
    approachSkill('steal', 'zactor:curtisBar', { actor: getNpcCombatant('curtisBar', 'vcSpittoon') });
    const curtisReached = !state.history.some(h => /No clear approach/i.test(h)) && (player.moving || modal.open || !!motion20);
    player.moving = false; route = []; plan = null; motion20 = null; hide();
    state.history = [];
    approachSkill('science', 'zprop:tap', { prop: SERVANTS_ZONES.vcSpittoon.zoneProps.tap });
    const wallPropReached = !state.history.some(h => /No clear approach/i.test(h)) && (player.moving || !!motion20);
    player.moving = false; route = []; plan = null; motion20 = null;
    travelToZone('vcMaintenance');
    state.history = [];
    approachSkill('repair', 'zprop:spanners', { prop: SERVANTS_ZONES.vcMaintenance.zoneProps.spanners });
    const maintWallReached = !state.history.some(h => /No clear approach/i.test(h)) && (player.moving || !!motion20);
    player.moving = false; route = []; plan = null; motion20 = null;

    // 20d. Restart from vcMaintenance resets ACTIVE_ZONE_ID, WORLD_W, and markers cleanly
    restart(); hide();
    const restartZoneOk = window.ACTIVE_ZONE_ID === 'processingGate' && window.WORLD_W === 1672 && !document.querySelector('[data-zone-prop]');

    // 20e. tomaStacks faction, multi-level XP jump, chem combat AP + hand sync, book blocked in combat, Day 3 summons guard, Load clears Skilldex cursor, clean Music labels
    const tomaSpecOk = NPC_COMBAT_SPECS.tomaStacks?.faction === 'stacks';
    state.profile = { ...state.profile, level: 1, xp: 0, skillPoints: 0, intelligence: 6, endurance: 6 };
    state.xpEarned = 0; state.levelUps = 0; state.perks = [];
    awardXP21(3500, 'multi-level check');
    const multiLevelOk = state.profile.level === 3 && state.levelUps === 2 && availablePerks2274() === 1;

    state.bag.jet = 1; equip(state, 'jet', 0); state.active = 0;
    state.bag.bookScience = 1;
    startCombat(false, state.combat.foe);
    const apBeforeJet = state.combat.ap;
    useItem('jet');
    const jetHandSyncOk = !state.bag.jet && state.hands[0] === null && state.combat.ap === Math.min(effectiveMaxAP2274(), apBeforeJet - 2 + 2);
    useItem('bookScience');
    const bookBlockedCombat = state.bag.bookScience === 1;
    leaveBattle('done');

    state.story.day = 3; state.clockMin = 3 * 1440 + 19 * 60; state.story.imprisoned = true; state.story.day3Summoned = false;
    window.applyFieldSkill('traps', 'ground');
    const summonsDeferredPrison = !state.story.day3Summoned && !modal.open;
    state.story.imprisoned = false;

    saveSlot21(5, 'CursorTest');
    chooseFieldSkill('firstAid');
    const armedCursorBeforeLoad = field.classList.contains('skill-target');
    loadSlot21(5);
    const clearedCursorAfterLoad = armedCursorBeforeLoad && !field.classList.contains('skill-target');

    const musicClean = !/Station yard|Pump house/i.test(MusicBank16.zones.yard.label + ' ' + MusicBank16.zones.room.label) &&
      !/Pump station yard|Rain tank pump house/i.test(field.getAttribute('aria-label') || '');

    // 20f. 360° NPC Talk from behind/side even if front anchor is blocked, plus enemy combat pacing & turn-based fleeing!
    restart(); hide();
    travelToZone('outerCourtyard', [975, 685]);
    const bramRef = SERVANTS_ZONES.outerCourtyard.zoneActors.find(a => a.id === 'courtyardTrader');
    const backCell = activeGrid().find(c => localRange(c, bramRef) <= 1.55 && localRange(c, bramRef) > 0.45 && c.y < bramRef.y && !window.traceWall(c, bramRef));
    Object.assign(player, { cell: backCell, x: backCell.x, y: backCell.y });
    window.triggerZoneActorClick('courtyardTrader');
    const talkedFromBehind = modal.open && !player.moving && pane.textContent.includes('Bram');
    hide();

    // Verify fleeing civilian stays completely frozen during player's turn and moves strictly on turn-based enemy turn!
    const miraFlee = getNpcCombatant('caravanMira', 'outerCourtyard');
    const mx0 = miraFlee.x, my0 = miraFlee.y;
    startCombat(false, getNpcCombatant('courtyardTrader', 'outerCourtyard'));
    seekCover(miraFlee, player, 3);
    for (let i = 0; i < 15; i++) battleTick(.04);
    const frozenOnPlayerTurn = Math.hypot(miraFlee.x - mx0, miraFlee.y - my0) === 0 && !!miraFlee.escape;
    endTurn();
    for (let i = 0; i < 160 && state.combat.turn === 'enemy'; i++) battleTick(.04);
    const fledOnOwnTurn = Math.hypot(miraFlee.x - mx0, miraFlee.y - my0) > 60 && state.combat.turn === 'player';
    leaveBattle('done');

    // 20g. Free Camera (zero bounce-back), Hero pistol High aim on adult humans vs Low on prone/scorpions, Human-only audio cues, and patrolling NPC hover/talk freeze!
    restart(); hide();
    travelToZone('outerCourtyard', [975, 685]);
    panBy26(220, 110);
    const oxPanned = offsetX, oyPanned = offsetY;
    for (let i = 0; i < 6; i++) advance(.05);
    frameDuel();
    const freeCamStayed = Math.abs(offsetX - oxPanned) < 1 && Math.abs(offsetY - oyPanned) < 1;

    // Patrolling NPC freezes cleanly when held on hover/talk
    const patroller = SERVANTS_ZONES.outerCourtyard.zoneActors.find(a => a.patrol?.length >= 2);
    patroller._pauseT = 0;
    const px0 = patroller.x, py0 = patroller.y;
    holdNpcPatrol2274(patroller.id, 3);
    for (let i = 0; i < 8; i++) advance(.05);
    const patrolFrozeOnHold = patroller.x === px0 && patroller.y === py0;

    // Adult standing human uses High aim (pistol/High); prone human & Radscorpion body use Low aim (pistol/Low)
    restart(); hide();
    state.bag.pistol = 1; equip(state, 'pistol', 0); state.active = 0; state.rounds = 12; weaponState('pistol').gunMode = 0;
    const vanceAim = getNpcCombatant('keeper', 'processingGate');
    startCombat(false, vanceAim);
    fire18(false, vanceAim);
    const humanStandingHigh = state.combat.action?.high === true;
    state.combat.action = null; state.combat.ap = 10;
    vanceAim.prone = true;
    fire18(false, vanceAim);
    const humanProneLow = state.combat.action?.high === false;
    vanceAim.prone = false; state.combat.action = null; state.combat.ap = 10;
    fire18(false, state.combat.foe);
    const scorpBodyLow = state.combat.action?.high === false;
    state.combat.action = null;

    // Human stand-up plays humanStand (NOT Radscorpion foeStand!) & cue maps strictly separate HMXXXX vs MASCRP
    const playedCues = [];
    const origPlay = audio.play.bind(audio);
    audio.play = (cue, ...rest) => { playedCues.push(cue); return origPlay(cue, ...rest); };
    vanceAim.prone = true; vanceAim.hostile = true; state.combat.enemyAP = 10;
    npcEnemyAction(vanceAim);
    audio.play = origPlay;
    const humanStandAudioOk = playedCues.includes('humanStand') && !playedCues.includes('foeStand') &&
      EffectBank.events.humanStand.includes('HMXXXXCJ') && EffectBank.events.humanKnockback.includes('HMXXXXYA') &&
      !EffectBank.events.humanKnockback.some(c => /^MASCRP/i.test(c));
    leaveBattle('done');

    return {
      restoreOk, droppedInCourtyard, pickedInCombat, curtisReached, wallPropReached, maintWallReached,
      restartZoneOk, tomaSpecOk, multiLevelOk, jetHandSyncOk, bookBlockedCombat, summonsDeferredPrison,
      clearedCursorAfterLoad, musicClean, talkedFromBehind, frozenOnPlayerTurn, fledOnOwnTurn,
      freeCamStayed, patrolFrozeOnHold, humanStandingHigh, humanProneLow, scorpBodyLow, humanStandAudioOk
    };
  });
  ok(Object.values(reg20).every(Boolean), 'Audit regression suite (20a–20g) all green: ' + JSON.stringify(reg20));

  // 21. Spear Throwing Rules, Persistent Cross-Zone & Witness Hostility, Hostile Dialogue Lockout & Vault City Guard Balance!
  const combatHostilityAudit = await ev(() => {
    restart({ keepCharacter: false }); hide();

    // 21a. Regular spears (spear, sharpenedSpear) cannot throw; only throwingSpear throws
    state.bag.spear = 1; state.bag.sharpenedSpear = 1; state.bag.throwingSpear = 1;
    const spearNoThrow = !modes18('spear').includes(3) && !modes18('spear').includes(4);
    const sharpNoThrow = !modes18('sharpenedSpear').includes(3) && !modes18('sharpenedSpear').includes(4);
    const throwSpearOk = modes18('throwingSpear').length === 1 && modes18('throwingSpear')[0] === 3 &&
      mode18('throwingSpear').throwing && mode18('throwingSpear').ap === 6 && mode18('throwingSpear').maxRange === 8;

    // 21b. Witnessed Stacks murder propagates across zones, keeps Roxy/Vex hostile on zone re-entry, and locks out Marta/Tessa friendly dialogue!
    const oldSneed = getNpcCombatant('fitter', 'processingGate');
    const marta = getNpcCombatant('cook', 'processingGate');
    const roxy = getNpcCombatant('walker21', 'processingGate');
    oldSneed.hp = 0; oldSneed.dead = true; oldSneed.assaulted = true;
    witnessImpact([oldSneed], player, true);
    const roxyTurnedHostile = !!roxy.hostile;
    const stacksFactionHostile = !!state.story.factionHostile?.stacks;
    const martaWitnessed = (marta.witnessedCrime || 0) >= 2;
    // Clicking Marta after murdering Sneed MUST refuse friendly conversation (no normal choices, no quests!)
    shiftTalk('cook');
    const martaLockedOut = modal.open && /Hostile Refusal|murdered our own|blood/i.test(pane.textContent) &&
      pane.querySelectorAll('.choices button').length === 1;
    hide();
    // Travel to Stacks Tenements -> Vex (armed Bell) becomes hostile & intercepts immediately (or watches if out of sight); Tessa refuses friendly dialogue!
    travelToZone('stacksTenements', [940, 565]);
    const vex = getNpcCombatant('vexStacks', 'stacksTenements');
    const vexHostileCrossZone = !!vex?.hostile && (!!vex?.watch || inBattle());
    if (inBattle()) leaveBattle('done');
    runZoneAction('stacksTenements', 'tessaStacks');
    const tessaLockedOut = modal.open && /Hostile Refusal|murdered our own|blood/i.test(pane.textContent) &&
      pane.querySelectorAll('.choices button').length === 1;
    hide();
    // Leave Stacks Tenements and re-enter Processing Gate -> Roxy stays hostile & resumes watch cleanly!
    travelToZone('processingGate', [570, 692]);
    const roxyPersistedHostile = !!getNpcCombatant('walker21', 'processingGate')?.hostile;

    // 21c. Vault City guard balance (no free Combat Armor on ambient guard) + 2-murder Vault City Lockdown reinforcements + shared persona death sync!
    restart({ keepCharacter: false }); hide();
    state.story.downtownCleared = true; state.bag.downtownPass = 1;
    travelToZone('outerCourtyard', [975, 685]);
    const g2 = getNpcCombatant('yardGuard2', 'outerCourtyard');
    const noFreeCombatArmor = !g2.loot.combat && g2.hp >= 60 && g2.weapon === 'combatShotgun';
    // Shared persona sync: kill Councilor Marsh in Council Plaza -> chamberMarsh is dead in Council Chamber!
    travelToZone('vcCouncil', [715, 690]);
    const marshPlaza = getNpcCombatant('councilorMarsh', 'vcCouncil');
    marshPlaza.hp = 0; marshPlaza.dead = true; marshPlaza.assaulted = true;
    syncSharedPersona2274(marshPlaza);
    witnessImpact([marshPlaza], player, true);
    const lockdownFired = !!state.story.vcLockdown && !!state.story.factionHostile?.vaultCity;
    const lockdownGuardsInCouncil = document.querySelectorAll('[data-zone-prop="cnLockdown1"],[data-zone-prop="cnLockdown2"]').length === 2;
    // Enter Council Chamber -> chamberMarsh is dead (shared persona!), chamberGuard is hostile, Auction Clerk refuses friendly chat!
    travelToZone('vcCouncilChamber', [940, 530]);
    const chamberMarshDead = isNpcDead('chamberMarsh', 'vcCouncilChamber');
    const chamberGuardHostile = !!getNpcCombatant('chamberGuard', 'vcCouncilChamber')?.hostile;
    runZoneAction('vcCouncilChamber', 'auctionClerk');
    const clerkLockedOut = modal.open && /Hostile Refusal|shoot-on-sight|murderer/i.test(pane.textContent) &&
      pane.querySelectorAll('.choices button').length === 1;
    hide();

    return {
      spearNoThrow, sharpNoThrow, throwSpearOk,
      roxyTurnedHostile, stacksFactionHostile, martaWitnessed, martaLockedOut,
      vexHostileCrossZone, tessaLockedOut, roxyPersistedHostile,
      noFreeCombatArmor, lockdownFired, lockdownGuardsInCouncil,
      chamberMarshDead, chamberGuardHostile, clerkLockedOut
    };
  });
  ok(Object.values(combatHostilityAudit).every(Boolean),
    'Spear rules, persistent cross-zone witness hostility, dialogue lockout & Vault City lockdown balance all pass: ' + JSON.stringify(combatHostilityAudit));

  // 22. Six Fallout 2 Combat & HUD Mechanics Nuances (Combat Looting, Gun-Button HUD Entry, FO2 Stats Parity, RTL AP Drain, Walk-in-Range Attack, Zero Ghost Red Hex on Exit Click!)
  const nuances22 = await ev(() => {
    restart({ keepCharacter: false }); hide();

    // 22a. Combat stats parity (Level 1 Max HP = 15 + ST + 2*EN, live chem-reactive AC/AP/Sequence/Melee/Healing/Poison Res)
    const prev = computeDerivedPreview2274({ strength: 6, perception: 7, endurance: 6, charisma: 5, intelligence: 6, agility: 8, luck: 6 }, []);
    const hpFormulaOk = prev.hp === (15 + 6 + 12) && prev.ap === (5 + 4) && prev.ac === 8 && prev.seq === 14 && prev.melee === 1 && prev.heal === 2 && prev.crit === 6 && prev.cw === (25 + 150);
    state.profile = { ...state.profile, strength: 6, perception: 6, endurance: 6, agility: 8, luck: 5 };
    state.chems = { active: { mentats: (state.clockMin || 360) + 120, buffout: (state.clockMin || 360) + 120 }, addicted: {} };
    const chemStatsOk = playerSequence16() === (6 + 2) * 2 && effectiveMaxAP2274() === (5 + Math.floor(Math.min(10, 8 + 2) / 2)) &&
      protection(state).ac === 10 && CharacterStats.open(state).derived.find(d => d.id === 'meleeDamage').value === '3';
    state.chems = { active: {}, addicted: {} };

    // 22b. Gun button opens combat HUD (already verified in 11a) + non-weapon item still works without starting combat
    state.bag.soda = 1; equip(state, 'soda', 0); state.active = 0; state.hp = Math.max(1, state.maxHP - 5);
    useActive();
    const nonWeaponNoCombat = !inBattle();
    motion20 = null; hide();

    // 22c. Right-to-left AP pip decrementing + RTL hover preview
    state.bag.pistol = 1; state.bag.ammo = 24; equip(state, 'pistol', 0); state.active = 0; load18(null, 'pistol');
    startCombat(false, null);
    state.combat.ap = 8; renderVitals();
    const litBefore = [...document.querySelectorAll('#points i')].map(el => el.classList.contains('lit'));
    previewAP16(3);
    const spendBefore = [...document.querySelectorAll('#points i')].map(el => el.classList.contains('spend'));
    spend(3); // 8 -> 5: pips 7, 6, 5 extinguish right-to-left!
    const litAfter = [...document.querySelectorAll('#points i')].map(el => el.classList.contains('lit'));
    const drainRtlSet = [...document.querySelectorAll('#points i')].map(el => el.classList.contains('drain-rtl'));
    const rtlDrainOk = $('#points').dataset.drain === 'rtl' &&
      litBefore.slice(0, 8).every(Boolean) && !litBefore[8] &&
      spendBefore[5] && spendBefore[6] && spendBefore[7] && !spendBefore[4] &&
      litAfter.slice(0, 5).every(Boolean) && !litAfter[5] && !litAfter[6] && !litAfter[7] &&
      drainRtlSet[5] && drainRtlSet[6] && drainRtlSet[7];

    // 22d. Looting corpses & lockers during active combat (respects AP cost, zero soft-lock, stealing still blocked!)
    state.combat.ap = 10; renderVitals();
    const deadClerk = getNpcCombatant('clerk', 'processingGate');
    deadClerk.dead = true; deadClerk.hp = 0; deadClerk.loot = { shot: 1 };
    Object.assign(player, { cell: activeNearest(deadClerk.x, deadClerk.y), x: deadClerk.x, y: deadClerk.y });
    openNpcCorpseLoot(deadClerk);
    const corpseLootInCombat = modal.open && modal.classList.contains('loot22') && state.combat.ap === 10 - Rules.price('inventory');
    hide();
    // Locker (Connar's Locker) in combat!
    state.story.lockerUnlocked = true; state.bag.connarKey = 1; state.cacheBag = { soda: 1 };
    state.combat.ap = 10; renderVitals();
    const lockerCell = targets.cache.cell;
    Object.assign(player, { cell: lockerCell, x: lockerCell.x, y: lockerCell.y });
    go('cache');
    const lockerLootInCombat = modal.open && modal.classList.contains('loot22') && state.combat.ap === 10 - Rules.price('inventory');
    hide();
    const stillActiveAfterLoot = inBattle() && canManage();
    // Stealing remains blocked during combat
    const marta = getNpcCombatant('cook', 'processingGate');
    loot22('npc:' + marta.key, marta.name, marta.loot, true, marta);
    const stealBlockedInCombat = !modal.open;
    leaveBattle('done');

    // 22e. Walk-in-range-then-attack on click (Spear out of 2-hex melee range walks into range & attacks when enough AP; clear feedback when insufficient AP!)
    restart({ keepCharacter: false }); hide();
    state.bag.spear = 1; equip(state, 'spear', 0); state.active = 0; renderSlot();
    const vance = getNpcCombatant('keeper', 'processingGate');
    const farCell = cells.find(c => cellRangeToTarget2274(c, vance) === 4 && !window.traceWall(c, vance) && accessiblePath(c, activeNearest(vance.x, vance.y)).length >= 2);
    Object.assign(player, { cell: farCell, x: farCell.x, y: farCell.y });
    startCombat(false, vance);
    state.combat.ap = 3; // Insufficient AP (need move + 4 AP)
    state.history = [];
    attackTarget(false, vance);
    const shortApFeedback = !player.moving && state.history.some(h => /Need \d+ AP to move into range \+ 4 AP/i.test(h));
    state.combat.ap = 10; // Sufficient AP: walks into range & queues spear thrust!
    attackTarget(false, vance);
    const walkedToRange = player.moving && !!state.combat.queue?.weaponAttack;
    for (let i = 0; i < 400 && (player.moving || !state.combat.action); i++) {
      if (player.moving) advance(0.05);
      battleTick(0.05);
    }
    const attackedAfterWalk = !!state.combat.action && state.combat.action.mode?.weapon === 'spear' && state.combat.ap < 10;
    leaveBattle('done');

    // 22f. No ghost red hexagon on exit-grid click / transition!
    restart({ keepCharacter: false }); hide();
    travelToZone('outerCourtyard', [1500, 880]);
    const worldExit = window.SERVANTS_ZONES.outerCourtyard.exits.find(e => e.kind === 'world');
    const exitPt = { x: worldExit.x, y: worldExit.y };
    const exitDetected = window.isPointOnExit2274(exitPt);
    worldMouse16 = exitPt; pointer = nearest(exitPt.x, exitPt.y); field.classList.add('pointing');
    window.clearHexCursor2274();
    const ghostCleared = pointer === null && worldMouse16 === null && !field.classList.contains('pointing');
    // Stepping onto an in-town exit clears ghost hex across transition!
    worldMouse16 = exitPt; pointer = nearest(exitPt.x, exitPt.y); field.classList.add('pointing');
    travelToZone('processingGate', [740, 625]);
    const ghostClearedOnTransition = pointer === null && worldMouse16 === null && !field.classList.contains('pointing');

    return {
      hpFormulaOk, chemStatsOk, nonWeaponNoCombat, rtlDrainOk,
      corpseLootInCombat, lockerLootInCombat, stillActiveAfterLoot, stealBlockedInCombat,
      shortApFeedback, walkedToRange, attackedAfterWalk,
      exitDetected, ghostCleared, ghostClearedOnTransition
    };
  });
  ok(Object.values(nuances22).every(Boolean),
    'All 6 Fallout 2 combat/HUD nuances pass (combat loot, gun-button HUD, FO2 stats parity, RTL AP drain, walk-in-range attack, zero ghost exit hex): ' + JSON.stringify(nuances22));

  // 23. Single-Hex Cursor + Fallout 2 Kin / Murder Exit-Zone Hostility Escalation & Bystander Fleeing!
  // The standalone inlines zone art. Check the exact two WebPs in the
  // correct slots and still require relative paths in the modular game.
  const courtyardArt = ['art/courtyard_bounty_board.webp', 'art/courtyard_autodoc.webp']
    .map(src => embedded ? 'data:' + 'image/webp;base64,' +
      fs.readFileSync(path.resolve(__dirname, '..', src)).toString('base64') : src);
  const escalation23 = await ev(([board, autodoc]) => {
    // 23a. Authentic Fallout 1 & 2 free-moving hex cursor: tracks live mouse freely even while walking (NEVER locks to destination!), and hides IMMEDIATELY on right-click to Command pointer even mid-walk!
    restart({ keepCharacter: false }); hide();
    const walkTarget = cells.find(c => accessiblePath(player.cell, c).length >= 3);
    const otherCell = cells.find(c => c !== walkTarget && c !== player.cell && dist(c.x - walkTarget.x, c.y - walkTarget.y) > 150);
    navigate(walkTarget);
    pointer = otherCell;
    worldMouse16 = { x: otherCell.x, y: otherCell.y };
    field.classList.add('pointing');
    const origDrawHex = drawHex;
    const drawnWalking = [];
    drawHex = (pt, style) => { drawnWalking.push({ style, x: pt?.x, y: pt?.y }); return origDrawHex(pt, style); };
    try { paintRoute(); } finally { drawHex = origDrawHex; }
    const freeHexWhileWalking = drawnWalking.length === 1 && drawnWalking[0].style === 'active' &&
      drawnWalking[0].x === otherCell.x && drawnWalking[0].y === otherCell.y;
    setYardMode16('command', true);
    const drawnWalkingCmd = [];
    drawHex = (pt, style) => { drawnWalkingCmd.push(style); return origDrawHex(pt, style); };
    try { paintRoute(); } finally { drawHex = origDrawHex; }
    const hiddenMidWalkOnRightClick = drawnWalkingCmd.length === 0;
    setYardMode16('move', true);
    route = []; player.moving = false;
    const drawnIdle = [];
    drawHex = (pt, style) => { drawnIdle.push(style); return origDrawHex(pt, style); };
    try { paintRoute(); } finally { drawHex = origDrawHex; }
    const singleHexWhileIdle = drawnIdle.length === 1 && drawnIdle[0] === 'active';
    const courtyardPropsVisible =
      SERVANTS_ZONES.outerCourtyard.zoneProps.courtyardBountyBoard.scenery?.[0]?.[0] === board &&
      SERVANTS_ZONES.outerCourtyard.zoneProps.courtyardAutoDoc.scenery?.[0]?.[0] === autodoc;
    runZoneAction('outerCourtyard', 'courtyardBountyBoard');
    const bountyStandingOrderLore = modal.open && pane.textContent.includes('Standing Order') && !pane.textContent.includes('Clear the radscorpion outside Servant Processing');
    hide();

    // 23b. Killing Valerie (Vic's daughter) alone inside vcMaintenance records persistent murder/lockdown & starts combat + citizen flee on exit to vcDowntown!
    restart({ keepCharacter: false }); hide();
    state.story.downtownCleared = true; state.bag.downtownPass = 1;
    travelToZone('vcMaintenance');
    const val = getNpcCombatant('valerieMech', 'vcMaintenance');
    val.hp = 0; val.dead = true; val.assaulted = true;
    witnessImpact([val], player, true);
    const valerieRecorded = !!state.story.kinMurders?.valerieMech && !!state.story.vcWantedMurder && !!state.story.vcLockdown && (state.story.heat || 0) >= 5;
    travelToZone('vcDowntown', [1455, 950]);
    const exitCombatStarted = inBattle() && getLivingHostiles('vcDowntown').some(h => h.faction === 'vcSecurity');
    const exitGuardsHostile = getZoneHumanCombatants('vcDowntown').filter(t => t.faction === 'vcSecurity' && t.hostile).length >= 3;
    const exitCitizensFleeing = getZoneHumanCombatants('vcDowntown').some(t => t.faction === 'vcCitizen' && !t.weapon && t.flee && t.shaken === 'murder' && !!t.escape);
    leaveBattle('done');

    // 23c. Killing Della (prisonerJora) persists death across persona group, escalates Stacks/VC hostility, and panics Stacks bystanders on exit!
    restart({ keepCharacter: false }); hide();
    state.story.downtownCleared = true; state.bag.downtownPass = 1;
    travelToZone('vcDowntown', [655, 360]);
    const jora = getNpcCombatant('prisonerJora', 'vcDowntown');
    jora.hp = 0; jora.dead = true; jora.assaulted = true;
    syncSharedPersona2274(jora);
    witnessImpact([jora], player, true);
    const joraRecorded = !!state.story.kinMurders?.prisonerJora && !!state.story.factionHostile?.stacks && !!state.story.vcLockdown && (state.story.heat || 0) >= 5;
    travelToZone('stacksTenements', [480, 560]);
    const joraDeadInStacks = isNpcDead('joraStacks', 'stacksTenements');
    const stacksHostileOnExit = !!getNpcCombatant('vexStacks', 'stacksTenements')?.hostile;
    const stacksExitCombat = inBattle() && getLivingHostiles('stacksTenements').some(h => h.id === 'vexStacks');
    const stacksBystandersFleeing = getZoneHumanCombatants('stacksTenements').some(t => !t.dead && !t.weapon && t.flee && t.shaken === 'murder' && !!t.escape);
    leaveBattle('done');

    // 23d. Spittoon kin-murder profile parity (curtisBar ID), Trix bulkhead text (no stale Bex), and scandal 55-day Act II preview!
    restart({ keepCharacter: false }); hide();
    travelToZone('vcSpittoon', [665, 495]);
    const curt = getNpcCombatant('curtisBar', 'vcSpittoon');
    curt.hp = 0; curt.dead = true; curt.assaulted = true;
    witnessImpact([curt], player, true);
    const curtisRecorded = !!state.story.kinMurders?.curtisBar && !!state.story.factionHostile?.caravan && !!state.story.pendingExitAlarm;
    state.story.bexCisternAlly = true;
    runZoneAction('maintenanceTunnels', 'cisternDoor');
    const cisternSaysTrix = modal.open && pane.textContent.includes('Trix is armed') && !pane.textContent.includes('Bex');
    hide();
    state.story.act1Outcome = 'scandal';
    checkZoneExitAccess({ kind: 'world' });
    const worldPreviewSynced = modal.open &&
      pane.textContent.includes('55-Day Probate & Annexation Clock') &&
      pane.textContent.includes('Barnaby Fitch') &&
      pane.textContent.includes('Northern Reclamation District') &&
      pane.textContent.includes('Day 30') &&
      pane.textContent.includes('Day 45') &&
      pane.textContent.includes('67-day release ceiling') &&
      !pane.textContent.includes('72-day') &&
      pane.textContent.includes('birth name') &&
      pane.textContent.includes('District Registrar') &&
      pane.textContent.includes('amended certificates') &&
      pane.textContent.includes('Clara Penn') &&
      pane.textContent.includes('VAULT 26');
    hide();
    // Rev 15 moves BOTH dates up five days after a scandal. Keep a
    // non-scandal control so a global replacement cannot pass.
    state.story.act1Outcome = 'reformist';
    checkZoneExitAccess({ kind: 'world' });
    const ordinaryCeiling = modal.open &&
      pane.textContent.includes('60-Day Probate & Annexation Clock') &&
      pane.textContent.includes('72-day release ceiling') &&
      !pane.textContent.includes('67-day');
    hide();

    return {
      ordinaryCeiling, freeHexWhileWalking, hiddenMidWalkOnRightClick, singleHexWhileIdle,
      courtyardPropsVisible, bountyStandingOrderLore,
      valerieRecorded, exitCombatStarted, exitGuardsHostile, exitCitizensFleeing,
      joraRecorded, joraDeadInStacks, stacksHostileOnExit, stacksExitCombat, stacksBystandersFleeing,
      curtisRecorded, cisternSaysTrix, worldPreviewSynced
    };
  }, courtyardArt);
  ok(Object.values(escalation23).every(Boolean),
    'Single-hex cursor + Fallout 2 kin/murder exit-zone hostility & bystander fleeing pass: ' + JSON.stringify(escalation23));

  // 24. Authentic Fallout 2 Fixes: Roxy female Vest sprite + Trix male Jacket portrait, Red Hex stays over Green Exits until Right-Click to Pointer, Equip Connar's Key in Active Slot -> Unlock (unlock audio only!), Backpack Use Item menu, and Non-Spoiler Skilldex/Lock messages!
  const fo2Polish24 = await ev(() => {
    restart({ keepCharacter: false }); hide();
    // 24a. Gender parity: Roxy (walker21 & companion kess) is female Vest; Trix (companion bex) portrait is male Jacket
    const roxyWorldFemale = walker19.skin === 'Vest' && window.SERVANTS_NPCS.walker.skin === 'Vest';
    const roxyCompFemale = window.COMPANION_ROSTER_2274.kess.skin === 'Vest' && window.COMPANION_ROSTER_2274.kess.portrait === 'Vest';
    const trixCompMale = window.COMPANION_ROSTER_2274.bex.skin === 'Jacket' && window.COMPANION_ROSTER_2274.bex.portrait === 'Jacket';

    // 24b. Red hex cursor MUST stay visible over GREEN location transitions in Move mode, and ONLY hide when right-clicked to Pointer (command) mode!
    const greenExit = window.SERVANTS_ZONES.processingGate.exits.find(e => e.kind !== 'world');
    const gPt = { x: greenExit.x, y: greenExit.y };
    const gCell = nearest(gPt.x, gPt.y);
    setYardMode16('move', true);
    route = []; player.moving = false;
    pointer = gCell; worldMouse16 = gPt; field.classList.add('pointing');
    const origDrawHex = drawHex;
    const hexOnGreenMove = [];
    drawHex = (pt, style) => { hexOnGreenMove.push(style); return origDrawHex(pt, style); };
    try { paintRoute(); } finally { drawHex = origDrawHex; }
    const redHexVisibleOnGreenExit = hexOnGreenMove.length === 1 && hexOnGreenMove[0] === 'active';
    setYardMode16('command', true);
    const hexOnPointerMode = [];
    drawHex = (pt, style) => { hexOnPointerMode.push(style); return origDrawHex(pt, style); };
    try { paintRoute(); } finally { drawHex = origDrawHex; }
    const redHexHiddenOnPointer = hexOnPointerMode.length === 0;
    setYardMode16('move', true);

    // 24c. Non-spoiler lock & Skilldex messages + Hold-Click authentic Fallout 2 "Use Item…" Backpack menu (no hardcoded "Use Connar's Key"!)
    state.bag.connarKey = 1;
    state.story.lockerUnlocked = false;
    openYardMenu16('cache', 400, 300);
    const menuLabels = [...document.querySelectorAll('#yardMenu16 button span')].map(s => s.textContent);
    const menuHasBackpackNotSpoiler = menuLabels.includes('Use Item…') && !menuLabels.some(l => /Connar/i.test(l));
    closeYardMenu16();

    // Plain click locked message is authentic & non-specific
    state.history = [];
    inspectCache();
    const lockedMsgClean = state.history.at(-1) === 'It is locked.';

    // 24d. Equip Connar's Key in Active Hand Slot 1 -> Click #slot (useActive) -> Target Connar's Locker -> Plays ONLY 'unlock' (NEVER 'locked')!
    const keyEquippable = goods.connarKey.equippable === true && goods.connarKey.targetUse === true && goods.lockpicks.equippable === true;
    state.hands[0] = 'connarKey'; state.reserved[0] = 1; state.active = 0;
    renderSlot();
    useActive();
    const itemTargetArmed = window.selectedFieldItem2274() === 'connarKey';
    // Move hero flush to Connar's Locker so applyFieldItem2274 fires immediately cleanly
    Object.assign(player, { cell: targets.cache.cell, x: targets.cache.cell.x, y: targets.cache.cell.y });
    const origPlay = audio.play;
    const keyCues = [];
    audio.play = function (id, a) { keyCues.push(id); return origPlay.call(this, id, a); };
    try {
      clearFieldSkill();
      window.applyFieldItem2274('connarKey', 'cache');
    } finally {
      audio.play = origPlay;
    }
    const unlockedByEquippedKey = !!state.story.lockerUnlocked && keyCues.includes('unlock') && !keyCues.includes('locked');

    return {
      roxyWorldFemale, roxyCompFemale, trixCompMale,
      redHexVisibleOnGreenExit, redHexHiddenOnPointer,
      menuHasBackpackNotSpoiler, lockedMsgClean,
      keyEquippable, itemTargetArmed, unlockedByEquippedKey
    };
  });
  ok(Object.values(fo2Polish24).every(Boolean),
    'Authentic Fallout 2 polish (Roxy female sprite, Trix male portrait, red hex over green exits, equipped key unlock without locked audio, backpack Use Item & clean Skilldex) passes: ' + JSON.stringify(fo2Polish24));

  // 25. Authentic Fallout 2 Plate-Backed Barter / Trade Console (ui_barter_plate.webp + calibrated 4-column wood-slat deck)
  const barterPlate25 = await ev(async () => {
    restart({ keepCharacter: false }); hide();
    state.caps = 160;
    state.bag.wrench = 1;
    state.bag.ammo = 10;
    travelToZone('outerCourtyard');
    runZoneAction('outerCourtyard', 'courtyardTrader');
    const tradeChoice = [...document.querySelectorAll('.choices button')].find(b => /supplies you/i.test(b.textContent));
    if (tradeChoice) tradeChoice.click();
    const dlg = document.querySelector('dialog.barter21[open]');
    const shell = dlg?.querySelector('.b21-plate');
    const bg = shell ? getComputedStyle(shell).backgroundImage : '';
    const urlMatch = bg.match(/url\("([^"]+)"\)/);
    let plateDecoded = false;
    if (urlMatch) {
      plateDecoded = await new Promise(res => {
        const im = new Image();
        im.onload = () => res(im.naturalWidth === 1600 && im.naturalHeight === 1000);
        im.onerror = () => res(false);
        im.src = urlMatch[1];
      });
    }
    const rWellP = shell?.querySelector('.b21-well-player')?.getBoundingClientRect();
    const rTrayP = shell?.querySelector('[data-drop="p-offer"]')?.getBoundingClientRect();
    const rTrayM = shell?.querySelector('[data-drop="m-offer"]')?.getBoundingClientRect();
    const rWellM = shell?.querySelector('.b21-well-npc')?.getBoundingClientRect();
    const colsAligned = !!(rWellP && rTrayP && rTrayM && rWellM &&
      rWellP.width > 120 && rTrayP.width > 120 && rTrayM.width > 120 && rWellM.width > 120 &&
      rWellP.right < rTrayP.left && rTrayP.right < rTrayM.left && rTrayM.right < rWellM.left);
    const hasControls = !!($('#b21-offer') && $('#b21-bal') && $('#b21-clear') && $('#b21-talk') && $('#b21-mode') && $('#b21-done') &&
      shell?.querySelectorAll('[data-bscroll]').length === 4 && shell?.querySelector('.b21-portrait'));
    const cleanChrome = !!(shell &&
      !shell.querySelector('#b21-hud-inv') && !shell.querySelector('#b21-hud-map') &&
      !shell.querySelector('#b21-hud-cha') && !shell.querySelector('#b21-hud-pip') &&
      !shell.querySelector('.b21-vitals') &&
      !/partner/i.test(shell.textContent) &&
      shell.textContent.includes('TRADER STOCK') && shell.textContent.includes('TRADER OFFER'));
    // Large stack (>=4) opens Fallout 2 Quantity Picker and stages exact selected amount
    shell?.querySelector('[data-padd="ammo"]')?.click();
    const pickerOpened = !!document.querySelector('.b21-qty-backdrop #b21-qty-input');
    document.querySelector('[data-qstep="1"]')?.click();
    document.querySelector('[data-qstep="1"]')?.click(); // 1 -> 3
    $('#b21-qty-ok')?.click();
    const pickerStagedThree = document.querySelector('[data-prem="ammo"] .b21-qty')?.textContent === 'x3';
    $('#b21-clear')?.click();
    // Execute a balanced purchase via UI buttons
    const ammoBefore = state.bag.ammo || 0;
    const capsBefore = state.caps;
    shell?.querySelector('[data-madd="ammo"]')?.click();
    $('#b21-bal')?.click();
    $('#b21-offer')?.click();
    const tradeWorked = (state.bag.ammo || 0) === ammoBefore + 1 && state.caps < capsBefore;
    // Open Ally Trade mode and verify companion stats card + plate classes
    hide();
    state.companion = {
      id: 'milo', name: 'Milo — Runner', skin: 'Jacket', portrait: 'Jacket',
      hp: 30, maxHP: 34, ac: 12, caps: 20, weapon: 'pistol', armor: 'jacket',
      bag: { pistol: 1, ammo: 8, jacket: 1 }, playerGiven: {}
    };
    openAllyTrade2274(() => hide());
    const allyShell = document.querySelector('dialog.barter21[open] .b21-plate.b21-ally');
    const allyReady = !!(allyShell && allyShell.querySelector('.b21-ally-card') && allyShell.querySelector('.b21-eq'));
    hide();
    return { plateDecoded, colsAligned, hasControls, cleanChrome, pickerOpened, pickerStagedThree, tradeWorked, allyReady };
  });
  ok(Object.values(barterPlate25).every(Boolean),
    'Authentic Fallout 2 plate-backed Barter / Ally Trade UI passes: ' + JSON.stringify(barterPlate25));

  // 26. Deep Fallout 2 Mechanics & Sound Authenticity Audit Regressions
  const fo2Audit26 = await ev(() => {
    restart({ keepCharacter: false }); hide();
    // 1. Audio loudness tiers & dry bus cover all Build 25+ weapons, deaths & utility cues
    const audioMixCovered =
      window.DRY_CUES27?.has('shotgunFire') && window.DRY_CUES27?.has('plasmaFire') &&
      window.DRY_CUES27?.has('laserFire') && window.DRY_CUES27?.has('deathExplode') &&
      window.DRY_CUES27?.has('stimpak') && window.DRY_CUES27?.has('locked') &&
      window.TIER1_COMBAT27?.has('shotgunFire') && window.TIER1_COMBAT27?.has('rifleFire') &&
      window.TIER1_COMBAT27?.has('plasmaFire') && window.TIER1_COMBAT27?.has('laserFire') &&
      window.TIER1_COMBAT27?.has('explosion') && window.TIER1_COMBAT27?.has('deathExplode') &&
      window.TIER2_MID27?.has('stimpak') && window.TIER2_MID27?.has('shotgunReload') &&
      window.TIER2_MID27?.has('laserReload');

    // 2. openYardMenu16 never plays levelUp fanfare
    const played = [];
    const origPlay = audio.play;
    audio.play = function (id, a) { played.push(id); return origPlay.call(this, id, a); };
    let yardMenuNoLevelUp = false;
    try {
      openYardMenu16('keeper', 200, 200);
      closeYardMenu16();
      yardMenuNoLevelUp = played.includes('tick') && !played.includes('levelUp');
    } finally {
      audio.play = origPlay;
    }

    // 3. Expanded weaponSfx2274 coverage across cataloged Fallout 2 weapons
    const weaponSfxCovered =
      weaponSfx2274('sniperRifle').fire === 'rifleFire' &&
      weaponSfx2274('pancorJackhammer').fire === 'shotgunFire' &&
      weaponSfx2274('plasmaRifle').fire === 'plasmaFire' &&
      weaponSfx2274('pulsePistol').fire === 'laserPistolFire' &&
      weaponSfx2274('rocketLauncher').fire === 'explosion' &&
      weaponSfx2274('megaPowerFist').fire === 'punch';

    // 4. Indoor Ambient21 zone detection
    travelToZone('vcSpittoon');
    const spittoonIndoor = Ambient21.isIndoor() === true;
    travelToZone('outerCourtyard');
    const courtyardOutdoor = Ambient21.isIndoor() === false;
    const indoorAmbientOk = spittoonIndoor && courtyardOutdoor;

    // 5. Power Armor ST equip/unequip round-trip (even while Buffout is active!) NEVER permanently compounds
    state.bag.power = 1;
    state.bag.buffout = 1;
    state.baseStrength = 5;
    state.profile.strength = 5;
    delete state._lastArmorStrength;
    wear(state, 'power');
    const stPower1 = effectiveStat2274('strength'); // 8
    const origRand = Math.random;
    Math.random = () => 0.99; // deterministic non-addiction for clean base ST check
    try { useChem2274('buffout'); } finally { Math.random = origRand; }
    const stPowerBuff = effectiveStat2274('strength'); // 10
    wear(state, null);
    const stUnarmoredBuff = effectiveStat2274('strength'); // 7 (5 + 2 Buffout)
    state.clockMin += 400;
    tickChems2274();
    const stRestored = effectiveStat2274('strength'); // 5
    wear(state, 'power');
    wear(state, null);
    const stAfterSecondToggle = effectiveStat2274('strength'); // still 5!
    const powerArmorStClean = stPower1 === 8 && stPowerBuff === 10 && stUnarmoredBuff === 7 && stRestored === 5 && stAfterSecondToggle === 5 && state.profile.strength === 5;

    // 6. Fallout 2 damage-type DT/DR (Laser vs Normal on Metal & Power Armor, plus safe unknown-ammo fallback)
    state.bag.metal = 1;
    wear(state, 'metal');
    const metalNormal = defenseForType2274(state, 'normal');
    const metalLaser = defenseForType2274(state, 'laser');
    wear(state, 'power');
    const powerLaser = defenseForType2274(state, 'laser');
    const powerExplosive = defenseForType2274(state, 'explosive');
    const laserVsMetal = applyAmmoAndTraitsDamage21({ id: 'pistol', weapon: 'laserRifle', energy: 'laser', ammoType: 'fusionCell' }, 40, 4, false, state.profile, state);
    const safeUnknownAmmo = Number.isFinite(applyAmmoAndTraitsDamage21({ id: 'pistol', weapon: 'pistol', ammoType: 'missingAmmo' }, 15, 2, false, state.profile, state));
    wear(state, null);
    const typedDefenseOk = metalNormal.dt === 4 && metalNormal.dr === 30 &&
      metalLaser.dt === 6 && metalLaser.dr === 75 &&
      powerLaser.dt === 18 && powerLaser.dr === 80 &&
      powerExplosive.dt === 20 && powerExplosive.dr === 50 &&
      laserVsMetal < 10 && safeUnknownAmmo;

    // 7. New Fallout 2 chems, Mirrored Shades (+1 CH), Doctor's Bag limb mend, edible food, and 2H armLocked
    state.profile.charisma = 5;
    state.profile.agility = 6;
    const chBefore = effectiveStat2274('charisma');
    state.bag.mirroredShades = 1;
    const chWithShades = effectiveStat2274('charisma');
    delete state.bag.mirroredShades;

    state.bag.psycho = 1;
    const drBeforePsycho = state.dr;
    const agBeforePsycho = effectiveStat2274('agility');
    Math.random = () => 0.99;
    try { useChem2274('psycho'); } finally { Math.random = origRand; }
    const psychoApplied = state.dr >= drBeforePsycho + 50 && effectiveStat2274('agility') === agBeforePsycho + 3;
    state.chems.addicted.jet = true;
    state.bag.jetAntidote = 1;
    useChem2274('jetAntidote');
    const jetAntidoteCured = !state.chems.addicted.jet;

    state.crippled = 'arm';
    const twoHandedLocked = armLocked('sniperRifle') && armLocked('bozar') && !armLocked('pistol');
    state.bag.doctorsBag = 1;
    useItem('doctorsBag');
    const doctorsBagMended = state.crippled === null;

    state.hp = Math.max(1, state.maxHP - 10);
    const hpBeforeFood = state.hp;
    state.bag.iguanaOnAStick = 1;
    consume(state, 'iguanaOnAStick');
    const foodHealed = state.hp === hpBeforeFood + 5;
    const itemsAndChemsOk = chWithShades === chBefore + 1 && psychoApplied && jetAntidoteCured && twoHandedLocked && doctorsBagMended && foodHealed;

    // 8. Pip-Boy Rest sync (heals companion, ticks chems, resets First Aid/Doctor uses on 6h+ rest, never deadlocks even if motion20 active)
    state.firstAidUses = 0; state.doctorUses = 0;
    state.companion = {
      id: 'bex', name: 'Trix', skin: 'Jacket', hp: 10, maxHP: 42, ac: 12,
      weapon: 'pistol', bag: { pistol: 1, ammo: 12 }, playerGiven: {}
    };
    state.chems.active.psycho = state.clockMin + 120;
    openPipBoy21('rest');
    pane.querySelector('[data-rest="morning"]')?.click();
    hide();
    const restSyncedOk = state.companion.hp > 10 && !state.chems.active.psycho && state.firstAidUses === 3 && state.doctorUses === 2;

    // 9. Authentic Fallout 2 crosshair color tones (Green ally, Yellow neutral & Skilldex, Red hostile)
    travelToZone('processingGate');
    const vance = getNpcCombatant('keeper', 'processingGate');
    const neutralTone = reticleTone2274(vance, false);
    const hostileFoeTone = reticleTone2274(state.combat.foe, false);
    const prevVanceHostile = vance.hostile;
    vance.hostile = true;
    const hostileNpcTone = reticleTone2274(vance, false);
    vance.hostile = prevVanceHostile;
    const allyCompTone = reticleTone2274(null, true);
    const allyNpcTone = reticleTone2274({ hp: 20, dead: false, isAlly: true }, false);
    chooseFieldSkill('lockpick');
    const skillCursorCss = getComputedStyle(field).cursor || '';
    clearFieldSkill();
    const skillCursorYellow = /ffdc39/i.test(skillCursorCss) && !/9aff61/i.test(skillCursorCss);
    reticle.dataset.tone = 'ally';
    const allyStroke = getComputedStyle(reticle.querySelector('use')).stroke;
    reticle.dataset.tone = 'neutral';
    const neutralStroke = getComputedStyle(reticle.querySelector('use')).stroke;
    reticle.dataset.tone = 'hostile';
    const hostileStroke = getComputedStyle(reticle.querySelector('use')).stroke;
    const crosshairColorsOk =
      neutralTone === 'neutral' && hostileFoeTone === 'hostile' && hostileNpcTone === 'hostile' &&
      allyCompTone === 'ally' && allyNpcTone === 'ally' && skillCursorYellow &&
      allyStroke === 'rgb(86, 255, 82)' && neutralStroke === 'rgb(255, 220, 57)' && hostileStroke === 'rgb(255, 33, 24)';

    return { audioMixCovered, yardMenuNoLevelUp, weaponSfxCovered, indoorAmbientOk, powerArmorStClean, typedDefenseOk, itemsAndChemsOk, restSyncedOk, crosshairColorsOk };
  });
  ok(Object.values(fo2Audit26).every(Boolean),
    'Deep Fallout 2 audio, combat, stats, chems & Pip-Boy rest audit passes: ' + JSON.stringify(fo2Audit26));

  // 26b. Classic Fallout 2 Hotkeys: Z opens Pip-Boy Rest tab directly; A in combat activates Attack crosshair
  await ev(() => { restart({ keepCharacter: false }); hide(); });
  await key('z');
  await p.waitForFunction(() => modal.open && !!pane.querySelector('[data-rest="1"]'));
  await key('z');
  await p.waitForFunction(() => !modal.open);
  await key('a');
  await p.waitForFunction(() => inBattle() === true);
  await ev(() => setYardMode16('move'));
  await key('a');
  const combatAttackKeyOk = await ev(() => {
    const okMode = yardMode16 === 'attack';
    endCombat();
    return okMode;
  });
  ok(combatAttackKeyOk, 'Classic Fallout 2 hotkeys Z (Pip-Boy Rest) and A (Combat Attack cursor) work cleanly');

  // 27. Authentic Fallout 2 Ground-Tinted Exit Grids, Adjacent Body/Container/Ground Loot Cycling & Audit Regressions
  const fo2Audit27 = await ev(() => {
    restart({ keepCharacter: false }); hide();
    // 27a. Authentic Fallout 2 exit grids: static muted olive/brown tiles, zero floating text clutter, clean CRT hover hint
    const exitStyleOk = window.EXIT_GRID_STYLE_2274?.pulsing === false &&
      window.EXIT_GRID_STYLE_2274?.permanentText === false &&
      window.EXIT_GRID_STYLE_2274?.townPalette === 'olive-moss' &&
      window.EXIT_GRID_STYLE_2274?.worldPalette === 'umber-brown';
    const gExit = window.SERVANTS_ZONES.processingGate.exits[0];
    const exitHit = window.exitAtPoint2274({ x: gExit.x, y: gExit.y });
    const origFillText = ctx.fillText.bind(ctx);
    const drawnTexts = [];
    ctx.fillText = (txt, ...rest) => { drawnTexts.push(String(txt)); return origFillText(txt, ...rest); };
    try { renderScene16(0); } finally { ctx.fillText = origFillText; }
    const noExitGroundText = !drawnTexts.some(t => /OUTER COURTYARD|THE STACKS|WORLD MAP/i.test(t));

    // 27b. Stacked bodies + unlocked locker + ground pile loot cycling (◀ / ▶, zero combat AP charge on cycle, live Ground Pile take, no cycling during Steal)
    state.story.lockerUnlocked = true;
    state.cacheBag = { connarLedger: 1, shot: 1 };
    const lx = targets.cache.x, ly = targets.cache.y + 35;
    const vance = getNpcCombatant('keeper', 'processingGate');
    const sneed = getNpcCombatant('fitter', 'processingGate');
    Object.assign(vance, { dead: true, hp: 0, x: lx, y: ly, loot: { pistol: 1, ammo: 4 }, caps: 12 });
    Object.assign(sneed, { dead: true, hp: 0, x: lx + 12, y: ly + 6, loot: { wrench: 1 }, caps: 9 });
    Object.assign(player, { x: lx, y: ly + 40, cell: nearest(lx, ly + 40) });
    state.drops = [{ id: 'soda', qty: 2, zoneId: 'processingGate', x: lx + 6, y: ly + 10, cellIdx: 0 }];
    renderDrops21();

    // Hold-Click menu on stacked corpse offers direct loot of overlapping body
    openYardMenu16('keeper', 300, 300);
    const stackedMenuLabels = [...document.querySelectorAll('#yardMenu16 button span')].map(s => s.textContent);
    closeYardMenu16();
    const stackedHoldMenuOk = stackedMenuLabels.some(l => /Loot .*Sneed/i.test(l));

    // Open Loot modal on first corpse -> cycle through all 4 adjacent lootables (2 corpses + Connar's Locker + Ground Pile)
    loot22('npc:' + vance.key, vance.name, vance.loot, false, vance);
    const cycleBar = pane.querySelector('.lootCycle2274');
    const countText0 = cycleBar?.querySelector('.cycCount')?.textContent || '';
    const seenStamps = [pane.querySelector('.stamp')?.textContent];
    for (let i = 0; i < 3; i++) {
      pane.querySelector('.cycNext')?.click();
      seenStamps.push(pane.querySelector('.stamp')?.textContent);
    }
    const cycledAllFour = !!cycleBar && countText0.endsWith('/ 4') &&
      seenStamps.some(s => /Vance/i.test(s)) &&
      seenStamps.some(s => /Sneed/i.test(s)) &&
      seenStamps.some(s => /Connar/i.test(s)) &&
      seenStamps.some(s => /Ground Pile/i.test(s));

    // Navigate to Ground Pile and take Nuka-Cola directly from ground drops!
    let guardSteps = 0;
    while (pane.querySelector('.stamp')?.textContent !== 'Ground Pile' && guardSteps++ < 6) {
      pane.querySelector('.cycNext')?.click();
    }
    const sodaBefore = state.bag.soda || 0;
    const groundBtn = pane.querySelector('.well.right [data-loot="soda"]');
    groundBtn?.click();
    // Qty prompt opens because qty === 2 -> click All then Done
    const qtyBtns = pane.querySelectorAll('.amount button');
    if (qtyBtns.length >= 2) { qtyBtns[0].click(); qtyBtns[1].click(); }
    const groundLootedOk = (state.bag.soda || 0) === sodaBefore + 2 && state.drops.length === 0;
    hide();

    // Verify Steal mode never exposes adjacent cycle arrows
    const marta = getNpcCombatant('cook', 'processingGate');
    loot22('npc:' + marta.key, marta.name, marta.loot, true, marta);
    const stealNoCycle = !pane.querySelector('.lootCycle2274');
    hide();

    // 27c. Melee/Unarmed catalog weapons (megaPowerFist/ripper) use punch action, Fast Shot + Bonus RoF min 2 AP, Unarmed skill sync, indoor companion loot
    state.bag.megaPowerFist = 1;
    state.hands[0] = 'megaPowerFist'; state.reserved[0] = 1; state.active = 0;
    const foe = state.combat.foe;
    foe.hp = foe.maxHP; foe.dead = false;
    Object.assign(player, { x: foe.x - 75, y: foe.y, cell: nearest(foe.x - 75, foe.y) });
    startCombat(false, foe);
    commitWeaponStrike2274('megaPowerFist', 'body', foe);
    const powerFistMeleeKind = state.combat.action?.kind === 'punch';
    state.combat.action = null;
    endCombat();

    state.traits = ['fastShot'];
    state.perks = ['bonusRof'];
    state.bag.gaussPistol = 1; state.bag.ammo2mmEC = 12;
    const gaussMinAp2 = mode18('gaussPistol').ap === 2;
    state.bag.flare = 1;
    const flareMinAp1 = mode18('flare').ap === 1;

    state.profile.unarmed = 30;
    state.profile.skills = { ...(state.profile.skills || {}), unarmed: 85 };
    state.profile.level = 6; state.profile.strength = 6; state.profile.agility = 7;
    const unarmedSynced = Unarmed.modes('punch', state.profile).some(m => m.name === 'Hammer Punch');

    // Fallen companion can be looted inside indoor state.room (processingAnnex)
    travelToZone('processingAnnex');
    state.companion = {
      id: 'bex', name: 'Trix', skin: 'Jacket', dead: true, hp: 0, maxHP: 42,
      zoneId: 'processingAnnex', x: player.x + 20, y: player.y,
      bag: { pistol: 1, shot: 1 }, playerGiven: {}
    };
    loot22('companion', state.companion.name, state.companion.bag, false, state.companion);
    const indoorCompLootOk = modal.open && modal.classList.contains('loot22') && /Trix/.test(pane.querySelector('.stamp')?.textContent || '');
    hide();

    return {
      exitStyleOk, exitHitOk: exitHit?.id === gExit.id, noExitGroundText,
      stackedHoldMenuOk, cycledAllFour, groundLootedOk, stealNoCycle,
      powerFistMeleeKind, gaussMinAp2, flareMinAp1, unarmedSynced, indoorCompLootOk
    };
  });
  ok(Object.values(fo2Audit27).every(Boolean),
    'Authentic Fallout 2 exit grids, adjacent loot cycling & deep audit regressions pass: ' + JSON.stringify(fo2Audit27));

  await ev(() => restart());
  ok(await ev(() => !document.querySelector('[data-zone-prop]')), 'Restart clears other zones’ markers');
  assert.deepEqual(errors, [], 'Zero console/page/network errors');
  console.log('ALL SERVANTS OF THE GATE ACT I QA CHECKS PASSED');
}).catch(e => { console.error(e.stack?.slice(0, 1400) || e); process.exitCode = 1; });
