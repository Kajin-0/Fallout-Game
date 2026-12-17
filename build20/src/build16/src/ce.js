'use strict';
// Fallout 2 Community Edition (fallout2-ce) remaster layer:
// 1. Mechanical HUD polish (rolling HP/AC odometers, animated combat shutter + SFX,
//    AP cost preview pips, status pills, prose combat log, armor-aware footsteps).
// 2. 3-mode yard cursor (Red Hex / Gold Command Arrow / Red Combat Crosshair),
//    left-hold vertical Action Drop-Down Bar, double-click/Shift run, concurrent overhead floats.
// 3. Combat & Skilldex depth (Sequence initiative, unarmed critical misses, hex knockback
//    & wall slams + prone stand-up, radscorpion poison, reactive AI, and real skill rolls).

let yardMode16 = 'move';       // 'move' | 'command' | 'attack'
let alwaysRun16 = false;
let shiftPeek16 = false;
let meterPrev16 = { hp: '', ac: '' };
let meterArmed16 = false;
let wasCombat16 = false;
let shutterTimer16 = null;
let hoverAP16 = 0;
let worldMouse16 = null;
let lastClick16 = { t: 0, x: 0, y: 0 };
let yardHold16 = null;
let yardMenuOpen16 = false;
let suppressEnemyClick16 = false;
let floats16 = [];
let nextBark16 = 6.5;
let poisonClock16 = 0;

// === 1. Procedural Fallout 2 Audio Cues (armor-aware footsteps, shutter, reel, poison, fumble, knockback) ===
(function installAudioCE16() {
  if (typeof Soundscape !== 'function') return;
  const lightBoot = side => {
    const toe = side ? 34 : 24;
    return [
      [0, 38, 2240, 1180, .095, .6, .74], [2, 118, 420, 140, .11, 3, .55],
      [3, 130, side ? 155 : 178, side ? 74 : 82, .125, 2],
      [toe, 96, 360, 145, .088, 2], [toe + 5, 108, 1780, 620, .068, 7, .88]
    ];
  };
  Object.assign(Soundscape.cues, {
    bootStep: lightBoot(false),
    bootStepAlt: lightBoot(true),
    // Descending metal shutter slide + solid latch clunk.
    shutterClose: [
      [0, 128, 1680, 420, .14, 18, .78], [10, 136, 460, 210, .082, 24, 'motor'],
      [126, 72, 2650, 740, .19, .5, .86], [128, 210, 162, 54, .27, 2],
      [131, 145, 518, 492, .055, 1, 'plate']
    ],
    // Subtle mechanical odometer drum click.
    reel: [[0, 19, 3180, 1620, .052, .3, .76], [1, 32, 1280, 920, .024, .5]],
    // Toxic hiss + low organic throb.
    poison: [
      [0, 195, 2850, 920, .11, 18, .92], [12, 240, 210, 98, .12, 22],
      [60, 160, 1640, 640, .078, 14, .85]
    ],
    // Unarmed critical miss slip/off-balance scrape.
    fumble: [
      [0, 110, 1480, 520, .125, 4, .88], [32, 145, 260, 88, .17, 2],
      [62, 95, 920, 340, .09, 3, .72]
    ],
    // Heavy knockback thud + grit skid.
    knockback: [
      [0, 70, 2200, 680, .24, .5, .82], [2, 290, 152, 46, .42, 2],
      [38, 190, 1340, 390, .16, 12, .91], [54, 150, 340, 118, .14, 4, .55]
    ],
    // Crisp Pip-Boy skill success confirmation.
    skillOk: [
      [0, 68, 740, 742, .062, 1], [62, 112, 1108, 1110, .075, 1],
      [64, 90, 2216, 2205, .024, 1]
    ],
    // Metal container / supply drum lid unlatch.
    lootOpen: [
      [0, 52, 2480, 1120, .14, .6, .78], [4, 130, 480, 210, .12, 2, .65],
      [48, 86, 1520, 640, .11, 4, .82]
    ]
  });
  const origPlay = Soundscape.prototype.play;
  Soundscape.prototype.play = function (id, action) {
    if (id === 'reel') {
      if (!this.enabled || !this.ctx || document.hidden) return;
      const t = this.ctx.currentTime;
      if (t - (this.last.reel || 0) < .042) return;
      this.last.reel = t;
      if (this.bank?.play(this, 'reel', action)) return;
      this._oneShot('reel', .97 + .06 * Math.random());
      return;
    }
    if (id === 'step' && typeof playerSkin === 'function' && playerSkin() !== 'T51b') {
      if (!this.enabled || !this.ctx || document.hidden) return;
      const t = this.ctx.currentTime;
      const gap = player?.running ? .095 : .14;
      if (t - (this.last.step || 0) < gap) return;
      this.last.step = t;
      const right = action === 'R' || (action !== 'L' && this.otherFoot);
      this.otherFoot = !right;
      const bootId = right ? 'bootStepAlt' : 'bootStep';
      if (this.bank?.play(this, bootId, action)) return;
      const pitch = (state?.sneak ? .86 : player?.running ? 1.12 : 1) * (.96 + .08 * Math.random());
      this._oneShot(bootId, pitch);
      return;
    }
    if (id === 'step' && player?.running) {
      // Allow brisker power-armor cadence while running.
      if (this.ctx && this.last.step && this.ctx.currentTime - this.last.step >= .095 && this.ctx.currentTime - this.last.step < .14) {
        this.last.step = this.ctx.currentTime - .15;
      }
    }
    return origPlay.call(this, id, action);
  };
})();

