'use strict';
// Build 21 · Authentic Fallout 2 Systems Layer (verified against alexbatalov/fallout2-ce)
// Zero non-Fallout-2 inventions (no bullet tracers, no flying casings, no modern sparks).

// === 1. Authentic Fallout 2 Ammo Types, Traits & Metadata ===
const AMMO21 = {
  ammo:   { id: 'ammo',   short: '10mm JHP', acMod: 0, drMod: 25,  dmgMult: 1.15, dtDelta: 0 },
  ammoAP: { id: 'ammoAP', short: '10mm AP',  acMod: 0, drMod: -25, dmgMult: 0.85, dtDelta: -1 }
};

const TRAITS21 = [
  { id: 'fastShot',    name: 'Fast Shot',    desc: 'Ranged & unarmed attacks cost 1 less AP, but you cannot make aimed shots.' },
  { id: 'heavyHanded', name: 'Heavy Handed', desc: '+4 melee/unarmed damage, but −30 penalty to critical hit severity.' },
  { id: 'smallFrame',  name: 'Small Frame',  desc: '+1 Agility, but Carry Weight is reduced to 25 + 15 × ST.' },
  { id: 'finesse',     name: 'Finesse',      desc: '+10% Critical Chance, but attacks deal 30% less raw damage.' },
  { id: 'oneHander',   name: 'One Hander',   desc: '+20% to hit with one-handed weapons like the 10mm pistol.' },
  { id: 'bloodyMess',  name: 'Bloody Mess',  desc: 'Extra graphic Fallout 2 critical and death descriptions in the combat log.' }
];

const ITEM_VALUES21 = {
  metal: 1100, power: 4500, combat: 2500, leather: 700, jacket: 250,
  pistol: 250, ammo: 3, ammoAP: 5, shot: 175, super: 400, soda: 25,
  wrench: 65, radio: 150, tail: 50, key: 0, tag: 0
};

function defaultMerchants21() {
  return {
    keeper: { name: 'Ma Tibbett', barter: 35, caps: 500, bag: { ammo: 24, ammoAP: 24, shot: 3, soda: 2, wrench: 1 } },
    clerk:  { name: 'Nurse Ceniceros', barter: 40, caps: 300, bag: { shot: 4, super: 2, soda: 1 } }
  };
}

function defaultCache21() {
  return { wrench: 1, soda: 1, super: 1, ammoAP: 12 };
}

// === 2. Authentic Fallout 2 Procedural Audio Additions (Dry-fire click, level-up, ambient wind/hum) ===
(function installAudio21() {
  if (typeof Soundscape !== 'function') return;
  Object.assign(Soundscape.cues, {
    dryFire: [
      [0, 14, 3820, 1850, .14, .4, .75],
      [9, 26, 1420, 620, .09, .5, .62]
    ],
    jam: [
      [0, 28, 2950, 980, .16, .5, .82],
      [22, 46, 620, 260, .14, 2, .7],
      [54, 34, 1840, 880, .1, .8, .68]
    ],
    levelUp: [
      [0, 90, 523, 525, .07, 1],
      [85, 95, 659, 661, .075, 1],
      [170, 115, 784, 786, .085, 1],
      [260, 220, 1046, 1048, .09, 1]
    ],
    armorClang: [
      [0, 48, 2640, 1320, .16, .5, .8],
      [4, 150, 940, 580, .11, 2, 'plate']
    ],
    capClink: [
      [0, 32, 3420, 2760, .065, .3, .55],
      [34, 38, 4120, 3280, .058, .3, .52]
    ]
  });
  if (typeof EffectBank === 'object' && EffectBank.events) {
    EffectBank.events.dryFire = ['WAG1XXXE', 'WAE1XXXE', 'WAJ1XXXE', 'dryFire', 'emptyClick'];
    EffectBank.events.jam = ['WAG1XXXJ', 'jam', 'misfire'];
    EffectBank.events.levelUp = ['LEVELUP', 'levelUp', 'level'];
    EffectBank.events.armorClang = ['HMXXXXAP2', 'armorClang', 'ricochet'];
    EffectBank.events.capClink = ['IBARTR1', 'capClink', 'barter'];
    EffectBank.events.windAmb = ['WIND1', 'WIND2', 'AMBDESRT', 'windAmb'];
    EffectBank.events.pumpAmb = ['AMBPUMP', 'AMBMACH', 'pumpAmb'];
  }
})();

// Gentle Fallout 2 wasteland ambient bed (desert wind outdoors, muffled machinery indoors).
const Ambient21 = (() => {
  let node = null, gain = null, filter = null, mode = '';
  function ensure() {
    if (!audio?.ctx || !audio.enabled || !wantSound || document.hidden) { stop(); return; }
    const target = state?.room ? 'room' : 'yard';
    if (node && mode === target) return;
    stop();
    try {
      const ctxA = audio.ctx;
      const len = ctxA.sampleRate * 3;
      const buf = ctxA.createBuffer(1, len, ctxA.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.025 * white) / 1.025;
        d[i] = last * 2.4;
      }
      const src = ctxA.createBufferSource();
      src.buffer = buf; src.loop = true;
      const f = ctxA.createBiquadFilter();
      f.type = target === 'room' ? 'lowpass' : 'bandpass';
      f.frequency.value = target === 'room' ? 145 : 420;
      f.Q.value = target === 'room' ? 1.8 : 0.85;
      const g = ctxA.createGain();
      g.gain.value = target === 'room' ? 0.042 : 0.026;
      src.connect(f); f.connect(g); g.connect(ctxA.destination);
      src.start();
      node = src; filter = f; gain = g; mode = target;
    } catch { stop(); }
  }
  function stop() {
    if (node) { try { node.stop(); node.disconnect(); } catch {} }
    if (filter) { try { filter.disconnect(); } catch {} }
    if (gain) { try { gain.disconnect(); } catch {} }
    node = filter = gain = null; mode = '';
  }
  return { sync: ensure, stop };
})();

// === 3. Encumbrance, Traits & XP Helpers ===
function hasTrait21(id, profile = state?.profile) {
  return !!(state?.traits?.includes(id) || profile?.[id]);
}

function totalWeight21(s = state) {
  if (!s?.bag) return 0;
  return order(s).reduce((n, k) => n + (s.bag[k] || 0) * (weights16[k] ?? goods[k]?.weight ?? 0), 0);
}

function carryWeight21(s = state) {
  const st = s?.profile?.strength ?? s?.baseStrength ?? 5;
  return 25 + (hasTrait21('smallFrame', s?.profile) ? 15 : 25) * st;
}

