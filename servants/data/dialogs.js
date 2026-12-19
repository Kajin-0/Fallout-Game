'use strict';
// === Servants of the Gate — Act I Day 1 Dialogs, Quests & Story Module ===
// Strictly preserves the Build 37 HUD (ZERO HUD additions) and all Build 37 mechanics.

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
  .lootArt.paper37{display:grid;place-items:center;background:none!important}.lootArt.paper37 svg{width:82%;height:82%;filter:drop-shadow(1px 2px 2px #000b)}`;
  document.head.appendChild(paperStyle);

  // 2. Helper: point-in-polygon for clean multi-zone hex grids
  function inPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[j];
      if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    return inside;
  }

  function rebuildZoneCells() {
    const outZ = Z.processingGate;
    const inZ = Z.processingAnnex;

    // Position Gate Guard Vance (keeper)
    npc.x = N.keeper.x;
    npc.y = N.keeper.y;
    npc.skin = N.keeper.skin;

    // Rebuild outdoor walkable hexes for vc_processing_gate.webp
    cells.length = 0;
    for (let row = 0; row <= 14; row++) {
      for (let col = 0; col <= 19; col++) {
        const x = 75 + col * 84 + (row % 2) * 42;
        const y = 390 + row * 40;
        if (inPoly(x, y, outZ.walkPoly) && dist(x - npc.x, y - npc.y) > 85) {
          cells.push({ x, y, col, row });
        }
      }
    }
    cells.forEach(c => {
      c.near = cells.filter(b => b !== c && Math.abs(b.y - c.y) <= 42 && Math.abs(b.x - c.x) <= 86);
    });

    // Rebuild indoor walkable hexes for vc_processing_annex.webp
    house.length = 0;
    for (let row = 0; row <= 13; row++) {
      for (let col = 0; col <= 19; col++) {
        const x = 75 + col * 84 + (row % 2) * 42;
        const y = 330 + row * 40;
        if (inPoly(x, y, inZ.walkPoly)) {
          house.push({ x, y, col, row });
        }
      }
    }
    house.forEach(c => {
      c.near = house.filter(b => b !== c && Math.abs(b.y - c.y) <= 42 && Math.abs(b.x - c.x) <= 86);
    });

    // Update outdoor targets & indoor fittings
    for (const [id, spec] of Object.entries(outZ.targets)) {
      if (targets[id]) {
        Object.assign(targets[id], spec);
        targets[id].cell = nearest(...spec.anchor);
      }
    }
    for (const [id, spec] of Object.entries(inZ.fittings)) {
      if (fittings[id]) {
        Object.assign(fittings[id], spec);
        fittings[id].cell = indoors(...spec.anchor);
      }
    }

    // Update crew cast (Marta Voss, Old Pell, Clerk Halvorsen)
    for (let i = 0; i < crew.length && i < N.stations.length; i++) {
      const def = N.stations[i];
      const t = crew[i];
      Object.assign(t, def, { label: 'Talk to ' + def.name });
      t.cell = nearest(...def.anchor);
      resetWorker(t);
    }

    // Update wandering NPC (Kess — The Bell)
    Object.assign(walker19, {
      skin: N.walker.skin,
      lo: N.walker.lo,
      hi: N.walker.hi,
      feet: N.walker.feet,
      scale: N.walker.scale
    });
    resetWalker19();

    // Update clean target display names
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
    }
    for (const t of crew) t.cell = nearest(...t.anchor);
  };

  // 3. Story state helpers (Zero HUD changes!)
  function st() {
    if (!state.story) state.story = structuredClone(window.SERVANTS_START_LOADOUT.story);
    return state.story;
  }
  function suitExposed() {
    return playerSkin() === 'Vault';
  }
  function addHeat(n, reason) {
    const s = st();
    s.heat = Math.max(0, Math.min(10, s.heat + n));
    if (reason) update(reason);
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

  const origResetField = resetField;
  resetField = function () {
    window.ACTIVE_ZONE_ID = 'processingGate';
    if (typeof window.setWorldSize === 'function') window.setWorldSize(Z.processingGate.width, Z.processingGate.height);
    rebuildZoneCells();
    const z = Z.processingGate;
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
    route = []; particles = []; plan = null; pointer = null;
    pan = portrait ? (836 - (start.x + npc.x) / 2) * sceneScale : 0;
    setSize(armorSize);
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

  // Perimeter Radscorpion stays passive while you explore Vault City unless you provoke it or walk right into the breach!
  const origCheckHostile = checkHostileRange;
  checkHostileRange = function () {
    if (state.room || inBattle() || !hasHostile() || state.hp <= 0 || state.ending || modal.open) return false;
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

  // Update crossDoor spawn inside Processing Annex / back outside Gate via unified travelToZone router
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

  // 5. Dialogue UI helper (reuses exact Fallout 2 speaker dialogue window)
  function speakAs(eyebrow, name, portraitSkin, lines, choices) {
    show(eyebrow, name, '', choices,
      '<div class="talkrow"><div class="radio"><canvas id="speaker" width="400" height="440"></canvas></div><p>“' + lines + '”</p></div>', 'dialogue');
    const pSkin = ['Enclave', 'Vault', 'Vest', 'Skirt'].includes(portraitSkin) ? portraitSkin : 'Vault';
    speakerPortrait(pSkin);
  }

  // 6. Origin Question Sub-Dialog (sets hidden `origin` flag cleanly)
  function askOriginDialog(askerName, portraitSkin, onDone) {
    const pick = (code, reply) => {
      st().origin = code;
      audio.play('skillOk');
      update('Origin recorded: ' + originLabel(code) + '.');
      onDone(code, reply);
    };
    speakAs('Origin   /   UNVERIFIED File', askerName, portraitSkin,
      'Your intake file just says Vault 13 — UNVERIFIED. How does someone in a Vault 13 suit end up tagged for a Vault City auction?',
      [
        ['“I walked out on my own. Bad road, worse luck.”', () => pick('voluntary', 'Walked out voluntarily? Citizens won’t believe a word of it — Marta might.')],
        ['“Acquisition patrol hit our camp before dawn.”', () => pick('raided', 'Another raid off the books. Old Pell will want to hear that.')],
        ['“Slavers hauled me east from the Den and sold the paper.”', () => pick('slaver', 'Den collars always end up stamped neat in Vault City.')],
        ['“Born outside. My parents kept the suit.”', () => pick('outsideBorn', 'Hand-me-down blue. Still makes the guards twitch.')],
        ['“I don’t remember. Just woke up in processing.”', () => pick('dontRemember', 'Doesn’t matter what they wrote down. You’re still breathing.')]
      ]
    );
  }

  // 7. Dying Servant Toma (Stacks Alcove — `dose` hotspot)
  function talkToma() {
    const s = st();
    if (s.metToma) {
      return show('Stacks Alcove', 'Toma', 'Toma lies quiet beneath the tarp. You already took Connar’s brass key and his spare Stimpak.', [['Step back.', hide]]);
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
        (extraLine ? extraLine + ' ' : '') + 'Take this brass key… Connar’s locker, right behind these tarps. His ledger’s still inside — Marta Voss, Old Pell, Kess. Three cells pretending to be one. And take my Stimpak. Don’t let the auction clerk finish what the patrol started.',
        [['“I won’t waste it.” (Take Connar’s Key & Stimpak)', () => { hide(); update('Received Connar’s Locker Key and a Stimpak. Unlock Connar’s Locker in the alcove.'); }, 'gold']]
      );
    };
    if (s.origin === 'unverified') {
      askOriginDialog('Toma', 'Vest', (_, reply) => finishToma(reply));
    } else {
      finishToma('You’re wearing their blue, friend — careful who sees it in the Stacks.');
    }
  }
  collect20 = talkToma;

  const origSyncDose20 = syncDose20;
  syncDose20 = function () {
    origSyncDose20();
    const el = $('#dose20');
    if (el && targets.dose) {
      el.style.left = (targets.dose.x - 27) + 'px';
      el.style.top = (targets.dose.y - 27) + 'px';
    }
  };

  const origUseItem = useItem;
  useItem = function (id) {
    if (goods[id]?.kind === 'Papers') {
      startAudio(); audio.play('ui');
      return show('Papers   /   Vault City', goods[id].name, goods[id].description, [['Put away.', hide, 'gold']]);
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
        return show('Stacks Alcove', "Connar's Locker", 'A dented grey locker bolted to the shack wall. A scarred brass padlock holds the doors shut.', [
          ['[Lockpick ' + skillVal16('lockpick') + '%] Pick the brass padlock.', () => {
            const r = rollSkill16('lockpick', 10);
            if (r.ok) {
              s.lockerUnlocked = true;
              audio.play('skillOk');
              awardXP21(25, "picking Connar's locker");
              hide();
              openCacheLoot();
            } else {
              audio.play('denied');
              update('Lockpick (' + r.val + '%): The rusted tumblers resist. Check the dying servant nearby for the key.');
            }
          }, 'gold'],
          ['Leave it locked.', hide]
        ]);
      }
    }
    openCacheLoot();
  };

  function openCacheLoot() {
    state.searched = true;
    // Reuse classic Build 28 instant-Take-All loot container UI for Connar's Locker!
    if (!state.cacheBag) state.cacheBag = structuredClone(window.SERVANTS_START_LOADOUT.cacheBag);
    if (!st().stacksStocked) {
      for (const [id,n] of Object.entries(window.SERVANTS_STORES.stacks)) {
        state.cacheBag[id] = (state.cacheBag[id] || 0) + n;
      }
      st().stacksStocked = true;
    }
    loot22('cache', "Connar's Locker", state.cacheBag);
  }

  // 9. Gate Guard Vance (`keeper`)
  talk = function () {
    const s = st();
    const exposed = suitExposed();
    const intro = exposed
      ? 'Hold it, 13. Your collar plate says UNVERIFIED — auction pending in three days. Wearing vault blue near the Annex gate makes the Council nervous. State your business.'
      : 'Stop at the yellow line. Servant work pass and collar plate — let’s see them. Covering your issue suit doesn’t erase your file.';
    const choices = [];
    if (!s.annexAccess) {
      if (exposed) {
        choices.push([
          '[Vault 13 Suit + Speech ' + skillVal16('speech') + '%] “Utility maintenance detail — Vault 8 conduit inspection.”',
          () => {
            const r = rollSkill16('speech', 15);
            if (r.ok) {
              s.annexAccess = true;
              state.bag.annexCard = 1;
              audio.play('skillOk');
              awardXP21(50, 'bluffing past Gate Guard Vance in Vault blue');
              speakAs('Vault City Patrol', 'Gate Guard Vance', 'Enclave',
                'Hmph. Looks like standard utility cut to me… fine. Take this temporary Annex card and don’t touch the Citizen files.',
                [['Take Annex Clearance Card.', () => { hide(); update('Received Annex Clearance Card. Enter the Servant Processing Gate.'); }, 'gold']]);
            } else {
              addHeat(1, 'Speech (' + r.val + '%): Vance scowls — Heat increased.');
              speakAs('Vault City Patrol', 'Gate Guard Vance', 'Enclave',
                'Nice try, 13. Vault 8 techs don’t wear collar plates. Back behind the yellow line before I log an incident.',
                [['Step back.', hide]]);
            }
          }, 'gold'
        ]);
      }
      choices.push([
        '[Barter ' + skillVal16('barter') + '% · 25 Caps] “Twenty-five caps says the Annex door stayed unlatched.”',
        () => {
          if (state.caps < 25) { audio.play('denied'); return update('You need 25 caps.'); }
          const r = rollSkill16('barter', 10);
          if (r.ok) {
            state.caps -= 25;
            s.annexAccess = true;
            state.bag.annexCard = 1;
            audio.play('capClink');
            awardXP21(40, 'bribing Gate Guard Vance');
            speakAs('Vault City Patrol', 'Gate Guard Vance', 'Enclave',
              'Five minutes inside. If Clerk Halvorsen catches you near the raid files, I never saw you.',
              [['Pocket the Annex card.', () => { hide(); update('Paid 25 caps for an Annex Clearance Card.'); }, 'gold']]);
          } else {
            addHeat(1, 'Barter (' + r.val + '%): Vance refuses the bribe.');
            speakAs('Vault City Patrol', 'Gate Guard Vance', 'Enclave',
              'Trying to bribe Vault City Security? Keep walking, servant.', [['Back off.', hide]]);
          }
        }
      ]);
      choices.push([
        '“What’s that scorpion doing by the east fence?”',
        () => speakAs('Vault City Patrol', 'Gate Guard Vance', 'Enclave',
          'Perimeter pest crept under the wire. Unless it crosses the yellow line, it’s servant detail — not mine. Stay clear unless you’re looking for a fight.',
          [['Understood.', hide]])
      ]);
    } else {
      choices.push(['“Just passing through to the Annex.”', () => { hide(); update('Vance nods toward the iron gate.'); }]);
    }
    choices.push(['“Never mind.”', hide]);
    speakAs('Vault City Patrol   /   Checkpoint', 'Gate Guard Vance', 'Enclave', intro, choices);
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
      const line = exposed
        ? 'Ah — Subject 13. Emergency Labor Statute, Section 9. Manner of Acquisition: UNVERIFIED. Your late patron’s estate reverted cleanly. Re-auction in three days. And please do not alter your vault-precedence garment; damaging vault property carries penalties.'
        : 'Subject 13? You’ve covered your vault-precedence jumpsuit. Technically an infraction under Code 4B, though I have sixty files ahead of yours. Your re-auction stands at three days.';
      const choices = [];
      if (s.origin === 'unverified') {
        choices.push(['“My file says UNVERIFIED. Let me tell you how I got here.”', () => {
          askOriginDialog('Clerk Halvorsen', 'Vault', (_, reply) => {
            speakAs('Acquisition Office', 'Clerk Halvorsen', 'Vault',
              reply + ' Fascinating — and completely undocumented. Without a notarized Vault 8 witness, the box stays UNVERIFIED.',
              [['“We’ll see about paperwork.”', hide, 'gold']]);
          });
        }, 'gold']);
      }
      choices.push([
        '[Science ' + skillVal16('science') + '%] “Your Annex terminal logs outside-village acquisitions, doesn’t it?”',
        () => {
          const r = rollSkill16('science', 5);
          if (r.ok) {
            audio.play('skillOk');
            speakAs('Acquisition Office', 'Clerk Halvorsen', 'Vault',
              'Strictly internal labor replenishment metrics! Only cleared staff inside the Processing Annex may query the Acquisition Intake Terminal.',
              [['Good to know.', hide]]);
          } else {
            addHeat(1);
            speakAs('Acquisition Office', 'Clerk Halvorsen', 'Vault',
              'That is Citizen-restricted administrative terminology. Mind your station, servant.', [['Back off.', hide]]);
          }
        }
      ]);
      choices.push(['“I’ll check back before the auction.”', hide]);
      return speakAs('Acquisition Office   /   Vault City', 'Clerk Halvorsen', 'Vault', line, choices);
    }

    if (id === 'cook') {
      // Marta Voss — The Ledger
      if (state.bag.raidLedger) {
        addSolidarity('ledger', 2);
        s.cellChosen = s.cellChosen || 'ledger';
        awardXP21(100, 'delivering the Acquisition Raid Ledger to Marta Voss');
        return speakAs('The Ledger   /   Marta Voss', 'Marta Voss', 'Skirt',
          'You actually copied the raid ledgers… dates, village names, bond numbers. If the NCR census commission sees this before the annexation vote, the Council can’t hide behind “unverified labor” anymore. You just bought half the Stacks a future.',
          [['“Then let’s make sure the ink holds.”', () => { hide(); update('The Ledger quest beat complete! Check Pip-Boy (P) for Act I status.'); }, 'gold']]);
      }
      const greeting = exposed
        ? 'You’ve got nerve walking into the Stacks wearing their blue, 13. Folks here look at a vault jumpsuit and see the people who hold their papers. Unless you’ve got something more useful than Citizen colors, keep moving.'
        : 'Smart move covering the vault blue — people in the Stacks breathe easier when they don’t see Citizen colors coming down the alley. What do you want?';
      const choices = [];
      if (state.bag.connarLedger) {
        choices.push(['Show Connar’s Ledger. “Toma sent me. Your name’s on the first page.”', () => {
          addSolidarity('ledger', 1);
          audio.play('skillOk');
          speakAs('The Ledger   /   Marta Voss', 'Marta Voss', 'Skirt',
            'Connar’s book… I thought the Guard burned it. Listen closely: Connar failed because we fought three different wars. If we want legal personhood before the NCR arrives, we need proof of the village raids. Get inside the Servant Processing Annex and copy the Acquisition Raid Ledger off the Intake Terminal.',
            [['“I’ll get the raid ledger.”', () => { hide(); update('Quest updated: Copy the Acquisition Raid Ledger inside the Servant Processing Annex.'); }, 'gold']]);
        }, 'gold']);
      } else {
        choices.push(['“I’m three days from re-auction. Who runs the Stacks?”', () => {
          speakAs('The Ledger   /   Marta Voss', 'Marta Voss', 'Skirt',
            'Nobody “runs” the Stacks. If you’re looking for a lifeline, check on poor Toma over by the lockers before the heat takes him — and maybe throw a jacket over that blue.',
            [['“I’ll check the alcove.”', hide]]);
        }]);
      }
      choices.push(['“Just passing through.”', hide]);
      return speakAs('The Ledger   /   The Stacks', 'Marta Voss', 'Skirt', greeting, choices);
    }

    if (id === 'fitter') {
      // Old Pell — The Gate
      if (s.conduitOpened) {
        addSolidarity('gate', 2);
        s.cellChosen = s.cellChosen || 'gate';
        awardXP21(100, 'opening the Gecko maintenance conduit for Old Pell');
        return speakAs('The Gate   /   Old Pell', 'Old Pell', 'Vest',
          'You broke the seal on the Annex conduit hatch? Bless your steady hands. That pipe runs straight under the north wall toward Gecko. When the lockdown hits, we can move twenty families out before dawn.',
          [['“Keep the route quiet until we’re ready.”', () => { hide(); update('The Gate quest beat complete! Check Pip-Boy (P) for Act I status.'); }, 'gold']]);
      }
      const originHook = s.origin === 'raided'
        ? 'Heard an acquisition patrol dragged you in off the flats. That makes two of us who know what Vault City’s “civilization” looks like at 3 AM. '
        : '';
      const suitNote = exposed
        ? 'That blue 13 sticks out like a flare, though — guards love scanning it.'
        : 'Good thinking hiding the blue under wasteland leather.';
      const choices = [];
      if (state.bag.connarLedger) {
        choices.push(['“Connar’s Ledger shows a tunnel under the Annex grate.”', () => {
          addSolidarity('gate', 1);
          audio.play('skillOk');
          speakAs('The Gate   /   Old Pell', 'Old Pell', 'Vest',
            'You found Connar’s map. That storm grate in the yard is welded shut, but inside the Servant Processing Annex there’s an unguarded maintenance floor hatch tied to the Gecko conduit. Get inside, unbolt it with a wrench or steady Repair hands, and we’ve got our exit.',
            [['“I’ll test the conduit hatch inside the Annex.”', () => { hide(); update('Quest updated: Unseal the Gecko Conduit Hatch inside the Servant Processing Annex.'); }, 'gold']]);
        }, 'gold']);
      }
      choices.push(['“How do people get past Gate Guard Vance?”', () => {
        speakAs('The Gate   /   Old Pell', 'Old Pell', 'Vest',
          'Three ways: bluff him in your Vault suit like a Vault 8 tech, grease his palm with caps, or lift his Annex card while he’s glaring at the Stacks (press 3 to Steal).',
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
    const line = exposed
      ? 'Get that Citizen blue out of my face, 13. Marta wants to sue our owners and Old Pell wants to crawl through sewage. You want out of your auction? Cover those colors, grab real steel, and hit them where it hurts.'
      : 'Better. You look less like a Citizen’s pet in that gear. Connar’s ledger is old ink — the only paper Vault City respects is a burned barracks and a dead patrol.';
    const choices = [
      ['“You’re Kess — The Bell. What’s your play?”', () => {
        addSolidarity('bell', 1);
        speakAs('The Bell   /   Kess', 'Kess', 'Enclave',
          'Lift Vance’s Annex card or crack Connar’s locker for the 10mm pistol. Once we’ve got the Annex doors and weapons, the bell rings for everyone in the Stacks. And if you want to test your aim first, there’s a stray Radscorpion poking through the east fence.',
          [['“I’ll keep that in mind.”', hide, 'gold']]);
      }],
      ['“Easy, Kess. I’m just looking around.”', hide]
    ];
    speakAs('The Bell   /   The Stacks', 'Kess', 'Enclave', line, choices);
  };

  // 12. Yard Gate (`hatch`), Storm Grate (`pump`), & Checkpoint Terminal (`console`)
  inspectHatch = function () {
    const s = st();
    if (s.annexAccess || state.bag.annexCard) {
      return crossDoor(true);
    }
    show('Servant Processing Gate', 'Locked Checkpoint Gate',
      'Heavy iron bars seal the path to the Vault 08 Servant Processing Annex. Gate Guard Vance watches the keypad.',
      [
        ['[Lockpick ' + skillVal16('lockpick') + '%] Slip the checkpoint latch while Vance looks away.', () => {
          const r = rollSkill16('lockpick', -5);
          if (r.ok) {
            s.annexAccess = true;
            audio.play('skillOk');
            awardXP21(40, 'picking the Servant Processing gate');
            hide();
            crossDoor(true);
          } else {
            addHeat(1, 'Lockpick (' + r.val + '%): The latch clicks loud — Heat increased.');
            audio.play('denied');
          }
        }, 'gold'],
        ['Talk to Gate Guard Vance.', () => { hide(); talk(); }],
        ['Step back.', hide]
      ]);
  };

  inspectPump = function () {
    const s = st();
    s.conduitChecked = true;
    show('Stacks Courtyard', 'Stacks Storm Grate',
      'Heavy iron bars are spot-welded to the concrete curb. Cold air rises from the Vault 8 / Gecko maintenance pipes below — impassable from outside, but connected directly to the indoor Annex floor grate.',
      [['Noted.', hide]]);
  };

  terminal = function () {
    const s = st();
    show('Checkpoint ID Terminal', 'Vault City Registry — Read Only', '',
      [['Step away.', hide]],
      '<div class="tube">VAULT CITY SERVANT PROCESSING &nbsp; / &nbsp; DAY ' + s.day + ' OF 3<br>' +
      'SUBJECT: VAULT 13-BORN &nbsp; | &nbsp; STATUS: AUCTION PENDING<br>' +
      'ACQUISITION: ' + originLabel(s.origin).toUpperCase() + '<br>' +
      'GARMENT: ' + (suitExposed() ? 'EXPOSED VAULT-13 BLUE (ELEVATED SCRUTINY)' : 'COVERED (' + outfit().toUpperCase() + ')') + '<br>' +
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
          'You already extracted the Acquisition Office raid schedules. Bring the Acquisition Raid Ledger to Marta Voss in the Stacks.',
          [arms, ['Disconnect.', hide]]);
      }
      return show('Processing Annex   /   Acquisition Office', 'Acquisition Intake Terminal', '',
        [
          ['[Science ' + skillVal16('science') + '%] Print & copy the Acquisition Raid Ledger.', () => {
            const r = rollSkill16('science', 15);
            if (r.ok) {
              s.raidLedgerCopied = true;
              state.bag.raidLedger = 1;
              audio.play('skillOk');
              awardXP21(60, 'copying the Acquisition Raid Ledger');
              hide();
              update('Copied the Acquisition Raid Ledger! Deliver it to Marta Voss in the Stacks.');
            } else {
              addHeat(1, 'Science (' + r.val + '%): Access prompt rejected — Heat increased.');
              audio.play('denied');
            }
          }, 'gold'],
          ['[Lockpick ' + skillVal16('lockpick') + '%] Pry the olive bond filing cabinet beside the terminal.', () => {
            const r = rollSkill16('lockpick', 15);
            if (r.ok) {
              s.raidLedgerCopied = true;
              state.bag.raidLedger = 1;
              audio.play('pickup');
              awardXP21(60, 'lifting the Acquisition Raid Ledger from the cabinet');
              hide();
              update('Lifted the Acquisition Raid Ledger from the cabinet! Deliver it to Marta Voss.');
            } else {
              audio.play('denied');
              update('Lockpick (' + r.val + '%): Cabinet lock jammed.');
            }
          }],
          arms, ['Disconnect.', hide]
        ],
        '<div class="tube">ACQUISITION OFFICE &nbsp; / &nbsp; RESTRICTED LEDGER<br>' +
        'RECENT ENTRIES: MODOC OUTSKIRTS (+4), KLAMATH TRAIL (+2)<br>' +
        'SUBJECT 13: MANNER OF ACQUISITION — UNVERIFIED<br>' +
        'RE-AUCTION LOT #09 — SCHEDULED IN 3 DAYS</div>');
    }

    if (id === 'pump') {
      if (s.conduitOpened) {
        return show('Maintenance Corridor', 'Gecko Conduit Hatch (Unsealed)',
          'The hazard-striped floor grate is unbolted and swings freely onto the dark maintenance ladder below. Report back to Old Pell.',
          [['Close hatch quietly.', hide]]);
      }
      return show('Maintenance Corridor', 'Sealed Gecko Conduit Grate',
        'Four heavy hex bolts lock the recessed floor grate leading down into the Gecko service conduit.',
        [
          ...(state.bag.wrench ? [['Use Wrench to silently unbolt the conduit hatch.', () => {
            s.conduitOpened = true;
            audio.play('skillOk');
            awardXP21(60, 'unsealing the Gecko maintenance conduit');
            hide();
            update('The wrench breaks the four bolts quietly! Report the open conduit to Old Pell.');
          }, 'gold']] : []),
          ['[Repair ' + skillVal16('repair') + '%] Work the rusted conduit bolts loose.', () => {
            const r = rollSkill16('repair', 15);
            if (r.ok) {
              s.conduitOpened = true;
              audio.play('skillOk');
              awardXP21(60, 'unsealing the Gecko maintenance conduit');
              hide();
              update('Conduit hatch unbolted! Report the open escape tunnel to Old Pell.');
            } else {
              audio.play('denied');
              update('Repair (' + r.val + '%): Bolts won’t budge. A wrench from Connar’s Locker would make short work of them.');
            }
          }, state.bag.wrench ? undefined : 'gold'],
          ['Leave it sealed.', hide]
        ]);
    }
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

  // 15. Objective & Pip-Boy 2000 Quest/World-State Integration (ZERO HUD additions!)
  objective = function () {
    const s = st();
    if (state.combat?.active) return ['Survive combat.', ''];
    if (!s.metToma) return ['Check on Toma in the Stacks alcove', 'dose'];
    if (!state.bag.connarLedger) return ["Unlock Connar's Locker in the alcove", 'cache'];
    if (!s.annexAccess && !state.bag.annexCard) return ['Gain access to Servant Processing Annex', 'keeper'];
    if (!s.raidLedgerCopied && !s.conduitOpened) return ['Copy Raid Ledger or unseal Conduit in Annex', 'hatch'];
    return ['Report back to Marta Voss or Old Pell', s.raidLedgerCopied ? 'cook' : 'fitter'];
  };

  openPipBoy21 = function (tab = pipTab21) {
    if (!ready || gate18) return;
    pipTab21 = tab;
    startAudio(); audio.play('ui');
    const s = st();
    const clk = formatClock21();
    const clkStr = typeof clk === 'object' ? (clk.time + ' · DAY ' + s.day + ' · 2274') : String(clk);
    const quests = [
      { title: 'Three Days — Intake Roll Call', done: s.audited, note: 'Speak with Clerk Halvorsen at the Checkpoint Terminal.' },
      { title: "Connar's Ledger", done: !!state.bag.connarLedger, note: 'Find Toma in the Stacks alcove, get the brass key, and unlock Connar’s Locker.' },
      { title: 'The Ledger — Copy Raid Schedules (Marta Voss)', done: s.raidLedgerCopied, note: 'Enter the Servant Processing Annex and extract the Acquisition Raid Ledger.' },
      { title: 'The Gate — Unseal Gecko Conduit (Old Pell)', done: s.conduitOpened, note: 'Unbolt the recessed hazard floor hatch inside the Servant Processing Annex.' }
    ];
    const papers = ['bondReceipt', 'workPass', 'connarKey', 'connarLedger', 'raidLedger', 'annexCard']
      .filter(k => state.bag[k]).map(k => goods[k].name);
    let body = '';
    if (tab === 'status') {
      body = '<div class="pip21-list">' + quests.map(q =>
        '<div class="pip21-q ' + (q.done ? 'done' : '') + '"><b>' + (q.done ? '✓ ' : '• ') + q.title + '</b><br><small>' + q.note + '</small></div>'
      ).join('') +
      '<div class="pip21-q"><b>File &amp; Standing (Day ' + s.day + ' of 3)</b><br><small>' +
      'Origin: ' + originLabel(s.origin) + '<br>' +
      'Garment: ' + (suitExposed() ? 'Exposed Vault 13 Jumpsuit (raises Citizen scrutiny, lowers Stacks trust)' : 'Covered (' + outfit() + ')') + '<br>' +
      'Papers: ' + (papers.length ? papers.join(' · ') : 'None') + '<br>' +
      'Vault City Heat: ' + s.heat + '/10 · Ledger: ' + s.solidarity.ledger + ' · Gate: ' + s.solidarity.gate + ' · Bell: ' + s.solidarity.bell +
      '</small></div></div>';
    } else if (tab === 'map') {
      const zNow = window.ACTIVE_ZONE_ID || 'processingGate';
      body = '<div class="pip21-map"><p><b>Vault City — Act I Active Zones (2274)</b></p>' +
        '<div class="pip21-btns" style="margin-bottom:10px">' +
        '<button type="button" data-travel="processingGate">' + (zNow === 'processingGate' ? '▶ ' : '') + 'Servant Processing &amp; Stacks Gate</button>' +
        '<button type="button" data-travel="outerCourtyard">' + (zNow === 'outerCourtyard' ? '▶ ' : '') + 'Outer Courtyard (2600×1480 Scrolling + Roof Cutaways)</button>' +
        (s.annexAccess || state.bag.annexCard ? '<button type="button" data-travel="processingAnnex">' + (zNow === 'processingAnnex' ? '▶ ' : '') + 'Servant Processing Annex</button>' : '') +
        '</div>' +
        '<ul><li><b>Servant Processing &amp; The Stacks Gate</b> — Checkpoint, Connar’s Locker, Marta Voss, Old Pell, Kess, Clerk Halvorsen, Gate Guard Vance. Walk onto the south red Exit Grid for the Outer Courtyard.</li>' +
        '<li><b>Outer Courtyard (2600×1480)</b> — Multi-screen scrolling Fallout 2 map with walk-in <b>Stacks Barracks</b> &amp; <b>VC Acquisition Post</b> roof cutaways and wall LOS blocking.</li>' +
        '<li><b>Servant Processing Annex</b> — Acquisition Intake Terminal, Bond Cabinets, Sealed Gecko Maintenance Conduit.</li></ul></div>';
    } else if (tab === 'rest') {
      body = '<div class="pip21-rest"><p>Rest in the Stacks alcove (advances clock toward the Day 3 auction and heals HP).</p>' +
        '<div class="pip21-btns">' +
        '<button type="button" data-rest="1">Rest 1 hour</button>' +
        '<button type="button" data-rest="4">Rest 4 hours</button>' +
        '<button type="button" data-rest="8">Rest until morning</button>' +
        '</div></div>';
    } else {
      body = '<div class="pip21-list"><div class="pip21-q"><b>Vault City Emergency Labor Statute, Sec. 9</b><small>Unclaimed vault-born individuals lacking Vault 8 Citizenship or NCR Registry are classified as Vault-Precedence Salvage. Damaging or altering issued Vault jumpsuits is a Class II infraction.</small></div></div>';
    }
    const tabs = [['status', 'STATUS'], ['map', 'AUTOMAPS'], ['rest', 'REST'], ['archives', 'ARCHIVES']]
      .map(([id, label]) => '<button type="button" class="' + (tab === id ? 'on' : '') + '" data-ptab="' + id + '">' + label + '</button>').join('');
    show('Pip-Boy 2000   /   ' + clkStr, 'Servants of the Gate — 2274', '', [['Close.', hide, 'gold']],
      '<div class="pip21"><div class="pip21-tabs">' + tabs + '</div>' + body + '</div>', 'pip');
    pane.querySelectorAll('[data-ptab]').forEach(b => b.onclick = () => openPipBoy21(b.dataset.ptab));
    pane.querySelectorAll('[data-travel]').forEach(b => b.onclick = () => {
      if (inBattle()) return warn('Finish combat before traveling.');
      const dest = b.dataset.travel;
      hide();
      if (typeof window.travelToZone === 'function') window.travelToZone(dest);
    });
    pane.querySelectorAll('[data-rest]').forEach(b => b.onclick = () => {
      if (inBattle()) return warn('Cannot rest in combat.');
      const hrs = Number(b.dataset.rest);
      const prevDay = Math.floor(state.clockMin / 1440);
      state.clockMin += hrs * 60;
      if (Math.floor(state.clockMin / 1440) > prevDay) st().day = Math.min(3, st().day + 1);
      state.hp = Math.min(state.maxHP, state.hp + hrs * 6);
      renderVitals(); syncSky21();
      audio.play('skillOk');
      const clkNow = formatClock21();
      update('Rested ' + hrs + 'h. Clock: ' + (clkNow.time || clkNow) + ' (Day ' + st().day + ' of 3).');
      openPipBoy21('rest');
    });
  };

  // 16. Custom Opening Log Message on restart() & initial boot state
  const origRestart = restart;
  restart = function () {
    origRestart();
    state.history = [];
    update('2274 — Vault City, Servant Processing. Three days until your second auction.');
    update('Your file reads: Vault 13-born. Manner of Acquisition: UNVERIFIED.');
    update('Check on Toma in the Stacks alcove, or speak with Clerk Halvorsen by the terminal.');
  };

  // Run initial zone calibration & apply Servants starting loadout before boot()
  rebuildZoneCells();
  state = newLoadout();
  resetField();
  initCombat();
  positionFoe();
};