// === 2. Skill & Combat Helpers ===
function skillVal16(id) {
  try {
    const row = CharacterStats.open(state).skills.find(s => s.id === id);
    return row ? row.value : 0;
  } catch { return 0; }
}
function die16(faces = 100, rng = Math.random) {
  return 1 + Math.floor(rng() * faces);
}
function playerSequence16() {
  return (state.profile?.perception ?? 5) * 2;
}
function sneakRange16() {
  if (!state.sneak) return 5;
  const sk = skillVal16('sneak');
  return Math.max(2, 5 - Math.floor(sk / 25));
}
function skillRoll16(id, mod = 0, rng = Math.random) {
  const val = Math.max(5, Math.min(95, skillVal16(id) + mod));
  const roll = die16(100, rng);
  return { ok: roll <= val, val, roll };
}

// === 3. Mechanical HUD: Rolling Odometers, Shutter Animation, AP Preview, Status Pills ===
function rollMeter16(name, value) {
  const out = $('#' + name);
  if (!out) return;
  const text = String(Math.max(0, Math.round(value))).padStart(3, '0');
  const prev = meterPrev16[name];
  const prevNum = prev ? Number(prev) : value;
  const animate = meterArmed16 && prev && prev !== text && !reduced;
  const dir = value >= prevNum ? 'roll-up' : 'roll-down';
  out.innerHTML = text.split('').map((d, i) => {
    const changed = animate && prev[i] !== d;
    if (!changed) return '<em>' + d + '</em>';
    return '<em class="' + dir + '" data-prev="' + prev[i] + '" style="animation-delay:' + (i * 28) + 'ms">' + d + '</em>';
  }).join('');
  out.setAttribute('aria-label', (name === 'hp' ? 'Hit points ' : 'Armor class ') + value);
  meterPrev16[name] = text;
  if (animate && typeof audio !== 'undefined') audio.play('reel');
}

function previewAP16(cost = 0) {
  hoverAP16 = cost || 0;
  const pts = $('#points');
  if (!pts || !inBattle()) return;
  const c = state.combat;
  const pips = pts.children;
  const over = hoverAP16 > c.ap;
  for (let i = 0; i < pips.length; i++) {
    const lit = i < c.ap;
    pips[i].classList.toggle('spend', !over && hoverAP16 > 0 && lit && i >= c.ap - hoverAP16);
    pips[i].classList.toggle('short', over && i < Math.min(pips.length, hoverAP16));
  }
}

function renderStatus16() {
  const host = $('#status16');
  if (!host || !state) return;
  const pills = [];
  if (state.poison > 0) {
    pills.push('<button type="button" class="pill16 poison" data-status="poison" title="Radscorpion venom (severity ' + state.poison + '). Cure with Doctor, Super Stimpak, or Nurse Ceniceros."><i></i>POISONED</button>');
  }
  if (state.sneak) {
    pills.push('<button type="button" class="pill16 sneak" data-status="sneak" title="Sneak active (X) · Detection range ' + sneakRange16() + ' hexes. Click or press X to stand up."><i></i>SNEAK</button>');
  }
  if (state.hp > 0 && state.hp < state.maxHP * 0.25) {
    pills.push('<span class="pill16 wounded" title="Health critically low"><i></i>CRITICAL</span>');
  }
  if (alwaysRun16) {
    pills.push('<button type="button" class="pill16 run" data-status="run" title="Always Run enabled · Click to toggle"><i></i>RUN</button>');
  }
  host.innerHTML = pills.join('');
  host.querySelectorAll('button[data-status]').forEach(btn => {
    btn.onclick = () => {
      if (!ready || modal.open) return;
      startAudio();
      const s = btn.dataset.status;
      if (s === 'sneak') toggleSneak16();
      else if (s === 'run') { alwaysRun16 = !alwaysRun16; audio.play('tick'); renderStatus16(); update(alwaysRun16 ? 'Always Run enabled.' : 'Always Run disabled.'); }
      else if (s === 'poison') skill16();
    };
  });
}

function renderVitalsCE16() {
  const c = state.combat;
  rollMeter16('hp', state.hp);
  rollMeter16('ac', state.ac + (c?.guard || 0));
  $('#hp').className = state.hp < state.maxHP * .25 ? 'low' : state.hp < state.maxHP * .5 ? 'warn' : '';
  const active = inBattle();
  $('#deck').classList.toggle('fighting', active);
  $('#field').classList.toggle('fighting', active);
  $('#pack').title = active ? 'Inventory (I) · 4 AP' : 'Inventory (I)';
  $('#markers').inert = active;
  $('#actionbar').hidden = !active;

  // Keep #round visible while the metal combat shutter glides shut on combat exit.
  if (active) {
    clearTimeout(shutterTimer16); shutterTimer16 = null;
    $('#round').hidden = false;
  } else if (wasCombat16 && !reduced) {
    clearTimeout(shutterTimer16);
    $('#next').disabled = true; $('#peace').disabled = true;
    shutterTimer16 = setTimeout(() => { if (!inBattle()) $('#round').hidden = true; shutterTimer16 = null; }, 250);
  } else {
    clearTimeout(shutterTimer16); shutterTimer16 = null;
    $('#round').hidden = true;
  }
  wasCombat16 = active;
  renderStatus16();
  if (!active) { hoverAP16 = 0; return; }
  $('#round').classList.toggle('hostile', c.turn !== 'player');
  $('#points').innerHTML = Array.from({ length: Rules.maxAP }, (_, i) => '<i class="' + (i < c.ap ? 'lit' : '') + '"></i>').join('');
  $('#ap').textContent = c.ap + ' AP';
  $('#turn').textContent = c.turn === 'player' ? 'Your turn' : 'Enemy';
  $('#enemyHP').textContent = 'Foe ' + c.foe.hp + ' HP';
  $('#next').disabled = c.turn !== 'player';
  $('#peace').disabled = c.turn !== 'player' || hasHostile();
  $('#peace').title = hasHostile() ? 'Still in combat · Hostile radscorpion' : 'End combat (Enter)';
  if (hoverAP16) previewAP16(hoverAP16);
}

