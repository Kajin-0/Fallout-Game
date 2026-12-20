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

  // 1. Register new Papers & Access items into `goods` and `weights16` + enhance icon() for custom SVG documents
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
    if (goods[id]?.art) return '<span class="lootArt gearArt" aria-hidden="true" style="--art:var(--item-'+id+')"></span>';
    if (goods[id]?.iconSvg) {
      return '<span class="lootArt paper37" aria-hidden="true">' + goods[id].iconSvg + '</span>';
    }
    return origIcon(id);
  };

  // Inject minimal CSS strictly inside Inventory / Loot item wells for crisp paper icons (ZERO HUD changes)
  const paperStyle = document.createElement('style');
  paperStyle.textContent = `
  .lootArt.gearArt{display:block;aspect-ratio:1.62;background:var(--art) center/contain no-repeat!important}
  #deck.hud16 #slot.pistol18 #slotart .lootArt.gearArt{width:100%;height:100%;max-height:100%;aspect-ratio:auto}
  #deck.hud16 #slot.spear #ammoBar32{display:none}
  #deck.hud16 #slot.pistol18.newGear #itemname{font-size:1.18cqw}
  .lootArt.paper37{display:grid;place-items:center;background:none!important}.lootArt.paper37 svg{width:82%;height:82%;filter:drop-shadow(1px 2px 2px #000b)}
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
      cook: 'Marta Voss',
      fitter: 'Old Pell',
      clerk: 'Clerk Halvorsen',
      walker21: 'Kess',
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

  // 3. Story state & authentic Fallout 2 hidden skill/stat gating helpers
  function st() {
    if (!state.story) state.story = structuredClone(window.SERVANTS_START_LOADOUT.story);
    return state.story;
  }
  function suitExposed() {
    return playerSkin() === 'Vault';
  }
  function hasSkill(id, minVal) {
    return skillVal16(id) >= minVal;
  }
  function hasStat(code, minVal) {
    const map = { ST: 'strength', PE: 'perception', EN: 'endurance', CH: 'charisma', IN: 'intelligence', AG: 'agility', LK: 'luck' };
    const key = map[code] || code.toLowerCase();
    try {
      const sp = CharacterStats.open(state).special;
      if (Array.isArray(sp)) {
        const row = sp.find(s => s.code === code || s.id === key);
        if (row && typeof row.value === 'number') return row.value >= minVal;
      } else if (sp && typeof sp[key] === 'number') {
        return sp[key] >= minVal;
      }
    } catch {}
    return (state?.profile?.[key] ?? 5) >= minVal;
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
  }
  function originLabel(code) {
    return {
      unverified: 'UNVERIFIED',
      voluntary: 'Left Vault 13 voluntarily; bond seized on the road',
      raided: 'Taken in a Vault City acquisition raid',
      slaver: 'Bought off a Den slaver chain',
      outsideBorn: 'Born outside to Vault 13 exiles',
      expelled: 'Expelled from Vault 13',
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
    if (typeof window.setWorldSize === 'function') window.setWorldSize(z.width, z.height);
    rebuildZoneCells();
    const portrait = field.clientWidth < field.clientHeight;
    const start = nearest(...(portrait ? z.portraitStart : z.start));
    player = { x: start.x, y: start.y, cell: start, dir: 1, row: 1, moving: false, running: false, phase: 0, step: -1 };
    setArea(false);
    const plate = $('#plate');
    if (plate) { plate.src = z.plate; plate.alt = z.title; }
    const enemyEl = $('#enemy');
    if (enemyEl) enemyEl.hidden = false;
    for (const [id, t] of Object.entries(targets)) {
      if (t.marker) { t.marker.hidden = false; t.marker.style.display = ''; }
    }
    crew.forEach(resetWorker);
    resetWalker19();
    route = []; particles = []; floats16 = []; plan = null; pointer = null;
    pan = portrait ? (836 - (start.x + npc.x) / 2) * sceneScale : 0;
    setSize(window._userScaleOverride || z.actorSize || 148);
    hint('');
    syncDose20();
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
    if (window.ACTIVE_ZONE_ID !== 'processingGate' || inBattle() || !hasHostile() || state.hp <= 0 || state.ending || modal.open) return false;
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
  crossDoor = function (room) {
    if (typeof window.travelToZone === 'function') {
      window.travelToZone(room ? 'processingAnnex' : 'processingGate',
        room ? Z.processingAnnex.start : Z.processingGate.targets.hatch.anchor);
      update(room
        ? 'You slip inside the Servant Processing Annex. The Intake Terminal hums on the left; a hazard floor grate marks the sealed conduit on the right.'
        : 'Back in the Servant Processing yard. The Stacks tarps snap in the dry wind.');
      return;
    }
    return origCrossDoor(room);
  };

  // 5. Classic Fallout 2 Dialogue UI helper (consistent human portraits only — never mismatched power armor!)
  function speakAs(eyebrow, name, portraitSkin, lines, choices) {
    show(eyebrow, name, '', choices,
      '<div class="talkrow"><div class="radio"><canvas id="speaker" width="400" height="440"></canvas></div><p>“' + lines + '”</p></div>', 'dialogue');
    const pSkin = ['Vault', 'Vest', 'Skirt'].includes(portraitSkin) ? portraitSkin : 'Vest';
    speakerPortrait(pSkin);
  }

  // 6. Origin Question Sub-Dialog (sets hidden `origin` flag cleanly)
  function askOriginDialog(askerName, portraitSkin, opener, onDone) {
    const pick = (code, reply) => {
      st().origin = code;
      audio.play('skillOk');
      update('Origin recorded: ' + originLabel(code) + '.');
      onDone(code, reply);
    };
    speakAs('Origin   /   UNVERIFIED File', askerName, portraitSkin, opener, [
      ['“I walked out on my own. Bad road, worse luck.”', () => pick('voluntary', 'Walked out voluntarily? Citizens won’t believe a word of it — Marta might.')],
      ['“Acquisition patrol hit our camp before dawn.”', () => pick('raided', 'Another raid off the books. Old Pell will want to hear that.')],
      ['“Slavers hauled me east from the Den and sold the paper.”', () => pick('slaver', 'Den collars always end up stamped neat in Vault City.')],
      ['“Born outside. My parents kept the suit.”', () => pick('outsideBorn', 'Hand-me-down blue. Still makes the guards twitch.')],
      ['“I don’t remember. Just woke up in processing.”', () => pick('dontRemember', 'Doesn’t matter what they wrote down. You’re still breathing.')]
    ]);
  }

  // 7. Dying Servant Toma (Stacks Alcove — `dose` hotspot)
  function talkToma() {
    const s = st();
    if (s.metToma) {
      return show('Stacks Alcove', 'Toma', 'Toma lies still beneath the canvas awning. You already took Connar’s brass key and his spare Stimpak.', [['Step back.', hide]]);
    }
    const finishToma = (extraLine) => {
      s.metToma = true;
      state.tookDose = true;
      state.bag.connarKey = 1;
      state.bag.shot = (state.bag.shot || 0) + 1;
      syncDose20();
      audio.play('pickup');
      awardXP21(35, "receiving Connar's key from Toma");
      speakAs('The Stacks   /   Dying Servant', 'Toma', 'Vest',
        (extraLine ? extraLine + ' ' : '') + 'Take this brass key… Connar’s locker, right beside the fence. His ledger’s still inside — Marta Voss, Old Pell, Kess. Three cells pretending to be one. And take my Stimpak. Don’t let the auction clerk finish what the patrol started.',
        [['“I won’t waste it.” (Take Connar’s Key & Stimpak)', () => { hide(); update('Received Connar’s Locker Key and a Stimpak. Unlock Connar’s Locker beside the fence.'); }]]
      );
    };
    if (s.origin === 'unverified') {
      askOriginDialog('Toma', 'Vest',
        'Hey… Thirteen… crouch down before Vance looks over here. Patrol worked me over near the fence, and I’m not making roll call. Your intake file just says Vault 13 — UNVERIFIED. How does someone in a Vault 13 suit end up tagged for a Vault City auction?',
        (_, reply) => finishToma(reply));
    } else {
      finishToma('Hey… Thirteen… crouch down before Vance looks over here. Patrol worked me over near the fence, and I’m not making roll call.');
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
    if (goods[id]?.kind === 'Papers') {
      startAudio(); audio.play('ui');
      return show('Papers   /   Vault City', goods[id].name, goods[id].description, [['Put away.', hide]]);
    }
    if (id === 'connarKey') {
      hide();
      if (window.ACTIVE_ZONE_ID === 'processingGate') return go('cache');
      return show('Access   /   Vault City', goods[id].name, goods[id].description + ' Return to the Servant Processing Gate yard to unlock Connar’s Locker.', [['Put away.', hide]]);
    }
    if (id === 'annexCard') {
      hide();
      if (window.ACTIVE_ZONE_ID === 'processingGate') return go('hatch');
      return show('Access   /   Vault City', goods[id].name, goods[id].description + ' Use this at the VC 08 blast doors in the Servant Processing yard.', [['Put away.', hide]]);
    }
    if (id === 'wrench') {
      hide();
      if (window.ACTIVE_ZONE_ID === 'processingAnnex') return go('pump');
      if (window.ACTIVE_ZONE_ID === 'maintenanceTunnels') return window.runZoneAction('maintenanceTunnels', 'geckoManifold');
      return show('Tool   /   Wrench', 'Heavy Wrench', 'A heavy steel spanner from Connar’s Locker. Ideal for unbolting the Gecko Conduit floor grate inside the Processing Annex or working valves in the Maintenance Tunnels.', [['Put away.', hide]]);
    }
    return origUseItem(id);
  };

  // 8. Connar's Locker (`cache` hotspot)
  inspectCache = function () {
    const s = st();
    if (!s.lockerUnlocked) {
      if (state.bag.connarKey) {
        s.lockerUnlocked = true;
        audio.play('skillOk');
        awardXP21(25, "unlocking Connar's locker");
        update('Connar’s brass key turns smoothly in the rusted lock.');
      } else {
        const opts = [];
        if (hasSkill('lockpick', 20)) {
          opts.push(['Try picking the rusted brass padlock.', () => {
            const r = skillRoll16('lockpick', 10);
            if (r.ok) {
              s.lockerUnlocked = true;
              audio.play('skillOk');
              awardXP21(25, "picking Connar's locker");
              hide();
              openCacheLoot();
            } else {
              audio.play('denied');
              update('You fail to pick the rusted padlock. Check on Toma beneath the shack awning for the key.');
              show('Stacks Alcove', "Connar's Locker",
                'Your tension wire slips inside the rusted brass padlock. Check on Toma beneath the left shack awning — he may still have the key.',
                [['Try again.', () => inspectCache()], ['Step back.', hide]]);
            }
          }]);
        }
        opts.push(['Leave it locked.', hide]);
        return show('Stacks Alcove', "Connar's Locker",
          'A dented grey locker chained beside the razor-wire fence. A scarred brass padlock holds the doors shut.', opts);
      }
    }
    openCacheLoot();
  };

  function openCacheLoot() {
    state.searched = true;
    if (!state.cacheBag) state.cacheBag = structuredClone(window.SERVANTS_START_LOADOUT.cacheBag);
    if (!st().stacksStocked) {
      for (const [id, n] of Object.entries(window.SERVANTS_STORES.stacks)) {
        state.cacheBag[id] = (state.cacheBag[id] || 0) + n;
      }
      st().stacksStocked = true;
    }
    loot22('cache', "Connar's Locker", state.cacheBag);
  }

  // 9. Gate Guard Vance (`keeper`) — authentic Fallout 2 hidden skill-gated choices, zero brackets, never softlocks!
  talk = function () {
    const s = st();
    const exposed = suitExposed();
    const foeDead = state.combat?.foe && state.combat.foe.hp <= 0;
    const intro = s.annexAccess || state.bag.annexCard
      ? 'Your Annex clearance is logged, 13. Keep your business inside quick and stay clear of the Citizen files.'
      : exposed
        ? 'Hold it, 13. Your collar plate says UNVERIFIED — auction pending in three days. Wearing vault blue near the Annex gate makes the Council nervous. State your business.'
        : 'Stop at the yellow line. Servant work pass and collar plate — let’s see them. Covering your issue suit doesn’t erase your file.';
    const choices = [];
    if (!s.annexAccess && !state.bag.annexCard) {
      // Combat path: clearing the Perimeter Radscorpion earns Vance's respect & Annex access!
      if (foeDead) {
        choices.push([
          '“Took care of that Radscorpion by the east fence. How about Annex clearance for the trouble?”',
          () => {
            s.annexAccess = true;
            state.bag.annexCard = 1;
            s.vanceScorpReward = true;
            audio.play('skillOk');
            awardXP21(55, 'clearing the perimeter Radscorpion for Gate Guard Vance');
            speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
              'Saved me filing a hazard requisition with Halvorsen. Fine — take a temporary Annex card. Five minutes inside, and don’t touch the Citizen files.',
              [['Take Annex Clearance Card.', () => { hide(); update('Vance rewards you with an Annex Clearance Card for clearing the Perimeter Radscorpion.'); }]]);
          }
        ]);
      }
      // Hidden Speech/CH check (adapts cleanly whether Vault 13 blue is exposed OR covered by jacket!)
      if (hasSkill('speech', 35) || hasStat('CH', 6)) {
        choices.push([
          exposed
            ? '“Utility maintenance detail — Vault 8 conduit inspection. Let me through.”'
            : '“Clerk Halvorsen sent me to pull an intake file inside the Annex. Open up.”',
          () => {
            const r = skillRoll16('speech', 25);
            if (r.ok) {
              s.annexAccess = true;
              state.bag.annexCard = 1;
              audio.play('skillOk');
              awardXP21(50, 'bluffing past Gate Guard Vance');
              speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
                exposed
                  ? 'Hmph. Looks like standard utility cut to me… fine. Take this temporary Annex card and don’t touch the Citizen files.'
                  : 'Halvorsen’s always dumping his errands on servants. Fine — take a temporary Annex card and make it quick.',
                [['Take Annex Clearance Card.', () => { hide(); update('Received Annex Clearance Card. You can now enter the Servant Processing Gate.'); }]]);
            } else {
              addHeat(1, 'Gate Guard Vance doesn’t buy your story.');
              speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
                exposed
                  ? 'Nice try, 13. Vault 8 techs don’t wear collar plates. Back behind the yellow line before I log an incident.'
                  : 'Halvorsen didn’t radio any errand over my line. Back behind the yellow stripe, servant.',
                [['Step back.', hide]]);
            }
          }
        ]);
      }
      // Hidden Barter/Caps check — fair odds with 25 caps!
      if (state.caps >= 25 && (hasSkill('barter', 20) || hasStat('IN', 6))) {
        choices.push([
          '“Twenty-five caps says the Annex latch stayed open for five minutes.”',
          () => {
            const r = skillRoll16('barter', 35);
            if (r.ok) {
              state.caps -= 25;
              s.annexAccess = true;
              state.bag.annexCard = 1;
              audio.play('capClink');
              awardXP21(40, 'bribing Gate Guard Vance');
              speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
                'Five minutes inside. If Clerk Halvorsen catches you near the raid files, I never saw you.',
                [['Pocket the Annex card.', () => { hide(); update('Paid 25 caps for an Annex Clearance Card.'); }]]);
            } else {
              addHeat(1, 'Gate Guard Vance refuses the bribe.');
              speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
                'Trying to bribe Vault City Security? Keep walking, servant.', [['Back off.', hide]]);
            }
          }
        ]);
      }
      if (!foeDead) {
        choices.push([
          '“What’s that scorpion doing by the east fence?”',
          () => speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
            'Perimeter pest crept under the wire. Unless it crosses the yellow line, it’s servant detail — not mine. Clear it out for me and I might even loosen the gate latch.',
            [['Understood.', hide]])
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
            speakAs('Vault City Patrol', 'Gate Guard Vance', 'Vault',
              'Good work. Here’s twenty-five caps out of petty hazard funds — saves me the paperwork.',
              [['Pocket 25 caps.', () => { hide(); update('Gate Guard Vance paid you 25 caps for clearing the east fence.'); }]]);
          }
        ]);
      }
      choices.push(['“Just passing through to the Annex.”', () => { hide(); update('Vance nods toward the VC 08 blast doors.'); }]);
    }
    choices.push(['“Never mind.”', hide]);
    speakAs('Vault City Patrol   /   Checkpoint', 'Gate Guard Vance', 'Vault', intro, choices);
  };

  // 10. Crew Dialogues: Marta Voss (`cook`), Old Pell (`fitter`), Clerk Halvorsen (`clerk`)
  shiftTalk = function (id) {
    const s = st();
    const exposed = suitExposed();

    if (id === 'clerk') {
      if (!s.audited) {
        s.audited = true;
        awardXP21(25, 'completing intake roll call');
      }
      const line = s.raidLedgerCopied
        ? 'Subject 13? Someone queried the Annex intake terminal off-shift. If Security finds irregular printouts on your person before Day 3, your auction lot will be transferred straight to Corrections.'
        : exposed
          ? 'Ah — Subject 13. Emergency Labor Statute, Section 9. Manner of Acquisition: UNVERIFIED. Your late patron’s estate reverted cleanly. Re-auction in three days. And please do not alter your vault-precedence garment; damaging vault property carries penalties.'
          : 'Subject 13? You’ve covered your vault-precedence jumpsuit. Technically an infraction under Code 4B, though I have sixty files ahead of yours. Your re-auction stands at three days.';
      const choices = [];
      if (s.origin === 'unverified') {
        choices.push(['“My file says UNVERIFIED. Let me tell you how I got here.”', () => {
          askOriginDialog('Clerk Halvorsen', 'Vault',
            'Very well, Subject 13 — for the informal record only. How do you claim you arrived in Vault City territory wearing a Vault 13 jumpsuit?',
            (_, reply) => {
              speakAs('Acquisition Office', 'Clerk Halvorsen', 'Vault',
                reply + ' Fascinating — and completely undocumented. Without a notarized Vault 8 witness, the box stays UNVERIFIED.',
                [['“We’ll see about paperwork.”', hide]]);
            });
        }]);
      }
      choices.push(['“Who’s bidding on Lot #09 at Central Council?”', () => {
        speakAs('Acquisition Office', 'Clerk Halvorsen', 'Vault',
          'Councilor Adeline Marsh filed an estate inquiry — she was friendly with your late patron, though the First Citizen’s hardliners want you reassigned to outer maintenance. And NCR’s Deputy Commissioner Rook has been snooping around Downtown demanding census records.',
          [['“Back.”', () => shiftTalk('clerk')], ['“Good to know.”', hide]]);
      }]);
      choices.push(['“How does a servant get past the Inner City checkpoint?”', () => {
        speakAs('Acquisition Office', 'Clerk Halvorsen', 'Vault',
          'Sergeant Stark enforces the Outer Courtyard gate strictly. Only Citizens, Annex-cleared staff, or bearers of an officially embossed Courtyard Day Pass may enter Inner Downtown or Central Council.',
          [['“Back.”', () => shiftTalk('clerk')], ['“Understood.”', hide]]);
      }]);
      // Hidden Science / High-IN dialogue line (authentic Fallout 2 gating)
      if (hasSkill('science', 20) || hasStat('IN', 6)) {
        choices.push([
          '“Your Annex terminal logs outside-village acquisitions, doesn’t it?”',
          () => {
            const r = skillRoll16('science', 20);
            if (r.ok) {
              audio.play('skillOk');
              speakAs('Acquisition Office', 'Clerk Halvorsen', 'Vault',
                'Strictly internal labor replenishment metrics! Only cleared staff inside the Processing Annex may query the Acquisition Intake Terminal — and the physical hardcopies stay locked in the olive filing cabinet beside it.',
                [['“Good to know.”', hide]]);
            } else {
              addHeat(1, 'Clerk Halvorsen frowns and marks your collar number.');
              speakAs('Acquisition Office', 'Clerk Halvorsen', 'Vault',
                'That is Citizen-restricted administrative terminology. Mind your station, servant.', [['Back off.', hide]]);
            }
          }
        ]);
      }
      choices.push(['“I’ll check back before the auction.”', hide]);
      return speakAs('Acquisition Office   /   Vault City', 'Clerk Halvorsen', 'Vault', line, choices);
    }

    if (id === 'cook') {
      // Marta Voss — The Ledger (strict one-time delivery guards — ZERO infinite XP/Solidarity loop!)
      if (state.bag.raidLedger && !s.raidLedgerDelivered) {
        s.raidLedgerDelivered = true;
        addSolidarity('ledger', 2);
        s.cellChosen = s.cellChosen || 'ledger';
        awardXP21(100, 'delivering the Acquisition Raid Ledger to Marta Voss');
        return speakAs('The Ledger   /   Marta Voss', 'Marta Voss', 'Skirt',
          'You actually copied the raid ledgers… dates, village names, bond numbers. If Deputy Commissioner Rook sees this before the annexation vote, the Council can’t hide behind “unverified labor” anymore. Take word to Tessa inside The Stacks — and if you can lift the brass Notary Seal from the Courtyard Field Post, our petition will look bulletproof.',
          [['“Then let’s make sure the ink holds.”', () => { hide(); update('Delivered the Raid Ledger to Marta Voss! Speak with Deputy Commissioner Rook in Inner Downtown or lift the Notary Seal in the Outer Courtyard.'); }]]);
      }
      if (s.raidLedgerDelivered) {
        const frictionNote = s.manifoldStatus === 'sabotaged'
          ? ' Word reached me you rigged Gecko’s floodlight relay for Kess. If The Bell burns the Courtyard gate, the NCR brings rifles instead of treaties — think twice before you pull that switch.'
          : s.rookBriefed
            ? ' I hear you briefed Deputy Commissioner Rook. Smart leverage — just remember the NCR wants Vault City’s autodocs first and servant rights second.'
            : '';
        const sealNote = (s.sealDelivered
          ? 'With both the Raid Ledger and the brass Notary Seal, our petition is ready for the Central Council floor. Meet Deputy Commissioner Rook in Downtown or Councilor Marsh inside Central Council Chamber when you’re ready for Lot #09.'
          : state.bag.notarySeal
            ? 'You lifted the Courtyard Field Post Notary Seal? Hand it over right now — Tessa and I will stamp every page of the master petition!'
            : 'Tessa is copying your Raid Ledger pages inside The Stacks. Head south into the Outer Courtyard and lift the brass Notary Seal from Clerk Taggart’s Field Post — he clocks off after 20:00 if you’d rather work in the dark.') + frictionNote;
        const followChoices = [];
        if (state.bag.notarySeal && !s.sealDelivered) {
          followChoices.push(['Hand over the Vault City Notary Seal.', () => {
            s.sealDelivered = true;
            addSolidarity('ledger', 2);
            audio.play('skillOk');
            awardXP21(100, 'delivering the Vault City Notary Seal to Marta Voss');
            hide();
            update('Marta Voss stamps the master servant petition! You can now confront the Second Auction inside Central Council Chamber.');
          }]);
        }
        followChoices.push(['“How do we beat the Council legally?”', () => speakAs('The Ledger   /   Marta Voss', 'Marta Voss', 'Skirt',
          'Take your copies south to the Outer Courtyard, clear Sergeant Stark into Inner Downtown, and brief NCR Deputy Commissioner Rook — and check the Vault 8 Estate Registry Kiosk for your late patron Citizen Arden’s files before stepping inside Central Council Chamber.',
          [['“Back.”', () => shiftTalk('cook')]])]);
        followChoices.push(['“I’ll stay in touch.”', hide]);
        return speakAs('The Ledger   /   Marta Voss', 'Marta Voss', 'Skirt', sealNote, followChoices);
      }

      const originNod = s.origin === 'voluntary'
        ? 'Walking out of Vault 13 on your own and getting slapped with a Section 9 bond anyway — that proves Vault City doesn’t care about law, only labor. '
        : s.origin === 'outsideBorn'
          ? 'Born outside in hand-me-down vault blue — the Council hates admitting people like you exist. '
          : '';
      const frictionEarly = s.manifoldStatus === 'sabotaged'
        ? ' And don’t think I didn’t hear you rigged Gecko’s floodlights for Kess. Violence hands the hardliners an excuse to lock the Stacks down.'
        : '';
      const greeting = originNod + (s.martaLedgerShown
        ? 'You’ve got Connar’s Ledger — now we need the Acquisition Raid Ledger off the Intake Terminal inside the Servant Processing Annex. Have you found a way past Gate Guard Vance yet?'
        : exposed
          ? 'You’ve got nerve walking near the Stacks wearing their blue, 13. Folks here look at a vault jumpsuit and see the people who hold their papers. Unless you’ve got something more useful than Citizen colors, keep moving.'
          : 'Smart move covering the vault blue — people in the Stacks breathe easier when they don’t see Citizen colors coming down the alley. What do you want?') + frictionEarly;
      const choices = [];
      if (state.bag.connarLedger && !s.martaLedgerShown) {
        choices.push(['Show Connar’s Ledger. “Toma sent me. Your name’s on the first page.”', () => {
          s.martaLedgerShown = true; addSolidarity('ledger', 1);
          audio.play('skillOk');
          speakAs('The Ledger   /   Marta Voss', 'Marta Voss', 'Skirt',
            'Connar’s book… I thought the Guard burned it. Listen closely: Connar failed because we fought three different wars. If we want legal personhood before the NCR arrives, we need proof of the village raids. Get inside the Servant Processing Annex and copy the Acquisition Raid Ledger off the Intake Terminal.',
            [['“I’ll get the raid ledger.”', () => { hide(); update('Quest updated: Copy the Acquisition Raid Ledger inside the Servant Processing Annex.'); }]]);
        }]);
      } else if (s.martaLedgerShown) {
        choices.push(['“What else can I do for The Ledger right now?”', () => speakAs('The Ledger   /   Marta Voss', 'Marta Voss', 'Skirt',
          'Two things: get into the Servant Processing Annex behind Vance and copy the Acquisition Raid Ledger, and walk south into the Outer Courtyard to lift Vault City’s brass Notary Seal from Clerk Taggart’s Field Post. Tessa is waiting inside The Stacks west of here.',
          [['“Got it.”', hide]])]);
      } else {
        choices.push(['“I’m three days from re-auction. Who runs the Stacks?”', () => {
          speakAs('The Ledger   /   Marta Voss', 'Marta Voss', 'Skirt',
            'Nobody “runs” the Stacks. If you’re looking for a lifeline, check on poor Toma slumped beneath the shack awning before the heat takes him — and maybe throw a jacket over that blue.',
            [['“I’ll check on Toma.”', hide]]);
        }]);
      }
      choices.push(['“Tell me about Old Pell and Kess.”', () => speakAs('The Ledger   /   Marta Voss', 'Marta Voss', 'Skirt',
        'Old Pell wants to smuggle families out through the old Gecko service tunnels. Kess wants to cut Vault City’s power and burn the guard barracks. Both have nerve — neither thinks about what happens the morning after.',
        [['“Back.”', () => shiftTalk('cook')], ['“Understood.”', hide]])]);
      choices.push(['“Just passing through.”', hide]);
      return speakAs('The Ledger   /   The Stacks', 'Marta Voss', 'Skirt', greeting, choices);
    }

    if (id === 'fitter') {
      // Old Pell — The Gate (strict one-time report guard — ZERO infinite XP/Solidarity loop!)
      if (s.conduitOpened && !s.conduitReported) {
        s.conduitReported = true;
        addSolidarity('gate', 2);
        s.cellChosen = s.cellChosen || 'gate';
        awardXP21(100, 'opening the Gecko maintenance conduit for Old Pell');
        return speakAs('The Gate   /   Old Pell', 'Old Pell', 'Vest',
          'You broke the seal on the Annex conduit hatch? Bless your steady hands. That shaft joins right up with Rico’s cellar trapdoor inside The Stacks and runs straight toward Gecko’s cooling towers. Drop down into the Maintenance Tunnels and check the Gecko manifold pressure for Bex.',
          [['“I’ll inspect the Gecko conduit below.”', () => { hide(); update('Old Pell’s tunnel route is open! Descend via the Processing Annex grate or Rico’s cellar in The Stacks.'); }]]);
      }
      const pellFriction = s.manifoldStatus === 'sabotaged'
        ? ' Watch yourself, though — Kess’s blackout shorts the same conduit my families crawl through. Blow the floodlights and we lose the quiet route.'
        : s.heat >= 4
          ? ' Patrols doubled in the Courtyard over some “Enclave salvage” scare — keep your eyes open south of the fence.'
          : '';
      const pellNight = window.isNight2274()
        ? ' Good hour to work — Clerk Taggart clocks off at the Courtyard Field Post after 20:00, and Vance’s shadow falls right across the Processing Gate keypad.'
        : '';
      if (s.conduitReported) {
        return speakAs('The Gate   /   Old Pell', 'Old Pell', 'Vest',
          (s.manifoldStatus === 'mapped'
            ? 'Bex sent word you oiled the bypass culvert valve. Inside the Central Council Chamber, look for the striped rear Maintenance Escape Hatch — when Lot #09 opens, our tunnel line is ready.'
            : 'The Annex hatch is unbolted and Rico is watching our cellar trapdoor in The Stacks. Head down into the Maintenance Tunnels and check the Gecko manifold whenever you’re ready.') + pellFriction + pellNight,
          [
            ...(state.bag.tunnelMap ? [['“I found Connar’s Chalk Tunnel Map down below.”', () => speakAs('The Gate   /   Old Pell', 'Old Pell', 'Vest',
              'Hang onto that canvas map — it shows every clean bypass riser clear past the outer turrets, right up under the rear hatch inside Central Council Chamber.',
              [['“Good to know.”', hide]])]] : []),
            ['“Keep the line quiet.”', hide]
          ]);
      }

      const originHook = s.origin === 'raided'
        ? 'Heard an acquisition patrol dragged you in off the flats. That makes two of us who know what Vault City’s “civilization” looks like at 3 AM. '
        : s.origin === 'slaver'
          ? 'Bought off a Den slaver chain — half the families we move through the conduit started behind the same collar. '
          : s.origin === 'dontRemember'
            ? 'Doesn’t matter what’s missing from your memory, kid — only where your boots carry you past the wall. '
            : '';
      const suitNote = (s.pellLedgerShown
        ? 'The floor hatch inside the Servant Processing Annex connects straight to the Gecko conduit — grab the wrench from Connar’s Locker to unbolt it, or head west into The Stacks and drop down Rico’s cellar trapdoor.'
        : exposed
          ? 'That blue 13 sticks out like a flare, though — guards love scanning it.'
          : 'Good thinking hiding the blue under wasteland leather.') + pellFriction + pellNight;
      const choices = [];
      if (state.bag.connarLedger && !s.pellLedgerShown) {
        choices.push(['“Connar’s Ledger shows a tunnel under the Annex grate.”', () => {
          s.pellLedgerShown = true; addSolidarity('gate', 1);
          audio.play('skillOk');
          speakAs('The Gate   /   Old Pell', 'Old Pell', 'Vest',
            'You found Connar’s map. That storm grate in the road is welded shut, but inside the Servant Processing Annex there’s an unguarded maintenance floor hatch tied to the Gecko conduit. Unbolt it — or slip west into The Stacks and ask Rico about our cellar trapdoor.',
            [['“I’ll check the conduit hatch.”', () => { hide(); update('Quest updated: Unseal the Gecko Conduit Hatch inside the Servant Processing Annex.'); }]]);
        }]);
      }
      choices.push(['“How do people get past Gate Guard Vance?”', () => {
        speakAs('The Gate   /   Old Pell', 'Old Pell', 'Vest',
          'Four ways: talk past him like you belong on intake detail, grease his palm with twenty-five caps, clear out that stray Radscorpion by the east fence so he owes you one, or lift his Annex card while he’s glaring at the Stacks.',
          [['“Thanks, Pell.”', hide]]);
      }]);
      choices.push(['“Stay low.”', hide]);
      return speakAs('The Gate   /   The Stacks', 'Old Pell', 'Vest', originHook + suitNote, choices);
    }
  };

  // 11. Wandering NPC Kess (`walker21` — The Bell)
  talkWalker21 = function () {
    if (!ready || inBattle() || state.room) return;
    startAudio(); audio.play('talk');
    const s = st();
    const exposed = suitExposed();
    const foeDead = state.combat?.foe && state.combat.foe.hp <= 0;
    if (s.manifoldStatus === 'sabotaged' && !s.bellRelayReported) {
      s.bellRelayReported = true;
      addSolidarity('bell', 2);
      s.cellChosen = s.cellChosen || 'bell';
      awardXP21(100, 'rigging the Gecko floodlight relay for Kess');
      return speakAs('The Bell   /   Kess', 'Kess', 'Skirt',
        'You rigged the Gecko conduit relay? Now we’re talking. The second you give the signal at Central Council, Vault City’s floodlights die, the perimeter turrets go blind, and The Bell tears the gate wide open.',
        [['“Be ready for the signal.”', () => { hide(); update('The Bell blackout uprising is primed for the Second Auction at Central Council.'); }]]);
    }
    const kessOrigin = (s.origin === 'raided' || s.origin === 'slaver')
      ? 'They dragged you off the road and stamped a lot number on your neck — still think polite petitions fix that? '
      : '';
    const kessFriction = s.rookBriefed
      ? ' Hear you’ve been trading paperwork with NCR’s Deputy Rook too. Swap Vault City blue for a bear flag — same cage, cleaner ink.'
      : '';
    const kessNight = window.isNight2274()
      ? ' Night shift’s thinner at the Processing Gate — best hour to slip a lockpick past Vance.'
      : '';
    const line = kessOrigin + (s.bellRelayReported
      ? 'The relay’s rigged and Vex has the fuses staged in The Stacks. Step inside Central Council Chamber and hit the emerald floodlight relay console whenever you’re ready to burn Lot #09 down.'
      : exposed
        ? 'Get that Citizen blue out of my face, 13. Marta wants to sue our owners and Old Pell wants to crawl through sewage. You want out of your auction? Cover those colors, grab real steel, and hit them where it hurts.'
        : s.kessIntroDone
          ? 'Get down into the Vault 8 Maintenance Tunnels beneath The Stacks or the Annex and rig the Gecko power relay. Once the floodlights drop, The Bell moves.'
          : 'Better. You look less like a Citizen’s pet in that gear. Connar’s ledger is old ink — the only paper Vault City respects is a dead power grid and a burned barracks.') + kessFriction + kessNight;
    const choices = [];
    if (foeDead && !s.kessScorpRespect) {
      choices.push(['“That perimeter Radscorpion by the east fence is dead.”', () => {
        s.kessScorpRespect = true;
        addSolidarity('bell', 1);
        audio.play('skillOk');
        awardXP21(30, 'earning Kess’s respect by dropping the Radscorpion');
        speakAs('The Bell   /   Kess', 'Kess', 'Skirt',
          'Saw you drop it myself. Maybe you aren’t soft vault stock after all. Go see Vex inside The Stacks or rig the Gecko floodlight relay below — we could use a steady hand when the auction starts.',
          [['“Count on it.”', hide]]);
      }]);
    }
    if (!s.kessIntroDone) {
      choices.push(['“You’re Kess — The Bell. What’s your play?”', () => {
        s.kessIntroDone = true; addSolidarity('bell', 1);
        speakAs('The Bell   /   Kess', 'Kess', 'Skirt',
          'Crack Connar’s locker for the 10mm pistol, then get down into the Vault 8 Maintenance Tunnels beneath The Stacks or the Annex. Rig the Gecko power relay so we can kill Vault City’s floodlights on cue. And if you want to test your aim first, there’s a stray Radscorpion poking under the east wire.',
          [['“I’ll keep that in mind.”', hide]]);
      }]);
    } else {
      choices.push(['“Where do I find your people in The Stacks?”', () => speakAs('The Bell   /   Kess', 'Kess', 'Skirt',
        'Walk west through the green exit into The Stacks Tenements. Vex is staging conduit fuses beside the left salvage shed — and Rico’s cellar trapdoor drops straight down to the Gecko power pipes.',
        [['“Got it.”', hide]])]);
    }
    choices.push(['“Easy, Kess. I’m just looking around.”', hide]);
    speakAs('The Bell   /   The Stacks', 'Kess', 'Skirt', line, choices);
  };

  // 12. Yard Gate (`hatch`), Storm Grate (`pump`), & Checkpoint Terminal (`console`)
  inspectHatch = function () {
    const s = st();
    if (s.annexAccess || state.bag.annexCard) {
      return crossDoor(true);
    }
    const night = window.isNight2274();
    const opts = [];
    if (hasSkill('lockpick', night ? 15 : 25)) {
      opts.push([
        night
          ? 'Use the dark floodlight shadow to slip the checkpoint latch quietly.'
          : 'Try slipping the checkpoint latch while Vance looks away.',
        () => {
          const r = skillRoll16('lockpick', night ? 15 : 25);
          if (r.ok) {
            s.annexAccess = true;
            audio.play('skillOk');
            awardXP21(40, 'picking the Servant Processing gate');
            hide();
            crossDoor(true);
          } else {
            addHeat(1, 'The latch clicks loud in the quiet yard — you fail to slip the lock.');
            audio.play('denied');
            show('Servant Processing Gate', 'Checkpoint Latch Held',
              'The heavy solenoid latch clicks loudly and resets before you can slip the bolt. Vance glances over from the guard booth.',
              [['Try the latch again.', () => inspectHatch()], ['Talk to Gate Guard Vance.', () => { hide(); talk(); }], ['Step back.', hide]]);
          }
        }
      ]);
    }
    opts.push(['Talk to Gate Guard Vance.', () => { hide(); talk(); }]);
    opts.push(['Step back.', hide]);
    show('Servant Processing Gate', 'Locked Checkpoint Gate',
      night
        ? 'Heavy riveted blast doors seal the Servant Processing Annex. Under nightfall, floodlight shadows fall straight across the keypad while Gate Guard Vance checks the perimeter.'
        : 'Heavy riveted blast doors seal the Servant Processing Annex. Gate Guard Vance watches the approach.', opts);
  };

  inspectPump = function () {
    const s = st();
    s.conduitChecked = true;
    show('Stacks Courtyard', 'Stacks Storm Grate',
      s.conduitOpened
        ? 'Heavy iron bars are spot-welded to the curb, but cool air flows strongly up from the unsealed Gecko conduit shaft you opened inside the Processing Annex.'
        : 'Heavy iron bars are spot-welded to the concrete curb. Cold air rises from the Vault 8 / Gecko maintenance pipes below — impassable from outside, but connected directly to the indoor Annex floor grate and The Stacks cellar.',
      [['Step away.', hide]]);
  };

  terminal = function () {
    const s = st();
    const opts = [];
    if (!s.docketRead) {
      opts.push(['Query Public Auction Docket — Lot #09.', () => {
        s.docketRead = true;
        audio.play('skillOk');
        awardXP21(15, 'reviewing Lot #09 on the Checkpoint Registry');
        show('Checkpoint ID Terminal', 'Auction Docket — Lot #09', '', [['Back to main screen.', () => terminal()], ['Disconnect.', hide]],
          '<div class="tube">ESTATE LIQUIDATION DOCKET &nbsp; / &nbsp; LOT #09<br>' +
          'FORMER PATRON: CITIZEN ARDEN (DECEASED)<br>' +
          'PRE-REGISTERED BIDDERS: COUNCILOR ADELINE MARSH (REFORMIST)<br>' +
          'OBSERVING COMMISSION: DEPUTY COMMISSIONER E. ROOK (NCR)<br>' +
          'VENUE: CENTRAL COUNCIL HALL — INNER CITY</div>');
      }]);
    }
    opts.push(['Disconnect.', hide]);
    show('Checkpoint ID Terminal', 'Vault City Registry — Read Only', '', opts,
      '<div class="tube">VAULT CITY SERVANT PROCESSING &nbsp; / &nbsp; DAY ' + s.day + ' OF 3<br>' +
      'SUBJECT: VAULT 13-BORN &nbsp; | &nbsp; STATUS: AUCTION PENDING<br>' +
      'ACQUISITION: ' + originLabel(s.origin).toUpperCase() + '<br>' +
      'GARMENT: ' + (suitExposed() ? 'EXPOSED VAULT-13 BLUE (ELEVATED SCRUTINY)' : 'COVERED (' + outfit().toUpperCase() + ')') + '<br>' +
      (s.patronCharterFound ? 'ESTATE BRIEF: CITIZEN ARDEN CONSTITUTIONAL CHALLENGE ON FILE<br>' : '') +
      'SECURITY HEAT INDEX: ' + (s.heat >= 5 ? 'HIGH' : s.heat >= 3 ? 'ELEVATED' : 'ROUTINE') + '</div>');
  };

  // 13. Indoor Servant Processing Annex Interactions (`houseAction`)
  houseAction = function (id) {
    const s = st();
    if (id === 'hatch') return crossDoor(false);

    if (id === 'console') {
      const arms = ['Search the confiscated weapons locker.', () => {
        hide();
        state.annexStock ??= {...window.SERVANTS_STORES.annex};
        loot22('armory', 'Confiscated weapons', state.annexStock);
      }];
      if (s.raidLedgerCopied) {
        return show('Acquisition Intake Terminal', 'Raid Ledger Copied',
          'You already extracted the Acquisition Office raid schedules. Deliver the Acquisition Raid Ledger to Marta Voss or Deputy Commissioner Rook.',
          [arms, ['Disconnect.', hide]]);
      }
      const opts = [];
      if (hasSkill('science', 20) || hasStat('IN', 6)) {
        opts.push(['Bypass the prompt and print a copy of the Acquisition Raid Ledger.', () => {
          const r = skillRoll16('science', 25);
          if (r.ok) {
            s.raidLedgerCopied = true;
            state.bag.raidLedger = 1;
            audio.play('skillOk');
            awardXP21(60, 'copying the Acquisition Raid Ledger');
            hide();
            update('You extract and print the Acquisition Raid Ledger! Bring it to Marta Voss or Deputy Commissioner Rook.');
          } else {
            addHeat(1, 'Access prompt rejected — an audit alert flashes on the screen.');
            audio.play('denied');
            show('Processing Annex   /   Acquisition Office', 'Access Prompt Rejected',
              'The terminal buzzes and flashes an amber audit warning. You can try again, or open the olive bond filing cabinet beside the desk.',
              [['Back to terminal.', () => houseAction('console')], ['Step away.', hide]]);
          }
        }]);
      }
      if (hasSkill('lockpick', 20) || hasStat('AG', 6)) {
        opts.push(['Pick the lock on the olive bond filing cabinet beside the terminal.', () => {
          const r = skillRoll16('lockpick', 30);
          if (r.ok) {
            s.raidLedgerCopied = true;
            state.bag.raidLedger = 1;
            audio.play('pickup');
            awardXP21(60, 'lifting the Acquisition Raid Ledger from the cabinet');
            hide();
            update('You pick open the filing cabinet and lift the Acquisition Raid Ledger!');
          } else {
            audio.play('denied');
            update('The filing cabinet lock resists your efforts.');
            show('Processing Annex   /   Acquisition Office', 'Filing Cabinet Locked',
              'The brass filing-cabinet wafer lock resists your pick on the first pass.',
              [['Back to terminal.', () => houseAction('console')], ['Step away.', hide]]);
          }
        }]);
      }
      if (state.bag.wrench) {
        opts.push(['Force the olive filing cabinet latch open with your Wrench.', () => {
          s.raidLedgerCopied = true;
          state.bag.raidLedger = 1;
          addHeat(1, 'The cabinet latch pops with a sharp metallic crack!');
          audio.play('pickup');
          awardXP21(55, 'forcing the filing cabinet for the Acquisition Raid Ledger');
          hide();
          update('You force open the filing cabinet and grab the Acquisition Raid Ledger!');
        }]);
      }
      opts.push(arms, ['Disconnect.', hide]);
      return show('Processing Annex   /   Acquisition Office', 'Acquisition Intake Terminal', '', opts,
        '<div class="tube">ACQUISITION OFFICE &nbsp; / &nbsp; RESTRICTED LEDGER<br>' +
        'RECENT ENTRIES: MODOC OUTSKIRTS (+4), KLAMATH TRAIL (+2)<br>' +
        'SUBJECT 13: MANNER OF ACQUISITION — UNVERIFIED<br>' +
        'RE-AUCTION LOT #09 — SCHEDULED IN 3 DAYS</div>');
    }

    if (id === 'pump') {
      if (s.conduitOpened) {
        return show('Maintenance Corridor', 'Gecko Conduit Hatch (Unsealed)',
          'The hazard-striped floor grate is unbolted and swings open onto an iron maintenance ladder dropping into the Vault 8 service tunnels below.',
          [
            ['Climb down into Vault 8 Maintenance Tunnels.', () => {
              hide();
              window.travelToZone('maintenanceTunnels', [895, 395]);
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
          update('The wrench breaks the four bolts quietly! The shaft into the Maintenance Tunnels is open.');
          show('Maintenance Corridor', 'Gecko Conduit Hatch (Unsealed)',
            'The heavy wrench breaks all four bolts without a sound. The grate swings open onto an iron maintenance ladder descending into the Vault 8 service tunnels.',
            [
              ['Climb down into Vault 8 Maintenance Tunnels.', () => { hide(); window.travelToZone('maintenanceTunnels', [895, 395]); }],
              ['Leave it ready for now.', hide]
            ]);
        }]);
      }
      if (hasSkill('repair', 25) || hasStat('ST', 7)) {
        opts.push(['Work the rusted hex bolts loose by hand and tool.', () => {
          const r = skillRoll16('repair', 25);
          if (r.ok) {
            s.conduitOpened = true;
            audio.play('skillOk');
            awardXP21(60, 'unsealing the Gecko maintenance conduit');
            update('You work the rusted bolts free! You can now descend into the Vault 8 Maintenance Tunnels.');
            show('Maintenance Corridor', 'Gecko Conduit Hatch (Unsealed)',
              'The rusted hex bolts give way and the floor grate lifts clear.',
              [
                ['Climb down into Vault 8 Maintenance Tunnels.', () => { hide(); window.travelToZone('maintenanceTunnels', [895, 395]); }],
                ['Leave it ready for now.', hide]
              ]);
          } else {
            audio.play('denied');
            update('The rusted bolts won’t budge. A wrench from Connar’s Locker would make short work of them.');
            show('Maintenance Corridor', 'Seized Conduit Bolts',
              'The rusted hex bolts refuse to budge. A heavy wrench — like the one inside Connar’s Locker — will break them cleanly.',
              [['Try again.', () => houseAction('pump')], ['Step back.', hide]]);
          }
        }]);
      }
      opts.push(['Leave it sealed.', hide]);
      return show('Maintenance Corridor', 'Sealed Gecko Conduit Grate',
        'Four heavy hex bolts lock the recessed floor grate leading down into the Gecko service conduit.', opts);
    }
  };

  // 13b. Multi-Zone Interactive NPC & Prop Dialog Dispatcher (all custom zones — authentic Fallout 2 prose & hidden skill gating!)
  window.runZoneAction = function runZoneAction(zoneId, id) {
    const s = st();
    startAudio();

    if (zoneId === 'outerCourtyard') {
      if (id === 'courtyardTrader') {
        const suitLine = suitExposed()
          ? 'Whoa — a blue Thirteen right out in the Courtyard? Keep your collar down, friend. Half the NCR clerks want to catalogue you and the other half think you’re a ghost from the old stories.'
          : 'Welcome to the Outer Courtyard, traveler. Thirty-two years since Happy Harry ran this corner, and the Citizens still won’t let a merchant breathe past the inner wall.';
        const nightLine = window.isNight2274() ? ' Quiet shift tonight — Field Post clerks knocked off at 20:00 sharp.' : '';
        const bramChoices = [
          ['“Let’s see what supplies you’re trading.”', () => {
            state.merchants ??= defaultMerchants21();
            state.merchants.bram ??= { name: 'Bram — Courtyard Trader', barter: 35, caps: 420, bag: { ammo: 24, ammoAP: 16, shot: 3, soda: 2, jacket: 1, leather: 1 } };
            openBarter21('bram', () => runZoneAction('outerCourtyard', 'courtyardTrader'));
          }],
          ...(state.bag.enclaveFragment ? [['“Ever seen a black power-armor comm shard like this one?”', () => speakAs('Outer Courtyard   /   Trade Stall', 'Bram', 'Vest',
            'Keep that black composite under your coat! That’s an old Navarro-grade military relay shard — drivers coming south from Redding swear an unmanned hill transmitter is still looping “America the Beautiful” and encrypted squad codes on that exact band. Someone’s still maintaining it out there.',
            [['“Good to know.”', hide]])]] : []),
          ['“Heard any talk about Enclave patrols out west?”', () => speakAs('Outer Courtyard   /   Trade Stall', 'Bram', 'Vest',
            'Shh — keep your voice down. Acquisition guards love blaming “Enclave infiltrators” whenever they want to toss a servant bunk — Inspector Krell’s been itching to sweep anyone drawing high Heat. Still… a Redding driver swore he saw four figures in black insect-helm power armor watching a brahmin road at dusk.',
            [['“Thanks for the warning.”', hide]])],
          ['“Move along.”', hide]
        ];
        return speakAs('Outer Courtyard   /   Trade Stall', 'Bram', 'Vest',
          suitLine + nightLine + ' Word off the Redding caravans is the NCR annexation vote hits the Council in sixty days. Legion scouts are pressing them east, so they want Vault City’s medicine and Gecko’s power grid without a siege.',
          bramChoices);
      }
      if (id === 'barracksServant') {
        const react = suitExposed()
          ? 'You’re wearing Citizen blue inside our barracks. If you’re not a Council spy, throw a jacket over those numbers before Kess sees you.'
          : 'You’re the Vault 13 bond up for second auction. Listen — Clerk Taggart across the brick road keeps Vault City’s brass Notary Seal right on his desk. Marta Voss needs that seal if The Ledger’s petition is ever going to look legal.';
        return speakAs('Servant Barracks   /   Outer Courtyard', 'Nadia', 'Skirt', react, [
          ['“How do I get past Clerk Taggart?”', () => speakAs('Servant Barracks   /   Outer Courtyard', 'Nadia', 'Skirt',
            'Taggart’s terrified of paperwork audits if you’ve got a smooth tongue — or better yet, rest on your Pip-Boy until nightfall. He clocks off at 20:00 sharp and leaves the Field Post counter completely unguarded.',
            [['“I’ll keep that in mind.”', hide]])],
          ['“Rest easy.”', hide]
        ]);
      }
      if (id === 'fieldClerk') {
        const opts = [];
        if (s.permitStage === 1) {
          opts.push(['“Permit Clerk Phyllis in Inner Downtown sent me for a Form 14-B Counter-Stamp.”', () => {
            s.permitStage = 2;
            audio.play('skillOk');
            awardXP21(25, 'securing Clerk Taggart’s Form 14-B counter-stamp');
            speakAs('VC Acquisition Field Post', 'Clerk Taggart', 'Vault',
              'Phyllis ALWAYS sends servants back across the gate for a 14-B! Technically she’s supposed to stamp Form 14-A before I issue 14-B, which is legally impossible… oh, hand me the slip. There — stamped. Tell Phyllis I’m filing a grievance.',
              [['Take Form 14-B Counter-Stamp back to Phyllis.', () => { hide(); update('Clerk Taggart counter-stamped Form 14-B! Return to Permit Clerk Phyllis in Inner Downtown.'); }]]);
          }]);
        }
        if (!s.stampLifted && (hasSkill('speech', 35) || hasStat('CH', 6) || hasStat('IN', 7))) {
          opts.push(['“Section 9 audit — Councilor Marsh ordered an immediate seal verification.”', () => {
            const r = skillRoll16('speech', 12);
            if (r.ok) {
              s.stampLifted = true;
              state.bag.notarySeal = 1;
              audio.play('skillOk');
              awardXP21(75, 'bluffing Clerk Taggart for the Vault City Notary Seal');
              speakAs('VC Acquisition Field Post', 'Clerk Taggart', 'Vault',
                'Councilor Marsh? Ah — right away, yes, take the spare brass embosser and please note my logbooks are spotless!',
                [['Pocket the Notary Seal.', () => { hide(); update('Clerk Taggart nervously hands over the spare Vault City Notary Seal!'); }]]);
            } else {
              addHeat(1, 'Clerk Taggart narrows his eyes and logs your collar number.');
              audio.play('denied');
              speakAs('VC Acquisition Field Post', 'Clerk Taggart', 'Vault',
                'Nice try, servant. Councilor Marsh sends Citizens on audit duty — not unverified bondservants. Step back behind the line.',
                [['Step back.', hide]]);
            }
          }]);
        }
        opts.push(['“What’s the word on the NCR annexation vote?”', () => speakAs('VC Acquisition Field Post', 'Clerk Taggart', 'Vault',
          'Deputy Commissioner Rook’s clerks have been counting every bondservant in the Courtyard. First Citizen’s faction insists bonded labor is “municipal property,” not slavery. Frankly, I just stamp what hits my desk until 20:00 and go home.',
          [['“Step back.”', hide]])]);
        opts.push(['“Never mind.”', hide]);
        return speakAs('VC Acquisition Field Post', 'Clerk Taggart', 'Vault',
          'This is an Acquisition Office sub-station, servant. Unless you’re delivering census tallies from the Inner Gate or filing a Day-3 auction transfer, step back behind the counter line.', opts);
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
        if (hasSkill('science', 20) || hasSkill('speech', 35) || hasStat('IN', 6)) {
          opts.push(['“Let me inspect that warrant — it has no Council Notary seal, and that shard is a dead Navarro comm relay, not an active transmitter.”', () => {
            const sk = hasSkill('science', 20) ? 'science' : 'speech';
            const r = hasStat('IN', 7) ? { ok: true } : skillRoll16(sk, 15);
            if (r.ok) {
              audio.play('skillOk');
              addSolidarity('ledger', 1);
              resolveLoyalty(85, 'Inspector Krell folds his unsealed warrant and backs off — Heat dropped by 2!', -2, true);
              speakAs('The Loyalty Test   /   Outer Courtyard', 'Inspector Krell', 'Vault',
                'Tch — clever bondservant. Fine! Take the dead piece of scrap out of my evidence pouch and keep your mouth shut in front of Deputy Commissioner Rook’s observers. Your Heat flag is cleared.',
                [['Pocket the Cracked Enclave Relay Fragment.', () => { hide(); update('Recovered Cracked Enclave Relay Fragment! Vault City Heat reduced by 2.'); }]]);
            } else {
              addHeat(1, 'Inspector Krell scoffs and refuses to drop the warrant.');
              audio.play('denied');
              speakAs('The Loyalty Test   /   Outer Courtyard', 'Inspector Krell', 'Vault',
                'Spare me the amateur forensics, 13. Either produce clearance papers or settle the inspection fee.',
                [['Try another angle.', () => runZoneAction('outerCourtyard', 'inspectorKrell')], ['Step back.', hide]]);
            }
          }]);
        }
        if (state.bag.courierPermit || state.bag.annexCard) {
          opts.push(['Present your official Municipal Courier Permit / Annex Clearance Card.', () => {
            audio.play('skillOk');
            resolveLoyalty(65, 'Your official clearance overrides Krell’s warrant — Heat dropped by 2!', -2, true);
            speakAs('The Loyalty Test   /   Outer Courtyard', 'Inspector Krell', 'Vault',
              'Hmph. Counter-signed municipal clearance? Take this confiscated black-alloy relay shard over to evidence disposal yourself, then — I’m closing your incident docket.',
              [['Take the Cracked Enclave Relay Fragment.', () => { hide(); update('Inspector Krell cancels the sweep and hands over the Cracked Enclave Relay Fragment (-2 Heat).'); }]]);
          }]);
        }
        if (state.caps >= 25) {
          opts.push(['“Twenty-five caps says this salvage fragment stays off my file and your warrant disappears.”', () => {
            state.caps -= 25;
            audio.play('capClink');
            resolveLoyalty(40, 'Krell pockets 25 caps and tears up the search warrant — Heat dropped by 2!', -2, true);
            speakAs('The Loyalty Test   /   Outer Courtyard', 'Inspector Krell', 'Vault',
              'Smartest move you’ve made all week, 13. Keep the black comm shard as a souvenir — my report says the Courtyard checked out clean.',
              [['Pocket the Cracked Enclave Relay Fragment.', () => { hide(); update('Paid 25 caps to clear Krell’s Loyalty Test and keep the Cracked Enclave Relay Fragment (-2 Heat).'); }]]);
          }]);
        }
        opts.push(['“Search the Stacks yourself if you’ve got the nerve, Inspector.”', () => {
          audio.play('denied');
          resolveLoyalty(0, 'Inspector Krell logs a formal resistance warning (+1 Heat).', 1, false);
          hide();
        }]);
        return speakAs('The Loyalty Test   /   Acquisition Security', 'Inspector Krell', 'Vault',
          'Halt, Vault 13! Your collar plate tripped our Courtyard Heat alert — and patrol just pulled a black pre-war Enclave relay casing out of the Stacks storm drain. Acquisition emergency policy lets me haul any high-Heat bond straight to Corrections for “Enclave infiltration” unless you clear this warrant right now.',
          opts);
      }
      if (id === 'stampPress') {
        if (s.stampLifted) {
          return show('VC Acquisition Field Post', 'Official Stamp Press',
            'You already hold the Vault City Notary Seal. Blank travel passes and census tallies clutter the counter.',
            [['Close.', hide]]);
        }
        const night = window.isNight2274();
        const opts = [];
        if (night) {
          opts.push(['Take the brass Vault City Notary Seal quietly from the empty night-shift desk.', () => {
            s.stampLifted = true;
            state.bag.notarySeal = 1;
            audio.play('pickup');
            awardXP21(75, 'lifting the Vault City Notary Seal during night shift');
            hide();
            update('With Clerk Taggart off-duty for the night, you lift the Vault City Notary Seal with zero Heat!');
          }]);
        } else if (hasSkill('sneak', 20) || hasSkill('steal', 20) || hasStat('AG', 6)) {
          opts.push(['Slip the brass Notary Seal off the counter while Taggart checks the files.', () => {
            const r = skillRoll16('sneak', 15);
            if (r.ok) {
              s.stampLifted = true;
              state.bag.notarySeal = 1;
              audio.play('pickup');
              awardXP21(75, 'lifting the Vault City Notary Seal');
              hide();
              update('You slip the brass Vault City Notary Seal into your pack!');
            } else {
              addHeat(1, 'The brass embosser clinks against the steel desk — Taggart glances up sharply.');
              audio.play('denied');
              show('VC Acquisition Field Post', 'Caught Reaching',
                'The heavy brass embosser clinks loudly against the steel counter. Clerk Taggart snaps his head around and glares at you.',
                [['Back off.', hide]]);
            }
          }]);
        }
        opts.push(['Leave the desk alone.', hide]);
        return show('VC Acquisition Field Post', 'Official Stamp Press & Bond Desk',
          night
            ? 'The Field Post is silent after 20:00 — Clerk Taggart clocked off for the night, leaving Vault City’s heavy brass Notary Seal sitting unguarded beside the green CRT.'
            : 'A heavy brass Vault City notary embosser sits beside blank work-pass sheets and a humming green CRT. Clerk Taggart watches from behind the counter during day shift (06:00–20:00).', opts);
      }
      if (id === 'innerGateGuard') {
        const cleared = !!(s.downtownCleared || state.bag.downtownPass);
        const opts = [];
        if (!cleared && state.bag.notarySeal) {
          opts.push(['Present a Courtyard pass stamped with the Vault City Notary Seal.', () => {
            s.downtownCleared = true;
            state.bag.downtownPass = 1;
            audio.play('skillOk');
            awardXP21(70, 'forging a Vault City Inner Day Pass');
            hide();
            update('Sergeant Stark inspects the fresh embossment and issues your Inner Day Pass.');
          }]);
        }
        if (!cleared && (state.bag.annexCard || s.annexAccess)) {
          opts.push(['Show your Servant Processing Annex Clearance Card.', () => {
            s.downtownCleared = true;
            state.bag.downtownPass = 1;
            audio.play('skillOk');
            awardXP21(55, 'clearing the Inner City checkpoint with Annex credentials');
            hide();
            update('Sergeant Stark logs your Annex Clearance and issues a Vault City Inner Day Pass.');
          }]);
        }
        if (!cleared && (hasSkill('speech', 35) || hasStat('CH', 6))) {
          opts.push(['“Lot #09 estate summons — Councilor Adeline Marsh ordered me inspected at Central Council.”', () => {
            const r = skillRoll16('speech', 15);
            if (r.ok) {
              s.downtownCleared = true;
              state.bag.downtownPass = 1;
              audio.play('skillOk');
              awardXP21(65, 'talking past Sergeant Stark into Vault City Downtown');
              speakAs('Outer Courtyard   /   Inner City Checkpoint', 'Sergeant Stark', 'Vault',
                'Hmph. Councilor Marsh’s office does love last-minute paperwork. Take this escorted Day Pass and stay strictly on the brick avenues.',
                [['Take Inner Day Pass.', () => { hide(); update('Sergeant Stark stamps an escorted Day Pass for Inner Downtown.'); }]]);
            } else {
              addHeat(1, 'Sergeant Stark isn’t convinced without proper papers.');
              audio.play('denied');
              speakAs('Outer Courtyard   /   Inner City Checkpoint', 'Sergeant Stark', 'Vault',
                'Verbal summons don’t clear my gate, servant. Bring me an Annex Clearance Card or a notarized pass.',
                [['Step back.', hide]]);
            }
          }]);
        }
        if (cleared) {
          opts.push(['Proceed north into Vault City Inner Downtown.', () => {
            hide();
            window.travelToZone('vcDowntown', [340, 1275]);
          }]);
        }
        opts.push(['“Step back.”', hide]);
        return speakAs('Outer Courtyard   /   Inner City Checkpoint', 'Sergeant Stark', 'Vault',
          cleared
            ? 'Clearance verified. Stay on the brick avenues in Downtown, and don’t loiter near the Vault 8 doors.'
            : (suitExposed()
                ? 'Halt. Unclassified Vault-born bondservants do not cross into Inner Downtown without a stamped Day Pass, Annex clearance, or a Council summons.'
                : 'Citizens and Day-Pass holders only past the turrets, servant. State your authorization.'),
          opts);
      }
    }

    if (zoneId === 'stacksTenements') {
      if (id === 'tessaStacks') {
        const hasSeal = !!state.bag.notarySeal;
        const opts = [];
        if (hasSeal && !s.sealDelivered) {
          opts.push(['Hand over the Vault City Notary Seal for The Ledger’s petition.', () => {
            s.sealDelivered = true;
            addSolidarity('ledger', 2);
            audio.play('skillOk');
            awardXP21(100, 'delivering the Vault City Notary Seal to The Ledger');
            hide();
            update('Tessa embosses the master servant petition! Ledger Solidarity increased.');
          }]);
        }
        opts.push(['“Tell me about Connar’s rebellion.”', () => speakAs('The Stacks   /   The Ledger Cell', 'Tessa', 'Skirt',
          'Connar was strong, stubborn, and tried to hold three movements in one fist — petitioners, tunnel runners, and fighters. When the Guard hit the north fence, each cell blamed the others. Marta swears we won’t make that mistake twice.',
          [['“Back.”', () => runZoneAction('stacksTenements', 'tessaStacks')]])]);
        opts.push(['“Keep your head down, Tessa.”', hide]);
        return speakAs('The Stacks   /   The Ledger Cell', 'Tessa', 'Skirt',
          (suitExposed()
            ? 'Careful flashing Vault blue this deep in the Stacks — neighbors shut their doors fast. '
            : 'Marta sent word you were helping us. ') +
          (s.sealDelivered
            ? 'Every sheet of the petition carries an authentic Vault City seal now. Take it straight to Central Council when Lot #09 is called.'
            : 'I’m copying witness statements for Marta Voss. If you get your hands on the Acquisition Notary Seal from the Outer Courtyard Field Post, bring it to me or Marta before the auction.'),
          opts);
      }
      if (id === 'ricoStacks') {
        return speakAs('The Stacks   /   The Gate Cell', 'Rico', 'Vest',
          'Keep your voice low by the rain barrel. Old Pell’s cellar trapdoor right here drops straight into the old Vault 8 service corridor — Bex is keeping watch below. If you unbolted the Processing Annex grate too, we’ve got an underground spine all the way to the Gecko conduit.',
          [
            ['Descend through the cellar trapdoor into the Maintenance Tunnels.', () => {
              hide();
              window.travelToZone('maintenanceTunnels', [615, 535]);
            }],
            ['“How far does the Gecko conduit reach?”', () => speakAs('The Stacks   /   The Gate Cell', 'Rico', 'Vest',
              'Past the outer wall, under the dry wash, clear out toward Gecko’s cooling towers. Sparks — old Harold’s apprentice in Gecko — keeps the far valve oiled. Get below and check the manifold for Pell.',
              [['“Got it.”', hide]])],
            ['“Stay sharp, Rico.”', hide]
          ]);
      }
      if (id === 'vexStacks') {
        const opts = [];
        if (s.manifoldStatus === 'sabotaged' && !s.bellRelayReported) {
          opts.push(['“Tell Kess the Gecko floodlight relay is rigged to blow on cue.”', () => {
            s.bellRelayReported = true;
            addSolidarity('bell', 2);
            audio.play('skillOk');
            awardXP21(100, 'confirming the Gecko floodlight sabotage for The Bell');
            hide();
            update('Vex flashes a sharp grin: “I’ll pass the word to Kess. When the lights die, Vault City belongs to us.”');
          }]);
        }
        opts.push(['“How does Kess plan to drop the Courtyard turrets?”', () => speakAs('The Stacks   /   The Bell Cell', 'Vex', 'Vest',
          'Vault City draws nearly eighty percent of its grid straight from Gecko’s reactor pipe beneath our feet. Trip the relay box inside the Maintenance Tunnels and every floodlight and perimeter turret blinks out for ninety seconds.',
          [['“Back.”', () => runZoneAction('stacksTenements', 'vexStacks')], ['“Watch yourself, Vex.”', hide]])]);
        opts.push(['“Watch yourself, Vex.”', hide]);
        return speakAs('The Stacks   /   The Bell Cell', 'Vex', 'Vest',
          s.bellRelayReported
            ? 'Fuses are boxed and Kess has the whole cell standing by for your signal at Central Council.'
            : 'Marta writes petitions, Pell digs holes, and meanwhile Acquisition patrols raid Modoc farms to replace every servant who drops. Get down into the Maintenance Tunnels and rig the Gecko power relay — one short knocks out every floodlight in the city.',
          opts);
      }
      if (id === 'joraStacks') {
        const raidKin = s.origin === 'raided'
          ? ' And knowing they snatched you off the flats the same way makes me even gladder we’re both standing out here.'
          : '';
        return speakAs('The Stacks   /   Cookfire', 'Jora', 'Skirt',
          'You got me out from behind that yellow field! I still can’t believe the Corrections guards didn’t catch me at the alley wall. Tell Marta, Old Pell, and Deputy Commissioner Rook I’m ready to testify about the Modoc raid whenever they call.' + raidKin,
          [['“Stay safe by the fire, Jora.”', hide]]);
      }
      if (id === 'noticeBoard') {
        s.noticeRead = true;
        return show('The Stacks   /   Community Board', 'Missing Persons & Courtyard Notices',
          'Torn slips of paper flutter on rusted nails:\n• MISSING: Jora & two Modoc cousins — last seen near Acquisition intake.\n• NCR CENSUS NOTICE: Free Courtyard residents may register with Deputy Commissioner Rook.\n• WARNING: Vault City curfew sweeps doubled after rumor of stolen pre-war salvage.',
          [['Step away.', hide]]);
      }
      if (id === 'cellarHatch') {
        return show('The Stacks Tenements', 'Hidden Cellar Trapdoor',
          'Heavy timber planks conceal an iron maintenance shaft smelling of damp concrete and ozone.',
          [
            ['Climb down into Vault 8 Maintenance Tunnels.', () => {
              hide();
              window.travelToZone('maintenanceTunnels', [615, 535]);
            }],
            ['Leave it closed.', hide]
          ]);
      }
    }

    if (zoneId === 'maintenanceTunnels') {
      if (id === 'tunnelRunner') {
        return speakAs('Vault 8 Maintenance Tunnels', 'Bex', 'Vest',
          'Pell’s chalk marks brought you down? Good. Connar’s old supply crates are right behind me — grab his chalk map if you want to see how the riser connects to the Gecko power manifold on the east end.',
          [
            ['“Tell me about the Gecko manifold on the east end.”', () => speakAs('Vault 8 Maintenance Tunnels', 'Bex', 'Vest',
              'Three things you can do to that pipe: oil the bypass culvert for Old Pell’s escape line, tap power-grid telemetry for Marta Voss, or jumper the relay to drop Vault City’s floodlights for Kess. Sparks — old Harold’s apprentice up in Gecko — keeps the far end clear.',
              [['“Back.”', () => runZoneAction('maintenanceTunnels', 'tunnelRunner')], ['“Got it.”', hide]])],
            ['“Where does the vertical shaft on the right go?”', () => speakAs('Vault 8 Maintenance Tunnels', 'Bex', 'Vest',
              'Straight up under the Servant Processing Annex floor grate. Once you unbolt it from inside the Annex, we can move gear between The Stacks and the Annex without passing Vance’s eyes.',
              [['“Back.”', () => runZoneAction('maintenanceTunnels', 'tunnelRunner')], ['“Thanks, Bex.”', hide]])],
            ['“Thanks, Bex.”', hide]
          ]);
      }
      if (id === 'tunnelCache') {
        if (s.tunnelCacheLooted) {
          return show('Vault 8 Maintenance Tunnels', "Connar's Tunnel Cache",
            'Only empty ration tins and chalk stubs remain in the crates.',
            [['Close.', hide]]);
        }
        return show('Vault 8 Maintenance Tunnels', "Connar's Tunnel Supply Cache",
          'Inside the olive-drab crates: Connar’s folded Chalk Tunnel Map, 16 rounds of 10mm JHP, and a Stimpak wrapped in oilcloth.',
          [
            ['Take Tunnel Chalk Map and emergency supplies.', () => {
              s.tunnelCacheLooted = true;
              state.bag.tunnelMap = 1;
              state.bag.ammo = (state.bag.ammo || 0) + 16;
              state.bag.shot = (state.bag.shot || 0) + 1;
              audio.play('pickup');
              awardXP21(65, "recovering Connar's Tunnel Chalk Map");
              hide();
              update("Recovered Connar's Tunnel Chalk Map, 16× 10mm JHP, and a Stimpak!");
            }],
            ['Leave it.', hide]
          ]);
      }
      if (id === 'geckoManifold') {
        const opts = [];
        if (hasSkill('repair', 20) || state.bag.wrench) {
          opts.push(['Chart and oil the bypass culvert valve for Old Pell’s exodus route.', () => {
            const r = state.bag.wrench ? { ok: true } : skillRoll16('repair', 15);
            if (r.ok) {
              if (!s.manifoldStatus) awardXP21(90, 'clearing the Gecko bypass culvert for Old Pell');
              s.manifoldStatus = 'mapped';
              addSolidarity('gate', 2);
              audio.play('skillOk');
              hide();
              update('Bypass culvert valve oiled and cleared! Old Pell’s exodus tunnel route is viable.');
            } else {
              audio.play('denied');
              update('The rusted valve wheel refuses to turn.');
              show('Vault 8 Maintenance Tunnels', 'Seized Bypass Valve', 'The heavy iron valve wheel sticks tight against rust. Try again or bring a wrench.', [['Try again.', () => runZoneAction('maintenanceTunnels', 'geckoManifold')], ['Step back.', hide]]);
            }
          }]);
        }
        if (hasSkill('science', 25) || hasStat('IN', 6)) {
          opts.push(['Pull Gecko power-dependency telemetry for Marta Voss’s negotiations.', () => {
            const r = skillRoll16('science', 15);
            if (r.ok) {
              if (!s.manifoldStatus) awardXP21(90, 'logging Vault City power-dependency telemetry');
              s.manifoldStatus = 'tapped';
              addSolidarity('ledger', 2);
              audio.play('skillOk');
              hide();
              update('Telemetry logged! Vault City relies on Gecko’s reactor for 78% of its grid.');
            } else {
              audio.play('denied');
              update('The relay diagnostics scramble before you can pull a clean reading.');
              show('Vault 8 Maintenance Tunnels', 'Diagnostics Scrambled', 'Voltage spikes garble the relay readout before it finishes printing.', [['Try again.', () => runZoneAction('maintenanceTunnels', 'geckoManifold')], ['Step back.', hide]]);
            }
          }]);
        }
        if (hasSkill('repair', 25) || hasSkill('traps', 20) || state.bag.wrench) {
          opts.push(['Rig the junction relay to kill Courtyard floodlights on cue for Kess.', () => {
            const r = skillRoll16('repair', 15);
            if (r.ok) {
              if (!s.manifoldStatus) awardXP21(90, 'rigging the Gecko conduit relay for The Bell');
              s.manifoldStatus = 'sabotaged';
              addSolidarity('bell', 1);
              audio.play('skillOk');
              hide();
              update('Floodlight relay rigged! Report back to Kess or Vex in The Stacks.');
            } else {
              audio.play('denied');
              update('Sparks snap across the bus bar — you fail to set the trip cleanly.');
              show('Vault 8 Maintenance Tunnels', 'Relay Sparked', 'Blue arcs snap across the bus bar before you can seat the trip jumper.', [['Try again.', () => runZoneAction('maintenanceTunnels', 'geckoManifold')], ['Step back.', hide]]);
            }
          }]);
        }
        opts.push(['Step back.', hide]);
        return show('Vault 8 Maintenance Tunnels', 'Gecko Power Conduit Manifold',
          'Massive riveted piping throbs with power from Gecko’s reactor. Current status: ' +
          (s.manifoldStatus === 'mapped' ? 'Bypass tunnel route charted for The Gate.'
            : s.manifoldStatus === 'sabotaged' ? 'Pressure relay rigged to cut Courtyard floodlights (The Bell).'
            : s.manifoldStatus === 'tapped' ? 'Power telemetry logged for Marta Voss & Gecko negotiations (The Ledger).'
            : 'Active — pressurized at 4.2 bar.'), opts);
      }
      if (id === 'stacksLadder') {
        hide();
        return window.travelToZone('stacksTenements', [955, 565]);
      }
      if (id === 'annexLadder') {
        if (!s.conduitOpened) {
          audio.play('denied');
          return show('Vault 8 Maintenance Tunnels', 'Processing Annex Shaft (Bolted Above)',
            'The heavy hazard grate directly overhead is bolted shut from inside the Servant Processing Annex.',
            [['Step back.', hide]]);
        }
        hide();
        return window.travelToZone('processingAnnex', [925, 455]);
      }
    }

    if (zoneId === 'vcDowntown') {
      if (id === 'deputyRook') {
        s.metRook = true;
        const suitNote = suitExposed()
          ? 'A Vault 13-born bondservant? NCR bureaucracy has thirty forms for you and not one of them agrees with the others.'
          : 'Sixty days until the annexation vote. Vault City wants to keep calling bonded labor “municipal assets,” and my Republic wants their medical autodocs without a siege.';
        const rookOrigin = s.origin === 'raided'
          ? ' An off-the-books Acquisition raid? My commission needs sworn testimony like yours.'
          : s.origin === 'slaver'
            ? ' Bought off a Den slaver chain and laundered through Section 9 — classic Vault City hypocrisy.'
            : s.origin === 'voluntary'
              ? ' Walked out of Vault 13 on your own two feet and still got collared under Section 9 — the Senate will love reading that.'
              : '';
        const opts = [];
        if (s.raidLedgerCopied && !s.rookBriefed) {
          opts.push(['Show Deputy Commissioner Rook your copy of the Acquisition Raid Ledger.', () => {
            s.rookBriefed = true;
            addSolidarity('ledger', 1);
            audio.play('skillOk');
            awardXP21(95, 'briefing NCR Deputy Commissioner Rook on Acquisition raids');
            speakAs('Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Rook', 'Vest',
              'Dates, patrol numbers, Modoc and Klamath names… this blows the Council’s “voluntary labor” fiction sky high. Meet me inside Central Council Chamber when Lot #09 is called — the Republic will outbid them.',
              [['“See you on the Council floor.”', () => { hide(); update('Deputy Commissioner Rook copies the Raid Ledger! NCR Witness bid unlocked inside Central Council Chamber.'); }]]);
          }]);
        }
        if (s.joraFreed && !s.rookBriefed) {
          opts.push(['“I freed Jora from Corrections — she’s a Modoc farmhand grabbed off the road and stamped ‘voluntary’.”', () => {
            s.rookBriefed = true;
            addSolidarity('ledger', 1);
            audio.play('skillOk');
            awardXP21(85, 'giving Deputy Commissioner Rook live Modoc witness testimony');
            speakAs('Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Rook', 'Vest',
              'A live witness from Modoc hiding in The Stacks? That’s even better than paper. Meet me inside Central Council Chamber when Lot #09 comes up — the Republic will put her testimony on the annexation docket.',
              [['“See you at Central Council.”', () => { hide(); update('Deputy Commissioner Rook logs Jora’s Modoc testimony! NCR Witness bid unlocked inside Central Council Chamber.'); }]]);
          }]);
        }
        if (state.bag.enclaveFragment && !s.rookSawFragment) {
          opts.push(['“An Acquisition Inspector tried pinning this Cracked Enclave Relay Fragment on me.”', () => {
            s.rookSawFragment = true;
            audio.play('skillOk');
            awardXP21(35, 'sharing the Cracked Enclave Relay Fragment with Deputy Commissioner Rook');
            speakAs('Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Rook', 'Vest',
              'Navarro-series composite… Thirty-two years after the oil rig went up and those ghosts still won’t stay buried. Our northern scouts logged a looping pre-war broadcast on that same frequency out past Redding. Keep that shard safe — it’ll open doors once you leave Vault City.',
              [['“I’ll hold onto it.”', hide]]);
          }]);
        }
        opts.push(['“What’s the word from the Mojave and Redding?”', () => speakAs('Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Rook', 'Vest',
          'Our troopers are stretched thin east of New Vegas watching Caesar’s scouts consolidate Arizona, while Western Brotherhood chapters pull back toward Hidden Valley. That’s why the Republic wants Vault City annexed by pen, not by rifle.',
          [['“Back.”', () => runZoneAction('vcDowntown', 'deputyRook')]])]);
        opts.push(['“Good day, Commissioner.”', hide]);
        return speakAs('Vault City Downtown   /   NCR Commission', 'Deputy Commissioner Rook', 'Vest',
          suitNote + rookOrigin + (s.raidLedgerCopied
            ? (s.rookBriefed
                ? ' Your Raid Ledger copy is locked in my diplomatic pouch. Meet me inside Central Council Chamber when Lot #09 is called.'
                : ' Wait — you copied the Acquisition Office’s actual village raid schedules? Let me see that ledger before your Day 3 auction.')
            : ' If you can prove the Acquisition Office is raiding Modoc and Klamath farms instead of processing “voluntary debtors,” bring me hard documentation before your Day 3 auction.'),
          opts);
      }
      if (id === 'correctionsGuard') {
        const opts = [];
        if (!s.joraFreed && (hasSkill('speech', 40) || hasStat('IN', 7) || hasStat('CH', 7))) {
          opts.push(['“Intake audit order — Clerk Halvorsen flagged Cell B for immediate medical transfer.”', () => {
            const r = skillRoll16('speech', 12);
            if (r.ok) {
              s.joraFreed = true;
              addSolidarity('gate', 2);
              audio.play('skillOk');
              awardXP21(85, 'talking Corrections Officer Barkus into releasing Jora');
              window.refreshZoneMarkers?.();
              speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
                'Halvorsen never sends these transfers on time… fine. Dropping Cell B’s barrier now. Keep her off the main boulevard.',
                [['Watch Jora slip free.', () => { hide(); update('Officer Barkus cycles the yellow force-field! Jora slips out safely toward The Stacks.'); }]]);
            } else {
              addHeat(1, 'Officer Barkus checks his slate and rejects the transfer.');
              audio.play('denied');
              speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
                'My slate shows zero transfer orders from Halvorsen. Step back from the cells, servant.',
                [['Step back.', hide]]);
            }
          }]);
        }
        opts.push(['“Step back.”', hide]);
        return speakAs('Vault City Corrections Center', 'Officer Barkus', 'Vault',
          s.joraFreed
            ? 'Cell B’s empty — medical transfer logged. Move along before the shift sergeant asks questions.'
            : 'This is the Vault City Corrections & Allocation wing. Keep clear of the yellow detention barriers — the Modoc farmhand in Cell B is awaiting Council reallocation.',
          opts);
      }
      if (id === 'prisonerJora') {
        const joraKin = s.origin === 'raided'
          ? ' They pulled you in off a raid too? Then you know what their “voluntary” stamp is worth.'
          : '';
        return speakAs('Vault City Corrections Center', 'Jora', 'Skirt',
          'You’re the Vault 13 servant from the Stacks! They grabbed me off the Modoc road and stamped my bond “voluntary.”' + joraKin + ' If you can trip that yellow relay console behind Barkus, I can make it back to Old Pell’s tunnels.',
          [
            ['“How can I get you past Officer Barkus?”', () => speakAs('Vault City Corrections Center', 'Jora', 'Skirt',
              'Either bluff Barkus with an intake transfer order, cycle the yellow force-field console right behind his desk, or short the capacitor with a wrench. The second that field drops, I’ll make the alley to The Stacks.',
              [['“Hang tight — I’ll get you out.”', hide]])],
            ['“Hang tight — I’ll check the relay console.”', hide]
          ]);
      }
      if (id === 'forceFieldEmitter') {
        if (s.joraFreed) {
          return show('Vault City Corrections Center', 'Force-Field Relay Console',
            'The yellow emitter LEDs blink standby amber. Cell B is open and empty.',
            [['Close.', hide]]);
        }
        const opts = [];
        if (hasSkill('science', 30) || hasStat('IN', 6)) {
          opts.push(['Cycle Cell B emitter into a 30-second diagnostic drop.', () => {
            const r = skillRoll16('science', 15);
            if (r.ok) {
              s.joraFreed = true;
              addSolidarity('gate', 2);
              addHeat(1, 'The yellow force-field flickers out — Jora slips cleanly toward The Stacks!');
              audio.play('skillOk');
              awardXP21(90, 'cycling the Corrections Center yellow force-field');
              window.refreshZoneMarkers?.();
              hide();
            } else {
              audio.play('denied');
              update('The console security lockout holds.');
              show('Vault City Corrections Center', 'Console Lockout', 'The Vault-Tec emitter rejects the diagnostic override.', [['Try again.', () => runZoneAction('vcDowntown', 'forceFieldEmitter')], ['Step back.', hide]]);
            }
          }]);
        }
        if (hasSkill('repair', 30) || state.bag.wrench) {
          opts.push(['Short the secondary capacitor to brown out the barrier.', () => {
            const r = skillRoll16('repair', 15);
            if (r.ok) {
              s.joraFreed = true;
              addSolidarity('bell', 2);
              addHeat(2, 'Sparks pop as the yellow barrier dies — Jora bolts for the door!');
              audio.play('skillOk');
              awardXP21(90, 'shorting the Corrections Center force-field');
              window.refreshZoneMarkers?.();
              hide();
            } else {
              audio.play('denied');
              update('The heavy relay shielding resists.');
              show('Vault City Corrections Center', 'Relay Shielding Held', 'The insulated capacitor shroud deflects your tool before you can bridge the contacts.', [['Try again.', () => runZoneAction('vcDowntown', 'forceFieldEmitter')], ['Step back.', hide]]);
            }
          }]);
        }
        opts.push(['Leave it alone.', hide]);
        return show('Vault City Corrections Center', 'Yellow Force-Field Relay Console',
          'A Vault-Tec detention panel humming with high-voltage current feeding the yellow cell barriers.', opts);
      }
      if (id === 'vault8Guard') {
        return speakAs('Vault 8 Mountain Entrance', 'Vault 8 Gate Guard', 'Vault',
          suitExposed()
            ? 'Vault 8 is restricted to First-Tier Citizens and medical staff. And that yellow 13 on your back isn’t Vault 8 — move along.'
            : 'Vault 8 archives and autodoc bays are strictly Citizen-only. Thirty-two years since the Chosen One walked through this door, and regulations haven’t loosened a millimeter.',
          [
            ['“Why does the NCR want Vault 8 so badly?”', () => speakAs('Vault 8 Mountain Entrance', 'Vault 8 Gate Guard', 'Vault',
              'Pre-war medical autodocs, sterile synthesis bays, and clean water archives. Half the Mojave garrison would trade a year’s pay for what sits behind this blast door — which is why First Citizen Lynette’s successors refuse to open it.',
              [['“Back.”', () => runZoneAction('vcDowntown', 'vault8Guard')], ['“Move along.”', hide]])],
            ['“Move along.”', hide]
          ]);
      }
      if (id === 'vault8Gate') {
        return show('Vault 8 Mountain Entrance', 'Vault 8 Blast Portal',
          'Fluted Art-Deco concrete pillars and pre-war bas-relief panels frame the massive circular Vault 8 doorway cut directly into the mountain rock. The hum of Vault City’s central air scrubbers vibrates through the cobblestones.',
          [['Step back.', hide]]);
      }
      if (id === 'permitClerk') {
        const grantPermit = (xp, replyLine) => {
          s.permitStage = 3;
          state.bag.courierPermit = 1;
          addHeat(-2, 'Municipal Courier Permit (Form 14-A) logged — Vault City patrol Heat drops by 2!');
          addSolidarity('ledger', 1);
          audio.play('skillOk');
          awardXP21(xp, 'obtaining Municipal Courier Permit (Form 14-A)');
          speakAs('Municipal Permits   /   Inner Downtown', 'Permit Clerk Phyllis', 'Skirt', replyLine,
            [['Take Municipal Courier Permit (Form 14-A).', () => { hide(); update('Received Municipal Courier Permit (Form 14-A)! Security Heat reduced by 2.'); }]]);
        };
        if (s.permitStage >= 3) {
          return speakAs('Municipal Permits   /   Inner Downtown', 'Permit Clerk Phyllis', 'Skirt',
            'Your Municipal Courier Permit — Form 14-A — is active, triplicate-indexed, and counter-logged with Security. Do keep your collar plate straight, courier.',
            [['“Good day, Phyllis.”', hide]]);
        }
        const opts = [];
        if (s.permitStage === 0) {
          opts.push(['“Fine — I’ll walk back to the Outer Courtyard and ask Clerk Taggart for Form 14-B.”', () => {
            s.permitStage = 1;
            audio.play('tick');
            hide();
            update('Quest updated: Ask Clerk Taggart in the Outer Courtyard Field Post for a Form 14-B Counter-Stamp.');
          }]);
        }
        if (s.permitStage === 2) {
          opts.push(['“Here’s Clerk Taggart’s signed Form 14-B Counter-Stamp — he says he’s filing a grievance.”', () =>
            grantPermit(85, 'Oh, Taggart always threatens a grievance and never fills out Form 99-C! Very well — here is your triple-stamped Municipal Courier Permit (Form 14-A). Security patrols will stop harassing you on sight.')]);
        }
        if (hasStat('IN', 6) || hasSkill('speech', 45)) {
          opts.push(['“Section 14, Paragraph 4 waives sequential 14-B filing for pre-existing Vault-precedence bonds during an NCR census.”', () => {
            const r = hasStat('IN', 7) ? { ok: true } : skillRoll16('speech', 12);
            if (r.ok) {
              grantPermit(85, 'Wait… let me check Addendum 14-4… goodness, it actually DOES waive sequential 14-B filing during a census! Nobody has cited that paragraph since First Citizen Lynette’s term. Here is your Form 14-A Courier Permit — immaculate work.');
            } else {
              audio.play('denied');
              speakAs('Municipal Permits   /   Inner Downtown', 'Permit Clerk Phyllis', 'Skirt',
                'Nice try, servant, but you transposed Paragraph 4 with Paragraph 9! Bring me Form 14-B from Clerk Taggart in the Courtyard.',
                [['“I’ll check with Taggart.”', () => { if (!s.permitStage) s.permitStage = 1; hide(); }]]);
            }
          }]);
        }
        if (state.bag.notarySeal) {
          opts.push(['Quietly emboss a blank voucher with your Vault City Notary Seal and present Form 14-B.', () =>
            grantPermit(85, 'My word — crisp Courtyard Notary embossing and dry ink! I do love orderly paperwork. Here is your official Municipal Courier Permit (Form 14-A).')]);
        }
        if (state.caps >= 35) {
          opts.push(['“Isn’t there an expedited municipal waiver fee? Here’s thirty-five caps.”', () => {
            state.caps -= 35;
            audio.play('capClink');
            grantPermit(60, 'Ah — an Expedited Provisional Waiver, Schedule C! How refreshing when outer-yard staff read the fee table. Here is your Municipal Courier Permit (Form 14-A).');
          }]);
        }
        opts.push(['“I’ll sort this out later.”', hide]);
        return speakAs('Municipal Permits   /   Inner Downtown', 'Permit Clerk Phyllis', 'Skirt',
          'Vault City Municipal Permits! If you want a Municipal Courier Permit — Form 14-A — to ease Security scrutiny on your collar plate, I require a signed Form 14-B Courtyard Counter-Stamp from Clerk Taggart in the Outer Courtyard Field Post. And yes, before you ask, Taggart’s manual technically requires Form 14-A before issuing Form 14-B. Regulations are regulations.',
          opts);
      }
      if (id === 'patronRegistry') {
        if (s.patronCharterFound) {
          return show('Vault 8 Estate Registry   /   Drawer 09', "Citizen Arden's Estate Charter",
            'Drawer 09 stands unlatched. You already recovered Citizen Arden’s signed Estate Charter — present it to Councilor Adeline Marsh or on the Central Council Chamber floor to challenge Section 9 directly during Lot #09.',
            [['Close.', hide]]);
        }
        const openArdenFile = (xp, how) => {
          s.patronCharterFound = true;
          state.bag.patronCharter = 1;
          audio.play('pickup');
          awardXP21(xp, how);
          show('Vault 8 Estate Registry   /   Drawer 09', "Citizen Arden's Estate Charter Recovered!",
            'Inside Drawer 09 rests a ribbon-sealed probate brief signed by your late patron, Citizen Arden:\n\n' +
            '“Vault City Charter Article IV explicitly bars re-auctioning any Vault-born subject whose Acquisition Intake lacks a notarized Vault 8 witness. Should my estate be liquidated before the Council hears my appeal, Lot #09 is legally entitled to Constitutional Manumission.”\n\n' +
            'Bring Citizen Arden’s Estate Charter into the Central Council Chamber to unlock the Section 9 Legal Challenge during your Second Auction!',
            [['Pocket Citizen Arden’s Estate Charter.', () => { hide(); update('Recovered Citizen Arden’s Estate Charter! New Section 9 Legal Challenge unlocked for Lot #09.'); }]]);
        };
        const opts = [];
        opts.push([
          suitExposed()
            ? 'Hold your Vault 13 jumpsuit collar plate beneath the optical vault-weave scanner.'
            : 'Pull back your jacket collar and hold your Vault 13 collar plate beneath the optical scanner.',
          () => openArdenFile(80, 'opening Citizen Arden’s probate drawer with your Vault 13 collar plate')
        ]);
        if (state.bag.annexCard || hasSkill('science', 20) || hasSkill('lockpick', 25)) {
          opts.push([
            state.bag.annexCard
              ? 'Swipe your Annex Clearance Card to override Drawer 09.'
              : 'Bypass Drawer 09’s probate latch.',
            () => {
              const ok = state.bag.annexCard
                ? true
                : skillRoll16(hasSkill('science', 20) ? 'science' : 'lockpick', 15).ok;
              if (ok) {
                openArdenFile(80, 'recovering Citizen Arden’s Estate Charter from Drawer 09');
              } else {
                audio.play('denied');
                update('Drawer 09’s probate seal holds.');
                show('Vault 8 Estate Registry', 'Probate Latch Held',
                  'The brass probate lock resists your attempt. Wearing your exposed Vault 13 jumpsuit collar plate directly over the optical scanner would trip Arden’s vault-weave release automatically.',
                  [['Try again.', () => runZoneAction('vcDowntown', 'patronRegistry')], ['Step back.', hide]]);
              }
            }
          ]);
        }
        opts.push(['Step back.', hide]);
        return show('Vault 8 Estate Registry   /   Inner Downtown', 'Estate Registry Kiosk — Drawer 09',
          'A brass Vault City probate terminal etched with your late patron’s crest: ESTATE OF CITIZEN ARDEN — LOT #09 BRIEF. An amber Vault-Tec optical weave scanner blinks beside the mechanical drawer latch.',
          opts);
      }
    }

    // Classic Fallout 2 Narrated 4-Slide Act I Epilogue Sequence (zero HUD changes, crisp CRT slides)
    function showAct1Slides(outcomeId, title, outcomeLead) {
      const cellsSummary = (() => {
        const parts = [];
        if (s.raidLedgerDelivered && s.sealDelivered) parts.push('Armed with both the Acquisition Raid Ledger and Vault City’s own Notary Seal, Marta Voss’s Ledger cell forced every Courtyard clerk to print servant names on real parchment.');
        else if (s.raidLedgerDelivered) parts.push('Marta Voss and Tessa circulated copied pages of the Acquisition Raid Ledger across The Stacks, turning hushed rumors into signed petitions.');
        else parts.push('Without hard proof from the Processing Annex, Marta Voss kept The Ledger quiet behind bolted doors, biding her time before the NCR vote.');

        if (s.manifoldStatus === 'mapped' || state.bag.tunnelMap) parts.push('Beneath the brick avenues, Old Pell and Bex ran lantern-lit caravans through the oiled Gecko culvert, smuggling families out past the outer turrets.');
        else if (s.conduitOpened) parts.push('With the Processing Annex floor grate unsealed, Old Pell’s Gate runners gained a quiet supply spine beneath the wall.');

        if (s.manifoldStatus === 'sabotaged' || s.bellRelayReported) parts.push('Kess and Vex watched the darkened relay lamps from the Stacks rooftops, reminding every guard in Combat Armor that Vault City’s light came from Gecko’s pipes.');
        return parts.join('\n\n');
      })();

      const shadowsSummary = (() => {
        const lines = [];
        lines.push(s.joraFreed
          ? 'Freed from Corrections Cell B, Jora returned safely to the Stacks cookfire — a living Modoc witness whose testimony dogged the Acquisition Office all the way to the annexation docket.'
          : 'Inside the Corrections Center, Jora remained behind yellow force-fields while Acquisition clerks calmly stamped another Modoc farmhand “voluntary.”');
        if (s.permitStage >= 3) lines.push('In Inner Downtown, Permit Clerk Phyllis filed your Form 14-A Courier Permit in immaculate triplicate — proof that Vault City’s deadliest labyrinth was still its own stationery.');
        if (s.enclaveFragmentFound) lines.push('In your pack, the Cracked Enclave Relay Fragment still blinked softly on a dead West Coast military band — answering a lone, looping broadcast of “America the Beautiful” somewhere north of Redding.');
        else lines.push('Across the Courtyard, Acquisition guards still whispered “Enclave infiltrators” whenever Heat climbed — unaware that real ghosts in black power armor were already walking the northern roads.');
        return lines.join('\n\n');
      })();

      const suitFooter = suitExposed()
        ? 'You walked through Act I in exposed Vault 13 blue — an unforgotten symbol cutting both ways.'
        : 'You survived Act I with your Vault 13 blue hidden beneath wasteland gear — trading recognition for breathing room.';

      const slides = [
        {
          kicker: 'ACT I EPILOGUE   ·   LOT #09',
          title,
          body: outcomeLead + '\n\nOrigin on record: ' + originLabel(s.origin) + '.\n' + suitFooter,
          foot: 'Vault City Heat: ' + s.heat + '/10   ·   Day 3 of 3'
        },
        {
          kicker: 'ACT I EPILOGUE   ·   THE THREE CELLS',
          title: 'The Stacks Remember Connar',
          body: cellsSummary,
          foot: 'Solidarity — Ledger: ' + s.solidarity.ledger + '  ·  Gate: ' + s.solidarity.gate + '  ·  Bell: ' + s.solidarity.bell
        },
        {
          kicker: 'ACT I EPILOGUE   ·   VAULT CITY SHADOWS',
          title: 'Papers, Prisons & Old World Static',
          body: shadowsSummary,
          foot: s.enclaveFragmentFound ? 'Relic carried into Act II: Cracked Enclave Relay Fragment' : 'Vault City Status: Pre-Annexation Tension'
        },
        {
          kicker: 'ACT II PREVIEW   ·   NORTHERN CALIFORNIA (2274)',
          title: 'The Sixty-Day Annexation Clock',
          body: 'Beyond Vault City’s southern arch gate, the NCR annexation vote sits sixty days away.\n\n' +
                'Gecko’s ghouls hold the power conduit under Harold and his apprentice Sparks. Modoc counts its missing. Redding argues over gold and Mojave drafts. Sheriff Marcus keeps an uneasy peace in Broken Hills. And somewhere past the western hills, thirty-two years after the oil rig burned, remnants in Advanced Power Armor are making their own decisions.\n\n' +
                'You may keep exploring all 8 Vault City locations, test weapons and combat, or save your Act I state for Act II.',
          foot: 'END OF ACT I — SERVANTS OF THE GATE'
        }
      ];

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
        btns.push([idx === slides.length - 1 ? 'Return to Vault City.' : 'Skip Epilogue Slides.', hide]);
        show('Act I Complete   /   The Three Roads', title, '', btns, html);
      };
      renderSlide(0);
    }

    function resolveAct1Auction(outcomeId, title, summary) {
      s.act1Outcome = outcomeId;
      s.day = 3;
      audio.play('skillOk');
      awardXP21(250, 'completing Act I: The Auction (' + title + ')');
      update('ACT I COMPLETE: ' + title + '.');
      showAct1Slides(outcomeId, title, summary);
    }

    function runLiveSecondAuction() {
      const canCharter = !!(s.patronCharterFound || state.bag.patronCharter);
      const canNCR = !!(s.raidLedgerCopied || s.rookBriefed || s.joraFreed);
      const canGate = !!(s.conduitOpened || state.bag.tunnelMap || s.manifoldStatus === 'mapped');
      const canForge = !!(state.bag.notarySeal || s.stampLifted);
      const canBell = !!(s.manifoldStatus === 'sabotaged' || s.bellRelayReported || s.solidarity.bell >= 2);

      const openFloorChoices = () => {
        const ncrReason = s.raidLedgerCopied && s.joraFreed
          ? 'Present both the Acquisition Raid Ledger and Jora’s Modoc testimony for Deputy Commissioner Rook’s NCR Bid.'
          : s.joraFreed && !s.raidLedgerCopied
            ? 'Put Jora’s Modoc raid testimony on the docket and accept Deputy Commissioner Rook’s NCR Bid.'
            : 'Present the Acquisition Raid Ledger and accept Deputy Commissioner Rook’s NCR Bid.';
        const floorIntro =
          'Councilor Corvus snaps his gavel hand down: “Four hundred caps from Municipal Maintenance — assign Subject 13 permanently to outer-wall scrub detail!”\n\n' +
          'Councilor Adeline Marsh rises immediately: “Six hundred caps from the Reformist Caucus — with full Regional Travel Authorization!”' +
          (canNCR ? '\n\nDeputy Commissioner Elias Rook steps up to the brass rail: “The New California Republic objects to Lot #09 pending review of Acquisition Office raid evidence!”' : '') +
          '\n\nSenior Auction Clerk Parris looks straight down from the golden skylight: “Lot #09 — final floor response before the gavel falls.”';

        return show('Central Council Chamber   /   Lot #09 Live Floor', 'The Second Auction — Choose Your Road', floorIntro, [
          ['Accept Councilor Adeline Marsh’s Reformist Bid (Legitimate Vault City travel papers, legally bonded).', () =>
            resolveAct1Auction('reformist', 'Councilor Marsh’s Reformist Bond',
              'Councilor Marsh outbids Councilor Corvus’s hardliners cleanly. Clerk Parris stamps your collar plate with official Reformist regional travel authorization — opening Gecko, Modoc, and Redding legally, even while Vault City still owns your name on paper.')],
          ...(canCharter ? [['Lay Citizen Arden’s Estate Charter on the lectern — invoke Article IV Constitutional Manumission.', () =>
            resolveAct1Auction('charter', 'Section 9 Legal Challenge (Citizen Arden’s Charter)',
              'You lay Citizen Arden’s ribbon-sealed Estate Charter squarely under Clerk Parris’s gavel. Councilor Corvus goes white as Marsh seconds the constitutional motion and Rook enters it straight into NCR diplomatic minutes. Under Vault City’s own Charter Article IV, Lot #09 is declared void — you walk out owning your own papers, bound to neither Council nor Republic.')]] : []),
          ...(canNCR ? [[ncrReason, () =>
            resolveAct1Auction('ncr', 'NCR Annexation Witness (Deputy Commissioner Rook)',
              'Deputy Commissioner Rook slams your Acquisition evidence across the Council table. Outmaneuvered under full gallery eyes, Councilor Corvus yields Lot #09 to the NCR Commission. You leave with an NCR census badge, a paycheck — and the uneasy certainty that you are now evidence in someone else’s treaty.')]] : []),
          ...(canForge ? [['File Forged Manumission Papers embossed with the Vault City Notary Seal.', () =>
            resolveAct1Auction('forged', 'Forged Manumission (Free Wastelander)',
              'Using the brass Notary Seal lifted from the Courtyard Field Post, you file a crisp backdated estate manumission carrying your late patron’s cadence. Clerk Parris checks the embossment, stamps FREE WASTELANDER, and waves you past the gate — valid everywhere until someone audits the Vault 8 archive.')]] : []),
          ...(canGate ? [['Vault the rear Maintenance Escape Hatch into Old Pell’s Gecko Conduit (The Gate).', () => {
            addHeat(4, 'Alarm klaxons wail across Central Council!');
            resolveAct1Auction('gate', 'Old Pell’s Midnight Exodus (The Gate)',
              'Before Clerk Parris can bring the brass gavel down, you vault the velvet stanchion and drop straight down the rear Service Maintenance Hatch into Old Pell and Bex’s waiting arms. Total freedom under the stars — and Vault City bounties posted on every road from Modoc to The Den.');
          }]] : []),
          ...(canBell ? [['Trip the Council Floodlight Relay & trigger Kess’s Bell Blackout (The Bell Uprising).', () => {
            addHeat(6, 'Central Council plunges into darkness as the Gecko relay blows!');
            resolveAct1Auction('bell', 'The Bell’s Blackout Breakout (Kess)',
              'You slam the emerald breaker on the Chamber relay console. Vault City’s floodlights die, turrets drop offline, and Kess’s Bell cell tears the Courtyard gate open in the dark. You walk out free with gunpowder on your sleeves and the city locked down behind you.');
          }]] : []),
          ['Step back from the lectern — speak with the Councilors first.', hide]
        ]);
      };

      return speakAs('Central Council Chamber   /   Lot #09 Convened', 'Auction Clerk Parris', 'Vault',
        'Order in the Chamber! Beneath Vault City Charter Section 9, we convene Estate Liquidation Lot #09 — Subject Vault 13-born, former patron Citizen Arden, deceased. Manner of Acquisition: UNVERIFIED. Floor is now open for Council bids!',
        [
          ['Step forward under the golden skylight to hear the bids.', openFloorChoices],
          ['“Wait — I need a moment with the Councilors first.”', hide]
        ]);
    }

    if (zoneId === 'vcCouncil') {
      if (id === 'councilorMarsh') {
        s.metMarsh = true;
        const charterNote = s.patronCharterFound
          ? ' Wait — you actually recovered Citizen Arden’s signed Estate Charter from Drawer 09? Bring that straight inside the Chamber! With Arden’s brief in your hands, you can challenge Section 9 directly on the floor.'
          : ' If you haven’t checked the Vault 8 Estate Registry Kiosk back in Inner Downtown yet, Arden left a probate brief in Drawer 09 that could turn this whole hearing upside down.';
        return speakAs('Central Council Plaza', 'Councilor Adeline Marsh', 'Skirt',
          'Your late patron Citizen Arden was a colleague of mine. They bought your Vault 13 bond to prove Section 9’s “UNVERIFIED” loophole was unconstitutional. Now hardliner Councilor Corvus wants you auctioned to outer maintenance before the NCR finishes its census.' + charterNote,
          [
            ['“Enter Central Council Chamber now for the Second Auction.”', () => { hide(); window.travelToZone('vcCouncilChamber', [940, 530]); }],
            ['“Why did Vault City never fear Vault 13?”', () => speakAs('Central Council Plaza', 'Councilor Adeline Marsh', 'Skirt',
              'Because Vault City’s myth requires being the ONLY true vault civilization. Vault 13 is a distant rumor to the Council — no army, no treaty, nobody coming over the hills to claim an unclassified vault-born.',
              [['“Understood.”', () => runZoneAction('vcCouncil', 'councilorMarsh')]])],
            ['“I need more time to prepare.”', hide]
          ]);
      }
      if (id === 'councilGuard') {
        return speakAs('Central Council Plaza', 'Council Honor Guard', 'Vault',
          'Central Council Chamber is in pre-annexation session. Re-auction Lot #09 may pass through the silver airlock when ready.',
          [
            ['“I’m Lot #09 — open the airlock to Central Council Chamber.”', () => { hide(); window.travelToZone('vcCouncilChamber', [940, 530]); }],
            ['“Where is Councilor Adeline Marsh?”', () => speakAs('Central Council Plaza', 'Council Honor Guard', 'Vault',
              'Standing just west of the entrance pillars reviewing estate files. You can also speak with her inside the Chamber before Clerk Parris bangs the gavel.',
              [['“Understood.”', hide]])],
            ['“Step back.”', hide]
          ]);
      }
      if (id === 'auctionPodium') {
        hide();
        return window.travelToZone('vcCouncilChamber', [940, 530]);
      }
    }

    if (zoneId === 'vcCouncilChamber') {
      if (id === 'chamberExitDoor') {
        hide();
        return window.travelToZone('vcCouncil', [650, 485]);
      }
      if (id === 'auctionClerk' || id === 'auctionLectern') {
        return runLiveSecondAuction();
      }
      if (id === 'chamberMarsh') {
        const marshOrigin = s.origin === 'voluntary'
          ? 'Leaving Vault 13 voluntarily makes Corvus’s “salvage” claim even thinner. '
          : s.origin === 'raided'
            ? 'If Acquisition took you in an unlogged raid, Rook’s Republic will have a field day with Corvus. '
            : '';
        return speakAs('Central Council Chamber   /   Dais', 'Councilor Adeline Marsh', 'Skirt',
          marshOrigin + (s.patronCharterFound
            ? 'You brought Citizen Arden’s Estate Charter! Step up to Auction Clerk Parris whenever you’re ready — lay that charter across the lectern and I will second your Article IV challenge myself.'
            : 'Corvus is opening at four hundred caps for outer-wall maintenance. I will counter at six hundred with regional travel papers — or if you’ve uncovered another lever, step up to Auction Clerk Parris when you’re ready.'),
          [
            ['“Let’s begin Lot #09 now.”', runLiveSecondAuction],
            ['“Give me a moment to look around the Chamber.”', hide]
          ]);
      }
      if (id === 'chamberCorvus') {
        return speakAs('Central Council Chamber   /   First-Citizen Bloc', 'Councilor Corvus', 'Vault',
          suitExposed()
            ? 'Wearing Vault 13 colors inside First Citizen Lynette’s own Council Chamber… outrageous. Four hundred caps puts you back behind the outer perimeter fence where unclassified salvage belongs, before the NCR ruins this city.'
            : 'Covering your issue jumpsuit won’t change your file, Lot #09. Vault City survived thirty-two years by keeping strict registry lines, not handing citizenship to every wasteland stray the NCR wants to count.',
          [
            ...(s.patronCharterFound ? [['“Wait until you see Citizen Arden’s Estate Charter under Article IV, Councilor.”', () => speakAs('Central Council Chamber   /   First-Citizen Bloc', 'Councilor Corvus', 'Vault',
              'Arden’s drawer was supposed to be sealed pending probate! Step up to the lectern if you dare — the Council won’t let a dead reformist’s parchment upend Section 9!',
              [['“We’ll see on the floor.”', hide]])]] : []),
            ['“Save your speech for the gavel.”', hide]
          ]);
      }
      if (id === 'chamberRook') {
        const readyNCR = !!(s.raidLedgerCopied || s.rookBriefed || s.joraFreed);
        return speakAs('Central Council Chamber   /   NCR Observer Rail', 'Deputy Commissioner Rook', 'Vest',
          readyNCR
            ? 'My diplomatic pouch is open and the stenographer is rolling. Step up to Clerk Parris and introduce your Acquisition evidence — the moment you nod, I’ll outbid Corvus on behalf of the Republic.'
            : 'Without hard documentation of Acquisition raids — either the Annex Raid Ledger or live witness testimony like Jora from Corrections — my hands are tied by treaty protocol. I’m watching the floor either way.',
          [
            ['“I’ll meet you at the lectern.”', hide]
          ]);
      }
      if (id === 'chamberHatch') {
        const canGate = !!(s.conduitOpened || state.bag.tunnelMap || s.manifoldStatus === 'mapped');
        if (canGate) {
          return show('Central Council Chamber', 'Service Maintenance Escape Hatch',
            'Old Pell’s chalk arrow is scratched faintly beside the hazard bolt! The shaft directly beneath this floor grate connects to the Gecko Maintenance Conduit.',
            [
              ['Drop down the Escape Hatch now — launch Old Pell’s Midnight Exodus (Act I Climax).', () => {
                addHeat(4, 'Alarm klaxons wail across Central Council!');
                resolveAct1Auction('gate', 'Old Pell’s Midnight Exodus (The Gate)',
                  'While Clerk Parris shuffles Lot #09’s docket, you pop the rear Service Maintenance Hatch and drop straight down into Old Pell and Bex’s waiting arms. Total freedom under the stars — and Vault City bounties posted on every road from Modoc to The Den.');
              }],
              ['Leave it ready for now.', hide]
            ]);
        }
        return show('Central Council Chamber', 'Service Maintenance Escape Hatch',
          'A heavy hazard-striped floor grate bolted into the rear-left slate tiles. Without Old Pell’s Gecko Conduit unsealed or Connar’s Tunnel Chalk Map, dropping blind into the dark shafts would be a dead end.',
          [['Step back.', hide]]);
      }
      if (id === 'chamberRelay') {
        const canBell = !!(s.manifoldStatus === 'sabotaged' || s.bellRelayReported || s.solidarity.bell >= 2);
        if (canBell) {
          return show('Central Council Chamber', 'Council Floodlight & Shutter Relay Console',
            'The emerald CRT flashes an amber overload icon — your Gecko conduit trip jumper is armed and live! Throwing the main breaker kills every floodlight and perimeter turret in Vault City.',
            [
              ['Throw the main breaker now — trigger Kess’s Bell Blackout (Act I Climax).', () => {
                addHeat(6, 'Central Council plunges into darkness as the Gecko relay blows!');
                resolveAct1Auction('bell', 'The Bell’s Blackout Breakout (Kess)',
                  'You throw the emerald Chamber breaker. Vault City’s skylight shutters lock, Courtyard floodlights die, and Kess’s Bell cell storms the gate in the dark. You walk out free with gunpowder on your sleeves and the city locked down behind you.');
              }],
              ['Wait for the right moment.', hide]
            ]);
        }
        return show('Central Council Chamber', 'Council Floodlight & Shutter Relay Console',
          'An emerald-screen Vault City power terminal showing 78% grid draw from Gecko’s reactor conduit. Rigging the Gecko Power Conduit Manifold down in the Maintenance Tunnels would let The Bell drop the entire grid from right here.',
          [['Step back.', hide]]);
      }
    }
  };

  // 13c. Vault City Caste Access Matrix guard & World Map exit handler
  window.checkZoneExitAccess = function checkZoneExitAccess(ex) {
    const s = st();
    if (ex.kind === 'world') {
      audio.play('ui');
      show('World Map   /   Northern California (2274)', 'Leaving Vault City — Act II Preview',
        'Beyond Vault City’s southern arch gate lies the Northern California wasteland (Act II — 60-day NCR Annexation Clock):\n\n' +
        '• GECKO — Ghoul reactor town powering Vault City’s grid (Harold & Sparks).\n' +
        '• MODOC & KLAMATH — Raided farming villages and smuggling trails.\n' +
        '• THE DEN & NEW RENO — Slaver rings, caravan brokers, and crime families.\n' +
        '• REDDING & BROKEN HILLS — NCR gold mines, Mojave war veterans, and Sheriff Marcus.\n\n' +
        'Resolve your Day-3 Second Auction inside Vault City first — Act II regional travel opens once Act I is complete.',
        [['Return inside Vault City.', hide]]);
      return false;
    }
    if (ex.requireAccess === 'downtown' && !s.downtownCleared && !state.bag.downtownPass) {
      audio.play('denied');
      update('Sergeant Stark blocks the Inner City avenue: “Day Pass or Annex clearance required for Downtown.”');
      window.runZoneAction('outerCourtyard', 'innerGateGuard');
      return false;
    }
    return true;
  };

  // 14. Update Steal target names & Gate Guard Vance's pocket (carries Annex Clearance Card!)
  name22 = function (id) {
    return id === 'walker21' ? 'Kess' : id === 'keeper' ? N.keeper.name : (targets[id]?.name || id);
  };
  const origPockets22 = pockets22;
  pockets22 = function (id) {
    if (id === 'keeper' && !state.bag.annexCard) {
      state.merchants ??= {};
      state.merchants.keeper ??= { annexCard: 1, caps: 30 };
    }
    return origPockets22(id);
  };

  // 15. Objective & Real Pip-Boy 2000 Green-CRT Modal (ZERO transparent buttons, ZERO HUD additions!)
  objective = function () {
    const s = st();
    if (state.combat?.active) return ['Survive combat.', ''];
    if (!s.metToma) return ['Check on Toma beneath the shack awning', 'dose'];
    if (!state.bag.connarLedger) return ["Unlock Connar's Locker beside the fence", 'cache'];
    if (!s.annexAccess && !state.bag.annexCard) return ['Gain access to Servant Processing Annex', 'keeper'];
    if (!s.raidLedgerCopied && !s.conduitOpened) return ['Copy Raid Ledger or unseal Conduit in Annex', 'hatch'];
    if (!s.act1Outcome) return ['Clear the Inner City Gate & face the Second Auction at Central Council', 'cook'];
    return ['Act I complete — explore Vault City freely', ''];
  };

  openPipBoy21 = function (tab = pipTab21) {
    if (!ready || gate18) return;
    pipTab21 = tab;
    startAudio(); audio.play('ui');
    const s = st();
    const clk = formatClock21();
    const timeStr = typeof clk === 'object' ? clk.time : String(clk);
    const dateStr = 'DAY ' + s.day + ' · 2274';
    const quests = [
      { title: 'Three Days — Intake Roll Call', done: s.audited, note: 'Speak with Clerk Halvorsen near the Checkpoint Terminal.' },
      { title: "Connar's Ledger", done: !!state.bag.connarLedger, note: 'Check on Toma beneath the shack awning and unlock Connar’s Locker.' },
      { title: 'The Ledger — Raid Schedules & Notary Seal (Marta Voss)', done: !!(s.raidLedgerCopied && s.stampLifted), note: 'Copy the Raid Ledger in the Processing Annex and acquire the Vault City Notary Seal from the Outer Courtyard Field Post (unguarded after 20:00!).' },
      { title: 'The Gate — Gecko Conduit & Tunnel Route (Old Pell)', done: !!(s.conduitOpened && s.manifoldStatus), note: 'Unseal the Annex floor hatch or climb down Rico’s cellar in The Stacks to inspect the Gecko Power Conduit.' },
      { title: "The Late Patron's Papers — Citizen Arden's Charter", done: !!s.patronCharterFound, note: 'Inspect Drawer 09 at the Vault 8 Estate Registry Kiosk in Inner Downtown to uncover Arden’s Section 9 challenge.' },
      { title: 'The Permit Loop — Form 14-B / Form 14-A', done: s.permitStage >= 3, note: 'Speak with Permit Clerk Phyllis in Inner Downtown to secure a Municipal Courier Permit (-2 Heat).' },
      ...(s.heat >= 4 || s.loyaltyTestDone ? [{ title: 'The Loyalty Test — Enclave Salvage Warrant', done: !!s.loyaltyTestDone, note: 'Confront Acquisition Inspector Krell in the Outer Courtyard over the high-Heat salvage warrant.' }] : []),
      { title: 'Inner City — Central Council Chamber & Second Auction', done: !!s.act1Outcome, note: 'Enter the Central Council Chamber through the silver airlock on Council Plaza and decide Lot #09.' }
    ];
    const papers = ['bondReceipt', 'workPass', 'connarKey', 'connarLedger', 'raidLedger', 'annexCard', 'notarySeal', 'tunnelMap', 'downtownPass', 'patronCharter', 'courierPermit', 'enclaveFragment']
      .filter(k => state.bag[k]).map(k => goods[k].name);
    let crtHtml = '';
    if (tab === 'status') {
      crtHtml = '<h4>Act I — Vault City Status</h4>' +
        quests.map(q =>
          '<div class="pip21-quest ' + (q.done ? 'done21' : '') + '"><strong>' + (q.done ? '✓ ' : '• ') + q.title + '</strong><span>' + q.note + '</span></div>'
        ).join('') +
        '<div class="pip21-archive"><b>File &amp; Standing (' + dateStr + ' · ' + (window.isNight2274() ? 'NIGHT SHIFT' : 'DAY SHIFT') + ')</b>' +
        'Origin: ' + originLabel(s.origin) + '<br>' +
        'Garment: ' + (suitExposed() ? 'Exposed Vault 13 Jumpsuit (high Citizen scrutiny, low Stacks trust)' : 'Covered (' + outfit() + ')') + '<br>' +
        'Papers: ' + (papers.length ? papers.join(' · ') : 'None') + '<br>' +
        'Vault City Heat: ' + s.heat + '/10 · Ledger: ' + s.solidarity.ledger + ' · Gate: ' + s.solidarity.gate + ' · Bell: ' + s.solidarity.bell +
        (s.act1Outcome ? '<br>Act I Outcome: ' + s.act1Outcome.toUpperCase() : '') +
        '</div>';
    } else if (tab === 'map') {
      const zNow = window.ACTIVE_ZONE_ID || 'processingGate';
      const zones = [
        ['processingGate', 'Processing & Stacks Gate', true],
        ['outerCourtyard', 'Outer Courtyard', true],
        ['stacksTenements', 'The Stacks Tenements', true],
        ['maintenanceTunnels', 'Vault 8 Maintenance Tunnels', true],
        ['processingAnnex', 'Servant Processing Annex', !!(s.annexAccess || state.bag.annexCard)],
        ['vcDowntown', 'Inner Downtown & Corrections', !!(s.downtownCleared || state.bag.downtownPass)],
        ['vcCouncil', 'Central Council Plaza', !!(s.downtownCleared || state.bag.downtownPass)],
        ['vcCouncilChamber', 'Central Council Chamber', !!(s.downtownCleared || state.bag.downtownPass)]
      ];
      crtHtml = '<h4>Vault City — Automaps (2274)</h4>' +
        '<div class="pip21-restgrid">' +
        zones.filter(([, , open]) => open).map(([id, lbl]) =>
          '<button type="button" data-travel="' + id + '">' + (zNow === id ? '▶ ' : '') + lbl + '</button>'
        ).join('') +
        '</div>' +
        '<div class="pip21-archive" style="margin-top:10px"><b>Regional Travel Notes</b>' +
        '• Green Exit Grids connect Vault City districts on foot.<br>' +
        '• Red/Brown Exit Grids at the outer arch gate lead to the Northern California World Map.<br>' +
        '• Inner City requires a Day Pass, Notary Seal, or Annex clearance from Sergeant Stark in the Outer Courtyard.' +
        '</div>';
    } else if (tab === 'rest') {
      crtHtml = '<h4>Alarm Clock &amp; Rest</h4>' +
        '<p class="pip21-log">Rest to recover HP or time your moves around Vault City shift schedules (Courtyard Field Post Clerk Taggart clocks off at 20:00).</p>' +
        '<div class="pip21-restgrid">' +
        '<button type="button" data-rest="1">Rest 1 hour</button>' +
        '<button type="button" data-rest="4">Rest 4 hours</button>' +
        '<button type="button" data-rest="night">Wait until nightfall (21:00)</button>' +
        '<button type="button" data-rest="morning">Wait until morning (07:00)</button>' +
        '<button type="button" data-rest="0">Rest until healed</button>' +
        '</div>';
    } else {
      crtHtml = '<h4>Vault City Archives</h4>' +
        '<div class="pip21-archive"><b>Emergency Labor Statute, Sec. 9</b>Unclaimed vault-born individuals lacking Vault 8 Citizenship or NCR Registry are classified as Vault-Precedence Salvage. Damaging or altering issued Vault jumpsuits is a Class II infraction.</div>' +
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
    pane.querySelectorAll('[data-travel]').forEach(b => b.onclick = () => {
      if (inBattle()) return warn('Finish combat before traveling.');
      const dest = b.dataset.travel;
      hide();
      if (typeof window.travelToZone === 'function') window.travelToZone(dest);
    });
    pane.querySelectorAll('[data-rest]').forEach(b => b.onclick = () => {
      if (inBattle()) return warn('Cannot rest in combat.');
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
        const hrs = raw > 0 ? raw : Math.max(1, Math.ceil((state.maxHP - state.hp) / 6));
        deltaMin = hrs * 60;
      }
      const hrs = Math.max(1, Math.round(deltaMin / 60));
      const prevDay = Math.floor(state.clockMin / 1440);
      state.clockMin += deltaMin;
      if (Math.floor(state.clockMin / 1440) > prevDay) st().day = Math.min(3, st().day + 1);
      state.hp = Math.min(state.maxHP, state.hp + hrs * 6);
      renderVitals(); syncSky21();
      window.refreshZoneMarkers?.();
      if (typeof renderScene16 === 'function') renderScene16();
      audio.play('skillOk');
      const clkNow = formatClock21();
      update('Rested ' + hrs + 'h. Clock: ' + (clkNow.time || clkNow) + ' (' + (window.isNight2274() ? 'Night shift' : 'Day shift') + ', Day ' + st().day + ' of 3).');
      openPipBoy21('rest');
    });
  };

  // 15b. Zone-aware Servants of the Gate ambient barks (zero leftover Pump Station lines!)
  tickFloats16 = function (dt) {
    if (!dt) return;
    floats16 = floats16.filter(fl => (fl.age += dt) < fl.span);
    if (!ready || state.room || inBattle() || modal.open || state.ending || reduced || gate18) return;
    nextBark16 -= dt;
    if (nextBark16 > 0) return;
    nextBark16 = 11 + Math.random() * 7;
    const zId = window.ACTIVE_ZONE_ID || 'processingGate';
    let pool = [];
    if (zId === 'processingGate') {
      pool = [
        [crew[0], 'Keep the petitions off the curb.'],
        [crew[1], 'Watch the grate at nightfall.'],
        [crew[2], 'Lot #09: UNVERIFIED…'],
        [npc, 'Keep your collar plate visible.'],
        ...(typeof walker19 === 'object' ? [[walker19, 'Guards double-shifted the gate.']] : []),
        ...(hasHostile() ? [[state.combat.foe, '*Hiss*']] : [])
      ];
    } else {
      const actors = window.SERVANTS_ZONES?.[zId]?.zoneActors || [];
      const linesById = {
        courtyardTrader: window.isNight2274() ? 'Quiet shift — Field Post clerks knocked off at twenty hundred.' : 'Fresh gecko steaks and brass wire!',
        inspectorKrell: 'Enclave salvage sweep — collar plates ready!',
        innerGateGuard: 'Day Passes ready for inspection.',
        tessaStacks: 'Names on paper beat clubs in the dark.',
        ricoStacks: 'Chalk marks stay dry under the barrel.',
        vexStacks: 'Three days till the auction gavel.',
        joraStacks: 'Good to breathe free air again.',
        tunnelRunner: 'Gecko conduit pressure holding steady.',
        deputyRook: 'Sixty days to the annexation vote…',
        permitClerk: 'Form 14-A requires Form 14-B!',
        vault8Guard: 'Citizens only past the Vault 8 seal.',
        councilorMarsh: 'Orderly reform, or none at all.',
        councilGuard: 'Central Council is in session.',
        auctionClerk: 'Lot #09 — please approach the lectern.',
        chamberMarsh: 'Stand steady under the skylight.',
        chamberCorvus: 'Section 9 shall not be diluted.',
        chamberRook: 'NCR Commission is recording every word.'
      };
      for (const a of actors) {
        if (a.hiddenWhen && a.hiddenWhen()) continue;
        if (a.showWhen && !a.showWhen()) continue;
        if (!a.buildingId && linesById[a.id]) pool.push([a, linesById[a.id]]);
      }
    }
    if (!pool.length) return;
    const [who, line] = pool[Math.floor(Math.random() * pool.length)];
    if (who) spawnFloat16(who, line, 'bark');
  };

  // 16. Custom Opening Log Message on restart() & initial boot state
  const origRestart = restart;
  restart = function () {
    origRestart();
    state.history = [];
    update('2274 — Vault City, Servant Processing. Three days until your second auction.');
    update('Your file reads: Vault 13-born. Manner of Acquisition: UNVERIFIED.');
    update('Check on Toma beneath the shack awning, or speak with Clerk Halvorsen by the terminal.');
  };

  state = newLoadout();
  resetField();
  initCombat();
  positionFoe();
};
