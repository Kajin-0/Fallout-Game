// === Build 32: Classic Fallout 2 Sidecar WAVs (MASCRPZQ, MASCP2ZQ, HMXXXXAA idle, WIND2), Idle Fidget Scheduler & HUD Slot Helpers ===
(function installBuild32Fallout2Authenticity() {
  window.classicHUD32 = true;

  const EXTRA_STEMS32 = {
    MASCRPZQ: 'clawHit',
    MASCP2ZQ: 'stingHit',
    HMXXXXAA: 'idleHuman',
    WIND2:    'wind2'
  };
  const EXTRA_TIERS32 = {
    clawHit:   { rms: 0.14, cap: 0.80, maxGain: 6.5 },
    stingHit:  { rms: 0.14, cap: 0.80, maxGain: 6.5 },
    idleHuman: { rms: 0.028, cap: 0.16, maxGain: 10.0 },
    wind2:     { rms: 0.10, cap: 0.45, maxGain: 6.5 }
  };

  function matchExtra32(filename) {
    const base = String(filename || '').split('/').pop().replace(/(?:\.acm)?\.[a-z0-9]+$/i, '').toUpperCase();
    return EXTRA_STEMS32[base] || null;
  }

  function levelExtra32(id, rawChannels) {
    const channels = rawChannels.map(ch => ch instanceof Float32Array ? ch.slice() : new Float32Array(ch));
    let peak = 0;
    for (const ch of channels) for (let i = 0; i < ch.length; i++) {
      const a = Math.abs(ch[i]);
      if (a > peak) peak = a;
    }
    if (peak < 1e-5) return channels;
    const actThresh = Math.max(0.0005, peak * 0.05);
    let sumSq = 0, actCount = 0;
    for (const ch of channels) for (let i = 0; i < ch.length; i++) {
      const v = ch[i];
      if (Math.abs(v) >= actThresh) { sumSq += v * v; actCount++; }
    }
    const activeRms = actCount > 0 ? Math.sqrt(sumSq / actCount) : peak * 0.25;
    const tier = EXTRA_TIERS32[id] || { rms: 0.10, cap: 0.65, maxGain: 6.5 };
    const gain = Math.min(tier.maxGain, tier.rms / Math.max(1e-4, activeRms), tier.cap / peak);
    if (Math.abs(gain - 1) > 0.015) {
      for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= gain;
    }
    return channels;
  }

  function ensureExtras32() {
    if (!audio?.bank) return null;
    audio.bank.extras32 ??= new Map();
    audio.bank.extraBuffers32 ??= new Map();
    return audio.bank.extras32;
  }

  // Play an official sidecar Fallout 2 WAV (clawHit / stingHit / idleHuman) through Soundscape.dry
  window.playExtra32 = function playExtra32(id, gainScale = 1) {
    if (!audio?.enabled || !audio?.ctx || document.hidden) return false;
    const map = ensureExtras32();
    const clip = map?.get(id);
    if (!clip) return false;
    try {
      const c = audio.ctx;
      let buf = audio.bank.extraBuffers32.get(id);
      if (!buf) {
        buf = c.createBuffer(clip.channels.length, clip.channels[0].length, clip.rate);
        clip.channels.forEach((d, i) => buf.getChannelData(i).set(d));
        audio.bank.extraBuffers32.set(id, buf);
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      if (gainScale !== 1) {
        const g = c.createGain();
        g.gain.value = gainScale;
        src.connect(g).connect(audio.dry || audio.mix);
      } else {
        src.connect(audio.dry || audio.mix);
      }
      src.start();
      return true;
    } catch (_) { return false; }
  };

  // Capture the 4 extra official WAVs during normal EffectBank.load() without altering the 54 EffectBank.events count
  if (typeof EffectBank === 'function') {
    const prevLoad32 = EffectBank.prototype.load;
    EffectBank.prototype.load = async function (files, target, ctx) {
      await prevLoad32.call(this, files, target, ctx);
      if (target) return;
      const extras = ensureExtras32();
      if (!extras) return;
      let decoder;
      for (const file of files || []) {
        const eid = matchExtra32(file.name);
        if (!eid || !file.size || file.size > 2 * 1024 * 1024) continue;
        try {
          decoder ??= globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, 44100) : (ctx || audio?.ctx);
          if (!decoder) continue;
          const decoded = await decoder.decodeAudioData(await file.arrayBuffer());
          if (decoded.duration > 20 || decoded.numberOfChannels > 2) continue;
          const raw = Array.from({ length: decoded.numberOfChannels }, (_, i) => decoded.getChannelData(i));
          extras.set(eid, { id: eid, rate: decoded.sampleRate, channels: levelExtra32(eid, raw) });
          this.extraBuffers32.delete(eid);
        } catch (_) {}
      }
      if (extras.has('wind2') && typeof Ambient21 === 'object') Ambient21.sync();
    };

    const prevReset32 = EffectBank.prototype.reset;
    EffectBank.prototype.reset = async function () {
      this.extras32?.clear();
      this.extraBuffers32?.clear();
      return prevReset32.call(this);
    };
  }

  // Also pre-decode optional window.LAST_DRAW_BAKED_EXTRAS32 in parallel inside private local bakes
  let bakedExtrasPromise32 = null;
  window.loadBakedExtras32 = function loadBakedExtras32() {
    if (bakedExtrasPromise32) return bakedExtrasPromise32;
    if (!window.LAST_DRAW_BAKED_EXTRAS32 || typeof audio === 'undefined' || !audio?.bank) return Promise.resolve(0);
    const extras = ensureExtras32();
    const entries = Object.entries(window.LAST_DRAW_BAKED_EXTRAS32);
    if (!entries.length) return Promise.resolve(0);
    bakedExtrasPromise32 = (async () => {
      const decoder = globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, 44100) : audio.ctx;
      if (!decoder) { bakedExtrasPromise32 = null; return 0; }
      let added = 0;
      await Promise.all(entries.map(async ([eid, dataUrl]) => {
        if (!Object.hasOwn(EXTRA_TIERS32, eid) || extras.has(eid)) return;
        try {
          const b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;
          const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
          const decoded = await decoder.decodeAudioData(bytes.buffer.slice(0));
          const raw = Array.from({ length: Math.min(2, decoded.numberOfChannels) }, (_, i) => decoded.getChannelData(i));
          extras.set(eid, { id: eid, rate: decoded.sampleRate, channels: levelExtra32(eid, raw) });
          audio.bank.extraBuffers32.delete(eid);
          added++;
        } catch (_) {}
      }));
      if (added > 0 && typeof Ambient21 === 'object') Ambient21.sync();
      return added;
    })();
    return bakedExtrasPromise32;
  };
  queueMicrotask(() => { if (window.LAST_DRAW_BAKED_EXTRAS32) window.loadBakedExtras32(); });

  // Build alternating combined WIND1 + WIND2 buffer when both desert wind tracks are available
  window.buildWindBuffer32 = function buildWindBuffer32(ctxA) {
    const w1 = audio?.bank?.clips.get('windAmb');
    if (!w1 || !audio.bank.valid(w1)) return null;
    const w2 = audio?.bank?.extras32?.get('wind2');
    if (w2 && w2.channels?.length) {
      const len1 = w1.channels[0].length;
      const ratio = w2.rate / w1.rate;
      const len2 = Math.max(1, Math.round(w2.channels[0].length / ratio));
      const wb = ctxA.createBuffer(w1.channels.length, len1 + len2, w1.rate);
      for (let c = 0; c < w1.channels.length; c++) {
        const out = wb.getChannelData(c);
        out.set(w1.channels[c], 0);
        const src2 = w2.channels[Math.min(c, w2.channels.length - 1)];
        if (w2.rate === w1.rate) {
          out.set(src2, len1);
        } else {
          for (let i = 0; i < len2; i++) {
            const p = i * ratio, j = Math.floor(p), f = p - j;
            out[len1 + i] = (src2[j] || 0) * (1 - f) + (src2[Math.min(src2.length - 1, j + 1)] || 0) * f;
          }
        }
      }
      return wb;
    }
    const wb = ctxA.createBuffer(w1.channels.length, w1.channels[0].length, w1.rate);
    w1.channels.forEach((ch, idx) => wb.getChannelData(idx).set(ch));
    return wb;
  };

  // Classic Fallout 2 rare idle fidgets (animation.cc L3045-3115): subtle HMXXXXAA shift or distant MASCRPAA chitter
  let idleTimer32 = 14;
  window.tickIdleFidget32 = function tickIdleFidget32(dt) {
    if (!dt || !ready || state?.room || inBattle() || modal.open || state?.ending || player?.moving || motion20 || gate18) return;
    if (!audio?.enabled || !audio?.ctx || document.hidden) return;
    idleTimer32 -= dt;
    if (idleTimer32 > 0) return;
    idleTimer32 = 13 + Math.random() * 10;
    const f = state?.combat?.foe;
    const pe = state?.profile?.perception ?? 5;
    const foeDist = (f && f.hp > 0 && typeof findPath === 'function') ? findPath(player.cell, f.cell).length : 99;
    if (f && f.hp > 0 && foeDist <= pe * 2 && Math.random() < .5 && audio.bank?.clips.has('scuttle')) {
      audio.play('scuttle');
    } else {
      window.playExtra32('idleHuman', .65);
    }
  };

  // Classic Fallout 2 unarmed brass-etched HUD silhouettes (Punch fist & Kick boot) + 12-segment Ammo Bar renderer
  const UNARMED_SVG32 = {
    punch: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M13 24 c0-4 3-7 7-7 h24 c4.5 0 8 3 8 7.5 v13.5 c0 7.5-5.5 13-13.5 13 H26 c-7.2 0-13-4.8-13-12 Z" fill="#cfa247" stroke="#1b1205" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M22 17 v14 M31 17 v14 M40 17 v14" stroke="#2a1a05" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M14 33 c4-2.5 10-3 17-2.2 l8 1.2 c3 .5 4.8 2.8 4.2 5.4 c-.5 2.4-2.8 3.8-5.4 3.4 l-12.8-1.6" fill="#e2b95c" stroke="#1b1205" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M18 20.5 h26" stroke="#fff0b8" stroke-opacity=".45" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,
    kick: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M14 14 l15-4 l6 22 l16 6 c4 1.5 6 5.2 4.8 9.2 c-1 3.4-4.2 5.4-8.2 5.2 L23 48 c-4.5-.6-7.6-3.6-8.6-8.2 L10 19 c-.6-2.6 1.2-4.4 4-5 Z" fill="#cfa247" stroke="#1b1205" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M17 44 l33 4.5" stroke="#3b2507" stroke-width="4" stroke-linecap="round"/>
      <path d="M22 18 l3 13 M28 29 l10 4" stroke="#fff0b8" stroke-opacity=".42" stroke-width="2" stroke-linecap="round"/>
    </svg>`
  };

  window.syncSlotVisuals32 = function syncSlotVisuals32(id, isUnarmed) {
    const slot = $('#slot'), artEl = $('#slotart');
    if (!slot) return;
    if (isUnarmed && artEl) {
      artEl.hidden = false;
      artEl.innerHTML = UNARMED_SVG32[id === 'kick' ? 'kick' : 'punch'];
    }
    let bar = $('#ammoBar32');
    if (!bar) {
      bar = document.createElement('span');
      bar.id = 'ammoBar32';
      bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = '<i></i>'.repeat(12);
      slot.append(bar);
    }
    const rounds = armed18() ? Math.max(0, Math.min(12, state?.rounds ?? 0)) : 0;
    bar.classList.toggle('low', rounds > 0 && rounds <= 4);
    bar.classList.toggle('crit', rounds > 0 && rounds <= 2);
    const pips = bar.children;
    for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('on', i < rounds);
  };
})();