// === 4. Concurrent Overhead Floating Text (text_object.cc) ===
function spawnFloat16(who, text, kind = 'info') {
  if (!who || !text) return;
  // Stagger vertical slot if another float is already rising above the same actor.
  const stack = floats16.filter(fl => fl.who === who && fl.age < .36).length;
  floats16.push({
    who, text, kind, age: 0,
    span: kind === 'bark' ? 2.6 : kind === 'crit' || kind === 'knockback' ? 1.15 : .92,
    lift: stack * 34
  });
  if (floats16.length > 10) floats16.shift();
}

function tickFloats16(dt) {
  if (!dt) return;
  floats16 = floats16.filter(fl => (fl.age += dt) < fl.span);
  // Ambient yard barks in exploration so the station feels alive like Fallout 2.
  if (!ready || state.room || inBattle() || modal.open || state.ending || reduced) return;
  nextBark16 -= dt;
  if (nextBark16 > 0) return;
  nextBark16 = 10 + Math.random() * 7;
  const pool = [
    [crew[0], state.fed ? 'He’ll love that cola.' : 'Thirty bowls waiting at Dry Lake.'],
    [crew[1], state.reserve ? 'Both lines humming smooth!' : 'Two taps on the relay...'],
    [crew[2], state.antidote ? 'Six doses from that tail.' : 'Twelve beds, no clean water.'],
    [npc, state.primed ? 'Terminal’s waiting on you.' : 'One tank left.'],
    ...(hasHostile() ? [[state.combat.foe, '*Hiss*']] : [])
  ];
  const [who, line] = pool[Math.floor(Math.random() * pool.length)];
  if (who) spawnFloat16(who, line, 'bark');
}

function paintFloats16() {
  for (const fl of floats16) {
    const fade = Math.min(1, (fl.span - fl.age) / .3);
    const isPlayer = fl.who === player;
    const isFoe = fl.who === state.combat?.foe;
    const baseY = (fl.who.feet ?? fl.who.y) - armorSize * (isPlayer ? 1.06 : isFoe ? .86 : .98) - fl.lift;
    const x = fl.who.x + (isPlayer ? -1 : isFoe ? 1 : 0) * (inBattle() ? facing() * duelOffset() : 0);
    const y = baseY - (reduced ? 0 : fl.age * (fl.kind === 'bark' ? 12 : 40));
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.textAlign = 'center';
    const font = fl.kind === 'crit' ? 'bold 34px CRT' : fl.kind === 'bark' ? '20px CRT' : 'bold 26px CRT';
    ctx.font = font;
    ctx.lineWidth = fl.kind === 'bark' ? 3.5 : 4;
    ctx.strokeStyle = '#141008';
    const colors = {
      crit: '#ffd24a', knockback: '#ffb648', poison: '#88ff52', heal: '#8dff7a',
      fumble: '#ff6f52', miss: '#d8cfb0', bark: '#efe3bd', enemy: '#ffa675', info: '#f9f2bf'
    };
    ctx.fillStyle = colors[fl.kind] || '#f9f2bf';
    ctx.strokeText(fl.text, x, y);
    ctx.fillText(fl.text, x, y);
    ctx.restore();
  }
}

// === 5. Poison & Stealth Mechanics ===
function applyPoison16(amount) {
  const resist = (state.profile?.endurance ?? 5) * 5;
  if (die16(100) <= resist) {
    update('You resist the radscorpion’s venom.');
    return false;
  }
  state.poison = Math.min(10, (state.poison || 0) + amount);
  audio.play('poison');
  spawnFloat16(player, 'POISONED', 'poison');
  renderStatus16();
  return true;
}

function tickPoison16(inCombatTurn = true) {
  if (!state.poison || state.hp <= 0 || state.ending) return;
  const dmg = Math.max(1, Math.ceil(state.poison / 2));
  const minHP = inCombatTurn ? 0 : 1;
  const actual = Math.min(state.hp - minHP, dmg);
  state.poison = Math.max(0, state.poison - 1);
  if (actual > 0) {
    state.hp -= actual;
    audio.play('poison');
    spawnFloat16(player, 'POISON −' + actual, 'poison');
    update('You suffer ' + actual + ' hit point' + (actual === 1 ? '' : 's') + ' of poison damage.' + (!state.poison ? ' The poison wears off.' : ''));
  } else if (!state.poison) {
    update('The poison has worn off.');
  }
  renderVitals();
  if (inCombatTurn && state.hp <= 0 && inBattle()) {
    nextAction('down', .67);
    audio.play('defeat');
  }
}