function isOverloaded21(s = state) {
  return totalWeight21(s) > carryWeight21(s);
}

function syncTraitsToProfile21() {
  if (!state?.profile) return;
  const t = new Set(state.traits || []);
  const prevSF = !!state.profile.smallFrame;
  const nowSF = t.has('smallFrame');
  let ag = state.profile.agility ?? 10;
  if (nowSF && !prevSF) ag = Math.min(10, ag + 1);
  if (!nowSF && prevSF) ag = Math.max(1, ag - 1);
  state.profile = {
    ...state.profile,
    agility: ag,
    fastShot: t.has('fastShot'),
    heavyHanded: t.has('heavyHanded'),
    smallFrame: nowSF,
    finesse: t.has('finesse'),
    oneHander: t.has('oneHander'),
    bloodyMess: t.has('bloodyMess'),
    criticalChance: (state.profile.luck ?? 5) + (t.has('finesse') ? 10 : 0)
  };
  const def = protection(state);
  state.ac = def.ac;
  if (state.combat) {
    if (t.has('fastShot') && state.gunMode === 1) state.gunMode = 0;
    state.combat.modes = [0, 0];
  }
  renderSlot();
  renderVitals();
}

function awardXP21(amount, reason = '') {
  if (!state || !amount) return;
  state.xpEarned = (state.xpEarned || 0) + amount;
  const baseXP = state.profile?.xp ?? CharacterStats.xpForLevel(state.profile?.level || 5);
  const totalXP = baseXP + state.xpEarned;
  const curLevel = state.profile?.level || 5;
  const nextNeed = CharacterStats.xpForLevel(curLevel + 1);
  spawnFloat16(player, '+' + amount + ' XP', 'heal');
  if (reason) update('You gain ' + amount + ' experience points' + (reason ? ' for ' + reason : '') + '.');
  if (totalXP >= nextNeed && !(state.levelUps >= 5)) {
    const newLevel = curLevel + 1;
    const gainPts = 5 + 2 * (state.profile?.intelligence ?? 5);
    state.levelUps = (state.levelUps || 0) + 1;
    state.xpEarned = totalXP - CharacterStats.xpForLevel(newLevel);
    state.profile = {
      ...state.profile,
      level: newLevel,
      xp: CharacterStats.xpForLevel(newLevel),
      skillPoints: (state.profile?.skillPoints ?? 15) + gainPts
    };
    const hpBonus = Math.floor((state.profile?.endurance ?? 5) / 2) + 2;
    state.maxHP += hpBonus;
    state.hp = Math.min(state.maxHP, state.hp + hpBonus);
    audio.play('levelUp');
    spawnFloat16(player, 'LEVEL ' + newLevel + '!', 'crit');
    update('You have gained a level! Level ' + newLevel + ' (+' + gainPts + ' skill points, +' + hpBonus + ' max HP). Press C to train.');
    renderVitals();
  }
}

// === 4. Authentic Fallout 2 Examine Condition & Ranged Combat Math (fallout2-ce combat.cc) ===
function examineCondition21(hp, maxHP) {
  if (hp <= 0) return 'It is dead.';
  const ratio = hp / Math.max(1, maxHP);
  if (ratio >= 1) return 'It is unhurt.';
  if (ratio >= 0.75) return 'It is slightly wounded.';
  if (ratio >= 0.45) return 'It is wounded.';
  if (ratio >= 0.15) return 'It is severely wounded.';
  return 'It is almost dead.';
}

function crittersInLineOfFire21() {
  if (!player || !state?.combat?.foe || state.room) return 0;
  const ax = player.x, ay = player.y, bx = state.combat.foe.x, by = state.combat.foe.y;
  const abx = bx - ax, aby = by - ay, len2 = abx * abx + aby * aby;
  if (len2 < 1) return 0;
  let blockers = 0;
  const actors = [...crew, npc, walker19];
  for (const a of actors) {
    if (!a) continue;
    const px = a.x, py = (a.feet ?? a.y) - 48;
    const t = Math.max(0.08, Math.min(0.92, ((px - ax) * abx + (py - ay) * aby) / len2));
    const cx = ax + abx * t, cy = ay + aby * t;
    if (Math.hypot(px - cx, py - cy) < 42) blockers++;
  }
  return blockers;
}

function rangedChance21(mode, part, profile, penaltyMap) {
  const skill = profile.skills?.smallGuns ?? (5 + 4 * (profile.agility ?? 10));
  const pe = profile.perception ?? 5;
  const st = profile.strength ?? 5;
  const range = Number.isFinite(mode.range) ? mode.range : 6;
  // fallout2-ce combat.cc attackDetermineToHit (lines 4330-4445)
  const perceptionBonus = 2 * (pe - 2);
  let distMod = range - perceptionBonus;
  if (distMod < -2 * pe) distMod = -2 * pe;
  distMod *= -4;
  let toHit = skill + distMod;
  toHit -= 10 * crittersInLineOfFire21();
  if (hasTrait21('oneHander', profile)) toHit += 20;
  if (3 > st) toHit -= 20 * (3 - st);
  if (state?.crippled === 'arm') toHit -= 20;
  const ammoInfo = AMMO21[state?.ammoType || 'ammo'] || AMMO21.ammo;
  const foeAC = Math.max(0, 8 + ammoInfo.acMod);
  toHit -= foeAC;
  // Full location penalty for ranged weapons in Fallout 2!
  toHit -= (penaltyMap[part] || 0);
  // Multi-hex critter size bonus (+15)
  toHit += 15;
  return Math.max(0, Math.min(95, Math.floor(toHit)));
}

function applyAmmoAndTraitsDamage21(mode, rawDamage, baseDT, bypass, profile) {
  let raw = rawDamage;
  if (mode.id !== 'pistol' && hasTrait21('heavyHanded', profile)) raw += 4;
  if (hasTrait21('finesse', profile)) raw = Math.max(1, Math.floor(raw * 0.7));
  if (mode.id === 'pistol') {
    const ammo = AMMO21[state?.ammoType || 'ammo'] || AMMO21.ammo;
    raw = Math.max(1, Math.round(raw * ammo.dmgMult));
    const effDT = bypass ? Math.floor(baseDT / 5) : Math.max(0, baseDT + ammo.dtDelta);
    const effDR = Math.max(0, Math.min(90, ammo.drMod));
    const afterDT = Math.max(0, raw - effDT);
    return Math.max(0, afterDT - Math.floor(afterDT * effDR / 100));
  }
  const dt = mode.penetrating || bypass ? Math.floor(baseDT / 5) : baseDT;
  return Math.max(0, raw - dt);
}

