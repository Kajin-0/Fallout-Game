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

  // 2. Boot and travel use the same grid and solid-wall rules.
  function rebuildZoneCells() {
    const outZ = Z.processingGate;
    const inZ = Z.processingAnnex;

    // Position Gate Guard Vance (keeper)
    npc.x = N.keeper.x;
    npc.y = N.keeper.y;
    npc.skin = N.keeper.skin;

    window.rebuildZoneGrid(outZ.id);
    window.rebuildZoneGrid(inZ.id);

    // Update outdoor targets & indoor fittings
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
      if (yardProps[id]) yardProps[id].cell = targets[id].cell;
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

  resetField = function () {
    window.resetZoneMarkers();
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
          'The hazard-striped floor grate is unbolted and swings open onto an iron maintenance ladder dropping into the Vault 8 service tunnels below.',
          [
            ['Climb down into Vault 8 Maintenance Tunnels.', () => {
              hide();
              window.travelToZone('maintenanceTunnels', [895, 395]);
            }, 'gold'],
            ['Close hatch quietly.', hide]
          ]);
      }
      return show('Maintenance Corridor', 'Sealed Gecko Conduit Grate',
        'Four heavy hex bolts lock the recessed floor grate leading down into the Gecko service conduit.',
        [
          ...(state.bag.wrench ? [['Use Wrench to silently unbolt the conduit hatch.', () => {
            s.conduitOpened = true;
            audio.play('skillOk');
            awardXP21(60, 'unsealing the Gecko maintenance conduit');
            hide();
            update('The wrench breaks the four bolts quietly! Climb down into the Maintenance Tunnels or report to Old Pell.');
          }, 'gold']] : []),
          ['[Repair ' + skillVal16('repair') + '%] Work the rusted conduit bolts loose.', () => {
            const r = rollSkill16('repair', 15);
            if (r.ok) {
              s.conduitOpened = true;
              audio.play('skillOk');
              awardXP21(60, 'unsealing the Gecko maintenance conduit');
              hide();
              update('Conduit hatch unbolted! You can now descend into the Vault 8 Maintenance Tunnels.');
            } else {
              audio.play('denied');
              update('Repair (' + r.val + '%): Bolts won’t budge. A wrench from Connar’s Locker would make short work of them.');
            }
          }, state.bag.wrench ? undefined : 'gold'],
          ['Leave it sealed.', hide]
        ]);
    }
  };

  // 13b. Multi-Zone Interactive NPC & Prop Dialog Dispatcher (Outer Courtyard, Stacks Tenements, Maintenance Tunnels)
  window.runZoneAction = function runZoneAction(zoneId, id) {
    const s = st();
    startAudio();
    if (zoneId === 'outerCourtyard') {
      if (id === 'courtyardTrader') {
        const suitLine = suitExposed()
          ? '“Whoa — a blue Thirteen right out in the Courtyard? Keep your collar down, friend. Half the NCR clerks want to catalogue you and the other half think you’re a ghost from the old stories.”'
          : '“Welcome to the Outer Courtyard, traveler. Thirty-two years since Happy Harry ran this corner, and the Citizens still won’t let a merchant breathe past the inner wall.”';
        return show('Outer Courtyard   /   Trade Stall', 'Bram (Courtyard Trader)',
          suitLine + ' “Word off the Redding caravans is the NCR annexation vote hits the Council in sixty days. Legion scouts are pressing them east, so they want Vault City’s medicine and Gecko’s power grid without a siege.”',
          [
            ['Barter for courtyard supplies.', () => openBarter21('clerk', () => runZoneAction('outerCourtyard', 'courtyardTrader')), 'gold'],
            ['“Heard any talk about Enclave patrols out west?”', () => show('Outer Courtyard   /   Trade Stall', 'Bram (Courtyard Trader)',
              '“Shh — keep your voice down. Acquisition guards love blaming ‘Enclave infiltrators’ whenever they want to toss a servant bunk. Still… a Redding driver swore he saw four figures in black horned-bug power armor watching a brahmin road at dusk.”',
              [['Thanks for the warning.', hide]])],
            ['Leave.', hide]
          ]);
      }
      if (id === 'barracksServant') {
        const react = suitExposed()
          ? 'Nadia pulls her knees back from the cot edge, staring at the yellow 13. “You’re wearing Citizen blue inside our barracks. If you’re not a council spy, find a jacket before Kess sees you.”'
          : 'Nadia exhales slowly as she looks at your covered shoulders. “You’re the Vault 13 bond due up for second auction. Listen — Clerk Taggart across the yard keeps the brass Notary Seal right on his desk. Marta needs that seal if her petition is ever going to look legal.”';
        return show('Servant Barracks   /   Outer Courtyard', 'Nadia', react, [
          ['“How do I get past Clerk Taggart?”', () => show('Servant Barracks   /   Outer Courtyard', 'Nadia',
            '“Taggart’s terrified of paperwork errors. Flash an official Bond Receipt or talk Bureaucracy — or wait till he turns toward the rifle rack and lift the brass embosser quick.”',
            [['I’ll keep that in mind.', hide]])],
          ['Leave her to rest.', hide]
        ]);
      }
      if (id === 'fieldClerk') {
        return show('VC Acquisition Field Post', 'Clerk Taggart',
          '“This is an Acquisition Office sub-station, servant. Unless you’re delivering census tallies from the Inner Gate or filing a Day-3 auction transfer, step back behind the counter line.”',
          [
            ...(!s.stampLifted ? [
              ['[Speech ' + skillVal16('speech') + '%] “Section 9 audit — Councilor Marsh requested an immediate seal verification.”', () => {
                const r = rollSkill16('speech', 10);
                if (r.ok) {
                  s.stampLifted = true;
                  state.bag.notarySeal = 1;
                  audio.play('skillOk');
                  awardXP21(75, 'bluffing Clerk Taggart for the Vault City Notary Seal');
                  hide();
                  update('Clerk Taggart nervously hands over the spare Vault City Notary Seal!');
                } else {
                  addHeat(1, 'Speech (' + r.val + '%): Taggart narrows his eyes and logs your collar plate. Heat increased.');
                  audio.play('denied');
                }
              }, 'gold']
            ] : []),
            ['“What’s the word on the NCR annexation vote?”', () => show('VC Acquisition Field Post', 'Clerk Taggart',
              '“Deputy Commissioner Rook’s clerks have been counting every bondservant in the Courtyard. First Citizen’s faction insists bonded labor is ‘municipal property,’ not slavery. Frankly, I just stamp what hits my desk.”',
              [['Step back.', hide]])],
            ['Leave.', hide]
          ]);
      }
      if (id === 'stampPress') {
        if (s.stampLifted) {
          return show('VC Acquisition Field Post', 'Official Stamp Press',
            'You already hold the Vault City Notary Seal. Blank travel passes and census tallies clutter the counter.',
            [['Close.', hide]]);
        }
        return show('VC Acquisition Field Post', 'Official Stamp Press & Bond Desk',
          'A heavy brass Vault City notary embosser sits beside blank work-pass sheets and a humming green CRT.',
          [
            ['[Steal / Sneak ' + skillVal16('sneak') + '%] Palming the brass Notary Seal while Taggart checks the filing cabinets.', () => {
              const r = rollSkill16('sneak', 15);
              if (r.ok) {
                s.stampLifted = true;
                state.bag.notarySeal = 1;
                audio.play('pickup');
                awardXP21(75, 'lifting the Vault City Notary Seal');
                hide();
                update('Slipped the brass Vault City Notary Seal into your pack! Marta Voss will want to see this.');
              } else {
                addHeat(1, 'Sneak (' + r.val + '%): Brass clinks against the steel counter — Heat increased!');
                audio.play('denied');
              }
            }, 'gold'],
            ['Leave the desk alone.', hide]
          ]);
      }
      if (id === 'innerGateGuard') {
        const cleared = !!(s.downtownCleared || state.bag.downtownPass);
        return show('Outer Courtyard   /   Inner City Checkpoint', 'Sergeant Stark',
          cleared
            ? 'Sergeant Stark scans your Day Pass and steps aside along the glowing bollards. “Clearance verified. Stay on the brick avenues in Downtown, and don’t loiter near Vault 8.”'
            : (suitExposed()
                ? 'Sergeant Stark eyes your Vault 13 jumpsuit with tight irritation. “Halt. Unclassified Vault-born bondservants do not cross into Inner Downtown without a stamped Day Pass, Annex clearance, or a Council summons.”'
                : 'Sergeant Stark blocks the brick avenue toward Inner Downtown. “Citizens and Day-Pass holders only past the turrets, servant. State your authorization.”'),
          [
            ...(!cleared && state.bag.notarySeal ? [['Stamp a blank Courtyard Work Pass with the Vault City Notary Seal.', () => {
              s.downtownCleared = true;
              state.bag.downtownPass = 1;
              audio.play('skillOk');
              awardXP21(70, 'forging a Vault City Inner Day Pass');
              hide();
              update('Forged an authentic Vault City Inner Day Pass! Inner Downtown is now open.');
            }, 'gold']] : []),
            ...(!cleared && (state.bag.annexCard || s.annexAccess) ? [['Show your Servant Processing Annex Clearance Card.', () => {
              s.downtownCleared = true;
              state.bag.downtownPass = 1;
              audio.play('skillOk');
              awardXP21(55, 'clearing the Inner City checkpoint with Annex credentials');
              hide();
              update('Sergeant Stark logs your Annex Clearance and issues a Vault City Inner Day Pass.');
            }, 'gold']] : []),
            ...(!cleared ? [['[Speech ' + skillVal16('speech') + '%] “Lot #09 estate summons — Councilor Adeline Marsh ordered me inspected at Central Council.”', () => {
              const r = rollSkill16('speech', 15);
              if (r.ok) {
                s.downtownCleared = true;
                state.bag.downtownPass = 1;
                audio.play('skillOk');
                awardXP21(65, 'talking past Sergeant Stark into Vault City Downtown');
                hide();
                update('Sergeant Stark grumbles and stamps an escorted Day Pass for Inner Downtown.');
              } else {
                addHeat(1, 'Speech (' + r.val + '%): Stark doesn’t buy it. “Get a stamped Day Pass or Annex clearance.”');
                audio.play('denied');
              }
            }]] : []),
            ...(cleared ? [['Proceed north into Vault City Inner Downtown.', () => {
              hide();
              window.travelToZone('vcDowntown', [340, 1275]);
            }, 'gold']] : []),
            ['Step back.', hide]
          ]);
      }
    }

    if (zoneId === 'stacksTenements') {
      if (id === 'martaStacks') {
        const hasSeal = !!state.bag.notarySeal;
        const hasRaid = !!s.raidLedgerCopied;
        return show('The Stacks   /   The Ledger Cell', 'Marta Voss',
          (suitExposed()
            ? 'Marta lowers her voice beside the fire barrel. “Wearing Vault blue deep in the Stacks makes neighbors shut their doors. Cover it when you can.” '
            : 'Marta nods warmly across the lantern-lit table. ') +
          (hasSeal && hasRaid
            ? '“You actually brought both the Raid Ledger AND an Acquisition Notary Seal? With this, Deputy Commissioner Rook can’t bury our petition before the NCR vote. You’ve given The Ledger a real fighting chance.”'
            : '“Three days until your second auction. If we’re going to force servant personhood before annexation, I need two things: the Acquisition Raid Ledger from the Processing Annex, and an authentic Notary Seal from the Courtyard Field Post.”'),
          [
            ...(hasSeal && !s.sealDelivered ? [['Hand over the Vault City Notary Seal for The Ledger’s petition.', () => {
              s.sealDelivered = true;
              s.solidarity.ledger += 2;
              audio.play('skillOk');
              awardXP21(100, 'delivering the Vault City Notary Seal to Marta Voss');
              hide();
              update('Marta Voss stamps the master servant petition! Ledger Solidarity increased.');
            }, 'gold']] : []),
            ['“Tell me about Connar’s rebellion.”', () => show('The Stacks   /   The Ledger Cell', 'Marta Voss',
              '“Connar was strong, stubborn, and tried to hold three movements in one fist — petitioners, tunnel runners, and arsonists. When the Guard hit the north fence, each cell blamed the others. That’s why his ledger is still the sharpest map we have.”',
              [['Back.', () => runZoneAction('stacksTenements', 'martaStacks')]])],
            ['Leave.', hide]
          ]);
      }
      if (id === 'pellStacks') {
        return show('The Stacks   /   The Gate Cell', 'Old Pell',
          'Old Pell taps the chalk marks beside the rain barrel. “This cellar hatch drops right into the old Vault 8 service corridor. Bex is keeping watch below. If you unbolted the Processing Annex grate too, we’ve got a clean underground spine straight toward the Gecko power conduit.”',
          [
            ['Descend through the cellar trapdoor into the Maintenance Tunnels.', () => {
              hide();
              window.travelToZone('maintenanceTunnels', [615, 535]);
            }, 'gold'],
            ['“How far does the Gecko conduit reach?”', () => show('The Stacks   /   The Gate Cell', 'Old Pell',
              '“Past the outer wall, under the dry wash, clear out toward Gecko’s cooling towers. Sparks — Harold’s apprentice over in Gecko — keeps the far valve oiled. Get down there and check the manifold pressure for me.”',
              [['Got it.', hide]])],
            ['Stay topside.', hide]
          ]);
      }
      if (id === 'kessStacks') {
        return show('The Stacks   /   The Bell Cell', 'Kess',
          'Kess eyes your hands. “Marta writes petitions. Pell digs holes. Meanwhile the Acquisition Office is raiding Modoc farms to replace every servant who dies in the Courtyard. If you get down to the Gecko power conduit, one blown pressure relay drops Vault City’s floodlights in three seconds flat.”',
          [
            ...(s.manifoldStatus === 'sabotaged' ? [['“The Gecko relay is rigged to trip whenever you give the signal.”', () => {
              s.solidarity.bell += 2;
              audio.play('skillOk');
              awardXP21(100, 'rigging the Gecko conduit for Kess and The Bell');
              hide();
              update('Kess grins darkly: “When the lights die, the North Gate belongs to us.” Bell Solidarity increased.');
            }, 'gold']] : []),
            ['Leave.', hide]
          ]);
      }
      if (id === 'noticeBoard') {
        s.noticeRead = true;
        return show('The Stacks   /   Community Board', 'Missing Persons & Courtyard Notices',
          'Torn slips of paper flutter on rusted nails:\n• MISSING: Jora & two Modoc cousins — last seen near Acquisition intake.\n• NCR CENSUS NOTICE: All free residents of Courtyard may register with Deputy Commissioner Rook.\n• WARNING: Vault City curfew sweeps doubled after rumor of stolen pre-war salvage.',
          [['Step away.', hide]]);
      }
      if (id === 'cellarHatch') {
        return show('The Stacks Tenements', 'Hidden Cellar Trapdoor',
          'Heavy timber planks conceal an iron maintenance shaft smelling of damp concrete and ozone.',
          [
            ['Climb down into Vault 8 Maintenance Tunnels.', () => {
              hide();
              window.travelToZone('maintenanceTunnels', [615, 535]);
            }, 'gold'],
            ['Leave it closed.', hide]
          ]);
      }
    }

    if (zoneId === 'maintenanceTunnels') {
      if (id === 'tunnelRunner') {
        return show('Vault 8 Maintenance Tunnels', 'Bex (Gate Runner)',
          'Bex lowers a wrench as you step into the green bulkhead glow. “Pell’s chalk marks brought you down? Good. Connar’s old supply crates are right behind me — grab his chalk map if you want to see how the riser connects to the Gecko power manifold on the east end.”',
          [['Thanks, Bex.', hide]]);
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
            }, 'gold'],
            ['Leave it.', hide]
          ]);
      }
      if (id === 'geckoManifold') {
        return show('Vault 8 Maintenance Tunnels', 'Gecko Power Conduit Manifold',
          'Massive riveted piping throbs with power from Gecko’s reactor. Current status: ' +
          (s.manifoldStatus === 'mapped' ? 'Bypass tunnel route charted for The Gate.'
            : s.manifoldStatus === 'sabotaged' ? 'Pressure relay rigged to cut Courtyard floodlights (The Bell).'
            : s.manifoldStatus === 'tapped' ? 'Power telemetry logged for Marta Voss & Gecko negotiations (The Ledger).'
            : 'Active — pressurized at 4.2 bar.'),
          [
            ['[Repair ' + skillVal16('repair') + '%] Chart and oil the bypass culvert valve (The Gate exodus route).', () => {
              const r = rollSkill16('repair', 15);
              if (r.ok) {
                s.manifoldStatus = 'mapped';
                s.solidarity.gate += 2;
                audio.play('skillOk');
                awardXP21(90, 'clearing the Gecko bypass culvert for Old Pell');
                hide();
                update('Bypass culvert cleared! Old Pell’s exodus tunnel route is viable.');
              } else { audio.play('denied'); update('Repair (' + r.val + '%): Valve wheel seized.'); }
            }, 'gold'],
            ['[Science ' + skillVal16('science') + '%] Pull Gecko power-dependency telemetry (leverage for Marta Voss).', () => {
              const r = rollSkill16('science', 15);
              if (r.ok) {
                s.manifoldStatus = 'tapped';
                s.solidarity.ledger += 2;
                audio.play('skillOk');
                awardXP21(90, 'logging Vault City power-dependency telemetry');
                hide();
                update('Telemetry logged! Vault City depends on Gecko for 78% of its grid.');
              } else { audio.play('denied'); update('Science (' + r.val + '%): Relay readout scrambled.'); }
            }],
            ['[Repair ' + skillVal16('repair') + '%] Rig the junction relay to kill Courtyard floodlights on cue (The Bell).', () => {
              const r = rollSkill16('repair', 10);
              if (r.ok) {
                s.manifoldStatus = 'sabotaged';
                s.solidarity.bell += 1;
                audio.play('skillOk');
                awardXP21(90, 'rigging the Gecko conduit relay for The Bell');
                hide();
                update('Floodlight relay rigged! Report back to Kess in The Stacks.');
              } else { audio.play('denied'); update('Repair (' + r.val + '%): Sparks jump — try again carefully.'); }
            }],
            ['Step back.', hide]
          ]);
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
          ? 'Rook blinks at the yellow 13 on your back and flips open his census ledger. “A Vault 13-born bondservant? NCR bureaucracy has thirty forms for you and not one of them agrees with the others.”'
          : 'Deputy Commissioner Elias Rook checks his pocket watch. “Sixty days until the annexation vote. Vault City wants to keep calling bonded labor ‘municipal assets,’ and my Republic wants their medical autodocs without a siege.”';
        return show('Vault City Downtown   /   NCR Annexation Commission', 'Deputy Commissioner Elias Rook',
          suitNote + (s.raidLedgerCopied
            ? ' “Wait — you copied the Acquisition Office’s actual village raid schedules? Bring that ledger to the Central Council auction. I’ll bid on your bond myself and put you under NCR witness protection — though understand, you’ll be leverage in our treaty.”'
            : ' “If you can prove the Acquisition Office is raiding Modoc and Klamath farms instead of processing ‘voluntary debtors,’ bring me hard documentation before your Day 3 auction.”'),
          [
            ...(s.raidLedgerCopied && !s.rookBriefed ? [['Show Deputy Commissioner Rook your copy of the Acquisition Raid Ledger.', () => {
              s.rookBriefed = true;
              s.solidarity.ledger += 1;
              audio.play('skillOk');
              awardXP21(95, 'briefing NCR Deputy Commissioner Rook on Acquisition raids');
              hide();
              update('Deputy Commissioner Rook copies the Raid Ledger! NCR Witness bid unlocked for the Second Auction.');
            }, 'gold']] : []),
            ['“What’s the word from the Mojave and Redding?”', () => show('Vault City Downtown   /   NCR Annexation Commission', 'Deputy Commissioner Elias Rook',
              '“Our troopers are stretched thin east of New Vegas watching Caesar’s scouts consolidate Arizona, while Western Brotherhood chapters pull back toward Hidden Valley. That’s why the Republic wants Vault City annexed by pen, not by rifle.”',
              [['Back.', () => runZoneAction('vcDowntown', 'deputyRook')]])],
            ['Leave.', hide]
          ]);
      }
      if (id === 'correctionsGuard') {
        return show('Vault City Corrections Center', 'Corrections Officer Barkus',
          '“This is the Vault City Corrections & Allocation wing. Keep clear of the yellow detention barriers — the Modoc farmhand in Cell B is awaiting Council reallocation.”',
          [
            ...(!s.joraFreed ? [['[Speech ' + skillVal16('speech') + '%] “Intake audit order — Clerk Halvorsen flagged Cell B for immediate medical transfer.”', () => {
              const r = rollSkill16('speech', 15);
              if (r.ok) {
                s.joraFreed = true;
                s.solidarity.gate += 2;
                audio.play('skillOk');
                awardXP21(85, 'talking Corrections Officer Barkus into releasing Jora');
                hide();
                update('Barkus cycles the yellow force-field! Jora slips out toward The Stacks.');
              } else {
                addHeat(1, 'Speech (' + r.val + '%): Barkus checks his slate. “No transfer order logged. Step back.”');
                audio.play('denied');
              }
            }, 'gold']] : []),
            ['Step back.', hide]
          ]);
      }
      if (id === 'prisonerJora') {
        if (s.joraFreed) {
          return show('Vault City Corrections Center', 'Jora (Modoc Detainee)',
            '“The field is down! Thank you — tell Marta and Old Pell that Acquisition patrols are hitting Modoc’s north well at sundown. I’m heading straight for the Stacks cellar!”',
            [['Stay low, Jora.', hide]]);
        }
        return show('Vault City Corrections Center', 'Jora (Behind Yellow Force-Field)',
          'Through the humming yellow energy field, a bruised Modoc woman whispers: “You’re the Vault 13 servant from the Stacks! They grabbed me off the Modoc road and stamped my bond ‘voluntary.’ If you can trip that yellow relay console behind Barkus, I can make it back to Old Pell’s tunnels.”',
          [['“Hang tight — I’ll check the relay console.”', hide]]);
      }
      if (id === 'forceFieldEmitter') {
        if (s.joraFreed) {
          return show('Vault City Corrections Center', 'Force-Field Relay Console',
            'The yellow emitter LEDs blink standby amber. Cell B is open.',
            [['Close.', hide]]);
        }
        return show('Vault City Corrections Center', 'Yellow Force-Field Relay Console',
          'A Vault-Tec detention panel humming with high-voltage current feeding the yellow cell barriers.',
          [
            ['[Science ' + skillVal16('science') + '%] Cycle Cell B emitter into a 30-second diagnostic drop.', () => {
              const r = rollSkill16('science', 15);
              if (r.ok) {
                s.joraFreed = true;
                s.solidarity.gate += 2;
                addHeat(1, 'Yellow force-field dropped cleanly — Jora escapes into the Stacks! (+1 Heat)');
                audio.play('skillOk');
                awardXP21(90, 'cycling the Corrections Center yellow force-field');
                hide();
              } else { audio.play('denied'); update('Science (' + r.val + '%): Circuit lock held.'); }
            }, 'gold'],
            ['[Repair ' + skillVal16('repair') + '%] Short the secondary capacitor to brown out the barrier.', () => {
              const r = rollSkill16('repair', 15);
              if (r.ok) {
                s.joraFreed = true;
                s.solidarity.bell += 2;
                addHeat(2, 'Sparks pop as the yellow barrier dies! Jora bolts for the door. (+2 Heat)');
                audio.play('skillOk');
                awardXP21(90, 'shorting the Corrections Center force-field');
                hide();
              } else { audio.play('denied'); update('Repair (' + r.val + '%): Relay shielding resisted.'); }
            }],
            ['Leave it alone.', hide]
          ]);
      }
      if (id === 'vault8Guard') {
        return show('Vault 8 Mountain Entrance', 'Vault 8 Gate Guard',
          suitExposed()
            ? 'The guard stares hard at the yellow 13 on your jumpsuit. “Vault 8 is restricted to First-Tier Citizens and medical staff. And that number on your back isn’t Vault 8 — move along.”'
            : '“Vault 8 archives and autodoc bays are strictly Citizen-only. Thirty-two years since the Chosen One walked through this door, and the regulations haven’t loosened a millimeter.”',
          [['Move along.', hide]]);
      }
      if (id === 'vault8Gate') {
        return show('Vault 8 Mountain Entrance', 'Vault 8 Blast Portal',
          'Fluted Art-Deco concrete pillars and pre-war bas-relief panels frame the massive circular Vault 8 doorway cut directly into the mountain rock. The hum of Vault City’s central air scrubbers vibrates through the cobblestones.',
          [['Step back.', hide]]);
      }
    }

    if (zoneId === 'vcCouncil') {
      if (id === 'councilorMarsh') {
        s.metMarsh = true;
        return show('Central Council Plaza', 'Councilor Adeline Marsh (Reformist)',
          'Councilor Marsh regards you evenly — neither cruel nor sentimental. “Your late patron was a colleague of mine. They bought your Vault 13 bond to prove Section 9’s ‘UNVERIFIED’ loophole was unconstitutional. Now the estate is liquidated, and First Citizen’s bloc wants you auctioned to a hardliner before the NCR commission finishes its census.”\n\n' +
          '“When you step through the Central Council doors for Lot #09, I am prepared to bid on your bond myself — clean travel papers across Northern California, legitimate access, though legally you would remain my ward until the Council reforms. Or, if you’ve built another way out with Rook, Marta, Old Pell, or Kess… the floor opens when you’re ready.”',
          [
            ['“Enter the Central Council Hall now for the Second Auction.”', () => runZoneAction('vcCouncil', 'auctionPodium'), 'gold'],
            ['“Why did Vault City never fear Vault 13?”', () => show('Central Council Plaza', 'Councilor Adeline Marsh',
              '“Because Vault City’s myth requires being the ONLY true vault civilization. Vault 13 is a distant rumor to the Council — no army, no treaty, nobody coming over the hills to claim an unclassified vault-born.”',
              [['Understood.', () => runZoneAction('vcCouncil', 'councilorMarsh')]])],
            ['I need more time to prepare.', hide]
          ]);
      }
      if (id === 'councilGuard') {
        return show('Central Council Plaza', 'Council Honor Guard',
          '“Central Council is in pre-annexation session. Re-auction Lot #09 may step inside the silver airlock when called.”',
          [['Step back.', hide]]);
      }
      if (id === 'auctionPodium') {
        const resolveAuction = (outcomeId, title, summary) => {
          s.act1Outcome = outcomeId;
          s.day = 3;
          audio.play('skillOk');
          awardXP21(250, 'completing Act I: The Auction (' + title + ')');
          show('Act I Complete   /   The Three Roads (Act II Preview)', title, summary +
            '\n\n[Act I Complete — You may keep exploring all 7 Vault City zones, test equipment/combat, or save your Act I outcome for Act II.]',
            [['Continue exploring Vault City.', hide, 'gold']]);
          update('ACT I COMPLETE: ' + title + '.');
        };
        const canNCR = !!(s.raidLedgerCopied || s.rookBriefed);
        const canGate = !!(s.conduitOpened || state.bag.tunnelMap || s.manifoldStatus === 'mapped');
        const canForge = !!(state.bag.notarySeal || s.stampLifted);
        const canBell = !!(s.manifoldStatus === 'sabotaged' || s.solidarity.bell >= 2);
        return show('Central Council Hall   /   Act I Climax', 'The Second Auction — Lot #09',
          'The clerk bangs the gavel beneath the golden geodesic skylight: “Lot #09 — Vault 13-born, Manner of Acquisition: UNVERIFIED.”\n\nChoose how your Act I ends and how Act II (Northern California, 60-day NCR Annexation Clock) begins:',
          [
            ['1. Accept Councilor Adeline Marsh’s Reformist Bid (Legitimate Vault City travel papers, legally bonded).', () =>
              resolveAuction('reformist', 'Councilor Marsh’s Reformist Bond',
                'Councilor Marsh outbids the Acquisition Office hardliners. Your collar plate is stamped with an official Reformist travel authorization — opening Gecko, Modoc, and Redding legally, even while Vault City still owns your name on paper.'), 'gold'],
            ...(canNCR ? [['2. Present Raid Ledger & Accept Deputy Commissioner Rook’s NCR Bid (NCR Census Credential).', () =>
              resolveAuction('ncr', 'NCR Annexation Witness (Deputy Commissioner Rook)',
                'Rook slams your copied Acquisition Raid Ledger onto the Council table. Outmaneuvered, the Council yields Lot #09 to the NCR Commission. You leave with an NCR census badge, a paycheck — and the uneasy certainty that you are now evidence in someone else’s treaty.'), 'gold']] : []),
            ...(canGate ? [['3. Bolt into Old Pell’s Unsealed Gecko Conduit (The Gate — Fugitive Freedom).', () => {
              addHeat(4, 'Alarm klaxons wail across Downtown!');
              resolveAuction('gate', 'Old Pell’s Midnight Exodus (The Gate)',
                'Before the gavel drops, you slip the side corridor and drop down the unbolted Vault 8 conduit shaft into Bex and Old Pell’s waiting arms. Total freedom under the stars — and Vault City bounties posted on every caravan road from Modoc to The Den.');
            }]] : []),
            ...(canForge ? [['4. Present Forged Manumission Papers (Notary Seal — Fragile Free Identity).', () =>
              resolveAuction('forged', 'Forged Manumission (Free Wastelander)',
                'Using the brass Notary Seal lifted from the Field Post, you file a backdated estate manumission bearing your late patron’s cadence. The clerk squints, stamps FREE WASTELANDER, and waves you past the gate — valid everywhere until someone checks the inner Vault 8 archive.')]] : []),
            ...(canBell ? [['5. Trigger Kess’s Gecko Floodlight Blackout (The Bell Uprising).', () => {
              addHeat(6, 'Downtown plunges into darkness as the Gecko relay blows!');
              resolveAuction('bell', 'The Bell’s Blackout Breakout (Kess)',
                'At your signal, the rigged Gecko relay trips. Vault City’s floodlights die, turrets drop offline, and Kess’s cell storms the Courtyard gate in the dark. You walk out free with gunpowder on your sleeves and the city locked down behind you.');
            }]] : []),
            ['Step back — gather more leverage first.', hide]
          ]);
      }
    }
  };

  // 13c. Vault City Caste Access Matrix guard for gated Exit Grids
  window.checkZoneExitAccess = function checkZoneExitAccess(ex) {
    const s = st();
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
      { title: "Connar's Ledger", done: !!state.bag.connarLedger, note: 'Find Toma by the shacks, get the brass key, and unlock Connar’s Locker.' },
      { title: 'The Ledger — Raid Schedules & Notary Seal (Marta Voss)', done: !!(s.raidLedgerCopied && s.stampLifted), note: 'Copy the Raid Ledger in the Processing Annex and acquire the Vault City Notary Seal from the Outer Courtyard Field Post.' },
      { title: 'The Gate — Gecko Conduit & Tunnel Route (Old Pell)', done: !!(s.conduitOpened && s.manifoldStatus), note: 'Unseal the Annex floor hatch or climb down Old Pell’s cellar in The Stacks to inspect the Gecko Power Conduit.' },
      { title: 'Inner City — Corrections & Second Auction (Central Council)', done: !!s.act1Outcome, note: 'Clear Sergeant Stark into Vault City Downtown, speak with Deputy Commissioner Rook or Councilor Marsh, and decide your fate at Central Council.' }
    ];
    const papers = ['bondReceipt', 'workPass', 'connarKey', 'connarLedger', 'raidLedger', 'annexCard', 'notarySeal', 'tunnelMap', 'downtownPass']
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
        '<button type="button" data-travel="outerCourtyard">' + (zNow === 'outerCourtyard' ? '▶ ' : '') + 'Outer Courtyard (2600×1480 Fallout 2 Canon)</button>' +
        '<button type="button" data-travel="stacksTenements">' + (zNow === 'stacksTenements' ? '▶ ' : '') + 'The Stacks Tenements</button>' +
        '<button type="button" data-travel="maintenanceTunnels">' + (zNow === 'maintenanceTunnels' ? '▶ ' : '') + 'Vault 8 Maintenance Tunnels</button>' +
        (s.annexAccess || state.bag.annexCard ? '<button type="button" data-travel="processingAnnex">' + (zNow === 'processingAnnex' ? '▶ ' : '') + 'Servant Processing Annex</button>' : '') +
        (s.downtownCleared || state.bag.downtownPass ? '<button type="button" data-travel="vcDowntown">' + (zNow === 'vcDowntown' ? '▶ ' : '') + 'Vault City Inner Downtown &amp; Corrections</button>' : '') +
        (s.downtownCleared || state.bag.downtownPass ? '<button type="button" data-travel="vcCouncil">' + (zNow === 'vcCouncil' ? '▶ ' : '') + 'Central Council Plaza (Second Auction)</button>' : '') +
        '</div>' +
        '<ul><li><b>Servant Processing &amp; The Stacks Gate</b> — VC 08 gate checkpoint, Connar’s Locker, Clerk Halvorsen, Gate Guard Vance.</li>' +
        '<li><b>Outer Courtyard (2600×1480)</b> — Brick avenues, bollards, turrets, walk-in <b>Stacks Barracks</b> &amp; <b>Acquisition Field Post</b>, Sergeant Stark’s Inner City Gate.</li>' +
        '<li><b>The Stacks Tenements</b> — Servant quarters, Community Notice Board, Marta Voss, Old Pell, Kess, and hidden cellar trapdoor.</li>' +
        '<li><b>Vault 8 Maintenance Tunnels</b> — Connar’s supply cache, Bex, and the pressurized Gecko Power Conduit Manifold.</li>' +
        '<li><b>Vault City Inner Downtown (2600×1480)</b> — Deputy Commissioner Rook (NCR), walk-in L-shaped <b>Corrections Center</b> (yellow force-field cell &amp; Jora), and the <b>Vault 8 Mountain Entrance</b>.</li>' +
        '<li><b>Central Council Plaza</b> — Domed Central Council Hall, Councilor Adeline Marsh, and the 5-path <b>Second Auction</b> Act I climax.</li></ul></div>';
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

  // 15b. Zone-aware Servants of the Gate ambient barks (replaces legacy Pump Station barks across all 7 zones!)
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
        courtyardTrader: 'Fresh gecko steaks and brass wire!',
        innerGateGuard: 'Day Passes ready for inspection.',
        martaStacks: 'Names on paper beat clubs in the dark.',
        pellStacks: 'Chalk marks stay dry under the barrel.',
        kessStacks: 'Three days till the auction gavel.',
        tunnelRunner: 'Gecko conduit pressure holding steady.',
        deputyRook: 'Sixty days to the annexation vote…',
        vault8Guard: 'Citizens only past the Vault 8 seal.',
        councilorMarsh: 'Orderly reform, or none at all.',
        councilGuard: 'Central Council is in session.'
      };
      for (const a of actors) {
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
    update('Check on Toma in the Stacks alcove, or speak with Clerk Halvorsen by the terminal.');
  };

  // Run initial zone calibration & apply Servants starting loadout before boot()
  state = newLoadout();
  resetField();
  initCombat();
  positionFoe();
};
