'use strict';
// === Servants of the Gate — Act I Dialogs, Authentic Fallout 2 Skill-Gated Choices, Quests & Story Module ===
// Strictly preserves the Build 37 HUD (ZERO HUD additions) and all Build 37 / R10 mechanics.
// Dialogue rules follow classic Fallout 2 (hidden stat/skill-gated NOption prose + silent roll_vs_skill, zero [Skill XX%] brackets).

window.initServantsModule = function initServantsModule() {
  const Z = window.SERVANTS_ZONES;
  const N = window.SERVANTS_NPCS;
  const ITEMS = window.SERVANTS_ITEMS;

  // 0. Install Large Scrolling Map, Building Roof Cutaway, Exit Grid & Wall LOS Engine
  if (typeof window.installWorldScrollEngine === 'function') window.installWorldScrollEngine();

  // 1. Register new Papers & Access items into `goods` and `weights16` + register inventory art for equipment and quest items
  Object.assign(goods, ITEMS);
  for (const [k, v] of Object.entries(ITEMS)) {
    weights16[k] = v.weight ?? 0;
    if (v.modifiers) AMMO21[k] = {id:k, ...v.modifiers};
    if (v.art) document.documentElement.style.setProperty('--item-' + k, 'url("' + v.art + '")');
  }

  goods.spear.sprite = new Image();
  goods.spear.sprite.src = goods.spear.art;
  const origIcon = icon;
  icon = function (id) {
    if (goods[id]?.art) {
      const item = goods[id];
      const wide = item.kind === 'Ammo' || (item.weapon && (item.kind !== 'Throwing' || item.weapon.spearFlight));
      const cls = wide ? ' gearArt' : ' gearArt propArt';
      return '<span class="lootArt' + cls + '" aria-hidden="true" style="--art:var(--item-'+id+')"></span>';
    }
    return origIcon(id);
  };

  // Inject minimal CSS strictly inside Inventory / Loot item wells for crisp paper icons (ZERO HUD changes)
  const paperStyle = document.createElement('style');
  paperStyle.textContent = `
  .lootArt.gearArt{display:block;aspect-ratio:1.62;background:var(--art) center/contain no-repeat!important}
  .lootArt.gearArt.propArt{aspect-ratio:1}
  .bag16 .inv-pack .lootArt:is(.propArt,.service){width:8.7cqw}
  #deck.hud16 #slot.pistol18 #slotart .lootArt.gearArt{width:100%;height:100%;max-height:100%;aspect-ratio:auto}
  #deck.hud16 #slot.spear #ammoBar32{display:none}
  #deck.hud16 #slot.pistol18.newGear #itemname{font-size:1.18cqw}
  .slide2274{background:#0b110b;border:2px solid #48633e;border-radius:4px;padding:16px 18px;box-shadow:inset 0 0 28px #000c;color:#c7e8b2;font:15px/1.62 Georgia,serif}
  .slide2274-kicker{font:700 11px/1.2 Panel,monospace;letter-spacing:.14em;text-transform:uppercase;color:#d6b25e;margin-bottom:8px;display:flex;justify-content:space-between;border-bottom:1px solid #2b4024;padding-bottom:6px}
  .slide2274-title{font:700 19px/1.25 Panel,sans-serif;color:#eef7d8;margin:2px 0 10px}
  .slide2274-body{margin:0;white-space:pre-line}
  .slide2274-foot{margin-top:12px;padding-top:8px;border-top:1px solid #25381f;font:12px/1.4 Panel,monospace;color:#8bb378}
  #dose20{opacity:0!important;pointer-events:none!important}`;
  document.head.appendChild(paperStyle);

  // 2. Boot and travel use the same grid and solid-wall rules.
  function rebuildZoneCells() {
    const outZ = Z.processingGate;
    const inZ = Z.processingAnnex;

    npc.x = N.keeper.x;
    npc.y = N.keeper.y;
    npc.skin = N.keeper.skin;

    window.rebuildZoneGrid(outZ.id);
    window.rebuildZoneGrid(inZ.id);

    for (const [id, spec] of Object.entries(outZ.targets)) {
      if (targets[id]) {
        Object.assign(targets[id], spec);
        targets[id].cell = nearest(...spec.anchor);
        if (yardProps[id]) Object.assign(yardProps[id], spec, {cell: targets[id].cell});
      }
    }
    for (const [id, spec] of Object.entries(inZ.fittings)) {
      if (fittings[id]) {
        Object.assign(fittings[id], spec);
        fittings[id].cell = indoors(...spec.anchor);
      }
    }

    for (let i = 0; i < crew.length && i < N.stations.length; i++) {
      const def = N.stations[i];
      const t = crew[i];
      Object.assign(t, def, { label: 'Talk to ' + def.name });
      t.cell = nearest(...def.anchor);
      resetWorker(t);
    }

    Object.assign(walker19, {
      skin: N.walker.skin,
      lo: N.walker.lo,
      hi: N.walker.hi,
      feet: N.walker.feet,
      scale: N.walker.scale
    });
    resetWalker19();

    Object.assign(NAMES16, {
      keeper: N.keeper.name,
      cook: 'Marta Kowalski',
      fitter: 'Old Sneed',
      clerk: 'Clerk Lindner',
      walker21: 'Roxy',
      dose: 'Toma (Dying Servant)',
      cache: "Connar's Locker",
      pump: 'Stacks Storm Grate',
      hatch: 'Servant Processing Gate',
      console: 'Checkpoint ID Terminal',
      enemy: 'Perimeter Radscorpion'
    });
  }
  window.syncGateZoneTargets = function syncGateZoneTargets() {
    for (const [id, spec] of Object.entries(Z.processingGate.targets)) {
      if (targets[id]) targets[id].cell = nearest(...spec.anchor);
      if (yardProps[id]) yardProps[id].cell = targets[id].cell;
    }
    for (const t of crew) t.cell = nearest(...t.anchor);
  };

  // 3. Story state, authentic Fallout 2 hidden skill/stat gating & real consequence helpers
  function st() {
    if (!state.story) state.story = structuredClone(window.SERVANTS_START_LOADOUT.story);
    state.story.jammed ||= {};
    state.story.burned ||= {};
    // A v21 save may predate the first-descent flag. Only accept evidence
    // of a visit underground, never the mere possession of a wrench.
    const s = state.story;
    s.cisternDiscovered ??= !!(s.cisternCleared || s.connarLastStandLooted);
    s.ridgeDiscovered ??= !!(s.metHalden || s.haleOutcome || s.relaySilenced);
    s.murderClues ||= {};
    s.booksRead ||= {};
    s.tunnelsDiscovered ??= !!(s.cisternDiscovered || state.bag.tunnelMap || s.tunnelCacheLooted ||
      s.tunnelTrapDisarmed || s.griggsPacified || s.manifoldStatus);
    return state.story;
  }
  function suitExposed() {
    return playerSkin() === 'Vault';
  }
  function hasSkill(id, minVal) {
    const bonus = (id === 'lockpick' || id === 'repair') && typeof toolSkillBonus2274 === 'function' ? toolSkillBonus2274(id) : 0;
    return (skillVal16(id) + bonus) >= minVal;
  }
  function hasStat(code, minVal) {
    const map = { ST: 'strength', PE: 'perception', EN: 'endurance', CH: 'charisma', IN: 'intelligence', AG: 'agility', LK: 'luck' };
    const key = map[code] || code.toLowerCase();
    const perkBonus = (code === 'IN' && typeof perkRank2274 === 'function') ? perkRank2274('smoothTalker') * 2 : 0;
    if (typeof effectiveStat2274 === 'function') {
      return (effectiveStat2274(key, state) + perkBonus) >= minVal;
    }
    const chemBonus = typeof chemMod2274 === 'function' ? chemMod2274(code.toLowerCase()) : 0;
    return ((state?.profile?.[key] ?? 5) + perkBonus + chemBonus) >= minVal;
  }
  function isLowInt() { return !hasStat('IN', 4); }
  function onDayAdvance2274(prevDay, newDay) {
    const s = st();
    state.firstAidUses = 3;
    state.doctorUses = 2;
    if (newDay >= 2 && !s.bramRestockedDay2) {
      s.bramRestockedDay2 = true;
      if (state.merchants?.bram?.bag) {
        state.merchants.bram.bag.ammo = Math.max(4, state.merchants.bram.bag.ammo || 0);
        state.merchants.bram.bag.shot = (state.merchants.bram.bag.shot || 0) + 1;
      }
      update('Day 2 dawns over Vault City: a Redding–Mojave regional caravan rolls into the Outer Courtyard, Bram restocks fresh gear, and grim whispers spread about Citizen Calloway’s probate clerk on Citizen’s Walk.');
    }
    if (newDay >= 2 && !s.audited && !s.act1Outcome && !s.missedRollCallFlagged && !isNpcDead('clerk', 'processingGate')) {
      s.missedRollCallFlagged = true;
      addHeat(1, 'Missed Day 1 roll call — Clerk Lindner flagged collar Lot #09 (+1 Heat). Check in at Intake.');
    }
    if (newDay >= 3 && prevDay < 3) {
      update('Day 3 — Auction Day! Central Council’s bell echoes across Vault City as Lot #09 is called to the block.');
    }
  }
  function checkDay3Summons2274(alreadyDue = false) {
    const s = st();
    if (s.day < 3 || s.act1Outcome || s.day3Summoned || inBattle() || s.imprisoned) return false;
    if (!alreadyDue && (state.clockMin % 1440) < 18 * 60) return false;
    s.day3Summoned = true;
    show('Day 3   /   18:00 — Auction Eve Summons', 'The Central Council Bell Tolls for Lot #09',
      'Bronze chimes carry across every courtyard and alley in Vault City. A Council messenger flags your Vault 13 collar plate: Senior Auction Clerk Swanson is convening Estate Liquidation Lot #09 inside Central Council Chamber right now.',
      [
        ['Report immediately to Central Council Chamber for the Second Auction.', () => {
          s.downtownCleared = true;
          hide();
          if (window.SERVANTS_ZONES.vcCouncil?.gallery) {
            if (window.ACTIVE_ZONE_ID !== 'vcCouncil') window.travelToZone('vcCouncil', window.SERVANTS_ZONES.vcCouncil.galleryArrival);
            update('Report at the podium in the west gallery. The clerk will wait for you.');
          } else window.travelToZone('vcCouncilChamber', [940, 530]);
        }],
        ['Finish my last errand first (+1 Heat for keeping the Council waiting).', () => {
          addHeat(1, 'You keep the Central Council waiting (+1 Heat).');
          hide();
        }]
      ]);
    return true;
  }
  function daysLeftText() {
    const d = st().day || 1;
    return d >= 3 ? 'today' : d === 2 ? 'tomorrow' : 'in three days';
  }
  function daysCountText() {
    const d = st().day || 1;
    return d >= 3 ? 'zero days' : d === 2 ? 'one day' : 'three days';
  }
  function jam(k) { st().jammed[k] = true; }
  function isJammed(k) { return !!st().jammed[k]; }
  function burn(k) { st().burned[k] = true; }
  function isBurned(k) { return !!st().burned[k]; }
  function harmPlayer(dmg, msg) {
    const dealt = Math.max(1, dmg | 0);
    state.hp = Math.max(1, state.hp - dealt);
    try { audio.play('recoil'); } catch { try { audio.play('denied'); } catch {} }
    if (typeof spawnFloat16 === 'function') spawnFloat16(player, '−' + dealt + ' HP', 'dmg');
    if (typeof renderVitals === 'function') renderVitals();
    if (msg) update(msg);
  }
  // Routine booking goes through the relay even if the duty officer
  // can't speak. No healing, witness release, property grant or clean slate.
  function serveBooking() {
    const s = st();
    if (!s.imprisoned || inBattle() || state.ending) return;
    const caption = isLowInt() ? 'I wait. Four hours. Then I go.' : 'Serve the four hours and sign out.';
    show('Vault City Corrections Center', 'Booking slip — Lot #09',
      'Four hours in Cell B. No fee. The clock keeps running, including any deadlines. Release covers you alone. Your pass stays revoked. Collect your own things from the green property locker outside the field.',
      [[caption, () => {
        if (state.story !== s || !s.imprisoned || inBattle() || state.ending) return;
        hide();
        // A late shift can run past midnight with the summons still due.
        const owed = s.day >= 3 && state.clockMin % 1440 >= 18 * 60;
        workMinutes(240);
        s.imprisoned = false;
        s.passRevoked = true;
        s.downtownCleared = false;
        s.correctionsArmoryOpen = true;
        state.correctionsStock ??= {};
        s.cellBDischarge = true;
        // Clear just this warrant. Keep every lesser Heat and crime flag.
        if (s.heat >= 8) addHeat(7 - s.heat);
        window.refreshZoneMarkers?.();
        audio.play('skillOk');
        update('Four hours served. Pick up your property outside Cell B. Your pass is still revoked.');
        checkDay3Summons2274(owed);
      }], ['Keep my place in the cell.', hide]]);
  }
  const waitForBooking = () => [isLowInt() ? 'I can wait? No money?' : 'Wait for processing. Four hours, no charge.', serveBooking];

  function jailPlayerInCorrections(reason) {
    const s = st();
    s.imprisoned = true;
    s.cellBReleased = false;
    s.cellBDischarge = false;
    s.passRevoked = true;
    s.downtownCleared = false;
    delete state.bag.annexCard;
    delete state.bag.downtownPass;
    // Property receipt on arrest, not a free issue of armory weapons.
    state.correctionsStock ??= {};
    for (const k of ['raidLedger', 'notarySeal', 'autoDocMeds', 'pistol', 'smg10', 'huntingRifle', 'combatShotgun', 'pistol223', 'plasmaPistol', 'laserRifle', 'spear']) {
      if (state.bag[k]) {
        state.correctionsStock[k] = (state.correctionsStock[k] || 0) + state.bag[k];
        delete state.bag[k];
      }
    }
    state.hands = [null, null];
    if (typeof renderSlot === 'function') renderSlot();
    hide();
    if (typeof window.travelToZone === 'function') window.travelToZone('vcDowntown', [835, 510], false, escort);
    if (reason) update(reason);
    audio.play('denied');
    show('Vault City Corrections Center   /   Cell B', 'Detained by Vault City Security',
      (reason ? reason + '\n\n' : '') +
      'Security guards strip your weapons and contraband into the Corrections Armory locker and shove you behind the humming yellow force-field of Cell B' +
      (stillInCell() ? ' beside Della.' : '.') +
      ' Your Inner Day Pass has been revoked. Talk to Barkus or check the yellow relay. You can serve four hours without paying.',
      [['Assess Cell B.', hide]]);
  }
  window.isNight2274 = function isNight2274() {
    try {
      const h = formatClock21().hour;
      return h >= 20 || h < 6;
    } catch { return false; }
  };
  function addHeat(n, reason) {
    const s = st();
    const prev = s.heat;
    s.heat = Math.max(0, Math.min(10, s.heat + n));
    if (reason) update(reason);
    if ((prev < 4 && s.heat >= 4) || (prev >= 4 && s.heat < 4)) {
      window.refreshZoneMarkers?.();
      if (typeof renderScene16 === 'function') renderScene16();
    }
  }
  function addSolidarity(group, n) {
    const s = st();
    s.solidarity[group] = (s.solidarity[group] || 0) + n;
    if (typeof addRep2274 === 'function' && n) addRep2274('stacks', Math.sign(n));
  }
  function originLabel(code) {
    return {
      unverified: 'UNVERIFIED',
      voluntary: 'Left the Vault 13 diaspora (New Arroyo) voluntarily; bond seized on the road',
      raided: 'Taken in a Vault City acquisition raid',
      slaver: 'Bought off a Den slaver chain',
      outsideBorn: 'Born outside to Vault 13 / Arroyo exiles',
      expelled: 'Exiled from a Vault 13 / New Arroyo survivor enclave',
      dontRemember: 'Blank memory — only the blue suit remains'
    }[code] || 'UNVERIFIED';
  }

  // 4. Override newLoadout, resetField, initCombat & checkHostileRange
  newLoadout = function () {
    return structuredClone(window.SERVANTS_START_LOADOUT);
  };

  resetField = function () {
    window.resetZoneMarkers();
    window.ACTIVE_ZONE_ID = 'processingGate';
    const z = Z.processingGate;
    if (z.five) { z.activate(); Z.processingAnnex.activate(); }
    if (typeof window.setWorldSize === 'function') window.setWorldSize(z.width, z.height);
    rebuildZoneCells();
    const portrait = field.clientWidth < field.clientHeight;
    const start = nearest(...(portrait ? z.portraitStart : z.start));
    player = { x: start.x, y: start.y, cell: start, dir: 1, row: 1, moving: false, running: false, phase: 0, step: -1 };
    setArea(false);
    const plate = $('#plate');
    if (z.five) window.showDistrictFloor(z);
    else if (plate) { plate.src = z.plate; plate.alt = z.title; }
    const enemyEl = $('#enemy');
    if (enemyEl) enemyEl.hidden = false;
    for (const [id, t] of Object.entries(targets)) {
      if (t.marker) { t.marker.hidden = false; t.marker.style.display = ''; }
    }
    crew.forEach(resetWorker);
    resetWalker19();
    route = []; particles = []; floats16 = []; plan = null; pointer = null;
    pan = portrait ? (836 - (start.x + npc.x) / 2) * sceneScale : 0;
    setSize(window._userScaleOverride || WORLD_ACTOR_HEIGHT);
    hint('');
    syncDose20();
    window.refreshZoneMarkers();
  };

  const origInitCombat = initCombat;
  initCombat = function () {
    origInitCombat();
    const f = state.combat.foe;
    const cell = nearest(...Z.processingGate.foePos);
    f.cell = cell; f.x = cell.x; f.y = cell.y;
  };

  // Perimeter Radscorpion stays passive while you explore Vault City unless provoked or approached closely
  const origCheckHostile = checkHostileRange;
  checkHostileRange = function () {
    if (rats.disturb() || resumeWatch()) return true;
    if (window.ACTIVE_ZONE_ID !== 'processingGate' || inBattle() || !foeAlive() || state.hp <= 0 || state.ending || modal.open) return false;
    const path = findPath(player.cell, state.combat.foe.cell);
    if (!path.length || path.length > (st().foeProvoked ? sneakRange16() : 2)) return false;
    return origCheckHostile();
  };

  const origSetArea = setArea;
  setArea = function (room) {
    origSetArea(room);
    field.setAttribute('aria-label', room ? Z.processingAnnex.title : Z.processingGate.title);
    const plate = $('#plate');
    if (plate) plate.alt = room ? Z.processingAnnex.title : Z.processingGate.title;
  };

  const origCrossDoor = crossDoor;
  const street=()=>!!state.story?.workStreet&&ACTIVE_ZONE_ID==='outerCourtyard';
  const onDuty=()=>state.story?.workStreet?street():ACTIVE_ZONE_ID==='processingGate';
  const courtMap=()=>street()&&st().courtBuildings&&Z.outerCourtyard.mapper;
  const localSite=()=>ACTIVE_ZONE_ID==='vcDowntown'&&Z.vcDowntown.mapper?.inWorkshop?.()
    ? 'vcMaintenance' : courtMap()?.siteAt?.(player.cell);
  function dutyZone(id){
    if(courtMap()&&Z.outerCourtyard.buildingFor(id))return Z.outerCourtyard.buildingFor(id);
    return street()&&['cache','dose','hatch','console','pump'].includes(id)?'processingGate':ACTIVE_ZONE_ID;
  }
  crossDoor = function (room) {
    if (typeof window.travelToZone === 'function') {
      const s = st();
      if(courtMap()){
        if(room)return courtMap().openOffice();
        return confrontVance(s);
      }
      const court=s.workStreet&&Z.outerCourtyard;
      if (!window.travelToZone(room ? 'processingAnnex' : court?'outerCourtyard':'processingGate',
        room ? Z.processingAnnex.start : court?court.workReturn : Z.processingGate.targets.hatch.anchor)) return;
      update(room
        ? 'You slip inside the Servant Processing Annex. The Intake Terminal hums on the left; a hazard floor grate marks the sealed conduit on the right.'
        : s.workStreet?'Back on the street outside the Processing checkpoint.':'Back in the Servant Processing yard. The Stacks tarps snap in the dry wind.');
      if(!room)confrontVance(s);
      return;
    }
    return origCrossDoor(room);
  };
  function confrontVance(s){
      if (s.annexLoudBreak && !s.vanceConfrontedLoud && !isNpcDead('keeper', 'processingGate')) {
        s.vanceConfrontedLoud = true;
        const vChoices = life.buttons('annexNoise',{title:'Vault City Patrol',name:'Vance',skin:'Vault'});
        if (hasSkill('speech', 45) || hasStat('CH', 7)) {
          vChoices.push(['“Rusted conduit bolt sheared off under the floor grate — Lindner logged a maintenance call.”', () => {
            const r = skillRoll16('speech', -5);
            if (r.ok) {
              audio.play('skillOk');
              awardXP21(45, 'talking Gate Guard Vance out of searching your pack');
              speakAs('Vault City Patrol   /   Checkpoint', 'Gate Guard Vance', 'Vault',
                'Hmph. Those Annex floor bolts have been rotting for ten years. Move along before I change my mind.', [['Step past.', hide]]);
            } else {
              addHeat(2, 'Gate Guard Vance snaps his holster open!');
              window.startHostileEncounter('processingGate', 'keeper', 'Drop the pack, Thirteen — you broke into the Annex!');
            }
          }]);
        }
        if (state.caps >= 50) {
          vChoices.push(['“Fifty caps says that sound was a brahmin kicking the fence.”', () => {
            state.caps -= 50;
            audio.play('capClink');
            speakAs('Vault City Patrol   /   Checkpoint', 'Gate Guard Vance', 'Vault',
              'Expensive brahmin. Get out of my sight before Lindner inspects the Annex.', [['Walk away.', hide]]);
          }]);
        }
        vChoices.push(['Open your pack and hand over any Acquisition files.', () => {
          const hadLedger = !!state.bag.raidLedger;
          delete state.bag.raidLedger;
          delete state.bag.annexCard;
          s.annexAccess = false;
          if(courtMap())courtMap().secureOffice();
          if (hadLedger) s.raidLedgerCopied = false;
          addHeat(2, 'Vance revokes your Annex card and confiscates Acquisition paperwork!');
          audio.play('denied');
          speakAs('Vault City Patrol   /   Checkpoint', 'Gate Guard Vance', 'Vault',
            hadLedger
              ? 'An Acquisition Raid Ledger?! Your Annex clearance is revoked, Thirteen. Lucky I don’t haul you straight to Corrections.'
              : 'Nothing stamped Acquisition… still, your Annex card is revoked for breaking gear inside. Get back behind the yellow stripe.',
            [['Step back.', hide]]);
        }]);
        vChoices.push(['“Touch my pack and see what happens, Vance.”', () => {
          window.startHostileEncounter('processingGate', 'keeper', 'Resisting inspection? Put Thirteen down!');
        }, 'bad']);
        speakAs('Vault City Patrol   /   Annex Door', 'Gate Guard Vance', 'Vault',
          'Hold it right there, Thirteen! I heard steel shearing loud enough to rattle my guard booth. Open that pack — right now.', vChoices);
      }
  }
  window.courtStep2274=(from,to)=>{
    const m=courtMap();
    if(!m)return;
    const here=m.siteAt(to),there=m.siteAt(from);
    // A step onto the sill can be reversed. Spend an arrival/exit only
    // on the far side, including at the tavern's second entrance.
    if(m.sills.has(to)){
      if(!m.sills.has(from))m.enteredFrom=there;
      return;
    }
    const source=m.sills.has(from)?m.enteredFrom:there;
    m.enteredFrom=null;
    if(source===here)return;
    if(source)life.event('arrival',source);
    if(here){
      (st().visitedCity??={})[here]=true;
      life.event('arrival','outerCourtyard');
    }
    if(source==='processingAnnex'&&!here){
      if(!m.admitted())m.secureOffice();
      if(st().annexLoudBreak&&!st().vanceConfrontedLoud&&!isNpcDead('keeper','processingGate')){
        route=[];player.moving=false;
        confrontVance(st());
      }
    }
  };

  // 5. Classic Fallout 2 Dialogue & Overhead Bark helpers (consistent human portraits only!)
  function normTalkingHeadText(s) {
    return String(s ?? '')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2026/g, '...')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function stripOuterQuotes(s) {
    const t = String(s ?? '').trim();
    if ((t.startsWith('“') && t.endsWith('”')) || (t.startsWith('"') && t.endsWith('"'))) {
      return t.slice(1, -1).trim();
    }
    return t;
  }
  function matchTalkingHeadLine(thId, thMedia, displayedText, opts) {
    if (!thMedia) return null;
    if (Array.isArray(thMedia.lines)) {
      const raw = normTalkingHeadText(displayedText);
      const unwrapped = normTalkingHeadText(stripOuterQuotes(displayedText));
      if (!unwrapped) return null;
      let suffixMatch = null;
      let containsMatch = null;
      for (const entry of thMedia.lines) {
        if (!entry || typeof entry.text !== 'string') continue;
        const src = entry.voice || entry.src || (entry.file && thMedia.clips?.[entry.file]) || '';
        if (!src) continue;
        const candRaw = normTalkingHeadText(entry.text);
        const cand = normTalkingHeadText(stripOuterQuotes(entry.text));
        if (!cand) continue;
        if (unwrapped === cand || raw === candRaw || unwrapped === candRaw || raw === cand) {
          return { id: entry.id || '', voice: src };
        }
        if (unwrapped.endsWith(cand)) {
          const prefixEnd = unwrapped.length - cand.length;
          if (prefixEnd === 0 || /[\s"'([{—–-]$/.test(unwrapped.slice(0, prefixEnd))) {
            if (!suffixMatch || cand.length > suffixMatch.len) {
              suffixMatch = { id: entry.id || '', voice: src, len: cand.length };
            }
          }
        }
        const idx = unwrapped.indexOf(cand);
        if (idx >= 0) {
          const beforeOk = idx === 0 || /[\s"'([{—–-]$/.test(unwrapped.slice(0, idx));
          const afterPos = idx + cand.length;
          const afterOk = afterPos === unwrapped.length || /^[\s"'\])},.!?;:—–-]/.test(unwrapped.slice(afterPos));
          if (beforeOk && afterOk && (!containsMatch || cand.length > containsMatch.len)) {
            containsMatch = { id: entry.id || '', voice: src, len: cand.length };
          }
        }
      }
      if (suffixMatch) return { id: suffixMatch.id, voice: suffixMatch.voice };
      if (containsMatch) return { id: containsMatch.id, voice: containsMatch.voice };
      return null;
    }
    if (thId === 'halvorsen' && opts?.talkingHeadGreeting && st().chiefServant &&
      typeof displayedText === 'string' && displayedText.includes('Step up to the lectern') && thMedia.voice) {
      return { id: '', voice: thMedia.voice };
    }
    return null;
  }
  window.matchTalkingHeadLine = matchTalkingHeadLine;
  window.speakFieldHead2274 = (heading, title, lines, choices, actor, fieldLine) =>
    speakAs(heading, title, actor.skin, lines, choices, {talkingHead: actor.id, narration:true, actor, fieldLine});


  let conversationActor;
  let activeConv2274 = null;
  let inLocalTalkRoot2274 = false;
  let returningTalk2274 = false;
  let activeZoneAction2274 = null;
  window.onDialogueHide2274 = () => { activeConv2274 = null; };
  function isConvNpcAvailable2274(id, zoneId) {
    const s = st();
    if (!ready || inBattle() || state.ending || s.imprisoned) return false;
    const zoneKey = ['keeper', 'clerk', 'cook', 'fitter', 'walker21'].includes(id) ? 'processingGate' : zoneId;
    if (isNpcDead(id, zoneKey)) return false;
    const ct = state.npcCombat?.[npcKey(zoneKey, id)] || state.npcCombat?.[npcKey(ACTIVE_ZONE_ID, id)];
    if (ct && (ct.dead || ct.hostile || ct.hp <= 0)) return false;
    const zActor = window.SERVANTS_ZONES?.[zoneId]?.zoneActors?.find(a => a.id === id);
    if (zActor?.hiddenWhen?.()) return false;
    if (zActor?.showWhen && !zActor.showWhen()) return false;
    return true;
  }
  function reopenLocalNpc2274(id, zoneId) {
    returningTalk2274 = true;
    try {
      if (id === 'keeper') return talk();
      if (id === 'clerk' || id === 'cook' || id === 'fitter') return shiftTalk(id);
      if (id === 'walker21') return talkWalker21();
      return window.runZoneAction(zoneId, id);
    } finally {
      returningTalk2274 = false;
    }
  }
  function convHasMore2274(conv) {
    if (!conv || !isConvNpcAvailable2274(conv.id, conv.zoneId)) return false;
    if (life.offers(conv.id).length > 0) return true;
    const s = st(), id = conv.id;
    if (s.chiefServant && ['cook', 'fitter', 'walker21', 'deputyRook', 'chamberMarsh'].includes(id)) return false;
    if (id === 'fitter' && s.manifoldStatus === 'sabotaged') return false;
    if (id === 'walker21' && (s.manifoldStatus === 'mapped' || s.manifoldStatus === 'tapped')) return false;
    if (id === 'permitClerk' && s.chemDilemma) return false;
    if (id === 'oldSkeev' && s.skeevDeal === 'cleanPass') return false;
    if (id === 'proconsulExam' && (s.citizenshipAttempted || s.citizenshipPassed)) return false;
    if (id === 'tunnelLurker' && s.griggsPacified) return false;
    if (id === 'haleEnclave' && s.haleOutcome) return false;
    if (id === 'inspectorKrell' && (s.loyaltyTestDone || s.krellCleared)) return false;
    if (id === 'dornBounty' && s.dornResolved) return false;
    if (id === 'drTroy' && s.chemDilemma === 'exposed') return false;
    if (id === 'joraStacks' && state.companion?.id === 'jora') return false;
    if (conv.builtinCount <= 0) return false;
    return true;
  }
  function speakAs(eyebrow, name, portraitSkin, lines, choices, opts = null) {
    let finalChoices = choices;
    if (!inLocalTalkRoot2274 && window.inDialogueReply2274 && activeConv2274 &&
        activeConv2274.name === name && !opts?.forceExit && !opts?.dead && !opts?.fromLife &&
        Array.isArray(choices) && choices.length >= 1 && choices[choices.length - 1][1] === hide &&
        !choices.some(c => typeof c[0] === 'string' && /^“?(Back\.?|Can I ask you something else\??|More\??)”?\s*$/i.test(c[0])) &&
        convHasMore2274(activeConv2274)) {
      const conv = activeConv2274;
      finalChoices = [
        ...choices.slice(0, -1),
        [isLowInt() ? '“More?”' : '“Can I ask you something else?”', () => conv.reopen()],
        choices[choices.length - 1]
      ];
    }
    // Reactions describe the listener's attitude to this reply, never a roll or its outcome.
    const empathy = hasPerk2274('empathy');
    const rxTarget = opts?.actor || (activeConv2274 ? (activeConv2274.zoneId + ':' + activeConv2274.id) : name);
    const replies = finalChoices.map(([label, action, reaction, role]) => {
      const tone = reaction === 'good' || reaction === 'bad' ? reaction : 'neutral';
      const wrapped = (typeof action === 'function' && action !== hide && (tone === 'good' || tone === 'bad') && typeof modNpcReaction2274 === 'function')
        ? () => { modNpcReaction2274(rxTarget, tone === 'good' ? 10 : -15); return action(); }
        : action;
      return [label, wrapped, empathy ? 'empathy-' + tone : '', role];
    });
    const thId = opts?.dead ? '' : (opts?.talkingHead || (['vcCouncil','vcCouncilChamber'].includes(ACTIVE_ZONE_ID) && name === 'Councilor Halvorsen' ? 'halvorsen' : ''));
    const thMedia = thId && window.SERVANTS_TALKING_HEADS?.[thId];
    if (thMedia && thMedia.frame && thMedia.lit) {
      const npcText = opts?.narration ? String(lines ?? '') : '“' + String(lines ?? '') + '”';
      const matched = opts?.fieldLine || matchTalkingHeadLine(thId, thMedia, npcText, opts);
      const voiced = !!(matched && matched.voice);
      const lineId = matched?.id || '';
      show(eyebrow, name, '', replies, '', 'dialogue', null, {thId, thMedia, npcText, voiced, lineId});
      const stage = pane.querySelector('.th-stage');
      const npcBox = stage.querySelector('.th-npc');
      audio.silenceScore(true);
      const vid = stage.querySelector('video[data-th-video]');
      const still = stage.querySelector('img[data-th-still]');
      if (still) still.src = thMedia.lit;
      const idle = thMedia.idle && document.createElement('video');
      if (idle) {
        idle.className = 'th-media';
        idle.dataset.thIdle = '1';
        idle.loop = idle.playsInline = true;
        if (thMedia.idleSound) idle.dataset.thFoley = '1';
        idle.muted = !thMedia.idleSound || !wantSound;
        idle.hidden = true;
        idle.preload = 'auto';
        idle.src = thMedia.idle;
        stage.querySelector('.th-aperture').append(idle);
        const listen = () => {
          if (!stage.isConnected || !modal.open || idle.dataset.thStopped) return;
          idle.play().catch(() => {
            if (idle.muted || !stage.isConnected || !modal.open || idle.dataset.thStopped || (vid && !vid.ended && !vid.error)) return;
            idle.muted = true;
            idle.play().catch(() => {});
          });
        };
        idle.onplaying = () => { if (!vid || vid.ended || vid.error) idle.hidden = false; };
        if (vid) {
          vid.onended = vid.onerror = listen;
          vid.onplay = () => { idle.hidden = true; idle.pause(); idle.currentTime = 0; };
        } else listen();
      }
      if (vid) {
        vid.poster = thMedia.lit;
        vid.src = matched.voice;
        // Advance picture and speech together. Undo part of the recording's
        // 24 kHz to 22.1 kHz slowdown without a second pitch correction.
        if (thId === 'lenora') {
          vid.preservesPitch = false;
          vid.defaultPlaybackRate = vid.playbackRate = 1.05;
        }
        vid.muted = typeof wantSound === 'boolean' ? !wantSound : false;
        const safePlay = () => {
          if (!modal.open || !stage.isConnected || !vid.isConnected || vid.dataset.thStopped) return;
          vid.muted = typeof wantSound === 'boolean' ? !wantSound : false;
          const pr = vid.play();
          if (pr && typeof pr.then === 'function') {
            pr.then(() => {
              if (!modal.open || !stage.isConnected || !vid.isConnected || vid.dataset.thStopped) {
                try { vid.pause(); vid.muted = true; } catch {}
              }
            }).catch(() => {});
          }
        };
        const replay = () => {
          if (!modal.open || !stage.isConnected || !vid.isConnected || vid.dataset.thStopped) return;
          try { vid.pause(); vid.currentTime = 0; } catch {}
          safePlay();
        };
        stage.querySelector('.th-aperture').onclick = () => {
          if (vid.paused || vid.ended) replay();
          else vid.pause();
        };
        stage.querySelector('.th-review').onclick = () => {
          if (typeof wantSound === 'boolean' && wantSound) audio.play('tick');
          npcBox.scrollTop = 0;
          replay();
        };
        safePlay();
      }
      return;
    }
    show(eyebrow, name, '', replies,
      '<div class="talkrow"><div class="radio"><canvas id="speaker" width="400" height="440"></canvas></div><p>' + (opts?.narration ? lines : '“'+lines+'”') + '</p></div>', 'dialogue');
    const pSkin = opts?.narration || cityCast.has(portraitSkin) || ['Enclave', 'Vault', 'Vest', 'Skirt'].includes(portraitSkin) ? portraitSkin : 'LongHairJacket';
    const zoneActor = window.SERVANTS_ZONES[ACTIVE_ZONE_ID]?.zoneActors?.find(a => (a.dialogueName || a.name) === name) ||
      (conversationActor?.zone === ACTIVE_ZONE_ID && conversationActor.actor) ||
      window.SERVANTS_ZONES[ACTIVE_ZONE_ID]?.zoneActors?.find(a => a.name?.split(' (')[0] === name) ||
      window.SERVANTS_ZONES.outerCourtyard.zoneActors.find(a => (a.dialogueName || a.name) === name);
    const stationActor = N.stations.find(a => a.name === name);
    const actor = opts?.actor || (pSkin === 'Vault' ? (stationActor || zoneActor) : (zoneActor || stationActor));
    const ct = opts?.actor || (actor?.id ? (state?.npcCombat?.[npcKey(ACTIVE_ZONE_ID, actor.id)] || state?.npcCombat?.[npcKey('outerCourtyard', actor.id)] || state?.npcCombat?.[npcKey('processingGate', actor.id)]) : null);
    const deadOpts = opts?.dead || ct?.dead || (typeof ct?.hp === 'number' && ct.hp <= 0)
      ? { ...(ct || actor || {}), dead: true, skin: ct?.skin || actor?.skin || pSkin }
      : ct ? { ...ct, skin: ct.skin || actor?.skin || pSkin } : (opts || {});
    speakerPortrait(pSkin, actor?.appearance, deadOpts);
    drawDialogueWorld2274(Number.isFinite(ct?.x) ? ct : actor);
  }
  // Only a local witness remembers an incident. Talking spends the immediate
  // warning, leaving theft, faction standing and quest outcomes intact.
  function localGreeting(id,usual){
    const s=st(), actor=state.npcCombat?.[npcKey(ACTIVE_ZONE_ID,id)];
    if(actor?.shaken){
      const danger=actor.shaken;
      delete actor.shaken;
      return danger==='murder'?'Somebody died out there. Make it quick.':
        danger==='attack'?'I saw what you did. Keep your hands where I can see them.':
        'Is it safe to come out? I heard a fight.';
    }
    if(s.caughtBy?.[id])return 'Keep those hands out of my pockets. What do you want?';
    return usual;
  }
  function barkNpc(zoneId, actorId, lines) {
    const a = window.SERVANTS_ZONES?.[zoneId]?.zoneActors?.find(x => x.id === actorId);
    const list = Array.isArray(lines) ? lines : [lines];
    const idx = (a?._barkIdx ?? 0) % list.length;
    if (a) a._barkIdx = idx + 1;
    const text = localGreeting(actorId,list[idx]);
    audio.play('tick');
    if (a) {
      // A direct question replaces a passing remark. Keep a single
      // caption attached to the moving speaker, including on repeat.
      floats16 = floats16.filter(fl => fl.kind !== 'bark');
      spawnFloat16(state.npcCombat?.[npcKey(zoneId,actorId)] || a, text, 'bark');
      if (floats16.length) floats16.at(-1).span = 4;
    }
    update((a?.name?.split(' (')[0] || actorId) + ': “' + text + '”');
  }

  const life = window.DistrictLife.bind({
    player:()=>state, zone:()=>localSite()||window.ACTIVE_ZONE_ID, stat:k=>effectiveStat2274(k)+(k==='intelligence'?2*perkRank2274('smoothTalker'):0),
    low:isLowInt, trait:k=>hasTrait21(k), skill:k=>skillVal16(k),
    // The sheet validates the entire profile. A partial record must neither
    // stop ordinary dialogue nor let an unknown skill qualify as a novice.
    practice(k) {
      try {
        return CharacterStats.open(state).skills.find(row=>row.id===k)?.value;
      } catch (err) {
        if (err instanceof RangeError) return undefined;
        throw err;
      }
    },
    dead:(id,z)=>isNpcDead(id,z),
    roll:(id,mod)=>skillRoll16(id,mod), close:()=>hide(), sound:id=>audio.play(id),
    cell:addSolidarity, heat:addHeat, work:workMinutes, award:(n,msg)=>awardXP21(n,msg),
    note:message=>update(message), refresh:()=>window.refreshZoneMarkers?.(),
    standing:(f,n)=>addRep2274(f,n), karma:n=>addKarma2274(n),
    consume(id,n) {
      let left = state.bag[id] -= n;
      if (!left) delete state.bag[id];
      for (let i=0; i<2; ++i) if (state.hands[i]===id) {
        const keep = Math.min(left,state.reserved?.[i] || 1);
        if (!keep) state.hands[i]=null;
        if (state.reserved) state.reserved[i]=keep;
        left -= keep;
      }
    },
    say:({name,skin,title,opts},line,options)=>skin
      ? speakAs(title||Z[ACTIVE_ZONE_ID].title,name,skin,line,options,opts)
      : show(title||Z[ACTIVE_ZONE_ID].title,name,line,options,'','dialogue')
  });

  function challenge(key,zone,id,call){
    const c=life.current(),a=getNpcCombatant(id,zone);
    if(a&&!a.dead&&!a.hostile&&!a.assaulted&&a.hp===a.maxHP&&!a.reported)
      (c.book.challenges??={})[key]??=true;
    return window.startHostileEncounter(zone,id,call);
  }

  function finalWarning(key,name,line){
    life.current().book.challenges??={};
    life.current().book.challenges[key]='leaving';
    return speakAs(Z[ACTIVE_ZONE_ID].title,name,'LongHairJacket',line,[['Back away.',hide]]);
  }

  // The live mapper can supply neighbourhood replies. Leave each existing
  // root responsible for eligibility, re-entry, evidence and critical choices.
  function dailyOptions(id,zoneId,title,name,skin){
    if(zoneId==='vcMaintenance'&&ACTIVE_ZONE_ID==='vcDowntown'&&Z.vcDowntown.mapper?.inWorkshop?.())
      zoneId=ACTIVE_ZONE_ID;
    const zone=Z[zoneId];
    if(!zone?.mapper?.everyday||zoneId!==ACTIVE_ZONE_ID)return [];
    return zone.mapper.everyday({
      id,s:state,actor:zone.zoneActors.find(a=>a.id===id),low:isLowInt(),skill:hasSkill,
      stat:hasStat,blue:suitExposed(),minutes:workMinutes,close:hide,consume,soda:goods.soda.heal,
      carry:key=>totalWeight21()+stackWeight(key,1)<=carryWeight21(),
      say:(line,choices)=>speakAs(title,name,skin,line,choices),
      refresh:()=>{renderSlot();renderStatus16();}
    },courtStock);
  }

  function localTalk(id,title,name,skin,lines,options,opts,prepared) {
    const isReturning = !!(returningTalk2274 || (window.inDialogueReply2274 && activeConv2274?.id === id));
    const prevIntro = isReturning && activeConv2274?.id === id ? activeConv2274.lastIntro : null;
    const zoneId = activeZoneAction2274?.id === id ? activeZoneAction2274.zoneId : (localSite() || ACTIVE_ZONE_ID);
    const extra=prepared??dailyOptions(id,zoneId,title,name,skin);
    if(extra.length)options=[...extra,...options];
    const builtinCount = options.filter(c => c[1] !== hide).length;
    const conv = {
      id,
      zoneId,
      name,
      lastIntro: lines,
      builtinCount,
      reopen: () => reopenLocalNpc2274(id, zoneId),
      checkAlive: () => isConvNpcAvailable2274(id, zoneId),
      hasMore: () => convHasMore2274(conv)
    };
    activeConv2274 = conv;
    inLocalTalkRoot2274 = true;
    try {
      life.speak(id,{
        title,name,skin,opts,
        reopen: conv.reopen,
        checkAlive: conv.checkAlive,
        hasMore: conv.hasMore,
        sameIntro: isReturning && prevIntro === lines
      },lines,options,isReturning);
    } finally {
      inLocalTalkRoot2274 = false;
    }
  }
  window.readDistrictDetail = id=>{
    const c=life.current();
    // Some pieces face the street, including the tavern sign. Look still
    // requires the displayed physical marker, even outside its roof.
    const local=courtMap()&&Z.outerCourtyard.zoneProps['see-'+id];
    if(local?.detail===id)c.zone=DistrictDetails.entries.get(id).zone;
    else if(courtMap())c.zone='outerCourtyard';
    return DistrictDetails.inspect(c,id,local);
  };
  window.notifyDistrictLife = (kind,detail)=>{
    life.event(kind,detail);
    if(kind==='arrival')window.Travellers?.witness('arrival');
  };

  // 6. Origin Question Sub-Dialog (sets hidden `origin` flag cleanly — all 6 canon-safe choices)
  function askOriginDialog(askerName, portraitSkin, opener, onDone, opts = null) {
    const pick = (code, reply) => {
      st().origin = code;
      audio.play('skillOk');
      update('Origin recorded: ' + originLabel(code) + '.');
      onDone(code, reply);
    };
    const lowOpts = [
      ['“Me walked out big metal cave! Boots hurt!”', () => pick('voluntary', 'Walked out on your own? Bless your heart, kid — Marta might still believe you.')],
      ['“Loud shiny men grabbed me in the dark!”', () => pick('raided', 'Acquisition patrol grabbed you too, huh? Old Sneed will want to hear that.')],
      ['“Mean chain men traded me for shiny circles!”', () => pick('slaver', 'Den slavers… Vault City just slaps a clean tag on the same rope.')],
      ['“Mommy gave me pretty blue pajamas outside!”', () => pick('outsideBorn', 'Hand-me-down blue from outside. Still makes Citizens twitch.')],
      ['“Big shiny door pushed me out! Mean elders!”', () => pick('expelled', 'Kicked out of a Vault 13 enclave straight into Vault City? Wasteland’s got a dark sense of humor.')],
      ['“Head go bonk. Only remember blue pants.”', () => pick('dontRemember', 'Doesn’t matter what they wrote down, friend. You’re still breathing.')]
    ];
    speakAs('Origin   /   UNVERIFIED File', askerName, portraitSkin, opener, isLowInt() ? lowOpts : [
      ['“I left New Arroyo on my own wearing my family’s Vault 13 suit. Bad road, worse luck.”', () => pick('voluntary', 'Walked out free from New Arroyo and still collared? Citizens won’t believe a word of it — Marta might.')],
      ['“Acquisition patrol hit our camp before dawn.”', () => pick('raided', 'Another raid off the books. Old Sneed will want to hear that.')],
      ['“Slavers hauled me east from the Den and sold the paper.”', () => pick('slaver', 'Den collars always end up stamped neat in Vault City.')],
      ['“Born outside. My parents kept the suit.”', () => pick('outsideBorn', 'Hand-me-down blue. Still makes the guards twitch.')],
      ['“My own people threw me out. Vault 13 bloodline — elders shut the gate behind me.”', () => pick('expelled', 'Exiled by your own Vault 13 elders, then collared by Vault 8. Wasteland’s got a dark sense of humor.')],
      ['“I don’t remember. Just woke up in processing.”', () => pick('dontRemember', 'Doesn’t matter what they wrote down. You’re still breathing.')]
    ], opts);
  }

  // 7. Dying Servant Toma (Stacks Alcove — `dose` hotspot; Day 2+ consequence if ignored!)
  function talkToma() {
    const s = st();
    const tomaSpot = street()?Z.outerCourtyard.zoneProps.dose:targets.dose;
    const help = () => life.buttons('dose',{title:'The Stacks   /   Under the awning',name:'Toma',skin:s.courtBuildings?'Jacket':'LongHairJacket',opts:{actor:tomaSpot}});
    if (s.metToma) {
      if (!s.tomaSaved && s.day > 1) s.tomaDead = true;
      if (s.tomaSaved) {
        return show('Stacks Alcove', 'Empty Shack Awning',
          isNpcDead('tomaStacks','stacksTenements')?'They brought the canvas back from the Stacks. Toma’s boots are under it.':
          s.tomaRecovery?'He’s up. He’s making his way back to the bunks.':
          'Only a folded canvas tarp remains where Toma slumped — he made it safely back to The Stacks cookfire after you stabilized him.',
          [['Step back.', hide]]);
      }
      const retOpts = help();
      retOpts.push(['Step back.', hide]);
      return speakAs('Stacks Alcove', s.tomaDead ? 'Toma (Deceased)' : 'Toma', s.courtBuildings?'Jacket':'LongHairJacket',
        s.tomaDead
          ? 'Toma’s body lies cold beneath the canvas awning. You already pried the brass key and Stimpak from his stiff hand.'
          : 'Toma’s breathing is dangerously shallow beneath the canvas awning. You already took Connar’s brass key and his Stimpak — if you treat him before sundown, you might still pull him through.',
        retOpts, { narration: true, dead: !!s.tomaDead, actor: tomaSpot });
    }
    if (s.day >= 2) {
      s.metToma = true;
      s.tomaDead = true;
      state.tookDose = true;
      state.bag.connarKey = 1;
      state.bag.shot = (state.bag.shot || 0) + 1;
      syncDose20();
      audio.play('pickup');
      awardXP21(20, 'recovering Toma’s brass key');
      return speakAs('Stacks Alcove', 'Toma (Deceased)', s.courtBuildings?'Jacket':'LongHairJacket',
        'You waited too long. Toma died beneath the canvas awning before sunrise, whatever warning he carried gone with him. Curled inside his cold fist are a scarred brass padlock key and one unused Stimpak.',
        [['Take the brass key and Stimpak.', () => { hide(); update('Toma died during the night. You recover a scarred brass key and a Stimpak from his hand.'); }]],
        { narration: true, dead: true, actor: tomaSpot });
    }
    const finishToma = (extraLine) => {
      s.metToma = true;
      state.tookDose = true;
      state.bag.connarKey = 1;
      state.bag.shot = (state.bag.shot || 0) + 1;
      syncDose20();
      audio.play('pickup');
      awardXP21(35, "receiving Connar's key from Toma");
      const tChoices = [
        ['“I won’t waste it.”', () => { hide(); update('Received Connar’s Locker Key and a Stimpak. Unlock Connar’s Locker beside the fence.'); }, 'good']
      ];
      tChoices.push(...help());
      speakAs('The Stacks   /   Dying Servant', 'Toma', s.courtBuildings?'Jacket':'LongHairJacket',
        (extraLine ? extraLine + ' ' : '') + 'Connar’s locker’s along the fence. Take the key — his ledger names all three cells. Take my last stim, too. Won’t save me now.',
        tChoices, { actor: tomaSpot }
      );
    };
    if (s.origin === 'unverified') {
      askOriginDialog('Toma', s.courtBuildings?'Jacket':'LongHairJacket',
        'Keep low. Patrol got me at the fence. How did someone wearing Vault 13 blue end up collared here?',
        (_, reply) => finishToma(reply), { actor: tomaSpot });
    } else {
      finishToma('Thirteen… get low before Vance sees you. Patrol caught me by the wire. I’m not making morning count.');
    }
  }
  collect20 = talkToma;

  const origSyncDose20 = syncDose20;
  syncDose20 = function () {
    origSyncDose20();
    const el = $('#dose20');
    if (el) el.hidden = true;
  };

  const origUseItem = useItem;
  useItem = function (id) {
    if (goods[id]?.chem || goods[id]?.antidoteChem || goods[id]?.jetCure || goods[id]?.radCure) {
      return useChem2274(id);
    }
    if (id === 'doctorsBag' && (hasCrippledLimb2274() || state.poison > 0) && (state.bag[id] || 0) > 0) {
      const fromPack = modal.open && modal.classList.contains('inventory');
      if (inBattle() && !fromPack && !spend(2)) return;
      state.bag[id] -= 1;
      if (!state.bag[id]) delete state.bag[id];
      const curedP = state.poison > 0, curedC = hasCrippledLimb2274();
      state.poison = 0; clearCrippled2274();
      const gain = Math.min(state.maxHP - state.hp, goods[id].heal || 20);
      state.hp += gain;
      audio.play('stimpak');
      spawnFloat16(player, curedC ? 'MENDED' : 'CURED', 'heal');
      renderVitals(); renderSlot(); renderStatus16();
      hide();
      return update("Used Doctor's Bag — " + [curedC && 'crippled limbs splinted', curedP && 'venom purged', gain && ('+' + gain + ' HP')].filter(Boolean).join(', ') + '.');
    }
    if (id === 'geigerCounter') {
      startAudio(); audio.play('tick');
      const rs = typeof radiationStage2274 === 'function' ? radiationStage2274(state) : { rads: state.rads || 0, name: 'Clean', desc: 'Nominal.' };
      const radRes = typeof radResist2274 === 'function' ? radResist2274(state) : Math.min(95, 2 * effectiveStat2274('endurance') + (typeof chemMod2274 === 'function' ? chemMod2274('radRes') : 0));
      const pendingFlush = (state.radFlush || []).reduce((acc, ev) => acc + (ev.amount || 0), 0);
      return show('Electronics   /   Geiger Counter', 'Wattz C-Radz Geiger Counter',
        'The Geiger counter ticks quietly in your palm.\n\n• Absorbed Dose: ' + rs.rads + ' rem (' + rs.name + ')\n• Status: ' + rs.desc +
        (pendingFlush ? '\n• Active RadAway IV: −' + pendingFlush + ' rem flushing over next few hours' : '') +
        '\n• Radiation Resistance: ' + radRes + '%\n• Ambient Reading: Vault City perimeter reads nominal background radiation.',
        [['Put away.', hide]]);
    }
    if (id === 'motionSensor') {
      hide();
      automap16();
      return update('Motion Sensor sweep active — live signatures plotted on Automap (+20% World Map encounter detection while carried).');
    }
    if (id === 'mine' || id === 'dynamite' || id === 'plasticExplosives') {
      return plantTrap2274(id);
    }
    if (goods[id]?.skillBook) {
      if (inBattle()) return warn('Cannot read a skill book during combat.');
      if ((state.bag[id] || 0) <= 0) return;
      const { skill, label } = goods[id].skillBook;
      const cur = skillVal16(skill);
      // Authentic Fallout 2 skill book formula: floor((100 - cur) / 10), min 1, capped at 91%, ×1.5 with Comprehension, 1 hour read time
      if (cur >= 91) {
        audio.play('denied');
        hide();
        return update('You learn nothing new from ' + goods[id].name + ' (' + label + ' is already ' + cur + '%).');
      }
      const fromPack = modal.open && modal.classList.contains('inventory');
      if (!fromPack && state.hands[state.active] === id) deduct16(state, id, state.active);
      let baseGain = Math.max(1, Math.floor((100 - cur) / 10));
      const hasComp = typeof hasPerk2274 === 'function' && hasPerk2274('comprehension', state);
      if (hasComp) baseGain = Math.max(1, Math.round(baseGain * 1.5));
      const nextVal = Math.min(91, cur + baseGain);
      const gain = nextVal - cur;
      state.profile ||= { level: 5, strength: 5, agility: 10, unarmed: 75 };
      state.profile.skills = { ...(state.profile.skills || {}), [skill]: nextVal };
      state.bag[id] -= 1;
      if (!state.bag[id]) delete state.bag[id];
      for (let i = 0; i < 2; i++) {
        if (state.hands[i] === id) {
          const avail = state.bag[id] || 0;
          if (avail <= 0) { state.hands[i] = null; if (state.reserved) state.reserved[i] = 0; }
          else if (state.reserved) state.reserved[i] = Math.min(state.reserved[i] || 1, avail);
        }
      }
      const s = st();
      s.booksRead ||= {};
      s.booksRead[id] = (s.booksRead[id] || 0) + 1;
      advanceClock21(60);
      if (typeof tickChems2274 === 'function') tickChems2274();
      audio.play('skillOk');
      awardXP21(25, 'studying ' + goods[id].name);
      hide();
      renderSlot();
      return update('Spent 1 hour studying ' + goods[id].name + ': ' + label + ' permanently raised +' + gain + '% (' + cur + '% → ' + nextVal + '%)' + (hasComp ? ' [Comprehension]' : '') + '.');
    }
    if (goods[id]?.transcript) {
      startAudio(); audio.play('ui');
      return show('Document   /   Vault City', goods[id].name, '', [['Put away.', hide]],
        '<div class="tube" style="white-space:pre-line;line-height:1.55">' + goods[id].transcript + '</div>');
    }
    if (goods[id]?.kind === 'Papers') {
      startAudio(); audio.play('ui');
      return show('Papers   /   Vault City', goods[id].name, goods[id].description, [['Put away.', hide]]);
    }
    if (id === 'connarKey') {
      hide();
      if (onDuty()) return window.useCacheKey2274();
      return show('Access   /   Vault City', goods[id].name, goods[id].description + (st().workStreet?' Follow the Courtyard fence from the wash to Connar’s Locker.':' Return to the Servant Processing Gate yard to unlock Connar’s Locker.'), [['Put away.', hide]]);
    }
    if (id === 'annexCard') {
      hide();
      if (street()) return window.triggerZonePropClick('hatch');
      if (onDuty()) return go('hatch');
      return show('Access   /   Vault City', goods[id].name, goods[id].description + (st().workStreet?' Use this around the corner from the Courtyard Processing counter.':' Use this at the VC 08 blast doors in the Servant Processing yard.'), [['Put away.', hide]]);
    }
    if (id === 'cellKey') {
      hide();
      if (window.ACTIVE_ZONE_ID === 'vcDowntown') return window.runZoneAction('vcDowntown', 'forceFieldEmitter');
      return show('Access   /   Corrections', goods[id].name, goods[id].description, [['Put away.', hide]]);
    }
    if (id === 'vault8Pass') {
      hide();
      if (window.ACTIVE_ZONE_ID === 'vcDowntown') return window.runZoneAction('vcDowntown', 'vault8Gate');
      return show('Access   /   Vault 8', goods[id].name, goods[id].description, [['Put away.', hide]]);
    }
    if (id === 'whiskey') {
      if ((state.bag.whiskey || 0) <= 0) return;
      state.bag.whiskey -= 1;
      if (!state.bag.whiskey) delete state.bag.whiskey;
      state.hp = Math.min(state.maxHP, state.hp + 8);
      renderVitals();
      audio.play('skillOk');
      hide();
      return update('You knock back a glass of Cassidy’s Brahmin Whiskey (+8 HP).');
    }
    if (id === 'opticKit') {
      startAudio(); audio.play('ui');
      return show('Parts   /   Gunsmithing', goods[id].name, goods[id].description, [['Put away.', hide]]);
    }
    if (id === 'autoDocMeds') {
      startAudio(); audio.play('ui');
      return show('Medical Supply   /   Contraband', goods[id].name, goods[id].description, [['Put away.', hide]]);
    }
    if (id === 'wrench') {
      hide();
      if(localSite()==='processingAnnex')return window.triggerZonePropClick('annexPump');
      if (onDuty() && !st().lockerUnlocked) return window.forceCacheLock2274();
      if (window.ACTIVE_ZONE_ID === 'processingAnnex') return go('pump');
      if (window.ACTIVE_ZONE_ID === 'maintenanceTunnels') return window.runZoneAction('maintenanceTunnels', 'geckoManifold');
      return show('Tool   /   Wrench', 'Heavy Wrench', 'A heavy steel spanner with a square jaw. Ideal for unbolting the Gecko Conduit floor grate inside the Processing Annex or working valves in the Maintenance Tunnels.', [['Put away.', hide]]);
    }
    if (goods[id]?.targetUse) {
      hide();
      return window.chooseFieldItem2274?.(id);
    }
    return origUseItem(id);
  };

  // 8. Connar's Locker (`cache` hotspot — authentic Fallout 2 locked container!
  //    Plain click plays locked audio and does NOT auto-open; unlock manually via Skilldex → Lockpick,
  //    explicit Connar's Key use (Hold-Click or Inventory → USE), or Heavy Wrench / ST 8 brute force.)
  function unlockCacheWithKey2274() {
    const s = st();
    if (s.lockerUnlocked) {
      update('It is already unlocked.');
      return openCacheLoot();
    }
    if (!state.bag.connarKey) {
      audio.play('locked');
      return update('It is locked.');
    }
    s.lockerUnlocked = true;
    startAudio();
    audio.play('unlock');
    awardXP21(25, "unlocking Connar's locker");
    update('You unlock Connar’s Locker with the brass key.');
  }
  window.unlockCacheWithKey2274 = unlockCacheWithKey2274;

  function approachCacheAction2274(actionFn) {
    if (inBattle()) return warn('Finish combat before working the lock.');
    if (!onDuty()||state.room||motion20||gate18)return;
    if(street()){
      const z=Z.outerCourtyard,t=z.zoneProps.cache,m=z.mapper,owner=state;
      const dest=m.approach(t,player.cell);
      if(!dest)return warn('No clear approach to the latch.');
      const run=()=>{
        if(state===owner&&street()&&m===z.mapper&&player.cell===dest)reachFixture2274(t,actionFn);
      };
      if(player.cell===dest)return run();
      return navigate(dest,{skillUse:run});
    }
    const t = targets.cache;
    const nearTarget = player.cell === t.cell || t.cell.near.includes(player.cell);
    const run = () => {
      const view = toward(t.x - player.x, t.y - player.y);
      player.dir = view < 3 ? 1 : -1;
      player.row = view < 3 ? view - 1 : 4 - view;
      if (typeof interact20 === 'function') return interact20('cache', actionFn);
      actionFn();
    };
    if (nearTarget) return run();
    navigate(t.cell, { skillUse: run });
  }

  window.useCacheKey2274 = function useCacheKey2274() {
    if (!state.bag.connarKey) {
      audio.play('locked');
      return update('You do not have Connar’s Locker Key.');
    }
    approachCacheAction2274(unlockCacheWithKey2274);
  };

  window.forceCacheLock2274 = function forceCacheLock2274() {
    const s = st();
    if (s.lockerUnlocked) return street()?window.triggerZonePropClick('cache'):openCacheLoot();
    if (!state.bag.wrench && !hasStat('ST', 8)) {
      audio.play('locked');
      return update('You need a Heavy Wrench or high Strength (ST 8) to break the padlock hasp.');
    }
    approachCacheAction2274(() => {
      if (s.lockerUnlocked) return openCacheLoot();
      s.lockerUnlocked = true;
      addHeat(1, 'The corroded padlock shears off with a loud crack! Connar’s Locker is now unlocked.');
      audio.play('unlock');
      awardXP21(20, "forcing Connar's locker");
    });
  };

  inspectCache = function () {
    const s = st();
    if (!s.lockerUnlocked) {
      startAudio();
      audio.play('locked');
      update(isJammed('locker') ? 'It is locked — the lock is jammed.' : 'It is locked.');
      return;
    }
    openCacheLoot();
  };

  // Field work advances the same auction clock as resting. Failed attempts
  // have a cost but never destroy the physical fallback.
  // Time advances with travel, never while the player reads, stands
  // idle, or takes a combat turn. Retain partial minutes over save/load.
  window.tickDistrictClock = function(dt){
    const s=st();
    const elapsed=(s.travelSeconds||0)+Math.min(dt,.1);
    s.travelSeconds=elapsed;
    if(elapsed<5)return;
    s.travelSeconds=elapsed-5;
    workMinutes(1,true);
    if(typeof tickChems2274==='function')tickChems2274();
  };
  function workMinutes(minutes,walking=false) {
    const s=st(), day=s.day, before=Math.floor(state.clockMin/1440);
    advanceClock21(minutes);
    if(Math.floor(state.clockMin/1440)>before){
      s.day=Math.min(3,day+1);
      if(s.day!==day)onDayAdvance2274(day,s.day);
      if(s.day>1&&!s.tomaSaved)s.tomaDead=true;
    }
    if(!walking||state.clockMin%60===0)window.refreshZoneMarkers?.();
  }
  window.workDistrictMinutes=workMinutes;
  function verifyReturn(minutes){
    const s=st();
    if(s.returnGauge)return update('You already traced this line.');
    hide();
    s.returnGauge=true;
    workMinutes(minutes);
    audio.play('skillOk');
    awardXP21(20,'tracing the dry return line');
    update('The rinse tank fills but never drains. The line runs back to the Annex. Tell Vance.');
    checkDay3Summons2274();
  }
  window.useSkillOnTarget2274 = (skill,id,meta) => approachSkill(skill,id,meta);
  window.applyFieldSkill=function(skill,id,meta=null){
    try { return applySkill(skill,id,meta); }
    finally { if(!modal.open)checkDay3Summons2274(); }
  };
  window.applyFieldItem2274 = function applyFieldItem2274(itemId, id, meta = null) {
    try { return applyItemOnTarget(itemId, id, meta); }
    finally { if (!modal.open) checkDay3Summons2274(); }
  };
  function applyItemOnTarget(itemId, id, meta = null) {
    const s = st(), z = dutyZone(id?.replace?.(/^(zactor:|zprop:)/, ''));
    if (inBattle() || modal.open || !(state.bag?.[itemId] > 0)) return;
    const rawId = typeof id === 'string' ? id.replace(/^(zactor:|zprop:)/, '') : id;
    const npcTgt = meta?.actor || (typeof resolveStealTarget22 === 'function' ? resolveStealTarget22(id) : null);
    const item = goods[itemId];

    const offer=window.DistrictUses?.find(life.current(),rawId,itemId,npcTgt);
    if (offer) {
      const person={name:npcTgt?.name||meta?.prop?.name||item.name,skin:npcTgt?.skin};
      const reading=window.TradeMarks.examine(itemId,skillVal16);
      const c=life.current();
      return c.api.say(person,reading||item.description,[
        life.choice(offer,person,c),[c.low?'“Keep.”':'Put it away.',hide]
      ]);
    }

    // 1. Self healing or using medical items on wounded NPCs / companions / Toma (classic Fallout 2!)
    if (item?.heal) {
      if (rawId === 'player') return useItem(itemId);
      if (z === 'processingGate' && rawId === 'dose') return talkToma();
      if (rawId === 'companion' && state.companion && !state.companion.dead) {
        const cp = meta?.actor || state.companion;
        if (cp.hp >= cp.maxHP && itemId !== 'super') { audio.play('tick'); return update(cp.name + ' is already at full health.'); }
        const gain = Math.min(cp.maxHP - cp.hp, item.heal || 15);
        cp.hp += gain;
        state.bag[itemId] = Math.max(0, (state.bag[itemId] || 1) - 1);
        if (!state.bag[itemId]) delete state.bag[itemId];
        if (itemId === 'super' && typeof queueSuperStimpak2274 === 'function') queueSuperStimpak2274(cp);
        audio.play((itemId === 'shot' || itemId === 'super' || itemId === 'antidote' || itemId === 'doctorsBag' || itemId === 'firstAidKit' || itemId === 'fieldMedicKit') ? 'stimpak' : 'pickup');
        spawnFloat16(cp, gain ? ('+' + gain + ' HP') : 'INJECTED', 'heal');
        return update('You use ' + item.name + ' on ' + cp.name + (gain ? ' (+' + gain + ' HP).' : '.'));
      }
      if (npcTgt && !npcTgt.dead && !npcTgt.hostile && !npcTgt.isRat && npcTgt.skin !== 'Radscorpion') {
        if (npcTgt.hp >= npcTgt.maxHP && itemId !== 'super') { audio.play('tick'); return update(npcTgt.name + ' does not need healing.'); }
        const gain = Math.min(npcTgt.maxHP - npcTgt.hp, item.heal || 15);
        npcTgt.hp += gain;
        state.bag[itemId] = Math.max(0, (state.bag[itemId] || 1) - 1);
        if (!state.bag[itemId]) delete state.bag[itemId];
        if (itemId === 'super' && typeof queueSuperStimpak2274 === 'function') queueSuperStimpak2274(npcTgt);
        audio.play((itemId === 'shot' || itemId === 'super' || itemId === 'antidote' || itemId === 'doctorsBag' || itemId === 'firstAidKit' || itemId === 'fieldMedicKit') ? 'stimpak' : 'pickup');
        spawnFloat16(npcTgt, gain ? ('+' + gain + ' HP') : 'INJECTED', 'heal');
        if (gain > 0 && typeof modNpcReaction2274 === 'function') modNpcReaction2274(npcTgt, 20);
        return update('You use ' + item.name + ' on ' + npcTgt.name + (gain ? ' (+' + gain + ' HP — they look grateful).' : '.'));
      }
      audio.play('tick');
      return update('That does nothing.');
    }

    // 2. Keys & Access Cards on matching doors, lockers, emitters & kiosks
    if (itemId === 'connarKey' && z === 'processingGate' && rawId === 'cache') {
      return unlockCacheWithKey2274();
    }
    if (itemId === 'annexCard' && z === 'processingGate' && rawId === 'hatch') return interact('hatch');
    if (itemId === 'annexCard' && z === 'vcDowntown' && rawId === 'patronRegistry') return runZoneAction(z, rawId);
    if (itemId === 'cellKey' && z === 'vcDowntown' && (rawId === 'forceFieldEmitter' || rawId === 'correctionsArmory')) return runZoneAction(z, rawId);
    if (itemId === 'vault8Pass' && z === 'vcDowntown' && rawId === 'vault8Gate') return runZoneAction(z, rawId);

    // 3. Heavy Wrench & Mechanic Tools (Repair bonus on mechanical targets; brute-force padlock on cache)
    if (itemId === 'wrench') {
      if (z === 'processingGate' && rawId === 'cache') {
        if (s.lockerUnlocked) { update('It is already unlocked.'); return openCacheLoot(); }
        s.lockerUnlocked = true;
        addHeat(1, 'You shear the rusted padlock hasp with the wrench.');
        startAudio();
        audio.play('unlock');
        awardXP21(20, "forcing Connar's locker");
        return;
      }
      if (z === 'processingAnnex' && (rawId === 'pump'||rawId==='annexPump')) return applySkill('repair', rawId, meta);
      if (z === 'outerCourtyard' && rawId === 'courtyardAutoDoc') return applySkill('repair', rawId, meta);
      if (z === 'maintenanceTunnels' && rawId === 'geckoManifold') return runZoneAction(z, rawId);
    }
    if (item?.repairBonus) {
      if ((z === 'processingAnnex' && (rawId === 'pump'||rawId==='annexPump')) ||
          (z === 'outerCourtyard' && rawId === 'courtyardAutoDoc') ||
          (z === 'maintenanceTunnels' && rawId === 'geckoManifold') ||
          (z === 'vcPerimeterRidge' && rawId === 'relayBeacon')) {
        return applySkill('repair', rawId, { ...meta, toolBonus: item.repairBonus });
      }
    }

    // 4. Lockpick Sets & Electronic Lockpicks on locked containers & doors (+20% / +40% mechanical, +35% / +55% electronic!)
    if (item?.lockBonus || item?.elecLockBonus) {
      const electronicIds = new Set(['hatch', 'correctionsArmory', 'vault8WaterChips', 'forceFieldEmitter']);
      const isElec = electronicIds.has(rawId);
      const tBonus = isElec ? Math.max(item.elecLockBonus || 0, item.lockBonus || 0) : (item.lockBonus || 0);
      if ((z === 'processingGate' && (rawId === 'cache' || rawId === 'hatch')) ||
          (z === 'vcVault8' && rawId === 'vault8WaterChips') ||
          (z === 'outerCourtyard' && rawId === 'fieldPostDesk') ||
          (z === 'vcDowntown' && (rawId === 'correctionsArmory' || rawId === 'forceFieldEmitter')) ||
          (z === 'maintenanceTunnels' && rawId === 'tunnelCache') ||
          (z === 'stacksTenements' && rawId === 'cellarHatch')) {
        return applySkill('lockpick', rawId, { ...meta, toolBonus: tBonus, electronic: isElec });
      }
    }

    // 5. Crowbar prying / bashing locked wooden doors, lockers & desks (+2 effective ST)
    if (itemId === 'crowbar') {
      const effSt = (typeof effectiveStat2274 === 'function' ? effectiveStat2274('strength') : (state.profile?.strength ?? 5)) + 2;
      const m = window.SERVANTS_ZONES?.[z]?.mapper;
      if (m?.scene && window.mapperSession?.field) {
        const entry = m.scene.ids.get(rawId);
        if (entry?.o?.door?.locked) return window.mapperSession.field.interact?.(entry.o, 'bash', 'crowbar');
      }
      if (z === 'processingGate' && rawId === 'cache') {
        if (s.lockerUnlocked) { update('It is already unlocked.'); return openCacheLoot(); }
        if (effSt < 6) { audio.play('denied'); return update('Crowbar (ST ' + effSt + '): Not enough leverage to snap the padlock.'); }
        s.lockerUnlocked = true;
        addHeat(1, 'You pry Connar’s locker open with a loud shriek of iron (+1 Heat).');
        audio.play('unlock');
        awardXP21(20, "prying open Connar's locker with a Crowbar");
        return;
      }
      if (z === 'stacksTenements' && rawId === 'cellarHatch') {
        if (effSt < 7) { audio.play('denied'); return update('Crowbar (ST ' + effSt + '): The bolted cellar hatch won’t budge.'); }
        s.tunnelsDiscovered = true;
        audio.play('unlock');
        update('You wedge the Crowbar under the cellar hatch and pop the rusted hasp open!');
        return runZoneAction(z, rawId);
      }
      if (z === 'outerCourtyard' && rawId === 'fieldPostDesk' && !s.sealTaken) {
        if (effSt < 8) { audio.play('denied'); return update('Crowbar (ST ' + effSt + '): The steel Field Post drawer holds firm (needs ST 8 with Crowbar).'); }
        if (s.jammed) delete s.jammed.desk;
        addHeat(2, 'You crack the Field Post drawer open loudly with the Crowbar (+2 Heat)!');
        audio.play('unlock');
        return runZoneAction(z, rawId);
      }
    }

    // 6. Classic Fallout 2 Rope on shafts, hatches, grates, culverts & vertical drops
    if (itemId === 'rope') {
      const propName = String(meta?.prop?.name || rawId || '');
      if ((z === 'stacksTenements' && rawId === 'cellarHatch') ||
          (z === 'maintenanceTunnels' && (rawId === 'geckoManifold' || rawId === 'tunnelCache')) ||
          /shaft|hatch|well|pit|grate|culvert|manhole|cistern|riser/i.test(propName)) {
        audio.play('skillOk');
        if (z === 'stacksTenements' && rawId === 'cellarHatch') s.tunnelsDiscovered = true;
        update('You tie off your 45-foot Rope cleanly onto ' + (meta?.prop?.name || rawId) + ' for a safe descent.');
        if (z !== 'processingGate') return runZoneAction(z, rawId);
        return interact(rawId);
      }
    }

    // 7. Classic Fallout 2 Shovel on graves & buried earth mounds (grants Grave Digger reputation!)
    if (itemId === 'shovel') {
      const propName = String(meta?.prop?.name || rawId || '');
      if (/grave|mound|burial|tomb|earth|dirt/i.test(propName)) {
        const gKey = z + ':' + rawId;
        s.dugGraves ||= {};
        if (s.dugGraves[gKey]) {
          audio.play('tick');
          return update('This grave has already been dug up.');
        }
        s.dugGraves[gKey] = true;
        if (typeof awardKarmaBadge2274 === 'function') awardKarmaBadge2274('graveDigger');
        addKarma2274(-5);
        state.caps = (state.caps || 0) + 18;
        state.bag.shot = (state.bag.shot || 0) + 1;
        audio.play('pickup');
        update('You dig up ' + (meta?.prop?.name || 'the grave') + ' with your Shovel, turning up 18 caps and a Stimpak. (“They’re dead, they don’t care.”)');
        return;
      }
    }

    audio.play('tick');
    return update('That does nothing.');
  }
  function applySkill(skill,id,meta=null){
    const s=st(), z=dutyZone(id?.replace?.(/^(zactor:|zprop:)/, ''));
    if(inBattle()||modal.open)return;
    const rawId = typeof id === 'string' ? id.replace(/^(zactor:|zprop:)/, '') : id;
    const npcTgt = meta?.actor || (typeof resolveStealTarget22 === 'function' ? resolveStealTarget22(id) : null);
    const propInfo = meta?.prop || window.SERVANTS_ZONES?.[z]?.zoneProps?.[rawId] || targets?.[rawId] || null;
    const targetLabel = meta?.label || npcTgt?.name || propInfo?.name || (rawId === 'enemy' ? 'the radscorpion' : rawId === 'companion' ? (state.companion?.name || 'your companion') : rawId === 'player' ? 'yourself' : rawId === 'ground' ? 'the ground' : rawId);

    // 1. Self & Companion medical shortcuts
    if (rawId === 'player') {
      if (skill === 'firstAid') return useFirstAid16('self');
      if (skill === 'doctor') return useDoctor16('self');
      audio.play('tick');
      return update('You can’t use ' + skill + ' on yourself.');
    }
    if (rawId === 'companion') {
      if (skill === 'firstAid') return useFirstAid16('companion');
      if (skill === 'doctor') return useDoctor16('companion');
      if (skill === 'steal') { audio.play('tick'); return update('Click ' + (state.companion?.name || 'your companion') + ' directly to manage their gear.'); }
      audio.play('tick');
      return update('That has no effect on ' + (state.companion?.name || 'your companion') + '.');
    }
    if (rawId === 'ground') {
      if (skill === 'traps') {
        if ((state.bag.mine || 0) > 0) return plantTrap2274('mine');
        if ((state.bag.dynamite || 0) > 0) return plantTrap2274('dynamite');
        audio.play('tick');
        return update('You scan the ground carefully, but detect no concealed traps.');
      }
      audio.play('tick');
      return update('That does nothing.');
    }

    // 2. Universal Steal (any living non-hostile human NPC in any zone!)
    if (skill === 'steal') {
      if (npcTgt && !npcTgt.dead && !npcTgt.hostile && !npcTgt.isDog && !npcTgt.isRat && npcTgt.skin !== 'Radscorpion') {
        if (dist(player.x - npcTgt.x, player.y - npcTgt.y) <= 210) return pockets22(npcTgt);
        return approach22(npcTgt);
      }
      if (npcTgt?.dead) { audio.play('tick'); return update(npcTgt.name + ' is dead — just search the body directly.'); }
      if (npcTgt?.hostile) { audio.play('denied'); return update('You can’t pick ' + npcTgt.name + '’s pockets while they’re hostile!'); }
      audio.play('tick');
      return update('You can’t steal from ' + targetLabel + '.');
    }

    // 3. Universal First Aid / Doctor on Toma, wounded NPCs, corpses, or objects
    if (skill === 'firstAid' || skill === 'doctor') {
      if (z === 'processingGate' && rawId === 'dose') return talkToma();
      if (npcTgt) {
        if (npcTgt.dead) { audio.play('tick'); return update(npcTgt.name + ' is dead — beyond ' + (skill === 'doctor' ? 'Doctor' : 'First Aid') + ' help.'); }
        if (npcTgt.hp < npcTgt.maxHP && !npcTgt.hostile && !npcTgt.isRat && npcTgt.skin !== 'Radscorpion') {
          const isDoc = skill === 'doctor';
          const remKey = isDoc ? 'doctorUses' : 'firstAidUses';
          const defRem = isDoc ? 2 : 3;
          if ((state[remKey] ?? defRem) <= 0) {
            return warn(isDoc ? 'Doctor skill exhausted for this shift — rest to recover.' : 'You are too fatigued for more First Aid this shift — rest to recover.');
          }
          state[remKey] = (state[remKey] ?? defRem) - 1;
          if (!inBattle() && typeof advanceClock21 === 'function') advanceClock21(isDoc ? 60 : 30);
          const kitBonus = isDoc
            ? ((state.bag?.doctorsBag > 0) ? 20 : 0)
            : ((state.bag?.fieldMedicKit > 0) ? 40 : (state.bag?.firstAidKit > 0) ? 20 : 0);
          const r = skillRoll16(skill, 10 + kitBonus);
          if (r.ok) {
            const gain = Math.min(npcTgt.maxHP - npcTgt.hp, isDoc ? 14 : 8);
            npcTgt.hp += gain;
            audio.play('skillOk');
            spawnFloat16(npcTgt, '+' + gain + ' HP', 'heal');
            if (!npcTgt._healedOnce) { npcTgt._healedOnce = true; awardXP21(15, 'treating ' + npcTgt.name + '’s wounds'); addKarma2274(2); }
            return update((isDoc ? 'Doctor' : 'First Aid') + ' (' + r.val + '%): You patch up ' + npcTgt.name + ' (+' + gain + ' HP).');
          }
          audio.play('denied');
          return update((isDoc ? 'Doctor' : 'First Aid') + ' (' + r.val + '%): Your treatment fails to help ' + npcTgt.name + '.');
        }
        const c=life.current(), visit=window.DistrictRounds.offer(c,npcTgt,skill);
        if (visit) {
          if (visit.empty) return warn(skill==='doctor'?'Doctor skill exhausted for this shift.':'You are too fatigued for more First Aid this shift.');
          const person={name:npcTgt.name,skin:npcTgt.skin};
          return c.api.say(person,visit.start,[life.choice(visit.row,person,c),['Leave it be.',hide]]);
        }
        audio.play('tick');
        return update(npcTgt.name + ' doesn’t appear to need ' + (skill === 'doctor' ? 'Doctor treatment' : 'First Aid') + ' right now.');
      }
      audio.play('tick');
      return update((skill === 'doctor' ? 'Doctor' : 'First Aid') + ' has no effect on ' + targetLabel + '.');
    }

    // 4. Universal Traps (tunnel mine disarm + checking any door/locker/corpse/object for traps!)
    if (skill === 'traps') {
      if (z === 'maintenanceTunnels' && rawId === 'tunnelTrap') return runZoneAction(z, rawId);
      audio.play('tick');
      if (npcTgt && !npcTgt.dead) return update('You can’t set a trap on ' + npcTgt.name + ' directly — use Steal to plant Timed Dynamite in their pocket.');
      return update('You carefully inspect ' + targetLabel + ', but find no traps.');
    }

    // 5. Existing & expanded scripted Lockpick / Science / Repair interactions
    if(z==='processingGate'&&skill==='lockpick'&&rawId==='cache'){
      if(s.lockerUnlocked){
        update('It is already unlocked.');
        return openCacheLoot();
      }
      if(isJammed('locker')){
        audio.play('locked');
        return update('The lock is jammed.');
      }
      workMinutes(10);
      const baseLockTool = typeof toolSkillBonus2274 === 'function' ? toolSkillBonus2274('lockpick') : 0;
      const extraTool = Math.max(0, (meta?.toolBonus || 0) - baseLockTool);
      const r = skillRoll16('lockpick', 10 + extraTool);
      if (r.ok) {
        s.lockerUnlocked = true;
        startAudio();
        audio.play('unlock');
        awardXP21(25, "picking Connar's locker");
        update('Lockpick (' + r.val + '%): You skillfully pick the lock.');
      } else {
        jam('locker');
        audio.play('locked');
        update('Lockpick (' + r.val + '%): You fail to pick the lock and jam the mechanism.');
      }
      return;
    }
    if(z==='outerCourtyard'&&rawId==='courtyardAutoDoc'){
      if(skill==='science'){
        if(!s.gaugeSeen&&!s.returnGauge)return update('The rinse display needs a pressure reading from the grate at Processing.');
        if(s.returnGauge)return update('You know where the blockage is.');
        if(skillRoll16('science',25).ok)return verifyReturn(5);
        workMinutes(10);audio.play('denied');s.rinseFault=true;
        return update('The display goes dark. The manual drain still turns.');
      }
      if(skill==='repair'){
        if(s.courtyardAutoDocFixed)return update('The servo is running smoothly.');
        if(isJammed('courtyardDoc')&&!state.bag.wrench)return warn('The housing needs a wrench now.');
        workMinutes(15);
        const baseRepTool = typeof toolSkillBonus2274 === 'function' ? toolSkillBonus2274('repair') : 0;
        const extraRep = Math.max(0, (meta?.toolBonus || 0) - baseRepTool);
        if(!state.bag.wrench&&!s.districtLife?.acts.kiln&&!skillRoll16('repair',(s.districtLife?.acts.countBraid?25:5)+extraRep).ok){
          jam('courtyardDoc');audio.play('denied');
          return harmPlayer(8,'The relay shorts. Bring a wrench to brace the housing. (−8 HP)');
        }
        s.courtyardAutoDocFixed=true;addSolidarity('ledger',1);audio.play('skillOk');
        awardXP21(80,'repairing the Courtyard Auto-Doc');
        return update('The surgical arm steadies. The Auto-Doc can treat wounds again.');
      }
    }
    if(courtMap()&&z==='processingAnnex'){
      if(!courtMap().insideOffice()||!courtMap().closeTo(Z.outerCourtyard.zoneProps[rawId],player))
        return warn('Move closer to the workstation.');
      if(rawId!=='annexPump')return houseAction('console',rawId);
    }
    if(z==='processingAnnex'&&skill==='repair'&&(rawId==='pump'||rawId==='annexPump')){
      if(s.conduitOpened)return houseAction('pump');
      if(isJammed('conduitHand'))return warn('The bolt is rounded. You need a wrench.');
      workMinutes(15);
      const baseRepTool = typeof toolSkillBonus2274 === 'function' ? toolSkillBonus2274('repair') : 0;
      const extraRep = Math.max(0, (meta?.toolBonus || 0) - baseRepTool);
      if(!skillRoll16('repair',25+extraRep).ok){
        jam('conduitHand');audio.play('denied');
        return update('The bolt rounds off. Look for tools by the Stacks cellar.');
      }
      s.conduitOpened=true;awardXP21(60,'unsealing the Gecko maintenance conduit');
      audio.play('skillOk');return houseAction('pump');
    }
    if((z==='processingGate'&&((skill==='lockpick'&&rawId==='hatch')||(skill==='science'&&rawId==='console')))||
       (z==='processingAnnex'&&rawId==='console'&&skill!=='repair'))return interact(rawId);
    if((z==='vcDowntown'&&rawId==='forceFieldEmitter'||z==='maintenanceTunnels'&&rawId==='geckoManifold')&&skill!=='lockpick')
      return runZoneAction(z,rawId);
    if(skill==='lockpick'&&((z==='vcVault8'&&rawId==='vault8WaterChips')||(z==='outerCourtyard'&&rawId==='fieldPostDesk')||(z==='vcDowntown'&&rawId==='correctionsArmory')||(z==='maintenanceTunnels'&&rawId==='tunnelCache')||(z==='stacksTenements'&&rawId==='cellarHatch')))
      return runZoneAction(z,rawId);
    if((skill==='science'||skill==='repair')&&((z==='vcVault8'&&(rawId==='vault8Computer'||rawId==='vault8WaterChips'))||((z==='vcMaintenance'||z==='vcDowntown')&&rawId==='maintTerminal')||(z==='vcPerimeterRidge'&&rawId==='relayBeacon')))
      return runZoneAction(z,rawId);

    // 6. Authentic Fallout 2 dry feedback when a Skilldex skill doesn't apply to this target!
    if (skill === 'science' && npcTgt?.dead) {
      audio.play('tick');
      return update('Forensic read on ' + npcTgt.name + ': fatal combat trauma. Nothing technical left to salvage.');
    }
    audio.play('denied');
    const dryMsgs = {
      lockpick: 'You see no lock to pick on ' + targetLabel + '.',
      science:  'You study ' + targetLabel + ', but learn nothing useful.',
      repair:   'There is nothing on ' + targetLabel + ' that needs repairing.'
    };
    update(dryMsgs[skill] || 'That does nothing.');
  }

  function openCacheLoot() {
    // A searched legacy locker can contain player deposits. Never refill it.
    state.cacheBag ??= state.searched ? {} : { ...window.SERVANTS_START_LOADOUT.cacheBag };
    state.searched = true;
    st().stacksStocked = true;
    if (state.cacheBag.connarLedger) update('Two chalk marks on the binding match the yard grate.');
    loot22('cache', "Connar's Locker", state.cacheBag,false,state.cacheBag,
      street()?{fitting:Z.outerCourtyard.mapper.fitting}:null);
  }

  // 8b. Fallout 2 Hostile / Witnessed-Murder Dialogue Lockout (blocks friendly conversation with hostile/furious NPCs!)
  window.checkHostileDialogueLockout2274 = function checkHostileDialogueLockout2274(zoneId, id, zActor) {
    if (typeof getNpcCombatant !== 'function') return false;
    const ct = getNpcCombatant(id, zoneId);
    if (!ct || !ct.isNpc || ct.dead || ct.hp <= 0 || ct.faction === 'creature' || ct.isDog || ct.isRat) return false;
    if (typeof syncSharedPersona2274 === 'function') syncSharedPersona2274(ct);
    const s = st();
    const side = typeof localSide === 'function' ? localSide(ct) : ct.faction;
    const alertVals = Object.values(ct.alerts || {}).map(Number);
    const witnessedLevel = Math.max(ct.witnessedCrime || 0, alertVals.length ? Math.max(...alertVals) : 0);
    const directHostile = !!(ct.hostile || ct.watch);
    const directAssaulted = !!ct.assaulted;
    const factionBloodFeud = !!(s.factionHostile?.[side] || (side === 'vaultCity' && s.vcLockdown));
    const vcMurderAlert = side === 'vaultCity' && ((s.witnessedMurders?.vaultCity || 0) >= 1 || !!s.vcWantedMurder);
    const sideMurdered = (s.witnessedMurders?.[side] || 0) >= 1;
    const kinMurdered = witnessedLevel >= 2 || factionBloodFeud || vcMurderAlert || sideMurdered;
    if (!directHostile && !directAssaulted && witnessedLevel < 1 && !kinMurdered) return false;
    // Preserve scripted Cell B custody dialog & Chief Servant ambush unless violence/murder occurred
    if (id === 'correctionsGuard' && s.imprisoned && !directHostile && !directAssaulted && witnessedLevel < 2 && !vcMurderAlert) return false;
    if (id === 'walker21' && s.chiefServant && !directHostile && !directAssaulted && witnessedLevel < 1 && !sideMurdered) return false;

    const armed = !!(ct.weapon || ct.brawler);
    const portraitSkin = ct.skin === 'Combat' ? 'Vault' : ct.skin === 'Leather' || ct.skin === 'Metal' ? 'LongHairJacket' : ct.skin === 'Peasant' ? 'Vest' : ct.skin || 'Vault';
    const speakerName = zActor?.dialogueName || ct.name || id;
    const victimRef = ct.lastWitnessedVictim ? (' after what you did to ' + ct.lastWitnessedVictim) : '';

    if (zActor?.ambientRole) {
      if (armed && (directHostile || directAssaulted || kinMurdered)) {
        const bark = ct.faction === 'vcSecurity' ? (kinMurdered ? 'Murder suspect! Shoot to kill!' : 'Security! Stand down!') : 'You killed our own — take them down!';
        window.startHostileEncounter(zoneId, id, bark);
        return true;
      }
      barkNpc(zoneId, id, kinMurdered
        ? ['Murderer! Stay back!', 'Guards! That’s the killer!', 'Get away from me!']
        : ['Stay back! Guards!', 'Don’t come near me!', 'Help! Security!']);
      if (typeof seekCover === 'function') seekCover(ct, player);
      if (kinMurdered || directAssaulted) alertNearbyGuards?.(ct, 'Security! Stand down!');
      return true;
    }

    if (armed && (directHostile || ct.faction === 'vcSecurity')) {
      const bark = ct.faction === 'vcSecurity'
        ? (kinMurdered ? 'Murder suspect! Shoot to kill!' : 'Security! Hands off — drop it!')
        : kinMurdered ? 'You killed our own — talk’s over!' : 'Back off or eat lead!';
      window.startHostileEncounter(zoneId, id, bark);
      return true;
    }

    if (armed && (directAssaulted || kinMurdered)) {
      const line = kinMurdered
        ? 'You’ve got blood on your hands' + victimRef + ' — don’t walk up to me smiling. Drop your gear or draw.'
        : 'You already drew blood here. Keep walking before I put a hole through you.';
      speakAs('Hostile Encounter   /   ' + speakerName, speakerName, portraitSkin, line, [
        ['Draw weapon.', () => window.startHostileEncounter(zoneId, id, 'I warned you!'), 'bad'],
        ['Back away.', hide]
      ]);
      return true;
    }

    const line = kinMurdered
      ? (side === 'vaultCity'
        ? 'Stay back, murderer! Vault City Security has a shoot-on-sight bulletin on Lot #09' + victimRef + ' — I have nothing to say to you. Guards!'
        : side === 'stacks'
          ? 'Don’t you dare speak to me' + victimRef + '! You murdered our own people — get out of my sight!'
          : 'I saw the blood you spilled' + victimRef + '. Talk is finished — stay away from me!')
      : 'Stay back! After what you pulled, I’m not saying another word to you!';
    speakAs('Hostile Refusal   /   ' + speakerName, speakerName, portraitSkin, line, [
      ['Back away.', hide]
    ]);
    if (side === 'vaultCity' || kinMurdered) alertNearbyGuards?.(ct, 'Murderer spotted!');
    return true;
  };

  // 9. Gate Guard Vance (`keeper`) — real 2-step deduction bluff, burn traps, Radscorpion tail bounty, defiant fight!
  talk = function () {
    if (window.checkHostileDialogueLockout2274('processingGate', 'keeper')) return;
    const s = st();
    const exposed = suitExposed();
    const foeDead = state.combat?.foe && state.combat.foe.hp <= 0;
    const burned = isBurned('vance');
    const rollWarn = !s.audited && !s.act1Outcome && (formatClock21().hour >= 12 || s.day >= 2)
      ? 'Lindner still hasn’t checked your collar off roll call, 13 — report in at Intake before I log an incident. '
      : '';
    const intro = rollWarn + (s.annexAccess || state.bag.annexCard
      ? 'Your Annex clearance is logged, 13. Keep your business inside quick and stay clear of the Citizen files.'
      : burned
        ? 'You’ve already wasted my time once, 13. Back behind the yellow line unless you brought me something useful.'
        : exposed
          ? 'Hold it, 13. Your collar plate says UNVERIFIED — auction pending ' + daysLeftText() + '. Wearing vault blue near the Annex gate makes the Council nervous. State your business.'
          : 'Stop at the yellow line. Collar plate — let’s see it. Covering your issue suit doesn’t erase your file.');
    const choices = [
      ['“Where am I allowed to go on this pass?”', () => speakAs('Processing Gate', 'Gate Guard Vance', 'Vault',
        'Lindner’s got you on outer-ring errand detail — Yard, Stacks, and Courtyard stalls. Flash your tag coming back and make roll call, or Corrections collects you. The Annex and Inner Gate are off-limits, and stepping past the south wire with a live collar makes you a runaway. Keep iron out of your hands around patrols; what stays buried in your pack isn’t my problem unless Stark shakes you down or you start collecting incident marks.',
        [['“Got it.”', hide]])],
      ['“If Vault City owns my contract, why aren’t I in chains?”', () => speakAs('Processing Gate', 'Gate Guard Vance', 'Vault',
        'Chains slow down laundry crews, Thirteen. Why waste iron when we’ve got automated turrets on the perimeter fence, Sergeant Stark locking the Inner Gate, roll call at Intake, and a two-hundred-cap bounty on any active collar spotted past the south road wire? Run if you like — saves me the paperwork.',
        [['“Point taken.”', hide]])]
    ];
    if (isLowInt()) {
      choices.push(['“Me shiny blue! Door open?”', () => speakAs('Vault City Patrol   /   Checkpoint', 'Gate Guard Vance', 'Vault',
        'Great… another wasteland half-wit in a vault suit. Walk back toward the tarps before I write a report.',
        [['“Uh… okay.”', hide]])]);
    }
    if (!s.annexAccess && !state.bag.annexCard) {
      if (s.returnGauge && s.maintenanceAdmitted) {
        choices.push(['“Put me on an extra hour cleaning filters. I need to finish that inspection.”', () => {
          s.annexAccess = true;
          hide();
          const before = Math.floor(state.clockMin / 1440);
          advanceClock21(60);
          if (Math.floor(state.clockMin / 1440) > before) {
            const oldDay = s.day;
            s.day = Math.min(3, oldDay + 1);
            onDayAdvance2274(oldDay, s.day);
          }
          window.refreshZoneMarkers?.();
          checkDay3Summons2274();
          update('After an hour on the filters, Vance buzzes you through on work detail. Your clearance card stays revoked.');
        }]);
      } else if (s.returnGauge) {
        choices.push(['“The return gauge reads zero. The clinic drain’s backed up.”', () => {
          if (s.maintenanceAdmitted) return hide();
          s.maintenanceAdmitted = s.annexAccess = true;
          awardXP21(25, 'reporting a stalled return line');
          speakAs('Processing Gate   /   Work detail', 'Gate Guard Vance', 'Vault',
            'I’ll buzz you in. Clear the grate and claim your pay at Intake. That won’t get you past Stark.',
            [['Head for the Annex.', hide]]);
        }]);
      }
      if (foeDead && !s.vanceScorpReward) {
        choices.push([
          '“Took care of that Radscorpion by the east fence. How about Annex clearance for the trouble?”',
          () => {
            s.annexAccess = true;
            state.bag.annexCard = 1;
            s.vanceScorpReward = true;
            audio.play('skillOk');
            awardXP21(55, 'clearing the perimeter Radscorpion for Gate Guard Vance');
            update('Vance rewards you with an Annex Clearance Card for clearing the Perimeter Radscorpion.');
            speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
              'Saved me dragging that oversized bug off the concrete myself. Fine — take a temporary Annex card. Five minutes inside, and keep your hands off Citizen files.',
              [['Take Annex Clearance Card.', hide]]);
          }
        ]);
      }
      // 2-step deduction bluff: must know Clerk Lindner runs Intake & shift closes at 20:00 (wrong traps burn Vance!)
      if (!burned && (hasSkill('speech', 40) || hasStat('CH', 7))) {
        const bluffChallenge = () => {
          speakAs('Vault City Patrol   /   Verification', 'Gate Guard Vance', 'Vault',
            'Hold on. Before I swipe my pass — who signed your yard pass, and what hour does the Annex desk shut down?',
            [
              ['“Clerk Lindner — shift locks at twenty hundred.”', () => {
                const r = skillRoll16('speech', 0);
                if (r.ok) {
                  s.annexAccess = true;
                  state.bag.annexCard = 1;
                  audio.play('skillOk');
                  awardXP21(60, 'bluffing past Gate Guard Vance with accurate shift details');
                  update('Received Annex Clearance Card. You can now enter the Servant Processing Gate.');
                  speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
                    exposed
                      ? 'Hmph. Details check out — Lindner’s always dumping errands on servants before eight. Take this temporary Annex card and don’t touch Citizen files.'
                      : 'Details check out. Lindner loves dumping his eight-o’clock closeout on servants. Take this temporary Annex card and make it quick.',
                    [['Take Annex Clearance Card.', hide]]);
                } else {
                  burn('vance');
                  addHeat(1, 'Gate Guard Vance catches the hesitation in your voice and closes his booth window.');
                  speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
                    'You’re sweating, 13. Lindner didn’t radio any errand over my line. Back behind the yellow line — and don’t try that story again.',
                    [['Step back.', hide]], { forceExit: true });
                }
              }],
              ['“Sergeant Stark — midnight shift change.”', () => {
                burn('vance');
                addHeat(2, 'Gate Guard Vance spots your sloppy bluff immediately (+2 Heat)!');
                audio.play('denied');
                speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
                  'Stark guards the Inner Courtyard gate, not Intake — and we lock at twenty hundred! Trying to con Vault City Security? I’m flagging your collar.',
                  [['Back off.', hide]], { forceExit: true });
              }],
              ['“Councilor Marsh — dawn audit.”', () => {
                burn('vance');
                addHeat(1, 'Gate Guard Vance laughs coldly and flags your collar (+1 Heat).');
                audio.play('denied');
                speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
                  'Councilor Marsh doesn’t sign servant maintenance slips. Back behind the yellow line before I log an incident.',
                  [['Step back.', hide]], { forceExit: true });
              }]
            ]);
        };
        choices.push([
          exposed
            ? '“Utility maintenance detail — Vault 8 conduit inspection. Let me through.”'
            : '“Intake sent me to pull a file inside the Annex. Open up.”',
          bluffChallenge
        ]);
      }
      if (!burned && state.caps >= 40 && (hasSkill('barter', 25) || hasStat('IN', 6))) {
        choices.push([
          '“Forty caps says the Annex latch stayed open for five minutes.”',
          () => {
            const r = skillRoll16('barter', 10);
            if (r.ok) {
              state.caps -= 40;
              s.annexAccess = true;
              state.bag.annexCard = 1;
              audio.play('capClink');
              awardXP21(40, 'bribing Gate Guard Vance');
              update('Paid 40 caps for an Annex Clearance Card.');
              speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
                'Five minutes inside. If Clerk Lindner catches you snooping near the Acquisition cabinets, I never saw you.',
                [['Pocket the Annex card.', hide]]);
            } else {
              burn('vance');
              addHeat(2, 'Gate Guard Vance refuses the bribe and flags your collar (+2 Heat).');
              speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
                'Trying to bribe Vault City Security? Get behind the stripe before I haul you to Corrections.', [['Back off.', hide]], { forceExit: true });
            }
          }
        ]);
      }
      if (!foeDead) {
        choices.push([
          '“What’s that scorpion doing by the east fence?”',
          () => speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
            'Perimeter pest crept under the wire. Unless it crosses the yellow line, it’s servant detail — not mine. Security keeps a standing hazard bounty on the Courtyard board if you want the caps, and clearing it might earn you a temporary Annex pass.',
            [['“Understood.”', hide]])
        ]);
      }
    } else {
      if (foeDead && !s.vanceScorpReward) {
        choices.push([
          '“The east fence is clear — that Radscorpion won’t bother patrol anymore.”',
          () => {
            s.vanceScorpReward = true;
            state.caps += 25;
            audio.play('capClink');
            awardXP21(35, 'reporting the cleared Radscorpion to Gate Guard Vance');
            update('Gate Guard Vance paid you 25 caps for clearing the east fence.');
            speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
              'Good work. Here’s twenty-five caps out of petty hazard funds — saves me the paperwork.',
              [['Pocket 25 caps.', hide]]);
          }, 'good'
        ]);
      }
      choices.push(['“Just passing through to the Annex.”', () => { hide(); update('Vance nods toward the VC 08 blast doors.'); }]);
    }
    if (state.bag.tail && !s.tailOutcome) {
      choices.push(['“Got the Radscorpion’s venom tail here — Security pays hazard bounty, right?”', () => {
        delete state.bag.tail;
        s.tailOutcome = 'security';
        state.caps += 35;
        addHeat(-2, 'Turning in the Radscorpion venom sac to Security clears 2 Heat and pays 35 caps.');
        audio.play('capClink');
        awardXP21(45, 'turning in the Radscorpion tail to Vault City Security');
        speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
          'Smart — Vault 8 labs use that venom for chemical testing. Thirty-five caps and I’ll wipe two incident marks off your collar.',
          [['Take 35 caps.', hide]]);
      }, 'good']);
    }
    choices.push(['“Step out of my way, tin soldier.”', () => {
      window.startHostileEncounter('processingGate', 'keeper', 'Mouthing off to Vault City Security? Big mistake, Thirteen!');
    }, 'bad']);
    if (isLowInt() && !s.annexAccess && !state.bag.annexCard) {
      choices.unshift(['“Me fix leaky green box! Pretty shiny door!”', () => {
        if (hasStat('LK', 7) && !isBurned('vanceDumb')) {
          burn('vanceDumb');
          s.annexAccess = true;
          state.bag.annexCard = 1;
          audio.play('skillOk');
          awardXP21(55, 'stumbling past Gate Guard Vance through sheer dumb luck');
          update('Through sheer dumb luck (LK 7+), Vance hands you an Annex Clearance Card!');
          speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
            '…Wait. Lindner DID say they sent a half-wit pipe-scrubber to mop under the Annex counter. Fine — take this card and don’t lick the terminal screen.',
            [['“YAY! Shiny card!”', hide]]);
        } else {
          burn('vanceDumb');
          speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
            'Good Lord… Vault 13’s gene pool really did dry up. Back behind the yellow line before you wander into the razor wire, simpleton.',
            [['“Okay, shiny helmet man.”', hide]], { forceExit: true });
        }
      }]);
    }
    choices.push(['“Never mind.”', hide]);
    localTalk('keeper', 'Vault City Patrol   /   Checkpoint', 'Gate Guard Vance', 'Vault', localGreeting('keeper',intro), choices);
  };

  // 10. Crew Dialogues: Marta Kowalski (`cook`), Old Sneed (`fitter`), Clerk Lindner (`clerk`)
  shiftTalk = function (id) {
    if (window.checkHostileDialogueLockout2274('processingGate', id)) return;
    const s = st();
    const exposed = suitExposed();
    const vanceDead = isNpcDead('keeper', 'processingGate');
    const martaDead = isNpcDead('cook', 'processingGate');
    const pellDead = isNpcDead('fitter', 'processingGate');
    const kessDead = isNpcDead('walker21', 'processingGate');

    if (id === 'clerk') {
      if (!s.audited) {
        s.audited = true;
        awardXP21(25, 'completing intake roll call');
      }
      const vanceWarn = vanceDead
        ? 'Gate Guard Vance was found dead beside the booth! Security is tearing the yard apart looking for his killer — keep your hands visible, 13! '
        : '';
      const line = vanceWarn + (s.chiefServant
        ? 'Ah — our cooperative Liaison. Your Inner Downtown Pass is active, your record is clean, and Councilor Halvorsen has you down for Chief Servant ' + daysLeftText() + '.'
        : s.raidLedgerCopied
          ? 'Subject 13? Somebody pulled patrol logs off the Annex terminal after hours. If Security catches you with stolen printouts before Lot #09 is called, you go straight to Corrections.'
          : exposed
            ? 'Ah — Subject 13. Former owner’s dead, no Vault 8 papers, status UNVERIFIED. You go back on the auction block ' + daysLeftText() + '. And don’t tear up that Vault jumpsuit — it belongs to the city now.'
            : 'Covering up that Vault blue, 13? Technically against house rules, though I have sixty servants to tag before supper. Your auction’s ' + daysLeftText() + '.');
      const choices = [];
      if (isLowInt()) {
        choices.push(['“Paper mean I go home?”', () => speakAs('Acquisition Office', 'Clerk Lindner', 'Vault',
          'Good grief… no wonder nobody claimed you. Just stand where the guards point ' + daysLeftText() + '.',
          [['“Okay, nice shirt man.”', hide]])]);
      }
      if (s.origin === 'unverified') {
        choices.push(['“My file says UNVERIFIED. Let me tell you how I got here.”', () => {
          askOriginDialog('Clerk Lindner', 'Vault',
            'Very well, Subject 13 — just for curiosity’s sake. How do you claim you showed up outside Vault City wearing a Vault 13 jumpsuit?',
            (code) => {
              const lindnerDismiss = {
                voluntary: 'A self-proclaimed free traveler from “New Arroyo,” with no Vault 8 papers?',
                raided: 'Our patrols do not conduct “raids,” Subject 13; they detain undocumented vagrants for processing.',
                slaver: 'Vault City does not trade with slavers — we assume distressed debt contracts.',
                outsideBorn: 'Wasteland scavengers wearing Vault-Tec weave. Dreadfully irregular.',
                expelled: 'Expelled by your own enclave, yet you expect Vault City hospitality?',
                dontRemember: 'Convenient amnesia. Intake files do not vanish simply because your memory did.'
              }[code] || 'Remarkable story.';
              speakAs('Acquisition Office', 'Clerk Lindner', 'Vault',
                lindnerDismiss + ' Fascinating — and worth nothing without a Vault 8 Citizen to vouch for you. Your box stays UNVERIFIED.',
                [['“We’ll see about that.”', hide]]);
            });
        }]);
      }
      // Dark "Chief Servant" Betrayal Path — real dark Fallout 2 choice with irreversible Stacks fallout!
      if (!s.chiefServant && (state.bag.connarLedger || s.martaLedgerShown || s.pellLedgerShown || s.kessIntroDone)) {
        choices.push(['“I have Connar’s Ledger and the names of three Stacks cells organizing against the Council. What is that worth?”', () => {
          speakAs('Acquisition Office   /   Informant Offer', 'Clerk Lindner', 'Vault',
            'You found Connar’s rebel ledger?! Lower your voice! Hand that book and the names over to me right now — I’ll scrub your disciplinary file clean, pay you a hundred fifty caps, write you an Inner City Pass, and put you up for Chief Servant at Central Council. Think carefully: once Security sweeps the Stacks, nobody under those tarps will ever trust you again.',
            [
              ['Hand over Connar’s Ledger and name Marta Kowalski, Old Sneed, and Roxy.', () => {
                s.chiefServant = true;
                Travellers.witness('names');
                s.passRevoked = false;
                s.marshAlienated = true;
                delete state.bag.connarLedger;
                s.heat = 0;
                state.caps += 150;
                s.downtownCleared = true;
                state.bag.downtownPass = 1;
                addSolidarity('ledger', -3);
                addSolidarity('gate', -3);
                addSolidarity('bell', -3);
                audio.play('capClink');
                awardXP21(120, 'selling Connar’s Ledger to Clerk Lindner (Chief Servant path)');
                window.refreshZoneMarkers?.();
                update('BETRAYAL: You sold Connar’s Ledger to Lindner! Heat reset to 0, Inner Pass granted, Stacks solidarity shattered.');
                speakAs('Acquisition Office   /   Chief Servant Nominee', 'Clerk Lindner', 'Vault',
                  'Splendidly pragmatic, 13. Here are your one hundred fifty caps and an Inner Downtown Pass — your collar record stands wiped clean. Councilor Halvorsen will be thrilled to appoint you Chief Servant when Lot #09 convenes. I’d steer clear of Roxy on your way out.',
                  [['Pocket the 150 caps and Inner Pass.', hide]]);
              }, 'good'],
              ['“Forget I mentioned it.”', hide]
            ]);
        }, 'good']);
      }
      choices.push([isLowInt() ? '“Me owned like brahmin?”' : '“Call it what it is, Lindner — am I a slave?”', () => {
        speakAs('Acquisition Office   /   Charter Section 9', 'Clerk Lindner', 'Vault',
          'Watch that ugly word, 13 — especially with NCR observers walking Downtown. Slavery is what those savages in the Den practice. Under Charter Section 9, you are a bonded servant: sheltered under canvas, fed rations, permitted pocket coin from yard errands, and held in municipal trust until a Citizen assumes your contract. Entirely civilized.',
          [['Back.', () => shiftTalk('clerk')], ['“Sure, Lindner.”', hide]]);
      }]);
      choices.push(['“Who was Citizen Calloway, and why am I back on the auction block?”', () => {
        speakAs('Acquisition Office   /   Estate Lot #09', 'Clerk Lindner', 'Vault',
          'Citizen Calloway purchased Lot #09 two winters ago after patrol brought you in wearing Vault 13 blue with no Vault 8 papers. Instead of posting you to waste-scrubbing, Calloway kept you on light estate errands and filed a nuisance Charter objection — then died before the Council heard it. The NCR census just lifted the two-year estate freeze, so Central Council liquidates your bond ' + daysLeftText() + '.',
          [['Back.', () => shiftTalk('clerk')], ['“Got it.”', hide]]);
      }]);
      choices.push(['“Who is First Citizen of Vault City right now?”', () => {
        speakAs('Acquisition Office   /   Council Deadlock', 'Clerk Lindner', 'Vault',
          'The chair is presently vacant, 13. Former First Citizen Lynette retired years ago, and Senior Councilman McClure passed two winters back. With the NCR pressing annexation, Councilor Marsh’s faction and Councilor Halvorsen’s traditionalists have been deadlocked ever since — so Proconsul Mercer maintains protocol while the Council disputes every comma of Section 9.',
          [['Back.', () => shiftTalk('clerk')], ['“Explains a lot.”', hide]]);
      }]);
      choices.push(['“Who’s bidding on Lot #09 at Central Council?”', () => {
        speakAs('Acquisition Office', 'Clerk Lindner', 'Vault',
          'Councilor Adeline Marsh filed an estate inquiry — she was friendly with your late patron — while Councilor Halvorsen’s office prefers reassigning unverified stock to outer maintenance. NCR’s Deputy Commissioner Castellano has been poking around Downtown, too.',
          [['Back.', () => shiftTalk('clerk')], ['“Good to know.”', hide]]);
      }]);
      choices.push(['“How does a servant get past the Inner City checkpoint?”', () => {
        speakAs('Acquisition Office', 'Clerk Lindner', 'Vault',
          'Sergeant Stark enforces the Outer Courtyard gate strictly. Only Citizens, Annex-cleared staff, or bearers of an officially embossed Courtyard Day Pass may enter Inner Downtown or Central Council. My Annex desk locks promptly at twenty hundred.',
          [['Back.', () => shiftTalk('clerk')], ['“Understood.”', hide]]);
      }]);
      if (!isBurned('halvorsenSci') && (hasSkill('science', 20) || hasStat('IN', 6))) {
        choices.push([
          '“Your Annex terminal logs patrol raids on outside towns, doesn’t it?”',
          () => {
            const r = skillRoll16('science', 20);
            if (r.ok) {
              audio.play('skillOk');
              speakAs('Acquisition Office', 'Clerk Lindner', 'Vault',
                'Strictly confidential patrol manifests, servant — not that an unverified lot could lay a finger on them. You’d need Annex clearance to wake that terminal, and the signed paper ledgers stay locked in the cabinet beside it.',
                [['“Good to know.”', hide]]);
            } else {
              burn('halvorsenSci');
              addHeat(1, 'Clerk Lindner frowns and marks your collar number (+1 Heat).');
              speakAs('Acquisition Office', 'Clerk Lindner', 'Vault',
                'Watch your mouth, servant. You’ve got no business asking about city patrols—I’m flagging your collar.', [['Back off.', hide]], { forceExit: true });
            }
          }
        ]);
      }
      choices.push(['“I’ll check back before the auction.”', hide]);
      return localTalk('clerk', 'Acquisition Office   /   Vault City', 'Clerk Lindner', 'Vault', localGreeting(id,line), choices);
    }

    if (id === 'cook') {
      s.metMarta = true;
      if (s.chiefServant) {
        return speakAs('The Ledger   /   Marta Kowalski', 'Marta Kowalski', 'Skirt',
          'You sold Connar’s Ledger straight to Lindner for Citizen scraps. Security already grabbed two of Tessa’s runners. Walk away from me before I tell Roxy where you sleep.',
          [['Leave.', hide]]);
      }
      const deathNote = (pellDead ? 'Someone put Old Sneed in the dirt — the whole yard is terrified. ' : '') +
        (kessDead ? 'Roxy is dead, and half the Bell cell went underground. ' : '');
      const medGoodwill = (s.tailOutcome === 'followers' || s.chemDilemma === 'delivered')
        ? 'Word reached the cookfire about what you brought Dr. Lin at the Followers tent — maybe there’s more to you than Citizen blue. '
        : '';
      if (state.bag.raidLedger && !s.raidLedgerDelivered) {
        s.raidLedgerDelivered = true;
        addSolidarity('ledger', 2);
        s.cellChosen = s.cellChosen || 'ledger';
        awardXP21(100, 'delivering the Acquisition Raid Ledger to Marta Kowalski');
        update('Delivered the Raid Ledger to Marta Kowalski! Speak with Deputy Commissioner Castellano in Inner Downtown or lift the Notary Seal in the Outer Courtyard.');
        return speakAs('The Ledger   /   Marta Kowalski', 'Marta Kowalski', 'Skirt',
          deathNote + 'You actually copied the raid ledgers… dates, village names, bond numbers. If Deputy Commissioner Castellano sees this before the annexation vote, the Council can’t hide behind “unverified labor” anymore. Lift the brass Notary Seal from the Courtyard Field Post and our petition will be airtight.',
          [
            [isLowInt() ? '“More?”' : '“Can I ask you something else?”', () => reopenLocalNpc2274('cook', localSite() || ACTIVE_ZONE_ID)],
            ['“Then let’s make sure the ink holds.”', hide, 'good']
          ]);
      }
      if (s.raidLedgerDelivered) {
        const frictionNote = s.manifoldStatus === 'sabotaged'
          ? ' Word reached me you locked Gecko’s floodlight relay for Roxy. If The Bell burns the Courtyard gate, the NCR brings rifles instead of treaties — my legal case is hanging by a thread.'
          : s.rookBriefed
            ? ' I hear you briefed Deputy Commissioner Castellano. Smart leverage — just remember the NCR wants Vault City’s Auto-Docs first and servant rights second.'
            : '';
        const sealNote = deathNote + (s.sealDelivered
          ? 'With both the Raid Ledger and the brass Notary Seal, our petition is ready for the Central Council floor.'
          : state.bag.notarySeal
            ? 'You lifted the Courtyard Notary Seal? Hand it over — Tessa and I will stamp every page of the master petition.'
            : 'Tessa is copying your Raid Ledger pages inside The Stacks. Without Vault City’s brass Notary Seal from the Outer Courtyard Field Post, the Council will laugh the petition off the floor.') + frictionNote;
        const followChoices = [];
        if (state.bag.notarySeal && !s.sealDelivered) {
          followChoices.push(['Hand over the Vault City Notary Seal.', () => {
            s.sealDelivered = true;
            addSolidarity('ledger', 2);
            audio.play('skillOk');
            awardXP21(100, 'delivering the Vault City Notary Seal to Marta Kowalski');
            hide();
            update('Marta Kowalski stamps the master servant petition.');
          }, 'good']);
        }
        followChoices.push(['“How do we beat the Council legally?”', () => speakAs('The Ledger   /   Marta Kowalski', 'Marta Kowalski', 'Skirt',
          'Get past Sergeant Stark into Inner Downtown, put the evidence in NCR Deputy Commissioner Castellano’s lap, and stand your ground when they call Lot #09.',
          [['“Back.”', () => shiftTalk('cook')]])]);
        followChoices.push(['“I’ll stay in touch.”', hide]);
        return localTalk('cook','The Ledger   /   Marta Kowalski', 'Marta Kowalski', 'Skirt', sealNote, followChoices);
      }

      const originNod = s.origin === 'voluntary'
        ? 'Walking out of New Arroyo in a Vault 13 suit on your own and getting slapped with a Section 9 bond anyway — that proves Vault City doesn’t care about law, only labor. '
        : s.origin === 'outsideBorn'
          ? 'Born outside in hand-me-down vault blue — the Council hates admitting people like you exist. '
          : s.origin === 'expelled'
            ? 'Exiled by your own Vault 13 elders only to be collared by Vault 8 — no vault bloodline ever kept its promises. '
            : '';
      const frictionEarly = s.manifoldStatus === 'sabotaged'
        ? ' And don’t think I didn’t hear you rigged Gecko’s floodlights for Roxy. Violence hands the hardliners an excuse to lock the Stacks down.'
        : '';
      const greeting = deathNote + medGoodwill + originNod + (s.martaLedgerShown
        ? 'You’ve got Connar’s Ledger — now we need the Acquisition Raid Ledger off the Intake Terminal inside the Servant Processing Annex. Have you found a way past Gate Guard Vance yet?'
        : exposed && !medGoodwill
          ? 'You’ve got nerve walking near the Stacks wearing their blue, 13. Folks here look at a vault jumpsuit and see the people who hold their papers. Unless you’ve got something more useful than Citizen colors, keep moving.'
          : exposed
            ? 'Still wearing their vault blue, 13 — though helping Dr. Lin bought you a hearing here. What do you want?'
            : 'Smart move covering the vault blue — people in the Stacks breathe easier when they don’t see Citizen colors coming down the alley. What do you want?') + frictionEarly;
      const choices = [];
      if (state.bag.connarLedger && !s.martaLedgerShown) {
        choices.push([s.tomaDead && !s.tomaSaved ? 'Show Connar’s Ledger. “Found this in Connar’s locker. Your name’s on the first page.”' : 'Show Connar’s Ledger. “Toma sent me. Your name’s on the first page.”', () => {
          s.martaLedgerShown = true; addSolidarity('ledger', 1);
          audio.play('skillOk');
          update('Quest updated: Copy the Acquisition Raid Ledger inside the Servant Processing Annex.');
          speakAs('The Ledger   /   Marta Kowalski', 'Marta Kowalski', 'Skirt',
            'Connar’s book… I thought the Guard burned it. Listen: Connar failed because we fought three different wars. If we’re going to force Vault City to stop enslaving outsiders before the NCR moves in, we need hard proof of their raids. Get inside the Processing Annex and copy the raid ledger off the terminal.',
            [['“I’ll get the raid ledger.”', hide, 'good']]);
        }, 'good']);
      } else if (s.martaLedgerShown) {
        choices.push(['“What else can I do for The Ledger right now?”', () => speakAs('The Ledger   /   Marta Kowalski', 'Marta Kowalski', 'Skirt',
          'Two things. Slip past Vance into the Annex and pull their raid ledger off the intake terminal. Then head south to the Field Post and lift Taggart’s brass notary seal — without Vault City’s own stamp, the Council will laugh our petition off the floor.',
          [['“Got it.”', hide]])]);
      } else {
        choices.push(['“My re-auction is ' + daysLeftText() + '. Who runs the Stacks?”', () => {
          speakAs('The Ledger   /   Marta Kowalski', 'Marta Kowalski', 'Skirt',
            s.tomaDead
              ? 'Nobody “runs” the Stacks. Poor Toma died under that awning last night — if you haven’t checked his hand yet, do it before Security sweeps him up.'
              : 'Nobody “runs” the Stacks. If you’re looking for a lifeline, check on poor Toma slumped beneath the shack awning before the heat takes him — and maybe throw a jacket over that blue.',
            [['“I’ll check on Toma.”', hide, 'good']]);
        }]);
      }
      choices.push(['“Lindner insists we aren’t slaves — just ‘bonded servants.’ What’s the real difference?”', () => speakAs('The Ledger   /   Marta Kowalski', 'Marta Kowalski', 'Skirt',
        'Stationery. Free traders like Mira sign their own name and walk south at sundown. A bonded servant can’t rent a cot or cross a checkpoint without a Citizen’s ink. Back in Lynette’s day, Vault City at least kept its hands clean — quietly buying contracts off Den slavers or starving refugees at Allocation. It’s Halvorsen who started sending midnight patrol sweeps onto Modoc roads and staging Council-floor estate auctions to pad the headcount before the NCR counts heads.',
        [['Back.', () => shiftTalk('cook')], ['“Understood.”', hide]])]);
      choices.push(['“Tell me about Old Sneed and Roxy.”', () => speakAs('The Ledger   /   Marta Kowalski', 'Marta Kowalski', 'Skirt',
        'Old Sneed wants to smuggle families out through the old Gecko service tunnels. Roxy wants to cut Vault City’s power and burn the guard barracks. Both have nerve — neither thinks about what happens the morning after.',
        [['“Back.”', () => shiftTalk('cook')], ['“Understood.”', hide]])]);
      if (state.bag.connarHolotape && !s.martaHeardTape) {
        choices.push(['Play Connar’s Final Holodisk (2268) from the Overflow Cistern.', () => {
          s.martaHeardTape = true;
          addSolidarity('ledger', 2);
          audio.play('skillOk');
          awardXP21(40, 'sharing Connar’s Final Holodisk with Marta Kowalski');
          speakAs('The Ledger   /   Marta Kowalski', 'Marta Kowalski', 'Skirt',
            window.frontierExit?.charter?(s.kess_lock?'Six years I blamed Sneed’s boys. A laundry punch. Christ. Come help me take them a meal.':'That’s his voice. He clears the three of us. I’d have said someone in the Courtyard, but I didn’t see a sale either.'):
            'That’s… Connar’s voice. Six years I wondered if Sneed’s tunnel boys tipped Security off to save their own skins — and it was an outside Courtyard informant the whole time. Thank you, Thirteen. We needed to hear that.',
            [['“Keep the Stacks together.”', hide, 'good']]);
        }, 'good']);
      }
      if (s.origin === 'voluntary' && !(s.originPayoffUsed || {}).martaVoluntary) {
        choices.unshift(['“I left New Arroyo as a free traveler in my family’s Vault 13 suit — Section 9 doesn’t even legally cover me, Marta.”', () => {
          s.originPayoffUsed ||= {};
          s.originPayoffUsed.martaVoluntary = true;
          addSolidarity('ledger', 1);
          addRep2274('stacks', 1);
          state.profile.skills = { ...(state.profile.skills || {}), speech: Math.min(200, skillVal16('speech') + 5) };
          audio.play('skillOk');
          awardXP21(45, 'turning your voluntary New Arroyo departure into legal leverage with Marta Kowalski');
          update('Origin Payoff (Voluntary Departure): Marta sharpens your argument against Vault City’s bond rules (+5% Speech, +1 Ledger Solidarity)!');
          speakAs('The Ledger   /   Leverage', 'Marta Kowalski', 'Skirt',
            'Wait — you walked away from New Arroyo as a free traveler and they STILL stamped you “Vault 13 salvage”? That punches a hole straight through Halvorsen’s whole excuse. Keep those Charter clauses sharp — throw them right back in Taggart’s and Councilor Marsh’s faces.',
            [['“That’s real ammunition, Marta.”', hide]]);
        }]);
      }
      choices.push(['“Just passing through.”', hide]);
      return localTalk('cook', 'The Ledger   /   The Stacks', 'Marta Kowalski', 'Skirt', localGreeting(id,greeting), choices);
    }

    if (id === 'fitter') {
      s.metPell = true;
      if (s.chiefServant) {
        return speakAs('The Gate   /   Old Sneed', 'Old Sneed', 'LongHairJacket',
          'Security swept two cellar hatches ten minutes after you sold Connar’s book to Lindner. Stay away from my runners, Thirteen.',
          [['Step away.', hide]]);
      }
      // Permanent one-way manifold lock: rigging sabotage for Roxy burns Old Sneed's tunnel exodus permanently!
      if (s.manifoldStatus === 'sabotaged') {
        burn('pell');
        return speakAs('The Gate   /   Old Sneed', 'Old Sneed', 'LongHairJacket',
          'You rigged the Gecko pressure manifold to blow for Roxy?! Vault City engineers already traced the voltage spike into my bypass pipe! The quiet tunnel route is dead — take your business to The Bell, because The Gate is closed to you.',
          [['“I made my choice.”', hide]]);
      }
      const deathNote = (martaDead ? 'Marta Kowalski is dead… half the Stacks is locked indoors. ' : '') +
        (kessDead ? 'Somebody dropped Roxy in broad daylight. ' : '');
      if (s.conduitOpened && !s.conduitReported) {
        s.conduitReported = true;
        addSolidarity('gate', 2);
        s.cellChosen = s.cellChosen || 'gate';
        awardXP21(100, 'opening the Gecko maintenance conduit for Old Sneed');
        update('Old Sneed’s tunnel route is open! Watch out for Griggs down in the Maintenance Tunnels.');
        return speakAs('The Gate   /   Old Sneed', 'Old Sneed', 'LongHairJacket',
          deathNote + 'You broke the seal on the Annex conduit hatch? Bless your steady hands. That shaft joins right up with Rico’s cellar trapdoor ' + (s.workStreet?'by the Courtyard laundry':'inside The Stacks') + ' and runs straight toward Gecko’s cooling towers. Watch yourself down there — a mean scavenger named Griggs has been squatting near Connar’s old crates.',
          [
            [isLowInt() ? '“More?”' : '“Can I ask you something else?”', () => reopenLocalNpc2274('fitter', localSite() || ACTIVE_ZONE_ID)],
            ['“I’ll inspect the Gecko conduit below.”', hide, 'good']
          ]);
      }
      const pellNight = window.isNight2274() ? ' Good hour to move — night shift runs lean in Vault City.' : '';
      if (s.conduitReported) {
        return localTalk('fitter','The Gate   /   Old Sneed', 'Old Sneed', 'LongHairJacket',
          deathNote + (s.manifoldStatus === 'mapped'
            ? 'Trix sent word the bypass culvert turns clean. When Lot #09 opens inside Central Council, watch for my chalk mark on the rear floor hatch.'
            : 'The Annex shaft is unbolted. Get down into the Maintenance Tunnels and oil the bypass culvert valve — and don’t let Roxy talk you into wiring it to blow.') + pellNight,
          [
            ...(state.bag.tunnelMap ? [['“I found Connar’s Chalk Tunnel Map down below.”', () => speakAs('The Gate   /   Old Sneed', 'Old Sneed', 'LongHairJacket',
              'Hold onto that canvas. It traces every riser clear past the outer turrets.',
              [['“Good to know.”', hide]]), 'good']] : []),
            ['“Keep the line quiet.”', hide]
          ]);
      }

      const originHook = s.origin === 'raided'
        ? 'Heard an acquisition patrol dragged you in off the flats. That makes two of us who know what Vault City’s “civilization” looks like at three in the morning. '
        : s.origin === 'slaver'
          ? 'Bought off a Den slaver chain — half the families we move through the conduit started behind the same collar. '
          : s.origin === 'dontRemember'
            ? 'Doesn’t matter what’s missing from your memory, kid — only where your boots carry you past the wall. '
            : '';
      const suitNote = (s.pellLedgerShown
        ? 'The floor grate inside the Processing Annex drops straight onto the Gecko conduit. You’ll need heavy iron tools to break those rusted bolts.'
        : exposed
          ? 'That blue 13 on your back sticks out like a flare — guards love scanning it.'
          : 'Good thinking hiding the blue under wasteland leather.') + pellNight;
      const choices = [];
      if (!s.coatClaim && !state.bag.jacket && (s.returnGauge || s.tomaSpokeStacks)) {
        const favor = s.tomaSaved && s.tomaSpokeStacks && !s.caughtBy?.fitter;
        choices.push([favor ? '“Toma sent me for his spare coat.”' : 'Buy a patched shift coat for 12 caps.', () => {
          if (s.coatClaim || state.bag.jacket) return hide();
          if (!favor && state.caps < 12) return warn('The shift coat costs 12 caps.');
          if (!favor) state.caps -= 12;
          s.coatClaim = favor ? 'rescue' : 'paid';
          state.bag.jacket = 1;
          hide(); audio.play('pickup');
          update('Sneed hands over a patched leather jacket. “Better than a yellow target on your back.”');
        }]);
      }
      if (state.bag.connarLedger && !s.pellLedgerShown) {
        choices.push(['“Connar’s Ledger shows a tunnel under the Annex grate.”', () => {
          s.pellLedgerShown = true; addSolidarity('gate', 1);
          audio.play('skillOk');
          update('Old Sneed confirmed the Gecko conduit runs beneath the Processing Annex and The Stacks.');
          speakAs('The Gate   /   Old Sneed', 'Old Sneed', 'LongHairJacket',
            'Check the grate by the road. The same pipe feeds the Courtyard clinic. I left my wrench under the rain barrel by the Stacks cellar.',
            [['“I’ll look into it.”', hide, 'good']]);
        }]);
      }
      choices.push(['“They let us walk all over the Courtyard and Stacks — what stops someone from just hiking out the south gate?”', () => {
        speakAs('The Gate   /   Old Sneed', 'Old Sneed', 'LongHairJacket',
          'Twenty miles of flat alkali past the south road wire, kid. Between the road tallymen and Den bounty hunters collecting two hundred caps for every collared runner they drag back to Corrections, nobody makes ten miles on foot. You want out without a Citizen’s signature, you go underneath.',
          [['“Now I see why you dig.”', hide]]);
      }]);
      choices.push(['“What do you know about Gate Guard Vance?”', () => {
        speakAs('The Gate   /   Old Sneed', 'Old Sneed', 'LongHairJacket',
          'Lazy, proud, and hates filing paperwork. Lindner runs his Intake desk until twenty hundred sharp — know the routine if you try talking past him, because Vance only falls for a bluff once.',
          [['“Thanks, Sneed.”', hide]]);
      }]);
      if (state.bag.connarHolotape && !s.pellHeardTape) {
        choices.push(['Play Connar’s Final Holodisk (2268) from the Overflow Cistern.', () => {
          s.pellHeardTape = true;
          addSolidarity('gate', 2);
          audio.play('skillOk');
          awardXP21(40, 'sharing Connar’s Final Holodisk with Old Sneed');
          speakAs('The Gate   /   Old Sneed', 'Old Sneed', 'LongHairJacket',
            'Old Connar… died down in the overflow basin holding off Security so the rest of us could bolt. I blamed Roxy’s loud mouth for six straight years. Appreciate you bringing his voice back up to the light, kid.',
            [['“Rest easy, Sneed.”', hide]]);
        }, 'good']);
      }
      if (s.origin === 'raided' && !(s.originPayoffUsed || {}).pellRaided) {
        choices.unshift(['“An Acquisition patrol took me off the flats before dawn, Sneed — same way they take your neighbors.”', () => {
          s.originPayoffUsed ||= {};
          s.originPayoffUsed.pellRaided = true;
          addSolidarity('gate', 1);
          addRep2274('stacks', 1);
          state.bag.shot = (state.bag.shot || 0) + 1;
          s.tunnelTrapDisarmed = true;
          audio.play('skillOk');
          awardXP21(45, 'bonding with Old Sneed as an Acquisition raid survivor');
          update('Origin Payoff (Acquisition Raid): Old Sneed gifts a Stimpak and warns Trix to cut the tunnel crate tripwire (+1 Gate Solidarity)!');
          speakAs('The Gate   /   Raid Survivors', 'Old Sneed', 'LongHairJacket',
            'Dawn sweep with stun batons and blank collars… yeah, I know that exact bootprint, kid. Take one of my emergency Stimpaks — and here: I’ll tell Trix to cut Griggs’s copper tripwire on Connar’s tunnel crates before you go down there. Folks hauled in off the flats ought to watch each other’s backs.',
            [['“Appreciate it, Old Sneed.”', hide]]);
        }]);
      }
      choices.push(['“Stay low.”', hide]);
      return localTalk('fitter', 'The Gate   /   The Stacks', 'Old Sneed', 'LongHairJacket', localGreeting(id,deathNote + (isNpcDead('tomaStacks','stacksTenements')?'I had a coat here for Toma. Saved it too long. ':s.tomaDead?'Toma didn’t make it. I’ll miss him. ':
        s.tomaSpokeStacks&&!s.coatClaim?'Toma told me what you did for him. ':s.gaugeSeen&&!s.returnGauge?
          'Don’t trust that needle. Check the wash line under the Barracks eaves. ':originHook) + suitNote), choices);
    }
  };

  // 11. Wandering NPC Roxy (`walker21` — The Bell: attacks Chief Servant traitors, locks out if manifold mapped/tapped!)
  talkWalker21 = function () {
    if (!ready || inBattle() || state.room) return;
    if (window.checkHostileDialogueLockout2274('processingGate', 'walker21')) return;
    startAudio();
    if (!returningTalk2274) audio.play('talk');
    const s = st();
    const exposed = suitExposed();
    const foeDead = state.combat?.foe && state.combat.foe.hp <= 0;
    const martaDead = isNpcDead('cook', 'processingGate');
    const pellDead = isNpcDead('fitter', 'processingGate');

    if (s.chiefServant) {
      return speakAs('The Bell   /   Roxy', 'Roxy', 'Vest',
        'Lindner’s shiny new pet! You sold Connar’s Ledger and gave them our names — think that Inner Pass saves your hide out here?!',
        [
          ['“Back off, Roxy — I did what I had to survive.”', () => {
            window.startHostileEncounter('processingGate', 'walker21', 'Survive this, snitch!');
          }, 'bad'],
          ['Draw your weapon first.', () => {
            window.startHostileEncounter('processingGate', 'walker21', 'I knew you wore Citizen blue for a reason!');
          }, 'bad']
        ]);
    }
    if (s.manifoldStatus === 'mapped' || s.manifoldStatus === 'tapped') {
      burn('kess');
      return speakAs('The Bell   /   Roxy', 'Roxy', 'Vest',
        'Vex checked the conduit pressure — you locked the Gecko manifold for ' + (s.manifoldStatus === 'mapped' ? 'Old Sneed’s tunnel rats' : 'Marta’s lawyers') + '! The floodlight breaker won’t drop the grid now. Don’t come crawling to The Bell when the gavel falls.',
        [['Walk away.', hide]]);
    }
    if (s.manifoldStatus === 'sabotaged' && !s.bellRelayReported) {
      s.bellRelayReported = true;
      addSolidarity('bell', 2);
      s.cellChosen = s.cellChosen || 'bell';
      awardXP21(100, 'rigging the Gecko floodlight relay for Roxy');
      update('The Bell blackout uprising is primed for the Second Auction at Central Council.');
      return speakAs('The Bell   /   Roxy', 'Roxy', 'Vest',
        'You rigged the Gecko conduit relay? Now we’re talking. The second you throw the breaker inside Central Council, Vault City’s floodlights die, the perimeter turrets go blind, and The Bell tears the gate wide open.',
        [
          [isLowInt() ? '“More?”' : '“Can I ask you something else?”', () => reopenLocalNpc2274('walker21', localSite() || ACTIVE_ZONE_ID)],
          ['“Be ready for the signal.”', hide, 'good']
        ]);
    }
    const deathNote = (martaDead ? 'Marta Kowalski got gunned down — guess petitions don’t stop bullets. ' : '') +
      (pellDead ? 'Old Sneed’s dead too. Only steel left now. ' : '');
    const kessOrigin = (s.origin === 'raided' || s.origin === 'slaver')
      ? 'They dragged you off the road and stamped a lot number on your neck — still think polite petitions fix that? '
      : '';
    const kessFriction = s.rookBriefed
      ? ' Hear you’ve been trading paperwork with NCR’s Deputy Castellano too. Swap Vault City blue for a bear flag — same cage, cleaner ink.'
      : '';
    const line = deathNote + kessOrigin + (s.bellRelayReported
      ? 'The relay’s rigged and Vex has the fuses staged in the Stacks. Soon as they haul you onto the Council floor, throw the floodlight breaker console and we’ll burn Lot #09 to ash.'
      : exposed
        ? 'Get that Citizen blue out of my face, 13. Marta wants to sue our owners and Old Sneed wants to crawl through sewage. You want out of your auction? Cover those colors, grab real steel, and hit them where it hurts.'
        : s.kessIntroDone
          ? 'Get down into the Vault 8 Maintenance Tunnels beneath The Stacks or the Annex and rig the Gecko power relay. Once the floodlights drop, The Bell moves.'
          : 'Better. You look less like a Citizen’s pet in that gear. Connar’s ledger is old ink — the only paper Vault City respects is a dead power grid and a burned barracks.') + kessFriction;
    const choices = [];
    if (foeDead && !s.kessScorpRespect) {
      choices.push(['“That perimeter Radscorpion by the east fence is dead.”', () => {
        s.kessScorpRespect = true;
        addSolidarity('bell', 1);
        audio.play('skillOk');
        awardXP21(30, 'earning Roxy’s respect by dropping the Radscorpion');
        speakAs('The Bell   /   Roxy', 'Roxy', 'Vest',
          'Saw you drop it myself. Maybe you aren’t soft vault stock after all. Rig the Gecko floodlight relay below — we could use a steady hand when the auction starts.',
          [['“Count on it.”', hide, 'good']]);
      }, 'good']);
    }
    if (!s.kessIntroDone) {
      choices.push(['“You’re Roxy — The Bell. What’s your play?”', () => {
        s.kessIntroDone = true; addSolidarity('bell', 1);
        speakAs('The Bell   /   Roxy', 'Roxy', 'Vest',
          'Security locked a clinic courier’s 10mm inside the Annex evidence locker — lift it if you need real iron. Want to run with The Bell? Drop down into the service tunnels under the Stacks or the Annex and rig the Gecko power relay so we can kill Vault City’s floodlights on cue. Fair warning: wire that grid to blow, and Sneed’s quiet tunnel route is finished.',
          [['“I’ll keep that in mind.”', hide]]);
      }]);
    } else {
      choices.push(['“Where do I find your people in The Stacks?”', () => speakAs('The Bell   /   Roxy', 'Roxy', 'Vest',
        s.workStreet?'Vex is beside the left salvage shed in the Stacks. Rico’s cellar hatch is by the barrel outside the Courtyard barracks.':
        'Head west past the tarps into the Stacks. Vex is staging conduit fuses beside the salvage shed, and Rico’s cellar hatch drops straight down to the Gecko power pipes.',
        [['“Got it.”', hide]])]);
    }
    if (state.bag.connarHolotape && !s.kessHeardTape) {
      choices.push(['Play Connar’s Final Holodisk (2268) from the Overflow Cistern.', () => {
        s.kessHeardTape = true;
        addSolidarity('bell', 2);
        audio.play('skillOk');
        awardXP21(40, 'sharing Connar’s Final Holodisk with Roxy');
        speakAs('The Bell   /   Roxy', 'Roxy', 'Vest',
          window.frontierExit?.charter?'Marta looked at me like I got him killed. I’d have put money on a Courtyard rat. Listen again. Does he give a name?':
          '…Huh. Six years Marta looked at me like I got Connar killed — and it was some Courtyard rat trading schedules for a day pass. You actually crawled through the Cistern brood for this? Respect, Thirteen.',
          [['“Connar didn’t want you three tearing each other apart.”', hide]]);
      }, 'good']);
    }
    if ((s.bellRelayReported || s.manifoldStatus === 'sabotaged') && state.companion?.id !== 'kess') {
      choices.push(['“Watch my back through Vault City — join my party, Roxy.” (Companion)', () => {
        const lost=Travellers.lost(s,'kess');
        if(lost)return speakAs('The Bell','Roxy','Vest',lost,[['Back off.',hide]],{forceExit:true});
        if(!recruitCompanion2274('kess'))return;
        speakAs('The Bell   /   Roxy (Companion)', 'Roxy', 'Vest',
          'About time someone around here showed real spine. Loaded 10mm SMG ready — lead the way to Central Council, Thirteen!',
          [['“Stay sharp.”', hide]], { forceExit: true });
      }]);
    }
    if (s.origin === 'expelled' && !(s.originPayoffUsed || {}).kessExpelled) {
      choices.unshift(['“My Vault 13 elders threw me out the gate and Vault 8 put a collar on me — I’ve got zero love left for any Vault.”', () => {
        s.originPayoffUsed ||= {};
        s.originPayoffUsed.kessExpelled = true;
        addSolidarity('bell', 1);
        state.bag.molotov = (state.bag.molotov || 0) + 1;
        audio.play('skillOk');
        awardXP21(45, 'earning Roxy’s fierce respect as a Vault 13 exile');
        update('Origin Payoff (Vault 13 Exile): Roxy respects your grit and slips you a Molotov Cocktail (+1 Bell Solidarity)!');
        speakAs('The Bell   /   Roxy', 'Roxy', 'Vest',
          'Hah! Exiled by your own Vault 13 elders, collared by Lynette’s ghosts — now THAT I respect! Take one of my home-brewed Molotovs, Thirteen. Next time a Vault door slams in your face, melt the hinges.',
          [['Pocket the Molotov Cocktail.', hide]]);
      }]);
    }
    choices.push(['“Why does seeing my Vault 13 jumpsuit bother everyone in the Stacks?”', () => speakAs('The Bell   /   Roxy', 'Roxy', 'Vest',
      'Because to every servant under these tarps, blue-and-yellow means the Citizens behind the blast wall who stamp lot numbers on our necks. Doesn’t matter if your back says 13 instead of 8—to half the Stacks you look like a Citizen’s favorite pet until you throw wasteland leather over it or draw blood for your own side.',
      [['“Fair enough.”', hide]])]);
    choices.push(['“Easy, Roxy. I’m just looking around.”', hide]);
    localTalk('walker21', 'The Bell   /   The Stacks', 'Roxy', 'Vest', line, choices);
  };

  // 12. Yard Gate (`hatch`), Storm Grate (`pump`), & Checkpoint Terminal (`console`)
  window.useProcessingDoor2274=(open,toggle)=>{
    if(open)return toggle();
    if(!st().annexAccess&&!state.bag.annexCard&&!isNpcDead('keeper','processingGate'))return inspectHatch();
    if(courtMap())return toggle();
    show('Processing Gate','Annex checkpoint','Records in front. Work detail through to the Annex.',[
      ['Enter the Processing Annex.',()=>{hide();inspectHatch();}],
      ['Open the records office.',()=>{hide();toggle();}],['Step back.',hide]]);
  };
  inspectHatch = function () {
    const s = st();
    if (s.annexAccess || state.bag.annexCard || isNpcDead('keeper', 'processingGate')) {
      return crossDoor(true);
    }
    const night = window.isNight2274();
    const opts = [];
    if (!isJammed('gateLatch') && hasSkill('lockpick', night ? 15 : 25)) {
      opts.push([
        night
          ? 'Use the dark floodlight shadow to slip the checkpoint latch quietly.'
          : 'Try slipping the checkpoint latch while Vance looks away.',
        () => {
          const r = skillRoll16('lockpick', night ? 15 : 25);
          if (r.ok) {
            s.annexAccess = true;
            audio.play('unlock');
            awardXP21(40, 'picking the Servant Processing gate');
            hide();
            crossDoor(true);
          } else {
            jam('gateLatch');
            addHeat(2, 'The solenoid trips an alarm chirp — Vance locks down the Annex keypad (+2 Heat)!');
            audio.play('locked');
            show('Servant Processing Gate', 'Keypad Locked Out',
              'The solenoid trips with a loud chime and flips to red manual override. Vance glares from the guard booth — picking this latch is out of the question now.',
              [['Talk to Gate Guard Vance.', () => { hide(); talk(); }], ['Step back.', hide]]);
          }
        }
      ]);
    }
    opts.push(['Talk to Gate Guard Vance.', () => { hide(); talk(); }]);
    opts.push(['Step back.', hide]);
    audio.play('locked');
    show('Servant Processing Gate', 'Locked Checkpoint Gate',
      isJammed('gateLatch')
        ? 'Heavy riveted blast doors seal the Servant Processing Annex. The red manual lockout light blinks steadily — you will need an Annex Clearance Card (or Vance out of the way).'
        : night
          ? 'Heavy riveted blast doors seal the Servant Processing Annex. Under nightfall, floodlight shadows fall straight across the keypad while Gate Guard Vance checks the perimeter.'
          : 'Heavy riveted blast doors seal the Servant Processing Annex. Gate Guard Vance watches the approach.', opts);
  };

  window.readWashGauge2274=()=>{
    const s=st();
    if(!s.conduitChecked||!(state.bag.connarLedger||s.pellLedgerShown||s.docketRead||s.lockerUnlocked||s.gaugeSeen))
      return update('The cover is down. Check the chalk on the storm grate beside the pipe.');
    if(s.returnGauge)return update('The blockage is in the Annex.');
    s.gaugeSeen=true;
    show('Water detail','Return line',
      'The needle sits at zero. A bent stop could give a false reading. The pipe bears the same green cross as the Courtyard clinic.',
      [['Follow the pipe.', () => {hide();update('Check the rinse line at the Courtyard clinic.');}]]);
  };
  inspectPump = function () {
    const s = st();
    s.conduitChecked = true;
    const opts = [];
    if (!s.returnGauge && !s.gaugeSeen && (state.bag.connarLedger || s.pellLedgerShown || s.docketRead || s.lockerUnlocked)) {
      opts.push(['Lift the cover under the two chalk ticks.', () => {
        if(street()){
          hide();
          return window.triggerZonePropClick('gauge');
        }
        s.gaugeSeen=true;
        show('Water detail','Return line',
          'The needle sits at zero. A bent stop could give a false reading. The pipe bears the same green cross as the Courtyard clinic.',
          [['Follow the pipe.', () => {hide();update('Check the rinse line at the Courtyard clinic.');}]]);
      }]);
    }
    opts.push(...life.at('stormGrate','Storm grate'),['Step away.', hide]);
    show('Processing Gate', 'Storm grate',
      s.conduitOpened ? 'Air rises from the open shaft.'
        : s.returnGauge ? 'The clinic drain backs up here. The blockage is in the Annex.'
        : s.gaugeSeen ? 'The pipe leads to the Courtyard clinic.'
        : street()?'Two chalk marks on the cover match the locker. The counter lists your work detail.'
        : 'Two chalk marks on the cover match the locker. The gate terminal lists your yard detail.', opts);
  };

  terminal = function () {
    const s = st();
    const opts = [];
    if (!s.docketRead) {
      opts.push(['Check Auction Schedule — Lot #09.', () => {
        s.docketRead = true;
        audio.play('skillOk');
        awardXP21(15, 'checking Lot #09 on the gate terminal');
        show('Checkpoint ID Terminal', 'Auction Schedule — Lot #09', '', [['Back to main screen.', () => terminal()], ['Disconnect.', hide]],
          '<div class="tube">AUCTION SCHEDULE &nbsp; / &nbsp; LOT #09<br>' +
          'FORMER OWNER: CITIZEN CALLOWAY (DECEASED)<br>' +
          'REGISTERED BIDDER: COUNCILOR ADELINE MARSH (REFORMIST)<br>' +
          'NCR OBSERVER: DEPUTY COMMISSIONER F. CASTELLANO<br>' +
          'LOCATION: CENTRAL COUNCIL HALL — INNER CITY<br>' +
          'YARD NOTE: CHECK RETURN GAUGE / YARD GRATE / TWO CHALK TICKS</div>');
      }]);
    }
    opts.push(['Disconnect.', hide]);
    const heroName = (state.profile?.name || 'Thirteen').trim().toUpperCase();
    const heroAge = Number.isInteger(state.profile?.age) ? state.profile.age : 25;
    show('Checkpoint ID Terminal', 'Vault City Registry — Read Only', '', opts,
      '<div class="tube">VAULT CITY SERVANT YARD &nbsp; / &nbsp; DAY ' + s.day + ' OF 3<br>' +
      'SUBJECT: ' + heroName + ' (AGE ' + heroAge + ' · SUIT: VAULT 13 [CLERICAL TAG]) &nbsp; | &nbsp; STATUS: ' + (s.act1Outcome ? 'DECIDED' : 'AUCTION PENDING') + '<br>' +
      'LOT 09 • YARD DETAIL: STACKS / YARD / BARRACKS<br>' +
      'ASSIGNED BY: LINDNER • REPORT TO INTAKE FOR ROLL CALL<br>' +
      'ORIGIN: ' + originLabel(s.origin).toUpperCase() + '<br>' +
      'SUIT: ' + (suitExposed() ? 'EXPOSED VAULT 13 BLUE (HIGH SCRUTINY)' : 'COVERED (' + outfit().toUpperCase() + ')') + '<br>' +
      (s.patronCharterFound ? 'CITIZEN CALLOWAY ARTICLE IV CHARTER ON FILE<br>' : '') +
      'SECURITY ALERT: ' + (s.heat >= 5 ? 'HIGH' : s.heat >= 3 ? 'ELEVATED' : 'NOMINAL') + '</div>');
  };

  // 13. Indoor Servant Processing Annex Interactions (`houseAction` — jammed lockouts & loud wrench noise!)
  houseAction = function (id,station) {
    const s = st();
    if (id === 'hatch') return crossDoor(false);

    if (id === 'console') {
      const recordLedger = (xp, reason) => {
        if (!s.raidLedgerRewarded) awardXP21(xp, reason);
        s.raidLedgerRewarded = s.raidLedgerCopied = true;
        state.bag.raidLedger = 1;
      };
      const openArmory = () => {
        hide();
        state.annexStock ??= {...window.SERVANTS_STORES.annex};
        loot22('armory', 'Confiscated Security Locker', state.annexStock);
      };
      // One physical stock, including any player deposits. Picking or
      // forcing the lock spends the same opportunity as a signed release.
      const settlement = station!=='annexLocker' && s.conduitOpened && s.returnGauge && !s.annexArmoryOpen && !s.returnPaid && !state.annexStock;
      const arms = settlement
        ? ['File the completed water detail at the intake console.', () => {
            const file = giveBack => {
              if (s.returnPaid || s.annexArmoryOpen || state.annexStock) return hide();
              s.returnPaid = giveBack ? 'clinic' : 'claim';
              s.annexArmoryOpen = true;
              state.annexStock = giveBack ? {} : {...window.SERVANTS_STORES.annex};
              if (!giveBack) { addRep2274('followers',-1);
                if(station){hide();return update('Release signed. Collect the parcel from the security locker.');}
                return openArmory(); }
              state.caps += 12;
              addRep2274('followers', 2); addRep2274('stacks', 1); addKarma2274(5);
              hide(); update('The courier gets her pistol back. The clinic pays 12 caps. She adds your number to the Inner Gate delivery book.');
            };
            show('Intake console', 'Unclaimed property',
              'Water runs again. You can claim the courier’s impounded pistol and two rounds or send them back. The clinic needs a runner.',
              [['Sign for the parcel yourself.', () => file(false)],
               ['Return it to the clinic courier for 12 caps.', () => file(true)],
               ...life.at('dispatch','Dispose of impounded property'),['Decide later.', hide]]);
          }]
        : s.annexArmoryOpen
        ? ['Search the confiscated weapons locker.', openArmory]
        : ['Inspect the locked Security evidence locker.', () => {
            const lopts = [];
            if (!isJammed('annexLocker') && (hasSkill('lockpick', 35) || hasSkill('science', 35))) {
              lopts.push(['Pick the electronic tumbler lock on the evidence locker.', () => {
                const r = skillRoll16(hasSkill('lockpick', 35) ? 'lockpick' : 'science', 0);
                if (r.ok) {
                  s.annexArmoryOpen = true;
                  audio.play('unlock');
                  awardXP21(45, 'cracking the Processing Annex evidence locker');
                  openArmory();
                } else {
                  jam('annexLocker');
                  addHeat(1, 'The evidence locker tumbler jams into lockout (+1 Heat)!');
                  audio.play('locked');
                  show('Processing Annex', 'Locker Lockout Triggered', 'The electronic security tumbler clicks into permanent lockout. Only heavy steel leverage can break it open now.', [['Back.', () => houseAction('console',station)], ['Step away.', hide]]);
                }
              }]);
            }
            if (state.bag.wrench) {
              lopts.push(['Pry the steel evidence locker hasp open with your Wrench.', () => {
                s.annexArmoryOpen = true;
                s.annexLoudBreak = true;
                addHeat(2, 'Metal shears loudly as the evidence locker bursts open — Vance will hear that outside!');
                audio.play('pickup');
                openArmory();
              }]);
            }
            lopts.push(['Leave it sealed.', station?hide:() => houseAction('console')]);
            audio.play('locked');
            show('Processing Annex', 'Locked Security Evidence Locker',
              isJammed('annexLocker')
                ? 'A heavy Vault City Security locker bolted beside the terminal. The electronic tumbler blinks red in lockout — only a heavy wrench will pry it open now.'
                : 'A heavy Vault City Security locker bolted beside the terminal holds a courier’s sidearm. A work release needs a clear shaft and a confirmed fault at the clinic.', lopts);
          }];
      if(station==='annexLocker')return arms[1]();
      const release=!station||station==='annexConsole'&&settlement?[arms]:[];
      if (state.correctionsStock?.raidLedger) {
        return show('Acquisition Intake Terminal','Print held by Corrections',
          'A copy has already been issued against this bond. Claim it at the Corrections property locker.',[...release,['Step back.',hide]]);
      }
      if (s.raidLedgerCopied) {
        return show('Acquisition Intake Terminal', 'Raid Ledger Copied',
          'You already extracted the Acquisition Office raid schedules.',
          [...release, ['Disconnect.', hide]]);
      }
      const opts = [];
      if (station!=='annexFiles' && !isJammed('annexTerminal') && (hasSkill('science', 35) || hasStat('IN', 7))) {
        opts.push(['Bypass the prompt and print a copy of the Acquisition Raid Ledger.', () => {
          const r = skillRoll16('science', 0);
          if (r.ok) {
            audio.play('skillOk');
            recordLedger(65, 'copying the Acquisition Raid Ledger');
            hide();
            update('You extract and print the Acquisition Raid Ledger.');
          } else {
            jam('annexTerminal');
            addHeat(2, 'Access prompt rejected — audit lockout freezes the Annex terminal (+2 Heat)!');
            audio.play('denied');
            show('Processing Annex   /   Acquisition Office', 'Terminal Audit Lockout',
              'The terminal buzzes loudly and locks out to an amber security prompt. You will have to get the physical hardcopy from the olive filing cabinet beside it instead.',
              [['Back to desk.', () => houseAction('console',station)], ['Step away.', hide]]);
          }
        }]);
      }
      if (station!=='annexConsole' && !isJammed('annexCabinet') && (hasSkill('lockpick', 35) || hasStat('AG', 7))) {
        opts.push(['Pick the lock on the olive bond filing cabinet beside the terminal.', () => {
          const r = skillRoll16('lockpick', 0);
          if (r.ok) {
            audio.play('pickup');
            recordLedger(65, 'lifting the Acquisition Raid Ledger from the cabinet');
            hide();
            update('You pick open the filing cabinet and lift the Acquisition Raid Ledger.');
          } else {
            jam('annexCabinet');
            audio.play('denied');
            update('Your pick snaps inside the olive filing cabinet lock, jamming it shut!');
            show('Processing Annex   /   Acquisition Office', 'Filing Cabinet Jammed',
              'The brass wafer lock jams solid around a bent pin. Only the terminal override or a heavy wrench will get the raid ledger now.',
              [['Back to desk.', () => houseAction('console',station)], ['Step away.', hide]]);
          }
        }]);
      }
      if (station!=='annexConsole' && state.bag.wrench) {
        opts.push(['Force the olive filing cabinet latch open with your Wrench.', () => {
          s.annexLoudBreak = true;
          addHeat(2, 'The cabinet latch pops with a sharp metallic crack — Vance will hear that outside!');
          audio.play('pickup');
          recordLedger(50, 'forcing the filing cabinet for the Acquisition Raid Ledger');
          hide();
          update('You force open the filing cabinet and grab the Acquisition Raid Ledger.');
        }]);
      }
      if(station==='annexFiles')return show('Acquisition Office','Bond filing cabinet',
        isJammed('annexCabinet')?'The lock has jammed.':'The filing cabinet is locked.',[...opts,['Step away.',hide]]);
      opts.push(...release, ['Disconnect.', hide]);
      return show('Processing Annex   /   Acquisition Office', 'Acquisition Intake Terminal', '', opts,
        '<div class="tube">ACQUISITION OFFICE &nbsp; / &nbsp; RESTRICTED LEDGER<br>' +
        'RECENT ENTRIES: MODOC OUTSKIRTS (+4), KLAMATH TRAIL (+2)<br>' +
        'LOT #09 (VAULT 13): STATUS — UNVERIFIED<br>' +
        'RE-AUCTION LOT #09 — SCHEDULED ' + daysLeftText().toUpperCase() +
        (isJammed('annexTerminal') ? '<br><span style="color:#f4a261">TERMINAL LOCKED — AUDIT ALERT LOGGED</span>' : '') + '</div>');
    }

    if (id === 'pump') {
      if (s.conduitOpened) {
        return show('Maintenance Corridor', 'Gecko Conduit Hatch (Unsealed)',
          'The hazard-striped floor grate is unbolted and swings open onto an iron maintenance ladder dropping into the Vault 8 service tunnels below.',
          [
            ['Climb down into Vault 8 Maintenance Tunnels.', () => {
              hide();
              window.travelToZone('maintenanceTunnels', [895, 395], false, shaft);
            }],
            ['Close hatch quietly.', hide]
          ]);
      }
      const opts = [];
      if (state.bag.wrench) {
        opts.push(['Use the Wrench to silently unbolt the conduit hatch.', () => {
          s.conduitOpened = true;
          audio.play('skillOk');
          awardXP21(60, 'unsealing the Gecko maintenance conduit');
          update('The wrench breaks the four bolts quietly! The shaft is open. Check the intake console for a work release.');
          show('Maintenance Corridor', 'Gecko Conduit Hatch (Unsealed)',
            'The heavy wrench breaks all four bolts without a sound. The grate swings open onto an iron maintenance ladder descending into the Vault 8 service tunnels.',
            [
              ['Climb down into Vault 8 Maintenance Tunnels.', () => { hide(); window.travelToZone('maintenanceTunnels', [895, 395], false, shaft); }],
              ['Leave it ready for now.', hide]
            ]);
        }]);
      }
      opts.push(...life.at('sump','Conduit housing'),['Leave it sealed.', hide]);
      return show('Maintenance Corridor', 'Sealed Gecko Conduit Grate',
        'Four rusted bolts. One still has good threads. A heavy wrench would do it.', opts);
    }
  };

  // 13a. Authentic Fallout 2 Unnamed Crowd Floating Barks & Inner Downtown Weapon Enforcement
  function ambientCrowdLines(role, zoneId) {
    const s = st();
    const exp = suitExposed();
    const night = typeof window.isNight2274 === 'function' && window.isNight2274();
    if (role === 'citizen') {
      if (s.citizenshipPassed) {
        return [
          'Heard you passed Mercer’s exam… impossible.',
          'I’m feeling double-plus good. You?',
          'Standards really have shifted since First Citizen Lynette.',
          'Watch where you’re walking, please.'
        ];
      }
      if (s.heat >= 5) {
        return [
          'Security ought to sweep that bondservant back outside!',
          'Unclassified troublemakers in Inner Downtown… appalling.',
          'Keep your hands where the guards can see them, outsider.'
        ];
      }
      return exp ? [
        'Vault 13? How delightfully primitive.',
        'Pathetic. Don’t track dust onto the pavement.',
        'I’m feeling double-plus good. You?',
        'Keep moving, outsider. Citizens have business here.',
        'Honestly, letting a bondservant wear Vault blue…'
      ] : [
        'Keep moving, outsider.',
        'I’m feeling double-plus good. You?',
        'Pathetic. Stay on the brick lanes.',
        'Have you noticed how few children live here lately?',
        'The NCR thinks it can buy Vault City with forms.'
      ];
    }
    if (role === 'guard') {
      if (night) {
        return [
          'Curfew is in effect. Move along, outsider.',
          'Keep your collar visible after twenty hundred.',
          'Weapons holstered and hands clear.'
        ];
      }
      return s.heat >= 5 ? [
        'Flagged collar on the street. Don’t make me draw.',
        'One false step and you’re headed to Corrections.',
        'Keep moving, Thirteen. I’m watching you.'
      ] : [
        'Free traders left line — bondservants wait behind the stripe.',
        'Keep your weapons holstered inside Vault City.',
        'Two hundred caps on any runaway collar past the south post.',
        'Don’t say “slavery” near NCR observers — say bonded service.'
      ];
    }
    if (role === 'servant') {
      if (s.chiefServant) {
        return [
          'Keep walking, Lindner’s snitch.',
          'Hope Lindner’s caps spend warm…',
          'Eyes down, everyone — Chief Servant coming through.'
        ];
      }
      return exp ? [
        'Careful flashing Citizen blue down here, Thirteen.',
        'Second auction’s ' + daysLeftText() + '. Keep your head low.',
        'Unchained for errands, owned past the wire — same old deal.',
        'Don’t miss Lindner’s roll call or Vance marks your collar.'
      ] : [
        'Allocation shift starts before dawn again.',
        'Caravaneers walk out the south arch; we stay inside the wire.',
        'Keep your voice low near the guards.',
        'Good move covering that blue weave.'
      ];
    }
    if (role === 'resident') {
      return [
        'Turrets keep the raiders out — if you can pay the levies.',
        'Citizens treat free outsiders poorly; servants have it worse.',
        'Careful near Old Skeev’s booth at The Spittoon.',
        'Heard the NCR’s taking Vault City by vote before winter.'
      ];
    }
    if (role === 'caravanGuard') {
      return [
        'Long road from Redding — brahmin are half-dead.',
        'Watch your gear; Den runners skim loose packs.',
        'Heard gunfire up near the northern ridge last dusk.',
        'Cassidy’s outfit still runs the cleanest route south.'
      ];
    }
    // bar patron
    return [
      'Drink’s watered down, still beats Vault City’s synthetic tap.',
      'Don’t roll bone dice with Red unless your eyes are sharp.',
      'Saw a man in black power armor near Redding — nobody believed me.',
      'Back-alley pit opens after twenty hundred if your knuckles itch.'
    ];
  }

  window.confrontDowntownWeapon2274 = function confrontDowntownWeapon2274(zId, guard, drawnWep) {
    if (modal.open || inBattle() || !guard) return;
    audio.play('denied');
    const wepName = goods[drawnWep]?.name || 'weapon';
    const isOuter = zId === 'processingGate' || zId === 'outerCourtyard';
    const zoneLabel = zId === 'processingGate' ? 'Processing Gate'
      : zId === 'outerCourtyard' ? 'Outer Courtyard'
      : zId === 'vcCouncil' || zId === 'vcCouncilChamber' ? 'Council District'
      : zId === 'vcVault8Interior' ? 'Vault 8'
      : 'Vault City Inner Downtown';
    const speaker = guard.id === 'keeper' ? 'Gate Guard Vance' : 'Vault City Guard';
    const repeats = st().ordinance4Violations || 0;
    st().ordinance4Violations = repeats + 1;
    const warnPrefix = repeats > 0 ? 'You were already warned — ' : '';
    const body = isOuter
      ? 'Halt, servant! ' + warnPrefix + 'Carrying a drawn ' + wepName + ' in ' + zoneLabel + ' violates Vault City Ordinance 4. Bondservants keep tools stowed out of sight until a patrol says otherwise. Put it away now!'
      : 'Halt, outsider! ' + warnPrefix + 'Carrying a drawn ' + wepName + ' inside ' + zoneLabel + ' is a Class I security offense. Holster it immediately and step clear!';
    speakAs('Vault City Ordinance 4   /   Drawn Weapon', speaker, 'Vault', body,
      [
        ['Holster your weapon immediately. “Easy, officer — putting it away.”', () => {
          state.hands[state.active] = null;
          if (typeof renderSlot === 'function') renderSlot();
          if (typeof renderScene16 === 'function') renderScene16();
          audio.play('tick');
          hide();
          if (repeats >= 1) addHeat(1, speaker + ' logs a repeat Ordinance 4 infraction (+1 Heat).');
          update('You stow your ' + wepName + ' out of sight. ' + speaker + ' lowers his rifle.');
        }, 'good'],
        ...(state.caps >= 25 ? [['Pay a 25-cap municipal citation and holster your weapon.', () => {
          state.caps -= 25;
          state.hands[state.active] = null;
          if (typeof renderSlot === 'function') renderSlot();
          audio.play('capClink');
          hide();
          update('Paid 25-cap ordinance fine and stowed your ' + wepName + '.');
        }]] : []),
        ['“Make me holster it.” (Combat)', () => {
          addHeat(2, 'You refuse to holster your weapon in ' + zoneLabel + ' (+2 Heat)!');
          if (guard.id === 'keeper') {
            startCombat(false, getNpcCombatant('keeper', 'processingGate'));
          } else {
            window.startHostileEncounter(zId, guard.id, 'Armed hostile inside Vault City! Weapons free!');
          }
        }, 'bad']
      ]);
  };

  // Only independently collected findings count. A recovered badge opens
  // the case but supplies none of the three corroborations.
  const findings = s => ['doorLog','knife','autopsy'].filter(k=>s.murderClues?.[k]).length;

  function willingWitness(s) {
    return s.joraFreed && !s.dellaLeft && s.dornResolved!=='soldJora' && !isNpcDead('prisonerJora','vcDowntown');
  }
  function stillInCell() {
    const s=st();
    return !s.joraFreed && s.dornResolved!=='soldJora' && !isNpcDead('prisonerJora','vcDowntown');
  }

  // 13b. Multi-Zone Interactive NPC & Prop Dialog Dispatcher (all custom zones — authentic Fallout 2 prose & hidden skill gating!)
  // The counter, a cash sale and the stock check all read the same till.
  // Restock takes its baseline before the first sale, including on an old save.
  function courtStock(id, make) {
    state.merchants ??= defaultMerchants21();
    const stock = state.merchants[id] ??= make();
    tickMerchantRestock2274();
    return stock;
  }
  function clinicStock() {
    return courtStock('lin', () => ({name:'Followers Clinic', actorKey:'outerCourtyard:followersMedic',
      barter:30, caps:45, bag:{antidote:2, healingPowder:2}}));
  }
  function stallStock(s) {
    return courtStock('bram', () => ({name:'Bram — Courtyard Trader', barter:40, caps:550,
      bag:{ammo:s.bramRestockedDay2?4:3, pistol:1, wrench:1, shot:s.bramRestockedDay2?3:2,
        soda:2, jacket:1, spear:1}}));
  }
  function clinicQuestions(s, choices, helpedHer) {
    const low=isLowInt();
    const tell=line=>speakAs('Followers Clinic','Dr. Lin','Skirt',line,[['“Thanks, Doc.”',hide]]);
    if (s.chemDilemma==='exposed') return;
    if (s.metToma || s.tomaSaved || s.tomaDead) {
      const gone=s.tomaDead || isNpcDead('tomaStacks','stacksTenements');
      choices.push([low?'“Toma?”':'“What about Toma?”',()=>tell(
        gone?'I put his name on the sheet. They asked for a number. I put his name again.'
        :s.tomaSaved?'Keep him warm. If the wash boss asks, I ordered bed rest. In writing, if he can read.'
        :hasSkill('doctor',30)?'You know shock. Keep him flat and bind him now, by the wash. You can spare the stim.'
        :hasSkill('firstAid',35)?'You know enough to bind that cut. Press and hold. Do it there, before the day’s out.'
        :'Get a Stimpak to him under the shelter today. Don’t drag him all the way here.')]);
    }
    if (state.hp===state.maxHP || (!helpedHer && state.caps<25)) {
      choices.push([low?'“Me hurt?”':'“Do I need stitches?”',()=>tell(
        state.hp===state.maxHP?'No holes I didn’t expect. Out of the chair, please.'
        :s.courtyardAutoDocFixed?'Short on caps? The machine works again. Get in. I’ll mind your boots.'
        :'I need twenty-five for clean thread and saline. Patch it yourself if you’ve got steady hands — or bring me a scorpion tail so I can cook antivenom.')]);
    }
    if ((s.rep?.followers||0)<=-6) return;
    if (window.isNight2274()) {
      choices.push(['“Can I buy medicine?”',()=>tell('Emergencies all night. The dispensary opens at six. Citizens ring a bell up there. Down here, just yell.')]);
      return;
    }
    choices.push([low?'“Buy medicine.”':'“Trade for medicine.”',()=>{
      clinicStock();
      openBarter21('lin',()=>runZoneAction('outerCourtyard','followersMedic'));
    },'','barter']);
    if (state.caps>=35 && clinicStock().bag.antidote) {
      choices.push(['Buy a vial of Radscorpion Antidote (35 caps).',()=>{
        const stock=clinicStock();
        if (!stock.bag.antidote || state.caps<35) return hide();
        if (!--stock.bag.antidote) delete stock.bag.antidote;
        stock.caps+=35;
        state.caps-=35;
        state.bag.antidote=(state.bag.antidote||0)+1;
        audio.play('capClink');
        hide();
        update('Bought Radscorpion Antidote from Dr. Lin (35 caps).');
      }]);
    }
  }
  function freightNotice() {
    const c=life.current();
    if (c.q.freight) return 'The pay slip is gone. Two little holes where it was pinned.';
    if (c.s.act1Outcome || ['caravanMira','caravanScout','courtyardTrader'].some(id=>c.dead(id,'outerCourtyard')))
      return 'No more hands wanted for this load.';
    if (c.q.lift) return 'Weight recorded. Settle with the caravan master in the Courtyard from day two.';
    if (c.d.hoist) return 'Check the three extra sacks at the hitch south of the wash. Or ask Bram for help.';
    return c.low ? 'Bram first. Then Mira. Heavy bags. Pay on day two.' :
      'Load checker wanted. See Bram inside the shop by the cattle pen, then Mira on the freight run. Pay from day two. No road pass comes with the job.';
  }
  function stallQuestions(s) {
    const low=isLowInt(),stock=stallStock(s), n=stock.bag.shot||0;
    const quote=n?'Stimpaks left: '+n+'. '+merchantBuyPrice21('shot',stock.barter,'bram')+' caps each.':'Last stim’s gone.';
    const more=[];
    const tell=line=>speakAs('General Store','Bram','LongHairJacket',line,[['“Thanks.”',hide]]);
    if (s.courtScraps?.bread) more.push([low?'“Bread for two?”':'“Who’s the second loaf for?”',()=>tell(
      'My shelf boy. He takes one home. I call it spoilage and they leave it off his bond.')]);
    if (hasSkill('barter',35)) more.push(['“What’s a used wrench worth?”',()=>tell(
      'I’ll allow '+playerSellPrice21('wrench',stock.barter,'bram')+' caps. Put it on the table. Ask for the change, I’m forgetful.')]);
    more.push([low?'“Work?”':'“Anyone hiring at the rail?”',()=>{
      const c=life.current();
      const whenPay=s.day>=2?'today':'tomorrow';
      const reply=c.q.freight?'Slip’s already pulled — Mira settled that load.'
        :(c.s.act1Outcome||['caravanMira','caravanScout','courtyardTrader'].some(k=>c.dead(k,'outerCourtyard')))?'No more hands wanted for this load.'
        :c.q.lift?('Weight’s on the books. Catch the caravan master in the Courtyard '+(s.day>=2?'now — he’s paying out.':'tomorrow when the Redding drivers settle.'))
        :c.d.hoist?'Check those three extra sacks at the hitch south of the wash, or flag me down if you need a hand.'
        :c.low?('Me first, then Mira. Heavy sacks. Caps '+whenPay+'.')
        :('Caravan master needs a load checker. Start here by the cattle pen, then run tallies to Mira on the freight lane. Pays '+whenPay+' — and no road pass comes with the job.');
      tell(reply);
    }]);
    more.push(['“Back to the counter.”',()=>runZoneAction('outerCourtyard','courtyardTrader')],['“I’ll pass.”',hide]);
    speakAs('General Store','Bram','LongHairJacket',quote+
      (isNpcDead('followersMedic','outerCourtyard')?'':' Short? Lin sells powder in daylight. It’ll fuzz your sight.'),more);
  }

  window.runZoneAction = function runZoneAction(zoneId, id) {
    const prevZA = activeZoneAction2274;
    activeZoneAction2274 = { zoneId, id };
    try {
      return runZoneActionInner(zoneId, id);
    } finally {
      activeZoneAction2274 = prevZA;
    }
  };
  function runZoneActionInner(zoneId, id) {
    const s = st();
    if (s.imprisoned && !(zoneId === 'vcDowntown' &&
        ['forceFieldEmitter','correctionsGuard','prisonerJora'].includes(id))) {
      return warn('Cell B is sealed. Talk to Barkus or inspect the force-field relay.');
    }
    startAudio();
    if (typeof isNpcDead === 'function' && isNpcDead(id, zoneId)) {
      const deadT = getNpcCombatant(id, zoneId);
      if (deadT) return openNpcCorpseLoot(deadT);
    }
    const zActor = window.SERVANTS_ZONES?.[zoneId]?.zoneActors?.find(a => a.id === id);
    if (window.checkHostileDialogueLockout2274(zoneId, id, zActor)) return;
    conversationActor = {zone: zoneId, actor: zActor};
    // Keep the originating actor through synchronous nested replies only.
    queueMicrotask(() => { conversationActor = null; });
    if (zActor?.work) {
      const work = zActor.work, choices = [];
      if (work.shop) choices.push(['Let’s trade.', () => {
        const key = 'booth-' + id;
        state.merchants ??= defaultMerchants21();
        state.merchants[key] ??= {...structuredClone(work.shop), name:zActor.name, actorKey:zoneId+':'+id};
        openBarter21(key, () => runZoneAction(zoneId,id));
      }, '', 'barter']);
      // A shift can offer a task even when the worker has no barter till.
      const prepared=dailyOptions(id,zoneId,zActor.role,zActor.name,zActor.skin);
      if (!work.conversation && !choices.length && !prepared.length) {
        if (life.contact(id, { title: zActor.role, name: zActor.name, skin: zActor.skin, line: work.reply })) return;
        return barkNpc(zoneId, id, work.greeting?.() || work.reply);
      }
      choices.push(['Walk away.', hide]);
      return localTalk(id,zActor.role,zActor.name,zActor.skin,work.reply,choices,undefined,prepared);
    }
    if(zoneId==='maintenanceTunnels'&&['tunnelLurker','tunnelCache'].includes(id)&&
        s.districtLife?.challenges?.griggs==='leaving'&&!isNpcDead('tunnelLurker',zoneId)){
      s.districtLife.challenges.griggs=true;
      return challenge('griggs',zoneId,'tunnelLurker','So much for walking away!');
    }
    if(zoneId==='vcSpittoon'&&id==='redGambler'&&s.districtLife?.challenges?.red==='leaving'){
      s.districtLife.challenges.red=true;
      return challenge('red',zoneId,id,'You just ran out of chances!');
    }
    const contactLine2274 = {
      barracksServant: 'Keep your voice down by the bunks, Thirteen — what do you need?',
      caravanMira: 'Quickly — I’ve got Redding harnesses to check before dusk.',
      tessaStacks: 'Keep your head low near the cookfire. What’s the word?',
      ricoStacks: 'Make it quick — I’m supposed to be watching this alley, not chatting.',
      vexStacks: 'You’ve got news for The Bell, or just kicking up dust?'
    }[id] || 'Need something?';
    if (zActor && (zActor.ambientRole || ['barracksServant','caravanMira','tessaStacks','ricoStacks','vexStacks'].includes(id))
        && !(s.chiefServant && ['barracksServant','tessaStacks','ricoStacks','vexStacks'].includes(id))
        && !(id==='caravanMira' && (isNpcDead('courtyardTrader',zoneId)||
          state.dog?.dead&&state.dog.reported&&getNpcCombatant(id)?.alerts?.[state.dog.key]===2))
        && !(id==='tessaStacks' && state.bag.notarySeal && !s.sealDelivered)
        && !(id==='vexStacks' && s.manifoldStatus==='sabotaged' && !s.bellRelayReported && !isNpcDead('walker21','processingGate'))
        && !state.npcCombat?.[npcKey(zoneId,id)]?.shaken
        && life.contact(id,{name:zActor.name,skin:zActor.skin,line:contactLine2274})) return;
    if (zActor?.ambientRole) {
      return barkNpc(zoneId, id, ambientCrowdLines(zActor.ambientRole, zoneId));
    }

    if (zoneId === 'outerCourtyard') {
      if (id === 'courtyardTrader') {
        const returning=s.metBram;
        s.metBram=true;
        const suitLine = suitExposed()
          ? 'Thirteen? Keep that collar down. You buying or selling?'
          : 'Happy Harry used to run this corner. His prices were worse.';
        const nightLine = window.isNight2274() ? ' Quiet shift tonight — Field Post clerks already locked up.' : '';
        const bramChoices = [
          ['“Let’s see what supplies you’re trading.”', () => {
            const stall = stallStock(s);
            const consign = (flag, stock) => {
              if (stall[flag]) return;
              stall[flag] = true;
              for (const [id,n] of Object.entries(stock)) stall.bag[id] = (stall.bag[id] || 0) + n;
            };
            if (s.downtownCleared) consign('cityLot', {leather:1,smg10:1,ammoAP:6,opticKit:1,huntingRifle:1,fmj223:3});
            if (s.downtownCleared) consign('citySupplies', {mine:2,dynamite:1,antidote:2,throwingSpear:2});
            if (s.vault8Access) consign('vaultLot', {combat:1,plasmaPistol:1,smallCell:6,laserRifle:1,fusionCell:5});
            openBarter21('bram', () => runZoneAction('outerCourtyard', 'courtyardTrader'));
          }, '', 'barter'],
          [isLowInt()?'“How much? Work?”':'“What’s left? I could use work, too.”',()=>stallQuestions(s)],
          ['“Quiet word — got anything off the manifest? Chems or real liquor?”', () => {
            if ((s.rep?.caravan||0)<=-3||s.districtLife?.acts.orderedOff)
              return speakAs('General Store','Bram','LongHairJacket',
                s.districtLife?.acts.orderedOff?'You’re the one who named Mira. Nothing under here for you.':'People watch you. You can use the front of the wagon.',
                [['“All right.”',hide]]);
            const trusted = s.bramUnderUnlocked || window.isNight2274() || hasSkill('barter', 45) || hasSkill('speech', 45) || hasSkill('steal', 40) || isBurned('bramScam') || (!suitExposed() && s.heat <= 2);
            if (!trusted) {
              return speakAs('Outer Courtyard   /   General Store', 'Bram', 'LongHairJacket',
                'Keep it down! Stark’s patrols still sweep the open stalls, and I’m not prying up false slats in broad daylight for a collared stranger in Vault blue. Try me after dark — or once you look less like a patrol magnet.',
                [['“Fair enough.”', () => runZoneAction('outerCourtyard', 'courtyardTrader')]]);
            }
            s.bramUnderUnlocked = true;
            state.merchants ??= defaultMerchants21();
            state.merchants.bramUnder ??= {
              name: 'Bram — False-Bottom Feed Crate (Off-Manifest)',
              barter: 48,
              caps: 320,
              bag: { whiskey: 2, mentats: 2, buffout: 1, jet: 1 }
            };
            speakAs('Outer Courtyard   /   General Store', 'Bram', 'LongHairJacket',
              'Lower your voice and lean by the brahmin-feed barrel. Stark’s patrols only check the open table out here — anything with a chemical kick rides under bolted slats. Keep it buried in your pack before you walk anywhere near the Inner Gate.',
              [
                ['Inspect the false-bottom crate quietly.', () => openBarter21('bramUnder', () => runZoneAction('outerCourtyard', 'courtyardTrader')), 'good'],
                ['“Maybe later.”', () => runZoneAction('outerCourtyard', 'courtyardTrader')]
              ]);
          }]
        ];
        if (isLowInt()) {
          bramChoices.push(['“Trade shiny circles for boom-sticks? Shiny lizard stick?”', () => speakAs('Outer Courtyard   /   General Store', 'Bram', 'LongHairJacket',
            'Heh — iguana-on-a-stick’s two stalls down, pal. Keep your fingers off my rifle rack and point at what you want to buy.', [['“Okay, hat man!”', hide]])]);
        }
        if (s.origin === 'outsideBorn' && !(s.originPayoffUsed || {}).bramOutside) {
          bramChoices.push(['“My folks wore this Vault 13 blue out on the caravan roads — I grew up outside the walls, same as you.”', () => {
            s.originPayoffUsed ||= {};
            s.originPayoffUsed.bramOutside = true;
            state.profile.skills = { ...(state.profile.skills || {}), barter: Math.min(200, skillVal16('barter') + 6) };
            state.bag.ammo = (state.bag.ammo || 0) + 10;
            addRep2274('stacks', 1);
            audio.play('skillOk');
            awardXP21(40, 'sharing wasteland caravan roots with Bram');
            update('Origin Payoff (Born Outside): Bram shares road-trading savvy (+6% Barter, +10× 10mm JHP)!');
            speakAs('Outer Courtyard   /   Road Kin', 'Bram', 'LongHairJacket',
              'Well I’ll be damned — a real wasteland kid in hand-me-down vault blue! Thought you stepped straight off an air-scrubbed floor. Take ten spare 10mm rounds on the house, and remember this: never quote a Courtyard driver your real floor price on the first pass.',
              [['“Safe roads, Bram.”', hide]]);
          }]);
        }
        // Classic Fallout 2 wasteland scam trap: 45 caps for a bogus "Vault 8 storm-drain bypass map"!
        if (!isBurned('bramScam')) {
          bramChoices.push(['“You mentioned a quiet shortcut into Inner Downtown?”', () => {
            const scamOpts = [];
            if (state.caps >= 45) {
              scamOpts.push(['Pay Bram 45 caps for the Vault 8 storm-drain bypass map.', () => {
                state.caps -= 45;
                burn('bramScam');
                audio.play('capClink');
                speakAs('Outer Courtyard   /   General Store', 'Bram', 'LongHairJacket',
                  'Pleasure doing business with a fresh vault face! Here’s your map — no refunds past the yellow rope!',
                  [['Unfold the map.', () => {
                    hide();
                    audio.play('denied');
                    update('You unfold Bram’s “map” — it’s a stained pre-war brahmin-feed flyer! You were hustled out of 45 caps.');
                  }]]);
              }]);
            }
            if (hasStat('IN', 7) || hasSkill('barter', 45) || hasStat('PE', 7)) {
              scamOpts.push(['“Vault 8 storm drains are welded solid above the Gecko pipe, Bram. Save the scam for NCR tourists.”', () => {
                burn('bramScam');
                audio.play('skillOk');
                awardXP21(35, 'calling out Bram’s Courtyard scam');
                update('Called out Bram’s hustle! He tipped you off about Dr. Hollis diverting meds in Inner Downtown.');
                speakAs('Outer Courtyard   /   General Store', 'Bram', 'LongHairJacket',
                  'Ha! Sharp eyes under that collar. All right, no hard feelings — free tip then: Dr. Hollis inside Inner Downtown has been sweating bullets near the medical depot trying to slip Vault 8 fever meds out to Dr. Lin. Worth a look once you pass Stark.',
                  [['“Now that’s useful.”', hide]]);
              }]);
            }
            scamOpts.push(['“Keep your shortcuts.”', hide]);
            speakAs('Outer Courtyard   /   General Store', 'Bram', 'LongHairJacket',
              'Lean in, friend. Got a genuine, pre-war Vault 8 storm-drain bypass chart right under Sergeant Stark’s boots. Normally eighty caps — for a Vault 13 face, forty-five caps cash, right now.', scamOpts);
          }]);
        }
        if (state.bag.tail && !s.tailOutcome) {
          bramChoices.push(['“Interested in a fresh radscorpion venom tail?”', () => {
            delete state.bag.tail;
            s.tailOutcome = 'bram';
            state.caps += 85;
            state.bag.ammo = (state.bag.ammo || 0) + 4;
            audio.play('capClink');
            awardXP21(50, 'selling the Radscorpion venom tail to Bram');
            update('Sold the Radscorpion Tail to Bram for 85 caps and 4× 10mm JHP.');
            speakAs('Outer Courtyard   /   General Store', 'Bram', 'LongHairJacket',
              'Intact venom gland?! Caravans heading to New Reno pay double for these. Eighty-five caps and four hollow-points — deal of the day. Shame for Dr. Lin over at the Followers tent, though.',
              [['Pocket 85 caps and 4× 10mm JHP.', hide]]);
          }]);
        }
        if (state.bag.enclaveFragment) {
          bramChoices.push(['“Ever seen a black power-armor comm shard like this one?”', () => speakAs('Outer Courtyard   /   General Store', 'Bram', 'LongHairJacket',
            'Keep that black composite under your coat! That’s an old Navarro-grade military relay shard — drivers coming south from Redding swear an unmanned hill transmitter is still looping “America the Beautiful” and encrypted squad codes on that exact band. Someone’s still maintaining it out there.',
            [['“Good to know.”', hide]])]);
        }
        bramChoices.push(['“You’re not a Citizen either — how do Courtyard traders stay free while I wear a collar?”', () => speakAs('Outer Courtyard   /   General Store', 'Bram', 'LongHairJacket',
          'Easy: I pay Vault City’s stall tariff, sleep outside the Inner Wall, and keep Redding caravan papers in my boot so Acquisition can’t call me “unverified.” Citizens tolerate free outsiders because somebody has to haul meat and brass out here. Bonded servants? You’re city property on paper — though whatever errand caps you scrape together spend just fine at my counter. Least you’re paying in Hub water-backed caps and not worthless NCR paper since the Brotherhood hit their gold reserves down south.',
          [['“Good to know.”', hide]])]);
        bramChoices.push(['“Heard any talk about Enclave patrols out west?”', () => speakAs('Outer Courtyard   /   General Store', 'Bram', 'LongHairJacket',
          'Shh — keep your voice down. Acquisition guards love blaming “Enclave infiltrators” whenever they want to toss a servant bunk. Still… a Redding driver swore he saw four figures in black bug-eyed power armor watching a brahmin road at dusk.',
          [['“Thanks for the warning.”', hide]])]);
        bramChoices.push(['“Catch you later, Bram.”', hide]);
        return localTalk('courtyardTrader', 'Outer Courtyard   /   General Store', 'Bram', 'LongHairJacket',
          localGreeting(id,isNpcDead('caravanMira',zoneId)?'Mira’s gone. I’m packing up as soon as I can.':
            s.rep?.vaultCity<0?'Keep the guards away from my wagon.':
            returning?(window.isNight2274()?'Last sale before I turn in.':'Back again? I can trade.') : suitLine+nightLine),
          bramChoices);
      }
      if (id === 'followersMedic') {
        s.metLin = true;
        const helpedHer = !s.districtLife?.acts.lockedDoor && (s.rep?.followers||0)>-3 &&
          (s.tailOutcome === 'followers' || s.chemDilemma === 'delivered' || (s.rep?.followers||0)>=6);
        const originNote = s.origin === 'dontRemember'
          ? 'Blank intake sheet? Head trauma does that — or Vault City’s intake chems. Either way, you’re still a person, not a lot number. '
          : '';
        const intro = originNote + (s.chemDilemma === 'delivered'
          ? 'Dr. Hollis’s Auto-Doc cartridges already broke two fevers in the Stacks. Whatever you need patched up, my kit is free for you.'
          : s.chemDilemma === 'exposed'
            ? 'Heard Security hauled Dr. Hollis off in irons inside Downtown. If you turned him in for a bounty, keep walking — we’ve got sick kids running out of time out here.'
            : 'I don’t care whether your jumpsuit says 8 or 13 — I care who’s bleeding. The Followers clinic runs on scavenged gauze while Vault City burns expired Auto-Doc medpacks behind the inner wall.');
        const fOpts = [];
        if(s.gaugeSeen&&!s.returnGauge)fOpts.push([s.linDrain?'“How do I test the drain again?”':'“Is your wash water running?”',()=>{
          s.linDrain=true;
          speakAs('Followers Clinic','Dr. Lin','Skirt',
            'It comes in. Getting rid of it’s the problem. The Auto-Doc under the eaves has a rinse display. Or fill the tank by hand and watch the tube.',
            [['“I’ll take a look.”',hide]]);
        }]);
        if(s.returnGauge&&!s.returnPaid&&!s.annexArmoryOpen)fOpts.push([s.linAsked?'“What did they take from your runner?”':'“The drain backs up under the Annex.”',()=>{
          s.linAsked=true;
          speakAs('Followers Clinic','Dr. Lin','Skirt',
            'Tell Vance. If you clear it, see if they’ll release my runner’s pistol. She won’t go back out unarmed.',
            [['“I’ll ask.”',hide]]);
        }]);
        if (state.bag.autoDocMeds && s.chemDilemma === 'smuggled') {
          fOpts.push(['Hand over Dr. Hollis’s Diverted Auto-Doc Medpack.', () => {
            delete state.bag.autoDocMeds;
            s.chemDilemma = 'delivered';
            addSolidarity('ledger', 2);
            addSolidarity('gate', 1);
            addRep2274('followers', 3);
            addKarma2274(30);
            audio.play('skillOk');
            awardXP21(110, 'smuggling Vault 8 Auto-Doc meds to Dr. Lin');
            update('Delivered Dr. Hollis’s Auto-Doc Medpack to Dr. Lin! Stacks solidarity surged and clinic care is now free.');
            speakAs('Outer Courtyard   /   Followers Tent', 'Dr. Lin', 'Skirt',
              'Sealed Vault 8 antibiotic cartridges — still cold! You risked Sergeant Stark’s checkpoint to bring these through the wall? Half the Stacks will remember this. Come to my table anytime you’re bleeding — no charge.',
              [['“Put them to use, Doctor.”', hide]]);
          }, 'good']);
        }
        if (state.bag.tail && !s.tailOutcome) {
          fOpts.push(['Give Dr. Lin the Perimeter Radscorpion Tail to synthesize Stacks antivenom.', () => {
            delete state.bag.tail;
            s.tailOutcome = 'followers';
            state.bag.shot = (state.bag.shot || 0) + 1;
            state.bag.antidote = (state.bag.antidote || 0) + 1;
            addSolidarity('ledger', 1);
            addSolidarity('gate', 1);
            addRep2274('followers', 2);
            addKarma2274(15);
            audio.play('skillOk');
            awardXP21(85, 'giving the Radscorpion tail to Dr. Lin for Stacks antivenom');
            update('Dr. Lin brews Stacks antivenom from the Radscorpion tail! Stacks trust increased.');
            speakAs('Outer Courtyard   /   Followers Tent', 'Dr. Lin', 'Skirt',
              'Fresh venom gland! I can cook six vials of antivenom out of this for the fence sweepers — takes the edge off watching someone walk up in Vault blue. Here, take one of our spare Stimpaks, and my clinic is free for you.',
              [['Take the Stimpak.', hide]]);
          }, 'good']);
        }
        if (state.hp < state.maxHP && s.chemDilemma !== 'exposed') {
          if (helpedHer) {
            fOpts.push(['“Could use some stitches, Doctor.”', () => {
              state.hp = state.maxHP;
              renderVitals();
              audio.play('skillOk');
              speakAs('Outer Courtyard   /   Followers Tent', 'Dr. Lin', 'Skirt',
                'Sit still — clean dressing and antiseptic. On the house after what you did for the Courtyard.', [['“Thanks, Dr. Lin.”', hide]]);
            }]);
          } else if (state.caps >= 25) {
            fOpts.push(['Pay 25 caps for medical treatment (full HP).', () => {
              state.caps -= 25;
              state.hp = state.maxHP;
              renderVitals();
              audio.play('capClink');
              speakAs('Outer Courtyard   /   Followers Tent', 'Dr. Lin', 'Skirt',
                'Twenty-five pays for the thread. Citizens get a bill. Servants get to watch me count. There, try bending it.', [['“Appreciate it.”', hide]]);
            }]);
          }
        }
        if (Object.keys(state.chems?.addicted || {}).length > 0 && s.chemDilemma !== 'exposed') {
          const dCost = helpedHer ? 0 : 40;
          if (state.caps >= dCost) {
            fOpts.push(['“Dr. Lin, I’m hooked on wasteland chems — can you detox me?” (' + (dCost ? dCost + ' caps' : 'Free') + ')', () => {
              state.caps -= dCost;
              cureAddiction2274();
              audio.play('skillOk');
              update('Dr. Lin purged your chem addictions!');
              speakAs('Outer Courtyard   /   Followers Clinic', 'Dr. Lin', 'Skirt',
                'Flush it slow with saline and bitterroot tea… there. Your cravings should clear by dusk. Stay off New Reno’s Jet if you want to make it past your auction.',
                [['“Appreciate it, Doctor.”', hide]]);
            }]);
          }
        }
        clinicQuestions(s, fOpts, helpedHer);
        fOpts.push(['“How do Vault City’s rules actually divide people out here?”', () => speakAs('Outer Courtyard   /   Followers Tent', 'Dr. Lin', 'Skirt',
          'Three rungs, Thirteen — look at my shelf and you’ll see all three. Inside Vault 8 sit First-Tier Citizens with Auto-Docs and sterile saline. Out here in the Courtyard, free traders buy gauze if they’ve got caps. Down in the Stacks, Section 9 servants boil rags for each other because the city owns their backs, not their fevers.',
          [['“That makes the picture clear.”', hide]])]);
        fOpts.push(['“What supplies are you shortest on?”', () => speakAs('Outer Courtyard   /   Followers Tent', 'Dr. Lin', 'Skirt',
          'Two things: Radscorpion venom sacs to synthesize antivenom for the Stacks, and real broad-spectrum antibiotics from Vault 8’s medical depot inside Inner Downtown. One of their supply officers — Dr. Hollis — used to slip us surplus before Security tightened the Inner Gate.',
          [['“I’ll keep my eyes open.”', hide]])]);
        if (s.origin === 'dontRemember' && !(s.originPayoffUsed || {}).linAmnesia && s.chemDilemma !== 'exposed') {
          fOpts.unshift(['“My Vault City intake file is blank — I don’t remember how I got here, just waking up in processing.”', () => {
            s.originPayoffUsed ||= {};
            s.originPayoffUsed.linAmnesia = true;
            state.hp = state.maxHP;
            state.bag.mentats = (state.bag.mentats || 0) + 1;
            renderVitals();
            audio.play('skillOk');
            awardXP21(50, 'letting Dr. Lin diagnose your Vault City intake amnesia');
            update('Origin Payoff (Blank Memory): Dr. Lin detects Vault City amnesia-sedative, heals you free, and gives you Mentats!');
            speakAs('Outer Courtyard   /   Followers Medical Exam', 'Dr. Lin', 'Skirt',
              'Hold still under my penlight… fresh puncture bruising beneath your collar and sluggish pupils. That wasn’t an old head blow — Acquisition dosed you with an amnesic sedative when they pulled you back into processing after Calloway died. Take these pre-war Mentats to clear the fog, and pull your own chart on a Vault 8 Auto-Doc if you ever get inside.',
              [['Take the Mentats.', hide]]);
          }]);
        }
        fOpts.push(['“Stay safe, Doctor.”', hide]);
        return localTalk('followersMedic', 'Outer Courtyard   /   Followers of the Apocalypse', 'Dr. Lin', 'Skirt', localGreeting(id,
          s.chemDilemma?intro:s.returnPaid==='clinic'?'She made it back. Stark has your name for the delivery run.':
          s.returnPaid==='claim'?'My runner’s going out unarmed. I hope that pistol was worth it.':
          s.linDrain&&!s.returnGauge?'Try the tank under the eaves. Watch the drain tube.':
          isNpcDead('tomaStacks','stacksTenements')?'I heard. You got him back to the fire. Sometimes that’s as far as it goes.':
          s.tomaSaved?'Toma’s breathing easier. Thanks for stopping.':s.tomaDead?'We lost Toma. Who else needs help?':intro), fOpts);
      }
      if (id === 'caravanMira') {
        if(isNpcDead('courtyardTrader',zoneId))return barkNpc(zoneId,id,'Bram’s gone. The wagon stays shut.');
        if(state.dog?.dead&&state.dog.reported&&getNpcCombatant(id)?.alerts?.[state.dog.key]===2)
          return barkNpc(zoneId,id,'That dog slept under our wagon.');
        return barkNpc('outerCourtyard', id, [
          isNpcDead('innerGateGuard', 'outerCourtyard') ? 'Nobody’s checking passes up north.' : 'Day passes? Stark, northwest gate.',
          'Redding freight goes on my wagon.',
          'My token gets me out with the wagons.'
        ]);
      }
      if (id === 'barracksServant') {
        return barkNpc('outerCourtyard', id, s.chiefServant
          ? ['You sold us out. Stay off my bunk.', 'Wash your own sheets.']
          : ['Hands are raw from the lye vats. Same sheets, same soap, every sunrise.',
             'Try walking past the south road wire with a live collar — patrol brings you back in irons.',
             'No work detail? Allocation keeps you locked behind the bars.',
             'Two winters under a lot number. They call it “bond service” so Citizens sleep cleaner.',
             suitExposed() ? 'I’d cover that Vault blue if I were you.' : 'Field Post shuts at twenty hundred.']);
      }
      if (id === 'fieldClerk') {
        const opts = [];
        if (!s.stampLifted && !isBurned('taggart') && (hasSkill('speech', 45) || hasStat('CH', 7) || hasStat('IN', 8))) {
          opts.push(['“Councilor Marsh sent me to inspect your pass stamp — hand it over.”', () => {
            const r = skillRoll16('speech', -5);
            if (r.ok) {
              s.stampLifted = true;
              state.bag.notarySeal = 1;
              audio.play('skillOk');
              awardXP21(75, 'bluffing Clerk Taggart for the Vault City Notary Seal');
              update('Clerk Taggart nervously hands over the spare Vault City Notary Seal.');
              speakAs('Courtyard Field Post', 'Clerk Taggart', 'Vault',
                'Councilor Marsh? Ah — right away, yes, take the spare brass stamp and tell her my books are spotless!',
                [['Pocket the Notary Seal.', hide]]);
            } else {
              burn('taggart');
              addHeat(2, 'Clerk Taggart sees straight through your bluff and flags your collar (+2 Heat)!');
              audio.play('denied');
              speakAs('Courtyard Field Post', 'Clerk Taggart', 'Vault',
                'Nice try, servant. Councilor Marsh sends Citizens on Council errands — not unverified bondservants. Back behind the yellow line before I call Stark.',
                [['Step back.', hide]], { forceExit: true });
            }
          }]);
        }
        opts.push(['“Why did that caravaneer sign a slip and walk off while I wait behind the yellow stripe?”', () => speakAs('Courtyard Field Post', 'Clerk Taggart', 'Vault',
          'Because Mira carries free freight papers from Redding, servant. She signs for a parcel and walks out the south arch at dusk. You are Estate Lot #09 — you don’t sign anything without a Citizen’s counter-signature, and you don’t leave the Courtyard until Central Council decides who holds your contract.',
          [['Step back.', hide]])]);
        opts.push(['“What’s the word on the NCR annexation vote?”', () => speakAs('Courtyard Field Post', 'Clerk Taggart', 'Vault',
          courtMap() && !s.act1Outcome && !s.vcLockdown
            ? 'Castellano wants a head count for the NCR. Halvorsen wants “city property” at the top. Same bunk tally. Your wash tag gets you back to barracks. Work releases go through Intake. I stamp till eight.'
            : 'Castellano’s NCR people have been counting every servant in the Courtyard. Halvorsen’s crowd insists servants are “city property,” not slaves. Frankly, I just stamp what hits my desk until eight o’clock.',
          [['Step back.', hide]])]);
        opts.push(['“Never mind.”', hide]);
        return localTalk('fieldClerk', 'Courtyard Field Post', 'Clerk Taggart', 'Vault',
          isBurned('taggart')
            ? 'You already tried pulling a fake Council errand on me once, Thirteen. Stay behind the stripe until shift change.'
            : 'Keep behind the yellow line, servant. Unless you’re bringing pass requests from the Inner Gate or checking on an auction transfer, move along.', opts);
      }
      if (id === 'inspectorKrell') {
        const resolveLoyalty = (xp, reason, heatDelta, grantFrag = true) => {
          s.loyaltyTestDone = true;
          if (grantFrag) {
            s.enclaveFragmentFound = true;
            state.bag.enclaveFragment = 1;
          }
          addHeat(heatDelta, reason);
          if (xp) awardXP21(xp, 'resolving Inspector Krell’s Enclave Loyalty Test');
          window.refreshZoneMarkers?.();
          if (typeof renderScene16 === 'function') renderScene16();
        };
        const opts = [];
        if (hasSkill('science', 35) || hasSkill('speech', 45) || hasStat('IN', 7)) {
          opts.push(['“Hold on — that warrant’s missing a Council Notary seal, and that black relay’s burned out. You’re fishing for an arrest.”', () => {
            const sk = hasSkill('science', 35) ? 'science' : 'speech';
            const r = hasStat('IN', 8) ? { ok: true } : skillRoll16(sk, 0);
            if (r.ok) {
              audio.play('skillOk');
              addSolidarity('ledger', 1);
              resolveLoyalty(85, 'Inspector Krell folds his unsealed warrant and backs off — Heat dropped by 2!', -2, true);
              speakAs('The Loyalty Test   /   Outer Courtyard', 'Inspector Krell', 'Vault',
                'Tch — clever bondservant. Fine! Take the dead scrap out of my evidence pouch and keep your mouth shut around Deputy Commissioner Castellano’s observers. Your collar flag is cleared.',
                [['Pocket the Cracked Enclave Relay Fragment.', () => { hide(); update('Recovered Cracked Enclave Relay Fragment.'); }]]);
            } else {
              addHeat(2, 'Inspector Krell snaps his pistol free — no second chances!');
              window.startHostileEncounter('outerCourtyard', ['inspectorKrell', 'innerGateGuard'], 'Amateur forensics from an Enclave suspect?! Open fire!');
            }
          }]);
        }
        if (state.bag.annexCard || state.bag.downtownPass) {
          opts.push(['Present your official Vault City Clearance Card.', () => {
            audio.play('skillOk');
            resolveLoyalty(65, 'Your official clearance overrides Krell’s warrant — Heat dropped by 2!', -2, true);
            speakAs('The Loyalty Test   /   Outer Courtyard', 'Inspector Krell', 'Vault',
              'Hmph. Real Inner City clearance? Fine — dispose of this dead black-alloy comm shard yourself. Your collar flag is cleared.',
              [['Take the Cracked Enclave Relay Fragment.', () => { hide(); update('Inspector Krell cancels the sweep and hands over the Cracked Enclave Relay Fragment.'); }]]);
          }]);
        }
        if (state.caps >= 45) {
          opts.push(['“Forty-five caps says this salvage fragment stays off my file and your warrant disappears.”', () => {
            state.caps -= 45;
            audio.play('capClink');
            resolveLoyalty(40, 'Krell pockets 45 caps and tears up the search warrant — Heat dropped by 2!', -2, true);
            speakAs('The Loyalty Test   /   Outer Courtyard', 'Inspector Krell', 'Vault',
              'Smartest move you’ve made all week, Thirteen. Keep the black comm shard as a souvenir — my report says the Courtyard checked out clean.',
              [['Pocket the Cracked Enclave Relay Fragment.', () => { hide(); update('Paid 45 caps to clear Krell’s Loyalty Test.'); }]]);
          }]);
        }
        opts.push(['“Put the gun down — I’ll submit to Corrections detention.”', () => {
          s.loyaltyTestDone = true;
          window.refreshZoneMarkers?.();
          jailPlayerInCorrections('Inspector Krell arrests you under the Emergency Loyalty Act!');
        }]);
        opts.push(['“Search the Stacks yourself if you’ve got the nerve, Inspector.”', () => {
          addHeat(2, 'Inspector Krell draws on you!');
          window.startHostileEncounter('outerCourtyard', ['inspectorKrell', 'innerGateGuard'], 'Resisting an Acquisition warrant! Open fire!');
        }, 'bad']);
        return localTalk('inspectorKrell', 'The Loyalty Test   /   Vault City Security', 'Inspector Krell', 'Vault',
          'Halt, Vault 13! Your bond tag just flagged high on Security’s watchlist, and patrol pulled a black Enclave-band comm relay out of the Stacks storm drain. Give me one good reason not to haul you straight to Corrections right now.',
          opts);
      }
      if (id === 'stampPress') {
        if (s.stampLifted) {
          return show('VC Acquisition Field Post', 'Official Stamp Press',
            'You already hold the Vault City Notary Seal. Blank travel passes and shift logs clutter the counter.',
            [['Close.', hide]]);
        }
        const night = window.isNight2274();
        const taggartGone = night || isNpcDead('fieldClerk', 'outerCourtyard');
        const opts = [];
        if (taggartGone) {
          opts.push([night ? 'Take the brass Vault City Notary Seal quietly from the empty night-shift desk.' : 'Take the brass Vault City Notary Seal from the unguarded desk.', () => {
            s.stampLifted = true;
            state.bag.notarySeal = 1;
            audio.play('pickup');
            awardXP21(75, 'lifting the Vault City Notary Seal cleanly');
            hide();
            update('With Clerk Taggart gone from the Field Post, you lift the Vault City Notary Seal cleanly.');
          }]);
        } else if (!isBurned('stampSteal') && (hasSkill('sneak', 35) || hasSkill('steal', 35) || hasStat('AG', 7))) {
          opts.push(['Slip the brass Notary Seal off the counter while Taggart checks the files.', () => {
            const r = skillRoll16(hasSkill('steal', 35) ? 'steal' : 'sneak', -5);
            if (r.ok) {
              s.stampLifted = true;
              state.bag.notarySeal = 1;
              audio.play('pickup');
              awardXP21(75, 'lifting the Vault City Notary Seal');
              hide();
              update('You slip the brass Vault City Notary Seal into your pack.');
            } else {
              burn('stampSteal');
              addHeat(2, 'The brass embosser clinks loudly — Taggart locks it in his desk drawer until shift end (+2 Heat)!');
              audio.play('denied');
              show('VC Acquisition Field Post', 'Caught Reaching',
                'The heavy brass embosser clinks loudly against the steel counter. Clerk Taggart snaps his head around, snatches the seal into his knee drawer, and glares at you. You won’t get near it while he’s on shift.',
                [['Back off.', hide]]);
            }
          }]);
        }
        opts.push(...life.at('stampPress','A single impression'),['Leave the desk alone.', hide]);
        return show('VC Acquisition Field Post', 'Official Stamp Press & Bond Desk',
          taggartGone
            ? 'The Field Post counter sits quiet and unguarded, the brass Vault City Notary Seal gleaming beside the CRT.'
            : isBurned('stampSteal')
              ? 'Clerk Taggart keeps one hand near his locked knee drawer after catching you reaching across the desk. Come back after nightfall (20:00) — or remove the obstacle.'
              : 'A heavy brass Vault City notary embosser sits beside blank work-pass sheets and a humming green CRT. Clerk Taggart watches the counter closely.', opts);
      }
      if (id === 'innerGateGuard') {
        if (window.frontierExit?.gateClosed?.()) return speakAs('Outer Courtyard   /   Inner City Checkpoint', 'Sergeant Stark', 'Vault',
          'They dropped the steel at dawn. Even my relief is on the wrong side.',
          [['Step back.', hide]]);
        s.starkSpoken = true;
        const cleared = innerPapers(s);
        const opts = [];
        if (!cleared && state.bag.notarySeal) {
          opts.push(['Present a Courtyard pass stamped with the Vault City Notary Seal.', () => {
            s.passRevoked = false;
            s.downtownCleared = true;
            state.bag.downtownPass = 1;
            audio.play('skillOk');
            if (!s.sealPassIssued) awardXP21(70, 'forging a Vault City Inner Day Pass');
            s.sealPassIssued = true;
            hide();
            update('Sergeant Stark inspects the fresh embossment and issues your Inner Day Pass.');
          }]);
        }
        if (!cleared && !s.passRevoked && (s.returnPaid === 'clinic' || s.runnerVouches)) {
          opts.push([s.runnerVouches ? 'Draw an X for Stark. “Lady says I go.”' : '“Check the clinic courier’s delivery book. I’m on the return run.”', () => {
            s.downtownCleared = true;
            state.bag.downtownPass = 1;
            audio.play('skillOk');
            awardXP21(55, 'clearing the Inner Gate on the clinic delivery list');
            hide();
            update('Stark checks the courier’s signature and stamps your Inner Day Pass.');
          }]);
        }
        if (!cleared && !s.passRevoked && state.bag.annexCard) {
          opts.push(['Show your Servant Processing Annex Clearance Card.', () => {
            s.downtownCleared = true;
            state.bag.downtownPass = 1;
            audio.play('skillOk');
            awardXP21(55, 'clearing the Inner City checkpoint with Annex credentials');
            hide();
            update('Sergeant Stark logs your Annex Clearance and issues a Vault City Inner Day Pass.');
          }]);
        }
        if (!cleared && !s.passRevoked && !isBurned('stark') && (hasSkill('speech', 20) || hasStat('CH', 7))) {
          const starkPen = (hasSkill('speech', 45) || hasStat('CH', 7)) ? -5 : -15;
          opts.push(['“Lot #09 estate summons — Councilor Adeline Marsh ordered me inspected at Central Council.”', () => {
            const r = typeof attemptSkill2274 === 'function' ? attemptSkill2274('speech', starkPen) : skillRoll16('speech', starkPen);
            if (r.ok) {
              s.downtownCleared = true;
              state.bag.downtownPass = 1;
              if (typeof modNpcReaction2274 === 'function') modNpcReaction2274('outerCourtyard:innerGateGuard', 10);
              audio.play('skillOk');
              awardXP21(65, 'talking past Sergeant Stark into Vault City Downtown');
              update('Sergeant Stark stamps an escorted Day Pass for Inner Downtown.');
              speakAs('Outer Courtyard   /   Inner City Checkpoint', 'Sergeant Stark', 'Vault',
                'Hmph. Councilor Marsh’s office does love last-minute paperwork. Take this escorted Day Pass and stay strictly on the brick avenues.',
                [['Take Inner Day Pass.', hide]]);
            } else {
              burn('stark');
              if (typeof modNpcReaction2274 === 'function') modNpcReaction2274('outerCourtyard:innerGateGuard', -15);
              addHeat(2, 'Sergeant Stark rejects your verbal summons and flags your collar (+2 Heat).');
              audio.play('denied');
              speakAs('Outer Courtyard   /   Inner City Checkpoint', 'Sergeant Stark', 'Vault',
                'A verbal summons doesn’t clear my gate, servant — and don’t try spinning me twice. Bring me an Annex Clearance Card or a notarized pass.',
                [['Step back.', hide]], { forceExit: true });
            }
          }]);
        }
        if (!cleared && s.passRevoked && state.caps >= 100 && (hasSkill('barter', 40) || hasStat('IN', 6))) {
          opts.push(['“A hundred caps says my revoked pass gets re-indexed quietly.”', () => {
            state.caps -= 100;
            s.passRevoked = false;
            s.downtownCleared = true;
            state.bag.downtownPass = 1;
            audio.play('capClink');
            hide();
            update('Sergeant Stark pockets 100 caps and restores your Inner City clearance.');
          }]);
        }
        if (!cleared && state.bag.skeevBadPass) {
          opts.push(['Present Old Skeev’s Courtyard Day Pass.', () => {
            delete state.bag.skeevBadPass;
            audio.play('denied');
            speakAs('Outer Courtyard   /   Counterfeit Pass Detected!', 'Sergeant Stark', 'Vault',
              'Hold it right there! “VAULT CTIY”?! Smeared blue ink across the corner — that’s Old Skeev’s cheap bootleg press from The Spittoon! Presenting counterfeit municipal papers is a detention offense, Thirteen!',
              [
                ...(state.caps >= 80 ? [['“Eighty caps says you tear that slip up and forget you saw it.”', () => {
                  state.caps -= 80;
                  addHeat(1, 'Stark pockets 80 caps and shreds Old Skeev’s sloppy fake (+1 Heat).');
                  audio.play('capClink');
                  hide();
                }]] : []),
                ['Submit to arrest — let Stark march you to Corrections Cell B.', () =>
                  jailPlayerInCorrections('Sergeant Stark arrests you for presenting Old Skeev’s sloppy counterfeit Day Pass!')],
                ['Draw your weapon!', () =>
                  window.startHostileEncounter('outerCourtyard', 'innerGateGuard', 'Counterfeit papers AND resisting arrest?! Open fire!'), 'bad']
              ]);
          }]);
        }
        if (!cleared) opts.push([isLowInt()?'“What paper?”':'“Who can get my name into that book?”', () =>
          speakAs('Inner City Checkpoint','Sergeant Stark','Vault',s.passRevoked
            ? 'Your old number’s crossed out. Bring a fresh impression from the Field Post. Don’t hand me the old one upside down. I can read both ways.'
            : 'Vance’s Annex card. A clinic delivery in the book. A sealed pass. Take your pick. That grate north of me is the line.',
            [['Back.',()=>runZoneAction('outerCourtyard','innerGateGuard')],['Step back.',hide]])]);
        if (cleared) {
          opts.push(['Proceed north into Vault City Inner Downtown.', () => {
            hide();
            window.travelToZone('vcDowntown');
          }]);
        }
        if (isLowInt() && !cleared) {
          opts.unshift(['“BIG SHINY TOWN! Me got pretty blue pajamas! Open big wall?”', () => speakAs('Outer Courtyard   /   Inner City Checkpoint', 'Sergeant Stark', 'Vault',
            'Look, pal. No stamped Day Pass, no walking inside the shiny town. Go bother Bram for a ration bar and keep your hands off my turrets.',
            [['“Okay, shiny metal man!”', hide]])]);
        }
        if (!cleared) {
          opts.push(['“I’m already walking around the Courtyard — why can’t I step through this gate?”', () => speakAs('Outer Courtyard   /   Inner City Checkpoint', 'Sergeant Stark', 'Vault',
            'The Courtyard and Stacks are the servant yard and outsider corral, Thirteen. Past my turrets is Vault City Proper — First-Tier Citizens only, or an escorted Day Pass that locks out at twenty hundred sharp. No weapons drawn, no chems, no loitering. Simple enough even for Vault 13.',
            [['“Understood.”', hide]])]);
        }
        opts.push(['“Didn’t you used to command Corrections Downtown, Sergeant?”', () => speakAs('Outer Courtyard   /   Inner City Checkpoint', 'Sergeant Stark', 'Vault',
          'Thirty-three years ago, back under First Citizen Lynette — before Wallace retired out of Customs and the NCR census crews started flooding our Courtyard. Council rotated me out here to personally lock down the Inner Gate and put Barkus over on Corrections duty. Pushing seventy slows your sprint, Thirteen, not your trigger finger.',
          [['Back.', () => runZoneAction('outerCourtyard', 'innerGateGuard')], ['“Noted, Sergeant.”', hide]])]);
        opts.push(['Step back.', hide]);
        return localTalk('innerGateGuard', 'Outer Courtyard   /   Inner City Checkpoint', 'Sergeant Stark', 'Vault',
          s.passRevoked
            ? 'Your Inner City Pass was revoked by Security order, Lot #09. Unless you produce a freshly notarized Council pass — or find a way to square your file with Security — you stay outside the wall.'
            : cleared
              ? 'Clearance verified. Stay on the brick avenues in Downtown, and don’t loiter near the Vault 8 doors.'
              : (suitExposed()
                  ? 'Halt. Unclassified Vault-born bondservants do not cross into Inner Downtown without a stamped Day Pass, Annex clearance, or a Council summons.'
                  : 'Citizens and Day-Pass holders only past the turrets, servant. State your authorization.'),
          opts);
      }
      if (id === 'courtyardAutoDoc') {
        const rinse=s.gaugeSeen&&!s.returnGauge;
        const manual=rinse&&(s.linDrain||s.rinseFault||isNpcDead('followersMedic',zoneId))
          ? [['Fill the tank and watch it drain. (30 min)',()=>verifyReturn(30)]]:[];
        if (!s.courtyardAutoDocFixed) manual.push(['Read the test lights.',()=>show('Followers Clinic','Auto-Doc diagnostics',
          hasSkill('science',30)?'The controller passes its test. The relay sticks under load. Check the housing with a wrench before anyone gets in.'
            :'Four green lights and a red one. Someone has scratched “ASK LIN” into the glass.',
          [['Back to the controls.',()=>runZoneAction(zoneId,id)],['Leave it alone.',hide]])]);
        manual.push(...life.at('rinse','Rinse tank'));
        const symptom=rinse?' The rinse controls still have power. A clear tube runs down to the floor.':'';
        if (s.courtyardAutoDocFixed) {
          return show('Outer Courtyard   /   Followers Clinic', "Dr. Andrew's Repaired Auto-Doc",
            'The scuffed pre-war Auto-Doc hums steadily now, green lights under the awning.'+symptom,
            [...manual,
              ...(state.hp < state.maxHP ? [['Climb inside for an automated medical patch (Full HP — Free).', () => {
                state.hp = state.maxHP;
                renderVitals();
                audio.play('skillOk');
                hide();
                update('The repaired Courtyard Auto-Doc sutures your wounds cleanly (Full HP).');
              }]] : []),
              ['Step back.', hide]
            ]);
        }
        return show('Outer Courtyard   /   Followers Clinic', 'Auto-Doc (Stalled)',
          (s.districtLife?.acts.countBraid?'Under the rim you find the loose braid, right where Troy said it would be.':'The arm sticks on a loose relay. A heavy tool could brace the housing.')+symptom,
          [...manual,['Leave it alone.',hide]]);
      }
      if (id === 'spittoonDoor') {
        hide();
        return window.travelToZone('vcSpittoon');
      }
      if (id === 'caravanScout') {
        s.caravanMet = true;
        const cvOpts = [
          ['“Show me what your Redding–Mojave caravan is trading.”', () => {
            state.merchants ??= defaultMerchants21();
            state.merchants.caravanDay2 ??= {
              name: 'Redding–Mojave Caravan Master',
              barter: 46,
              caps: 680,
              bag: { antidote: 3, shot: 3, ammoAP: 16, fmj223: 16, shells12: 12, fragGrenade: 1, molotov: 2, dynamite: 1 }
            };
            openBarter21('caravanDay2', () => runZoneAction('outerCourtyard', 'caravanScout'));
          }, '', 'barter'],
          ['“Quiet word — Redding wagons usually carry chems under the water barrels.”', () => {
            if ((s.rep?.caravan||0)<=-3)
              return speakAs('At the water barrels','Caravan Master','LongHairJacket','My men won’t turn their backs on you. Neither will I.',
                [['“Another time.”',hide]], { forceExit: true });
            const openUnder = () => {
              s.caravanUnderUnlocked = true;
              state.merchants ??= defaultMerchants21();
              state.merchants.caravanUnder ??= {
                name: 'Redding Caravan — Bolted Barrel Stash (Contraband)',
                barter: 52,
                caps: 380,
                bag: { mentats: 2, buffout: 2, whiskey: 2, jet: 1 }
              };
              openBarter21('caravanUnder', () => runZoneAction('outerCourtyard', 'caravanScout'));
            };
            const trusted = s.caravanUnderUnlocked || window.isNight2274() || hasSkill('barter', 45) || hasSkill('speech', 45);
            if (trusted) {
              return speakAs('Redding Caravan   /   On the Down-Low', 'Caravan Master', 'LongHairJacket',
                'Shh — eyes on the wall, not my rear water barrel. Vault City tolerates our camp outside the Inner Wall because they need Redding ore, but Stark’s sweepers impound any caravan caught displaying chems or booze on the open tables. Keep what you buy buried in your pack — they search at the Inner Gate.',
                [
                  ['Check the bolted water-barrel stash.', openUnder, 'good'],
                  ['“Never mind.”', () => runZoneAction('outerCourtyard', 'caravanScout')]
                ]);
            }
            const uOpts = [];
            if (state.caps >= 20) {
              uOpts.push(['Slip 20 caps for a lookout while he cracks the barrel stash.', () => {
                state.caps -= 20;
                audio.play('capClink');
                openUnder();
              }, 'good']);
            }
            uOpts.push(['“Forget I asked.”', () => runZoneAction('outerCourtyard', 'caravanScout')]);
            return speakAs('Redding Caravan   /   On the Down-Low', 'Caravan Master', 'LongHairJacket',
              'Easy, friend — Stark’s gate patrols watch these wagons like hawks. Vault City lets caravans camp outside the Inner Wall, not run an open chem stand. Come back after dark, or slip twenty caps so my driver watches the patrol lane while I unbolt the rear barrel.',
              uOpts);
          }],
          ['“What’s the word from New Reno, Redding, and the Mojave?”', () => speakAs('Redding Caravan   /   Road Word', 'Caravan Master', 'LongHairJacket',
            'World’s getting loud while Vault City polishes its sidewalks. Kimball just pushed NCR troops onto Hoover Dam, New Vegas is lit up again, and Reno’s families are jumpy with Van Graff plasma rolling through Redding. Brotherhood gold raids have everyone back on bottle caps — and Broken Hills finally emptied out once Marcus headed east.',
            [['“Good intel.”', () => runZoneAction('outerCourtyard', 'caravanScout')]])],
          ['“Heard anything about black Enclave armor on the northern roads?”', () => speakAs('Redding Caravan   /   Road Rumors', 'Caravan Master', 'LongHairJacket',
            'Keep your voice down near Stark’s guards. One of my couriers dropped his Redding waybill up on the Northern Perimeter Ridge after hearing old patriotic music looping from a bunker — swore he saw black, bug-eyed power armor watching the trail. Bring that waybill back to the Bounty Board and there’s eighty-five caps in it.',
            [['“I’ll watch the northern ridge.”', () => runZoneAction('outerCourtyard', 'caravanScout'), 'good']])],
          ['“Safe travels.”', hide]
        ];
        return localTalk('caravanScout', 'Outer Courtyard   /   Redding–Mojave Caravan', 'Caravan Master', 'LongHairJacket',
          (suitExposed()
            ? 'Well I’ll be — genuine Vault 13 blue standing right off the Redding road! Rolled into the Outer Courtyard at first light with Mojave news, dry meds, and AP brass before the NCR annexation tariffs hit.'
            : 'Just rolled in off the Redding–New Reno loop at sunrise, traveler. Clean trade stock, desert news, and eighty-five caps posted on the job board for a courier pouch dropped up on the north ridge.'),
          cvOpts);
      }
      if (id === 'packRail') {
        return show('Caravan rail','Freight hitch',
          'A Redding stamp shows through the paint. '+freightNotice(),
          [...life.at(id,'Freight hitch'),['Leave the load alone.',hide]]);
      }
      if (id === 'courtyardBountyBoard') {
        const scorpDone = state.foeXP || state.combat.foe.hp <= 0;
        const cisternDone = ['cisternScorp1', 'cisternScorp2', 'cisternScorp3'].every(sid => isNpcDead(sid, 'vcOverflowCistern'));
        const bOpts = [
          ['Read the freight notice.',()=>show('Odd-jobs post','Rail hands',
            freightNotice()+'\n\nGecko haulers want clean water on the return run. Southbound drivers blame NCR buyers for the price of wire. Cash up front.',
            [['Back to the contracts.',()=>runZoneAction(zoneId,id)],['Leave it for someone else.',hide]])]
        ];
        if (scorpDone && !s.bountyScorp) {
          bOpts.push(['Claim Contract #1: Standing Perimeter Radscorpion Bounty (+60 caps, +45 XP).', () => {
            s.bountyScorp = true;
            state.caps += 60;
            addRep2274('vaultCity', 1);
            audio.play('capClink');
            awardXP21(45, 'completing Courtyard Contract #1 (Standing Perimeter Radscorpion Order)');
            hide();
            update('Bounty Claimed: Standing Perimeter Radscorpion cleared (+60 caps, +45 XP, +Vault City Rep)!');
          }]);
        }
        if (state.bag.reddingWaybill && !s.bountyWaybill) {
          bOpts.push(['Turn in Stamped Redding Waybill for Contract #2 (+85 caps, +65 XP).', () => {
            s.bountyWaybill = true;
            delete state.bag.reddingWaybill;
            state.caps += 85;
            addRep2274('ncr', 1);
            addKarma2274(10);
            audio.play('capClink');
            awardXP21(65, 'recovering the lost Redding Caravan Waybill from Northern Perimeter Ridge');
            hide();
            update('Bounty Claimed: Returned Redding Caravan Waybill (+85 caps, +65 XP, +NCR Rep)!');
          }]);
        }
        if (cisternDone && !s.bountyCistern) {
          bOpts.push(['Claim Contract #3: Vault 8 Overflow Cistern Brood Sweep (+120 caps, +90 XP).', () => {
            s.bountyCistern = true;
            s.cisternCleared = true;
            state.caps += 120;
            addRep2274('vaultCity', 1);
            addRep2274('stacks', 1);
            addKarma2274(15);
            audio.play('capClink');
            awardXP21(90, 'completing Courtyard Contract #3 (Overflow Cistern Brood)');
            hide();
            update('Bounty Claimed: Overflow Cistern cleared (+120 caps, +90 XP, +Vault City & Stacks Rep)!');
          }]);
        }
        bOpts.push(...life.at(id,'Freight settlements'),['Step back.', hide]);
        return show('Outer Courtyard   /   Bounty & Odd-Jobs Post', 'Vault City Courtyard Contracts (Day ' + s.day + ')',
          [
            'PERIMETER HAZARD (60 caps · Standing Order) • Vault City Security pays a standing bounty for clearing any adult radscorpion encroaching on the outer perimeter fence. ' +
              (s.bountyScorp ? '✓ PAID' : scorpDone ? '★ READY TO CLAIM' : 'OPEN'),
            (s.caravanMet || s.day >= 2 || s.ridgeDiscovered || s.bountyWaybill || state.bag.reddingWaybill) &&
              'LOST REDDING WAYBILL (85 caps) • Check the ridge track to Relay 04. ' +
              (s.bountyWaybill ? '✓ PAID' : state.bag.reddingWaybill ? '★ READY TO CLAIM' : 'OPEN'),
            (s.bexCisternAlly || s.cisternDiscovered || s.cisternCleared || s.bountyCistern || cisternDone) &&
              'OVERFLOW CISTERN (120 caps) • Clear the brood below the Maintenance Tunnels. ' +
              (s.bountyCistern ? '✓ PAID' : cisternDone ? '★ READY TO CLAIM' : 'OPEN')
          ].filter(Boolean).join('\n\n'),
          bOpts);
      }
      if (id === 'ridgeTrailProp') {
        const rtOpts = [];
        if (!s.ridgeTracked && hasSkill('outdoorsman', 35)) {
          rtOpts.push(['Read the canyon boot prints, scorched gravel, and windward scrub before climbing.', () => {
            s.ridgeTracked = true;
            s.ridgeDiscovered = true;
            audio.play('skillOk');
            awardXP21(30, 'reading Northern Perimeter Ridge tracks and flanking routes (Outdoorsman)');
            show('Outer Courtyard   /   Tracker’s Read', 'Two Heavy Power-Armor Prints & a Windward Gully',
              'Two heavy sets of power-armor boot tracks split across the red rock — one dug in behind a west sandbag overlook, the other pacing a concrete bunker to the east. A narrow gully lets you flank the bunker unseen, and a dropped caravan waybill sits wedged behind the north boulders.',
              [
                ['Climb the Northern Perimeter Ridge armed with the windward flank.', () => {
                  hide();
                  window.travelToZone('vcPerimeterRidge', [425, 795], false, trail);
                }],
                ['Stay inside the Outer Courtyard for now.', hide]
              ]);
          }]);
        }
        rtOpts.push(['Follow the ridge trail north toward Relay 04.', () => {
          hide();
          window.travelToZone('vcPerimeterRidge', [425, 795], false, trail);
        }]);
        rtOpts.push(...life.at(id,'The north shelf'),['Stay inside the Outer Courtyard.', hide]);
        return show('Outer Courtyard   /   Northern Canyon Track', 'Northern Perimeter Ridge Trail (Relay 04)',
          'Beyond the rusted Courtyard fence, boot tracks and heavy armored footprints wind north-east up into the red-rock bluffs. Faint, warbling static carries down the canyon: “…from sea to shining sea…”' +
          (s.ridgeTracked ? '\n\nYou already mapped the windward gulch around the east bunker.' : ''),
          rtOpts);
      }
    }

    if (zoneId === 'stacksTenements') {
      const martaDead = isNpcDead('cook', 'processingGate');
      const pellDead = isNpcDead('fitter', 'processingGate');
      const kessDead = isNpcDead('walker21', 'processingGate');
      if (id === 'tessaStacks') {
        if (s.chiefServant) return barkNpc('stacksTenements', 'tessaStacks', ['Lindner’s informant! Get out of the Stacks!', 'Security grabbed two of our people because of you.']);
        if (martaDead && !state.bag.notarySeal) return barkNpc('stacksTenements', 'tessaStacks', ['Marta Kowalski is dead… who did this?!', 'Everything Connar built is bleeding out.']);
        if (state.bag.notarySeal && !s.sealDelivered) {
          return speakAs('The Stacks   /   The Ledger Cell', 'Tessa', 'Skirt',
            martaDead ? 'Marta’s gone. Give me the seal. We still have her petition.' : 'That’s the Courtyard Notary Seal! Hand it here — Marta and I will emboss the petition right now.',
            [
              ['Hand over the Vault City Notary Seal.', () => {
                s.sealDelivered = true;
                addSolidarity('ledger', 2);
                audio.play('skillOk');
                awardXP21(100, 'delivering the Vault City Notary Seal to The Ledger');
                hide();
                update('Tessa embosses the master servant petition.');
              }, 'good'],
              ['Hold onto it for now.', hide]
            ]);
        }
        return barkNpc('stacksTenements', 'tessaStacks', s.sealDelivered
          ? ['Every sheet bears the seal now.', 'Marta’s waiting on Lot #09.']
          : suitExposed()
            ? ['Careful flashing Vault blue down here.', 'Marta’s watching the gate.', 'Too many names missing off the roster.']
            : ['Keep your voice low near the cookfire.', 'Names on paper outlast clubs in the dark.', 'Marta still needs a real seal for the petition.']);
      }
      if (id === 'ricoStacks') {
        if (s.chiefServant) return barkNpc('stacksTenements', id, 'Sellout. Carry your own water.');
        if (pellDead) return barkNpc('stacksTenements', id, ['Sneed’s dead. Watch your back.', 'Griggs owns the pipes now.']);
        return barkNpc('stacksTenements', id, [
          'I’m just filling the barrel. Keep walking.',
          'Sneed pays me to watch this alley.',
          'Check under the rim for chalk.'
        ]);
      }
      if (id === 'vexStacks') {
        if (s.chiefServant) return barkNpc('stacksTenements', 'vexStacks', ['Roxy is hunting you, traitor.', 'Lindner’s little lapdog.']);
        if (kessDead) return barkNpc('stacksTenements', 'vexStacks', ['Roxy is gone. The Bell is scatter-shot.', 'Somebody’s going to pay for Roxy.']);
        if (s.manifoldStatus === 'sabotaged' && !s.bellRelayReported) {
          return speakAs('The Stacks   /   The Bell Cell', 'Vex', 'LongHairJacket',
            'Word travels fast — you rigged the Gecko conduit relay?',
            [
              ['“Tell Roxy the floodlights drop on my signal.”', () => {
                s.bellRelayReported = true;
                addSolidarity('bell', 2);
                audio.play('skillOk');
                awardXP21(100, 'confirming the Gecko floodlight sabotage for The Bell');
                hide();
                update('Vex grins sharply: “I’ll pass the word to Roxy.”');
              }, 'good'],
              ['“Forget I mentioned it.”', hide]
            ]);
        }
        return barkNpc('stacksTenements', id, s.bellRelayReported
          ? ['Fuses are boxed. Waiting on your signal.', 'Roxy got the word.']
          : ['Roxy gets the good fuses.', isNpcDead('scrapRat',zoneId)&&isNpcDead('ragRat',zoneId)
              ? 'Glad those rats are gone.' : 'Rats got into the sacks by the tires.']);
      }
      if (id === 'joraStacks') {
        if (s.dellaLeft || s.soldHands) return barkNpc('stacksTenements', id, ['Take the long way round. I don’t travel with you anymore.']);
        if (s.dornResolved && s.dornResolved !== 'soldJora' && state.companion?.id !== 'jora') {
          return localTalk(id,'The Stacks   /   Della', 'Della', 'Skirt',
            'I can shoot. Grew up taking scorpions off the fence outside Modoc. If you want a rifle watching your back, say the word.',
            [
              ['“Grab a rifle and travel with me, Della.” (Join Party)', () => {
                if(!recruitCompanion2274('jora'))return;
                speakAs('The Stacks   /   Della (Companion)', 'Della', 'Skirt',
                  'Gladly! Just tell me when to hang back or push up — nobody’s slapping a Vault City collar on either of us again.',
                  [['“Let’s move.”', hide]], { forceExit: true });
              }],
              ['“Stay safe by the cookfire for now, Della.”', hide, 'good']
            ]);
        }
        if(!s.dornResolved && life.contact(id,{name:'Della',skin:'Skirt',line:'I can get about. Just let me find somewhere to sit.'})) return;
        return barkNpc('stacksTenements', 'joraStacks', [
          'Never thought I’d breathe free air outside Cell B.',
          'Tell Castellano I remember every patrol guard’s face.',
          'Thank you — I owe you my life.'
        ]);
      }
      if (id === 'tomaStacks') {
        const first=!s.tomaSpokeStacks;
        if (first) {
          s.tomaSpokeStacks = true;
          addSolidarity('stacks', 1);
          awardXP21(35, 'checking on Toma safely in The Stacks');
        }
        const tOpts = [
          ['“What happened to you out by the east fence?”', () => speakAs('The Stacks   /   Toma', 'Toma', s.courtBuildings?'Jacket':'LongHairJacket',
            'I was checking Connar’s chalk marks on the yard grate for Marta and Sneed before dawn. Two perimeter guards caught me near the razor wire and worked me over to send a message before the NCR census arrived. If you hadn’t stopped under that awning, I’d have bled out before noon.',
            [['“Glad you made it back.”', hide]])],
          ['“Tell me more about Connar and what went wrong in ’68.”', () => speakAs('The Stacks   /   Toma', 'Toma', s.courtBuildings?'Jacket':'LongHairJacket',
            'Connar was the only one keeping Marta’s scribes, Sneed’s runners, and Roxy’s firebrands pulling the same rope. When the curfew bell rang early and Security welded the Overflow Cistern behind him, the yard tore itself apart looking for a rat. I still remember that Courtyard courier flashing a freshly punched pass at the gate that night — I’d swear on my ribs he’s the one who sold us out.',
            [['“Good to know.”', hide]])],
          ['“Why does Old Sneed owe you a coat?”', () => speakAs('The Stacks   /   Toma', 'Toma', s.courtBuildings?'Jacket':'LongHairJacket',
            'Hauled two winters’ worth of iron pipe fittings out of the Gecko bypass shaft for him without dropping a single wrench. Tell Sneed I sent you — he keeps his word, and weathered leather over a Vault suit keeps patrol eyes off your back.',
            [['“I’ll talk to Sneed.”', hide]])],
          ['“Stay safe by the fire, Toma.”', hide, 'good']
        ];
        const tomaLine = (returningTalk2274 && activeConv2274?.id === 'tomaStacks' && activeConv2274.lastIntro)
          ? activeConv2274.lastIntro
          : (window.DistrictLife.rescueMemory(life.current()) + ' ').trimStart() +
            (first?'Sneed owes me a coat. Tell him it’s yours. He keeps tools by the cellar barrel. And that courier in ’68? Everybody swore he sold Connar’s timetable — I saw him flashing a freshly punched Courtyard pass at the gate that night. Point is, it wasn’t one of us.'
              : s.coatClaim==='welt'||s.coatClaim==='relief'?'You left him the coat. He’ll turn it twice before he sells it.':s.coatClaim?'Looks better on you. Stay out of sight.':'Tell Sneed I sent you. He’ll remember the coat.');
        return localTalk('tomaStacks', 'The Stacks   /   Toma', 'Toma', s.courtBuildings?'Jacket':'LongHairJacket',
          tomaLine, tOpts);
      }
      if (id === 'noticeBoard') {
        s.noticeRead = true;
        return show('The Stacks   /   Community Board', 'Missing Persons & Courtyard Notices (Day ' + s.day + ')',
          'Torn slips of paper flutter on rusted nails:\n' +
          (s.dornResolved==='soldJora' ? '• GONE: A Den crew took Della from the Stacks.\n' :
           isNpcDead('prisonerJora','vcDowntown') ? '• REMEMBER: Della of Modoc.\n' :
           s.joraFreed ? '• SAFE: Della returned from Corrections Cell B — Modoc kin alerted.\n' : '• MISSING: Della & two Modoc cousins — last seen near Acquisition intake.\n') +
          (s.chemDilemma === 'exposed' ? '• ALERT: Vault 8 medical officer Hollis arrested — Courtyard fever clinic dry.\n'
            : s.chemDilemma==='trial' ? '• TRIAL: Six fever cases. Names required.\n'
            : s.chemDilemma==='dispenser' ? '• OPEN: Auto-Doc night window.\n'
            : s.chemDilemma === 'delivered' ? '• RELIEF: Dr. Lin’s Followers tent dispensing real Vault 8 fever antibiotics!\n'
              : '• FEVER NOTICE: Followers medic Dr. Lin seeking antivenom & antibiotics in Outer Courtyard.\n') +
          '• NCR CENSUS NOTICE: Free Courtyard residents may register with Deputy Commissioner Castellano.\n' +
          '• AUCTION NOTICE: Lot #09 goes on the block at Central Council ' + daysLeftText() + '.',
          [...life.buttons(id,{name:'Community Board'}),['Step away.', hide]]);
      }
      if(id==='toolBarrel'&&street()){
        if(s.toolIssued||state.bag.wrench)return update('Only a length of chain remains.');
        if(!(s.gaugeSeen||s.tomaSpokeStacks||s.pellLedgerShown||s.returnGauge))
          return update('A chain rattles under the rain barrel.');
        s.toolIssued=true;state.bag.wrench=1;
        audio.play('pickup');return update('A heavy wrench. The jaws fit the Annex grate.');
      }
      if (id === 'cellarHatch') {
        return show(street()?'Stacks   /   Courtyard':'The Stacks Tenements', 'Hidden Cellar Trapdoor',
          'Cold air rises through the planks.'+(!s.toolIssued?' A chain rattles under the rain barrel.':''),
          [
            ...(!street()&&!s.toolIssued&&!state.bag.wrench&&(s.gaugeSeen||s.tomaSpokeStacks||s.pellLedgerShown||s.returnGauge)
              ? [['Pull the chain out from under the barrel.',()=>{
                if(s.toolIssued||state.bag.wrench)return hide();
                s.toolIssued=true;state.bag.wrench=1;
                hide();audio.play('pickup');update('A heavy wrench. The jaws fit the Annex grate.');
              }]]:[]),
            ['Climb down into Vault 8 Maintenance Tunnels.', () => {
              hide();
              window.travelToZone('maintenanceTunnels', [615, 535], false, cellar);
            }],
            ['Leave it closed.', hide]
          ]);
      }
    }

    if (zoneId === 'maintenanceTunnels') {
      if (id === 'tunnelRunner') {
        const bOpts = [];
        if (!s.chiefServant && !s.bexCisternAlly && !s.cisternCleared && (s.conduitOpened || state.bag.connarLedger || s.pellLedgerShown || s.solidarity.gate >= 1)) {
          bOpts.push(['“Cover me in the North Overflow Cistern.”', () => {
            s.bexCisternAlly = true;
            addSolidarity('gate', 1);
            audio.play('skillOk');
            awardXP21(25, 'recruiting Trix as tactical backup for the Overflow Cistern');
            speakAs('Maintenance Tunnels   /   Trix', 'Trix', 'LongHairJacket',
              'One trip. You take the bridge, I’ll watch the grates. Meet me inside the bulkhead.',
              [['“See you through the bulkhead, Trix.”', () => { hide(); update('Trix joined you as tactical backup inside the North Overflow Cistern!'); }]]);
          }, 'good']);
        }
        // A promise of cover is a single job. A shared patrol or a proven
        // escape route earns trust. Keep prior hires and completed jobs valid.
        const proven = s.bexServed || s.cisternCleared || s.connarLastStandLooted ||
          (s.conduitReported && s.manifoldStatus === 'mapped');
        if (proven && !isNpcDead('bexCistern','vcOverflowCistern') && state.companion?.id !== 'bex') {
          bOpts.push(['“I need a runner I can trust. Watch my back out there?” (Ask to join my party)', () => {
            const lost=Travellers.lost(s,'bex');
            if(lost)return speakAs('The Gate','Trix','LongHairJacket',lost,[['Back off.',hide]],{forceExit:true});
            if(!recruitCompanion2274('bex'))return;
            s.bexCisternAlly = true;
            s.bexServed = true;
            speakAs('Maintenance Tunnels   /   Trix (Companion)', 'Trix', 'LongHairJacket',
              'You kept your end. I’ll leave word for Sneed. Give me a shout if you need me to hold back.',
              [['“Let’s move, Trix.”', hide]], { forceExit: true });
          }]);
        }
        bOpts.push(['“What’s behind that scarred oval bulkhead to the southwest?”', () => speakAs('Maintenance Tunnels   /   Trix', 'Trix', 'LongHairJacket',
          'Vault 8’s North Overflow Cistern. Back in ’68, Security welded the intake behind Connar and flooded the basin. Now giant radscorpions nest over the grates — nobody’s dared cross the bridge to Connar’s old footlocker.',
          [['“Good to know.”', hide]])]);
        bOpts.push(['“Keep watching the pipe, Trix.”', hide]);
        return localTalk('tunnelRunner', 'Maintenance Tunnels   /   Gate Tunnel Runner', 'Trix', 'LongHairJacket',
          s.cisternCleared
            ? 'First time in years the crews can cross that bridge. I owe you.'
            : s.bexCisternAlly
              ? 'We cross together. Get us back in one piece and we can talk about the next run.'
              : proven ? 'Sneed says you know the way out. Need someone to watch your back?'
              : 'See that wire by the north crates? Griggs likes his privacy. I’m on pipe duty until Sneed gets a way out for the crews.',
          bOpts);
      }
      if (id === 'tunnelLurker') {
        if (s.griggsPacified) {
          return speakAs('Maintenance Tunnels   /   Griggs', 'Griggs', 'LongHairJacket',
            'Alright, alright — north crates are yours. Just don’t blow the main pipe while I’m sleeping down here.',
            [['“Keep your distance.”', hide]]);
        }
        const gOpts = [];
        if (state.bag.connarLedger || s.pellLedgerShown) {
          gOpts.push(['“Two chalk ticks on the pipe mean Old Sneed’s runners hold this alcove — you’re squatting on Connar’s cache, Griggs.”', () => {
            s.griggsPacified = true;
            audio.play('skillOk');
            awardXP21(50, 'backing down Griggs with Connar’s tunnel chalk code');
            speakAs('Maintenance Tunnels   /   Griggs', 'Griggs', 'LongHairJacket',
              'Tch… you’re with Old Sneed? Fine — keep your damn supply crates. Watch the copper tripwire I clipped to the lid before you snatch ’em.',
              [['“Smart move.”', () => { hide(); update('Griggs backs off and warns you about his shotgun-shell tripwire on Connar’s crates!'); }]]);
          }]);
        }
        if (hasStat('ST', 7) || hasSkill('smallGuns', 55)) {
          gOpts.push(['“Step back from those crates before I leave you floating in the Gecko runoff.”', () => {
            const r = hasStat('ST', 8) ? { ok: true } : skillRoll16('smallGuns', -5);
            if (r.ok) {
              s.griggsPacified = true;
              audio.play('skillOk');
              awardXP21(40, 'intimidating Griggs in the Maintenance Tunnels');
              speakAs('Maintenance Tunnels   /   Griggs', 'Griggs', 'LongHairJacket',
                'Easy, Thirteen! Ain’t worth bleeding out over rusty brass. Crates are yours — watch the wire on the lid.',
                [['“Move.”', hide]]);
            } else {
              challenge('griggs', 'maintenanceTunnels', 'tunnelLurker', 'Talk big in my tunnel? Die!');
            }
          }, 'bad']);
        }
        if (state.caps >= 35) {
          gOpts.push(['Pay Griggs 35 caps to clear the alcove and cut his trap.', () => {
            state.caps -= 35;
            s.griggsPacified = true;
            s.tunnelTrapDisarmed = true;
            audio.play('capClink');
            speakAs('Maintenance Tunnels   /   Griggs', 'Griggs', 'LongHairJacket',
              'Pleasure. Let me unhook my shotgun-shell tripwire off those crates so you keep both hands.',
              [['“Good.”', () => { hide(); update('Paid Griggs 35 caps — he disarms his tripwire on Connar’s crates.'); }]]);
          }]);
        }
        gOpts.push(['“Try taking those caps off me.”', () => {
          challenge('griggs', 'maintenanceTunnels', 'tunnelLurker', 'Wrong pipe to get brave in, Thirteen!');
        }, 'bad']);
        if(!s.districtLife?.challenges?.griggs)gOpts.push(['“Thief. I’ll go. Old Sneed ought to hear how you collect.”',()=>
          finalWarning('griggs','Griggs','Call me that again, go near that crate or show your face down here after today and I’ll open you up. Get climbing.'),'bad']);
        gOpts.push(['Back away quietly.', hide]);
        return localTalk('tunnelLurker', 'Maintenance Tunnels   /   Tunnel Scavenger', 'Griggs', 'LongHairJacket',
          'Hold up, Thirteen! Everything past this bulkhead is salvage rights — my salvage. Drop thirty-five caps on the concrete, or walk back up the ladder before things get loud.', gOpts);
      }
      if (id === 'tunnelCache') {
        if (s.tunnelCacheLooted) {
          return show('Vault 8 Maintenance Tunnels', "Connar's Tunnel Cache",
            'Only empty ration tins and chalk stubs remain in the crates.',
            [['Close.', hide]]);
        }
        const armed = !s.tunnelTrapDisarmed;
        const cOpts = [
          ['Take the Tunnel Chalk Map and the runner’s spear.', () => {
            s.tunnelCacheLooted = true;
            state.bag.tunnelMap = 1;
            state.bag.spear = (state.bag.spear || 0) + 1;
            if (armed) {
              s.tunnelTrapDisarmed = true;
              harmPlayer(14, 'BOOM! A rigged shotgun-shell tripwire snaps off the crate lid (-14 HP)! You grab the cache anyway.');
              awardXP21(45, "recovering Connar's Tunnel Supply Cache through a live tripwire");
            } else {
              audio.play('pickup');
              awardXP21(65, "recovering Connar's Tunnel Supply Cache");
              update("Recovered Connar's Tunnel Chalk Map and a runner’s spear.");
            }
            hide();
          }]
        ];
        if (armed && (hasSkill('traps', 25) || hasSkill('repair', 35) || hasStat('PE', 7))) {
          cOpts.push(['Disarm the copper shotgun-shell tripwire clipped to the crate lid first.', () => {
            const sk = hasSkill('traps', 25) ? 'traps' : 'repair';
            const r = hasStat('PE', 8) ? { ok: true } : skillRoll16(sk, 10);
            s.tunnelTrapDisarmed = true;
            if (r.ok) {
              audio.play('skillOk');
              awardXP21(45, 'disarming Griggs’s shotgun-shell tripwire');
              update('You slip the firing pin free — the shotgun-shell tripwire is safely disarmed!');
              runZoneAction('maintenanceTunnels', 'tunnelCache');
            } else {
              harmPlayer(14, 'Your fingers slip — the rigged 12-gauge shell blasts across your ribs (-14 HP)!');
              runZoneAction('maintenanceTunnels', 'tunnelCache');
            }
          }]);
        }
        cOpts.push(...life.at(id,'Crate latch'),['Leave it.', hide]);
        return show('Vault 8 Maintenance Tunnels', "Connar's Tunnel Supply Cache",
          (armed
            ? 'Wrapped in oilcloth inside the olive-drab crates: Connar’s Chalk Tunnel Map, a runner’s spear and an empty cartridge box. A taut copper tripwire runs from the latch straight to a rigged 12-gauge shotgun shell!'
            : 'The shotgun-shell tripwire hangs harmlessly cut. Inside the oilcloth-wrapped crates sit Connar’s Chalk Tunnel Map, a runner’s spear and an empty cartridge box.'),
          cOpts);
      }
      if (id === 'geckoManifold') {
        // TRUE IRREVERSIBLE ONE-WAY FACTION LOCK! Once thrown, the manifold seals permanently for ONE cell.
        if (s.manifoldStatus) {
          const lockedDesc = s.manifoldStatus === 'mapped'
            ? 'LOCKED — Bypass culvert valve oiled and pinned open for Old Sneed (The Gate). Roxy’s blackout circuit is permanently bypassed.'
            : s.manifoldStatus === 'sabotaged'
              ? 'LOCKED — High-voltage overload jumper welded across the floodlight relay for Roxy (The Bell). Old Sneed’s quiet bypass shaft is blown.'
              : 'LOCKED — Power-dependency telemetry locked onto the audit bus for Marta Kowalski (The Ledger). Roxy’s blackout jumper is locked out.';
          return show('Vault 8 Maintenance Tunnels', 'Gecko Power Conduit Manifold (Locked)',
            'Massive riveted piping throbs with power from Gecko’s reactor.\n\n' + lockedDesc + '\n\nThe pressure safety collar is seated solid — this configuration cannot be undone.',
            [['Step back.', hide]]);
        }
        const opts = [];
        if (!isJammed('manifold_mapped') && (hasSkill('repair', 20) || state.bag.wrench)) {
          opts.push(['Lock open the bypass culvert valve for Old Sneed (locks out The Bell’s blackout).', () => {
            const r = state.bag.wrench ? { ok: true } : skillRoll16('repair', 15);
            if (r.ok) {
              s.manifoldStatus = 'mapped';
              addSolidarity('gate', 2);
              addSolidarity('bell', -2);
              awardXP21(90, 'locking the Gecko bypass culvert for Old Sneed');
              audio.play('skillOk');
              hide();
              update('Bypass culvert locked open for Old Sneed! Roxy’s blackout option is permanently closed.');
            } else {
              jam('manifold_mapped');
              harmPlayer(10, 'Scalding steam vents off the seized valve (-10 HP)! Bring a heavy wrench or pick another route.');
              show('Vault 8 Maintenance Tunnels', 'Steam Burn', 'Scalding condensate jets across your forearm (-10 HP) as the rusted wheel jams tight.', [['Step back.', hide]]);
            }
          }]);
        }
        if (!isJammed('manifold_tapped') && (hasSkill('science', 25) || hasStat('IN', 6))) {
          opts.push(['Lock Gecko power-dependency telemetry onto the audit bus for Marta Kowalski (locks out The Bell).', () => {
            const r = skillRoll16('science', 15);
            if (r.ok) {
              s.manifoldStatus = 'tapped';
              addSolidarity('ledger', 2);
              addSolidarity('bell', -1);
              awardXP21(90, 'logging Vault City power-dependency telemetry for The Ledger');
              audio.play('skillOk');
              hide();
              update('Telemetry locked onto the audit bus! Vault City relies on Gecko’s reactor for 78% of its grid.');
            } else {
              jam('manifold_tapped');
              harmPlayer(10, 'Voltage arcs off the diagnostic bus (-10 HP) — telemetry port shorted out!');
              show('Vault 8 Maintenance Tunnels', 'Bus Shorted', 'A blue arc snaps across your fingers (-10 HP), frying the telemetry port.', [['Step back.', hide]]);
            }
          }]);
        }
        if (!isJammed('manifold_sabotaged') && (hasSkill('repair', 25) || hasSkill('traps', 20) || state.bag.wrench)) {
          opts.push(['Weld a floodlight overload jumper for Roxy (permanently ruins Old Sneed’s tunnel route).', () => {
            const r = skillRoll16('repair', 15);
            if (r.ok) {
              s.manifoldStatus = 'sabotaged';
              addSolidarity('bell', 2);
              addSolidarity('gate', -2);
              addSolidarity('ledger', -1);
              awardXP21(90, 'rigging the Gecko conduit relay for The Bell');
              audio.play('skillOk');
              hide();
              update('Floodlight overload jumper welded for Roxy! Old Sneed’s quiet tunnel route is permanently blown.');
            } else {
              jam('manifold_sabotaged');
              harmPlayer(10, 'High-voltage shock kicks you back from the bus bar (-10 HP)!');
              show('Vault 8 Maintenance Tunnels', 'Arc Shock', 'Blue arcs snap across the bus bar (-10 HP) and weld the jumper terminal shut.', [['Step back.', hide]]);
            }
          }]);
        }
        opts.push(...life.at(id,'Pressure collar','Examine other ways of seating the collar.',
          'One detent left on the working side. Bypass or blackout. No going back.'),['Step back.', hide]);
        return show('Vault 8 Maintenance Tunnels', 'Gecko Power Conduit Manifold',
          'Massive riveted piping throbs with power from Gecko’s reactor at 4.2 bar. Throwing this manifold seats the pressure collar permanently — you can only configure it for ONE faction.', opts);
      }
      if (id === 'stacksLadder') {
        hide();
        return s.workStreet?window.travelToZone('outerCourtyard',Z.outerCourtyard.workLadder):window.travelToZone('stacksTenements', [955, 565]);
      }
      if (id === 'annexLadder') {
        if (!s.conduitOpened) {
          audio.play('denied');
          return show('Vault 8 Maintenance Tunnels', 'Processing Annex Shaft (Bolted Above)',
            'The heavy hazard grate directly overhead is bolted shut from inside the Servant Processing Annex.',
            [['Step back.', hide]]);
        }
        hide();
        if(s.courtBuildings)return window.travelToZone('outerCourtyard',Z.outerCourtyard.workShaft,false,shaft);
        return window.travelToZone('processingAnnex', [925, 455], false, shaft);
      }
      if (id === 'cisternDoor') {
        return show('Vault 8 Maintenance Tunnels', 'North Overflow Cistern Bulkhead',
          'Heavy riveted steel stamped OVERFLOW BASIN 08-N. White chalk tally marks from Connar’s 2268 raid frame the latch, and hollow chitinous clicking echoes from the flooded grates beyond.' +
          (s.bexCisternAlly ? '\n\nTrix is armed and ready to cover your flank inside.' : ''),
          [
            ['Unlatch the bulkhead and enter the North Overflow Cistern.', () => {
              hide();
              window.travelToZone('vcOverflowCistern', [465, 755], false, bulkhead);
            }],
            ['Leave it sealed.', hide]
          ]);
      }
    }

    const shopFloor = zoneId === 'vcDowntown' && ['valerieMech','weaponBench','maintTerminal'].includes(id);
    if (zoneId === 'vcDowntown' && !shopFloor) {
      if (id === 'deputyRook') {
        s.metRook = true;
        if (s.chiefServant) {
          return speakAs('Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Castellano', 'LongHairJacket',
            'Lindner’s office is already bragging that you sold Connar’s Ledger and ratted out the Stacks. The Republic doesn’t waste favors on Council stooges — good luck with Halvorsen.',
            [['Leave.', hide]]);
        }
        const suitNote = suitExposed()
          ? 'Wearing Vault 13 blue with a Vault City bond collar? NCR bureaucracy has thirty forms for you and not one of them agrees with the others.'
          : 'Sixty days until the annexation vote. Vault City wants to keep calling bonded labor “municipal assets,” and my Republic wants their medical autodocs without a siege.';
        const rookOrigin = s.origin === 'raided'
          ? ' An off-the-books Acquisition raid? My commission needs sworn testimony like yours.'
          : s.origin === 'slaver'
            ? ' Bought off a Den slaver chain and laundered through Section 9 — classic Vault City hypocrisy.'
            : s.origin === 'voluntary'
              ? ' Walked out of New Arroyo on your own two feet and still got collared under Section 9 — the Senate will love reading that.'
              : '';
        const opts = [];
        if (s.origin === 'raided' && !s.rookBriefed && !(s.originPayoffUsed || {}).rookRaided) {
          opts.unshift(['“Put me on the record, Commissioner — an Acquisition patrol took me in an unlogged raid before dawn.”', () => {
            s.originPayoffUsed ||= {};
            s.originPayoffUsed.rookRaided = true;
            if (s.rookBriefed) return hide();
            s.commissionProof = 'raid';
            s.rookBriefed = true;
            addRep2274('ncr', 2);
            audio.play('skillOk');
            awardXP21(55, 'giving Deputy Commissioner Castellano a signed raid statement');
            update('Origin Payoff (Acquisition Raid): Signed raid statement for NCR (+2 NCR Rep, NCR Auction bid unlocked)!');
            speakAs('Vault City Downtown   /   NCR Witness', 'Deputy Commissioner Castellano', 'LongHairJacket',
              'A Vault 13 diaspora traveler willing to put their name on a raid statement accusing Vault City patrols of kidnapping outsiders? Sign right here — that gives the Republic everything it needs to outbid Halvorsen for Lot #09.',
              [['Sign the NCR statement.', hide]]);
          }]);
        }
        if (s.raidLedgerCopied && state.bag.raidLedger && !s.rookBriefed) {
          opts.push(['Show Deputy Commissioner Castellano your copy of the Acquisition Raid Ledger.', () => {
            if (s.rookBriefed) return hide();
            s.commissionProof = 'ledger';
            s.rookBriefed = true;
            addSolidarity('ledger', 1);
            audio.play('skillOk');
            awardXP21(95, 'briefing NCR Deputy Commissioner Castellano on Acquisition raids');
            update('Deputy Commissioner Castellano copies the Raid Ledger! NCR Witness bid unlocked inside Central Council Chamber.');
            speakAs('Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Castellano', 'LongHairJacket',
              'Dates, patrol numbers, Modoc and Klamath names… this blows the Council’s “voluntary labor” fiction sky high. Meet me inside Central Council Chamber when Lot #09 is called — the Republic will outbid them.',
              [['“See you on the Council floor.”', hide]]);
          }, 'good']);
        }
        if (willingWitness(s) && !s.rookBriefed) {
          opts.push(['“I freed Della from Corrections — she’s a Modoc farmhand grabbed off the road and stamped ‘voluntary’.”', () => {
            if (s.rookBriefed) return hide();
            s.commissionProof = 'della';
            s.rookBriefed = true;
            addSolidarity('ledger', 1);
            audio.play('skillOk');
            awardXP21(85, 'giving Deputy Commissioner Castellano live Modoc witness testimony');
            update('Deputy Commissioner Castellano logs Della’s Modoc testimony! NCR Witness bid unlocked inside Central Council Chamber.');
            speakAs('Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Castellano', 'LongHairJacket',
              'A live witness from Modoc hiding in The Stacks? That beats any sheet of paper. Meet me inside Central Council Chamber when Lot #09 comes up — the Republic will put her story straight in front of the Council.',
              [['“See you at Central Council.”', hide]]);
          }, 'good']);
        }
        if (state.bag.enclaveFragment && !s.rookSawFragment) {
          opts.push(['“An Acquisition Inspector tried pinning this Cracked Enclave Relay Fragment on me.”', () => {
            s.rookSawFragment = true;
            audio.play('skillOk');
            awardXP21(35, 'sharing the Cracked Enclave Relay Fragment with Deputy Commissioner Castellano');
            speakAs('Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Castellano', 'LongHairJacket',
              'Navarro-series composite… Thirty-two years after the oil rig went up and those ghosts still won’t stay buried. Our northern scouts logged a looping pre-war broadcast on that same frequency out past Redding. Keep that shard safe — it’ll open doors once you leave Vault City.',
              [['“I’ll hold onto it.”', hide]]);
          }]);
        }
        if (state.bag.enclaveHolodisk && !s.rookGotEnclaveDisk) {
          opts.push(['Hand Deputy Commissioner Castellano a copy of the Navarro Relay 04 Patrol Log.', () => {
            s.rookGotEnclaveDisk = true;
            s.rookBriefed = true;
            addRep2274('ncr', 3);
            addKarma2274(15);
            state.caps += 90;
            audio.play('capClink');
            awardXP21(90, 'delivering Navarro Relay 04 Enclave intelligence to the NCR');
            update('Shared Relay 04 Enclave Patrol Log with NCR (+90 caps, NCR Witness bid unlocked!).');
            speakAs('Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Castellano', 'LongHairJacket',
              'Unmarked Enclave armor along the New Reno road — and a coded hail from back east? Intelligence owes you ninety caps out of my travel pouch. Take coin; nobody north of Redding trusts Republic paper until the Brotherhood war cools off. Meet me in the Council Chamber when Lot #09 is called — the Republic’s stepping in.',
              [['Pocket 90 caps.', hide]]);
          }, 'good']);
        }
        opts.push([isLowInt()?'“You buy me too?”':'“Why would the Republic spend a vote on one servant?”', () =>
          speakAs('NCR Commission','Deputy Commissioner Castellano','LongHairJacket',
            s.rookBriefed?'My signature’s on your statement. At the sale, call for the NCR witness. You still have to ask.':
            'I want access to the clinics. The Senate wants a quiet vote. A farmer who can name the men who took her will get me a hearing. A rumor gets me a second cup of coffee.',
            [['“What would you put in writing?”',()=>speakAs('NCR Commission','Deputy Commissioner Castellano','LongHairJacket',
              s.rookBriefed?'One copy stays in my pouch. One goes to the floor. I count on them trying to lose one.':
              'Dates. Bond numbers. The Acquisition Office keeps both in Processing. Or somebody who was on that wagon. I’ll hear them out.',
              [['Back.',()=>runZoneAction(zoneId,id)],['Good day.',hide]])],['Good day.',hide]])]);
        opts.push(['“What’s the word from the Mojave and Redding?”', () => speakAs('Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Castellano', 'LongHairJacket',
          'Our troopers are stretched thin east of New Vegas holding Hoover Dam against some warlord rallying tribes past the Colorado, while the Brotherhood war keeps California’s chapters dug in at Lost Hills and Elder Elijah’s Mojave paladins holding a pre-war solar plant. That’s why Sacramento wants Vault City’s signature, not another siege.',
          [['Back.', () => runZoneAction('vcDowntown', 'deputyRook')]])]);
        opts.push(['“Good day, Commissioner.”', hide]);
        return localTalk('deputyRook', 'Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Castellano', 'LongHairJacket',
          suitNote + rookOrigin + (s.rookBriefed
            ? (s.commissionProof==='della'?' I have the Modoc statement.':s.commissionProof==='ledger'?' The raid dates are in my pouch.':' I have your statement.')+' Ask for me when they call Lot #09.'
            : s.raidLedgerCopied && state.bag.raidLedger ? ' That Acquisition sheet has village names on it. May I see it?'
            : willingWitness(s) ? ' You said you knew someone from Modoc? I have a pen.'
            : ' Can you put a name to one of those raids before your auction ' + daysLeftText() + '?'),
          opts);
      }
      if (id === 'correctionsGuard') {
        if (s.imprisoned) {
          return speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
            'Ran Servant Allocation thirty years before Council shifted me over to Corrections, Lot #09. You’re locked up on security orders — your gear stays in the armory until that barrier drops.',
            [
              ...(state.caps >= 100 ? [['“A hundred caps says you drop Cell B’s barrier and look the other way.”', () => {
                state.caps -= 100;
                s.imprisoned = false;
                s.cellBReleased = true;
                if (stillInCell()) s.joraFreed = true;
                s.correctionsArmoryOpen = true;
                s.barkusDistracted = true;
                audio.play('capClink');
                window.refreshZoneMarkers?.();
                speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
                  'Hmph… hundred caps buys thirty seconds of blind eyes. Grab your gear out of the armory and get out of my wing.',
                  [['Step out of Cell B.', () => { hide(); update('Bribed Officer Barkus! Cell B barrier dropped and armory unlocked.'); }]]);
              }]] : []),
              waitForBooking(),
              ['“We’re not done, Barkus.”', hide, 'bad']
            ]);
        }
        const opts = [];
        if (stillInCell() && !isBurned('barkusTransfer') && (hasSkill('speech', 50) || hasStat('CH', 8))) {
          opts.push(['“Clerk Lindner sent me — Cell B is up for an immediate medical transfer.”', () => {
            const r = skillRoll16('speech', -5);
            if (r.ok) {
              s.joraFreed = true;
              addSolidarity('gate', 2);
              audio.play('skillOk');
              awardXP21(95, 'talking Corrections Officer Barkus into releasing Della');
              window.refreshZoneMarkers?.();
              speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
                'Lindner never sends these transfers on time… fine. Dropping Cell B’s barrier now. Keep her off the main boulevard.',
                [['Watch Della slip free.', () => { hide(); update('Officer Barkus cycles the yellow force-field! Della slips out safely toward The Stacks.'); }]]);
            } else {
              burn('barkusTransfer');
              addHeat(2, 'Officer Barkus checks his slate, spots the lie, and puts a hand on his holster (+2 Heat).');
              audio.play('denied');
              speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
                'My slate shows zero transfer orders from Lindner. Try spinning me again and I’ll drop you in Cell B right beside her.',
                [['Step back.', hide]], { forceExit: true });
            }
          }]);
        }
        if (!s.barkusDistracted && !isBurned('barkusDistract') && (hasSkill('speech', 40) || hasStat('CH', 7))) {
          opts.push(['“Sergeant Stark sent me running — brawl breaking out at the Outer Courtyard checkpoint!”', () => {
            const r = skillRoll16('speech', 0);
            if (r.ok) {
              s.barkusDistracted = true;
              audio.play('skillOk');
              awardXP21(40, 'distracting Corrections Officer Barkus');
              speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
                'Damn outer-wall rats! Let me pull up the Courtyard camera feed on my desk — stay back from the panels while I check Stark’s channel.',
                [['Step back while Barkus stares at the monitor.', () => { hide(); update('Officer Barkus is distracted by the Courtyard camera monitor — the emitter & armory are unwatched.'); }]]);
            } else {
              burn('barkusDistract');
              addHeat(1, 'Officer Barkus taps his dead radio and glares at you (+1 Heat).');
              audio.play('denied');
              speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
                'Stark’s radio channel is quiet as a tomb. Nice try, Thirteen — I’m watching your hands.',
                [['Step back.', hide]], { forceExit: true });
            }
          }]);
        }
        if (isLowInt()) {
          opts.unshift(['“Ooh! Pretty yellow glowy wall! Can me poke it?”', () => speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
            'Touch that force-field emitter and I’ll fry your eyebrows off, idiot. Step back from the booking desk.',
            [['“Okay, grouchy wall man.”', hide]])]);
        }
        if (stillInCell()) {
          opts.push(['“Who’s locked behind Cell B right now?”', () => speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
            'Modoc woman brought in on an Acquisition security hold. Papers say “voluntary” — don’t ask me why a voluntary contract needs a yellow force-field. I sign the shift log and stay out of Council politics.',
            [['“Understood.”', hide]])]);
        }
        opts.push(['“How did you move from Servant Allocation over to Corrections?”', () => speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
          'Thirty years at Allocation processing genuine debt bonds and Den transfers under Lynette. Once Halvorsen started sending road patrols out after dark and Stark rotated to the Inner Gate, Council needed a veteran watching the holding cells. Quieter down here — until servants like you start loitering near my armory.',
          [['“Fair enough.”', hide]])]);
        opts.push(['Step back.', hide]);
        return localTalk('correctionsGuard', 'Vault City Corrections Center', 'Officer Barkus', 'Vault',
          s.joraFreed
            ? 'Cell B’s empty, and I’ve got enough Security paperwork over it already. Move along before the shift sergeant asks questions.'
            : s.barkusDistracted
              ? 'Not now, Thirteen — I’m scanning Stark’s Courtyard feeds.'
              : 'I ran Servant Allocation for thirty years before Council transferred me over to Corrections — I know every trick a collared runner tries. Sales stay at Allocation; down here we hold detainees on security orders. Keep your hands off my panels and step clear of the armory.',
          opts);
      }
      if (id === 'prisonerJora') {
        const joraKin = s.origin === 'raided'
          ? ' They pulled you in off a raid too? Then you know what their “voluntary” stamp is worth.'
          : '';
        const jOpts = [
          ['“How did Vault City’s patrol grab you off the Modoc road?”', () => speakAs('Vault City Corrections Center', 'Della', 'Skirt',
            'Before sunrise west of Modoc — four guards with stun batons and blank bond tags, no Vault City insignia on their coats. Grabbed me and two cousins off a dry bean wagon, threw our papers in a ditch, and stamped all three of us “VOLUNTARY DEBTORS” before the NCR census inspectors reached town.',
            [[(s.raidLedgerCopied || s.raidLedgerDelivered) ? '“That matches Halvorsen’s raid logs.”' : '“They won’t bury that forever.”', hide]])],
          ['“You’ve been watching Barkus from inside that cell — any weak spots in his routine?”', () => speakAs('Vault City Corrections Center', 'Della', 'Skirt',
            'He keeps the yellow emitter keycard clipped to his left belt pocket, and whenever Stark’s Courtyard channel crackles, Barkus spins around to his camera monitor with his back straight to that relay box. Only other thing that gets him moving is a transfer slip from Lindner — he gripes about those coming in late every shift.',
            [['“Good eyes, Della.”', hide]])],
          ['“If I drop this force-field, where will you go?”', () => speakAs('Vault City Corrections Center', 'Della', 'Skirt',
            'Straight out the service lane to Old Sneed’s cookfire in the Stacks. Once I’m out of this cage, put me in front of that NCR Commissioner — I remember every guard’s face and every patrol number they shouted on the road.',
            [['“We’ll get you out.”', hide]])],
          ['“Hold tight.”', hide]
        ];
        return localTalk('prisonerJora', 'Vault City Corrections Center', 'Della', 'Skirt',
          s.imprisoned
            ? 'They threw you in here too?! I pried a bent wire loose under the bench — just couldn’t take Barkus alone. Short that yellow emitter relay right beside the bars, drop Barkus if he rushes us, and grab your gear back from the armory cabinet!'
            : (suitExposed() ? 'You’re the Vault 13 servant they’ve been talking about!' : 'Wait — you’re collared, one of the Stacks lot?') + ' They grabbed me off the Modoc road and stamped my bond “voluntary.”' + joraKin + ' If you can get Barkus off that relay long enough to drop this barrier for ten seconds, I can make Old Sneed’s alley.',
          jOpts);
      }
      if (id === 'forceFieldEmitter') {
        const barkusAlive = !isNpcDead('correctionsGuard', 'vcDowntown');
        const barkusWatching = barkusAlive && !s.barkusDistracted && !hasSkill('sneak', 55);
        if (s.imprisoned) {
          const jbOpts = [];
          jbOpts.push(['Jam a bent wire into the Cell B emitter shunt and trigger a jailbreak!', () => {
            const clean = hasSkill('repair', 25) || hasSkill('science', 25) || hasSkill('lockpick', 25);
            if (!clean) harmPlayer(8, 'The emitter arcs across your palm (-8 HP), blowing Cell B’s barrier open!');
            else audio.play('skillOk');
            const two = stillInCell();
            s.imprisoned = false;
            s.cellBReleased = true;
            if (two) s.joraFreed = true;
            s.correctionsArmoryOpen = true;
            if (two) {
              addSolidarity('gate', 2);
              awardXP21(95, 'breaking out of Corrections Cell B with Della');
            }
            window.refreshZoneMarkers?.();
            if (barkusAlive) {
              window.startHostileEncounter('vcDowntown', 'correctionsGuard', 'Cell B jailbreak! Lethal force authorized!');
            } else {
              hide();
              update('Cell B’s barrier collapses! Grab your confiscated gear from the Corrections Armory.');
            }
          }]);
          jbOpts.push(waitForBooking(), ['Leave the relay alone.', hide]);
          return show('Vault City Corrections Center   /   Jailbreak', 'Cell B Force-Field Relay',
            'A cracked maintenance seam on the yellow emitter box is just within reach of Cell B. Shorting it will drop the barrier — and bring Officer Barkus running with his sidearm drawn.', jbOpts);
        }
        if (!stillInCell()) {
          return show('Vault City Corrections Center', 'Force-Field Relay Console',
            'The yellow emitter LEDs blink standby amber. Cell B is open and empty.',
            [['Close.', hide]]);
        }
        const opts = [];
        if (state.bag.cellKey) {
          opts.push(['Swipe Officer Barkus’s Corrections Emitter Keycard to drop Cell B silently.', () => {
            s.joraFreed = true;
            addSolidarity('gate', 2);
            audio.play('skillOk');
            awardXP21(95, 'using Barkus’s keycard to drop the Corrections force-field');
            window.refreshZoneMarkers?.();
            hide();
            update('Officer Barkus’s keycard kills the yellow barrier silently! Della slips free toward The Stacks.');
          }]);
        }
        if (!isJammed('emitter_sci') && (hasSkill('science', 40) || hasStat('IN', 7))) {
          opts.push(['Cycle Cell B emitter into a 30-second diagnostic drop.', () => {
            if (barkusWatching) {
              addHeat(2, 'Officer Barkus catches you tampering with the emitter right in front of him!');
              return window.startHostileEncounter('vcDowntown', 'correctionsGuard', 'Get your hands off that console, servant!');
            }
            const r = skillRoll16('science', 0);
            if (r.ok) {
              s.joraFreed = true;
              addSolidarity('gate', 2);
              addHeat(1, 'The yellow force-field flickers out — Della slips cleanly toward The Stacks!');
              audio.play('skillOk');
              awardXP21(95, 'cycling the Corrections Center yellow force-field');
              window.refreshZoneMarkers?.();
              hide();
            } else {
              jam('emitter_sci');
              harmPlayer(10, 'Feedback surge jolts your wrist (-10 HP) and locks out the diagnostic keypad!');
              addHeat(1);
              show('Vault City Corrections Center', 'Diagnostic Lockout', 'The Vault-Tec emitter shocks you (-10 HP) and locks out software overrides. Only physical shorting or Barkus’s keycard will drop it now.', [['Step back.', hide]]);
            }
          }]);
        }
        if (!isJammed('emitter_rep') && (hasSkill('repair', 40) || state.bag.wrench)) {
          opts.push(['Short the secondary capacitor to brown out the barrier.', () => {
            if (barkusWatching) {
              addHeat(2, 'Officer Barkus spots your tool on the emitter shroud and draws his weapon!');
              return window.startHostileEncounter('vcDowntown', 'correctionsGuard', 'Sabotaging detention hardware?! Weapons free!');
            }
            const r = skillRoll16('repair', 0);
            if (r.ok) {
              s.joraFreed = true;
              addSolidarity('bell', 2);
              addHeat(2, 'Sparks pop as the yellow barrier dies — Della bolts for the door!');
              audio.play('skillOk');
              awardXP21(95, 'shorting the Corrections Center force-field');
              window.refreshZoneMarkers?.();
              hide();
            } else {
              jam('emitter_rep');
              harmPlayer(10, 'High-voltage arc blasts across your fingers (-10 HP) and welds the shroud shut!');
              addHeat(1);
              show('Vault City Corrections Center', 'Capacitor Arc', 'High-voltage feedback burns your fingers (-10 HP) and fuses the secondary lead.', [['Step back.', hide]]);
            }
          }]);
        }
        opts.push(...life.at('forceFieldEmitter','Cell B'),['Leave it alone.', hide]);
        return show('Vault City Corrections Center', 'Yellow Force-Field Relay Console',
          'A Vault-Tec detention panel humming with high-voltage current feeding the yellow cell barriers.' +
          (barkusWatching ? ' Officer Barkus is watching this panel like a hawk from two paces away.' : ''), opts);
      }
      if (id === 'correctionsArmory') {
        const openVaultArmory = () => {
          hide();
          state.correctionsStock ??= {...window.SERVANTS_STORES.corrections};
          loot22('armory', 'Corrections High-Security Armory', state.correctionsStock);
        };
        if (s.correctionsArmoryOpen) return openVaultArmory();
        const barkusAlive = !isNpcDead('correctionsGuard', 'vcDowntown');
        const barkusWatching = barkusAlive && !s.barkusDistracted && !hasSkill('sneak', 55);
        const opts = [];
        if (state.bag.cellKey) {
          opts.push(['Unlock the Corrections Armory with Officer Barkus’s Keycard.', () => {
            s.correctionsArmoryOpen = true;
            audio.play('unlock');
            awardXP21(90, 'unlocking the Corrections Armory with Barkus’s keycard');
            openVaultArmory();
          }]);
        }
        if (!isJammed('armory') && (hasSkill('lockpick', 55) || hasSkill('science', 55))) {
          opts.push(['Bypass the high-security Vault City biometric lock.', () => {
            if (barkusWatching) {
              addHeat(2, 'Officer Barkus catches you cracking the Corrections Armory!');
              return window.startHostileEncounter('vcDowntown', 'correctionsGuard', 'Touch that armory again and you’re dead!');
            }
            const r = skillRoll16(hasSkill('science', 55) ? 'science' : 'lockpick', -10);
            if (r.ok) {
              s.correctionsArmoryOpen = true;
              addHeat(2, 'The heavy security locker clicks open cleanly!');
              audio.play('unlock');
              awardXP21(110, 'cracking the Vault City Corrections high-security armory');
              openVaultArmory();
            } else {
              jam('armory');
              addHeat(2, 'The biometric panel locks out in crimson — only Barkus’s keycard can override it now!');
              audio.play('locked');
              show('Vault City Corrections Center', 'Biometric Lockout', 'The security panel flashes red and seals solid. Only Officer Barkus’s keycard will override it now.', [['Step back.', hide]]);
            }
          }]);
        }
        opts.push(...life.at(id,'Underside of the evidence drawer'),['Leave the sealed locker alone.', hide]);
        audio.play('locked');
        return show('Vault City Corrections Center', 'High-Security Contraband Armory Locker',
          'A reinforced Vault City Security cabinet bolted beside the detention wing, holding confiscated high-grade firearms and pre-war energy weapons.' +
          (barkusWatching ? ' Officer Barkus has a clear line of sight on the lock.' : ''), opts);
      }
      if (id === 'vault8Guard') {
        return barkNpc('vcDowntown', 'vault8Guard', medicalEntry(s)
          ? ['Medical escort badge logged. Proceed inside Vault 8.', 'Stay inside Level 1 Medical and Archives, courier.']
          : suitExposed()
            ? ['That yellow 13 isn’t Vault 8. Move along.', 'First-Tier Citizens and medical staff only.', 'Step clear of the Vault 8 blast portal.']
            : ['Vault 8 archives are strictly Citizen-only.', 'Thirty-three years since the Chosen One, and regulations haven’t budged.', 'Keep moving, outsider.']);
      }
      if (id === 'vault8Gate') {
        const guardDead = isNpcDead('vault8Guard', 'vcDowntown');
        if (medicalEntry(s) || guardDead) {
          hide();
          return window.travelToZone('vcVault8', [575, 705]);
        }
        const v8Opts = [];
        // Authentic Fallout 2 Vault 8 Prestige: strictly Citizen / earned credential gated — no trivial free IN 8 bluff!
        if (!isBurned('vault8Guard') && (hasSkill('doctor', 65) || hasSkill('speech', 75))) {
          v8Opts.push(['“Emergency Level 1 Auto-Doc bio-calibration under Dr. Troy — check Medical Dispatch Code 8-Alpha.”', () => {
            const sk = hasSkill('doctor', 65) ? 'doctor' : 'speech';
            const r = skillRoll16(sk, -10);
            if (r.ok) {
              s.vault8Access = true;
              audio.play('skillOk');
              awardXP21(100, 'passing the strict Vault 8 medical security screening');
              speakAs('Vault 8 Mountain Entrance', 'Vault 8 Gate Guard', 'Vault',
                'Code 8-Alpha checks out — though how a Vault 13 bondservant knows Vault 8 surgical protocols is beyond me. Level 1 Medical only; one step out of line and my laser rifle settles it.',
                [['Step through the Vault 8 Blast Door.', () => { hide(); window.travelToZone('vcVault8', [575, 705]); }]]);
            } else {
              burn('vault8Guard');
              addHeat(2, 'The Vault 8 Gate Guard catches your false medical code and flags your collar (+2 Heat)!');
              audio.play('denied');
              speakAs('Vault 8 Mountain Entrance', 'Vault 8 Gate Guard', 'Vault',
                'Fraudulent medical dispatch! Citizens, Council Archive Writ holders, and badged Medical Escorts ONLY cross this blast door. Step back before I open fire.',
                [['Step back.', hide]]);
            }
          }]);
        }
        if ((window.isNight2274() && hasSkill('sneak', 65)) || (!isJammed('v8Hatch') && hasSkill('lockpick', 65))) {
          v8Opts.push([window.isNight2274() && hasSkill('sneak', 65)
            ? 'Wait for the 02:00 guard rotation and slip silently through the auxiliary Vault 8 personnel hatch.'
            : 'Bypass the auxiliary Vault 8 maintenance personnel hatch while the guard scans the plaza.', () => {
            const useSneak = window.isNight2274() && hasSkill('sneak', 65);
            const r = skillRoll16(useSneak ? 'sneak' : 'lockpick', useSneak ? -5 : -10);
            if (r.ok) {
              s.vault8Access = true;
              audio.play('skillOk');
              awardXP21(110, 'infiltrating Vault 8 through the auxiliary personnel hatch');
              hide();
              update('You slip cleanly through the auxiliary personnel hatch into Vault 8 Level 1!');
              window.travelToZone('vcVault8', [575, 705]);
            } else {
              if (!useSneak) jam('v8Hatch');
              addHeat(2, 'The Vault 8 Gate Guard catches you at the blast arch and raises his laser rifle!');
              window.startHostileEncounter('vcDowntown', 'vault8Guard', 'Unauthorized breach at Vault 8! Lethal force authorized!');
            }
          }]);
        }
        v8Opts.push(['“How does anyone get authorized to enter Vault 8?”', () => speakAs('Vault 8 Mountain Entrance', 'Vault 8 Gate Guard', 'Vault',
          'Same law since First Citizen Lynette’s day: First-Tier Citizens ONLY — meaning you pass the Proconsul’s Citizenship Exam on Council Plaza, carry a Council Archive Writ signed by a sitting Councilor, or wear an official Medical Escort Badge from Vault 8 Supply. Day Passes stop right at my boots.',
          [['“Understood.”', hide]])]);
        v8Opts.push(['“Step aside — I’m going inside Vault 8.”', () => {
          addHeat(3, 'You challenge the Vault 8 Gate Guard!');
          window.startHostileEncounter('vcDowntown', 'vault8Guard', 'Breach attempt on Vault 8! Open fire!');
        }, 'bad']);
        v8Opts.push(...life.at(id,'The dry gang'),['Step back.', hide]);
        return speakAs('Vault 8 Mountain Entrance', 'Vault 8 Gate Guard', 'Vault',
          'Halt, Thirteen. Your Courtyard Day Pass ends at this threshold. Behind this circular blast door lies Vault 8 — First-Tier Citizens, Council Archive Writ holders, and badged Medical Escorts ONLY.', v8Opts);
      }
      if (id === 'maintenanceDoor') {
        if(Z.vcDowntown.continuous?.includes('vcMaintenance'))return update('Walk in through the Maintenance Center door.');
        hide();
        return window.travelToZone('vcMaintenance', [565, 590]);
      }
      // Murder on Citizen's Walk — 3-Clue Noir Detective Mystery!
      if (id === 'probateCrimeScene') {
        s.murderClues ||= {};
        const clueCount = findings(s);
        if (!s.murderStage && (clueCount || state.bag.probateBadge)) s.murderStage = s.murderOutcome ? 2 : 1;
        if (!window.SERVANTS_ZONES.vcDowntown.zoneProps.probateCrimeScene.showWhen())
          return update('A gardener trims the hedge beside the walk.');
        if (!s.murderStage && !s.murderOutcome && !state.bag.probateBadge && !clueCount) {
          s.murderStage = 1;
          state.bag.probateBadge = 1;
          state.bag.bookFirstAid = (state.bag.bookFirstAid || 0) + 1;
          audio.play('pickup');
          awardXP21(40, 'examining Probate Clerk Guthrie’s crime scene on Citizen’s Walk');
          return show('Inner Downtown   /   Murder on Citizen’s Walk', 'Probate Clerk Guthrie — Staged Murder?',
            'Citizen Calloway’s former probate clerk Guthrie lies cold beside the clipped park hedge. A rusted Stacks kitchen knife sits conspicuously next to his ribs — yet the puncture barely bled, as if his heart stopped before the blade went in.\n\n' +
            'Tucked beneath his collar, your fingers pull free a Bloodstained Council Door Key stamped AIDE PASS #04 — 02:15, plus Guthrie’s clean First Aid Book.\n\n' +
            'Three leads stand out immediately:\n' +
            '• Have Dr. Troy inside Vault 8 Medical inspect the strange bloodless wound / badge residue.\n' +
            '• Check Council Aide Pass #04 against the Downtown Maintenance Diagnostic Console.\n' +
            '• Ask Curtis at the Spittoon who bought a rusted Stacks knife last night.',
            [['Pocket Bloodstained Council Door Key & First Aid Book.', () => { hide(); update('Started investigation: Murder on Citizen’s Walk (+Bloodstained Council Door Key, +First Aid Book).'); }]]);
        }
        return show('Inner Downtown   /   Murder on Citizen’s Walk', 'Probate Clerk Guthrie’s Crime Scene (' + clueCount + '/3 Clues)',
          (s.murderOutcome
            ? 'Investigation closed (' + (s.murderOutcome === 'exposed' ? 'Councilor Halvorsen exposed to Marsh' : s.murderOutcome === 'blackmailed' ? 'Councilor Halvorsen blackmailed privately' : s.murderOutcome==='pouch'?'statement sealed at the NCR commission':'Dr. Hollis framed') + ').'
            : 'Clues gathered so far (' + clueCount + '/3):\n' +
              '• ' + (s.murderClues.autopsy ? '✓ The medical evidence puts the knife wound after death.' : '○ Unchecked: Ask Dr. Troy inside Vault 8 Medical about the bloodless wound.') + '\n' +
              '• ' + (s.murderClues.doorLog ? '✓ Pass #04 puts Halvorsen’s aide at the park at 02:15.' : '○ Unchecked: Query the Maintenance Center Diagnostic Console for Aide Pass #04.') + '\n' +
              '• ' + (s.murderClues.knife ? '✓ The blade came through the Spittoon in a blue sleeve.' : '○ Unchecked: Ask Curtis at the Spittoon about the planted Stacks knife.') +
              (clueCount >= 2 ? '\n\nYou have enough hard proof to expose Councilor Halvorsen to Councilor Marsh — or blackmail Halvorsen directly inside Central Council Chamber.' : '')),
          [...life.at(id,'At the hedge'),['Step back.', hide]]);
      }
      // Dr. Hollis (Medical Supply Officer — also rewards a Vault 8 Medical Escort Badge once meds reach Dr. Lin!)
      if (id === 'permitClerk') {
        s.askedHollis=true;
        if (s.chemDilemma==='trial' || s.chemDilemma==='dispenser') {
          return localTalk(id,'Vault 8 Medical Supply','Dr. Hollis','Vault',s.chemDilemma==='trial'
            ? 'Six lucky people. Troy calls that a sample. I call it the first six.' :
            'We had to put an armed guard on a box of expired medicine. I hope you’re proud.',
            [['“Keep the next lot cold.”',hide]]);
        }
        if (s.chemDilemma === 'delivered') {
          if (!state.bag.vault8Pass && !s.vault8Access) {
            state.bag.vault8Pass = 1;
            s.vault8Access = true;
            audio.play('pickup');
            awardXP21(40, 'receiving a Vault 8 Medical Escort Badge from Dr. Hollis');
            return speakAs('Vault 8 Medical Supply   /   Dr. Hollis', 'Dr. Hollis', 'Vault',
              'Dr. Lin got word through the courier grapevine — the antibiotic cartridges held cold all the way to her Courtyard tent! Listen: my mentor Dr. Troy quietly signed off on those crates. Take my spare Vault 8 Medical Escort Badge — walk right past the Gate Guard and go see him on Level 1.',
              [['Take Vault 8 Medical Escort Badge.', () => { hide(); update('Dr. Hollis gave you a Vault 8 Medical Escort Badge! You can now enter Vault 8.'); }]]);
          }
          return speakAs('Vault 8 Medical Supply   /   Dr. Hollis', 'Dr. Hollis', 'Vault',
            'Dr. Lin’s fever ward is stocked and my Vault 8 Medical Escort Badge is yours. Go talk to Dr. Troy down inside Vault 8 Level 1 whenever you get a chance.',
            [['“Your secret’s safe.”', hide, 'good']]);
        }
        if (s.chemDilemma === 'smuggled') {
          return localTalk('permitClerk','Vault 8 Medical Supply   /   Dr. Hollis', 'Dr. Hollis', 'Vault',
            'Keep that Auto-Doc cooler buried deep in your pack until you clear Sergeant Stark’s gate! Dr. Lin’s tent sits in the Outer Courtyard — if Stark already has Security’s eyes on you and tosses your pack, we’re both finished.',
            [['“I’m on my way.”', hide]]);
        }
        if (s.chemDilemma === 'blackmailed') {
          const pushOpts = [
            ['“Change of heart, Doctor — fifty more caps or I call the Vault 8 Gate Guard right now.”', () => {
              addHeat(2, 'Dr. Hollis snaps under pressure and screams for the Vault 8 Gate Guard!');
              window.startHostileEncounter('vcDowntown', 'vault8Guard', 'Security! This bondservant is extorting Vault 8 medical staff!');
            }, 'bad'],
            ['“Relax, Hollis. Keep quiet.”', hide]
          ];
          return speakAs('Vault 8 Medical Supply   /   Dr. Hollis', 'Dr. Hollis', 'Vault',
            'You already bled me for a hundred twenty caps and my last Stimpaks! Leave me alone before Security sees us talking.', pushOpts);
        }
        // A courier with a reason to know about the fever can be trusted
        // early. By the second morning the shortage is common knowledge.
        if (!s.chemDilemma && !state.bag.autoDocMeds && s.day < 2 &&
            !(s.metLin || s.linDrain || s.linAsked || s.noticeRead || s.returnPaid === 'clinic' ||
              s.tailOutcome === 'followers' || s.patronCharterFound || s.vault8Access)) {
          return localTalk('permitClerk','Medical Supply', 'Dr. Hollis', 'Vault',
            'They’ll burn this whole batch tomorrow. Have you seen the fever tent outside the gate? Ask Lin what she needs.',
            [['“I’ll ask.”', hide]]);
        }
        const hOpts = [];
        if (isLowInt()) {
          hOpts.push(['“Cold box got ice cream?”', () => speakAs('Vault 8 Medical Supply   /   Dr. Hollis', 'Dr. Hollis', 'Vault',
            'Shh! No — not ice cream, please keep your voice down and walk away!', [['“Aww.”', hide]])]);
        }
        hOpts.push(['“Hand me the Auto-Doc Medpack — I’ll get it past Stark to Dr. Lin in the Outer Courtyard.”', () => {
          s.chemDilemma = 'smuggled';
          state.bag.autoDocMeds = 1;
          audio.play('pickup');
          awardXP21(35, 'agreeing to smuggle Vault 8 Auto-Doc meds to Dr. Lin');
          update('Received Diverted Auto-Doc Medpack. Smuggle it south to Dr. Lin in the Outer Courtyard.');
          speakAs('Vault 8 Medical Supply   /   Dr. Hollis', 'Dr. Hollis', 'Vault',
            'Thank God… here, wrap it tight under your kit. Keep your head down at Sergeant Stark’s checkpoint — if patrol’s already looking for a reason to search you, he’ll seize the cooler on sight. Get it straight to Dr. Lin.',
            [['Pocket the Diverted Auto-Doc Medpack.', hide]]);
        }, 'good']);
        hOpts.push(['“Citizenship’s worth more than one cooler, Hollis. Give me 120 caps and two Stimpaks, and I saw nothing.”', () => {
          s.chemDilemma = 'blackmailed';
          state.caps += 120;
          state.bag.shot = (state.bag.shot || 0) + 2;
          addSolidarity('ledger', -1);
          addHeat(1, 'You extort Dr. Hollis for 120 caps and 2 Stimpaks — the Courtyard clinic goes without antibiotics.');
          audio.play('capClink');
          awardXP21(40, 'blackmailing Dr. Hollis over diverted Auto-Doc meds');
          speakAs('Vault 8 Medical Supply   /   Dr. Hollis', 'Dr. Hollis', 'Vault',
            'You vulture… fine! Take every cap in my coat and two Stimpaks. I’m locking the cooler back in Vault 8 storage — those Courtyard kids can thank you when the fever spikes.',
            [['Pocket 120 caps and 2 Stimpaks.', hide]], { forceExit: true });
        }, 'bad']);
        hOpts.push(['“Diverting Vault 8 medical stock is theft of Citizen property. I’m turning you in to Security right now.”', () => {
          s.chemDilemma = 'exposed';
          state.caps += 90;
          addHeat(-3, 'Security hauls Dr. Hollis away in irons — your Heat drops by 3 and you collect a 90-cap informant bounty.');
          addSolidarity('ledger', -2);
          addSolidarity('gate', -1);
          audio.play('capClink');
          awardXP21(55, 'exposing Dr. Hollis to Vault City Security');
          window.refreshZoneMarkers?.();
          if (typeof renderScene16 === 'function') renderScene16();
          speakAs('Vault 8 Medical Supply   /   Security Arrest', 'Dr. Hollis', 'Vault',
            'Wait — NO! Those cartridges were headed for the incinerator! People outside the wall are dying!',
            [['Pocket the 90-cap Security bounty as guards haul Hollis away.', hide]], { forceExit: true });
        }, 'bad']);
        hOpts.push(['“Not my problem.”', hide]);
        return localTalk('permitClerk', 'Vault 8 Medical Supply   /   Dr. Hollis', 'Dr. Hollis', 'Vault',
          'Keep your voice down, Thirteen! Vault 8 burns “near-expiry” Auto-Doc antibiotics while Courtyard servants die of rad-fever. I skimmed one intact cooler for Dr. Lin’s tent, but Stark’s tossing bags at the gate — if Security catches me, they strip my Citizenship and dump me outside the wall.',
          hOpts);
      }
      if (id === 'patronRegistry') {
        s.registryKnown=true;
        if (s.patronCharterFound) {
          return show('Vault 8 Estate Registry   /   Drawer 09', "Citizen Calloway's Estate Charter",
            'Drawer 09 stands unlatched. You already recovered Citizen Calloway’s signed Estate Charter.',
            [...life.at('drawerFelt','The lining of Drawer 09'),['Close.', hide]]);
        }
        const openArdenFile = (xp, how) => {
          if (s.patronCharterFound) return hide();
          s.patronCharterFound = true;
          state.bag.patronCharter = 1;
          audio.play('pickup');
          awardXP21(xp, how);
          show('Vault 8 Estate Registry   /   Drawer 09', "Citizen Calloway's Estate Charter Recovered!",
            'Inside Drawer 09 rests a ribbon-sealed Charter paper signed by Citizen Calloway:\n\n' +
            '“Under Article IV of Vault City’s own Charter, nobody born in a Vault can be resold as a servant without a Vault 8 witness on record. If I’m dead before the vote, Lot #09 walks free.”',
            [['Pocket Citizen Calloway’s Estate Charter.', () => { hide(); update('Recovered Citizen Calloway’s Estate Charter.'); }]]);
        };
        const opts = [];
        if (suitExposed()) {
          opts.push([
            'Hold your exposed Vault 13 jumpsuit collar plate beneath the optical vault-weave scanner.',
            () => openArdenFile(80, 'opening Citizen Calloway’s probate drawer with your exposed Vault 13 suit weave')
          ]);
        }
        if (state.bag.annexCard) {
          opts.push([
            'Swipe your Annex Clearance Card to override Drawer 09.',
            () => openArdenFile(80, 'recovering Citizen Calloway’s Estate Charter from Drawer 09')
          ]);
        }
        if (!isJammed('drawer09') && (hasSkill('science', 35) || hasSkill('lockpick', 40))) {
          opts.push([
            'Bypass Drawer 09’s probate latch. '+(hasSkill('science',35)?'Trace the circuit.':'Pick the lock.'),
            () => {
              const ok = skillRoll16(hasSkill('science', 35) ? 'science' : 'lockpick', 0).ok;
              if (ok) {
                openArdenFile(80, 'recovering Citizen Calloway’s Estate Charter from Drawer 09');
              } else {
                jam('drawer09');
                addHeat(1, 'Drawer 09’s probate lock jams into security hold (+1 Heat)!');
                audio.play('denied');
                show('Vault 8 Estate Registry', 'Probate Lockout',
                  'The brass probate seal clicks into lockout. Only the Vault-Tec weave scanner (unequip outer armor to show your Vault 13 blue) or an Annex Clearance Card can open Drawer 09 now.',
                  [['Step back.', hide]]);
              }
            }
          ]);
        }
        if (isJammed('drawer09')) opts.push(['Check the red light.',()=>show('Estate Registry','Manual lockout',
          'The latch is jammed. The collar reader and Annex card slot still have power.',[['Step back.',hide]])]);
        opts.push(...life.at(id,'Estate Registry'),['Step back.', hide]);
        return show('Vault 8 Estate Registry   /   Inner Downtown', 'Estate Registry Kiosk — Drawer 09',
          suitExposed()
            ? 'A brass Vault City probate terminal etched: ESTATE OF CITIZEN CALLOWAY — LOT #09. Its optical Vault-Tec weave scanner turns steady green as it reads your exposed Vault 13 blue.'
            : 'A brass Vault City probate terminal etched: ESTATE OF CITIZEN CALLOWAY — LOT #09. An amber optical Vault-Tec fabric scanner blinks vainly against your outer gear.',
          opts);
      }
    }

    // Classic Fallout 2 Narrated 4-Slide Act I Epilogue Sequence (zero HUD changes, dead-NPC & dilemma reactive!)
    function showAct1Slides(outcomeId, title, outcomeLead) {
      const martaDead = isNpcDead('cook', 'processingGate');
      const pellDead = isNpcDead('fitter', 'processingGate');
      const kessDead = isNpcDead('walker21', 'processingGate');

      // An accepted deposition or completed operation survives its author.
      // Never send a dead actor out on another shift in the epilogue.
      const gone = (id,where) => isNpcDead(id,where);
      const tessaGone = gone('tessaStacks','stacksTenements');
      const dellaGone = gone('prisonerJora','vcDowntown');
      const cellsSummary = (() => {
        if (s.chiefServant) {
          return 'Within forty-eight hours of your tip to Clerk Lindner, Vault City Security raided the Stacks cookfire and bricked over Rico’s cellar hatch. Connar’s Ledger burned in the Courtyard incinerator, and every servant who survived learned to lower their eyes when Lot #09 walked past in clean Vault blue.';
        }
        const parts = [];
        if (martaDead && s.raidLedgerDelivered) parts.push(tessaGone
          ? 'With both Marta and Tessa gone, the Stacks kids took turns reciting the raid dates from memory at the end of every shift.'
          : s.sealDelivered ? 'Tessa read the names over the lye tubs. This time the copies bore the City seal. Marta’s was the first name on the back.'
          : 'Tessa kept the dates circulating after Marta died. It took one more set of clean sheets every week.');
        else if (martaDead) parts.push('With Marta Kowalski gunned down outside the Processing Gate, The Ledger’s unsigned petitions blew into the drainage ditches.');
        else if (s.raidLedgerDelivered && s.sealDelivered) parts.push('Armed with both the Acquisition Raid Ledger and Vault City’s own Notary Seal, Marta Kowalski’s Ledger cell forced every Courtyard clerk to print servant names on real parchment.');
        else if (s.raidLedgerDelivered && tessaGone) parts.push('Marta stayed up two shifts copying the dates. Tessa’s place by the fire stayed empty.');
        else if (s.raidLedgerDelivered) parts.push('Marta Kowalski and Tessa circulated copied pages of the Acquisition Raid Ledger across The Stacks, turning hushed rumors into signed petitions.');
        else parts.push('Without hard proof from the Processing Annex, Marta Kowalski kept The Ledger quiet behind bolted doors, biding her time before the NCR vote.');

        if (s.districtLife?.acts?.singleFile) parts.push('After Sneed died, somebody left white arrows on the drain. Nobody offered to lead a party through. Single travelers knew where to turn.');
        else if (pellDead) parts.push('After Old Sneed’s murder, The Gate runners scattered into the dark tunnels, leaving Connar’s chalk routes unmarked.');
        else if (s.manifoldStatus === 'sabotaged') parts.push('With the Gecko bypass blown out by voltage surges, Old Sneed sealed the Stacks cellar for good.');
        else if ((s.manifoldStatus === 'mapped' || state.bag.tunnelMap) && gone('tunnelRunner','maintenanceTunnels'))
          parts.push('Old Sneed walked the culvert alone. Without Trix there was room for one stretcher a night. People started keeping count.');
        else if (s.manifoldStatus === 'mapped' || state.bag.tunnelMap) parts.push('Beneath the brick avenues, Old Sneed and Trix ran lantern-lit caravans through the oiled Gecko culvert, smuggling families out past the outer turrets.');

        if (s.districtLife?.acts?.threeKnocks) parts.push('Three knocks passed down the fence line — when the floodlights died, the guards opened fire on an empty road while the servants slipped clear.');
        else if (kessDead) parts.push(s.manifoldStatus==='sabotaged'
          ? 'When the lights went out the people at the fence waited for Roxy’s whistle. It never came.'
          : 'Roxy’s death broke The Bell’s strike cell before a single fuse ever lit.');
        else if ((s.manifoldStatus==='sabotaged'||s.bellRelayReported) && gone('vexStacks','stacksTenements'))
          parts.push('Roxy put out the lamps for Vex. The first time the watch relit them she climbed up and did it again.');
        else if (s.manifoldStatus === 'sabotaged' || s.bellRelayReported) parts.push('Roxy and Vex watched the darkened relay lamps from the Stacks rooftops, reminding every guard in Combat Armor that Vault City’s light came from Gecko’s pipes.');
        return parts.join('\n\n');
      })();

      const shadowsSummary = (() => {
        const lines = [];
        lines.push(s.dornResolved==='soldJora' ? 'Her bed by the fire was cold. Three men on the Den road carried a receipt for Della of Modoc.' :
          isNpcDead('prisonerJora','vcDowntown') ? 'Somebody scratched out VOLUNTARY beside Della’s name. Nobody came forward to replace it.' : s.joraFreed
          ? 'Freed from Corrections Cell B, Della returned safely to the Stacks cookfire — a living Modoc witness whose story haunted Vault City’s Council all the way to the annexation vote.'
          : 'Inside the Corrections Center, Della remained behind yellow force-fields while Acquisition clerks calmly stamped another Modoc farmhand “voluntary.”');
        if (s.chemDilemma==='trial') lines.push('Six beds opened on a trial basis. A seventh bed appeared each evening after the inspector went home.');
        if (s.chemDilemma==='dispenser') lines.push('A machine with no bedside manner became the first doctor in the Courtyard to keep night hours.');
        if (s.chemDilemma==='delivered' && gone('followersMedic','outerCourtyard')) lines.push('The drugs reached the clinic. After Lin died a laundress read the dosage marks to the waiting line.');
        else if (s.chemDilemma === 'delivered') lines.push('Thanks to Dr. Hollis’s smuggled Auto-Doc antibiotics, Dr. Lin broke the Courtyard rad-fever outbreak — turning the Followers clinic into a quiet lifeline outside the inner wall.');
        else if (['exposed','blackmailed'].includes(s.chemDilemma) && gone('permitClerk','vcDowntown')) lines.push('The key to the drug store went into the ground with Hollis. The City deducted the cost of a new lock from his estate.');
        else if (s.chemDilemma === 'exposed') lines.push('Stripped of Citizenship after your report, Dr. Hollis disappeared into Corrections while Courtyard fever wards ran dry of clean medicine.');
        else if (s.chemDilemma === 'blackmailed') lines.push('Bled dry by your blackmail, Dr. Hollis locked the Auto-Doc cooler back inside Vault 8 storage — leaving the Followers tent empty-handed.');
        if (s.tailOutcome === 'followers') lines.push('Dr. Lin’s Radscorpion antivenom vials saved three fence sweepers before the week was out.');
        if (s.vault8ComputerHacked) lines.push('Deep beneath the mountain rock, Vault 8’s Central Computer quietly kept Lot #09 indexed as Citizen-Exempt — a ghost edit neither Halvorsen nor his clerks ever tracked down.');
        if (s.citizenshipPassed && gone('proconsulExam','vcCouncil')) lines.push('The examiners buried Mercer with a perfect score on his desk. It took his replacement a week to work out whose it was.');
        else if (s.citizenshipPassed) lines.push('At the Proconsul’s desk, Mercer framed your perfect 100% Citizenship Exam sheet behind glass — the first outsider since 2241 to beat Vault City’s own impossible rubric.');
        if (s.waterChipsFound) lines.push('Tucked inside your pack sat a single pre-war Vault 13 Water Chip pulled from Vault 8 Crate #409 — quiet proof of the clerical blunder that launched legends a century before.');
        if (s.pitRank >= 3) lines.push('Down behind The Spittoon, the Courtyard back-alley ring still whispered about the Vault 13 kid who flattened “Iron-Jaw” Garrick bare-handed.');
        if (s.vault8ImplantDone && gone('drTroy','vcVault8')) lines.push('The implant kept time long after Troy’s pulse stopped. Nobody liked to go near the Auto-Doc after that.');
        else if (s.vault8ImplantDone) lines.push('In Vault 8’s quiet Medical Bay, aging Dr. Troy closed the Auto-Doc lid with a faint smile — reminded of another Vault 13 traveler who bent Vault City’s rules thirty-three years before.');
        if (s.metCass && gone('cassVisitor','vcSpittoon')) lines.push('A driver put a bottle down by the door for Cass. It stayed where he put it.');
        else if (s.metCass && gone('curtisBar','vcSpittoon')) lines.push('Cass left the price of a whiskey on the bar. There was nobody left to make change.');
        else if (s.metCass) lines.push('Down at The Spittoon, Rose of Sharon Cassidy finished her whiskey under Curtis’s watchful eye and headed south with Cassidy Caravans — bound eventually for Redding and the Mojave roads.');
        if (s.connarLastStandLooted) lines.push('Beneath the flooded grates of the Overflow Cistern, Connar’s 2268 final holodisk laid six years of Stacks distrust to rest — proving the informant had never been Marta, Old Sneed, or Roxy.');
        if (s.dornResolved === 'duel') lines.push('Den bounty hunter Butch never walked back out of The Spittoon; his riveted Metal Armor changed hands, and The Den learned that hunting Modoc escapees in Vault City carried teeth.');
        else if (s.dornResolved && s.dornResolved!=='soldJora' && gone('dornBounty','vcSpittoon')) lines.push('The bounty died with Butch. Nobody wanted to collect a dead man’s wages in the Den.');
        else if (s.dornResolved === 'tricked' && dellaGone) lines.push('Butch spent two days looking for a woman already in the ground.');
        else if (s.dornResolved === 'tricked') lines.push('Sent chasing phantom tracks into the flooded Overflow Cistern, bounty hunter Butch left Vault City empty-handed while Della breathed free air.');
        else if (s.dornResolved === 'withdrawn') lines.push('In the Spittoon, Butch put his pen through the amount owed on a Modoc farmhand and asked for a fresh piece of paper.');
        if (s.murderOutcome === 'exposed') lines.push('Probate clerk Guthrie’s staged murder tore Councilor Halvorsen’s hardliner bloc apart in open session — shaking Vault City’s myth of stainless Citizens.');
        else if (s.murderOutcome === 'pouch') lines.push('Every time a new treaty went south, a clerk read Guthrie’s name into a room that had been cleared of reporters.');
        else if (s.murderOutcome==='blackmailed' && gone('chamberCorvus','vcCouncilChamber')) lines.push('In Halvorsen’s effects they found two keys and an empty autopsy folder. The clerk who found them took a week off.');
        else if (s.murderOutcome === 'blackmailed') lines.push('Councilor Halvorsen quietly buried probate clerk Guthrie’s autopsy file — and never forgot the Vault 13 servant who knew what happened at 02:15.');
        if (s.districtLife?.acts?.lastCarrier) lines.push('Someone south of the ridge answered Relay 04’s last transmission — and for a month afterward, armed strangers kept climbing the switchback looking for the names on that disk.');
        else if (isNpcDead('haleEnclave','vcPerimeterRidge')) {
          lines.push('Wind whistled through a hole in the black helmet on the ridge.' +
            (s.bosRecognized ? ' The Brotherhood carried the dead man’s orders south.' : s.relaySilenced ? ' The horn was silent.' : ' A tinny voice kept calling him back to duty.'));
        } else if (s.bosRecognized && isNpcDead('haldenBos','vcPerimeterRidge')) {
          lines.push('The copy of the patrol log never made it out of the canyon.');
        } else if (s.bosRecognized || s.haleOutcome === 'bosDuel') {
          lines.push('Up on the northern red-rock ridge, Relay 04 finally fell quiet. Knight Torrence carried your Navarro patrol log south toward Lost Hills — remembering a traveler in Vault 13 blue who faced down Enclave Advanced Power Armor and walked away.' +
            (s.haleOutcome === 'talked' ? ' Spared on the ridge, Corporal McAllister slipped south without his armor toward New Reno — lying low in Commercial Row with his Navarro dossier still buried.' : ''));
        } else if (s.haleOutcome === 'talked') {
          lines.push('Up on the northern red-rock ridge, Relay 04 finally fell quiet. Corporal McAllister handed over his Navarro patrol log and slipped south toward New Reno’s Commercial Row — a wary frontier contact keeping his Navarro dossier buried' +
            (s.rookGotEnclaveDisk ? ' while NCR Intelligence quietly archived the disk.' : ' until your paths cross again.'));
        } else if (s.haleOutcome === 'corvusSold') {
          lines.push('Tipped off by your deal with Councilor Halvorsen, Vault City patrols swept Relay 04 — finding only scorched basalt and an empty bunker where Corporal McAllister had already vanished north.');
        } else if (s.relaySilenced) {
          lines.push('Relay 04 went dead on the ridge, and nobody ever came north to relieve the post.');
        } else if (s.enclaveFragmentFound) {
          lines.push('In your pack, the Cracked Enclave Relay Fragment still blinked softly on a dead West Coast military band — answering a lone, looping broadcast of “America the Beautiful” somewhere north of Redding.');
        } else {
          lines.push('Across the Courtyard, Acquisition guards still whispered “Enclave infiltrators” whenever tensions climbed — unaware that real ghosts in black power armor were already walking the northern roads.');
        }
        lines.push('Beneath the Inner Wall drainage grilles, fresh sterile water filters and mislabeled Vault 8 ration chits kept turning up in the Stacks bearing a neat junior clerk’s cipher — quiet proof that at least one young Citizen inside Vault City Proper, Clara Penn, was risking everything to keep the outer tenements alive.');
        return lines.join('\n\n');
      })();

      const suitFooter = suitExposed()
        ? 'You walked through Vault City in exposed Vault 13 blue — an unforgotten symbol cutting both ways.'
        : 'You survived Vault City with your Vault 13 blue hidden beneath wasteland gear — trading recognition for breathing room.';

      const act2ClockDays = outcomeId === 'scandal' ? 55 : 60;
      const act2ClockLead = outcomeId === 'scandal'
        ? 'With Councilor Halvorsen under house arrest, his New Reno backers cut five days off the clock — leaving fifty-five days before they declare you dead and the NCR annexation vote goes final.'
        : outcomeId === 'indentured'
          ? 'Your work-gang breakout on the Gecko road drops you straight into Day 1 — sixty days before they declare you dead and the NCR annexation vote goes final.'
          : 'Beyond Vault City’s southern gate, the NCR annexation vote — and the deadline on Citizen Calloway’s Northern Reclamation District claim — sit sixty days away.';

      const slides = [
        {
          kicker: outcomeId === 'indentured' ? 'ACT I DEFEAT   ·   LOT #09' : 'ACT I EPILOGUE   ·   LOT #09',
          title,
          body: outcomeLead + '\n\nOrigin on record: ' + originLabel(s.origin) + '.\n' + suitFooter,
          foot: 'Vault City Heat: ' + s.heat + '/10   ·   Day ' + s.day + ' of 3'
        },
        {
          kicker: 'ACT I EPILOGUE   ·   THE THREE CELLS',
          title: s.chiefServant ? 'The Ledger Burns' : 'The Stacks Remember Connar',
          body: cellsSummary,
          foot: 'Solidarity — Ledger: ' + s.solidarity.ledger + '  ·  Gate: ' + s.solidarity.gate + '  ·  Bell: ' + s.solidarity.bell
        },
        {
          kicker: 'ACT I EPILOGUE   ·   VAULT CITY SHADOWS',
          title: 'Medicine, Prisons & Old World Static',
          body: shadowsSummary,
          foot: s.enclaveFragmentFound ? 'Relic carried into Act II: Cracked Enclave Relay Fragment' : 'Vault City Status: Pre-Annexation Tension'
        },
        {
          kicker: 'ACT II PREVIEW   ·   NW NEVADA & NORTHERN CALIFORNIA (2274)',
          title: act2ClockDays === 55 ? 'The Fifty-Five-Day Probate & Annexation Clock' : 'The Sixty-Day Probate & Annexation Clock',
          body: act2ClockLead + '\n\n' +
                'Out on the road, a fixer named Barnaby Fitch is already waiting with armed guns and a forged Death Certificate bearing your name. As long as you’re alive, the Title Guild can’t open Calloway’s old vaults—so they’re declaring you dead on paper and sending Bailiffs to clear the Stacks.\n\n' +
                'Local towns can’t stop it: you’ll need a living witness to swear your real name before Vault City’s District Registrar before time runs out.\n\n' +
                'Let Fitch walk and he’ll keep hounding the highways while the squeeze tightens—NCR customs by Day 30, Stacks heat cut and troop trucks at Redding by Day 45, vault vents cycling on Day 50, and the Inner Gate locking down on Day 55 (sabotage buys at most ' + (act2ClockDays + 12) + ' days total).\n\n' +
                'Out beyond the wall wait Gecko’s ghoul reactor crew under Lenny and Dottie, Modoc’s farms, Redding’s gold mines, New Reno’s panicked crime families, Klamath, the Den, the ruins of Broken Hills, Sierra Army Depot, Vault 26, and Navarro’s ghosts — thirty-two years after the oil rig burned.\n\n' +
                'You can keep exploring all 13 Vault City locations, upgrade gear with Valerie, or save your game for Act II.',
          foot: 'END OF ACT I — SERVANTS OF THE GATE   ·   ACT II CLOCK: ' + act2ClockDays + ' DAYS (' + (act2ClockDays + 12) + '-DAY CEILING)'
        }
      ];

      const continuation = window.frontierExit;
      if (continuation) {
        // Keep the Archive epilogue in the district slice. A traveller has
        // no knowledge of the claim, the examiner or the exemption schedule.
        const {body, who, paper} = continuation.ruling(s);
        slides[0].body = body + '\n\nOrigin on record: ' + originLabel(s.origin) + '.\n' + suitFooter;
        slides[2].body = shadowsSummary.split('Beneath the Inner Wall drainage grilles')[0].trim();
        slides[3] = {
          kicker: 'DEPARTURES   ·   THE ROAD OUT', title: paper,
          body: 'Two winters running errands inside the fence, and now someone’s packed your gear by the door. The pack feels heavier than you remember.\n\nOutside the south gate the pipeline runs north toward Gecko, and the westbound caravans are already rolling.',
          foot: 'Cleared by ' + who + '   ·   Press F2 to leave later'
        };
      }
      const renderSlide = (idx) => {
        const sl = slides[idx];
        const html = '<div class="slide2274">' +
          '<div class="slide2274-kicker"><span>' + sl.kicker + '</span><span>SLIDE ' + (idx + 1) + ' OF ' + slides.length + '</span></div>' +
          '<div class="slide2274-title">' + sl.title + '</div>' +
          '<p class="slide2274-body">' + sl.body + '</p>' +
          '<div class="slide2274-foot">' + sl.foot + '</div>' +
          '</div>';
        const btns = [];
        if (idx < slides.length - 1) btns.push(['Next Slide →', () => { audio.play('tick'); renderSlide(idx + 1); }]);
        if (idx > 0) btns.push(['← Previous Slide', () => { audio.play('tick'); renderSlide(idx - 1); }]);
        if (continuation) {
          btns.push([idx === slides.length - 1 ? 'Collect the laundry bag.' : 'Go to the estate cabin.', continuation.offer]);
          btns.push(['Stay here. Leave later with F2.', hide]);
        } else btns.push([idx === slides.length - 1 ? 'Return to Vault City.' : 'Skip Epilogue Slides.', hide]);
        show('Act I Complete   /   The Three Roads', title, '', btns, html, 'system');
      };
      renderSlide(0);
    }

    function resolveAct1Auction(outcomeId, title, summary) {
      if (s.act1Outcome) return;
      s.act1Outcome = outcomeId;
      s.day = 3;
      audio.play(outcomeId === 'indentured' ? 'denied' : 'skillOk');
      if (outcomeId !== 'indentured') awardXP21(250, 'completing Act I: The Auction (' + title + ')');
      update('ACT I COMPLETE: ' + title + '.');
      showAct1Slides(outcomeId, title, summary);
    }

    function isMarshDisgusted() {
      return !!(s.marshAlienated || s.chiefServant || s.heat >= 7 ||
        isNpcDead('fieldClerk', 'outerCourtyard') || isNpcDead('permitClerk', 'vcDowntown') || isNpcDead('courtyardTrader', 'outerCourtyard'));
    }

    function runLiveSecondAuction() {
      const marshDead = isNpcDead('councilorMarsh', 'vcCouncil') || isNpcDead('chamberMarsh', 'vcCouncilChamber');
      const corvusDead = isNpcDead('chamberCorvus', 'vcCouncilChamber');
      const rookDead = isNpcDead('deputyRook', 'vcDowntown') || isNpcDead('chamberRook', 'vcCouncilChamber');
      const parrisDead = isNpcDead('auctionClerk', 'vcCouncilChamber');
      const pellDead = isNpcDead('fitter', 'processingGate');
      const kessDead = isNpcDead('walker21', 'processingGate');

      // If blood was spilled on the Council floor (Swanson or Halvorsen dead), resolve grim Outlaw Breakout!
      if (parrisDead || corvusDead) {
        return show('Central Council Chamber   /   Martial Law', 'Blood on the Council Floor',
          'Empty brass casings litter the marble beneath the skylight. With ' + (corvusDead && parrisDead ? 'Councilor Halvorsen and Clerk Swanson' : corvusDead ? 'Councilor Halvorsen' : 'Auction Clerk Swanson') +
          ' lying dead on the chamber floor, there will be no auction — only Security kill-orders across Northwestern Nevada and Northern California.',
          [
            ['Flee Vault City as a bloodstained fugitive.', () =>
              resolveAct1Auction('outlaw', 'Blood on the Council Floor (Outlaw)',
                'You step over fallen Council marble and shoot your way clear of Vault City before the inner blast doors drop. No papers, no patron, no truce — only a shoot-on-sight bounty posted from Redding to New Reno.')],
            ['Stay in the Chamber.', hide]
          ]);
      }

      const petition = life.current();
      const heldBack = petition.q.sponsor==='withdraw' && !petition.d.callIt;
      const canMarsh = !marshDead && !isMarshDisgusted() && !heldBack;
      const canCharter = !!(s.patronCharterFound || state.bag.patronCharter);
      const canCitizenPass = !!s.citizenshipPassed;
      const canNCR = !rookDead && !s.chiefServant && !!(s.raidLedgerCopied || s.rookBriefed || willingWitness(s));
      const canGate = !pellDead && !s.chiefServant && s.manifoldStatus !== 'sabotaged' && !!(s.conduitOpened || state.bag.tunnelMap || s.manifoldStatus === 'mapped');
      const canForge = !!(state.bag.notarySeal || s.stampLifted);
      const canBell = !kessDead && !s.chiefServant && s.manifoldStatus !== 'mapped' && s.manifoldStatus !== 'tapped' && !!(s.manifoldStatus === 'sabotaged' || s.bellRelayReported || s.solidarity.bell >= 2);
      const canMainframe = !!s.vault8ComputerHacked;
      const canScandal = s.murderOutcome === 'exposed';
      const canChief = !!s.chiefServant;

      const openFloorChoices = () => {
        const ncrReason = s.raidLedgerCopied && willingWitness(s)
          ? 'Present both the Acquisition Raid Ledger and Della’s Modoc testimony for Deputy Commissioner Castellano’s NCR Bid.'
          : s.rookBriefed && !s.raidLedgerCopied && !willingWitness(s)
            ? 'Have Deputy Commissioner Castellano read the depositions already on file and accept the NCR Bid.'
          : willingWitness(s) && !s.raidLedgerCopied
            ? 'Put Della’s Modoc testimony in front of the Council and accept Deputy Commissioner Castellano’s NCR Bid.'
            : 'Present the Acquisition Raid Ledger and accept Deputy Commissioner Castellano’s NCR Bid.';
        const floorIntro =
          'Councilor Halvorsen slams his palm onto the rail: “Four hundred caps from Municipal Maintenance — assign Subject 13 permanently to outer-wall scrub detail!”' +
          (canMarsh
            ? '\n\nCouncilor Adeline Marsh rises immediately: “Six hundred caps from the Reformist Caucus — with full Regional Travel Authorization!”'
            : marshDead
              ? '\n\nCouncilor Marsh’s seat stands starkly empty — nobody rises from the Reformist bench.'
              : heldBack ? '\n\nMarsh keeps her promise. You’ll have to make your own case.'
              : '\n\nCouncilor Adeline Marsh stays seated with her ledger shut: “After what Lot #09 has done in Vault City, the Reformist Caucus withdraws its bid.”') +
          (canNCR ? '\n\nDeputy Commissioner Frank Castellano steps up to the brass rail: “The New California Republic objects to Lot #09 pending Commission review of Acquisition Office filings!”' : '') +
          (canChief ? '\n\nCouncilor Halvorsen smirks coldly: “Or — given Subject 13’s service to Clerk Lindner — we waive outer detail and appoint a new Chief Servant over the Stacks.”' : '') +
          '\n\nSenior Auction Clerk Swanson looks down from the lectern beneath the golden skylight: “Lot #09 — final floor response before the gavel falls.”';

        const floorBtns = [];
        if (canMarsh) {
          floorBtns.push(['Accept Councilor Adeline Marsh’s Reformist Bid.', () =>
            resolveAct1Auction('reformist', 'Councilor Marsh’s Reformist Bond',
              'Councilor Marsh outbids Councilor Halvorsen’s hardliners cleanly. Clerk Swanson stamps your collar plate with official Reformist regional travel authorization — opening Gecko, Modoc, and Redding legally, even while Vault City still owns your name on paper.')]);
        }
        if (canCharter) {
          floorBtns.push(['Lay Citizen Calloway’s Estate Charter on the lectern — invoke Article IV Constitutional Manumission.', () =>
            resolveAct1Auction('charter', 'Section 9 Legal Challenge (Citizen Calloway’s Charter)',
              'You lay Citizen Calloway’s ribbon-sealed Estate Charter squarely under Clerk Swanson’s gavel. Councilor Halvorsen goes white as Article IV is read into the record. Under Vault City’s own Charter, Lot #09 is declared void — you walk out owning your own papers, bound to neither Council nor Republic.')]);
        }
        if (canCitizenPass) {
          floorBtns.push(['Slam Proconsul Mercer’s 100% Citizenship Exam Hash onto the lectern — demand recognition as a Vault Citizen!', () =>
            resolveAct1Auction('citizenExam', 'Provisional Citizen by Merit (Proconsul Exam)',
              'You drop Proconsul Mercer’s 100% Citizenship Exam score squarely under the skylight. Councilor Halvorsen sputters about technicalities, but the gallery goes dead quiet—nobody since the Chosen One in 2241 has passed Vault City’s exam clean. Swanson slams the gavel and voids Lot #09, granting you Provisional Citizen standing inside the walls.')]);
        }
        if (canMainframe) {
          floorBtns.push(['Tell Clerk Swanson to query the Vault 8 Central Mainframe — Lot #09 is already indexed Citizen-Exempt.', () =>
            resolveAct1Auction('mainframe', 'Ghost in the Mainframe (Vault 8 Override)',
              'Clerk Swanson taps your collar code into the live Vault 8 mainframe uplink and freezes. Green phosphor text blinks VAULT-CITIZEN EXEMPT — PRE-EXISTING VAULT 13 CHARTER. Councilor Halvorsen splutters in rage, powerless against Vault 8’s own sacred computer. You walk out through the golden doors as a ghost inside Vault City’s own bureaucracy.')]);
        }
        if (canScandal) {
          floorBtns.push(['Place Probate Clerk Guthrie’s murder evidence under the skylight — indict Councilor Halvorsen on the floor!', () =>
            resolveAct1Auction('scandal', 'Council Scandal — Guthrie’s Murder Indictment',
              'The clerk reads the evidence against Halvorsen’s aide out loud. People who paid to see a sale stand on their chairs to hear. Councilor Halvorsen goes ash-white as Council Honor Guards step forward to place him under house arrest. With Lot #09’s sole hardliner bidder disgraced, Clerk Swanson slams the gavel: estate liquidation dismissed, Subject 13 declared free.')]);
        }
        if (canNCR) {
          floorBtns.push([ncrReason, () =>
            resolveAct1Auction('ncr', 'NCR Annexation Witness (Deputy Commissioner Castellano)',
              'Deputy Commissioner Castellano slams your Acquisition evidence across the Council table. Outmaneuvered under full gallery eyes, Councilor Halvorsen yields Lot #09 to the NCR Commission. You leave with an NCR census badge, a paycheck — and the uneasy certainty that you are now evidence in someone else’s treaty.')]);
        }
        if (canForge) {
          floorBtns.push(['File Forged Manumission Papers embossed with the Vault City Notary Seal.', () =>
            resolveAct1Auction('forged', 'Forged Manumission (Free Wastelander)',
              'Using the brass Notary Seal lifted from the Courtyard Field Post, you file a crisp backdated estate manumission in your late patron’s crisp legal hand. Clerk Swanson checks the embossment, stamps FREE WASTELANDER, and waves you past the gate — valid everywhere until someone audits the Vault 8 archive.')]);
        }
        if (canGate) {
          floorBtns.push(['Vault the rear Maintenance Escape Hatch into Old Sneed’s Gecko Conduit.', () => {
            addHeat(4, 'Alarm klaxons wail across Central Council!');
            resolveAct1Auction('gate', 'Old Sneed’s Midnight Exodus (The Gate)',
              'Before Clerk Swanson can bring the brass gavel down, you vault the velvet stanchion and drop straight down the rear Service Maintenance Hatch into Old Sneed and Trix’s waiting arms. Total freedom under the stars — and Vault City bounties posted on every road from Modoc to The Den.');
          }]);
        }
        if (canBell) {
          floorBtns.push(['Trip the Council Floodlight Relay and trigger Roxy’s Bell Blackout.', () => {
            addHeat(6, 'Central Council plunges into darkness as the Gecko relay blows!');
            resolveAct1Auction('bell', 'The Bell’s Blackout Breakout (Roxy)',
              'You slam the emerald breaker on the Chamber relay console. Vault City’s floodlights die, turrets drop offline, and Roxy’s Bell cell tears the Courtyard gate open in the dark. You walk out free with gunpowder on your sleeves and the city locked down behind you.');
          }]);
        }
        if (canChief) {
          floorBtns.push(['Accept Councilor Halvorsen’s appointment as Chief Servant over The Stacks.', () =>
            resolveAct1Auction('chiefServant', 'The Chief Servant (Council Collaborator)',
              'Clerk Swanson replaces your rusted collar plate with polished brass. You survive Lot #09 comfortably — clean quarters, Citizen rations, and orders to keep the Stacks quiet until the NCR vote. Nobody beneath the tarps will ever speak your name without spitting.')]);
        }
        // REAL FAILURE STATE: Halvorsen wins Lot #09 (always reachable if Marsh withdrew/died and you earned no leverage — or if you yield!)
        floorBtns.push(['Yield to Councilor Halvorsen’s 400-cap Outer Maintenance Bid.', () =>
          resolveAct1Auction('indentured', 'The Ledger Burns — Outer-Wall Indenture',
            'The brass gavel slams down: “Sold — Lot #09 to Municipal Maintenance!” Security locks a heavy tracking collar over your Vault 13 blue and marches you out to the waste scrubbers. No freedom, no appeal, no revolution — just another silent contract in Vault City’s ledger.')]);
        floorBtns.push(['Draw your weapon on the Council Floor!', () => {
          addHeat(4, 'You draw steel right beneath the Central Council skylight!');
          const hostiles = ['chamberCorvus', 'auctionClerk'];
          if (!marshDead) hostiles.push(zoneId === 'vcCouncil' ? 'councilorMarsh' : 'chamberMarsh');
          window.startHostileEncounter(zoneId, hostiles, 'Security! Kill Lot #09!');
        }]);
        floorBtns.push(['Step back from the lectern.', hide]);

        return show('Central Council Chamber   /   Lot #09 Live Floor', 'The Second Auction — Choose Your Road', floorIntro, floorBtns);
      };

      return localTalk('auctionClerk', 'Central Council Chamber   /   Lot #09 Convened', 'Auction Clerk Swanson', 'Vault',
        'Order in the Chamber! Under Vault City Charter Section 9, we convene Estate Liquidation Lot #09 — Subject tagged Vault 13, former patron Citizen Calloway, deceased. Manner of Acquisition: UNVERIFIED. Floor is now open for Council bids!',
        [
          ...(isLowInt() ? [['“WAIT! ME NOT FOR SALE! ME GOT NICE BLUE PANTS!”', () => speakAs('Central Council Chamber   /   Order!', 'Auction Clerk Swanson', 'Vault',
            '*Gavel bangs frantically.* Silence! Councilor Halvorsen, please stop clutching your chest — yes, Subject 13’s verbal aptitude is… visibly below Citizen norms. Step under the skylight anyway, Lot #09.',
            [['“Okay, shiny hammer man!”', openFloorChoices]])]] : []),
          ['Step forward under the golden skylight to hear the bids.', openFloorChoices],
          ['“Wait — I need a moment with the Councilors first.”', hide]
        ]);
    }

    const gallery = zoneId === 'vcCouncil' && window.SERVANTS_ZONES.vcCouncil.gallery;
    const enterChamber = () => {
      hide();
      if (gallery) return update('West gallery, through the door across from Marsh. Call your lot at the podium.');
      window.travelToZone('vcCouncilChamber', [940, 530]);
    };
    if (gallery && s.plazaCalled && !s.act1Outcome && id === 'councilorMarsh') id = 'chamberMarsh';
    function marshOffice() {
      s.metMarsh = true;
      if (isMarshDisgusted()) {
        return speakAs('Central Council Plaza', 'Councilor Adeline Marsh', 'Skirt',
          s.chiefServant
            ? 'Clerk Lindner tells me you sold out the Stacks for an Inner Pass and caps. Citizen Calloway would be disgusted — do not expect my Caucus to bid on Lot #09.'
            : 'Blood on Vault City cobblestones and a Security watchfile thick as yours? The Reformist Caucus cannot defend Lot #09 without tearing our coalition apart. My bid is withdrawn — you’re on your own inside.',
          [
            [gallery ? 'Where do I report, then?' : 'Enter Central Council Chamber anyway.', enterChamber],
            ['Step back.', hide]
          ]);
      }
      const charterNote = s.patronCharterFound
        ? ' Wait — you actually recovered Citizen Calloway’s signed Estate Charter from Drawer 09? Bring that straight inside the Chamber! With Calloway’s brief in your hands, you can challenge Section 9 directly on the floor.'
        : ' If you haven’t checked the Vault 8 Estate Registry Kiosk back in Inner Downtown yet, Calloway left a probate brief in Drawer 09 that could turn this whole hearing upside down.';
      const mClues = findings(s);
      const mPlazaOpts = [
        [gallery ? 'Where do I report for the Second Auction?' : 'Enter Central Council Chamber now for the Second Auction.', enterChamber]
      ];
      if (s.murderStage === 1 && mClues >= 2 && !s.murderOutcome) {
        mPlazaOpts.unshift(['“Councilor Halvorsen had Citizen Calloway’s probate clerk Guthrie murdered on Citizen’s Walk — here is the proof.”', () => {
          s.murderStage = 2;
          s.murderOutcome = 'exposed';
          addSolidarity('ledger', 2);
          addRep2274('vaultCity', 2);
          addRep2274('stacks', 2);
          addKarma2274(30);
          audio.play('skillOk');
          awardXP21(110, 'exposing Councilor Halvorsen’s murder of Probate Clerk Guthrie');
          update('Exposed Councilor Halvorsen’s murder of Guthrie to Councilor Marsh! Council Scandal victory unlocked at the Second Auction.');
          speakAs('Central Council Plaza   /   Council Scandal!', 'Councilor Adeline Marsh', 'Skirt',
            'Guthrie. He’d come to certify the stub. Halvorsen’s aide made it look like somebody out of the Stacks got him. Bring that proof inside. When Swanson calls Lot Nine you’ll have the floor.',
            [['“Let’s step inside.”', hide]]);
        }]);
      }
      if (s.patronCharterFound && !s.marshVault8Writ && !s.vault8Access) {
        mPlazaOpts.unshift(['“Citizen Calloway’s Estate Charter references sealed Vault 8 records — counter-sign a Vault 8 Archive Visitor Writ for me.”', () => {
          s.marshVault8Writ = true;
          s.vault8Access = true;
          audio.play('skillOk');
          awardXP21(55, 'earning Councilor Marsh’s Vault 8 Archive Visitor Writ');
          update('Councilor Marsh signed a Vault 8 Archive Visitor Writ! You may now enter Vault 8.');
          speakAs('Central Council Plaza   /   Vault 8 Writ', 'Councilor Adeline Marsh', 'Skirt',
            'If Calloway left final notes inside Vault 8’s Central Computer, you deserve to read them before the auction. Here — a Council Archive Writ under my seal. Present it at the Vault 8 blast door and the guard will admit you to Level 1.',
            [['Take Councilor Marsh’s Vault 8 Writ.', hide]]);
        }]);
      }
      mPlazaOpts.push(['“Why did Vault City never fear Vault 13?”', () => speakAs('Central Council Plaza', 'Councilor Adeline Marsh', 'Skirt',
        'Because Vault City’s myth requires being the ONLY true vault civilization. Vault 13 is a distant rumor to the Council — no army, no treaty, nobody coming over the hills to claim an unclassified vault-born.',
        [['“Understood.”', () => runZoneAction('vcCouncil', 'councilorMarsh')]])]);
      mPlazaOpts.push(['“I need more time to prepare.”', hide]);
      return localTalk('councilorMarsh', 'Central Council Plaza', 'Councilor Adeline Marsh', 'Skirt',
        'Your late patron Citizen Calloway was a colleague of mine. Calloway bought your Vault 13 bond to prove Section 9’s “UNVERIFIED” loophole was unconstitutional. With the First Citizen’s chair deadlocked since Senior Councilman McClure passed, hardliner Halvorsen has twisted old Section 9 beyond recognition — running off-the-books border sweeps and dragging estate re-auctions straight onto the Council floor before the NCR finishes its census.' + charterNote,
        mPlazaOpts);
    }
    if (zoneId === 'vcCouncil') {
      if (id === 'councilorMarsh') return marshOffice();
      if (id === 'councilGuard') {
        return barkNpc('vcCouncil', 'councilGuard', [
          'Central Council is in session.',
          gallery ? 'The west gallery. Ring for the clerk at the podium.' : 'Lot #09 proceeds directly through the silver airlock.',
          'State your business inside, not on the steps.'
        ]);
      }
      if (id === 'proconsulExam') {
        // Authentic Fallout 2 Proconsul Gregory-style Citizenship Test (IN 9, PE 9, LK 8-9, Mentats synergy, 1 shot only!)
        if (s.citizenshipPassed) {
          return localTalk('proconsulExam','Office of the Proconsul   /   Citizenship Exam', 'Proconsul Mercer', 'Vault',
            'Still unprecedented, Thirteen… a flawless score on Proconsul Gregory’s own examination. That certified sheet clears Vault 8’s Level 1 blast portal on sight — present it in the Council Chamber and let Councilor Halvorsen argue with Vault City’s own Charter.',
            [['“I intend to.”', hide]]);
        }
        if (s.citizenshipAttempted) {
          return localTalk('proconsulExam','Office of the Proconsul   /   Citizenship Exam', 'Proconsul Mercer', 'Vault',
            'Vault City Ordinance 7 is absolute: each applicant receives ONE attempt at the Citizenship Examination in their lifetime. Your score fell short of perfection. Please clear the steps.',
            [['Step back.', hide]]);
        }
        const failExam = (reason) => {
          s.citizenshipAttempted = true;
          audio.play('denied');
          speakAs('Citizenship Examination   /   FAILED', 'Proconsul Mercer', 'Vault',
            reason + ' As mandated by First Citizen Lynette’s Charter, unsuccessful applicants are permanently barred from re-examination. Good day, outsider.',
            [['Step away from the Proconsul.', () => { hide(); update('Failed the Vault City Citizenship Test — permanently barred from retaking it.'); }]]);
        };
        const passExam = () => {
          s.citizenshipAttempted = true;
          s.citizenshipPassed = true;
          s.vault8Access = true;
          state.bag.citizenshipHash = 1;
          addRep2274('vaultCity', 2);
          audio.play('skillOk');
          awardXP21(150, 'passing Vault City’s notoriously impossible Citizenship Test (100%)');
          speakAs('Citizenship Examination   /   100% PASSED!', 'Proconsul Mercer', 'Vault',
            'Zero errors. Not a single deviation. Not since 2241 has an outsider cleared Proconsul Gregory’s exam clean. Councilor Halvorsen placed an administrative stay on granting Vault 13 bondservants full Citizenship — yet Vault 8’s blast door honors a perfect examination score automatically. Place this sheet on Clerk Swanson’s lectern at the auction, and even Halvorsen will have no legal ground left.',
            [['Take Proconsul Citizenship Exam Hash.', () => { hide(); update('PASSED THE CITIZENSHIP TEST (100%)! Vault 8 blast-door clearance granted & Citizenship floor play unlocked (+150 XP)!'); }]]);
        };
        const startExamQ3 = () => {
          const opts3 = [];
          if (hasStat('IN', 9) && hasStat('PE', 9)) {
            opts3.push(['Spot the micro-printed semantic trap in Clause 14-B and derive the exact reciprocal ratio.', () => {
              if (hasStat('LK', 8) || hasSkill('science', 65)) passExam();
              else failExam('Impressive mental acuity — yet your final stochastic variance missed by four hundredths of a percent. Without rare scientific mastery, or sheer Citizen fortune, the blind matrix breaks everyone.');
            }]);
          }
          if (hasStat('LK', 9)) {
            opts3.push(['Trust pure uncanny instinct and tap Row 4, Column 9 without even blinking.', passExam]);
          }
          opts3.push(['Select “Approve Annexation Tariff 4-A” and hand back the slate.', () =>
            failExam('Incorrect! Clause 14-B contains an intentional micro-printed contradiction designed to weed out sub-optimal minds.')]);
          speakAs('Citizenship Test   /   Part III (Final Matrix)', 'Proconsul Mercer', 'Vault',
            'Final section — Spatial Perception, Symbolic Logic, and Stochastic Convergence. You have thirty seconds to reconcile a twelve-variable Vault-Tec water/power matrix containing a deliberately microscopic drafting error.', opts3);
        };
        const startExamQ2 = () => {
          const opts2 = [];
          if (hasStat('PE', 9) || (hasStat('PE', 8) && hasSkill('science', 50))) {
            opts2.push(['Point out the hair-thin optical watermark inversion on Grid C-7 and correct the three decimal shifts.', startExamQ3]);
          }
          opts2.push(['Report that Grid C-7 matches standard Vault City specification.', () =>
            failExam('Incorrect! A genuine Citizen spots a 0.2-millimeter optical watermark inversion at a glance. Your perception is simply too dull for Vault City.')]);
          speakAs('Citizenship Test   /   Part II (Visual Acuity)', 'Proconsul Mercer', 'Vault',
            'Section Two — Perceptual Calibration. Inspect this micro-etched blueprint of Vault 8’s atmospheric scrubbers and identify any deviation.', opts2);
        };
        const startExamQ1 = () => {
          const radStage = typeof radiationStage2274 === 'function' ? radiationStage2274(state) : { tier: (state.rads || 0) >= 66 ? 1 : 0, rads: state.rads || 0 };
          const addictedChems = Object.keys(state.chems?.addicted || {});
          if (radStage.tier >= 1 || addictedChems.length > 0) {
            audio.play('denied');
            const flaws = [];
            if (radStage.tier >= 1) flaws.push('elevated wasteland radiation (' + (state.rads || 0) + ' rem)');
            if (addictedChems.length > 0) flaws.push('active chemical dependency (' + addictedChems.map(k => goods[k]?.name || k).join(', ') + ')');
            return speakAs('Citizenship Examination   /   PHYSICAL PURITY HOLD', 'Proconsul Mercer', 'Vault',
              'Hear that scanner tone, outsider? Step back from the desk! Dr. Troy’s mandatory physical purity standard disqualifies any applicant showing ' + flaws.join(' and ') + '. Vault City does not hand its Citizenship slate to irradiated or chemically dependent wastelanders. Purge yourself with RadAway or see a physician — I haven’t logged your attempt yet.',
              [['“I’ll get cleaned up and come back.”', hide]]);
          }
          if (isLowInt()) {
            s.citizenshipAttempted = true;
            s.lowIntMercer = true;
            audio.play('skillOk');
            awardXP21(25, 'attempting the Vault City Citizenship Test with Low Intelligence');
            return speakAs('Citizenship Examination   /   TRAGIC RESULT', 'Proconsul Mercer', 'Vault',
              '…You just tried to chew the stylus and drew a smiley face over Clause 4. Guard! Please escort this tragic demonstration of wasteland radiation back down the steps before they lick the marble.',
              [['“Pretty shiny stick taste like copper!”', () => { hide(); update('Proconsul Mercer disqualified you from the Citizenship Test (+25 XP for pure wasteland comedy).'); }]]);
          }
          const opts1 = [];
          if (hasStat('IN', 9)) {
            opts1.push(['Refute the circular Vault-Tec tautology in Sub-Clause III using formal symbolic logic.', startExamQ2]);
          }
          opts1.push(['Answer “First Citizen Lynette’s precedence overrides all external claims.”', () =>
            failExam('Patriotic, yet logically defective! Sub-Clause III is a classic tautology trap — only an extraordinary analytical mind sees through it.')]);
          speakAs('Citizenship Test   /   Part I (Analytical Logic)', 'Proconsul Mercer', 'Vault',
            'Bioscan nominal — zero radiation sickness, zero chemical dependency. Very well — one attempt only, strictly timed. Section One: Reconcile Vault City Charter Section 9 with Pre-War Continuity Sub-Clause III without introducing a circular axiom.', opts1);
        };
        return localTalk('proconsulExam', 'Central Council Plaza   /   Office of the Proconsul', 'Proconsul Mercer', 'Vault',
          (suitExposed() ? 'A Vault 13 bondservant approaching the Proconsul’s desk? How quaint. ' : 'State your business at the Proconsul’s desk, outsider. ') +
          'I administer Vault City’s Citizenship Examination — old Proconsul Gregory’s own rubric, paired with Dr. Troy’s mandatory purity bioscan. Zero radiation sickness, zero chemical dependency. Passing demands extraordinary intellect, razor-sharp perception, and either deep scientific rigor or rare good fortune. One attempt per lifetime — fail once and you are barred permanently.',
          [
            ...(isLowInt() ? [['“ME WANT SHINY SMART-TEST! ME VERY SMART!”', startExamQ1]] : []),
            ['“Give me the slate — I’m ready to take the Vault City Citizenship Test.” (One Attempt Only!)', startExamQ1],
            ['“Not ready yet — I’ll come back prepared.”', hide]
          ]);
      }
      if (id === 'auctionPodium') {
        if (!gallery) return enterChamber();
        if (!s.plazaCalled && !s.act1Outcome) return show('Council gallery   /   Public docket', 'Call Lot #09?',
          'A brass bell, a docket and a pencil tied to the desk. Ring for the auction party or keep your place in the book.',
          [['Call the clerk for the Second Auction.', () => {
            s.plazaCalled = true;
            hide();
            window.refreshZoneMarkers(true);
            update('The clerk has been called. Speak to Swanson or use the podium again when you’re ready.');
          }], ['Leave the bell alone.', hide]]);
        id = 'auctionLectern';
      }
    }

    if (zoneId === 'vcCouncilChamber' || gallery) {
      if (gallery && !s.plazaCalled && !s.act1Outcome && ['chamberHatch','chamberRelay'].includes(id))
        return update('Secured between sittings. The auction docket is on the podium.');
      if (s.act1Outcome && ['auctionClerk','auctionLectern','chamberHatch','chamberRelay'].includes(id)) {
        return show('Estate docket   /   Lot #09', 'The ruling stands',
          'The auctioneer’s book is shut. A clean strip of floorboards marks the place where you stood.',
          [...(window.frontierExit ? [['Leave with the road detail.', () => { hide(); window.frontierExit.road(); }]] : []), ['Step away.', hide]]);
      }
      if (id === 'chamberExitDoor') {
        hide();
        return window.travelToZone('vcCouncil', [945, 535]);
      }
      if (id === 'auctionClerk' || id === 'auctionLectern') {
        return runLiveSecondAuction();
      }
      if (id === 'chamberMarsh') {
        if (isMarshDisgusted()) {
          return speakAs('Central Council Chamber   /   Dais', 'Councilor Adeline Marsh', 'Skirt',
            (s.metMarsh ? 'I told you on the steps, Lot #09 — ' : 'Lot #09 — ') + 'the Reformist Caucus has withdrawn its bid. Unless you brought Citizen Calloway’s Charter or another play of your own, Halvorsen takes this floor.',
            [['“We’ll see.”', hide]]);
        }
        const mCluesCh = findings(s);
        const marshOrigin = s.origin === 'voluntary'
          ? 'Leaving New Arroyo voluntarily makes Halvorsen’s “unclassified Vault 13 salvage” claim even thinner. '
          : s.origin === 'raided'
            ? 'If Acquisition took you in an unlogged raid, Castellano’s Republic will have a field day with Halvorsen. '
            : '';
        const chMarshBtns = [];
        // The same woman now works on both sides of the door. Calling
        // Swanson must not remove access to an unclaimed archive writ.
        if (gallery) chMarshBtns.push(['Before we begin, about my papers…', marshOffice]);
        if (s.murderStage === 1 && mCluesCh >= 2 && !s.murderOutcome) {
          chMarshBtns.push(['Show Councilor Marsh your proof that Halvorsen murdered Probate Clerk Guthrie.', () => {
            s.murderStage = 2;
            s.murderOutcome = 'exposed';
            addSolidarity('ledger', 2);
            addRep2274('vaultCity', 2);
            addRep2274('stacks', 2);
            addKarma2274(30);
            audio.play('skillOk');
            awardXP21(110, 'exposing Councilor Halvorsen’s murder of Probate Clerk Guthrie');
            speakAs('Central Council Chamber   /   Council Scandal!', 'Councilor Adeline Marsh', 'Skirt',
              'I sent Guthrie down there. I told him he could trust that aide. Give me a minute. Then take it to Swanson. We’ll indict Halvorsen here.',
              [['“Let’s begin Lot #09 now.”', runLiveSecondAuction]]);
          }, 'good']);
        }
        chMarshBtns.push(['“Let’s begin Lot #09 now.”', runLiveSecondAuction]);
        chMarshBtns.push(['“Give me a moment to look around the Chamber.”', hide]);
        return localTalk('chamberMarsh', 'Central Council Chamber   /   Dais', 'Councilor Adeline Marsh', 'Skirt',
          marshOrigin + (s.murderOutcome === 'exposed'
            ? 'We have Halvorsen dead to rights over Guthrie’s murder! Step up to Auction Clerk Swanson and lay the indictment on the floor.'
            : s.patronCharterFound
              ? 'You brought Citizen Calloway’s Estate Charter. Put that in Swanson’s hands. Even if I sit it out, he’s bound to hear you.'
              : 'Halvorsen is opening at four hundred caps for outer-wall maintenance. I will counter at six hundred with regional travel papers — or if you’ve uncovered another lever, step up to Auction Clerk Swanson when you’re ready.'),
          chMarshBtns);
      }
      if (id === 'chamberCorvus') {
        const corvusClues = findings(s);
        const corvusOpts = [];
        if (s.murderStage === 1 && corvusClues >= 2 && !s.murderOutcome) {
          const charge = s.murderClues.doorLog
            ? 'I know your aide opened Citizen’s Walk with Pass #04 at 02:15 to silence Guthrie.'
            : 'Your man bought the knife. Troy says Guthrie was dead before it went in.';
          corvusOpts.push(['“' + charge + ' Two hundred caps and a clean Security file keep my mouth shut.”', () => {
            s.murderStage = 2;
            s.murderOutcome = 'blackmailed';
            addKarma2274(-25);
            state.caps += 200;
            s.heat = 0;
            audio.play('capClink');
            awardXP21(85, 'blackmailing Councilor Halvorsen over Guthrie’s murder');
            update('Blackmailed Councilor Halvorsen (+200 caps, Heat cleared to 0).');
            speakAs('Central Council Chamber   /   Quiet Arrangement', 'Councilor Halvorsen', 'Vault',
              '…Lower your voice, Thirteen. Two hundred caps from my private stipend and your Heat file goes straight into the incinerator. Speak one word about Guthrie on the floor and neither of us walks out clean.',
              [['Pocket 200 caps.', hide]], { talkingHead: 'halvorsen' });
          }, 'bad']);
        }
        if (s.murderStage === 1 && !s.murderOutcome && s.chemDilemma !== 'exposed' && !isNpcDead('permitClerk','vcDowntown')) {
          corvusOpts.push(['“Dr. Hollis was skimming Vault 8 medical vials — pin Guthrie’s murder on him and reward me.”', () => {
            s.murderStage = 2;
            s.murderOutcome = 'framedHollis';
            s.chemDilemma = 'exposed';
            state.caps += 100;
            addHeat(-3, 'You frame Dr. Hollis for Guthrie’s murder (+100 caps, -3 Heat).');
            addSolidarity('ledger', -2);
            audio.play('capClink');
            awardXP21(60, 'framing Dr. Hollis to please Councilor Halvorsen');
            speakAs('Central Council Chamber   /   Dark Bargain', 'Councilor Halvorsen', 'Vault',
              'A rogue Vault 8 supply officer using clinical sedatives? Tidy… remarkably tidy, Thirteen. Take a hundred caps — Security will arrest Hollis within the hour.',
              [['Pocket 100 caps.', hide]], { talkingHead: 'halvorsen' });
          }]);
        }
        if (!s.haleOutcome && !isNpcDead('haleEnclave','vcPerimeterRidge') && (state.bag.enclaveHolodisk || state.bag.enclaveFragment || s.metHalden)) {
          corvusOpts.push(['“There’s a lone Enclave soldier in Advanced Power Armor holding Relay 04 on the northern ridge. 140 caps buys his coordinates.”', () => {
            s.haleOutcome = 'corvusSold';
            state.caps += 140;
            s.heat = 0;
            audio.play('capClink');
            awardXP21(70, 'selling Relay 04’s coordinates to Councilor Halvorsen');
            window.refreshZoneMarkers?.();
            update('Sold Relay 04 coordinates to Councilor Halvorsen (+140 caps, Heat 0). Corporal McAllister flees the ridge.');
            speakAs('Central Council Chamber   /   Security Intelligence', 'Councilor Halvorsen', 'Vault',
              'Active Enclave power armor right above our perimeter wall?! Security heavy patrols move at dusk — take one hundred forty caps and a clean Heat slate, Thirteen.',
              [['Pocket 140 caps.', hide]], { talkingHead: 'halvorsen' });
          }]);
        }
        if (s.patronCharterFound) {
          corvusOpts.push(['“Wait until you see Citizen Calloway’s Estate Charter under Article IV, Councilor.”', () => speakAs('Central Council Chamber   /   First-Citizen Bloc', 'Councilor Halvorsen', 'Vault',
            'Calloway’s drawer was supposed to be sealed pending probate! Step up to the lectern if you dare — the Council won’t let a dead reformist’s parchment upend Section 9!',
            [['“We’ll see on the floor.”', hide]], { talkingHead: 'halvorsen' }), 'bad']);
        }
        if (s.citizenshipPassed) {
          corvusOpts.push(['“Proconsul Mercer just logged my 100% Citizenship Exam score — try calling me ‘salvage’ under the skylight.”', () => speakAs('Central Council Chamber   /   First-Citizen Bloc', 'Councilor Halvorsen', 'Vault',
            '*His jaw tightens visibly.* A statistical anomaly! Probably tampered with the stylus or popped New Reno chems before sitting down! My emergency stay holds until the gavel drops — step onto the floor and test it if you dare!',
            [['“See you under the skylight, Halvorsen.”', hide]], { talkingHead: 'halvorsen' })]);
        }
        if (isLowInt()) {
          corvusOpts.push(['“You look like angry prune man! Why you yell at me blue pants?”', () => speakAs('Central Council Chamber   /   Apoplexy', 'Councilor Halvorsen', 'Vault',
            '*Turns bright crimson.* “Angry prune”?! Clerk Swanson — double the outer-wall maintenance bid immediately! Put this mutant imbecile behind ten feet of concrete!',
            [['“Hehe, red face!”', hide]], { talkingHead: 'halvorsen', forceExit: true }), 'bad']);
        }
        corvusOpts.push(['“Section 9 is legalized slavery, Halvorsen — and you’re a petty tyrant.”', () => {
          s.passRevoked = true;
          delete state.bag.downtownPass;
          addHeat(2, 'Councilor Halvorsen revokes your Inner City Pass on the spot (+2 Heat)!');
          audio.play('denied');
          speakAs('Central Council Chamber   /   First-Citizen Bloc', 'Councilor Halvorsen', 'Vault',
            'Insolent piece of salvage! Clerk Swanson — revoke Lot #09’s Inner City Pass immediately! Step out that airlock and Sergeant Stark won’t let you back past the wall!',
            [['“Try me.”', hide]], { talkingHead: 'halvorsen', forceExit: true });
        }, 'bad']);
        corvusOpts.push(['“Save your speech for the gavel.”', hide]);
        return localTalk('chamberCorvus', 'Central Council Chamber   /   First-Citizen Bloc', 'Councilor Halvorsen', 'Vault',
          s.chiefServant
            ? 'Lindner speaks highly of your pragmatism, Thirteen. Step up to the lectern — Vault City rewards servants who understand order.'
            : suitExposed()
              ? 'Wearing Vault 13 colors inside First Citizen Lynette’s own Council Chamber… outrageous. Four hundred caps puts you back behind the outer perimeter fence where unclassified salvage belongs, before the NCR ruins this city.'
              : 'Covering your issue jumpsuit won’t change your file, Lot #09. Vault City survived thirty-three years since the Chosen One by keeping strict registry lines, not handing citizenship to every wasteland stray the NCR wants to count.',
          corvusOpts, { talkingHead: 'halvorsen', talkingHeadGreeting: true });
      }
      if (id === 'chamberRook') {
        const readyNCR = !s.chiefServant && !!(s.raidLedgerCopied || s.rookBriefed || willingWitness(s));
        const rOpts = [];
        if (!s.chiefServant) {
          rOpts.push(['“Do we actually have enough to beat Halvorsen when Lot #09 is called?”', () => speakAs('Central Council Chamber   /   NCR Observer Rail', 'Deputy Commissioner Castellano', 'LongHairJacket',
            readyNCR
              ? 'More than enough. Halvorsen’s entire hardline bloc depends on pretending Section 9 is “voluntary debt labor.” The moment I enter what you brought me into the Council record in front of the gallery, he can’t outbid the Republic without triggering an immediate NCR trade embargo.'
              : 'Not yet, Thirteen. Right now it’s Halvorsen’s word against an unverified servant’s. Bring me the Acquisition Raid Ledger from the Processing Annex, free Della from Corrections to testify, or find leverage of your own before you step under that skylight.',
            [['“Good to know.”', hide]])]);
          rOpts.push(['“What happens to Vault City — and to me — if the Republic takes Lot #09?”', () => speakAs('Central Council Chamber   /   NCR Observer Rail', 'Deputy Commissioner Castellano', 'LongHairJacket',
            'You walk out of Vault City’s bond with an NCR census badge and real pay — no collar, no Halvorsen. Won’t lie to you, though: the Senate will bolt your sworn testimony straight onto the annexation docket. The Republic wants Vault 8’s Auto-Docs by treaty, not by siege.',
            [['“At least you’re honest about it.”', hide]])]);
        }
        rOpts.push(['“I’ll meet you at the lectern.”', hide]);
        return localTalk('chamberRook', 'Central Council Chamber   /   NCR Observer Rail', 'Deputy Commissioner Castellano', 'LongHairJacket',
          s.murderOutcome==='pouch'&&!s.chiefServant
            ? 'Your paper went south. You and I go to the lectern. If somebody mentions Guthrie, let me do the lying.'
            : s.chiefServant
            ? 'You sold out the Stacks to Lindner — don’t look at the NCR bench for charity.'
            : readyNCR
              ? 'My pouch is open and the record is ready. Step up to Clerk Swanson and put your leverage on the floor — the moment you nod, I’ll outbid Halvorsen for the Republic.'
              : 'Without hard proof of Vault City’s village raids — either the Annex Raid Ledger or a live witness like Della from Corrections — my hands are tied. I’ll be watching the floor either way.',
          rOpts);
      }
      if (id === 'chamberHatch') {
        const canGate = !isNpcDead('fitter', 'processingGate') && !s.chiefServant && s.manifoldStatus !== 'sabotaged' && !!(s.conduitOpened || state.bag.tunnelMap || s.manifoldStatus === 'mapped');
        if (canGate) {
          return show('Central Council Chamber', 'Service Maintenance Escape Hatch',
            'Old Sneed’s chalk arrow is scratched faintly beside the hazard bolt! The shaft directly beneath this floor grate connects to the Gecko Maintenance Conduit.',
            [
              ['Drop down the Escape Hatch now — launch Old Sneed’s Midnight Exodus.', () => {
                addHeat(4, 'Alarm klaxons wail across Central Council!');
                resolveAct1Auction('gate', 'Old Sneed’s Midnight Exodus (The Gate)',
                  'While Clerk Swanson shuffles Lot #09’s papers, you pop the rear Service Maintenance Hatch and drop straight down into Old Sneed and Trix’s waiting arms. Total freedom under the stars — and Vault City bounties posted on every road from Modoc to The Den.');
              }],
              ['Leave it ready for now.', hide]
            ]);
        }
        return show('Central Council Chamber', 'Service Maintenance Escape Hatch',
          s.manifoldStatus === 'sabotaged'
            ? 'The rear Service Maintenance Hatch smells of ozone and scorched rubber — rigging Gecko’s power relay for Roxy fried Old Sneed’s tunnel exit.'
            : 'A heavy hazard-striped floor grate bolted into the rear-left slate tiles. Without Old Sneed’s Gecko Conduit open or Connar’s Tunnel Chalk Map, dropping blind into the dark shafts would be a dead end.',
          [['Step back.', hide]]);
      }
      if (id === 'chamberRelay') {
        const canBell = !isNpcDead('walker21', 'processingGate') && !s.chiefServant && s.manifoldStatus !== 'mapped' && s.manifoldStatus !== 'tapped' && !!(s.manifoldStatus === 'sabotaged' || s.bellRelayReported || s.solidarity.bell >= 2);
        if (canBell) {
          return show('Central Council Chamber', 'Council Floodlight & Shutter Relay Console',
            'The emerald CRT flashes an amber overload icon — your Gecko conduit trip jumper is armed and live! Throwing the main breaker kills every floodlight and perimeter turret in Vault City.',
            [
              ['Throw the main breaker now — trigger Roxy’s Bell Blackout.', () => {
                addHeat(6, 'Central Council plunges into darkness as the Gecko relay blows!');
                resolveAct1Auction('bell', 'The Bell’s Blackout Breakout (Roxy)',
                  'You throw the emerald Chamber breaker. Vault City’s skylight shutters lock, Courtyard floodlights die, and Roxy’s Bell cell storms the gate in the dark. You walk out free with gunpowder on your sleeves and the city locked down behind you.');
              }],
              ['Wait for the right moment.', hide]
            ]);
        }
        return show('Central Council Chamber', 'Council Floodlight & Shutter Relay Console',
          (s.manifoldStatus === 'mapped' || s.manifoldStatus === 'tapped')
            ? 'The emerald power console reads CIRCUIT BYPASSED — locking the Gecko manifold for Old Sneed or Marta permanently disabled The Bell’s blackout trip.'
            : 'An emerald-screen Vault City power terminal showing 78% grid draw from Gecko’s reactor conduit. Rigging the Gecko Power Conduit Manifold down in the Maintenance Tunnels would let The Bell drop the entire grid from right here.',
          [['Step back.', hide]]);
      }
    }

    // === NEW ACT I ZONE #9: THE SPITTOON COURTYARD TAVERN (Curtis, Cass, Old Skeev, Red) ===
    if (zoneId === 'vcSpittoon') {
      if (id === 'spittoonExitDoor') {
        hide();
        return window.travelToZone('outerCourtyard', window.SERVANTS_ZONES.outerCourtyard.zoneProps.spittoonDoor.anchor);
      }
      if (id === 'nixonDollShelf') {
        if (!s.nixonInspected) {
          s.nixonInspected = true;
          awardXP21(15, 'spotting Curtis’s childhood Mr. Nixon doll');
        }
        return show('The Spittoon   /   Top Bar Shelf', 'Battered Mr. Nixon Doll',
          'Perched dry and clean above rows of amber rotgut sits a tiny, faded pre-war “Mr. Nixon” cloth doll. One arm has been stitched back on neatly with waxed caravan twine. Thirty-three years ago, a Courtyard kid named Curtis lost this behind the rocks — and a stranger in a Vault 13 jumpsuit brought it back.' + (s.metCurtis?' A locked box marked TIPS props up one leg.':''),
          [...life.at(id,'Behind the shelf'),['Step back.', hide]]);
      }
      if (id === 'curtisBar') {
        s.metCurtis = true;
        const suitBeat = suitExposed()
          ? 'Hold on — yellow thirteen on blue? Back when I was a kid hiding my dad’s wrench behind the Courtyard rocks, a stranger wearing that exact suit found my Mr. Nixon doll and brought him back. Still keep him on the top shelf.'
          : 'Welcome to The Spittoon, friend. John Cassidy left me the keys decades back before he headed east — cheap whiskey, warm beer, and fewer Citizens staring down their noses.';
        const cOpts = [];
        if (s.courtScraps?.mug) cOpts.push(['“Did Cassidy ever get that cup back?”',()=>speakAs('The Spittoon','Curtis','LongHairJacket',
          'It’s the scoop in my flour bin. The handle went in ’62. I’ll thank you to keep that out of the books.',[['“My lips are sealed.”',hide]])]);
        if (s.redSeat) cOpts.push(['“Red says I can sit with the drivers.”',()=>speakAs('The Spittoon','Curtis','LongHairJacket',
          'You can sit. Keep your elbows off their rate book. They want double to haul wire south. NCR orders, they say. I say they saw what the last fellow got.',
          [['“I’ll take a chair.”',hide]])]);
        if (!(s.courtBuildings && window.isNight2274())) {
          cOpts.push([isLowInt()?'“Drink here.”':'“Pour me one here.”',()=>{
            if (state.caps<20) return speakAs('The Spittoon','Curtis','LongHairJacket',
              'Twenty caps. Cassidy let people run a tab. I inherited a lot of names.',[['“Maybe later.”',hide]]);
            speakAs('The Spittoon','Curtis','LongHairJacket','Twenty. Same price as a bottle. I’ll even wash the glass.',
              [['Pay 20 caps and drink now.',()=>{
                if (state.caps<20) return hide();
                state.caps-=20;
                state.bag.whiskey=(state.bag.whiskey||0)+1;
                useItem('whiskey');
              }],['“On second thought, no.”',hide]]);
          }]);
        }
        cOpts.push(['“Where do the drivers find work?”',()=>speakAs('The Spittoon','Curtis','LongHairJacket',
          'Same board as the rest of us. Cassidy used to let you pin a job over the bar. Then a fellow nailed one through a pipe. Try the odd-jobs post south of here.',
          [['“I’ll take a look.”',hide]])]);
        if (state.caps >= 20 && !(s.courtBuildings && window.isNight2274())) {
          cOpts.push(['Buy a bottle of Cassidy’s Brahmin Whiskey (20 caps).', () => {
            state.caps -= 20;
            state.bag.whiskey = (state.bag.whiskey || 0) + 1;
            audio.play('capClink');
            hide();
            update('Curtis slides a bottle of Cassidy’s Brahmin Whiskey across the bar (20 caps).');
          }]);
        }
        cOpts.push(['“Who’s worth knowing in Vault City right now?”', () => speakAs('The Spittoon   /   Curtis', 'Curtis', 'LongHairJacket',
          'Two free warnings: check the spelling before you buy Old Skeev’s sixty-cap Day Pass in that booth — Stark’s jailed three drifters over his smeared ink. And if you get into Downtown, Vic’s daughter Valerie runs Maintenance; bring her a heavy wrench or optics kit and she’ll tune your guns right.',
          [['“Good to know, Curtis.”', () => runZoneAction('vcSpittoon', 'curtisBar')]])]);
        cOpts.push(['“Who’s the woman nursing whiskey by the counter?”', () => speakAs('The Spittoon   /   Curtis', 'Curtis', 'LongHairJacket',
          'That’s Rose — Cass to her drivers. John Cassidy’s daughter. Runs Cassidy Caravans between Redding and NCR now; drops into her dad’s old watering hole whenever she’s hauling past Vault City. Don’t cross her — she shoots faster than John ever did.',
          [['“Back.”', () => runZoneAction('vcSpittoon', 'curtisBar')]])]);
        if (s.murderStage === 1 && !(s.murderClues || {}).knife) {
          cOpts.push(['“Did a Vault City Citizen come through here buying a rusted Stacks knife last night?”', () => {
            s.murderClues ||= {};
            s.murderClues.knife = true;
            audio.play('skillOk');
            awardXP21(45, 'tracing the planted Stacks knife at The Spittoon');
            update('Murder Clue Found: Curtis saw a nervous Vault-blue aide buy the planted Stacks knife!');
            speakAs('The Spittoon   /   Curtis', 'Curtis', 'LongHairJacket',
              'Now that you mention it — yeah! Sweaty little clerk wearing a Vault blue jumpsuit came in right before midnight, paid twenty caps straight to Old Skeev for the rustiest kitchen knife in the Courtyard, and didn’t even drink his water. Looked like a servant’s blade planted for show.',
              [['“That ties the knife right to Halvorsen’s office. Appreciate it, Curtis.”', hide]]);
          }]);
        }
        cOpts.push(['“See you around, Curtis.”', hide]);
        return localTalk('curtisBar', 'The Spittoon   /   Courtyard Tavern', 'Curtis', 'LongHairJacket', suitBeat, cOpts);
      }
      if (id === 'cassVisitor') {
        s.metCass = true;
        const intro = suitExposed()
          ? 'Well, hell — Vault 13 blue walking straight into my old man’s bar. Dad used to tell campfire stories about a lunatic in that suit who blew up an oil rig. Never figured I’d drink next to another one.'
          : 'Long road up from Redding. My old man used to pour behind this counter before he packed his shotgun and headed east — still smells like bad whiskey and dust in here.';
        const kOpts = [];
        if (state.bag.whiskey && !s.cassDrinkShared) {
          kOpts.push(['Slide Cass a bottle of Cassidy’s Brahmin Whiskey.', () => {
            s.cassDrinkShared = true;
            state.bag.whiskey -= 1;
            if (!state.bag.whiskey) delete state.bag.whiskey;
            audio.play('skillOk');
            awardXP21(45, 'sharing a whiskey with Rose of Sharon Cassidy');
            update('Shared whiskey with Cass! Learned NCR annexation and northern Enclave caravan intel.');
            speakAs('The Spittoon   /   Cass', 'Cass', 'Vest',
              'Now you’re talking. Drink up — and take a free tip for the bottle: NCR’s bleeding troops down south, so they’d rather buy Vault City’s Auto-Docs than fight for ’em. Oh, and watch the ridge north of town; two of my drivers swore they saw black Enclave armor watching the trail up from Redding.',
              [['“Safe roads south, Cass.”', hide, 'good']]);
          }]);
        }
        if (s.origin === 'outsideBorn' && !(s.originPayoffUsed || {}).cassOutside) {
          kOpts.unshift(['“I wasn’t even raised inside a Vault — born on the wasteland roads in a hand-me-down blue suit.”', () => {
            s.originPayoffUsed ||= {};
            s.originPayoffUsed.cassOutside = true;
            state.bag.whiskey = (state.bag.whiskey || 0) + 1;
            audio.play('pickup');
            awardXP21(40, 'swapping wasteland road stories with Cass');
            update('Origin Payoff (Born Outside): Cass shares a free bottle of Brahmin Whiskey!');
            speakAs('The Spittoon   /   Cass', 'Cass', 'Vest',
              'Hah — born in the dirt wearing someone else’s vault myth? Tell me about it; half the traders south of Redding still think my dad’s name makes me bulletproof. Here, take an extra bottle of Cassidy’s Brahmin Whiskey off my saddlebag — you’ve earned a real drink.',
              [['Take the Brahmin Whiskey.', hide]]);
          }]);
        }
        kOpts.push(['“How’s Cassidy Caravans holding up?”', () => speakAs('The Spittoon   /   Cass', 'Cass', 'Vest',
          'Hauling water and whatever pays, dodging Crimson Caravan’s lawyers and Redding mine taxes. Thinking about running south toward the Colorado if the Mojave ever settles down. Tonight I’m just resting my brahmin and drinking bad whiskey.',
          [['Back.', () => runZoneAction('vcSpittoon', 'cassVisitor')]])]);
        kOpts.push(['“Drink slow, Cass.”', hide]);
        return localTalk('cassVisitor', 'The Spittoon   /   Cassidy Caravans', 'Cass', 'Vest', intro, kOpts);
      }
      if (id === 'oldSkeev') {
        if (s.skeevDeal === 'cleanPass') {
          return speakAs('The Spittoon   /   Corner Booth', 'Old Skeev', 'LongHairJacket',
            'Keep your voice down! You got my prime Vault-stock pass — don’t tell Sergeant Stark where you bought it.',
            [['“Relax, Skeev.”', hide]]);
        }
        const sOpts = [];
        if (state.caps >= 60 && !s.skeevDeal) {
          sOpts.push(['Pay 60 caps for Old Skeev’s quick Courtyard Day Pass.', () => {
            state.caps -= 60;
            s.skeevDeal = 'badPass';
            state.bag.skeevBadPass = 1;
            audio.play('capClink');
            update('Bought a 60-cap Day Pass from Old Skeev. Inspect it in your Inventory before showing Stark!');
            speakAs('The Spittoon   /   Corner Booth', 'Old Skeev', 'LongHairJacket',
              'Heh — pleasure doing business! Fold it tight before you step out; ink’s still barely dry.',
              [['Pocket the Day Pass.', hide]]);
          }]);
        }
        if ((hasStat('PE', 7) || hasStat('IN', 6) || hasSkill('barter', 40) || state.bag.skeevBadPass) && state.caps >= 95) {
          sOpts.push(['“Cut the junk, Skeev — that sixty-cap pass spells it ‘VAULT CTIY.’ Print a clean Vault-stock pass for 95 caps.”', () => {
            state.caps -= 95;
            delete state.bag.skeevBadPass;
            s.skeevDeal = 'cleanPass';
            s.passRevoked = false;
            s.downtownCleared = true;
            state.bag.downtownPass = 1;
            audio.play('skillOk');
            awardXP21(60, 'catching Old Skeev’s fake and buying a clean Vault-stock Day Pass');
            speakAs('The Spittoon   /   Corner Booth', 'Old Skeev', 'LongHairJacket',
              'Gah — sharp eyes! All right, all right, keep your voice down! Here’s real pre-ban Vault Customs parchment with the clean blue crest. Sergeant Stark couldn’t tell it from Taggart’s desk — hell, old Wallace himself couldn’t tell.',
              [['Take the Clean Vault City Inner Day Pass.', () => { hide(); update('Outsmarted Old Skeev and secured a clean Vault City Inner Day Pass!'); }]]);
          }, 'bad']);
        } else if (state.caps >= 110) {
          sOpts.push(['Pay 110 caps for Old Skeev’s guaranteed clean Vault-stock Day Pass.', () => {
            state.caps -= 110;
            delete state.bag.skeevBadPass;
            s.skeevDeal = 'cleanPass';
            s.passRevoked = false;
            s.downtownCleared = true;
            state.bag.downtownPass = 1;
            audio.play('capClink');
            awardXP21(45, 'buying a clean forged Day Pass from Old Skeev');
            speakAs('The Spittoon   /   Corner Booth', 'Old Skeev', 'LongHairJacket',
              'Smart shopper — genuine Customs stock, crisp blue seal. Walk straight past Sergeant Stark.',
              [['Pocket the Vault City Inner Day Pass.', () => { hide(); update('Bought a clean Vault City Inner Day Pass from Old Skeev (110 caps).'); }]]);
          }]);
        }
        if (state.caps >= 65) {
          sOpts.push(['“Got any contraband New Reno Jet under that booth?” (Buy Jet — 65 caps)', () => {
            state.caps -= 65;
            state.bag.jet = (state.bag.jet || 0) + 1;
            audio.play('capClink');
            update('Bought contraband New Reno Jet from Old Skeev (65 caps).');
            speakAs('The Spittoon   /   Under the Table', 'Old Skeev', 'LongHairJacket',
              'Shh! Keep it out of sight near Stark — Vault City’s got zero sense of humor about New Reno Jet. One hit and you’ll move twice as fast as every guard on the wall.',
              [['Pocket the Jet inhaler.', hide]]);
          }]);
        }
        sOpts.push(['“Keep your ink, Skeev.”', hide]);
        return localTalk('oldSkeev', 'The Spittoon   /   Corner Booth', 'Old Skeev', 'LongHairJacket',
          'Psst — Thirteen! Burned your chances with Sergeant Stark or Clerk Taggart? Back in ’41 I ran the whole Vault City Customs desk before those prigs booted me outside the wall. Sixty caps buys my quick Courtyard Day Pass — or a hundred ten gets the prime Vault-stock seal.', sOpts);
      }
      if (id === 'redGambler' || id === 'gamblingTable') {
        if (isNpcDead('redGambler', 'vcSpittoon')) {
          return show('The Spittoon', 'Courtyard Dice Table', 'Empty mugs and Red’s weighted bone dice lie scattered across the scarred timber table.', [['Step back.', hide]]);
        }
        const remember=won=>{ s.redThrow=won?'won':'lost'; };
        const rollDice = (stake) => {
          if (state.caps < stake) return warn('Need ' + stake + ' caps to wager.');
          const effLk = typeof effectiveStat2274 === 'function' ? effectiveStat2274('luck') : (state.profile?.luck ?? 5);
          const luckBonus = (effLk - 5) * 0.04 + Math.min(0.18, skillVal16('gambling') / 350);
          const winChance = s.redCaught ? 0.56 + luckBonus : 0.36 + luckBonus; // Red's dice are weighted until caught!
          const won = Math.random() < Math.max(0.12, Math.min(0.85, winChance));
          remember(won);
          if (won) {
            state.caps += stake;
            audio.play('capClink');
            speakAs('The Spittoon   /   High-Low Dice', 'Red', 'LongHairJacket',
              'Hah! Lucky throw, Thirteen — take your ' + stake + ' caps before my luck turns back.',
              [['Play again.', () => runZoneAction('vcSpittoon', 'redGambler')], ['Walk away.', hide]]);
          } else {
            state.caps -= stake;
            audio.play('denied');
            speakAs('The Spittoon   /   High-Low Dice', 'Red', 'LongHairJacket',
              'Snake eyes! Hand over those ' + stake + ' caps, vault-kid. Care to double down?',
              [['Play again.', () => runZoneAction('vcSpittoon', 'redGambler')], ['Walk away.', hide]]);
          }
        };
        const rOpts = [];
        if (s.redThrow && !s.redSeat && !isNpcDead('curtisBar','vcSpittoon')) {
          const won=s.redThrow==='won';
          rOpts.push([isLowInt()?'“Me sit there?”':'“Mind if I join the drivers?”',()=>{
            const inGood=won || hasSkill('speech',35) || hasSkill('gambling',35);
            if (inGood) s.redSeat=true;
            speakAs('The Spittoon','Red','LongHairJacket',
              won?'You took my money. Take my chair too. Tell Curtis I sent you.'
              :inGood?'Lose with a straight face like that, you’ll fit right in. Tell Curtis you’re with me.'
              :'That table’s for drivers. Beat me and you can have my chair.',
              [['“Fair enough.”',hide]]);
          }]);
        }
        if (state.caps >= 15) rOpts.push(['Wager 15 caps on High-Low Dice.', () => rollDice(15)]);
        if (state.caps >= 35) rOpts.push(['Wager 35 caps on High-Low Dice.', () => rollDice(35)]);
        if (!s.redHighStakes && state.caps >= 50 && hasSkill('gambling', 50)) {
          rOpts.push(['“Enough nickel-and-dime throws, Red. Fifty caps on the wood — clean cup, high-roller odds.”', () => {
            s.redHighStakes = true;
            const effLk = typeof effectiveStat2274 === 'function' ? effectiveStat2274('luck') : (state.profile?.luck ?? 5);
            const odd = Math.min(0.88, 0.55 + (effLk - 5) * 0.04 + Math.min(0.22, (skillVal16('gambling') - 40) / 220));
            const won=Math.random()<odd;
            remember(won);
            if (won) {
              state.caps += 75;
              audio.play('capClink');
              awardXP21(35, 'clearing Red’s high-stakes table in The Spittoon (Gambling)');
              update('Cleaned out Red’s high-roller pot (+75 caps, +35 XP)!');
              speakAs('The Spittoon   /   High-Roller Win!', 'Red', 'LongHairJacket',
                'Boxcars on a cold cup?! Damn, Vault 13 — you read my wrist like a New Reno pit boss! Take seventy-five caps and go buy yourself a drink before you clean me out.',
                [['Pocket 75 caps.', hide]]);
            } else {
              state.caps -= 50;
              audio.play('denied');
              update('Lost 50 caps on Red’s high-roller throw.');
              speakAs('The Spittoon   /   House Takes the Pot', 'Red', 'LongHairJacket',
                'Cold rattle, high roller! Fifty caps into the house pouch — care to stick to fifteen-cap throws?',
                [['Step back.', hide]]);
            }
          }]);
        }
        if (!s.redCaught && (hasStat('PE', 7) || hasSkill('gambling', 45))) {
          rOpts.push(['“Hold it — those bone dice have lead shot waxed into the ones, Red.”', () => {
            s.redCaught = true;
            speakAs('The Spittoon   /   Loaded Dice!', 'Red', 'LongHairJacket',
              'Shut your mouth, Thirteen! Call me a cheat in front of the whole taproom and we settle it right on these planks — or take seventy caps hush money and walk.',
              [
                ['Take 70 caps hush money and make him switch to fair dice.', () => {
                  state.caps += 70;
                  audio.play('capClink');
                  awardXP21(50, 'catching Red’s loaded dice in The Spittoon');
                  hide();
                  update('Caught Red using weighted dice! Collected 70 caps hush money.');
                }],
                ...life.buttons('loadedDice',{title:'The Spittoon',name:'Red',skin:'LongHairJacket'}),
                ['“No deal. Curtis! Watch the dice! I’m leaving.”',()=>
                  finalWarning('red','Red','You just cost me my table. Out the door — come near me again and Curtis’ll be prying your teeth out of the floorboards.'),'bad'],
                ['“Keep your caps — stand up, Red.”', () => {
                  challenge('red', 'vcSpittoon', 'redGambler', 'Nobody calls me a cheat in The Spittoon!');
                }, 'bad']
              ]);
          }, 'bad']);
        }
        if (s.origin === 'slaver' && !(s.originPayoffUsed || {}).redSlaver) {
          rOpts.unshift(['“Cut the tourist odds, Red — Den slavers hauled me east off Metzger’s old road. I know every house tell in The Den.”', () => {
            s.originPayoffUsed ||= {};
            s.originPayoffUsed.redSlaver = true;
            s.redCaught = true;
            state.caps += 45;
            audio.play('capClink');
            awardXP21(40, 'speaking Den road cant with Red');
            update('Origin Payoff (Den Slaver Chain): Red switches to fair dice and pays 45 caps Den courtesy!');
            speakAs('The Spittoon   /   Den Respect', 'Red', 'LongHairJacket',
              'Easy, friend — didn’t peg you for Den iron under that Vault City collar. Tell you what: forty-five caps out of my side pouch for an old Metzger survivor, and we’ll roll clean cubes from here on out.',
              [['Pocket 45 caps.', hide]]);
          }]);
        }
        rOpts.push(['“Not feeling lucky.”', hide]);
        return localTalk('redGambler', 'The Spittoon   /   Gambling Table', 'Red', 'LongHairJacket',
          'Pull up a crate, Thirteen. High-Low bone dice — fifteen or thirty-five caps a throw. Unless Vault City already took every cap in your pocket.', rOpts);
      }
      if (id === 'dornBounty') {
        if (!s.joraFreed || s.dornResolved || isNpcDead('prisonerJora','vcDowntown')) return update('Butch has no claim here.');
        const dOpts = [];
        if (hasSkill('speech', 45) || hasStat('IN', 7) || hasSkill('barter', 45)) {
          dOpts.push(['“You’re wasting time in the taproom — Old Sneed’s runners hid Della past the southwest Overflow Cistern bulkhead below the tunnels.”', () => {
            s.dornResolved = 'tricked';
            addSolidarity('gate', 1);
            audio.play('skillOk');
            awardXP21(85, 'sending Den bounty hunter Butch into the Radscorpion-infested Overflow Cistern');
            window.refreshZoneMarkers?.();
            if (typeof renderScene16 === 'function') renderScene16();
            speakAs('The Spittoon   /   Butch', 'Butch', 'LongHairJacket',
              'Tunnels under the Stacks, huh? Smart — I hate waiting around dusty bars anyway. If you’re lying to me, Thirteen, I’ll wear your blue collar back to The Den.',
              [['Watch Butch stomp out toward the Cistern.', () => { hide(); update('Tricked Butch into hunting through the Radscorpion-infested Overflow Cistern! Della stays safe.'); }]]);
          }]);
        }
        if (s.conduitOpened || state.bag.tunnelMap || s.pellLedgerShown) {
          dOpts.push(['Slip word to Old Sneed to hide Della deep in the Gecko tunnel shaft until Butch leaves town.', () => {
            s.dornResolved = 'joraHidden';
            addSolidarity('gate', 1);
            audio.play('skillOk');
            awardXP21(75, 'hiding Della underground from Den bounty hunter Butch');
            window.refreshZoneMarkers?.();
            if (typeof renderScene16 === 'function') renderScene16();
            speakAs('The Spittoon   /   Butch', 'Butch', 'LongHairJacket',
              'Wait — where’d the Stacks kid run off to? Damn it… trail’s gone cold underground. Fine, Thirteen — tell your Modoc stray The Den has a long memory.',
              [['Watch Butch pack up his shotgun.', () => { hide(); update('Old Sneed hid Della underground until Butch gave up the hunt!'); }]]);
          }]);
        }
        if (s.origin === 'slaver') {
          dOpts.unshift(['Talk straight Den slaver business: “Metzger’s old brand doesn’t mean squat once Vault City collars somebody. Pull that shotgun in their yard and The Den loses its whole east buyer route.”', () => {
            s.dornResolved = 'tricked';
            addSolidarity('gate', 1);
            audio.play('skillOk');
            awardXP21(85, 'talking down Den bounty hunter Butch using Den slaver talk');
            window.refreshZoneMarkers?.();
            if (typeof renderScene16 === 'function') renderScene16();
            speakAs('The Spittoon   /   Den Code', 'Butch', 'LongHairJacket',
              'Didn’t figure a Vault collar knew how the Den handles its Vault City buyers. Fair point — blasting one Modoc stray ain’t worth burning our Courtyard fence. Tell Della she got lucky, Thirteen.',
              [['Watch Butch holster his shotgun and leave.', () => { hide(); update('Origin Payoff (Den Slaver Chain): Talked Butch down using Den slaver talk! Della stays safe.'); }]]);
          }]);
        }
        dOpts.push(['“She’s sitting right beside the cookfire in The Stacks. Pay me 180 caps and she’s yours.”', () => {
          s.dornResolved = 'soldJora';
          Travellers.witness('sale');
          s.joraFreed = false;
          addRep2274('stacks', -3);
          addKarma2274(-45);
          if (typeof awardKarmaBadge2274 === 'function') awardKarmaBadge2274('slaver');
          state.caps += 180;
          addHeat(-2, 'You sell Della out to Den bounty hunter Butch (+180 caps, -2 Heat).');
          addSolidarity('stacks', -2);
          addSolidarity('gate', -2);
          audio.play('capClink');
          awardXP21(50, 'selling Della out to Butch of The Den');
          window.refreshZoneMarkers?.();
          if (typeof renderScene16 === 'function') renderScene16();
          speakAs('The Spittoon   /   Cold Silver', 'Butch', 'LongHairJacket',
            'Heh — knew a vault-born understood simple math. Hundred eighty caps on the wood. Keep your head down when my boys walk past the cookfire tonight.',
            [['Pocket 180 caps.', () => { hide(); update('Sold Della out to Butch (+180 caps, -2 Heat). The Stacks won’t forget this.'); }]]);
        }, 'good']);
        dOpts.push(['“Della’s free, Butch. You want her, step past my barrel first.”', () => {
          window.startHostileEncounter('vcSpittoon', 'dornBounty', 'Contract’s already paid in caps — draw!');
        }, 'bad']);
        dOpts.push(['“Not my business.”', hide]);
        return localTalk('dornBounty', 'The Spittoon   /   The Bounty on Della', 'Butch', 'LongHairJacket',
          'Easy, Thirteen. Name’s Butch — rode up from the Den on a two-hundred-cap slip for a Modoc girl named Della. Word in the yard says you cracked Corrections and let her walk. Tell me where she’s bunked, or eat twelve-gauge.', dOpts);
      }
      if (id === 'pitPromoter') {
        // Nighttime Courtyard Underground Fighting Pit (20:00–06:00 behind The Spittoon — 3 playable bare-knuckle bouts!)
        const rank = s.pitRank || 0;
        const bouts = [
          { rank: 1, foe: 'Scrapper Kid', hp: 28, dmg: [4, 7], hit: 58, wager: 25, prize: 55, xp: 45, desc: 'Wiry Courtyard brawler — quick hands, glass jaw.' },
          { rank: 2, foe: 'Den Bruiser', hp: 44, dmg: [6, 11], hit: 66, wager: 55, prize: 120, xp: 75, desc: 'Heavy-handed caravan bouncer who packs a mean right hook.' },
          { rank: 3, foe: '“Iron-Jaw” Garrick', hp: 62, dmg: [8, 14], hit: 72, wager: 100, prize: 225, xp: 120, desc: 'Undefeated Courtyard pit king. Put him down and every brawler in the Stacks will learn your name.' }
        ];
        const runPitBout = (b) => {
          if (state.caps < b.wager) return warn('Need ' + b.wager + ' caps wager to step into the ring.');
          state.caps -= b.wager;
          audio.play('capClink');
          let fHP = b.hp, round = 1, fStun = false, log = 'The back-alley lanterns hiss. Knuckles rings a rusted skillet — ROUND 1 against ' + b.foe + '!';
          const stVal = (state.profile?.strength ?? 5) + (typeof chemMod2274 === 'function' ? chemMod2274('st') : 0);
          const agVal = (state.profile?.agility ?? 6) + (typeof chemMod2274 === 'function' ? chemMod2274('ag') : 0);
          const unSk = skillVal16('unarmed');
          const heavy = typeof hasTrait21 === 'function' && hasTrait21('heavyHanded', state.profile);
          const stepRound = (move) => {
            if (move === 'forfeit') {
              audio.play('denied');
              hide();
              return update('You throw in the towel against ' + b.foe + ' and forfeit your ' + b.wager + '-cap wager.');
            }
            let lines = [];
            let guarding = false;
            if (move === 'jab') {
              const odd = Math.min(95, Math.max(30, unSk + 14));
              if (Math.random() * 100 < odd) {
                const dmg = Math.max(4, Math.floor(stVal * 1.1 + 3 + Math.random() * 5) + (heavy ? 3 : 0));
                fHP -= dmg;
                audio.play('impact');
                lines.push('Your crisp jab snaps ' + b.foe + '’s head back for ' + dmg + ' damage!');
              } else {
                audio.play('dodge');
                lines.push(b.foe + ' slips your jab.');
              }
            } else if (move === 'haymaker') {
              const odd = Math.min(92, Math.max(20, unSk - 8));
              if (Math.random() * 100 < odd) {
                const dmg = Math.max(8, Math.floor(stVal * 1.8 + 6 + Math.random() * 8) + (heavy ? 4 : 0));
                fHP -= dmg;
                if (Math.random() < 0.35) fStun = true;
                audio.play(fStun ? 'critical' : 'impact');
                lines.push('THWACK! Your heavy haymaker rocks ' + b.foe + ' for ' + dmg + ' damage' + (fStun ? ' — STAGGERED!' : '!'));
              } else {
                audio.play('dodge');
                lines.push('Your wild haymaker whistles past ' + b.foe + '’s chin!');
              }
            } else if (move === 'guard') {
              guarding = true;
              const counterDmg = Math.max(3, Math.floor(stVal * 0.9 + 2 + Math.random() * 4));
              fHP -= counterDmg;
              audio.play('impact');
              lines.push('You tuck your chin, absorb the rush, and clip ' + b.foe + ' with a short counter-hook (' + counterDmg + ' dmg)!');
            }
            if (fHP <= 0) {
              s.pitRank = Math.max(s.pitRank || 0, b.rank);
              state.caps += b.prize;
              addRep2274('stacks', b.rank === 3 ? 2 : 1);
              audio.play('skillOk');
              awardXP21(b.xp, 'winning Courtyard Fighting Pit Tier ' + b.rank + ' against ' + b.foe);
              let extra = '';
              if (b.rank === 3 && !s.pitChampBonus) {
                s.pitChampBonus = true;
                if (typeof awardKarmaBadge2274 === 'function') awardKarmaBadge2274('prizefighter');
                const nextUn = Math.min(200, skillVal16('unarmed') + 5);
                state.profile.unarmed = nextUn;
                state.profile.skills = { ...(state.profile.skills || {}), unarmed: nextUn };
                extra = '\n\nCHAMPION PRIZE: Permanently gained +5% Unarmed and Courtyard Pit Champion street cred (+2 Stacks Rep)!';
              }
              return show('The Spittoon   /   BACK-ALLEY KNOCKOUT!', 'Victory over ' + b.foe + '!',
                lines.join('\n') + '\n\n' + b.foe + ' hits the sawdust flat! Knuckles counts ten and slaps ' + b.prize + ' caps into your bruised palm.' + extra,
                [['Step out of the pit.', () => { hide(); update('Won Courtyard Fighting Pit Tier ' + b.rank + ' (+' + b.prize + ' caps, +' + b.xp + ' XP)!'); }]]);
            }
            if (fStun) {
              fStun = false;
              lines.push(b.foe + ' shakes stars from his eyes and misses his swing!');
            } else {
              const fOdd = Math.max(20, b.hit - Math.max(0, agVal - 5) * 4 - (guarding ? 25 : 0));
              if (Math.random() * 100 < fOdd) {
                let fd = b.dmg[0] + Math.floor(Math.random() * (b.dmg[1] - b.dmg[0] + 1));
                if (guarding) fd = Math.max(1, Math.floor(fd * 0.45));
                audio.play(guarding ? 'brace' : 'recoil');
                const nextHp = state.hp - fd;
                if (nextHp <= 3) {
                  state.hp = 4;
                  renderVitals();
                  audio.play('denied');
                  return show('The Spittoon   /   RING KNOCKDOWN', 'Knuckles Stops the Bout!',
                    lines.join('\n') + '\n\n' + b.foe + ' catches you square on the jaw — Knuckles leaps between you before you get killed and awards the pot to ' + b.foe + '. Patch yourself up before stepping back in!',
                    [['Stagger back to the bar.', () => { hide(); update('Knocked out in the Courtyard Fighting Pit — lost ' + b.wager + ' caps.'); }]]);
                }
                state.hp = nextHp;
                renderVitals();
                lines.push(b.foe + ' tags you for ' + fd + ' damage!');
              } else {
                lines.push('You bob cleanly under ' + b.foe + '’s swing!');
              }
            }
            round++;
            log = lines.join('\n');
            renderPit();
          };
          const renderPit = () => show('Back-Alley Fighting Pit   /   Round ' + round, 'Bout vs. ' + b.foe,
            log + '\n\nYour HP: ' + state.hp + '/' + state.maxHP + '  ·  Unarmed: ' + unSk + '%  ·  ST: ' + stVal + '\n' + b.foe + ' HP: ' + fHP + '/' + b.hp,
            [
              ['Quick Jab (High accuracy, steady damage)', () => stepRound('jab')],
              ['Heavy Haymaker (High damage + stun chance, lower accuracy)', () => stepRound('haymaker')],
              ['Tight Guard & Counter (Cut incoming hit in half + counter-hook)', () => stepRound('guard')],
              ['Throw in the Towel (Forfeit wager safely)', () => stepRound('forfeit')]
            ]);
          renderPit();
        };
        const pOpts = [];
        const nextBout = bouts[rank];
        const brawlerBonus = !s.pitCrowdHyped && (hasSkill('meleeWeapons', 55) || hasStat('ST', 8));
        if (brawlerBonus && nextBout) {
          pOpts.push(['Crack your knuckles and stare down the back-alley crowd to goose the side-bet purse (+25 caps).', () => {
            s.pitCrowdHyped = true;
            state.caps += 25;
            addRep2274('stacks', 1);
            audio.play('capClink');
            awardXP21(25, 'working the back-alley pit crowd for a side-bet bonus');
            speakAs('The Spittoon   /   Crowd Fired Up!', 'Knuckles', 'LongHairJacket',
              'Ha! Look at those drifters throwing fresh caps into the tin bucket! Here’s twenty-five caps up front for drawing a crowd — now get in the sawdust!',
              [['Pocket 25 caps and look at the bout card.', () => runZoneAction('vcSpittoon', 'pitPromoter')]]);
          }]);
        }
        if (nextBout) {
          pOpts.push(['Enter Tier ' + nextBout.rank + ' Bout vs. ' + nextBout.foe + ' (Wager ' + nextBout.wager + ' caps -> Win ' + nextBout.prize + ' caps)', () => runPitBout(nextBout)]);
        } else {
          pOpts.push(['Defend your Courtyard Champion belt in an Exhibition Bout vs. “Iron-Jaw” Garrick (Wager 60 -> Win 130 caps).', () =>
            runPitBout({ ...bouts[2], wager: 60, prize: 130, xp: 35 })]);
        }
        pOpts.push(['“Not tonight, Knuckles.”', hide]);
        return localTalk('pitPromoter', 'The Spittoon   /   Night Underground Pit (20:00–06:00)', 'Knuckles', 'LongHairJacket',
          rank >= 3
            ? 'Hail the Courtyard Pit Champion! Nobody behind The Spittoon talks down to Lot Nine anymore. Want an exhibition rematch with Garrick?'
            : 'Keep your voice low — Vault City guards hate blood sports outside their wall. Bare knuckles only, no iron, no killing. ' +
              'Next man in the sawdust is ' + nextBout.foe + '. ' + nextBout.desc + ' Ante’s ' + nextBout.wager + ' caps; winner walks with ' + nextBout.prize + '.',
          pOpts);
      }
    }

    // === NEW ACT I ZONE #10: VAULT CITY MAINTENANCE CENTER (Valerie + Weapon Upgrades!) ===
    if (shopFloor || zoneId === 'vcMaintenance') {
      if (id === 'maintExitDoor') {
        hide();
        return window.travelToZone('vcDowntown', [1455, 950]);
      }
      if (id === 'maintTerminal') {
        const mTermOpts = dailyOptions(id,zoneId,'Maintenance','Load test','Vault');
        if (s.murderStage === 1 && !(s.murderClues || {}).doorLog) {
          mTermOpts.push(['Cross-reference Bloodstained Council Door Key (AIDE PASS #04 — 02:15).', () => {
            s.murderClues ||= {};
            s.murderClues.doorLog = true;
            audio.play('skillOk');
            awardXP21(45, 'tracing Council Aide Pass #04 on the Maintenance Diagnostic Console');
            show('Vault City Maintenance Center   /   Door Access Log', 'AIDE PASS #04 MATCHED', '',
              [['Log evidence.', () => { hide(); update('Murder Clue Found: Maintenance console proves Halvorsen’s personal aide used Pass #04 at 02:15!'); }]],
              '<div class="tube">VAULT CITY SECURITY GATE AUDIT &nbsp; / &nbsp; CITIZEN’S WALK<br>' +
              'CARD ID: COUNCIL AIDE PASS #04 — ASSIGNED TO: OFFICE OF COUNCILOR HALVORSEN<br>' +
              'TIMESTAMP: 02:15 AM (NIGHT CURFEW LOCKDOWN)<br>' +
              'NOTE: MANUAL OVERRIDE CLEARED BY COUNCILOR HALVORSEN AT 02:38 AM</div>');
          }]);
        }
        mTermOpts.push(...life.at(id,'Readouts','Inspect the readouts.'),['Disconnect.', hide]);
        return show('Vault City Maintenance Center', 'Engineering Diagnostic Console', '', mTermOpts,
          '<div class="tube">VAULT CITY MAINTENANCE &amp; REPAIR &nbsp; / &nbsp; CHIEF: VALERIE<br>' +
          'GECKO CONDUIT DRAW: 78.4% OF CITY GRID<br>' +
          'REQUISITION BACKLOG: HEAVY WRENCHES (CRITICAL), PRECISION OPTICS KIT<br>' +
          'NOTE: SURPLUS PRE-WAR OPTICS HELD IN VAULT 8 LEVEL 1 MEDICAL LOCKER' +
          (s.murderStage === 1 ? '<br>SECURITY AUDIT SUB-MENU: ONLINE (INNER PARK GATE LOGS AVAILABLE)' : '') + '</div>');
      }
      if (id === 'valerieMech' || id === 'weaponBench') {
        if (isNpcDead('valerieMech', 'vcMaintenance')) {
          return show('Maintenance Center', 'Weapon Modification Bench', 'Valerie’s calipers and gunsmithing dies sit silent across the steel workbench.', [['Step back.', hide]]);
        }
        // One finite service till for both the bench and Valerie. Item
        // exchanges and modifications still use their own existing checks.
        const parts=['Trade tools with Valerie.',()=>{
          courtStock('booth-valerieMech',()=>({name:'Valerie — Maintenance',actorKey:zoneId+':valerieMech',
            barter:55,caps:32,bag:{wrench:1}}));
          openBarter21('booth-valerieMech',()=>runZoneAction(zoneId,'valerieMech'));
        },'','barter'];
        s.metValerie = true;
        s.weaponMods ||= {};
        if (!s.valerieTrust) {
          const tOpts = [parts];
          if (state.bag.wrench) {
            tOpts.push(['Set your Heavy Wrench cleanly on her workbench. “Figured a real mechanic could use decent steel.”', () => {
              s.valerieTrust = true;
              audio.play('skillOk');
              awardXP21(55, 'earning Valerie’s respect at the Maintenance Center');
              speakAs('Vault City Maintenance Center', 'Valerie', 'Vest',
                'Well I’ll be damned — a pre-war hex spanner without stripped jaws. Keep it, you’ll need it more than me, but at least you know what a real tool looks like. Alright, Thirteen — put your iron on my vise and let’s see what I can tune.',
                [['Inspect weapon upgrades.', () => runZoneAction(zoneId, 'valerieMech')]]);
            }, 'good']);
          }
          if (hasSkill('repair', 40) || hasStat('IN', 7)) {
            tOpts.push(['“Your milling lathe’s arbor has a two-millimeter shim wobble — tighten the bronze collar before it shears.”', () => {
              s.valerieTrust = true;
              audio.play('skillOk');
              awardXP21(55, 'proving your Repair skill to Valerie');
              speakAs('Vault City Maintenance Center', 'Valerie', 'Vest',
                '…Huh. Caught that just by listening to the spindle? Half the “educated” Citizens in Vault 8 couldn’t tell a lathe from a toaster. Alright, Thirteen — put a firearm on my bench and I’ll tune it right.',
                [['Inspect weapon upgrades.', () => runZoneAction(zoneId, 'valerieMech')]]);
            }]);
          }
          tOpts.push(['“Curtis says your old man Vic used to run with a traveler in a Vault 13 suit.”', () => {
            s.valerieTrust = true;
            audio.play('skillOk');
            awardXP21(40, 'getting past Valerie’s sharp shell');
            speakAs('Vault City Maintenance Center', 'Valerie', 'Vest',
              'Don’t bring up my stubborn old man unless you want a wrench between your eyes. Still… he did teach me how to fix a dead radio before he wandered off with some Vault 13 tribal. Fine — lay your piece on the vise, let’s see if it’s worth tuning.',
              [['Inspect weapon upgrades.', () => runZoneAction(zoneId, 'valerieMech')]]);
          }]);
          tOpts.push(['“Sorry to bother you.”', hide]);
          return localTalk('valerieMech','Vault City Maintenance Center', 'Valerie', 'Vest',
            'Great — another vault-blue errand runner tracking Courtyard dust across my concrete. Unless you know which end of a wrench turns clockwise or actually respect good iron, get out of my workshop.', tOpts);
        }

        const modOpts = [parts];
        const hasOptic = !!state.bag.opticKit;
        const job=life.current().book;
        const credit=job.labour===10&&!job.labourUsed?10:0;
        function payOnce(cost,key){
          if (s.weaponMods[key]||state.caps<cost||credit&&job.labourUsed) return false;
          state.caps-=cost;
          if(credit){job.labourUsed=true;job.labour=0;}
          s.weaponMods[key]=true;
          return true;
        }
        if ((state.bag.pistol || state.hands.includes('pistol')) && !s.weaponMods.pistol) {
          const cost = (hasOptic ? 75 : 120) - credit;
          if (state.caps >= cost) {
            modOpts.push(['Tune 10mm Pistol (+3–4 Dmg — ' + cost + ' caps' + (hasOptic ? ' with Optics Kit' : '') + ').', () => {
              if(!payOnce(cost,'pistol'))return hide();
              audio.play('skillOk');
              awardXP21(50, 'upgrading your 10mm Pistol with Valerie');
              renderSlot();
              speakAs('Vault City Maintenance Center', 'Valerie', 'Vest',
                'Polished feed ramp, tightened barrel bushing, crisp trigger break. Your 10mm hits noticeably harder now.',
                [['“Nice work, Valerie.”', hide, 'good']]);
            }]);
          }
        }
        if ((state.bag.huntingRifle || state.hands.includes('huntingRifle')) && !s.weaponMods.huntingRifle) {
          const cost = (hasOptic ? 140 : 220) - credit;
          if (state.caps >= cost) {
            modOpts.push(['Mount Scoped Optics on Hunting Rifle (+4–5 Dmg, +12% Aim, +8% Crit, +6 Range — ' + cost + ' caps' + (hasOptic ? ' + consumes Optics Kit' : '') + ').', () => {
              if(!payOnce(cost,'huntingRifle'))return hide();
              if (hasOptic) { state.bag.opticKit -= 1; if (!state.bag.opticKit) delete state.bag.opticKit; }
              audio.play('skillOk');
              awardXP21(75, 'building a Scoped Hunting Rifle with Valerie');
              renderSlot();
              speakAs('Vault City Maintenance Center', 'Valerie', 'Vest',
                'Zeroed at a hundred yards with hand-lapped rings. That rifle’ll thread a radscorpion’s eye clean across the Courtyard.',
                [['“Worth every cap.”', hide]]);
            }]);
          }
        }
        if ((state.bag.combatShotgun || state.hands.includes('combatShotgun')) && !s.weaponMods.combatShotgun) {
          const cost = (hasOptic ? 110 : 180) - credit;
          if (state.caps >= cost) {
            modOpts.push(['Choke & Port Combat Shotgun (+4–5 Dmg — ' + cost + ' caps).', () => {
              if(!payOnce(cost,'combatShotgun'))return hide();
              audio.play('skillOk');
              awardXP21(65, 'upgrading your Combat Shotgun with Valerie');
              renderSlot();
              speakAs('Vault City Maintenance Center', 'Valerie', 'Vest',
                'Tightened the choke and ported the muzzle brake — kicks half as hard and punches clean through combat armor.',
                [['“Appreciate it, Valerie.”', hide, 'good']]);
            }]);
          }
        }
        modOpts.push(['“What upgrades can you do?”', () => speakAs('Vault City Maintenance Center', 'Valerie', 'Vest',
          'I tune 10mm pistols for 120 caps, combat shotguns for 180, and hunting rifles for 220 — bring me a pre-war optics & bore kit from Vault 8 or one of the traders and I’ll knock the price down on any of ’em. Real gunsmithing, not Courtyard junk.',
          [['Back.', () => runZoneAction(zoneId, 'valerieMech')]])]);
        modOpts.push(['“Keep the bench warm.”', hide]);
        const modNames = { pistol: '10mm pistol', huntingRifle: 'hunting rifle', combatShotgun: 'combat shotgun' };
        const activeMods = Object.keys(s.weaponMods).filter(k => s.weaponMods[k]).map(k => modNames[k] || k);
        return localTalk('valerieMech', 'Vault City Maintenance Center', 'Valerie', 'Vest',
          'Bench is hot, Thirteen. ' + (activeMods.length ? 'Already tuned your ' + activeMods.join(' and ') + '. ' : '') +
          'Put a 10mm pistol, hunting rifle, or combat shotgun in the vise if you’ve got the caps.', modOpts);
      }
    }

    // === NEW ACT I ZONE #11: VAULT 8 LEVEL 1 — MEDICAL CENTER, AUTO-DOC & CENTRAL COMPUTER ===
    if (zoneId === 'vcVault8') {
      if (id === 'vault8ExitDoor') {
        hide();
        return window.travelToZone('vcDowntown', [1560, 540]);
      }
      if (id === 'drTroy') {
        s.metDrTroy = true;
        if (s.chemDilemma === 'exposed' || s.chemDilemma === 'blackmailed') {
          return speakAs('Vault 8   /   Medical Center', 'Dr. Troy', 'Vault',
            s.chemDilemma === 'exposed'
              ? 'You turned Dr. Hollis over to Vault City Security for ninety caps while families outside burned with rad-fever. Get out of my Medical Bay — my Auto-Doc is closed to you.'
              : 'Hollis told me you extorted him for caps and left the Courtyard clinic empty-handed. Take your business elsewhere, Thirteen.',
            [...life.offers('drTroy').filter(r=>r.refusal).map(r=>life.choice(r,{name:'Dr. Troy',skin:'Vault'},life.current())),['Leave.', hide]]);
        }
        const troyIntro = (s.chemDilemma === 'delivered'
          ? 'Hollis sent word you smuggled the Auto-Doc cooler cleanly past Sergeant Stark to Dr. Lin. Don’t look surprised — who do you think signed off on those “expired” cartridges? Decades back, another traveler in a Vault 13 jumpsuit bent First Citizen Lynette’s rules to help me synthesize a Jet cure. Funny how history echoes.'
          : (suitExposed() ? 'A Vault 13 jumpsuit inside Vault 8 Medical… ' : 'Lot #09, isn’t it? I heard they brought in a Vault 13 wanderer… ') +
            'decades back another traveler wearing that exact yellow thirteen walked down this ramp and helped me research a cure for Jet behind Lynette’s back. Keep your voice low near the Central Computer.');
        const tOpts = [];
        if (state.hp < state.maxHP) {
          tOpts.push(['“Could you patch me up on the Vault 8 Auto-Doc?”', () => {
            state.hp = state.maxHP;
            renderVitals();
            audio.play('skillOk');
            speakAs('Vault 8   /   Medical Center', 'Dr. Troy', 'Vault',
              'Clean suture, full sterilization, zero scars. Better than anything outside the mountain.', [['“Thank you, Doctor.”', hide]]);
          }]);
        }
        if (Object.keys(state.chems?.addicted || {}).length > 0) {
          tOpts.push(['“Doctor, I need chem detox on the Auto-Doc — I’m hooked.” (Free)', () => {
            cureAddiction2274();
            audio.play('skillOk');
            update('Dr. Troy purged all chem addictions cleanly!');
            speakAs('Vault 8   /   Medical Detox', 'Dr. Troy', 'Vault',
              'Hold still — flushing your bloodstream with clean Vault 8 dialysis serum. Years ago I synthesized the first Jet antidote right at this console. You’re clean now — stay off that New Reno poison.',
              [['“Thank you, Dr. Troy.”', hide]]);
          }]);
        }
        if (isLowInt()) {
          tOpts.unshift(['“Doctor-man! Shiny silver bed make head hurt less?”', () => speakAs('Vault 8   /   Medical Center', 'Dr. Troy', 'Vault',
            'Oh dear… hold still while I check your cranial ridges. Did Vault 13’s water purifier leak lead before you left? Rest easy — nobody in my clinic is going to hurt you.',
            [['“Okay, nice white-coat man!”', hide]])]);
        }
        if (s.origin === 'expelled' && !(s.originPayoffUsed || {}).troyExpelled) {
          tOpts.unshift(['“My Vault 13 survivor enclave shut the gate on me — just like Vault 13’s old Overseer locked the door on the Vault Dweller a century ago.”', () => {
            s.originPayoffUsed ||= {};
            s.originPayoffUsed.troyExpelled = true;
            s.troyFreeImplant = true;
            state.bag.shot = (state.bag.shot || 0) + 2;
            audio.play('skillOk');
            awardXP21(55, 'sharing your Vault 13 exile story with Dr. Troy');
            update('Origin Payoff (Vault 13 Exile): Dr. Troy gifts 2 Stimpaks and waives the Vault 8 Auto-Doc surgical fee!');
            speakAs('Vault 8   /   History Repeats', 'Dr. Troy', 'Vault',
              'Exiled by your own people after Vault 13 emptied in ’42… just like the original Vault Dweller in 2161, before Vault City even heard the name. My bones are pushing eighty, Thirteen, and even Vault 8’s Auto-Doc can’t patch everything, but my memory still works. Here — take two sterile Vault 8 Stimpaks, and I’m waiving my 150-cap surgical fee on the Auto-Doc pod for you. One Vault exile shouldn’t be sold like cattle by another Vault.',
              [['Take the 2 Stimpaks.', hide]]);
          }]);
        }
        if (!s.vault8ImplantDone) {
          tOpts.push(['“What else can that pristine Vault-Tec Auto-Doc do?”', () => speakAs('Vault 8   /   Medical Center', 'Dr. Troy', 'Vault',
            'Vault 8’s surgical pod still runs two pre-war enhancement routines — sub-dermal reinforcement to toughen your hide against trauma, or retinal calibration to sharpen your sights. ' +
            (s.chemDilemma === 'delivered'
              ? 'After what you risked for Dr. Lin’s fever ward, I’ll run one procedure for you free of charge. Step right up to the Auto-Doc pod.'
              : 'Normal clinical fee is 150 caps for reagents. Inspect the Auto-Doc pod beside me when you’re ready.'),
            [['“Good to know.”', hide]])]);
        }
        tOpts.push(['“What do you know about Citizen Calloway and the Vault 8 Central Computer?”', () => speakAs('Vault 8   /   Medical Center', 'Dr. Troy', 'Vault',
          'Citizen Calloway was a decent soul who tried fighting Section 9 through the archives. Vault 8’s mainframe holds every bond record — someone who knows their way around a Vault-Tec terminal, and has Phyllis’s archive code, could rewrite Lot #09 right at the source.',
          [['“Thanks, Dr. Troy.”', hide]])]);
        if (s.murderStage === 1 && !(s.murderClues || {}).autopsy) {
          tOpts.push(['“Citizen Calloway’s probate clerk Guthrie was found dead on Citizen’s Walk with a bloodless knife wound — examine this smear on his badge.”', () => {
            s.murderClues ||= {};
            s.murderClues.autopsy = true;
            audio.play('skillOk');
            awardXP21(45, 'getting Dr. Troy’s autopsy confirmation on Guthrie’s murder');
            update('Murder Clue Found: Dr. Troy confirmed Vault 8 surgical sedative killed Guthrie before the staged knife cut!');
            speakAs('Vault 8   /   Forensic Analysis', 'Dr. Troy', 'Vault',
              'Good heavens… let me run that swab through the spectrometer. Yes — potassium-sedative overdose! Pure Vault 8 surgical stock, injected straight into the carotid before anyone ever touched him with a rusted knife. Only a First-Tier Councilor can sign out that vial without my counter-signature.',
              [['“Thank you, Doctor — that proves it wasn’t a Stacks mugging.”', hide]]);
          }]);
        }
        tOpts.push(['“Take care, Doctor.”', hide]);
        return localTalk('drTroy', 'Vault 8   /   Senior Physician', 'Dr. Troy', 'Vault', troyIntro, tOpts);
      }
      if (id === 'vault8AutoDoc') {
        const troyDead = isNpcDead('drTroy', 'vcVault8');
        const troyFriendly = !troyDead && s.chemDilemma !== 'exposed' && s.chemDilemma !== 'blackmailed';
        const freeProc = troyFriendly && (s.chemDilemma === 'delivered' || !!s.troyFreeImplant);
        const job=life.current().d;
        const cost = freeProc ? 0 : job.feeLifted||job.hospitalBid ? 135 : 150;
        const aOpts = [];
        if (state.hp < state.maxHP) {
          aOpts.push(['Run sterile diagnostic recovery (Full HP).', () => {
            state.hp = state.maxHP;
            renderVitals();
            audio.play('skillOk');
            hide();
            update('Vault 8 Auto-Doc completes full cellular recovery (Full HP).');
          }]);
        }
        if (!s.vault8ImplantDone && (troyFriendly || hasSkill('doctor', 55) || hasSkill('science', 55))) {
          if (state.caps >= cost) {
            aOpts.push(['Run Sub-Dermal Conditioning (+10 Max HP, +1 Endurance — ' + (cost ? cost + ' caps' : 'Free via Dr. Troy') + ').', () => {
              if (!troyFriendly && !skillRoll16(hasSkill('doctor', 55) ? 'doctor' : 'science', -5).ok) {
                harmPlayer(15, 'Unsupervised Auto-Doc incision misfires (-15 HP)!');
                return hide();
              }
              state.caps -= cost;
              s.vault8ImplantDone = true;
              state.maxHP += 10;
              state.hp = Math.min(state.maxHP, state.hp + 10);
              if (state.profile) state.profile.endurance = Math.min(10, (state.profile.endurance || 5) + 1);
              renderVitals();
              audio.play('skillOk');
              awardXP21(100, 'completing Vault 8 Sub-Dermal Conditioning');
              hide();
              update('Vault 8 Auto-Doc complete! Permanently gained +10 Max HP and +1 Endurance.');
            }]);
            aOpts.push(['Run Optical Retinal Calibration (+1 Perception — ' + (cost ? cost + ' caps' : 'Free via Dr. Troy') + ').', () => {
              if (!troyFriendly && !skillRoll16(hasSkill('doctor', 55) ? 'doctor' : 'science', -5).ok) {
                harmPlayer(15, 'Unsupervised Auto-Doc laser misfires (-15 HP)!');
                return hide();
              }
              state.caps -= cost;
              s.vault8ImplantDone = true;
              if (state.profile) state.profile.perception = Math.min(10, (state.profile.perception || 5) + 1);
              audio.play('skillOk');
              awardXP21(100, 'completing Vault 8 Optical Retinal Calibration');
              hide();
              update('Vault 8 Auto-Doc complete! Permanently gained +1 Perception.');
            }]);
          }
        }
        if (s.origin === 'dontRemember' && !(s.originPayoffUsed || {}).autoDocMemory) {
          aOpts.unshift(['Run a Vault 8 Neural-Toxicology Scan on your own collar intake amnesia.', () => {
            s.originPayoffUsed ||= {};
            s.originPayoffUsed.autoDocMemory = true;
            audio.play('skillOk');
            awardXP21(65, 'recovering your erased intake memory inside the Vault 8 Auto-Doc');
            show('Vault 8 Auto-Doc   /   Memory Recovery', 'Intake Sedative Trace Identified',
              'As the Vault 8 Auto-Doc flushes trace amnesia-sedative from your cortex, a sharp flash surfaces: concrete lights, Councilor Halvorsen’s cold voice over an intake stretcher — “Stamp the file UNVERIFIED; keep Vault 13’s unmutated genetic line inside the walls” — and Citizen Calloway stepping forward to outbid him so you stayed safe.\n\nEverything about Citizen Calloway’s quiet kindness suddenly makes heartbreaking sense.',
              [['Step out of the Auto-Doc.', () => { hide(); update('Origin Payoff (Blank Memory): Recovered your erased Vault City intake memory (+65 XP)!'); }]]);
          }]);
        }
        aOpts.push(...life.at(id,'The rinse comparator'),['Step back.', hide]);
        return show('Vault 8   /   Medical Center', 'Pristine Vault-Tec Auto-Doc Surgical Pod',
          s.vault8ImplantDone
            ? 'The curved glass canopy gleams softly. Your Vault 8 enhancement procedure is already logged in your medical chart.'
            : 'Gleaming stainless steel and articulated chrome surgical arms hum silently inside the sterile glass pod. ' +
              (freeProc
                ? (s.chemDilemma === 'delivered' ? 'Dr. Troy has waived reagent fees after you helped the Courtyard clinic.' : 'Dr. Troy has waived your reagent fees.')
                : troyFriendly ? 'Dr. Troy can supervise a permanent enhancement procedure for ' + cost + ' caps.' : 'Operating the surgical suite without Dr. Troy requires high Doctor or Science skill.'),
          aOpts);
      }
      if (id === 'vault8MedLocker') {
        if (s.vault8MedLooted) {
          return show('Vault 8 Medical Bay', 'Clinical Supply Cabinet (Empty)', 'Only sterile bandages and empty trays remain on the steel shelves.', [['Close.', hide]]);
        }
        const openAllowed = s.chemDilemma === 'delivered' || isNpcDead('drTroy', 'vcVault8');
        const mOpts = [];
        if (openAllowed) {
          mOpts.push(['Take the surplus Pre-War Rifle Optics Kit and 2 Stimpaks.', () => {
            s.vault8MedLooted = true;
            state.bag.opticKit = (state.bag.opticKit || 0) + 1;
            state.bag.shot = (state.bag.shot || 0) + 2;
            audio.play('pickup');
            awardXP21(45, 'recovering Vault 8 surplus optics and Stimpaks');
            hide();
            update('Took Pre-War Rifle Optics & Bore Kit and 2 Stimpaks from Vault 8 Medical.');
          }]);
        } else if (!isJammed('v8Locker') && (hasSkill('lockpick', 45) || hasSkill('steal', 45))) {
          mOpts.push(['Pick the sterile medical cabinet quietly while Dr. Troy checks vitals.', () => {
            const r = skillRoll16(hasSkill('steal', 45) ? 'steal' : 'lockpick', -5);
            if (r.ok) {
              s.vault8MedLooted = true;
              state.bag.opticKit = (state.bag.opticKit || 0) + 1;
              state.bag.shot = (state.bag.shot || 0) + 2;
              audio.play('pickup');
              awardXP21(55, 'lifting surplus optics from Vault 8 Medical');
              hide();
              update('Lifted Pre-War Rifle Optics Kit and 2 Stimpaks cleanly!');
            } else {
              jam('v8Locker');
              addHeat(2, 'The stainless cabinet latch clicks loud — Dr. Troy snaps the deadbolt (+2 Heat)!');
              audio.play('denied');
              show('Vault 8 Medical Bay', 'Cabinet Locked', 'Dr. Troy catches the metallic click and locks the supply cabinet down.', [['Step back.', hide]]);
            }
          }]);
        }
        mOpts.push(['Leave it alone.', hide]);
        return show('Vault 8 Medical Bay', 'Vault 8 Clinical Supply Cabinet',
          openAllowed
            ? 'Dr. Troy left the surplus tray unlocked for you: a Pre-War Rifle Optics & Bore Kit (just what Valerie needs) and 2 Stimpaks.'
            : 'Brushed-steel clinical lockers holding surplus precision optical lenses and Stimpaks behind a medical tumbler lock.', mOpts);
      }
      if (id === 'citizenPhyllis') {
        s.metPhyllis = true;
        const pOpts = [];
        if (!s.phyllisCode && (hasSkill('speech', 40) || hasStat('CH', 6) || hasStat('IN', 7))) {
          pOpts.push(['“Can you help with the archive prompts? I’m tracing Calloway’s bond records.”', () => {
            s.phyllisCode = true;
            audio.play('skillOk');
            awardXP21(40, 'getting the Vault 8 Archive maintenance code from Phyllis');
            update('Phyllis gave you the archive code ARCHIVE-08-CALLOWAY.');
            speakAs('Vault 8   /   Central Archives', 'Phyllis', 'Skirt',
              'Calloway’s file was supposed to be public after probate. Try ARCHIVE-08-CALLOWAY at the mainframe. That opens the index. It won’t get you downstairs.',
              [['“I’ll try the index.”', hide]]);
          }]);
        }
        pOpts.push(['“Do you live down here?”', () => speakAs('Vault 8   /   Central Archives', 'Phyllis', 'Skirt',
          'I sleep above the bakery downtown. I used to work in Medical. Now they need someone who can read the old doctors’ handwriting. I know most of these names.',
          [['“I’ll let you get back to it.”', hide]])]);
        pOpts.push(['“Why are there no children in Vault City?”', () => speakAs('Vault 8   /   Central Archives', 'Phyllis', 'Skirt',
          'The Central Computer’s scheduled every Citizen birth through Auto-Doc pregnancy cycles since the Vault opened. The last two cycles produced nothing. Dr. Troy locks the charts, the Council pretends a hundred and three Citizens will last forever, and Calloway started asking ugly questions about Halvorsen’s patrols.',
          [['“Quiet way for a city to die.”', hide]])]);
        pOpts.push(['“How long have you been working down here?”', () => speakAs('Vault 8   /   Central Archives', 'Phyllis', 'Skirt',
          'Since Lynette’s day. Back then we swore we’d stay walled off forever — until a stranger in a Vault 13 suit fixed Gecko’s reactor and made us look over the fence. Now Lynette’s retired, McClure’s gone, the Council’s deadlocked, and NCR clerks walk our plaza. Down here’s the only quiet left.',
          [['“Thanks, Phyllis.”', hide]])]);
        pOpts.push(['“Good day, Phyllis.”', hide]);
        return localTalk('citizenPhyllis', 'Vault 8   /   Archives Citizen', 'Phyllis', 'Skirt',
          suitExposed()
            ? 'Thirteen? I haven’t seen that number in years. Your pass covers Level One. Medical through the arch, records here. The lift is staff only.'
            : 'Welcome to Level One. Medical through the arch, records here. The lift takes a staff key.', pOpts);
      }
      if (id === 'vault8Computer') {
        const readLog = (title, body) => show('Vault 8 Central Computer', title, '', [['Back to Mainframe.', () => runZoneAction('vcVault8', 'vault8Computer')], ['Disconnect.', hide]],
          '<div class="tube" style="white-space:pre-line;line-height:1.55">' + body + '</div>');
        const compOpts = [
          ['Query Archive 2272: Citizen Calloway’s Sealed Personal Log.', () => {
            if (!s.ardenVaultLogRead) {
              s.ardenVaultLogRead = true;
              awardXP21(50, 'uncovering Citizen Calloway’s sealed Vault 8 personal log');
            }
            return readLog('ARCHIVE 2272 — CITIZEN CALLOWAY (SEALED)',
              'PERSONAL ENTRY — CITIZEN CALLOWAY (RECORDED TWO WEEKS BEFORE DEATH)\n' +
              '• Vault 8’s last two scheduled Auto-Doc pregnancy cycles yielded zero live Citizen births—our 103-Citizen gene pool has stalled out completely.\n' +
              '• Councilor Halvorsen quietly told patrols to collar any clean Vault-born wanderer as “UNVERIFIED Salvage” so they can never leave Vault City.\n' +
              '• I bought Lot #09’s Vault 13 contract to keep them out of Halvorsen’s hands until my Article IV challenge hit the floor. As insurance, I also put Lot #09’s name on the old Northern Reclamation District lease so nobody can seize those bunkers remotely while they’re alive. My Estate Charter is locked in Downtown Drawer 09—tell Thirteen they were never property.');
          }],
          ['Query Archive 2092: Sealed Municipal Exile Notice (Moreau, R.).', () => {
            if (!s.moreauArchiveRead) {
              s.moreauArchiveRead = true;
              awardXP21(25, 'uncovering Vault 8’s sealed 2092 exile notice for Richard Moreau');
            }
            return readLog('ARCHIVE 2092 — SEALED EXILE NOTICE (MOREAU, R.)',
              'VAULT 8 MUNICIPAL RECORD 2092.04 — SEALED EXILE ORDER\n' +
              '• SUBJECT: MOREAU, RICHARD (VAULT 8 FIRST-GENERATION CITIZEN)\n' +
              '• DISPOSITION: PERMANENT BANISHMENT FOR MURDER, ONE YEAR POST-OPENING.\n' +
              '• LAST KNOWN HEADING: SOUTH TOWARD THE HUB CARAVAN ROADS (UNVERIFIED ALIAS: “RICHARD GREY”).\n' +
              '• COUNCIL DIRECTIVE (SEALED): SUPPRESS FROM CITIZEN CIVICS CURRICULUM. VAULT 8 BLOODLINES PRODUCE NO CRIMINALS.');
          }],
          ['Query Archive 2242: G.E.C.K. & Vault 13 Visitor Log.', () => readLog('ARCHIVE 2242 — VAULT 13 VISITOR & G.E.C.K.',
            'VAULT 8 MAINFRAME RECORD 2242.11\n• Vault 8 G.E.C.K. deployed successfully (2091) to found Vault City.\n• Unscheduled visitor in Vault 13 jumpsuit accessed Central Computer (2241), reviewed Vault 13 shipping manifests, and assisted Dr. Troy with Jet research.\n• Subsequent oil rig detonation (2242) collapsed West Coast Enclave command.')],
          ['Query Archive 2274: Enclave Long-Range Signal Intercept.', () => readLog('ARCHIVE 2274 — ENCLAVE CARRIER',
            'AUTOMATED RADIO LOG — NORTHERN RIDGE\n• Unidentified Navarro-band carrier still looping “America the Beautiful” on encrypted burst north of Redding.\n• Status of surviving pre-war Enclave bunkers: UNKNOWN.\n• Council Directive: Suppress public mention; label unauthorized tech “infiltrator salvage.”')]
        ];
        const minSci = (s.phyllisCode || s.chemDilemma === 'delivered') ? 40 : 55;
        if (!s.vault8ComputerHacked && !isJammed('vault8Comp') && (hasSkill('science', minSci) || hasStat('IN', 8))) {
          compOpts.push([s.phyllisCode ? 'Enter Phyllis’s code (ARCHIVE-08-CALLOWAY) and rewrite Lot #09 as Citizen-Exempt.' : 'Slice into Vault 8’s live Citizen Registry and rewrite Lot #09 as Citizen-Exempt.', () => {
            const bonus = (s.phyllisCode ? 20 : 0) + (s.chemDilemma === 'delivered' ? 10 : 0);
            const r = (hasStat('IN', 9) || (s.phyllisCode && hasSkill('science', 45))) ? { ok: true } : skillRoll16('science', bonus - 10);
            if (r.ok) {
              s.vault8ComputerHacked = true;
              audio.play('skillOk');
              awardXP21(125, 'rewriting Lot #09 directly in the Vault 8 Central Computer');
              show('Vault 8 Central Computer', 'MAINFRAME OVERRIDE ACCEPTED', '',
                [['Disconnect quietly.', () => { hide(); update('MAINFRAME HACKED: Lot #09 is now indexed VAULT-CITIZEN EXEMPT inside Vault 8’s Central Computer!'); }]],
                '<div class="tube">PARTITION: CITIZEN REGISTRY &nbsp; / &nbsp; LIVE WRITE<br>' +
                'SUBJECT: LOT #09 (VAULT 13 TAG)<br>' +
                'NEW STATUS: VAULT-CITIZEN EXEMPT (PRE-EXISTING VAULT 13 CHARTER)<br>' +
                'CHECKSUM: VALIDATED — PROPAGATED TO CENTRAL COUNCIL LECTERN</div>');
            } else {
              jam('vault8Comp');
              harmPlayer(10, 'Vault 8 mainframe security feedback shocks you (-10 HP) and locks the terminal (+2 Heat)!');
              addHeat(2);
              show('Vault 8 Central Computer', 'SECURITY LOCKOUT', 'A defensive voltage surge jolts your hands (-10 HP) and seals the registry partition permanently.', [['Step back.', hide]]);
            }
          }]);
        }
        compOpts.push(['Disconnect.', hide]);
        return show('Vault 8   /   Central Computer Mainframe', 'Vault 8 Central Mainframe (2274)', '', compOpts,
          '<div class="tube">VAULT-TEC CENTRAL COMPUTER &nbsp; / &nbsp; VAULT 08<br>' +
          'LOT #09 REGISTRY STATUS: ' + (s.vault8ComputerHacked ? 'VAULT-CITIZEN EXEMPT (OVERRIDE ACTIVE)' : 'BONDED — AUCTION PENDING ' + daysLeftText().toUpperCase()) + '<br>' +
          (s.phyllisCode ? 'ARCHIVE CREDENTIAL READY: ARCHIVE-08-CALLOWAY<br>' : '') +
          (isJammed('vault8Comp') ? 'REGISTRY PARTITION: LOCKED OUT' : 'MAINFRAME STATUS: NOMINAL') + '</div>');
      }
      if (id === 'vault8WaterChips') {
        if (s.waterChipsFound) {
          return show('Vault 8   /   Storage Crate #409', 'Vault-Tec Shipping Crate #409 (Opened)',
            'Row upon row of dusty, unused pre-war Vault 13 Water Purification Control Chips glint softly in their foam trays — hundreds of them, accidentally shipped to Vault 8 back in 2077.',
            [['Close crate.', hide]]);
        }
        const wcOpts = [];
        const canUnlock = s.phyllisCode || hasSkill('lockpick', 55) || hasSkill('science', 55) || hasSkill('repair', 55);
        if (canUnlock) {
          wcOpts.push([s.phyllisCode ? 'Key Phyllis’s code (ARCHIVE-08-CALLOWAY) into Crate #409’s dusty Vault-Tec latch.' : 'Crack the pre-war Vault-Tec shipping seal on Crate #409.', () => {
            const ok = s.phyllisCode ? true : skillRoll16(hasSkill('lockpick', 55) ? 'lockpick' : hasSkill('science', 55) ? 'science' : 'repair', 5).ok;
            if (ok) {
              s.waterChipsFound = true;
              state.bag.waterChipRelic = 1;
              audio.play('pickup');
              awardXP21(75, 'discovering Vault 8’s misrouted shipment of 420 Vault 13 Water Chips');
              show('Vault 8   /   Storage Crate #409', '420 Misrouted Vault 13 Water Chips!',
                'The rusted Vault-Tec steel lid groans open — revealing foam rack after foam rack of pristine, gold-pinned Water Purification Control Chips stamped MODEL 13-W.\n\n' +
                'The faded manifest taped inside explains the cruelest clerical mistake in wasteland history: Vault-Tec accidentally shipped Vault 13’s entire reserve of four hundred twenty spare Water Chips to Vault 8 in 2077 — sending Vault 8’s second G.E.C.K. to Vault 13 instead. ' +
                (s.origin === 'outsideBorn'
                  ? 'You pocket a single chip — proof of the home your parents never got to see.'
                  : s.origin === 'dontRemember'
                    ? 'You pocket a single chip — whatever Vault City scrubbed from your memory, the number on your back still ties straight to this crate.'
                    : 'You pocket a single chip as proof of the Vault whose number you carry.'),
                [['Pocket 1 Misrouted Vault 13 Water Chip.', () => { hide(); update('Discovered Vault 8 Crate #409 (420 misrouted Vault 13 Water Chips)! (+75 XP)'); }]]);
            } else {
              audio.play('locked');
              update('The seized pre-war latch resists your tools — ask Phyllis for the Vault 8 archive code or raise Lockpick/Science.');
              hide();
            }
          }]);
        }
        wcOpts.push(...life.at(id,'The shipping clamp'),['Leave Crate #409 sealed.', hide]);
        audio.play('locked');
        return show('Vault 8   /   East Archive Wall', 'Vault-Tec Storage Crate #409 (Sealed)',
          'A heavy olive-drab pre-war shipping crate stamped DESTINATION: VAULT 13 — REROUTED VAULT 08. A coded Vault-Tec latch seals the steel lid — it will take serious technical skill or an archive code to open.', wcOpts);
      }
    }

    // === NEW ACT I ZONE #12: VAULT 8 NORTH OVERFLOW CISTERN (3-Radscorpion Brood & Connar's 2268 Last Stand!) ===
    if (zoneId === 'vcOverflowCistern') {
      if (id === 'cisternExitDoor') {
        hide();
        return window.travelToZone('maintenanceTunnels', [495, 575]);
      }
      if (id === 'cisternScorp1' || id === 'cisternScorp2' || id === 'cisternScorp3') {
        const livingScorps = ['cisternScorp1', 'cisternScorp2', 'cisternScorp3'].filter(sid => !isNpcDead(sid, 'vcOverflowCistern'));
        if (livingScorps.length) {
          return window.startHostileEncounter('vcOverflowCistern', livingScorps, '*Hiss!*');
        }
        return;
      }
      if (id === 'bexCistern') {
        const livingScorps = ['cisternScorp1', 'cisternScorp2', 'cisternScorp3'].filter(sid => !isNpcDead(sid, 'vcOverflowCistern'));
        const bOpts = [];
        if (livingScorps.length) {
          bOpts.push(['“What’s the plan for crossing that flooded bridge?”', () => speakAs('North Overflow Cistern   /   Trix', 'Trix', 'LongHairJacket',
            'That big Brood Bull owns the center span while two nest-mates lurk by the grates. Draw ’em back onto the dry lip where we can focus fire — or if you’re light on your boots, skirt the back drainage ledge. Either way, I’ll keep 10mm rounds flying until they stop clicking.',
            [['“Cover my flank.”', hide]])]);
        }
        bOpts.push(['“What did Connar leave down here in ’68?”', () => speakAs('North Overflow Cistern   /   Trix', 'Trix', 'LongHairJacket',
          'His field footlocker’s bolted right beside the white chalk marks on the far wall — guns, spare ammo, and whatever final holodisk he cut after Security welded the intake hatch behind him. Sneed says Connar’s last words are the only thing that’ll stop the three cells from tearing each other apart.',
          [['“Let’s get it.”', hide]])]);
        bOpts.push(['“Stay sharp, Trix.”', hide]);
        return localTalk('bexCistern', 'North Overflow Cistern   /   Trix', 'Trix', 'LongHairJacket',
          livingScorps.length
            ? 'Three giant radscorpions sitting right between us and Connar’s footlocker. Say the word and I’ll keep 10mm flying soon as they rush.'
            : 'Damn, Thirteen — we actually cleared the Cistern brood in one piece! Grab whatever Connar left inside that footlocker by the chalk marks.',
          bOpts);
      }
      if (id === 'connarFootlocker') {
        const wash = () => window.frontierExit?.ghost?.(() => {
          s.kessHeardTape = true;
          addSolidarity('bell',2);
          awardXP21(40, 'listening to Connar with Roxy');
        }) || [];
        if (s.connarLastStandLooted) {
          return show('North Overflow Cistern', "Connar's 2268 Footlocker (Empty)",
            s.tapeOnly?'A bright silver chain goes straight down into the black water. No box in sight.':'Only rusted clips and damp oilcloth remain beside Connar’s chalk tally marks and the damp bones.',
            [...wash(), ['Step back.', hide]]);
        }
        const livingScorps = ['cisternScorp1', 'cisternScorp2', 'cisternScorp3'].filter(sid => !isNpcDead(sid, 'vcOverflowCistern'));
        const lootConnarLocker = (how) => {
          s.connarLastStandLooted = true;
          if (!livingScorps.length) s.cisternCleared = true;
          state.bag.connarHolotape = 1;
          state.bag.bookGuns = (state.bag.bookGuns || 0) + 1;
          state.bag.molotov = (state.bag.molotov || 0) + 1;
          state.bag.ammo = (state.bag.ammo || 0) + 14;
          state.bag.shot = (state.bag.shot || 0) + 1;
          state.caps += 35;
          audio.play('pickup');
          awardXP21(90, how);
          show('North Overflow Cistern   /   2268 Last Stand', "Recovered Connar's Final Holodisk & Supply Footlocker!",
            'Resting beside spent 10mm brass and white chalk marks etched into the damp wall:\n\n' +
            '• Connar’s Final Holodisk (2268) — stamped with his last date. Play it in Inventory or share it with the three cell leaders.\n' +
            '• Guns and Bullets (Skill Book — read in Inventory to improve Small Guns)\n' +
            '• 1× Molotov Cocktail, 14× 10mm JHP rounds, 1× Stimpak, and 35 caps.',
            [['Pocket everything.', () => { hide(); update('Looted Connar’s 2268 Footlocker: Final Holodisk, Guns and Bullets (+8% Small Guns), 14× 10mm, Stimpak, 35 caps!'); }]]);
        };
        if (livingScorps.length) {
          const opts = [];
          if (hasSkill('sneak', 50)) {
            opts.push(['Slip silently across the flooded grate bridge and unlatch the footlocker without waking the brood.', () => {
              const r = skillRoll16('sneak', 0);
              if (r.ok) {
                lootConnarLocker('sneaking past the Cistern Radscorpion brood to loot Connar’s 2268 footlocker');
              } else {
                window.startHostileEncounter('vcOverflowCistern', livingScorps, '*Hiss!*');
              }
            }]);
          }
          if (hasSkill('outdoorsman', 35)) {
            opts.push(['Read the damp stone vibration patterns and skirt the dry drainage ledge to reach Connar’s locker unseen.', () => {
              const r = skillRoll16('outdoorsman', 10);
              if (r.ok) {
                lootConnarLocker('skirting the Cistern Radscorpion brood along the dry drainage ledge (Outdoorsman)');
              } else {
                window.startHostileEncounter('vcOverflowCistern', livingScorps, '*Hiss!*');
              }
            }]);
          }
          opts.push(...wash());
          opts.push(...life.at(id,'The dry recess','Feel along the back of the locker.','A low ledge runs across the back. The front still faces the brood.'));
          opts.push(['Engage the Cistern Radscorpion brood!', () => {
            window.startHostileEncounter('vcOverflowCistern', livingScorps, '*Hiss!*');
          }]);
          opts.push(['Back away carefully.', hide]);
          return show('North Overflow Cistern', "Connar's 2268 Footlocker (Guarded)",
            'The Cistern Brood Bull and its nest-mates are still alive across the iron drainage bridge! Clear the brood first — or try slipping past them quietly.', opts);
        }
        const recover = () => lootConnarLocker('clearing the Overflow Cistern and recovering Connar’s 2268 last-stand footlocker');
        if(wash().length)return show('North Overflow Cistern', 'Connar’s footlocker','The latch is cold. A lamp hangs beside the wash drum.',
          [['Open the footlocker.',recover],...wash(),['Leave.',hide]]);
        return recover();
      }
    }

    // === NEW ACT I ZONE #13: VAULT CITY NORTHERN PERIMETER RIDGE — RELAY 04 (T-51b & ENCLAVE APA TEASERS!) ===
    if (zoneId === 'vcPerimeterRidge') {
      if (id === 'ridgeExitTrail') {
        hide();
        return window.travelToZone('outerCourtyard', Z.outerCourtyard.zoneProps.ridgeTrailProp.anchor);
      }
      if (id === 'haldenBos') {
        s.metHalden = true;
        const hOpts = [];
        if (state.bag.enclaveHolodisk && !s.bosRecognized) {
          hOpts.push(['Hand Knight Torrence a copy of the Navarro Relay 04 Patrol Log.', () => {
            s.bosRecognized = true;
            addRep2274('bos', 4);
            addKarma2274(15);
            state.bag.bookScience = (state.bag.bookScience || 0) + 1;
            state.caps += 75;
            audio.play('skillOk');
            awardXP21(100, 'delivering Navarro Relay 04 Enclave intelligence to the Brotherhood of Steel');
            update('Brotherhood Recon Complete: received Big Book of Science (+8% Science) and 75 caps from Knight Torrence!');
            speakAs('Northern Perimeter Ridge   /   Brotherhood Recon', 'Knight Torrence', 'Vault',
              'Dispersion logs from Navarro… unmarked mercenaries around New Reno AND a coded ping out of the Capital Wasteland. This justifies three months in the dust. Take my field copy of the Big Book of Science and seventy-five caps — and remember my name if you ever cross paths with Lost Hills recon patrols south of here. Steel be with you, Thirteen.',
              [['Take Big Book of Science (+8% Science) & 75 caps.', hide]]);
          }, 'good']);
        }
        if (state.bag.enclaveFragment && !s.haldenSawFrag) {
          hOpts.push(['Show Torrence the Cracked Enclave Relay Fragment from Vault City.', () => {
            s.haldenSawFrag = true;
            audio.play('skillOk');
            awardXP21(35, 'decoding the Cracked Enclave Relay Fragment with Knight Torrence');
            speakAs('Northern Perimeter Ridge   /   Brotherhood Recon', 'Knight Torrence', 'Vault',
              'Mark II Navarro comm board — that’s the exact dead carrier Relay 04 is looping over there. After the NCR sacked Navarro twenty years back, most of their command already slipped east across the Rockies and went radio-silent. Whoever’s still left in California now is either a stranded picket like McAllister or selling their guns to the highest bidder.',
              [['“Useful to know.”', () => runZoneAction('vcPerimeterRidge', 'haldenBos')]]);
          }, 'good']);
        }
        if (!s.haleOutcome && !isNpcDead('haleEnclave', 'vcPerimeterRidge')) {
          hOpts.push(['“I’ll draw Corporal McAllister’s visor on the concrete pad — hit Relay 04 with your laser rifle from this overlook!”', () => {
            s.haleOutcome = 'bosDuel';
            state.bag.enclaveHolodisk = 1;
            addHeat(2, 'Laser and green plasma fire light up the ridge — Vault City perimeter alarms flare (+2 Heat)!');
            audio.play('laserFire');
            awardXP21(105, 'coordinating Knight Torrence’s ridge ambush against Relay 04');
            window.refreshZoneMarkers?.();
            if (typeof renderScene16 === 'function') renderScene16();
            update('Torrence drove Corporal McAllister off Relay 04! Recovered Navarro Relay 04 Patrol Log.');
            speakAs('Northern Perimeter Ridge   /   Power Armor Skirmish!', 'Knight Torrence', 'Vault',
              'Two clean laser bursts cracked his degraded chest regulator! He threw a plasma blind-shot and broke north down the gulch — smart enough to know thirty-year-old Enclave hydraulics won’t survive a long firefight. Grab that black patrol holodisk he dropped on the apron — and keep your head down from Vault City patrols!',
              [['Recover Navarro Relay 04 Patrol Log.', hide]]);
          }, 'good']);
        }
        hOpts.push(['“What’s a Brotherhood knight doing hiding up on a Vault City bluff?”', () => speakAs('Northern Perimeter Ridge   /   Brotherhood Recon', 'Knight Torrence', 'Vault',
          'Lost Hills ordered California’s chapters to seal their bunkers while the NCR grinds our war down — and word from the Mojave says Elder Elijah’s men are dug into some pre-war solar plant instead of pulling back. Half of us think burying our heads while Enclave stragglers pick over pre-war tech is slow suicide. Until they recall me, I watch Relay 04.',
          [['“Fair enough.”', () => runZoneAction('vcPerimeterRidge', 'haldenBos')]])]);
        hOpts.push(['“Stay sharp up here, Knight.”', hide]);
        const hIntro = (suitExposed()
          ? 'Easy there — Vault 13 blue? Hold your hands where my optical sensors can read them. Didn’t expect a Vault-born bondservant hiking up past Vault City’s perimeter fence.'
          : 'Hold it, wastelander — keep your head below the sandbags unless you want to catch plasma fire from that bunker.') +
          (s.haleOutcome === 'talked'
            ? ' Wait… you actually walked up to an Enclave trooper in black power armor and talked him out of his patrol log without firing a shot? That takes guts.'
            : s.haleOutcome === 'bosDuel'
              ? ' Relay 04’s quiet now that McAllister pulled back north. Bring me that Navarro Patrol Log whenever you’re ready.'
              : ' Across the gully sits Corporal McAllister — a Navarro straggler still sealed in black Enclave power armor. Don’t rush him head-on; even with a cracked visor, his plasma pistol’ll turn you into green ash.');
        return localTalk('haldenBos', 'Northern Perimeter Ridge   /   Western Brotherhood', 'Knight Torrence', 'Vault', hIntro, hOpts);
      }
      if (id === 'haleEnclave') {
        const eOpts = [];
        if (suitExposed() && !s.haleOutcome && (hasSkill('speech', 40) || hasStat('IN', 6) || hasStat('CH', 6))) {
          eOpts.push(['Step straight into the sunlight showing your yellow 13 on Vault blue. “Stand down, Corporal — the oil rig’s been gone thirty-two years.”', () => {
            s.haleOutcome = 'talked';
            state.bag.enclaveHolodisk = 1;
            audio.play('skillOk');
            awardXP21(115, 'talking down Enclave Corporal McAllister using your exposed Vault 13 jumpsuit');
            speakAs('Relay 04   /   Corporal McAllister (Enclave Remnant)', 'Corporal McAllister', 'Enclave',
              '*KZZT—* Vault 13 specimen?! Navarro, come in — Navarro! …No carrier. No oil rig. Thirty-two years of dead tape looping in this tin skull. Take the Navarro patrol disk off my belt, Vault 13. Tell whoever’s still listening down south that Relay 04 isn’t marching east. Just leave an old ghost to his bunker.',
              [['Take Navarro Relay 04 Patrol Log quietly.', () => { hide(); update('Your exposed Vault 13 suit rattled Corporal McAllister — recovered Navarro Relay 04 Patrol Log peacefully!'); }]]);
          }]);
        } else if (!s.haleOutcome && (hasSkill('science', 45) || hasSkill('speech', 55))) {
          eOpts.push(['“Your armor’s backplate regulator is bleeding coolant and Navarro’s been an NCR ruin for twenty years. Hand over the patrol log before the Brotherhood cuts you down.”', () => {
            const sk = hasSkill('science', 45) ? 'science' : 'speech';
            const r = skillRoll16(sk, 0);
            if (r.ok) {
              s.haleOutcome = 'talked';
              state.bag.enclaveHolodisk = 1;
              audio.play('skillOk');
              awardXP21(105, 'de-escalating Enclave Corporal McAllister at Relay 04');
              speakAs('Relay 04   /   Corporal McAllister (Enclave Remnant)', 'Corporal McAllister', 'Enclave',
                '*Static hiss* …Sharp eyes, mutie. Hydraulic seals died four winters ago, and nobody answered from Raven Rock anyway. Take the patrol holodisk off the crate and clear my perimeter before my trigger finger remembers Navarro.',
                [['Take Navarro Relay 04 Patrol Log.', () => { hide(); update('De-escalated Corporal McAllister peacefully — recovered Navarro Relay 04 Patrol Log!'); }]]);
            } else {
              challenge('corporal', 'vcPerimeterRidge', 'haleEnclave', 'Brotherhood spy at Relay 04! Engaging!');
            }
          }]);
        }
        if (s.haleOutcome === 'talked') {
          return speakAs('Relay 04   /   Corporal McAllister', 'Corporal McAllister', 'Enclave',
            '*Low static hum.* You’ve got the patrol disk, Vault 13. Let an old soldier sit in the shade until the fusion cell dies.',
            [['Step away quietly.', hide]]);
        }
        if (isLowInt() && !s.haleOutcome) {
          eOpts.unshift(['“BIG METAL BUG-MAN! PRETTY MUSIC BOX! ME GOT BLUE PANTS!”', () => speakAs('Relay 04   /   Corporal McAllister', 'Corporal McAllister', 'Enclave',
            '*KZZT—* Wait. Unmutated Vault 13 baseline… exhibiting severe cranial trauma?! Navarro Medical lied to us about the control vaults too. Back off my perimeter, citizen, before I have to reboot my visor!',
            [['“Okay, shiny bug-man!”', hide]])]);
        }
        eOpts.push(['“Step away from that bunker, tin-can.” (Deadly Enclave trooper)', () => {
          challenge('corporal', 'vcPerimeterRidge', 'haleEnclave', 'Unregistered wasteland hostile! Engaging!');
        }, 'bad']);
        eOpts.push(['Back away slowly from the black power armor.', hide]);
        return localTalk('haleEnclave', 'Relay 04   /   Enclave Remnant', 'Corporal McAllister', 'Enclave',
          '*KZZT— “…America, America, God shed His grace on thee…”* HALT! State your Navarro authorization code immediately, civilian! Relay 04 remains active under Continuity Directive— ' +
          (suitExposed() ? 'wait. Blue weave… yellow numeral thirteen?! Hold your ground!' : 'One more step toward that blast shutter and my plasma emitter vaporizes you where you stand!'),
          eOpts);
      }
      if (id === 'relayBeacon') {
        const halePresent = !isNpcDead('haleEnclave', 'vcPerimeterRidge') && s.haleOutcome !== 'bosDuel' && s.haleOutcome !== 'corvusSold';
        if (s.relaySilenced) {
          return show('Relay 04 Bunker', 'Broadcast Beacon (Silenced)',
            'The amber wall beacon is dark, and the looping pre-war broadcast of “America the Beautiful” has finally fallen silent across the canyon.',
            [['Step back.', hide]]);
        }
        const bOpts = [];
        if ((!halePresent || s.haleOutcome === 'talked' || s.ridgeTracked || hasSkill('sneak', 50) || hasSkill('outdoorsman', 35)) && (hasSkill('science', 40) || hasSkill('repair', 40) || state.bag.wrench || s.ridgeTracked || hasSkill('outdoorsman', 35))) {
          bOpts.push([halePresent && s.haleOutcome !== 'talked' && (s.ridgeTracked || hasSkill('outdoorsman', 35))
            ? 'Slip through the windward gulch behind McAllister’s blind spot and shut down the Relay 04 transmitter.'
            : 'Shut down the looping Navarro broadcast transmitter and eject its tape spool.', () => {
            s.relaySilenced = true;
            if (!state.bag.enclaveHolodisk) state.bag.enclaveHolodisk = 1;
            audio.play('skillOk');
            awardXP21(60, 'silencing Relay 04’s 32-year Enclave emergency broadcast');
            hide();
            update('Silenced Relay 04’s looping broadcast and secured the Navarro Patrol Log.');
          }]);
        }
        bOpts.push(...life.at(id,'Relay 04'),['Leave the transmitter looping.', hide]);
        return show('Relay 04 Bunker', 'Relay 04 Pre-War Broadcast Beacon',
          'A weathered Enclave transmitter pulsing amber beside the propped concrete blast shutter, looping a scratched 2242 tape of “America the Beautiful” to nobody.' +
          (halePresent && s.haleOutcome !== 'talked' ? '\n\nCorporal McAllister stands two paces away with his plasma pistol leveled at your chest.' : ''), bOpts);
      }
      if (id === 'ridgeWaybill') {
        if (s.waybillFound || s.bountyWaybill || state.bag.reddingWaybill) return update('An empty satchel in the dust.');
        s.waybillFound = true;
        state.bag.reddingWaybill = 1;
        audio.play('pickup');
        awardXP21(30, 'recovering the dropped Redding Caravan Waybill on Northern Perimeter Ridge');
        window.refreshZoneMarkers?.();
        return show('Northern Perimeter Ridge   /   Trail Switchback', 'Stamped Redding Caravan Waybill',
          'Inside the torn leather courier satchel sits a stamped Redding–Vault City freight waybill with a frantic note scribbled across the bottom: “Heard pre-war music looping from Relay 04 — saw black armor watching the ridge and ran.”\n\nTurn this in at the Courtyard Bounty Board for 85 caps!',
          [['Pocket the Stamped Redding Waybill.', () => { hide(); update('Recovered Stamped Redding Caravan Waybill! Return to the Courtyard Bounty Board to claim 85 caps.'); }]]);
      }
    }
  };

  // 13c. Vault City Caste Access Matrix guard, High-Heat Checkpoint Search/Detention & World Map exit handler
  // The map is a shortcut along known routes. Only a physical interaction
  // can establish the first descent or carry a prisoner through the gate.
  const escort = Symbol('Corrections'), cellar = Symbol('cellar'), shaft = Symbol('shaft');
  const trail = Symbol('ridge trail'), bulkhead = Symbol('cistern bulkhead');
  const inner = new Set(['vcDowntown','vcMaintenance','vcCouncil','vcCouncilChamber','vcVault8',
    'vcAmenities','vcGarden','vcAllocation','vcLaboratory']);
  const entries = {vcAmenities:'vcDowntown',vcGarden:'vcDowntown',vcAllocation:'vcDowntown',
    vcLaboratory:'vcVault8',vcOrchard:'outerCourtyard'};
  const citizen = s => s.citizenshipPassed || s.vault8ComputerHacked || s.act1Outcome === 'mainframe';
  const innerPapers = s => citizen(s) || (!s.passRevoked && (s.downtownCleared || state.bag.downtownPass));
  const medicalEntry = s => citizen(s) || s.marshVault8Writ || s.vault8Access || state.bag.vault8Pass;
  const sealed = to => inner.has(to) && !inner.has(window.ACTIVE_ZONE_ID) && window.frontierExit?.gateClosed?.();
  const crossingGate = to => inner.has(to) && !inner.has(window.ACTIVE_ZONE_ID) &&
    !isNpcDead('innerGateGuard','outerCourtyard');

  function barrier(to, via) {
    const s = st(), from = window.ACTIVE_ZONE_ID;
    if (s.imprisoned) return 'Cell B is sealed. Talk to Barkus or inspect the force-field relay.';
    if(s.courtBuildings&&['processingAnnex','vcSpittoon','stacksTenements'].includes(to))return 'Walk in from the Courtyard.';
    if (to === from) return '';
    if (Z.vcDowntown?.continuous?.includes(to)) return 'Walk in from Citizen’s Walk in Downtown.';
    if (Z[to]?.five && Object.hasOwn(entries,to) && from!==entries[to])
      return 'Use the street entrance from ' + Z[entries[to]].title + '.';
    if (sealed(to)) return 'The Inner Gate has dropped. No traffic in. The road out is still open.';
    if (to === 'vcPerimeterRidge' && !s.ridgeDiscovered &&
        !(via === trail && from === 'outerCourtyard')) return 'Find the ridge trail in the Outer Courtyard first.';
    if (to === 'vcOverflowCistern' && !s.cisternDiscovered &&
        !(via === bulkhead && from === 'maintenanceTunnels')) return 'Enter the cistern through the tunnel bulkhead first.';
    if (to === 'maintenanceTunnels') {
      if (via === cellar && (s.workStreet?from==='outerCourtyard':from==='stacksTenements')) return '';
      if (via === shaft && (from === 'processingAnnex'||localSite()==='processingAnnex') && s.conduitOpened) return '';
      if (!s.tunnelsDiscovered) return 'Find a way down through the Stacks or the Annex first.';
    }
    if (to === 'processingAnnex' && !s.annexAccess && !state.bag.annexCard && !isNpcDead('keeper','processingGate') &&
        !(via === shaft && from === 'maintenanceTunnels' && s.conduitOpened)) {
      return s.workStreet?'The Annex is locked. Speak to Vance at the Courtyard counter.':'The Annex gate is locked. Speak to Vance in the Processing yard.';
    }
    if (crossingGate(to) && !innerPapers(s)) return s.passRevoked
      ? 'Your pass was revoked. Speak to Stark at the Inner Gate.'
      : 'Show Stark a valid pass or Annex papers at the Inner Gate.';
    if (to === 'vcVault8' && !medicalEntry(s) && !isNpcDead('vault8Guard','vcDowntown'))
      return 'Vault 8 requires separate medical clearance. Ask at the blast door.';
    return '';
  }

  const bannedTable = [
    ['jet', 'New Reno Jet'],
    ['mentats', 'Mentats'],
    ['buffout', 'Buffout'],
    ['whiskey', 'Brahmin Whiskey'],
    ['beer', 'Gamma Gulp Beer']
  ];
  // A live turn cannot run a dialogue, arrest or search as a side
  // effect of refusing an escape. Use the same gate predicates as travel.
  // The cooler originates INSIDE the gate. Only the existing high-Heat
  // contraband check applies on its outward trip, never the inbound curfew.
  const outboundSweep = to => to==='outerCourtyard' && window.ACTIVE_ZONE_ID==='vcDowntown' &&
    state.story.heat>=6 && !!state.bag.autoDocMeds && !isBurned('starkSearchCleared') &&
    !isNpcDead('innerGateGuard','outerCourtyard');
  const atTable = Symbol('Stark inspection');
  window.combatGateBlock2274 = to => {
    if (outboundSweep(to)) return 'Settle the checkpoint challenge after combat.';
    const denied=barrier(to);
    if (denied || !crossingGate(to)) return denied;
    const s=st();
    const search=s.heat>=6 && (state.bag.raidLedger||state.bag.notarySeal||state.bag.autoDocMeds) && !isBurned('starkSearchCleared');
    const curfew=window.isNight2274()&&!citizen(s)&&!state.bag.vault8Pass&&!s.chiefServant&&!s.curfewWarned;
    const contraband=!s.starkChemCleared&&!s.chiefServant&&!s.citizenshipPassed&&bannedTable.some(([k])=>state.bag[k]>0);
    return s.heat>=8 || search || curfew || contraband ? 'Settle the checkpoint challenge after combat.' : '';
  };

  window.checkZoneExitAccess = function checkZoneExitAccess(ex) {
    const s = st();
    if (ex.via === escort && ex.to === 'vcDowntown' && s.imprisoned) return true;
    const blocked = barrier(ex.to, ex.via);
    if (blocked) {
      audio.play('denied');
      update(blocked);
      if (!s.imprisoned && window.ACTIVE_ZONE_ID === 'outerCourtyard' && !sealed(ex.to) && crossingGate(ex.to) && !innerPapers(s))
        window.runZoneAction('outerCourtyard', 'innerGateGuard');
      return false;
    }
    if (ex.kind === 'world') {
      if (window.frontierExit) {
        window.frontierExit.road();
        return false;
      }
      audio.play('ui');
      const clockDays = s.act1Outcome === 'scandal' ? 55 : 60;
      const showRoadPreview = () => {
        const handoffLine = s.act1Outcome
          ? 'Act I complete (' + s.act1Outcome.toUpperCase() + ') — Out on the frontier road, Barnaby Fitch is waiting with a forged Death Certificate and a live ' + clockDays + '-day countdown (' + (clockDays + 12) + '-day max if delayed). You’ll need a living witness to swear your real name before Vault City’s District Registrar before time runs out—and if you let Fitch live, he’ll keep hunting you down the highway.'
          : 'Finish your Second Auction inside Vault City first — once Act I wraps up, Act II opens on the northern wasteland road with Barnaby Fitch waiting and a ticking countdown.';
        show('World Map   /   NW Nevada & Northern California (2274)', 'Leaving Vault City — Act II Preview',
          'Beyond Vault City’s southern gate lies the Northwestern Nevada and Northern California wasteland (Act II — ' + (s.act1Outcome ? clockDays : '55 or 60') + '-Day Probate & Annexation Clock on Calloway’s Northern Reclamation District claim):\n\n' +
          '• GECKO — Ghoul reactor town powering Vault City’s grid (Lenny & Dottie running the plant; Harold’s old chair sits empty).\n' +
          '• MODOC & KLAMATH — Hardscrabble farms, Toxic Caves, and trapper trails.\n' +
          '• THE DEN & NEW RENO — Bounty hunters, desperate crime families, and Van Graff plasma guns.\n' +
          '• REDDING & BROKEN HILLS — Gold-mine squeeze, NCR troop trucks, dead uranium shafts, and Marcus’s trail east.\n' +
          '• SIERRA ARMY DEPOT, VAULT 26 & NAVARRO RUINS — Pre-war killboxes and surviving Enclave ghosts.\n\n' +
          handoffLine,
          [['Return inside Vault City.', hide]]);
      };
      if (!s.act1Outcome) {
        show('South Perimeter Checkpoint   /   Active Collar Lot #09', 'Leaving Vault City — Perimeter Hold',
          'Sentry sweeps your tag (LOT #09 — ACTIVE BOND): “Back inside, 13. Live collars past the wire draw turrets and a 200-cap runaway bounty.”',
          [
            ['Step back inside the Courtyard wire.', hide],
            ['“How does a bonded servant ever get past this road?”', () => show('South Perimeter Checkpoint   /   Breaking the Leash', 'Leaving Vault City — Ways Out',
              '“Legally? Clear your Second Auction at Central Council — a Citizen travel bond, Charter proof, or Mercer’s Citizenship Exam. And don’t get cute listening to Old Sneed’s tunnel-talk or Roxy’s wire-cutters in the Stacks — Security’s got both names on a sheet, and runaways drop before the milepost.”',
              [['Step back inside the Courtyard wire.', hide], ['Survey the wasteland road ahead (Act II Notes).', showRoadPreview]])],
            ['Survey the wasteland road ahead (Act II Notes).', showRoadPreview]
          ]);
        return false;
      }
      showRoadPreview();
      return false;
    }
    const returning = ex.via!==atTable && outboundSweep(ex.to);
    if (returning || crossingGate(ex.to)) {
      const contraband = state.bag.raidLedger || state.bag.notarySeal || state.bag.autoDocMeds;
      const search = s.heat >= 6 && contraband && !isBurned('starkSearchCleared');
      const curfew = window.isNight2274() && !citizen(s) && !state.bag.vault8Pass && !s.chiefServant && !s.curfewWarned;
      // A remote map challenge takes place at Stark's actual checkpoint.
      // This keeps resisting arrest in the correct combat zone.
      if (returning) {
        const landing=Z.outerCourtyard.landingFrom?.('vcDowntown') || ex.spawn;
        if (!window.travelToZone('outerCourtyard',landing,false,atTable)) return false;
      } else if ((s.heat >= 8 || search || curfew) && window.ACTIVE_ZONE_ID !== 'outerCourtyard')
        window.travelToZone('outerCourtyard', [535,195]);
      // Heat >= 8: Detention Warrant at the Inner City gate!
      if (!returning && s.heat >= 8 && !s.imprisoned) {
        audio.play('denied');
        const wOpts = [
          ['Submit to arrest — let Stark march you to Corrections Cell B.', () =>
            jailPlayerInCorrections('Sergeant Stark serves a High-Heat Detention Warrant at the Inner Gate!')],
          ...(state.caps >= 120 ? [['Slip Sergeant Stark 120 caps to lose the warrant.', () => {
            state.caps -= 120;
            s.heat = 4;
            audio.play('capClink');
            hide();
            update('Paid 120 caps to clear Stark’s Detention Warrant (Heat dropped to 4).');
            window.travelToZone(ex.to, ex.spawn);
          }]] : []),
          ['Draw your weapon and fight your way past Stark!', () => {
            window.startHostileEncounter('outerCourtyard', 'innerGateGuard', 'Warrant fugitive resisting arrest! Weapons free!');
          }]
        ];
        speakAs('Inner City Checkpoint   /   Detention Warrant', 'Sergeant Stark', 'Vault',
          'Hold it right there, Thirteen. Your collar’s flagged on a Vault City Detention Warrant. Drop your pack and march to Corrections Cell B — or give me an excuse to draw.', wOpts);
        return false;
      }
      // Heat >= 6: Contraband Search at the Inner City gate if carrying stolen items!
      if (search) {
        audio.play('denied');
        const sOpts = [];
        if (hasSkill('sneak', 45) || hasSkill('speech', 50)) {
          sOpts.push(['Palming the contraband deep under your gear, talk Stark into waving you past.', () => {
            const r = skillRoll16(hasSkill('sneak', 45) ? 'sneak' : 'speech', -5);
            if (r.ok) {
              burn('starkSearchCleared');
              audio.play('skillOk');
              hide();
              update('You slip your contraband past Sergeant Stark’s high-Heat checkpoint sweep!');
              if (!returning) window.travelToZone(ex.to, ex.spawn);
            } else {
              window.startHostileEncounter('outerCourtyard', 'innerGateGuard', 'Vault City contraband! Drop it or die!');
            }
          }]);
        }
        sOpts.push(['Submit to the pack search (lose carried contraband, drop 1 Heat).', () => {
          const lost = [];
          for (const k of ['autoDocMeds', 'notarySeal', 'raidLedger']) {
            if (state.bag[k]) {
              lost.push(goods[k].name);
              delete state.bag[k];
              if (k === 'raidLedger') s.raidLedgerCopied = false;
              if (k === 'notarySeal') s.stampLifted = false;
              if (k === 'autoDocMeds') s.chemDilemma = 'exposed';
            }
          }
          addHeat(-1, 'Sergeant Stark confiscated: ' + lost.join(', ') + '!');
          hide();
          if (!returning) window.travelToZone(ex.to, ex.spawn);
        }]);
        sOpts.push(['“Nobody touches my pack, Stark.”', () => {
          window.startHostileEncounter('outerCourtyard', 'innerGateGuard', 'Contraband runner! Weapons free!');
        }]);
        speakAs('Inner City Checkpoint   /   Contraband Sweep', 'Sergeant Stark', 'Vault',
          'Step over to the table, Thirteen. Security’s on alert and your name’s on my watch sheet — open the pack for contraband inspection.', sOpts);
        return false;
      }
      // Authentic Fallout 2 Vault City Inner Gate Contraband Chem & Liquor Inspection
      const carriedBanned = bannedTable.filter(([k]) => (state.bag[k] || 0) > 0);
      const hasDrugs = carriedBanned.length > 0;
      if (hasDrugs && !s.starkChemCleared && !s.chiefServant && !s.citizenshipPassed) {
        audio.play('denied');
        const chemNames = carriedBanned.map(([, label]) => label).join(', ');
        const stripBanned = () => { for (const [k] of carriedBanned) delete state.bag[k]; };
        const chOpts = [];
        if (hasSkill('sneak', 45) || hasSkill('speech', 50)) {
          chOpts.push(['Conceal the ' + chemNames + ' beneath your pack lining and talk past Stark.', () => {
            const r = skillRoll16(hasSkill('sneak', 45) ? 'sneak' : 'speech', 5);
            if (r.ok) {
              s.starkChemCleared = true;
              audio.play('skillOk');
              awardXP21(35, 'slipping contraband chems/liquor past Sergeant Stark');
              hide();
              update('You smuggle your ' + chemNames + ' cleanly past Sergeant Stark’s Inner Gate sniffer!');
              window.travelToZone(ex.to, ex.spawn);
            } else {
              addHeat(2, 'Sergeant Stark catches you hiding ' + chemNames + ' (+2 Heat)!');
              stripBanned();
              hide();
              update('Stark confiscates your ' + chemNames + ' and flags your collar (+2 Heat).');
            }
          }]);
        }
        chOpts.push(['Surrender the ' + chemNames + ' to Sergeant Stark and enter Inner Downtown peacefully.', () => {
          stripBanned();
          audio.play('tick');
          hide();
          update('Surrendered ' + chemNames + ' at the Inner City gate and entered Downtown peacefully.');
          window.travelToZone(ex.to, ex.spawn);
        }]);
        if (state.caps >= 40) {
          chOpts.push(['Slip Sergeant Stark 40 caps to ignore your pack.', () => {
            state.caps -= 40;
            s.starkChemCleared = true;
            audio.play('capClink');
            hide();
            update('Paid Stark 40 caps to wave your ' + chemNames + ' through the gate.');
            window.travelToZone(ex.to, ex.spawn);
          }]);
        }
        chOpts.push(['Step back to the Outer Courtyard.', hide]);
        speakAs('Inner City Checkpoint   /   Contraband Scan', 'Sergeant Stark', 'Vault',
          'Hold it, Thirteen! Vault City zero-tolerance ordinance: my gate sniffer picked up ' + chemNames + ' in your pack! No New Reno chems and no Courtyard rotgut cross into Inner Downtown. Drop it in my bin or turn around.', chOpts);
        return false;
      }
      // Inner Downtown Night Curfew (20:00–06:00) — authentic Vault City Citizen-only evening lockdown!
      if (curfew) {
        audio.play('denied');
        const cOpts = [];
        if (s.districtLife?.acts.lateWatch && !s.districtLife.acts.lateUsed) {
          cOpts.push(['“You owe me one late crossing, Sergeant.”',()=>{
            s.districtLife.acts.lateUsed=1;
            s.curfewWarned=true;
            hide();
            window.travelToZone(ex.to,ex.spawn);
          }]);
        }
        if (hasSkill('sneak', 40) || hasSkill('speech', 45)) {
          cOpts.push(['“Emergency Vault 8 medical courier — Councilor Marsh signed off on night transit.”', () => {
            const sk = hasSkill('speech', 45) ? 'speech' : 'sneak';
            const r = skillRoll16(sk, 5);
            if (r.ok) {
              s.curfewWarned = true;
              audio.play('skillOk');
              awardXP21(35, 'clearing Sergeant Stark’s Inner Downtown night curfew');
              hide();
              update('Sergeant Stark waves you past the Inner City night curfew barrier.');
              window.travelToZone(ex.to, ex.spawn);
            } else {
              addHeat(1, 'Sergeant Stark isn’t buying your night-curfew excuse (+1 Heat).');
              hide();
            }
          }]);
        }
        if (state.caps >= 30) {
          cOpts.push(['Slip Sergeant Stark 30 caps for a quiet after-hours pass.', () => {
            state.caps -= 30;
            s.curfewWarned = true;
            audio.play('capClink');
            hide();
            update('Paid Sergeant Stark 30 caps to walk Inner Downtown after curfew.');
            window.travelToZone(ex.to, ex.spawn);
          }]);
        }
        cOpts.push(['Wait by the gate until morning (07:00) and enter legally at dawn.', () => {
          const curMin = state.clockMin % 1440;
          const target = 7 * 60;
          const deltaMin = target > curMin ? target - curMin : (1440 - curMin) + target;
          const prevDay = Math.floor(state.clockMin / 1440);
          const oldStoryDay = s.day;
          advanceClock21(deltaMin);
          if (Math.floor(state.clockMin / 1440) > prevDay) {
            s.day = Math.min(3, s.day + 1);
            onDayAdvance2274(oldStoryDay, s.day);
          }
          renderVitals(); syncSky21();
          window.refreshZoneMarkers?.();
          audio.play('skillOk');
          hide();
          update('Waited until 07:00 dawn — Inner City curfew lifts and Stark waves you into Downtown.');
          window.travelToZone(ex.to, ex.spawn);
        }]);
        cOpts.push(['Draw your weapon and rush the gate!', () => {
          window.startHostileEncounter('outerCourtyard', 'innerGateGuard', 'Curfew violation AND drawn steel?! Open fire!');
        }]);
        cOpts.push(['Stay in the Outer Courtyard for now.', hide]);
        speakAs('Inner City Checkpoint   /   Night Curfew (20:00–06:00)', 'Sergeant Stark', 'Vault',
          'Hold it, Thirteen! Curfew’s in effect — no servants or Day-Pass outsiders past the Inner Gate after eight. Wait until dawn, show a Vault 8 Escort Badge, or turn back to the Courtyard.', cOpts);
        return false;
      }
    }
    return true;
  };

  // 14. Update Steal target names & Gate Guard Vance's pocket (carries Annex Clearance Card!)
  name22 = function (id) {
    return id === 'walker21' ? 'Roxy' : id === 'keeper' ? N.keeper.name : (targets[id]?.name || id);
  };
  // 15. Objective & Real Pip-Boy 2000 Green-CRT Modal (ZERO transparent buttons, ZERO HUD additions!)
  objective = function () {
    const s = st();
    if (state.combat?.active) return ['Survive combat.', ''];
    if (s.imprisoned) return ['Cell B — speak to Barkus or inspect the relay', ''];
    if (s.act1Outcome) return [window.frontierExit ? 'Road detail · F2 at the Gate or Courtyard' : 'Act I complete — explore Vault City', ''];
    if (!s.metToma) return ['Yard detail — check on Toma under the awning', 'dose'];
    if (s.chiefServant) return ['Take your pass to the Second Auction at Central Council', ''];
    if (!state.bag.connarLedger&&!s.pellLedgerShown&&!s.gaugeSeen&&!s.returnGauge&&!s.sealDelivered) return ["Unlock Connar's Locker beside the fence", 'cache'];
    if (!s.returnGauge && s.gaugeSeen && !s.annexArmoryOpen) return ['Check the rinse line at the Courtyard clinic',''];
    if (s.returnGauge&&!state.bag.wrench&&!s.conduitOpened&&!s.toolIssued) return ['Search by the Stacks cellar barrel',''];
    if (!s.returnGauge && !s.annexArmoryOpen && !s.annexAccess && !state.bag.annexCard) return ['Trace the two chalk marks at the storm grate', 'pump'];
    if (!s.annexAccess && !state.bag.annexCard && !isNpcDead('keeper','processingGate')) return ['Gain access to Servant Processing Annex', 'keeper'];
    if (s.returnGauge && s.conduitOpened && !s.annexArmoryOpen && !s.returnPaid && !state.annexStock && state.room)
      return ['Check the intake console for a work release', 'console'];
    if (!s.raidLedgerCopied && !s.conduitOpened) return ['Copy Raid Ledger or unseal Conduit in Annex', 'hatch'];
    return ['Clear the Inner City Gate & face the Second Auction at Central Council', 'cook'];
  };

  openPipBoy21 = function (tab = pipTab21) {
    if (!ready || gate18) return;
    pipTab21 = tab;
    startAudio(); audio.play('ui');
    const s = st();
    const clk = formatClock21();
    const timeStr = typeof clk === 'object' ? clk.time : String(clk);
    const dateStr = 'DAY ' + s.day + ' · 2274';
    const martaDead = isNpcDead('cook', 'processingGate');
    const pellDead = isNpcDead('fitter', 'processingGate');
    const kessDead = isNpcDead('walker21', 'processingGate');
    const clerkDead=isNpcDead('clerk','processingGate');
    const dellaLost=isNpcDead('prisonerJora','vcDowntown');
    const evidence = s.murderClues;
    const leads = [!evidence.doorLog && 'Pass #04 · reader at Valerie’s bench in Maintenance',
      !evidence.knife && 'Knife · Curtis at the Spittoon',
      !evidence.autopsy && 'Wound · Troy, Vault 8 Medical'].filter(Boolean);
    const proofCount = findings(s);
    const floor = [];
    if (s.patronCharterFound) floor.push('Challenge the resale under Article IV.');
    if (!s.chiefServant && !isNpcDead('deputyRook','vcDowntown') &&
        (s.rookBriefed || s.raidLedgerCopied || willingWitness(s))) floor.push('Call the NCR witness.');
    const quests = [
      { title: 'Three Days — Morning Roll Call', done: s.audited, failed:clerkDead&&!s.audited,
        note:s.audited?'Checked in.':clerkDead?'The clerk is dead. You’re still slated for auction.':s.workStreet?'Check in with Clerk Lindner in the Processing yard.':'Check in with Clerk Lindner by the gate terminal.' },
      ...(state.bag.connarLedger || s.returnGauge ? [{ title: 'The dry return', done: !!(s.returnPaid || s.annexArmoryOpen),
        note: s.returnPaid === 'ration' ? 'The wash crew gets hot water in place of the parcel.'
          : s.returnPaid==='clerkPay' ? 'The freight desk bought the parcel.'
          : s.returnPaid==='hold' && !s.runnerVouches ? 'The runner is looking for me at the clinic.'
          : s.returnPaid === 'clinic' || s.runnerVouches ? 'The clinic courier listed you for a delivery at the Inner Gate.' : s.annexArmoryOpen ? 'The evidence locker is open.'
          : s.conduitOpened&&s.returnGauge ? 'File the water detail at the Annex console.'
          : s.gaugeSeen&&!s.returnGauge ? 'Trace the rinse line at the Courtyard Auto-Doc.'
          : s.returnGauge ? 'Tell Vance about the clinic drain. Sneed’s wrench is near the Stacks cellar.'
          : 'The binding bears two marks like those on the yard grate.' }] : []),
      { title: "Connar's Ledger", done: !!state.bag.connarLedger || !!s.chiefServant, failed: !!s.chiefServant, note: s.chiefServant ? 'Sold Connar’s Ledger to Clerk Lindner.' : state.bag.connarLedger ? 'I found the ledger in Connar’s locker.' : s.metToma && !s.tomaDead ? 'Toma spoke of a locker near the fence.' : 'Connar’s locker is by the fence.' },
      ...(s.starkSpoken || s.passRevoked || s.imprisoned ? [{
        title:'Inner Gate',done:!!innerPapers(s)&&!s.imprisoned,
        note:s.imprisoned?'Cell B. Barkus or the relay can process me in four hours for free. Property goes to the armory.':
          innerPapers(s)?'Use the north crossing at Stark’s post. Vault 8 checks separate credentials.':
          s.passRevoked?'Revoked. Stark needs a new seal. The Field Post has a press.':
          'Show Stark Annex papers, a courier entry or a stamped pass.'}]:[]),
      ...(!s.act1Outcome && floor.length ? [{title:'Lot #09 · Options on the floor',done:false,
        note:floor.join(' ')+' Central Council. Ask Swanson early or wait for the summons on day three at 18:00.'}]:[]),
      ...(!s.chiefServant && (s.metRook || s.raidLedgerDelivered || s.rookBriefed) ? [{
        title:'The NCR Commission',done:!!s.rookBriefed,failed:isNpcDead('deputyRook','vcDowntown'),
        note:isNpcDead('deputyRook','vcDowntown')?'Castellano is dead.':s.rookBriefed?'Castellano recorded my evidence.':
          state.correctionsStock?.raidLedger?'My copy is in Corrections property.':
          willingWitness(s)?'Take the Modoc account to Castellano in Downtown.':
          state.bag.raidLedger?'Show the Acquisition dates to Castellano, by the Estate Registry.':
          'Castellano needs a witness or the raid schedules from Processing.'}]:[]),
      ...(s.askedHollis&&!s.chemDilemma?[{title:'Fever ward',done:false,note:'Ask Lin in the Courtyard about fever supplies. Hollis works at Downtown Permits.'}]:[]),
      ...(s.metMarta || s.martaLedgerShown || s.raidLedgerCopied || s.stampLifted || s.rookBriefed || s.solidarity.ledger ? [
        { title: 'The Ledger — Raid Schedules & Notary Seal', done: !!((s.raidLedgerCopied || s.raidLedgerDelivered) && (s.stampLifted || s.sealDelivered)), failed: !!((martaDead && isNpcDead('tessaStacks','stacksTenements') && !s.sealDelivered) || s.chiefServant), note: s.raidLedgerDelivered && s.sealDelivered ? 'The petition and the raid dates are in circulation.' : martaDead ? 'Marta is dead. Check the fire for another scribe.' : s.chiefServant ? 'Burned after informing on the Stacks.' : 'Marta Kowalski wants proof of Acquisition raids and a Vault City Notary Seal.' }
      ] : []),
      ...(s.metPell || s.pellLedgerShown || s.conduitOpened || s.toolIssued || s.manifoldStatus || s.solidarity.gate ? [
        { title: 'The Gate — Gecko Conduit', done: !!(s.conduitOpened && s.manifoldStatus === 'mapped'), failed: !!(pellDead && !s.districtLife?.acts?.singleFile || s.chiefServant || s.manifoldStatus === 'sabotaged'), note: s.districtLife?.acts?.singleFile ? 'The drain is open. There’s nobody to guide us through.' : s.manifoldStatus === 'sabotaged' ? 'Blown after rigging the Gecko manifold for Roxy.' : pellDead ? 'Old Sneed is dead.' : 'Old Sneed mentioned a service conduit running toward Gecko.' }
      ] : []),
      ...(s.kessIntroDone || s.bellRelayReported || s.manifoldStatus || s.solidarity.bell ? [
        { title: 'The Bell — Floodlight Blackout', done: s.manifoldStatus === 'sabotaged', failed: !!(kessDead && !s.districtLife?.acts?.threeKnocks || s.chiefServant || s.manifoldStatus === 'mapped' || s.manifoldStatus === 'tapped'), note: s.districtLife?.acts?.threeKnocks ? 'We called off the rush. The wire stays up.' : (s.manifoldStatus === 'mapped' || s.manifoldStatus === 'tapped') ? 'Locked out after configuring the Gecko manifold for another cell.' : kessDead ? 'Roxy is dead.' : 'Roxy wants the Gecko power relay rigged to kill Vault City’s floodlights.' }
      ] : []),
      ...(s.chemDilemma && s.chemDilemma !== 'none' ? [{ title: 'Diverted Auto-Doc Meds (Dr. Hollis)', done: ['delivered','trial','dispenser'].includes(s.chemDilemma), failed: s.chemDilemma === 'exposed' || s.chemDilemma === 'blackmailed', note: s.chemDilemma==='trial' ? 'Troy authorized six trial cases.' : s.chemDilemma==='dispenser' ? 'I loaded the Courtyard dispensary.' : s.chemDilemma === 'delivered' ? (medicalEntry(s)?'Lin got the medicine. Medical access confirmed.':'Lin got the medicine. Report back to Hollis at Permits.') : s.chemDilemma === 'smuggled' ? 'Deliver Dr. Hollis’s Auto-Doc Medpack past Stark to Dr. Lin in the Outer Courtyard.' : s.chemDilemma === 'exposed' ? 'Turned Dr. Hollis in to Vault City Security.' : 'Extorted Dr. Hollis — clinic left empty-handed.' }] : []),
      ...(s.tailOutcome ? [{ title: 'Perimeter Radscorpion Venom Tail', done: true, note: s.tailOutcome === 'followers' ? 'Given to Dr. Lin for Stacks antivenom.' : s.tailOutcome === 'bram' ? 'Sold to Bram for caps and ammo.' : 'Turned in to Vault City Security.' }] : []),
      ...(s.registryKnown || s.patronCharterFound || s.metMarsh ? [{ title: "The Late Patron's Papers", done: !!s.patronCharterFound, note: s.patronCharterFound?'Calloway’s charter is in hand.':(isJammed('drawer09')?'Latch jammed. The weave scanner or Annex card still works. ':'')+'Drawer 09 is inside the Commission building. Use the separate Estate Registry kiosk.' }] : []),
      ...(s.vault8Access || s.vault8ComputerHacked || s.vault8ImplantDone ? [{ title: 'Vault 8 — Medical & Central Mainframe', done: !!(s.vault8ComputerHacked || s.vault8ImplantDone), note: s.vault8ComputerHacked ? 'Rewrote Lot #09 directly inside Vault 8’s Central Computer!' : 'Inside Vault 8: visit Dr. Troy’s Auto-Doc or slice into the Central Mainframe.' }] : []),
      ...(s.metValerie ? [{ title: "Valerie's Maintenance Center", done: Object.values(s.weaponMods || {}).some(Boolean), note: 'Vic’s daughter Valerie tunes 10mm Pistols, Hunting Rifles, and Combat Shotguns.' }] : []),
      ...(s.connarLastStandLooted || s.cisternCleared || s.bexCisternAlly ? [{ title: "Connar's 2268 Last Stand (Overflow Cistern)", done: !!s.connarLastStandLooted, note: s.tapeOnly ? 'The heavy supplies went under. I can play Connar’s voice for the three cell leaders.' : s.connarLastStandLooted ? 'Recovered Connar’s Final Holodisk & Guns and Bullets from the Cistern.' : 'Clear the 3-Radscorpion brood past the southwest Maintenance Tunnel bulkhead.' }] : []),
      ...(s.metHalden || s.haleOutcome || s.relaySilenced || state.bag.enclaveHolodisk ? [{ title: 'Relay 04 — Ghosts of Navarro', done: !!(s.relaySilenced || s.bosRecognized || s.rookGotEnclaveDisk || s.haleOutcome === 'corvusSold'), note: s.districtLife?.acts.redact ? 'Torrence has the frequencies. I kept the names.' : s.districtLife?.acts.squelch ? 'The reel is sealed inside the bunker.' : s.relaySilenced ? 'I stopped the call for relief at Relay 04.' : s.bosRecognized ? 'Delivered Relay 04 Patrol Log to Knight Torrence (Brotherhood).' : 'Brotherhood Knight Torrence and Enclave Corporal McAllister hold a tense standoff on the Northern Perimeter Ridge.' }] : []),
      ...(s.joraFreed || s.dornResolved ? [{ title: 'The Bounty on Della (The Spittoon)', done: !!s.dornResolved, failed: s.dornResolved === 'soldJora'||dellaLost, note: dellaLost?'Della died after leaving Cell B. Her cousins will need to know.':s.dornResolved === 'withdrawn' ? 'Butch walked away from the warrant. Della can come out now.' : s.dornResolved === 'duel' ? 'Defeated Den bounty hunter Butch in The Spittoon.' : s.dornResolved === 'tricked' ? 'Talked Den bounty hunter Butch off Della’s trail.' : s.dornResolved === 'joraHidden' ? 'Hid Della underground via Old Sneed’s tunnel.' : s.dornResolved === 'soldJora' ? 'Sold Della back to the Den.' : 'Den bounty hunter Butch is asking after Della inside The Spittoon.' }] : []),
      ...(s.murderStage > 0 ? [{ title: "Murder on Citizen's Walk (Probate Clerk Guthrie)", done: s.murderStage >= 2, note: s.murderOutcome === 'exposed' ? 'Exposed Councilor Halvorsen’s murder of Guthrie to Councilor Marsh!' : s.murderOutcome === 'blackmailed' ? s.districtLife?.acts.wardPardon ? 'I bought Hollis a reprieve with my silence.' : 'Blackmailed Councilor Halvorsen over Guthrie’s death.' : s.murderOutcome==='pouch' ? 'I kept the case out of open session. The Commission has my statement.' : s.murderOutcome === 'framedHollis' ? 'Framed Dr. Hollis for Guthrie’s murder.' : proofCount+'/3 confirmed. '+(proofCount>=2?'Take the case to Marsh or confront Halvorsen. ':'')+leads.join('. ') }] : []),
      ...(s.citizenshipAttempted || s.citizenshipPassed ? [{ title: 'Vault City Citizenship Test (Proconsul Mercer)', done: !!s.citizenshipPassed, failed: !!s.citizenshipAttempted && !s.citizenshipPassed, note: s.citizenshipPassed ? 'Passed Proconsul Mercer’s exam 100%! Vault 8 clearance & Council floor leverage unlocked.' : 'Failed the one-shot Citizenship Exam on Central Council Plaza.' }] : []),
      ...(s.waterChipsFound ? [{ title: 'Vault 8 Storage Crate #409 (Misrouted Water Chips)', done: true, note: 'Uncovered 420 pre-war Vault 13 Water Chips accidentally shipped to Vault 8 in 2077.' }] : []),
      ...(s.bountyScorp || s.bountyWaybill || s.bountyCistern || s.waybillFound ? [{ title: 'Outer Courtyard Bounty Board', done: !!(s.bountyScorp && s.bountyWaybill && s.bountyCistern), note: 'Contracts claimed: ' + [s.bountyScorp, s.bountyWaybill, s.bountyCistern].filter(Boolean).length + '/3 (Perimeter Scorpion, Redding Waybill, Overflow Cistern).' }] : []),
      ...(s.pitRank > 0 ? [{ title: 'The Spittoon Night Fighting Pit', done: s.pitRank >= 3, note: s.pitRank >= 3 ? 'Courtyard Pit Champion — defeated “Iron-Jaw” Garrick bare-handed!' : 'Back-alley bare-knuckle rank: Tier ' + s.pitRank + '/3 (20:00–06:00).' }] : []),
      ...(s.heat >= 4 || s.loyaltyTestDone ? [{ title: 'The Loyalty Test', done: !!s.loyaltyTestDone, note: 'Acquisition Inspector Krell is sweeping the Outer Courtyard.' }] : []),
      ...life.journal(),
      { title: 'Lot #09 — The Second Auction', done: !!s.act1Outcome, failed: s.act1Outcome === 'indentured', note: 'Central Council convenes ' + daysLeftText() + '.' }
    ];
    const papers = ['bondReceipt', 'connarKey', 'connarLedger', 'connarHolotape', 'raidLedger', 'annexCard', 'notarySeal', 'tunnelMap', 'downtownPass', 'skeevBadPass', 'patronCharter', 'citizenshipHash', 'waterChipRelic', 'reddingWaybill', 'autoDocMeds', 'cellKey', 'vault8Pass', 'enclaveFragment', 'enclaveHolodisk', 'probateBadge']
      .filter(k => state.bag[k]).map(k => goods[k].name);
    let crtHtml = '';
    if (tab === 'status') {
      const pName = (state.profile?.name || 'Thirteen').trim();
      const pAge = Number.isInteger(state.profile?.age) ? state.profile.age : 25;
      const pLv = state.profile?.level || 1;
      const pTraits = (state.traits || []).map(id => TRAITS21.find(t => t.id === id)?.name || id);
      const streetStatus = (s.vcLockdown || s.vcWantedMurder || s.heat >= 8 || ['outlaw', 'gate', 'bell', 'indentured'].includes(s.act1Outcome))
        ? 'Wanted'
        : s.act1Outcome
          ? 'Marked Dead (Act II Day 1)'
          : (s.heat >= 4 || s.passRevoked)
            ? 'Flagged'
            : 'Clean';
      const legalStanding = s.act1Outcome
        ? ('Bond resolved (' + s.act1Outcome.toUpperCase() + ')')
        : s.citizenshipPassed
          ? 'Provisional First-Tier Citizen (Mercer Exam passed — awaiting Lot #09 session)'
          : s.chiefServant
            ? 'Chief Servant Nominee (Inner City Pass granted; Stacks alienated)'
            : 'Bonded Servant — Lot #09 (City property under Section 9 · Re-auction ' + daysLeftText() + ')';
      const leashZones = s.act1Outcome
        ? 'Perimeter cleared — Vault City & northern frontier road'
        : s.citizenshipPassed || state.bag.vault8Pass
          ? 'Outer Ring, Inner Downtown & Vault 8 Level 1 (South Highway barred until Lot #09 closes)'
          : innerPapers(s)
            ? 'Yard, Stacks, Outer Courtyard & Inner Downtown (20:00 curfew; South Highway barred to active collars)'
            : 'Outer Ring only (Yard, Stacks & Courtyard errands; Inner Gate needs Day Pass; South Highway barred by turrets & 200-cap runaway bounty)';
      crtHtml = '<h4>Act I — Vault City Status</h4>' +
        quests.map(q =>
          '<div class="pip21-quest ' + (q.done ? 'done21' : '') + '"><strong>' + (q.failed ? '✗ ' : q.done ? '✓ ' : '• ') + q.title + '</strong><span>' + q.note + '</span></div>'
        ).join('') +
        '<div class="pip21-archive"><b>File &amp; Standing (' + dateStr + ' · ' + (window.isNight2274() ? 'NIGHT SHIFT' : 'DAY SHIFT') + ')</b>' +
        'Subject: ' + pName + ' (Age ' + pAge + ' · Level ' + pLv + (pTraits.length ? ' · ' + pTraits.join(', ') : '') + ')<br>' +
        'Legal Status: ' + legalStanding + '<br>' +
        'Permitted Zones: ' + leashZones + '<br>' +
        'Origin: ' + originLabel(s.origin) + '<br>' +
        'Garment: ' + (suitExposed() ? 'Exposed Vault 13 Jumpsuit (high Citizen scrutiny, low Stacks trust)' : 'Covered (' + outfit() + ')') + '<br>' +
        'Papers &amp; Keys: ' + (papers.length ? papers.join(' · ') : 'None') + '<br>' +
        'Street Status: ' + streetStatus + ' · Vault City Heat: ' + s.heat + '/10 · Ledger: ' + s.solidarity.ledger + ' · Gate: ' + s.solidarity.gate + ' · Bell: ' + s.solidarity.bell + '<br>' +
        'Karma: ' + (typeof karmaTitle2274 === 'function' ? karmaTitle2274(s.karma || 0) : 'Wanderer') + ' (' + ((s.karma || 0) >= 0 ? '+' : '') + (s.karma || 0) + ') · Perks: ' + ((() => {
          const list = typeof formatPerksList2274 === 'function' ? formatPerksList2274(state) : (state.perks || []).map(pid => window.PERKS2274?.find(x => x.id === pid)?.name || pid);
          return list.length ? list.join(', ') : 'None';
        })()) + '<br>' +
        'Standing — VC: ' + repTier2274(s.rep?.vaultCity) + ' · Stacks: ' + repTier2274(s.rep?.stacks) + ' · NCR: ' + repTier2274(s.rep?.ncr) + ' · Followers: ' + repTier2274(s.rep?.followers) + ' · BoS: ' + repTier2274(s.rep?.bos) +
        (s.rep?.caravan||s.caravanMet ? ' · Caravans: ' + repTier2274(s.rep?.caravan) : '') +
        ((() => {
          const cs = typeof activeChemSummary2274 === 'function' ? activeChemSummary2274() : { active: [], addicted: [] };
          let out = '';
          if (cs.active.length) out += '<br>Active Chems: ' + cs.active.join(', ');
          if (cs.addicted.length) out += '<br>Addicted: ' + cs.addicted.join(', ') + ' (see Dr. Lin or Dr. Troy)';
          return out;
        })()) +
        (state.companion && !state.companion.dead ? '<br>Active Companion: ' + state.companion.name + ' (' + state.companion.hp + '/' + state.companion.maxHP + ' HP) <button type="button" data-compctl="1" style="margin-left:6px;padding:2px 8px">Combat Control</button><button type="button" data-comptrade="1" style="margin-left:5px;padding:2px 8px">Trade Gear</button>' : '') +
        (window.frontierExit?.wagon&&(state.companion||s.marchOrder?.length) ? ' <button type="button" data-wagon="1">Make camp</button>' : '') +
        (s.chiefServant ? '<br>Standing: CHIEF SERVANT INFORMANT' : '') +
        (s.passRevoked ? '<br>Alert: INNER CITY PASS REVOKED' : '') +
        (s.act1Outcome ? '<br>Act I Outcome: ' + s.act1Outcome.toUpperCase() : '') +
        '</div>';
    } else if (tab === 'map') {
      const zNow = window.ACTIVE_ZONE_ID || 'processingGate';
      const zones = [
        ['processingGate', 'Processing & Stacks Gate'],
        ['outerCourtyard', 'Outer Courtyard'],
        ['vcSpittoon', 'The Spittoon (Courtyard Bar)'],
        ['vcPerimeterRidge', 'Perimeter Ridge & Relay 04'],
        ['stacksTenements', 'The Stacks Tenements'],
        ['maintenanceTunnels', 'Vault 8 Maintenance Tunnels'],
        ['vcOverflowCistern', 'North Overflow Cistern'],
        ['processingAnnex', 'Servant Processing Annex'],
        ['vcDowntown', 'Inner Downtown · Corrections & Maintenance'],
        ['vcMaintenance', 'Maintenance Center (Valerie)'],
        ['vcVault8', 'Vault 8 — Level 1 Medical'],
        ['vcCouncil', 'Central Council Plaza'],
        ['vcCouncilChamber', 'Central Council Chamber']
      ];
      crtHtml = '<h4>Vault City — Automaps (2274)</h4>' +
        '<div class="pip21-restgrid">' +
        zones.filter(([id]) => !barrier(id) && !(id==='vcCouncilChamber' && Z.vcCouncil?.gallery && zNow!==id) && !(Z[id].five && id==='vcCouncilChamber' &&
            !s.day3Summoned && !s.act1Outcome && !s.visitedCity?.[id])).map(([id, lbl]) =>
          '<button type="button" data-travel="' + id + '">' + (zNow === id ? '▶ ' : '') + lbl + '</button>'
        ).join('') +
        '</div>' +
        '<div class="pip21-archive" style="margin-top:10px"><b>Regional Travel Notes</b>' +
        '• Green Exit Grids connect Vault City districts on foot.<br>' +
        '• Red/Brown Exit Grids at the outer arch gate lead to the NW Nevada &amp; Northern California World Map.<br>' +
        (s.imprisoned ? '• Cell B is sealed. Speak to Barkus or inspect the force-field relay.' :
          '• Stark checks passes at the Inner Gate. Bring Annex papers or a stamped pass. Vault 8 requires separate clearance.<br>' +
          (!s.tunnelsDiscovered ? '• Uncharted service shafts are off detail. Look for a way down on foot.' : '• Your tunnel route is off the books.')) +
        '</div>';
    } else if (tab === 'rest') {
      const restGate = typeof canRest21 === 'function' ? canRest21() : { ok: !inBattle(), why: 'Cannot rest in combat.' };
      const enVal = typeof effectiveStat2274 === 'function' ? effectiveStat2274('endurance') : (state.profile?.endurance ?? 5);
      const healRate = typeof healingRate2274 === 'function' ? healingRate2274(state) : Math.max(1, Math.floor(enVal / 3));
      crtHtml = '<h4>Alarm Clock &amp; Rest</h4>' +
        '<p class="pip21-log">Healing Rate: ' + healRate + ' HP / 3h (EN ' + enVal + ').' + (state.poison ? ' Poison severity: ' + state.poison + '.' : '') +
        ((state.rads || 0) > 0 ? ' Radiation: ' + state.rads + ' rem.' : '') +
        (state.companion && !state.companion.dead && !state.companion.downed ? ' Party rests together.' : '') + '</p>' +
        (!restGate.ok ? '<p class="pip21-log" style="color:#ff7e5e">! ' + restGate.why + '</p>' : '') +
        '<div class="pip21-restgrid">' +
        '<button type="button" data-rest="1"' + (restGate.ok ? '' : ' disabled') + '>Rest 1 hour</button>' +
        '<button type="button" data-rest="4"' + (restGate.ok ? '' : ' disabled') + '>Rest 4 hours</button>' +
        '<button type="button" data-rest="night"' + (restGate.ok ? '' : ' disabled') + '>Wait until nightfall (21:00)</button>' +
        '<button type="button" data-rest="morning"' + (restGate.ok ? '' : ' disabled') + '>Wait until morning (07:00)</button>' +
        '<button type="button" data-rest="0"' + (restGate.ok ? '' : ' disabled') + '>Rest until healed</button>' +
        '</div>';
    } else {
      const readableDocs = ['bondReceipt', 'connarLedger', 'connarHolotape', 'raidLedger', 'patronCharter', 'citizenshipHash', 'waterChipRelic', 'reddingWaybill', 'enclaveFragment', 'enclaveHolodisk', 'probateBadge']
        .filter(k => state.bag[k] && goods[k]?.transcript)
        .map(k => '<div class="pip21-archive"><b>' + goods[k].name + '</b><span style="white-space:pre-line;display:block;margin-top:4px">' + goods[k].transcript + '</span></div>')
        .join('');
      crtHtml = '<h4>Vault City Archives &amp; Documents</h4>' +
        (s.courtScraps?.bread?'<div class="pip21-archive"><b>Stall shelf · chalk account</b>One loaf sold, one spoiled. Same again tomorrow. Underneath in a smaller hand — If it’s spoiled how come you make me wrap it?</div>':'') +
        (s.courtScraps?.mug?'<div class="pip21-archive"><b>Spittoon · old clipping, 2241</b>Would the gentleman who borrowed the tin cup kindly bring it back. Only one left with a handle. — Cassidy</div>':'') +
        (s.courtScraps?.hem?'<div class="pip21-archive"><b>Stacks · letter in a locker</b>Ma, the clinic put down two hours off my bond for washing sheets. Processing took three for missing roll call. Tell the little one I still like the job.</div>':'') +
        readableDocs +
        '<div class="pip21-archive"><b>Vault City Servant Rules (Section 9)</b>Vault City never uses the word “slavery,” but under Section 9 bonded servants are legally city property. Three tiers divide town: First-Tier Citizens inside Vault 8, free Courtyard outsiders/traders tolerated outside the Inner Wall, and bonded servants kept unchained inside the outer wire to run laundry and water errands. Missing roll call draws Heat; crossing the Inner Gate requires a stamped Day Pass (20:00 curfew); stepping onto the South Highway with a live collar triggers automated turrets and a 200-cap runaway bounty.</div>' +
        '<div class="pip21-archive"><b>Connar’s Failed Rebellion (2268)</b>Three Stacks factions — The Ledger (petitions), The Gate (tunnels), and The Bell (sabotage) — fractured when Security raided the perimeter fence. Only Connar’s locker ledger survived.</div>';
    }
    const tabsHtml = [['status', 'STATUS'], ['map', 'AUTOMAPS'], ['rest', 'REST'], ['archives', 'ARCHIVES']]
      .map(([id, label]) => '<button type="button" class="' + (tab === id ? 'on' : '') + '" data-ptab="' + id + '">' + label + '</button>').join('');
    const shellHtml = '<div class="pip21-shell">' +
      '<div class="pip21-side">' +
      '<div class="pip21-clock"><div class="date21">' + dateStr + '</div><div class="time21">' + timeStr + '</div><div class="hp21">HP ' + state.hp + '/' + state.maxHP + '</div></div>' +
      '<div class="pip21-tabs">' + tabsHtml + '</div>' +
      '</div>' +
      '<div class="pip21-crt">' + crtHtml + '</div>' +
      '</div>';
    show('Pip-Boy 2000   /   ' + timeStr + ' · ' + dateStr, 'Servants of the Gate', '', [['Close.', hide]], shellHtml, 'pip21');
    pane.querySelectorAll('[data-ptab]').forEach(b => b.onclick = () => openPipBoy21(b.dataset.ptab));
    pane.querySelectorAll('[data-wagon]').forEach(b=>b.onclick=()=>window.frontierExit.wagon());
    pane.querySelectorAll('[data-compctl]').forEach(b => b.onclick = () => openCompanionControl2274(() => openPipBoy21('status')));
    pane.querySelectorAll('[data-comptrade]').forEach(b => b.onclick = () => openAllyTrade2274(() => openPipBoy21('status')));
    pane.querySelectorAll('[data-travel]').forEach(b => b.onclick = () => {
      if (inBattle()) return warn('Finish combat before traveling.');
      const dest = b.dataset.travel;
      hide();
      if (!Object.hasOwn(Z,dest) || dest === window.ACTIVE_ZONE_ID) return;
      if (window.ACTIVE_ZONE_ID === 'processingAnnex' && s.annexLoudBreak && !s.vanceConfrontedLoud &&
          !isNpcDead('keeper','processingGate') && dest !== 'maintenanceTunnels') return crossDoor(false);
      window.travelToZone(dest);
    });
    pane.querySelectorAll('[data-rest]').forEach(b => b.onclick = () => {
      const restGate = typeof canRest21 === 'function' ? canRest21() : { ok: !inBattle(), why: 'Cannot rest in combat.' };
      if (!restGate.ok) { audio.play('denied'); return warn(restGate.why); }
      const enVal = typeof effectiveStat2274 === 'function' ? effectiveStat2274('endurance') : (state.profile?.endurance ?? 5);
      const healRate = typeof healingRate2274 === 'function' ? healingRate2274(state) : Math.max(1, Math.floor(enVal / 3));
      const code = b.dataset.rest;
      const curMin = state.clockMin % 1440;
      let deltaMin = 60;
      if (code === 'night') {
        const target = 21 * 60;
        deltaMin = target > curMin ? target - curMin : (1440 - curMin) + target;
      } else if (code === 'morning') {
        const target = 7 * 60;
        deltaMin = target > curMin ? target - curMin : (1440 - curMin) + target;
      } else {
        const raw = Number(code);
        const needCycles = Math.max(1, Math.ceil((state.maxHP - state.hp) / healRate));
        const hrs = raw > 0 ? raw : Math.min(24, needCycles * 3);
        deltaMin = hrs * 60;
      }
      const hrs = Math.max(1, Math.round(deltaMin / 60));
      const prevDay = Math.floor(state.clockMin / 1440);
      const oldStoryDay = st().day;
      advanceClock21(deltaMin);
      const crossedDay = Math.floor(state.clockMin / 1440) > prevDay;
      if (crossedDay) {
        st().day = Math.min(3, st().day + 1);
        onDayAdvance2274(oldStoryDay, st().day);
      }
      if (crossedDay || hrs >= 6) {
        state.firstAidUses = 3;
        state.doctorUses = 2;
      }
      let poisonDmg = 0;
      if (state.poison > 0) {
        const ticks = Math.min(state.poison, Math.max(1, Math.floor(deltaMin / 30)));
        for (let i = 0; i < ticks; i++) {
          const dmg = Math.min(Math.max(0, state.hp - 1), Math.max(1, Math.ceil(state.poison / 2)));
          state.poison = Math.max(0, state.poison - 1);
          if (dmg > 0) { state.hp -= dmg; poisonDmg += dmg; }
        }
      }
      if (typeof tickChems2274 === 'function') tickChems2274();
      // Authentic Fallout 2 Healing Rate: healRate HP per 3 hours rested (minimum 1 HP if resting <3h is 0, matching core.js:3094)
      const restGain = Math.floor((deltaMin / 180) * healRate);
      const healed = Math.min(state.maxHP - state.hp, restGain);
      state.hp += healed;
      const party = typeof allCompanions2274 === 'function' ? allCompanions2274(state) : (state.companion ? [state.companion] : []);
      for (const cp of party) {
        if (cp && !cp.dead && !cp.downed && cp.hp < cp.maxHP && restGain > 0) {
          cp.hp = Math.min(cp.maxHP, cp.hp + restGain);
        }
      }
      renderVitals(); syncSky21();
      window.refreshZoneMarkers?.();
      if (typeof renderScene16 === 'function') renderScene16();
      audio.play('skillOk');
      const clkNow = formatClock21();
      update('Rested ' + hrs + 'h.' + (healed ? ' Recovered ' + healed + ' HP.' : '') + (poisonDmg ? ' Suffered ' + poisonDmg + ' poison dmg.' : '') + ' Clock: ' + (clkNow.time || clkNow) + ' (' + (window.isNight2274() ? 'Night shift' : 'Day shift') + ', Day ' + st().day + ' of 3).');
      if (checkDay3Summons2274()) return;
      openPipBoy21('rest');
    });
  };

  // 15b. Zone-aware Servants of the Gate ambient barks (zero leftover Pump Station lines!)
  tickFloats16 = function (dt) {
    if (!dt) return;
    floats16 = floats16.filter(fl => (fl.age += dt) < fl.span &&
      (fl.kind !== 'bark' || (!fl.who.dead && (!fl.who.zoneId || fl.who.zoneId === window.ACTIVE_ZONE_ID))));
    if (!ready || state.room || inBattle() || modal.open || state.ending || reduced || gate18) {
      if (state.room || inBattle() || modal.open || state.ending) window.stopTalkingHeadBark2274?.();
      return;
    }
    const shift = window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.mapper?.workday;
    if (shift) {
      if (window.ACTIVE_ZONE_ID === 'vcCouncil' && (st().vcLockdown || st().plazaCalled && !st().act1Outcome)) return;
      // Keep the classic float queue. Suppress speech through a closed roof
      // and never start a second voice on top of a warning or a reply.
      shift.talk(dt, player, floats16.some(fl => fl.kind === 'bark'),
        (who, line) => spawnFloat16(who, line, 'bark'));
      return;
    }
    nextBark16 -= dt;
    if (nextBark16 > 0) return;
    const s = state.story;
    nextBark16 = (['outerCourtyard', 'vcDowntown', 'vcCouncil', 'stacksTenements', 'vcSpittoon'].includes(window.ACTIVE_ZONE_ID) ? 5.5 : 10) + Math.random() * 4.5;
    const zId = window.ACTIVE_ZONE_ID || 'processingGate';
    let pool = [];
    if (zId === 'processingGate') {
      const aliveGate = id => !isNpcDead(id, 'processingGate') && !state.npcCombat?.[npcKey('processingGate', id)]?.hostile;
      pool = [
        ...(aliveGate('cook') ? [[crew[0], 'Keep the petitions off the curb.']] : []),
        ...(aliveGate('fitter') ? [[crew[1], 'Watch the grate at nightfall.']] : []),
        ...(aliveGate('clerk') ? [[crew[2], state.story?.audited ? 'Lot #09: UNVERIFIED… auction ' + daysLeftText() + '.' : 'Lot #09 — report for morning roll call!']] : []),
        ...(!state.story.workStreet && aliveGate('keeper') ? [[npc, state.story?.audited ? 'Keep your collar plate visible.' : 'Lindner’s waiting on your roll call, 13.']] : []),
        ...(typeof walker19 === 'object' && state.companion?.id !== 'kess' && aliveGate('walker21') ? [[walker19, 'Guards double-shifted the gate.']] : []),
        ...(foeAlive() ? [[state.combat.foe, '*Hiss*']] : [])
      ];
    } else {
      const actors = window.SERVANTS_ZONES?.[zId]?.zoneActors || [];
      const linesById = {
        courtyardTrader: window.isNight2274() ? 'Quiet shift — Field Post clerks knocked off at twenty hundred.' : 'Fresh gecko steaks and brass wire!',
        followersMedic: 'Fever’s climbing in the Stacks — bring clean meds if you find them.',
        inspectorKrell: 'Enclave salvage sweep — collar plates ready!',
        innerGateGuard: 'Day Passes ready for inspection.',
        tessaStacks: 'Names on paper beat clubs in the dark.',
        ricoStacks: 'Water detail. Watch your step.',
        vexStacks: isNpcDead('scrapRat',zId)&&isNpcDead('ragRat',zId)
          ? 'Finally. I can leave a sack out overnight.' : 'Watch your ankles by the old tires.',
        joraStacks: 'Good to breathe free air again.',
        tomaStacks: 'You pulled me back from the grave, Thirteen.',
        tunnelRunner: 'Gecko conduit pressure holding steady.',
        tunnelLurker: 'My alcove, my salvage. Keep walking.',
        deputyRook: 'Sixty days to the annexation vote…',
        permitClerk: 'Keep clear of the Auto-Doc crates…',
        vault8Guard: 'Citizens only past the Vault 8 seal.',
        councilorMarsh: 'Orderly reform, or none at all.',
        councilGuard: 'Central Council is in session.',
        auctionClerk: 'Lot #09 — please approach the lectern.',
        chamberMarsh: 'Stand steady under the skylight.',
        chamberCorvus: 'Section 9 shall not be diluted.',
        chamberRook: 'NCR Commission is recording every word.',
        curtisBar: 'Glass is clean as it’s getting. Drink up.',
        cassVisitor: 'Long road south to Redding…',
        redGambler: 'Bone dice roll hot tonight!',
        oldSkeev: 'Psst… need a quiet pass, friend?',
        valerieMech: 'Don’t touch my calibrated wrenches!',
        drTroy: 'Auto-Doc sterilizer pressure nominal…',
        citizenPhyllis: 'So tidy down here in Vault 8.',
        dornBounty: 'Two hundred caps from the Den says Della’s still close…',
        bexCistern: ['cisternScorp1','cisternScorp2','cisternScorp3'].every(sid => isNpcDead(sid, 'vcOverflowCistern'))
          ? 'Cistern’s clear — grab what Connar left.' : 'Watch those iron grates — scorpions strike fast.',
        haldenBos: s.relaySilenced || s.haleOutcome
          ? 'Ridge is quiet now. Keep your head down.' : 'Relay 04 carrier still pulsing… stay behind the sandbags.',
        haleEnclave: s.haleOutcome === 'talked'
          ? '*Low static hum.* Leave an old soldier to the shade.' : '*KZZT* …Navarro, come in… awaiting recall…'
      };
      for (const a of actors) {
        if (a.hiddenWhen && a.hiddenWhen()) continue;
        if (a.showWhen && !a.showWhen()) continue;
        if (isNpcDead(a.id, zId) || state.npcCombat?.[npcKey(zId, a.id)]?.hostile) continue;
        if (!a.buildingId) {
          if (a.ambientRole) {
            const cLines = ambientCrowdLines(a.ambientRole, zId);
            if (cLines?.length) pool.push([a, cLines[Math.floor(Math.random() * cLines.length)]]);
          } else if (linesById[a.id]) {
            pool.push([a, linesById[a.id]]);
          }
        }
      }
    }
    if (!pool.length) return;
    const [who, line] = pool[Math.floor(Math.random() * pool.length)];
    if (who) {
      spawnFloat16(who, line, 'bark');
      if (zId === 'vcCouncilChamber' && who.id === 'chamberCorvus' && line === 'Section 9 shall not be diluted.') {
        window.playTalkingHeadBark2274?.('halvorsen');
      }
    }
  };

  // 16. Custom Opening Log Message on restart() & initial boot state
  const origRestart = restart;
  restart = function (options) {
    origRestart(options);
    if (typeof syncCompanionMarker2274 === 'function') syncCompanionMarker2274();
    state.history = [];
    update('Lot #09: bonded servant on yard errand detail. 3 days until re-auction.');
    update(Z.outerCourtyard.workStart
      ? 'Read Bond Plate in INV. Toma’s under the wash awning; Lindner’s at Intake.'
      : 'Read Bond Plate in INV. Toma’s under the awning; Lindner’s taking roll call.');
  };

  state = newLoadout();
  resetField();
  initCombat();
  positionFoe();
};