function toggleSneak16() {
  if (!ready || modal.open || state.ending) return;
  if (inBattle()) return warn('Cannot enter Sneak during combat.');
  startAudio();
  state.sneak = !state.sneak;
  audio.play('tick');
  renderStatus16();
  if (state.sneak) {
    spawnFloat16(player, 'SNEAK', 'heal');
    update('Sneak active (' + skillVal16('sneak') + '%). Radscorpion detection reduced to ' + sneakRange16() + ' hexes.');
  } else {
    update('You step out of Sneak.');
  }
}

// === 6. Knockback Hex Vector & Fallout 2 Prose Combat Formatting ===
const HEAVY_MODES16 = new Set(['Hammer Punch', 'Haymaker', 'Power Kick', 'Hook Kick', 'Piercing Kick']);

function pushCell16(from, to, maxSteps = 1) {
  const vx = to.x - from.x, vy = to.y - from.y;
  const len = Math.hypot(vx, vy) || 1;
  const nx = vx / len, ny = vy / len;
  let cur = to, moved = 0;
  for (let step = 0; step < maxSteps; step++) {
    let best = null, bestDot = 0.45;
    for (const cand of cur.near) {
      if (cand === player.cell || cand === cur) continue;
      const dx = cand.x - cur.x, dy = cand.y - cur.y;
      const d = Math.hypot(dx, dy) || 1;
      const dot = (dx * nx + dy * ny) / d;
      if (dot > bestDot) { bestDot = dot; best = cand; }
    }
    if (!best) break;
    cur = best; moved++;
  }
  return { cell: cur, moved, blocked: moved === 0 };
}

function formatCombatLog16(mine, a, hit, effect, extra = '') {
  const injury = {
    tail: ' Its tail is crippled!',
    claws: ' Its claws are crippled!',
    slow: ' Its legs are crippled!',
    blind: ' It is blinded!',
    stun: ' It is stunned!'
  };
  const partText = a.part && a.part !== 'body' ? ' in the ' + a.part : '';
  if (mine) {
    if (!hit.hit) {
      if (hit.fumble === 'self') return 'You critically missed and sprained yourself for ' + hit.selfDamage + ' hit point' + (hit.selfDamage === 1 ? '' : 's') + '.';
      if (hit.fumble === 'turn') return 'You critically missed with ' + a.mode.name + ' and lost the rest of your turn.';
      if (hit.fumble === 'slip') return 'You critically missed with ' + a.mode.name + ' and stumbled (-2 AP).';
      return 'You missed Radscorpion with ' + a.mode.name + '.';
    }
    if (!hit.damage) return 'You hit Radscorpion' + partText + ' for no damage.';
    return (hit.critical ? 'You critically hit Radscorpion' : 'You hit Radscorpion') + partText +
      ' for ' + hit.damage + ' hit point' + (hit.damage === 1 ? '' : 's') + '.' +
      (effect ? injury[effect] : '') + extra;
  }
  const verb = a.kind === 'sting' ? 'stings' : 'claws';
  if (!hit.hit) return 'Radscorpion misses.';
  if (!hit.damage) return 'Radscorpion ' + verb + ' you for no damage.';
  return (hit.critical ? 'Radscorpion critically ' + verb + ' you' : 'Radscorpion ' + verb + ' you') +
    ' for ' + hit.damage + ' hit point' + (hit.damage === 1 ? '' : 's') + '.' + extra;
}

// === 7. Fallout 2 Yard Cursors (Red Hex / Gold Command Arrow / Red Crosshair) & Action Drop-Down Bar ===
const ICONS16 = {
  look: '<svg viewBox="0 0 24 24"><circle cx="8" cy="14" r="4"/><circle cx="16" cy="14" r="4"/><path d="M5 11 7 6h3l1 5M19 11l-2-5h-3l-1 5M11 13h2"/></svg>',
  talk: '<svg viewBox="0 0 24 24"><path d="M4 6h16v10H9l-5 4V6Z"/><path d="M8 10h8M8 13h5"/></svg>',
  use: '<svg viewBox="0 0 24 24"><path d="M8 12V6a1.5 1.5 0 0 1 3 0v4m0-5a1.5 1.5 0 0 1 3 0v5m0-4a1.5 1.5 0 0 1 3 0v6c0 4-2.5 6-6 6H9c-2.5 0-4-1.8-4-4.5V10a1.5 1.5 0 0 1 3 0"/></svg>',
  attack: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/></svg>',
  item: '<svg viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V5a3 3 0 0 1 6 0v2M5 12h14"/></svg>',
  skill: '<svg viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.1-.6-.6-2.1 2-2.6Z"/></svg>',
  push: '<svg viewBox="0 0 24 24"><path d="M4 12h13M13 7l5 5-5 5"/></svg>',
  cancel: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>'
};

let cursorEl16 = null, yardMenuEl16 = null;

