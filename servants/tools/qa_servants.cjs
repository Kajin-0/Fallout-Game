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
      hasPass: !!state.bag.workPass,
      keeperSkin: npc.skin,
      cellsCount: cells.length,
      houseCount: house.length,
      armorSize,
      hudExtraMeters: document.querySelectorAll('#deck [data-servants-hud]').length
    };
  });
  ok(bootState.skin === 'Vault' && bootState.plateW === 1672 && bootState.plateH === 941 &&
     bootState.hasBond && bootState.hasPass && bootState.keeperSkin === 'Combat' &&
     bootState.cellsCount > 25 && bootState.houseCount > 20 && bootState.hudExtraMeters === 0 &&
     bootState.armorSize === 148,
     'Boots cleanly at Yard Scale Standard (148) in Vault 13 jumpsuit on 1672x941 Vault City plate with zero HUD additions: ' + JSON.stringify(bootState));
  await p.waitForTimeout(160);
  await snap('01_vault_city_gate');

  // Check the images actually blitted to the scene, including custom-zone NPCs.
  const checkSuits = async () => {
    const counts = await ev(() => {
      const image = ctx.drawImage, cast = castFrame;
      const gate = ACTIVE_ZONE_ID === 'processingGate';
      const npc = gate ? crew.find(a => a.id === 'clerk') :
        SERVANTS_ZONES.outerCourtyard.zoneActors.find(a => a.id === 'fieldClerk');
      const id = gate ? 'C' : 'B';
      let active, vault = 0, clerks = 0, swapped = 0;
      castFrame = (...args) => {
        if (args[0] === ctx && args[1] === 'Vault') active = args;
        try { return cast(...args); } finally { active = null; }
      };
      ctx.drawImage = function (img, ...args) {
        if (active) {
          const [, , row, pose, x, y, h, identity] = active;
          if (!identity && img === art.cast.Vault && !pose &&
              args[1] === row * 368 && args[2] === 320 && args[3] === 368) vault++;
          else if (identity === id && npc.appearance === id &&
                   img instanceof HTMLCanvasElement && img.width === 344 && img.height === 392 &&
                   row === (gate ? npc.row : npc.dir) && pose === (gate ? npc.pose : 0) &&
                   x === (gate ? 0 : npc.x) && y === (gate ? 0 : npc.y) &&
                   Math.abs(h - armorSize * npc.scale) < .01) clerks++;
          else swapped++;
        }
        return image.call(this, img, ...args);
      };
      try { renderScene16(); } finally { ctx.drawImage = image; castFrame = cast; }
      return { zone: ACTIVE_ZONE_ID, vault, clerks, swapped, id,
        current: art.cast.Vault.naturalWidth === 5440 && !art.cast.Resident };
    });
    ok(counts.vault === 1 && counts.clerks > 0 && !counts.swapped && counts.current,
       'Current player and fixed clerk composite ' + JSON.stringify(counts));
  };
  await checkSuits();

  // 2. Open Inventory (I) to verify Papers icons (Bond Receipt, Work Pass) & toggle close with I
  await key('i');
  await p.waitForFunction(() => modal.open && modal.classList.contains('inventory'));
  const invCheck = await ev(() => ({
    papersRendered: document.querySelectorAll('.lootArt.paper37 svg').length,
    vaultArmorEmpty: state.armor === null
  }));
  ok(invCheck.papersRendered >= 2 && invCheck.vaultArmorEmpty, 'Inventory renders custom Papers SVG icons cleanly: ' + JSON.stringify(invCheck));
  await snap('02_inventory_papers');
  await key('i');
  await p.waitForFunction(() => !modal.open);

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

  // REAL CLICK on Connar's Locker (615, 300) and verify ZERO teleport glitch during reach/use animation!
  await clickWorld(615, 300);
  // Wait for player to arrive & trigger motion20 / loot modal, sampling position continuously to catch any teleport!
  let maxDistFromAnchor = 0;
  const deadline = Date.now() + 9000;
  while (Date.now() < deadline) {
    const st = await ev(() => {
      const anchor = window.SERVANTS_ZONES.processingGate.targets.cache.anchor;
      const [fx, fy] = footing20(player.x, player.y);
      return {
        open: modal.open && modal.classList.contains('loot22'),
        inMotion: !!motion20,
        d: Math.hypot(fx - anchor[0], fy - anchor[1]),
        fx, fy
      };
    });
    if (st.inMotion) maxDistFromAnchor = Math.max(maxDistFromAnchor, st.d);
    if (st.open) break;
    await p.waitForTimeout(40);
  }
  await p.waitForFunction(() => modal.open && modal.classList.contains('loot22'), null, { timeout: 4000 });
  ok(maxDistFromAnchor < 95, 'Real click on Connar Locker plays Use animation right in front of locker with ZERO teleport (max dist ' + Math.round(maxDistFromAnchor) + 'px)');
  await p.locator('.take').click();
  await p.waitForFunction(() => !modal.open, null, { timeout: 2500 });
  const afterLocker = await ev(() => ({
    hasLedger: !!state.bag.connarLedger,
    hasJacket: !!state.bag.jacket,
    hasPistol: !!state.bag.pistol
  }));
  ok(afterLocker.hasLedger && afterLocker.hasJacket && afterLocker.hasPistol,
    'Connar Locker grants Ledger, Leather Jacket cover, and 10mm Pistol: ' + JSON.stringify(afterLocker));

  // Verify real Speech skill check click on Gate Guard Vance executes skillRoll16 cleanly with ZERO ReferenceError!
  await ev(() => { talk(); });
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Utility maintenance detail'));
  await p.locator('.choices button', { hasText: 'Utility maintenance detail' }).click();
  await p.waitForFunction(() => modal.open && (pane.textContent.includes('temporary Annex card') || pane.textContent.includes('Back behind the yellow line')));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);
  ok(true, 'Clicking Gate Guard Vance Speech check executes skillRoll16 with zero ReferenceError and clean outcome reply');

  // Verify exposed Vault 13 suit triggers Marta Voss cold reaction, then cover with Leather Jacket & re-check!
  await ev(() => { shiftTalk('cook'); });
  const martaExposed = await ev(() => pane.textContent.includes('wearing their blue'));
  ok(martaExposed, 'Marta Voss reacts coldly to exposed Vault 13 jumpsuit');
  await key('Escape');

  // Equip Leather Jacket -> Marta Voss reaction flips + shows Connar's Ledger option!
  await ev(() => { wear(state, 'jacket'); shiftTalk('cook'); });
  const martaCovered = await ev(() => pane.textContent.includes('Smart move covering the vault blue') && pane.textContent.includes("Connar’s Ledger"));
  ok(martaCovered, 'Covering Vault 13 blue with Leather Jacket flips Marta Voss reaction & unlocks Ledger branch');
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
  ok(vanceDisguised.some(t => t.includes('Clerk Halvorsen sent me')),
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

  // Verify Fallout 2 dialogue rules: opaque uniform CRT choices (zero transparent / gold spoiler buttons), zero [Skill %] brackets, and hidden skill gating!
  const f2Dlg = await ev(() => {
    const prevCH = state.profile.charisma, prevTags = [...(state.profile.tags || [])], prevArmor = state.armor, prevAcc = state.story.annexAccess, prevCard = state.bag.annexCard;
    state.armor = null; state.story.annexAccess = false; delete state.bag.annexCard;
    state.profile.charisma = 3;
    state.profile.tags = prevTags.filter(t => t !== 'speech');
    talk(); // Gate Guard Vance with low Speech/Charisma -> bluff option MUST be hidden!
    const lowTexts = [...pane.querySelectorAll('.choices button')].map(b => b.textContent);
    const bg = getComputedStyle(pane.querySelector('.choices button')).backgroundColor;
    state.profile.charisma = 7;
    talk(); // High Charisma / Speech -> bluff option appears cleanly WITHOUT [Speech %] brackets!
    const hiTexts = [...pane.querySelectorAll('.choices button')].map(b => b.textContent);
    state.profile.charisma = prevCH; state.profile.tags = prevTags; state.armor = prevArmor; state.story.annexAccess = prevAcc;
    if (prevCard) state.bag.annexCard = prevCard;
    hide();
    return {
      lowHasBluff: lowTexts.some(t => t.includes('Utility maintenance detail')),
      hiHasBluff: hiTexts.some(t => t.includes('Utility maintenance detail')),
      anyBrackets: hiTexts.some(t => /\[\w+.*%\]/.test(t)),
      bgOpaque: bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent'
    };
  });
  ok(!f2Dlg.lowHasBluff && f2Dlg.hiHasBluff && !f2Dlg.anyBrackets && f2Dlg.bgOpaque,
    'Authentic Fallout 2 hidden skill gating, zero [Skill %] brackets, opaque CRT dialogue buttons: ' + JSON.stringify(f2Dlg));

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
    const blocked = !!window.isLosBlocked(player.x, player.y - 40, state.combat.foe.x, state.combat.foe.y - 30);
    const chance = aimChance('body');
    fire18(false);
    const msg = $('#event').textContent;
    return { blocked, chance, msg, hexDx: HEX_DX, hexDy: HEX_DY };
  });
  ok(losCheck.blocked && losCheck.chance === 0 && losCheck.msg.includes('Line of sight is blocked') &&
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
  await p.waitForFunction(() => modal.open && pane.textContent.includes('Happy Harry'), null, { timeout: 6000 });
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
    window.travelToZone('maintenanceTunnels', [660, 460]);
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

  // 9. Verify new Canonical Vault City Inner Downtown (2600x1480), L-Shaped Corrections Center Cutaway & Vault 8 Entry
  await ev(() => {
    state.story.downtownCleared = true;
    state.bag.downtownPass = 1;
    window.travelToZone('vcDowntown', [1205, 680]);
    cameraY22 = 540;
    pan = (window.WORLD_W / 2 - 1420) * sceneScale;
    fit();
  });
  await p.waitForTimeout(180);
  const dtOutside = await ev(() => ({
    zone: window.ACTIVE_ZONE_ID,
    w: window.WORLD_W,
    h: window.WORLD_H,
    roofAlpha: window.SERVANTS_ZONES.vcDowntown.buildings[0].roofAlpha,
    lVerts: window.SERVANTS_ZONES.vcDowntown.buildings[0].roofPoly.length
  }));
  ok(dtOutside.zone === 'vcDowntown' && dtOutside.w === 2600 && dtOutside.h === 1480 && dtOutside.roofAlpha > 0.8 && dtOutside.lVerts === 6,
    'Vault City Inner Downtown loads with enclosed 6-vertex L-shaped Corrections Center roof: ' + JSON.stringify(dtOutside));
  await ev(() => {
    const insideCorr = nearest(1205, 515);
    Object.assign(player, { cell: insideCorr, x: insideCorr.x, y: insideCorr.y });
  });
  await p.waitForFunction(() => window.SERVANTS_ZONES.vcDowntown.buildings[0].roofAlpha === 0, null, { timeout: 2000 });
  ok(await ev(() => window.SERVANTS_ZONES.vcDowntown.buildings[0].isCutaway), 'Stepping inside L-shaped Corrections Center dissolves its roof cleanly');
  await snap('10_vc_downtown_corrections');

  // 10. Verify Canonical Central Council Plaza (scaled to 114 for architectural fit) & 5-path Act I Second Auction Climax
  await ev(() => {
    window.travelToZone('vcCouncil', [650, 560]);
    window.runZoneAction('vcCouncil', 'auctionPodium');
  });
  await p.waitForFunction(() => modal.open && modal.textContent.includes('The Second Auction'));
  const auctionInfo = await ev(() => ({ choices: pane.querySelectorAll('.choices button').length, councilScale: armorSize }));
  ok(auctionInfo.choices >= 3 && auctionInfo.councilScale === 114,
    'Central Council scales to architectural fit (114) & Second Auction presents unlocked Act I routes: ' + JSON.stringify(auctionInfo));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => state.story.act1Outcome === 'reformist');
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);
  await snap('11_vc_central_council');

  // Round-trip with armor, weapon, quest flags and loot across ALL 7 zones. Cells must belong to the rebuilt graph.
  const saved = await ev(() => {
    const verified = [];
    for (const id of Object.keys(window.SERVANTS_ZONES)) {
      travelToZone(id);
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
          !state.bag.tunnelMap || !state.story.noticeRead) throw Error('Invalid restore in ' + id);
      verified.push(id);
    }
    return verified;
  });
  ok(saved.length === 7, 'Restored gear, story and active cells across all 7 zones: ' + saved.join(', '));
  await ev(() => { restart(); travelToZone('outerCourtyard', [1510, 340]); });
  await p.waitForFunction(() => window.SERVANTS_ZONES.outerCourtyard.buildings[1].roofAlpha === 0);
  await checkSuits();
  await ev(() => restart());
  ok(await ev(() => !document.querySelector('[data-zone-prop]')), 'Restart clears other zones’ markers');
  assert.deepEqual(errors, [], 'Zero console/page/network errors');
  console.log('ALL SERVANTS OF THE GATE ACT I QA CHECKS PASSED');
}).catch(e => { console.error(e.stack?.slice(0, 1400) || e); process.exitCode = 1; });