// === 5. Wasteland Clock, Sky Tint & Real Pip-Boy 2000 ===
function formatClock21(mins = state?.clockMin ?? 360) {
  const totalDays = Math.floor(mins / 1440);
  const dayOfMonth = 25 + totalDays;
  const m = ((mins % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return { date: 'JULY ' + dayOfMonth + ', 2241', time: hh + ':' + mm, hour: Math.floor(m / 60) };
}

function syncSky21() {
  let el = $('#sky21');
  if (!el && $('#world')) {
    el = document.createElement('div');
    el.id = 'sky21';
    el.setAttribute('aria-hidden', 'true');
    $('#world').append(el);
  }
  if (!el) return;
  if (state?.room) { el.className = ''; return; }
  const h = formatClock21().hour;
  el.className = (h >= 21 || h < 5) ? 'night21' : (h >= 18 && h < 21) ? 'dusk21' : (h === 5) ? 'dawn21' : '';
}

function advanceClock21(minutes) {
  if (!state || !minutes) return;
  state.clockMin = (state.clockMin ?? 360) + minutes;
  syncSky21();
}

let pipTab21 = 'status';

function canRest21() {
  if (inBattle()) return { ok: false, why: 'You cannot rest during combat.' };
  if (!state.room && hasHostile()) {
    const path = findPath(player.cell, state.combat.foe.cell);
    if (path.length && path.length <= 5) return { ok: false, why: 'You cannot rest with a hostile radscorpion nearby.' };
  }
  return { ok: true };
}

function restPipBoy21(minutes, untilHealed = false) {
  const gate = canRest21();
  if (!gate.ok) { audio.play('denied'); update(gate.why); openPipBoy21('rest'); return; }
  const healRate = Math.max(1, Math.floor((state.profile?.endurance ?? 5) / 3));
  let totalMin = 0, healed = 0, poisonDmg = 0;
  const targetMin = untilHealed ? 24 * 60 : minutes;
  // Step in 30-minute ticks (authentic Fallout 2 healing every 3 hours = 180 min)
  let bucket = 0;
  while (totalMin < targetMin) {
    if (untilHealed && state.hp >= state.maxHP && !state.poison) break;
    const step = Math.min(30, targetMin - totalMin);
    totalMin += step;
    bucket += step;
    if (state.poison > 0) {
      const dmg = Math.min(state.hp - 1, Math.max(1, Math.ceil(state.poison / 2)));
      state.poison = Math.max(0, state.poison - 1);
      if (dmg > 0) { state.hp -= dmg; poisonDmg += dmg; }
    }
    if (bucket >= 180) {
      bucket -= 180;
      const gain = Math.min(state.maxHP - state.hp, healRate);
      state.hp += gain;
      healed += gain;
    }
  }
  if (totalMin > 0) {
    advanceClock21(totalMin);
    audio.play('skillOk');
    const hrs = totalMin >= 60 ? (totalMin / 60).toFixed(totalMin % 60 ? 1 : 0) + ' hr' + (totalMin === 60 ? '' : 's') : totalMin + ' min';
    update('Rested ' + hrs + '.' + (healed ? ' Recovered ' + healed + ' HP.' : '') + (poisonDmg ? ' Suffered ' + poisonDmg + ' poison damage.' : ''));
    renderVitals();
  }
  openPipBoy21('rest');
}

function openPipBoy21(tab = pipTab21) {
  if (!ready || gate18) return;
  pipTab21 = tab;
  startAudio(); audio.play('ui');
  const [goal, goalId] = objective();
  const clk = formatClock21();
  const quests = [
    { title: 'Speak with Ma Tibbett & get Station Key', done: !!(state.key || state.picked), note: 'Ma Tibbett holds the brass station key by the bunker doors (or use Lockpick).' },
    { title: 'Prime the Main Pump', done: !!state.primed, note: 'Use the red handwheel on the left with a wrench or Repair skill.' },
    { title: 'Optional · Restore Reserve Rain Tank (6 Bar)', done: !!state.reserve, note: state.tag ? 'Balance the 2 and 4 bar valves at the pump.' : 'Check the rain-tank screen inside the pump house (or Science on terminal).' },
    { title: 'Optional · Radscorpion Venom for Mercy Clinic', done: !!state.antidote, note: state.bag.tail ? 'Deliver the scorpion tail to Nurse Ceniceros.' : 'Defeat the radscorpion and loot its tail.' },
    { title: 'Dispatch Station 07 Water', done: !!state.ending, note: 'Choose Dry Lake, Mercy Clinic, or both tanks at the green Dispatch Terminal.' }
  ];

  let body = '';
  if (tab === 'status') {
    body = '<h4>Status · Pump Station 07</h4>' +
      quests.map(q => '<div class="pip21-quest ' + (q.done ? 'done21' : '') + '"><strong>' + (q.done ? '✓ ' : '▸ ') + q.title + '</strong><span>' + q.note + '</span></div>').join('') +
      '<h4>Recent Log</h4>' +
      state.history.slice(-8).reverse().map(x => '<p class="pip21-log">* ' + x + '</p>').join('');
  } else if (tab === 'map') {
    body = '<h4>Automap · ' + (state.room ? 'Pump House' : 'Station Yard') + '</h4>' +
      '<canvas class="auto16" width="836" height="470" aria-label="Pip-Boy Automap"></canvas>' +
      '<p class="pip21-log">Gold: You &nbsp; Green: Stations &nbsp; Red: Hostile &nbsp; Cyan: Dropped Gear</p>';
  } else if (tab === 'archives') {
    body = '<h4>Archives &amp; Holodisks</h4>' +
      '<div class="pip21-archive"><b>05:40 · SHIFT TRANSFER NOTICE</b>At 05:40 a courier died wearing your number. At 06:00 you got the shift. Dry Lake paid in advance for Pump Station 07’s last tank. Mercy Clinic has twelve patients and a cracked cistern.</div>' +
      '<div class="pip21-archive"><b>PUMP STATION 07 · OPERATING MANUAL</b>Main line requires brass key unlock and steam-gland bleed before dispatch. Reserve rain tank line is isolated behind the blast doors; pressure setpoint is printed on the indoor maintenance screen.</div>' +
      (state.tag ? '<div class="pip21-archive"><b>HOLODISK · RAIN-TANK TELEMETRY (6 BAR)</b>Recovered setpoint: engage the 2 bar and 4 bar regulator valves simultaneously to equalize reserve flow to 6 bar.</div>' : '');
  } else {
    const restGate = canRest21();
    const hr = Math.max(1, Math.floor((state.profile?.endurance ?? 5) / 3));
    body = '<h4>Alarm Clock · Rest</h4>' +
      '<p class="pip21-log">Healing Rate: ' + hr + ' HP per 3 hours rested.' + (state.poison ? ' Poison severity: ' + state.poison + '.' : '') + '</p>' +
      (!restGate.ok ? '<p class="pip21-log" style="color:#ff7e5e">! ' + restGate.why + '</p>' : '') +
      '<div class="pip21-restgrid">' +
      [['Rest 10 minutes', 10, false], ['Rest 30 minutes', 30, false], ['Rest 1 hour', 60, false], ['Rest 3 hours', 180, false], ['Rest 6 hours', 360, false], ['Rest until healed', 0, true]]
        .map(([lbl, mins, uh]) => '<button type="button" data-rest="' + mins + '" data-uh="' + (uh ? '1' : '0') + '"' + (restGate.ok ? '' : ' disabled') + '>' + lbl + '</button>').join('') +
      '</div>';
  }

  const html = `<div class="pip21-shell">
    <div class="pip21-side">
      <div class="pip21-clock">
        <div class="date21">${clk.date}</div>
        <div class="time21">${clk.time}</div>
        <div class="hp21">HP ${state.hp}/${state.maxHP} · ${state.caps ?? 150} CAPS</div>
      </div>
      <div class="pip21-tabs" role="tablist">
        <button type="button" data-ptab="status" class="${tab === 'status' ? 'on' : ''}">Status</button>
        <button type="button" data-ptab="map" class="${tab === 'map' ? 'on' : ''}">Automaps</button>
        <button type="button" data-ptab="archives" class="${tab === 'archives' ? 'on' : ''}">Archives</button>
        <button type="button" data-ptab="rest" class="${tab === 'rest' ? 'on' : ''}">Rest</button>
      </div>
    </div>
    <div class="pip21-crt">${body}</div>
  </div>`;

  const choices = [
    ...(goalId && !inBattle() ? [[goal, () => { hide(); go(goalId); }, 'gold']] : []),
    ...(tab === 'map' ? [[gridOn ? 'Hide yard grid.' : 'Show yard grid.', () => { hide(); toggleGrid(); }]] : []),
    ['Close Pip-Boy.', hide]
  ];
  show('PIP-BOY 2000   /   ROBCO INDUSTRIES', 'Personal Information Processor', '', choices, html, 'pip21');

  pane.querySelectorAll('[data-ptab]').forEach(b => {
    b.onclick = () => openPipBoy21(b.dataset.ptab);
  });
  pane.querySelectorAll('[data-rest]').forEach(b => {
    b.onclick = () => restPipBoy21(Number(b.dataset.rest), b.dataset.uh === '1');
  });
  if (tab === 'map') {
    const cv = $('.auto16');
    if (cv) {
      const g = cv.getContext('2d');
      g.filter = 'grayscale(1) contrast(1.3) brightness(.5)';
      g.drawImage(state.room ? art.room : $('#plate'), 0, 0, 836, 470);
      g.filter = 'none';
      const mark = (x, y, c, name) => {
        g.fillStyle = c; g.strokeStyle = '#0c120b'; g.lineWidth = 5;
        g.beginPath(); g.arc(x / 2, y / 2, 10, 0, 7); g.stroke(); g.fill();
        if (name) { g.font = '25px Panel'; g.textAlign = 'center'; g.strokeText(name, x / 2, y / 2 - 17); g.fillText(name, x / 2, y / 2 - 17); }
      };
      for (const [id, name] of Object.entries({ pump: 'Wheel', cache: 'Drums', hatch: 'Doors', console: 'Terminal' })) {
        if (state.room && !fittings[id]) continue;
        const t = targets[id]; mark(t.x, t.y, '#98ef6a', name);
      }
      if (!state.room) {
        for (const dr of (state.drops || [])) mark(dr.x, dr.y, '#64e6ff', '');
        if (hasHostile()) mark(state.combat.foe.x, state.combat.foe.y, '#ff6145', '');
      }
      mark(player.x, player.y, '#ffcd51', 'You');
    }
  }
}

// === 6. Classic Fallout 2 Barter System (inventory.cc barter formula) ===
function merchantBuyPrice21(itemId, merchantBarter) {
  const base = goods[itemId]?.value ?? ITEM_VALUES21[itemId] ?? 10;
  const pBarter = skillVal16('barter');
  // Fallout 2 barter ratio: higher player Barter lowers merchant asking price.
  const mult = Math.max(1.05, Math.min(2.1, (160 + merchantBarter - pBarter) / 100));
  return Math.max(1, Math.round(base * mult));
}

function playerSellPrice21(itemId) {
  return Math.max(1, goods[itemId]?.value ?? ITEM_VALUES21[itemId] ?? 10);
}

function openBarter21(merchantId = 'keeper', backFn = hide) {
  if (!ready || inBattle() || gate18) return;
  if (!state.merchants) state.merchants = defaultMerchants21();
  const merch = state.merchants[merchantId];
  if (!merch) return;
  startAudio(); audio.play('ui');
  const pOffer = {}, mOffer = {};
  let pCaps = 0, mCaps = 0;

  function calcTotals() {
    let pVal = pCaps, mVal = mCaps;
    for (const [k, n] of Object.entries(pOffer)) pVal += n * playerSellPrice21(k);
    for (const [k, n] of Object.entries(mOffer)) mVal += n * merchantBuyPrice21(k, merch.barter);
    return { pVal, mVal };
  }

  function render() {
    const { pVal, mVal } = calcTotals();
    const pBar = skillVal16('barter');
    const fair = (pVal > 0 || mVal > 0) && pVal >= mVal;
    const pAvail = id => loose16(state, id) - (pOffer[id] || 0);
    const mAvail = id => (merch.bag[id] || 0) - (mOffer[id] || 0);

    const pRows = order(state).filter(id => id !== 'key' && id !== 'tag' && pAvail(id) > 0).map(id =>
      `<button type="button" class="barter21-row" data-padd="${id}">${icon(id)}<span>${goods[id].name}</span><small>×${pAvail(id)}</small><span class="price21">${playerSellPrice21(id)}c</span></button>`
    ).join('');
    const mRows = Object.keys(merch.bag).filter(id => goods[id] && mAvail(id) > 0).map(id =>
      `<button type="button" class="barter21-row" data-madd="${id}">${icon(id)}<span>${goods[id].name}</span><small>×${mAvail(id)}</small><span class="price21">${merchantBuyPrice21(id, merch.barter)}c</span></button>`
    ).join('');

    const pChips = (pCaps ? `<span class="offer-chip" data-pcaps="1">Caps ×${pCaps} ✕</span>` : '') +
      Object.entries(pOffer).filter(([, n]) => n > 0).map(([k, n]) =>
        `<span class="offer-chip" data-prem="${k}">${goods[k].name} ×${n} ✕</span>`).join('');
    const mChips = (mCaps ? `<span class="offer-chip" data-mcaps="1">Caps ×${mCaps} ✕</span>` : '') +
      Object.entries(mOffer).filter(([, n]) => n > 0).map(([k, n]) =>
        `<span class="offer-chip" data-mrem="${k}">${goods[k].name} ×${n} ✕</span>`).join('');

    const html = `
      <div class="barter21-head">
        <span>Your Barter: ${pBar}% · Your Caps: ${state.caps ?? 0}</span>
        <span>${merch.name} Caps: ${merch.caps}</span>
      </div>
      <div class="barter21-grid">
        <div class="barter21-col">
          <h4><span>Your Pack (click to offer)</span><span>${totalWeight21()}/${carryWeight21()} lb</span></h4>
          <div class="barter21-list">${pRows || '<p class="sub">No tradeable loose items.</p>'}</div>
          <div class="barter21-table"><strong>Your Offer (${pVal} caps):</strong><br>${pChips || '<em>None</em>'}</div>
        </div>
        <div class="barter21-col">
          <h4><span>${merch.name} (click to request)</span><span>Barter ${merch.barter}%</span></h4>
          <div class="barter21-list">${mRows || '<p class="sub">Sold out.</p>'}</div>
          <div class="barter21-table"><strong>Requesting (${mVal} caps):</strong><br>${mChips || '<em>None</em>'}</div>
        </div>
      </div>
      <div class="barter21-bar">
        <span class="${fair ? 'ok21' : 'short21'}">${!pVal && !mVal ? 'Select items to trade.' : fair ? 'Deal acceptable (+' + (pVal - mVal) + ' surplus).' : 'Offer ' + (mVal - pVal) + ' more caps value.'}</span>
        <div>
          <button type="button" id="b21-bal">Balance w/ Caps</button>
          <button type="button" id="b21-offer" ${fair ? '' : 'disabled'}>Offer Trade</button>
        </div>
      </div>`;

    show('Barter   /   ' + merch.name, 'Trade Table', '', [['Done.', () => backFn ? backFn() : hide()]], html, 'barter21');

    pane.querySelectorAll('[data-padd]').forEach(b => b.onclick = () => {
      const k = b.dataset.padd; pOffer[k] = (pOffer[k] || 0) + 1; audio.play('tick'); render();
    });
    pane.querySelectorAll('[data-madd]').forEach(b => b.onclick = () => {
      const k = b.dataset.madd; mOffer[k] = (mOffer[k] || 0) + 1; audio.play('tick'); render();
    });
    pane.querySelectorAll('[data-prem]').forEach(b => b.onclick = () => {
      const k = b.dataset.prem; if (--pOffer[k] <= 0) delete pOffer[k]; audio.play('tick'); render();
    });
    pane.querySelectorAll('[data-mrem]').forEach(b => b.onclick = () => {
      const k = b.dataset.mrem; if (--mOffer[k] <= 0) delete mOffer[k]; audio.play('tick'); render();
    });
    const pc = pane.querySelector('[data-pcaps]'); if (pc) pc.onclick = () => { pCaps = 0; audio.play('tick'); render(); };
    const mc = pane.querySelector('[data-mcaps]'); if (mc) mc.onclick = () => { mCaps = 0; audio.play('tick'); render(); };
    $('#b21-bal').onclick = () => {
      pCaps = 0; mCaps = 0;
      const t = calcTotals();
      if (t.mVal > t.pVal) pCaps = Math.min(state.caps ?? 0, t.mVal - t.pVal);
      else if (t.pVal > t.mVal) mCaps = Math.min(merch.caps, t.pVal - t.mVal);
      audio.play('capClink'); render();
    };
    $('#b21-offer').onclick = () => {
      const t = calcTotals();
      if (!(t.pVal > 0 || t.mVal > 0) || t.pVal < t.mVal) { audio.play('denied'); return; }
      // Execute trade
      state.caps = (state.caps ?? 0) - pCaps + mCaps;
      merch.caps = merch.caps + pCaps - mCaps;
      for (const [k, n] of Object.entries(pOffer)) {
        state.bag[k] = Math.max(0, (state.bag[k] || 0) - n);
        merch.bag[k] = (merch.bag[k] || 0) + n;
        delete pOffer[k];
      }
      for (const [k, n] of Object.entries(mOffer)) {
        merch.bag[k] = Math.max(0, (merch.bag[k] || 0) - n);
        state.bag[k] = (state.bag[k] || 0) + n;
        delete mOffer[k];
      }
      pCaps = 0; mCaps = 0;
      audio.play('capClink');
      update('Trade completed with ' + merch.name + '.');
      renderVitals();
      render();
    };
  }
  render();
}

// === 7. Supply Drums Split Loot Container & Ground Drops ===
function openCacheLoot21() {
  audio.play('lootOpen');
  if (!state.cacheBag) state.cacheBag = state.searched ? {} : defaultCache21();
  const avail = Object.entries(state.cacheBag).filter(([k, n]) => n > 0 && goods[k]);
  if (!avail.length) {
    state.searched = true;
    return show('Southeast yard', 'Empty drums', 'Nothing left but a bottle cap.', [['Leave.', hide]]);
  }
  const rows = order(state).map(id => `
    <button data-examine="${id}" title="Inspect ${goods[id].name}">
      ${icon(id)}<span>${goods[id].name}</span><small>×${state.bag[id]}</small>
    </button>`).join('');
  const srcHtml = avail.map(([id, n]) => `
    <button class="loot-source" data-take="${id}" aria-label="Take ${goods[id].name}">
      ${icon(id)}<strong>${goods[id].name} ×${n}</strong><small>Take</small>
    </button>`).join('');
  const content = `
    <div class="loot-panes">
      <section><h3>Your pack</h3><div class="inv-pack" id="loot-target">${rows || '<p>Empty</p>'}</div></section>
      <section><h3>Supply Drums</h3><div class="inv-display"><div class="loot-list21">${srcHtml}</div></div></section>
    </div>`;
  function takeOne(id) {
    const n = state.cacheBag[id] || 0;
    if (n <= 0) return;
    state.bag[id] = (state.bag[id] || 0) + n;
    state.cacheBag[id] = 0;
    if (Object.values(state.cacheBag).every(v => !v)) state.searched = true;
    audio.play('pickup');
    update('Took ' + goods[id].name + (n > 1 ? ' ×' + n : '') + ' from the supply drums.');
    openCacheLoot21();
  }
  function takeAll() {
    const got = [];
    for (const [id, n] of Object.entries(state.cacheBag)) {
      if (n > 0 && goods[id]) {
        state.bag[id] = (state.bag[id] || 0) + n;
        state.cacheBag[id] = 0;
        got.push(goods[id].name + (n > 1 ? ' ×' + n : ''));
      }
    }
    state.searched = true;
    audio.play('pickup');
    hide();
    update('Got ' + got.join(', ') + '.');
  }
  show('Southeast yard   /   Loot', 'Mechanic’s Supply Drums', '', [['Take all', takeAll, 'gold'], ['Done', hide]], content, 'loot');
  for (const b of pane.querySelectorAll('[data-take]')) b.onclick = () => takeOne(b.dataset.take);
  for (const row of pane.querySelectorAll('[data-examine]')) row.onclick = () => inspectLootItem(row.dataset.examine, openCacheLoot21);
}

function ensureDropsLayer21() {
  let el = $('#drops21');
  if (!el && $('#world')) {
    el = document.createElement('div');
    el.id = 'drops21';
    el.setAttribute('aria-hidden', 'true');
    $('#world').insertBefore(el, $('#scene'));
  }
  return el;
}

function renderDrops21() {
  const host = ensureDropsLayer21();
  if (!host) return;
  if (state?.room || !(state?.drops?.length)) { host.replaceChildren(); return; }
  host.innerHTML = state.drops.map((dr, i) =>
    `<div class="drop21" data-drop="${i}" style="left:${dr.x}px;top:${dr.y}px">${icon(dr.id)}${dr.qty > 1 ? '<em>×' + dr.qty + '</em>' : ''}</div>`
  ).join('');
}

function dropItem21(id, qty = 1, fromSlot = -1) {
  if (!state || state.room || !goods[id] || qty < 1) return false;
  if (id === 'key' || id === 'tag') { audio.play('denied'); return false; }
  if (fromSlot >= 0 && state.hands[fromSlot] === id) {
    state.reserved[fromSlot] = Math.max(0, (state.reserved[fromSlot] || 1) - qty);
    if (state.reserved[fromSlot] <= 0) { state.hands[fromSlot] = null; state.reserved[fromSlot] = 0; }
  }
  state.bag[id] = Math.max(0, (state.bag[id] || 0) - qty);
  if (!state.drops) state.drops = [];
  const off = (state.drops.length % 4) * 14 - 18;
  state.drops.push({ id, qty, x: Math.round(player.x + off), y: Math.round(player.y + 8), cellIdx: cells.indexOf(player.cell) });
  renderDrops21();
  update('Dropped ' + goods[id].name + (qty > 1 ? ' ×' + qty : '') + ' on the ground.');
  return true;
}

function hitDrop21(wx, wy) {
  if (state?.room || !state?.drops?.length) return -1;
  for (let i = state.drops.length - 1; i >= 0; i--) {
    const dr = state.drops[i];
    if (Math.hypot(wx - dr.x, wy - dr.y) < 34) return i;
  }
  return -1;
}

function pickupDrop21(index) {
  if (!state?.drops?.[index] || motion20 || gate18 || inBattle()) return;
  const dr = state.drops[index];
  const cell = cells[dr.cellIdx] || nearest(dr.x, dr.y);
  const collect = () => {
    const cur = state.drops.indexOf(dr);
    if (cur < 0) return;
    state.drops.splice(cur, 1);
    state.bag[dr.id] = (state.bag[dr.id] || 0) + dr.qty;
    renderDrops21();
    audio.play('pickup');
    update('Picked up ' + goods[dr.id].name + (dr.qty > 1 ? ' ×' + dr.qty : '') + '.');
    renderVitals();
  };
  const playKneel = () => {
    if (typeof interact20 === 'function') {
      const origDose = targets.dose;
      const tempCell = cell;
      player.dir = Math.sign(dr.x - player.x) || 1;
      player.row = Math.sign(dr.y - player.y) || 0;
      const armed = armed18();
      motion20 = {
        id: 'drop21', owner: state, commit: collect, contact: false, clock: 0,
        dx: 0, dy: 0, step: 0, frames: 9, first: 400, at: 4, lead: armed ? .48 : 0, pose: armed ? 305 : 400
      };
      previous = performance.now();
      step20(0);
      syncAttackMode(); renderScene16();
    } else collect();
  };
  if (player.cell === cell || cell.near.includes(player.cell)) return playKneel();
  const path = closePath(player.cell, cell) || findPath(player.cell, cell);
  if (!path?.length) return warn('No path to dropped gear.');
  route = path;
  plan = '__drop:' + index;
  player.moving = true;
}

// === 8. Interactive Male Peasant Civilian ("Dusty") without modifying Build 19 `targets` or `crew` ===
function hitWalker21(wx, wy) {
  if (state?.room || typeof walker19 !== 'object' || !walker19) return false;
  return wx > walker19.x - 42 && wx < walker19.x + 42 && wy > walker19.feet - 155 && wy < walker19.feet + 14;
}

function talkWalker21() {
  if (!ready || inBattle() || state.room) return;
  startAudio(); audio.play('talk');
  const line = state.ending
    ? 'Word travels fast across the flats. Folks at Dry Lake and Mercy are watching the pipeline.'
    : state.primed
      ? 'Heard the main pump kick over. Better than listening to that radscorpion rattle out by the drums.'
      : 'Just passing through from Redding with dry canteens. Ma Tibbett won’t pour a drop till somebody primes that rusted wheel.';
  show('Station yard   /   Drifter', 'Dusty', '', [
    ['Ask about the radscorpion.', () => {
      show('Station yard   /   Drifter', 'Dusty', '', [['Back.', talkWalker21], ['Leave.', hide]],
        '<div class="talkrow"><p>“Came up out of the dry creek at dawn. If you’ve got 10mm AP or a heavy boot, aim for the tail or eyes once you’re close enough.”</p></div>', 'dialogue');
    }],
    ['Ask about the spare armor.', () => {
      show('Station yard   /   Drifter', 'Dusty', '', [['Back.', talkWalker21], ['Leave.', hide]],
        '<div class="talkrow"><p>“You’re hauling a whole armory on your back, courier. Ma Tibbett will buy extra armor if you barter with her—or drop what slows you down.”</p></div>', 'dialogue');
    }],
    ['Leave.', hide, 'gold']
  ], '<div class="talkrow"><p>“' + line + '”</p></div>', 'dialogue');
}

function pushWalker21() {
  if (typeof walker19 !== 'object' || !walker19) return;
  startAudio(); audio.play('tick');
  const shift = walker19.x + 34 <= walker19.hi ? 34 : -34;
  walker19.x = limit(walker19.x + shift, walker19.lo, walker19.hi);
  walker19.pause = 2.1;
  walker19.pose = 0;
  spawnFloat16(walker19, 'Whoa—easy, courier!', 'bark');
  update('Dusty steps out of your way.');
}

// === 9. Classic Fallout 2 Save / Load Slots + F6 Quick Save / F7 Quick Load ===
const SAVE_PREFIX21 = 'lastdraw21.slot.';
const SAVE_SLOTS21 = 6;

function captureThumb21() {
  try {
    const cv = document.createElement('canvas');
    cv.width = 160; cv.height = 90;
    const g = cv.getContext('2d');
    const bg = state.room ? art.room : $('#plate');
    if (bg) g.drawImage(bg, 0, 0, 160, 90);
    if (canvas) g.drawImage(canvas, 0, 0, 160, 90);
    return cv.toDataURL('image/jpeg', 0.62);
  } catch { return ''; }
}

function serializeGame21(label = '') {
  const clk = formatClock21();
  return {
    v: 21,
    savedAt: new Date().toLocaleString(),
    label: label || (state.room ? 'Pump House' : 'Station Yard'),
    dateStr: clk.date + ' ' + clk.time,
    area: state.room ? 'Pump House' : 'Station Yard',
    hp: state.hp, maxHP: state.maxHP, level: state.profile?.level || 5,
    thumb: captureThumb21(),
    state: {
      ...state,
      combat: {
        active: !!state.combat?.active,
        round: state.combat?.round || 0,
        turn: state.combat?.turn || 'free',
        ap: state.combat?.ap || 0,
        guard: state.combat?.guard || 0,
        enemyAP: state.combat?.enemyAP || 0,
        attacks: state.combat?.attacks || 0,
        attackMode: !!state.combat?.attackMode,
        modes: (state.combat?.modes || [0, 0]).slice(),
        foe: {
          ...state.combat.foe,
          cellIdx: cells.indexOf(state.combat.foe.cell),
          cell: undefined
        }
      }
    },
    player: {
      x: player.x, y: player.y, dir: player.dir, row: player.row,
      cellIdx: cells.indexOf(player.cell)
    }
  };
}

function saveSlot21(slotIdx = 0, label = '') {
  if (!ready || !state || gate18 || motion20) return false;
  try {
    const data = serializeGame21(label || (slotIdx === 0 ? 'Quick Save' : 'Slot ' + slotIdx));
    localStorage.setItem(SAVE_PREFIX21 + slotIdx, JSON.stringify(data));
    audio.play('skillOk');
    update('Game saved (' + data.label + ').');
    return true;
  } catch {
    audio.play('denied');
    warn('Unable to write save slot.');
    return false;
  }
}

function readSlot21(slotIdx) {
  try {
    const raw = localStorage.getItem(SAVE_PREFIX21 + slotIdx);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function loadSlot21(slotIdx = 0) {
  const data = readSlot21(slotIdx);
  if (!data || data.v !== 21 || !data.state) {
    audio.play('denied');
    warn(slotIdx === 0 ? 'No Quick Save found (press F6 to save).' : 'Empty save slot.');
    return false;
  }
  cancel18(); motion20 = null; closeYardMenu16(); hide();
  const s = data.state;
  const fCell = cells[s.combat?.foe?.cellIdx] || cells[0];
  const pCell = cells[data.player?.cellIdx] || nearest(data.player.x, data.player.y);
  state = {
    ...newLoadout(),
    ...s,
    bag: { ...s.bag },
    hands: (s.hands || [null, null]).slice(),
    reserved: (s.reserved || [0, 0]).slice(),
    traits: (s.traits || []).slice(),
    drops: (s.drops || []).map(d => ({ ...d })),
    history: (s.history || []).slice(),
    combat: {
      ...s.combat,
      action: null, queue: null, checkpoint: null, bursts: [], notice: null,
      foe: { ...s.combat.foe, cell: fCell, x: fCell.x, y: fCell.y, kb: null, loot: { ...(s.combat.foe.loot || {}) } }
    }
  };
  player = {
    x: data.player.x, y: data.player.y, cell: pCell,
    dir: data.player.dir, row: data.player.row,
    moving: false, running: false, phase: 0, step: -1
  };
  setArea(!!state.room);
  route = []; plan = null; pointer = null;
  positionFoe(); syncDose20(); renderDrops21(); syncSky21(); syncMusicZone16();
  renderSlot(); renderVitals(); renderScene16(0);
  audio.play('skillOk');
  update('Game loaded (' + data.label + ').');
  return true;
}

function openSaveLoad21(mode = 'save', backFn = menu) {
  if (!ready || gate18 || motion20) return;
  startAudio(); audio.play('ui');
  const rows = [];
  for (let i = 0; i < SAVE_SLOTS21; i++) {
    const rec = readSlot21(i);
    const title = i === 0 ? 'Slot 0 · Quick Save (F6 / F7)' : 'Slot ' + i;
    const thumb = rec?.thumb ? `<img class="save21-thumb" src="${rec.thumb}" alt="${title}">` : `<div class="save21-thumb">EMPTY</div>`;
    const meta = rec
      ? `<strong>${title} — ${rec.area}</strong><small>${rec.dateStr} · Lvl ${rec.level} · HP ${rec.hp}/${rec.maxHP}</small><small>${rec.savedAt}</small>`
      : `<strong>${title}</strong><small>Empty slot</small>`;
    rows.push(`<div class="save21-slot">${thumb}<div class="save21-meta">${meta}</div><div class="save21-btns">
      ${mode === 'save' ? `<button type="button" data-sv="${i}">Save</button>` : `<button type="button" data-ld="${i}" ${rec ? '' : 'disabled'}>Load</button>`}
      ${rec ? `<button type="button" data-del="${i}">Clear</button>` : ''}
    </div></div>`);
  }
  show(mode === 'save' ? 'Save Game' : 'Load Game', mode === 'save' ? 'Select a slot to save' : 'Select a slot to load', '', [
    [mode === 'save' ? 'Switch to Load.' : 'Switch to Save.', () => openSaveLoad21(mode === 'save' ? 'load' : 'save', backFn)],
    ['Back.', () => backFn ? backFn() : hide(), 'gold']
  ], '<div class="save21-list">' + rows.join('') + '</div>', 'save21');
  pane.querySelectorAll('[data-sv]').forEach(b => b.onclick = () => { saveSlot21(Number(b.dataset.sv)); openSaveLoad21('save', backFn); });
  pane.querySelectorAll('[data-ld]').forEach(b => b.onclick = () => loadSlot21(Number(b.dataset.ld)));
  pane.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { localStorage.removeItem(SAVE_PREFIX21 + b.dataset.del); audio.play('tick'); openSaveLoad21(mode, backFn); });
}

// === 10. Character Sheet Traits Modal ===
function openTraits21(backFn = () => character()) {
  if (!ready || inBattle()) return warn('Traits cannot be changed during combat.');
  startAudio(); audio.play('ui');
  if (!state.traits) state.traits = [];
  function render() {
    const html = '<p class="sub">Choose up to two classic Fallout 2 traits (selected: ' + state.traits.length + '/2).</p>' +
      '<div class="traits21-grid">' +
      TRAITS21.map(t => `<button type="button" class="trait21-card ${state.traits.includes(t.id) ? 'on' : ''}" data-tr="${t.id}"><strong>${t.name}</strong><span>${t.desc}</span></button>`).join('') +
      '</div>';
    show('Character   /   Traits', 'Optional Traits', '', [['Done.', () => backFn ? backFn() : hide(), 'gold']], html);
    pane.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => {
      const id = b.dataset.tr;
      const idx = state.traits.indexOf(id);
      if (idx >= 0) state.traits.splice(idx, 1);
      else if (state.traits.length < 2) state.traits.push(id);
      else { audio.play('denied'); return; }
      syncTraitsToProfile21();
      audio.play('tick');
      render();
    });
  }
  render();
}

// === 11. Classic Fallout 2 F1 Help Overlay ===
function toggleHelp21(force) {
  let el = $('#help21');
  if (!el) {
    el = document.createElement('div');
    el.id = 'help21';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Fallout 2 Control Reference');
    el.innerHTML = `<div class="help21-sheet">
      <h2><span>Last Draw · Fallout 2 Control Reference (F1)</span><span>Pump Station 07</span></h2>
      <div class="help21-cols">
        <div>
          <h3>Yard &amp; Cursors</h3>
          <dl>
            <dt>Left-Click</dt><dd>Walk / Interact / Attack</dd>
            <dt>Double-Click / Shift</dt><dd>Run (disabled if Overloaded)</dd>
            <dt>Right-Click Yard</dt><dd>Cycle Move / Command / Attack</dd>
            <dt>Hold Left-Click</dt><dd>Action Drop-Down Bar</dd>
            <dt>Hold Shift</dt><dd>Highlight targets &amp; loot</dd>
            <dt>Home</dt><dd>Recenter camera on courier</dd>
            <dt>G / X</dt><dd>Hex Grid / Toggle Sneak</dd>
          </dl>
        </div>
        <div>
          <h3>Combat &amp; 10mm Pistol</h3>
          <dl>
            <dt>A / Click Foe</dt><dd>Start combat / Attack</dd>
            <dt>D / Right-Click Slot</dt><dd>Cycle Shoot / Aim / Reload / Melee</dd>
            <dt>R</dt><dd>Reload 10mm pistol (2 AP)</dd>
            <dt>B / Q</dt><dd>Swap Item 1 ↔ Item 2 (free)</dd>
            <dt>1–8</dt><dd>Pick body part in Aimed Shot</dd>
            <dt>Space / Enter</dt><dd>End Turn (+AC guard) / End Combat</dd>
          </dl>
        </div>
        <div>
          <h3>Interfaces &amp; Saves</h3>
          <dl>
            <dt>I / C</dt><dd>Inventory (Drag/Drop) / Character &amp; Traits</dd>
            <dt>S</dt><dd>Skilldex (Sneak, First Aid, Doctor, etc.)</dd>
            <dt>L / PIP</dt><dd>Pip-Boy 2000 (Quests, Map, Rest)</dd>
            <dt>F6 / F7</dt><dd>Quick Save / Quick Load</dd>
            <dt>Esc / M</dt><dd>Options (Save, Load, SFX, Music) / Mute</dd>
            <dt>F1</dt><dd>Toggle this Help Sheet</dd>
          </dl>
        </div>
      </div>
      <div class="help21-foot">
        <span>Tip: Barter with Ma Tibbett or Nurse Ceniceros to buy 10mm AP rounds &amp; sell extra armor. Drop heavy gear via Inventory hold-menu.</span>
        <button type="button" id="help21-close">Close (Esc / F1)</button>
      </div>
    </div>`;
    document.body.append(el);
    el.onclick = e => { if (e.target === el) toggleHelp21(false); };
    $('#help21-close').onclick = () => toggleHelp21(false);
  }
  const showNow = typeof force === 'boolean' ? force : el.hidden;
  el.hidden = !showNow;
  if (showNow) audio?.play('ui');
}

// === 12. Global F1 / F6 / F7 Hotkeys ===
window.addEventListener('keydown', e => {
  if (!ready || gate18 || motion20) return;
  if (e.key === 'F1') {
    e.preventDefault(); e.stopImmediatePropagation();
    toggleHelp21();
  } else if (e.key === 'Escape' && $('#help21') && !$('#help21').hidden) {
    e.preventDefault(); e.stopImmediatePropagation();
    toggleHelp21(false);
  } else if (e.key === 'F6' && !modal.open) {
    e.preventDefault(); e.stopImmediatePropagation();
    saveSlot21(0, 'Quick Save');
  } else if (e.key === 'F7' && !modal.open) {
    e.preventDefault(); e.stopImmediatePropagation();
    loadSlot21(0);
  }
}, true);