function ensureYardUI16() {
  if (!cursorEl16) {
    cursorEl16 = document.createElement('div');
    cursorEl16.id = 'cursor16';
    cursorEl16.setAttribute('aria-hidden', 'true');
    cursorEl16.innerHTML = `<svg viewBox="0 0 36 36">
      <path d="M4 3 L14 31 L18 20 L29 16 Z" fill="#e8ba4c" stroke="#1d1406" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M7 7 L14 25 L16.8 18 L24 15.2 Z" fill="#fff0a6" fill-opacity=".45" stroke="none"/>
    </svg><span class="badge16"></span>`;
    field.append(cursorEl16);
  }
  if (!yardMenuEl16) {
    yardMenuEl16 = document.createElement('div');
    yardMenuEl16.id = 'yardMenu16';
    yardMenuEl16.hidden = true;
    yardMenuEl16.setAttribute('role', 'menu');
    yardMenuEl16.setAttribute('aria-label', 'Action menu');
    field.append(yardMenuEl16);
  }
}

function closeYardMenu16() {
  if (!yardMenuEl16) return;
  yardMenuEl16.hidden = true;
  yardMenuEl16.replaceChildren();
  yardMenuOpen16 = false;
}

function setYardMode16(mode, silent = false) {
  const canAttack = inBattle() && hasHostile() && unarmed(handAction(state));
  if (mode === 'attack' && !canAttack) mode = 'move';
  yardMode16 = mode;
  if (state.combat) state.combat.attackMode = (mode === 'attack');
  field.classList.toggle('hex-mode', mode === 'move');
  field.classList.toggle('cmd-mode', mode === 'command');
  field.classList.toggle('attack-mode', mode === 'attack' && canAttack && canManage());
  if (!silent && typeof audio !== 'undefined') audio.play('tick');
  if (mode !== 'attack') previewAP16(0);
}

function cycleYardMode16() {
  if (!ready || modal.open) return;
  startAudio();
  closeYardMenu16();
  if (inBattle()) {
    const canAttack = hasHostile() && unarmed(handAction(state));
    const order = canAttack ? ['attack', 'move', 'command'] : ['move', 'command'];
    const next = order[(order.indexOf(yardMode16) + 1) % order.length];
    setYardMode16(next);
  } else {
    setYardMode16(yardMode16 === 'move' ? 'command' : 'move');
  }
}

function examineTarget16(id) {
  startAudio(); hint(''); audio.play('tick');
  if (id === 'enemy') {
    const f = state.combat.foe;
    if (!f.hp) { update(f.loot.tail ? 'Dead adult radscorpion. Its venom tail is intact.' : 'Dead adult radscorpion.'); return; }
    const inj = [f.tail && 'crippled tail', f.claws && 'crippled claws', f.slow && 'crippled legs', f.blind && 'blinded', f.prone && 'knocked down'].filter(Boolean);
    update('Adult radscorpion (' + f.hp + '/' + Rules.foeHP + ' HP, Seq 4).' + (inj.length ? ' Status: ' + inj.join(', ') + '.' : ' Its venomous tail is raised.'));
    return;
  }
  const text = state.room ? targets[id].examine :
    id === 'cache' && state.searched ? 'Only an old bottle cap remains.' :
    id === 'pump' && state.primed ? 'The main pressure gauge is steady.' : targets[id].examine;
  update(text);
}

function targetSkillAction16(id) {
  if (id === 'pump') return { label: 'Repair (' + skillVal16('repair') + '%)', fn: () => useRepairOnPump16() };
  if (id === 'console') return { label: 'Science (' + skillVal16('science') + '%)', fn: () => useScienceOnConsole16() };
  if (id === 'hatch' && !state.key && !state.picked) return { label: 'Lockpick (' + skillVal16('lockpick') + '%)', fn: () => useLockpick16('hatch') };
  if (id === 'keeper' && !state.persuaded) return { label: 'Speech (' + skillVal16('speech') + '%)', fn: () => { go('keeper'); } };
  if (id === 'enemy') return { label: 'Outdoorsman', fn: () => { examineTarget16('enemy'); } };
  return null;
}

function targetItemAction16(id) {
  if (id === 'pump' && state.bag.wrench && !state.primed && (state.key || state.picked)) return { label: 'Use Wrench', fn: () => go('pump') };
  if (id === 'cook' && !state.fed && state.bag.soda) return { label: 'Give Nuka-Cola', fn: () => go('cook') };
  if (id === 'clerk' && !state.antidote && state.bag.tail) return { label: 'Give Tail', fn: () => go('clerk') };
  return null;
}

function pushWorker16(id) {
  const t = crew.find(w => w.id === id);
  if (!t) return;
  startAudio(); audio.play('tick');
  const shift = t.x + 28 <= t.hi ? 28 : -28;
  t.x = limit(t.x + shift, t.lo, t.hi);
  t.wait = 2.4;
  placeWorker(t);
  const barks = {
    cook: 'Watch the soup elbow!',
    fitter: 'Easy there, courier.',
    clerk: 'Careful—glass jar.'
  };
  spawnFloat16(t, barks[id] || 'Excuse me!', 'bark');
  update(t.name + ' steps aside.');
}

const NAMES16 = {
  keeper: 'Ma Tibbett', pump: 'Main Pump', hatch: 'Station Doors',
  console: 'Dispatch Terminal', cache: 'Supply Drums', enemy: 'Radscorpion'
};

function openYardMenu16(id, clientX, clientY) {
  ensureYardUI16();
  const isNPC = ['keeper', 'cook', 'fitter', 'clerk'].includes(id);
  const isEnemy = id === 'enemy';
  const title = NAMES16[id] || targets[id]?.name || targets[id]?.label || id;
  const acts = [];
  acts.push({ icon: 'look', label: 'Look', fn: () => examineTarget16(id) });
  if (isEnemy) {
    if (state.combat.foe.hp > 0) {
      acts.push({ icon: 'attack', label: 'Attack', fn: () => attackTarget(false) });
      acts.push({ icon: 'attack', label: 'Aimed Attack', fn: () => attackTarget(true) });
    } else {
      acts.push({ icon: 'use', label: 'Loot', fn: () => go('enemy') });
    }
  } else if (isNPC) {
    acts.push({ icon: 'talk', label: 'Talk', fn: () => go(id) });
  } else {
    acts.push({ icon: 'use', label: id === 'hatch' ? 'Open' : 'Use', fn: () => go(id) });
  }
  const itemAct = targetItemAction16(id);
  if (itemAct && !inBattle()) acts.push({ icon: 'item', label: itemAct.label, fn: itemAct.fn });
  const skillAct = targetSkillAction16(id);
  if (skillAct && (!inBattle() || id === 'enemy')) acts.push({ icon: 'skill', label: skillAct.label, fn: skillAct.fn });
  if (['cook', 'fitter', 'clerk'].includes(id) && !inBattle()) {
    acts.push({ icon: 'push', label: 'Push', fn: () => pushWorker16(id) });
  }
  acts.push({ icon: 'cancel', label: 'Cancel', cls: 'cancel16', fn: () => {} });

  yardMenuEl16.innerHTML = '<header>' + title + '</header>';
  acts.forEach(a => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = a.cls || '';
    b.innerHTML = ICONS16[a.icon] + '<span>' + a.label + '</span>';
    b.onclick = e => { e.stopPropagation(); closeYardMenu16(); a.fn(); };
    yardMenuEl16.append(b);
  });
  yardMenuEl16.hidden = false;
  yardMenuOpen16 = true;
  const rect = field.getBoundingClientRect();
  const mx = Math.max(6, Math.min(rect.width - yardMenuEl16.offsetWidth - 6, clientX - rect.left + 12));
  const my = Math.max(6, Math.min(rect.height - yardMenuEl16.offsetHeight - 6, clientY - rect.top - 10));
  yardMenuEl16.style.left = mx + 'px';
  yardMenuEl16.style.top = my + 'px';
  audio.play('tick');
}

function updateCursorVisual16(e, hit) {
  ensureYardUI16();
  const rect = field.getBoundingClientRect();
  const lx = e.clientX - rect.left, ly = e.clientY - rect.top;
  reticle.style.transform = 'translate3d(' + (lx - 21) + 'px,' + (ly - 21) + 'px,0)';
  cursorEl16.style.transform = 'translate3d(' + (lx - 4) + 'px,' + (ly - 3) + 'px,0)';
  worldMouse16 = { x: (lx - offsetX) / sceneScale, y: (ly - offsetY) / sceneScale };
  field.classList.add('pointing');

  const badge = cursorEl16.querySelector('.badge16');
  if (yardMode16 === 'command') {
    if (hit.id) {
      badge.textContent = hit.id === 'enemy' ? (hasHostile() ? 'EXAMINE' : 'LOOT') :
        ['keeper', 'cook', 'fitter', 'clerk'].includes(hit.id) ? 'TALK' : 'USE';
    } else badge.textContent = '';
  } else {
    badge.textContent = '';
  }

  // Show live hit % (and AP cost preview) on combat crosshair or hex hover.
  const out = reticle.lastElementChild;
  if (inBattle() && state.combat.turn === 'player' && !state.combat.action && !player.moving) {
    if (hit.id === 'enemy' && hasHostile() && field.classList.contains('attack-mode')) {
      const c = state.combat, path = closePath(player.cell, c.foe.cell), m = currentMode();
      const total = (path ? path.length : 99) + m.ap;
      previewAP16(path ? total : 99);
      out.textContent = path && total <= c.ap ? (m.aimed ? 'AIM ' : '') + aimChance('body') + '%' : '×';
    } else if (yardMode16 === 'move' && hit.cell && !hit.id) {
      const path = accessiblePath(player.cell, hit.cell);
      previewAP16(path.length);
      out.textContent = '';
    } else {
      previewAP16(0);
      out.textContent = '';
    }
  } else {
    previewAP16(0);
    out.textContent = '';
  }
}

// === 8. Real Skilldex Skill Actions (First Aid, Doctor, Repair, Science, Lockpick, Speech, Sneak, Outdoorsman) ===
function useFirstAid16() {
  if (!canManage()) return;
  if (state.hp >= state.maxHP) { hide(); return update('You are already at full health.'); }
  if ((state.firstAidUses ?? 3) <= 0) { hide(); return warn('You are too fatigued for more First Aid this shift.'); }
  if (inBattle() && !spend(4)) return;
  state.firstAidUses--;
  const r = skillRoll16('firstAid');
  hide();
  if (r.ok) {
    const gain = Math.min(state.maxHP - state.hp, 4 + Math.floor(r.val / 12));
    state.hp += gain;
    audio.play('skillOk');
    spawnFloat16(player, '+' + gain + ' HP', 'heal');
    update('First Aid (' + r.val + '%): You heal ' + gain + ' hit points.');
  } else {
    audio.play('denied');
    update('First Aid (' + r.val + '%): You fail to do any healing.');
  }
}

function useDoctor16() {
  if (!canManage()) return;
  if (state.hp >= state.maxHP && !state.poison) { hide(); return update('No wounds or venom to treat.'); }
  if ((state.doctorUses ?? 2) <= 0) { hide(); return warn('Doctor skill exhausted for this shift.'); }
  if (inBattle() && !spend(4)) return;
  state.doctorUses--;
  const r = skillRoll16('doctor', state.poison ? 15 : 0);
  hide();
  if (r.ok) {
    const cured = state.poison > 0;
    state.poison = 0;
    const gain = Math.min(state.maxHP - state.hp, 6 + Math.floor(r.val / 10));
    state.hp += gain;
    audio.play('skillOk');
    spawnFloat16(player, cured ? 'CURED' : '+' + gain + ' HP', 'heal');
    update('Doctor (' + r.val + '%): ' + (cured ? 'Venom purged' + (gain ? ' and +' + gain + ' HP.' : '.') : 'You mend ' + gain + ' hit points.'));
  } else {
    audio.play('denied');
    update('Doctor (' + r.val + '%): Treatment fails.');
  }
}

function useRepairOnPump16() {
  if (!state.key && !state.picked) { hide(); return warn('The wheel is locked. Get the key or pick the lock first.'); }
  if (!state.primed) {
    const r = skillRoll16('repair');
    hide();
    if (r.ok) {
      state.primed = true;
      audio.play('skillOk'); audio.play('pump');
      spawnFloat16(player, 'REPAIRED', 'heal');
      update('Repair (' + r.val + '%): You bleed the steam gland and prime the main pump safely.');
    } else {
      const burn = Math.min(state.hp - 1, 4);
      state.hp -= burn;
      audio.play('denied');
      spawnFloat16(player, '−' + burn + ' HP', 'fumble');
      update('Repair (' + r.val + '%): Steam bursts past the packing (-' + burn + ' HP). Try again or use a wrench.');
    }
    return;
  }
  if (!state.reserve && state.tag) {
    const r = skillRoll16('repair');
    hide();
    if (r.ok) {
      state.bars = 6; state.reserve = true;
      audio.play('skillOk'); audio.play('power');
      spawnFloat16(player, '6 BAR SET', 'heal');
      update('Repair (' + r.val + '%): You balance the 2 and 4 bar valves. Both tanks ready.');
    } else {
      audio.play('denied');
      update('Repair (' + r.val + '%): The regulator sticks. Set 2 + 4 bar manually.');
    }
    return;
  }
  hide();
  go('pump');
}

function useScienceOnConsole16() {
  const r = skillRoll16('science');
  hide();
  if (!state.tag) {
    if (r.ok) {
      state.tag = true;
      state.bag.tag = state.bag.tag || 1;
      audio.play('skillOk');
      spawnFloat16(player, '6 BAR LOG', 'heal');
      update('Science (' + r.val + '%): You extract the rain-tank telemetry — regulator setpoint is 6 bar (2 + 4).');
    } else {
      audio.play('denied');
      update('Science (' + r.val + '%): Encrypted maintenance partition. Check the screen inside the pump house.');
    }
  } else {
    audio.play('ui');
    update('Science (' + r.val + '%): Diagnostics nominal. Main line pressure holds steady.');
  }
}

function useLockpick16(where = 'hatch') {
  if (state.key || state.picked) { hide(); return go(where); }
  const r = skillRoll16('lockpick');
  hide();
  if (r.ok) {
    state.picked = true;
    state.key = true;
    audio.play('skillOk');
    spawnFloat16(player, 'UNLOCKED', 'heal');
    update('Lockpick (' + r.val + '%): The brass tumblers click open without Ma Tibbett’s key.');
  } else {
    audio.play('denied');
    update('Lockpick (' + r.val + '%): The tension wrench slips. Try again or ask Ma Tibbett.');
  }
}

function useSpeechKeeper16() {
  const r = skillRoll16('speech');
  state.persuaded = true;
  if (r.ok) {
    state.bag.shot = (state.bag.shot || 0) + 1;
    audio.play('skillOk');
    spawnFloat16(npc, '+1 STIMPAK', 'heal');
    keeper('Fair enough, courier. Take my spare Stimpak—if that scorpion clips you or you’re crawling into the rain house, you’ll need it.', [
      ...(!state.key ? [['Hand me the key.', takeKey, 'gold']] : []),
      ['Back.', talk], ['Leave.', hide]
    ]);
    update('Speech (' + r.val + '%): Ma Tibbett hands you a spare Stimpak.');
  } else {
    audio.play('denied');
    keeper('Keep your smooth talk for Dry Lake. I’ve got one key and one tank—use ’em.', [
      ...(!state.key ? [['Hand me the key.', takeKey, 'gold']] : []),
      ['Back.', talk], ['Leave.', hide]
    ]);
    update('Speech (' + r.val + '%): Ma Tibbett isn’t swayed.');
  }
}

// === 9. Unified Fallout 2 Yard Input Controller (replaces plain pointer handlers) ===
function wireYardControls16() {
  ensureYardUI16();
  setYardMode16('move', true);

  field.addEventListener('pointerdown', e => {
    if (!ready || modal.open) return;
    if (e.target.closest('#yardMenu16')) return;
    if (yardMenuOpen16) { closeYardMenu16(); return; }
    if (e.button !== 0 || e.target.closest('button:not(#enemy)')) return;
    const hit = locate(e);
    swipe = { x: e.clientX, y: e.clientY, pan, drag: false, hit, held: false, shift: e.shiftKey };
    if (hit.id) {
      clearTimeout(yardHold16);
      yardHold16 = setTimeout(() => {
        if (!swipe || swipe.drag) return;
        swipe.held = true;
        openYardMenu16(hit.id, e.clientX, e.clientY);
      }, 340);
    }
  });

  field.addEventListener('pointermove', e => {
    if (!ready) return;
    if (yardMenuOpen16 && swipe?.held) {
      const btn = document.elementFromPoint(e.clientX, e.clientY)?.closest('#yardMenu16 button');
      for (const b of yardMenuEl16.querySelectorAll('button')) b.classList.toggle('hot16', b === btn);
      return;
    }
    if (swipe && !swipe.held && Math.abs(e.clientX - swipe.x) > 6 && field.clientWidth < sceneScale * 1520) {
      clearTimeout(yardHold16);
      swipe.drag = true;
      const edge = (sceneScale * 1672 - field.clientWidth) / 2;
      pan = limit(swipe.pan + e.clientX - swipe.x, -edge, edge);
      fit(); hint(''); pointer = null; return;
    }
    if (swipe && !swipe.held && Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y) > 8) {
      clearTimeout(yardHold16);
    }
    if (e.pointerType === 'touch') { pointer = null; hint(''); return; }
    const r = locate(e);
    hint(r.id || '');
    pointer = r.cell;
    updateCursorVisual16(e, r);
    // Keep OS cursor clear when over #enemy or custom cursor modes are inactive.
    if (yardMode16 === 'move') {
      field.style.cursor = r.id ? 'pointer' : '';
    } else {
      field.style.cursor = '';
    }
  });

  field.addEventListener('pointerup', e => {
    clearTimeout(yardHold16);
    const down = swipe; swipe = null;
    if (!down || !ready) return;
    if (down.held && yardMenuOpen16) {
      if (down.hit?.id === 'enemy') { suppressEnemyClick16 = true; setTimeout(() => { suppressEnemyClick16 = false; }, 0); }
      const btn = document.elementFromPoint(e.clientX, e.clientY)?.closest('#yardMenu16 button');
      if (btn) btn.click();
      return;
    }
    if (down.drag || e.target.closest('button:not(#enemy)') || e.target.closest('#yardMenu16')) return;
    const hit = locate(e);
    const nowMs = performance.now();
    const dbl = (nowMs - lastClick16.t < 360) && Math.hypot(e.clientX - lastClick16.x, e.clientY - lastClick16.y) < 34;
    lastClick16 = { t: nowMs, x: e.clientX, y: e.clientY };
    const wantRun = !!(dbl || e.shiftKey || down.shift || alwaysRun16);
    if (hit.id) {
      if (hit.id === 'enemy') { suppressEnemyClick16 = true; setTimeout(() => { suppressEnemyClick16 = false; }, 0); }
      player.running = wantRun;
      if (yardMode16 === 'command') {
        if (hit.id === 'enemy' && hasHostile() && !inBattle()) examineTarget16('enemy');
        else go(hit.id);
      } else {
        go(hit.id);
      }
      return;
    }
    if (hit.cell) {
      player.running = wantRun;
      navigate(hit.cell);
    }
  });

  field.addEventListener('contextmenu', e => {
    if (!ready || modal.open) return;
    e.preventDefault();
    clearTimeout(yardHold16); swipe = null;
    if (yardMenuOpen16) { closeYardMenu16(); return; }
    cycleYardMode16();
  });

  field.addEventListener('pointercancel', () => { clearTimeout(yardHold16); swipe = null; clearSight(); });
  field.addEventListener('pointerleave', () => { clearTimeout(yardHold16); swipe = null; pointer = null; worldMouse16 = null; previewAP16(0); hint(''); clearSight(); });
  window.addEventListener('blur', () => { clearTimeout(yardHold16); swipe = null; closeYardMenu16(); shiftPeek16 = false; field.classList.remove('shift-peek'); clearSight(); });

  // Shift-highlight beacons (Fallout 2 CE / sfall style) + Home camera recenter + X Sneak.
  window.addEventListener('keydown', e => {
    if (e.key === 'Shift' && !modal.open && ready) {
      shiftPeek16 = true;
      field.classList.toggle('shift-peek', !inBattle());
    }
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !ready || modal.open) return;
    if (e.key === 'Home') {
      e.preventDefault();
      pan = (836 - player.x) * sceneScale; fit(); audio.play('tick');
    } else if (e.key.toLowerCase() === 'x' && !e.repeat) {
      e.preventDefault();
      toggleSneak16();
    } else if (e.key === 'Escape' && yardMenuOpen16) {
      e.preventDefault(); e.stopImmediatePropagation(); closeYardMenu16();
    }
  }, true);
  window.addEventListener('keyup', e => {
    if (e.key === 'Shift') {
      shiftPeek16 = false;
      field.classList.remove('shift-peek');
    }
  });
}
