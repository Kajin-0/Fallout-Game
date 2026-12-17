// === Build 27: Authentic Fallout 2 Audio Mix, Dry Bus, True-Silence Trimming, Scuttle Anti-Overlap & Cursor Sync ===
(function installBuild27AudioAndCursorPolish() {
  const DRY_CUES27 = new Set([
    'ui', 'buttonUp', 'tick', 'select', 'denied', 'skillOk', 'lift', 'pickup', 'drop', 'lootOpen',
    'engage', 'shutterClose', 'victory', 'turn', 'ready', 'reel', 'capClink', 'levelUp',
    'pistol18', 'reload18', 'dryFire', 'bulletHit', 'draw18', 'holster18', 'jam', 'armorClang',
    'punch', 'impact', 'kick', 'kickImpact', 'critical', 'miss', 'dodge', 'recoil', 'brace',
    'foeHit', 'knockback', 'foeStand', 'death', 'defeat', 'claw', 'sting'
  ]);
  const TIER1_COMBAT27 = new Set([
    'pistol18', 'impact', 'kickImpact', 'critical', 'foeHit', 'death', 'defeat', 'knockback', 'armorClang'
  ]);
  const TIER2_MID27 = new Set([
    'punch', 'kick', 'reload18', 'dryFire', 'jam', 'draw18', 'holster18',
    'claw', 'sting', 'recoil', 'brace', 'engage', 'shutterClose', 'victory',
    'turn', 'ready', 'door', 'miss', 'fumble', 'bulletHit'
  ]);
  const STOP_SCUTTLE27 = new Set([
    'claw', 'sting', 'death', 'foeHit', 'knockback', 'shutterClose', 'victory', 'defeat', 'foeStand'
  ]);

  // Trim only true digital-zero leading dead air (>60 ms below -54 dBFS, preserving real creaks/gasps/wind),
  // then normalize active RMS with per-category peak safety caps so all 40 official Fallout 2 WAVs sit evenly in the mix.
  function processClip27(id, rate, rawChannels) {
    let channels = rawChannels.map(ch => ch instanceof Float32Array ? ch.slice() : new Float32Array(ch));
    const len = channels[0]?.length || 0;
    if (!len || !rate) return channels;

    // 1. True leading silence trim (skips ambient wind loop; trims e.g. ICOMBAT1 162ms & ICOMBAT2 127ms digital zeros)
    if (id !== 'windAmb') {
      const silThresh = 0.002;
      let onset = len;
      for (const ch of channels) {
        for (let i = 0; i < onset; i++) {
          if (Math.abs(ch[i]) >= silThresh) { onset = i; break; }
        }
      }
      const minTrim = Math.round(rate * 0.060);
      if (onset < len && onset > minTrim) {
        const lead = Math.round(rate * 0.012);
        const cut = Math.max(0, onset - lead);
        const fade = Math.min(Math.round(rate * 0.004), len - cut);
        channels = channels.map(ch => {
          const out = ch.slice(cut);
          for (let i = 0; i < fade; i++) out[i] *= i / fade;
          return out;
        });
      }
    }

    // 2. Active-RMS loudness leveling with strict peak ceiling & max-gain noise guard
    let peak = 0;
    for (const ch of channels) for (let i = 0; i < ch.length; i++) {
      const a = Math.abs(ch[i]);
      if (a > peak) peak = a;
    }
    if (peak < 1e-5) return channels;

    const actThresh = Math.max(0.002, peak * 0.05);
    let sumSq = 0, actCount = 0;
    for (const ch of channels) for (let i = 0; i < ch.length; i++) {
      const v = ch[i];
      if (Math.abs(v) >= actThresh) { sumSq += v * v; actCount++; }
    }
    const activeRms = actCount > 0 ? Math.sqrt(sumSq / actCount) : peak * 0.25;
    const tier = id === 'windAmb'
      ? { rms: 0.10, cap: 0.45, maxGain: 6.5 }
      : TIER1_COMBAT27.has(id)
        ? { rms: 0.18, cap: 0.90, maxGain: 6.5 }
        : TIER2_MID27.has(id)
          ? { rms: 0.11, cap: 0.72, maxGain: 7.0 }
          : { rms: 0.075, cap: 0.56, maxGain: 7.0 };

    const gain = Math.min(tier.maxGain, tier.rms / Math.max(1e-4, activeRms), tier.cap / peak);
    if (Math.abs(gain - 1) > 0.015) {
      for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= gain;
    }
    return channels;
  }
  window.processClip27 = processClip27;
  window.DRY_CUES27 = DRY_CUES27;

  // Route procedural UI/combat one-shots through Soundscape.dry (bypassing concrete slapback echo)
  if (typeof Soundscape === 'function') {
    const prevOneShot27 = Soundscape.prototype._oneShot;
    Soundscape.prototype._oneShot = function (id, pitch = 1) {
      if (DRY_CUES27.has(id) && this.dry && this.mix) {
        const origMix = this.mix;
        this.mix = this.dry;
        try { return prevOneShot27.call(this, id, pitch); }
        finally { this.mix = origMix; }
      }
      return prevOneShot27.call(this, id, pitch);
    };
  }

  // Upgrade EffectBank: dry-bus routing, scuttle anti-overlap, and processClip27 on load & IndexedDB restore
  if (typeof EffectBank === 'function') {
    EffectBank.prototype.play = function (sound, id, action) {
      if (!this.clips.size) return false;
      let played = false;
      const fire = (key, delay = 0) => {
        if (!key) return;
        const c = sound.ctx, clip = this.clips.get(key);
        if (!clip) return;
        if (STOP_SCUTTLE27.has(key) && sound._scuttleSrc) {
          try { sound._scuttleSrc.stop(); } catch (_) {}
          sound._scuttleSrc = null;
        }
        let buffer = this.buffers.get(key);
        if (!buffer) {
          buffer = c.createBuffer(clip.channels.length, clip.channels[0].length, clip.rate);
          clip.channels.forEach((data, i) => buffer.getChannelData(i).set(data));
          this.buffers.set(key, buffer);
        }
        const src = c.createBufferSource();
        src.buffer = buffer;
        src.connect(sound.dry || sound.mix);
        if (key === 'scuttle') {
          if (sound._scuttleSrc) {
            try { sound._scuttleSrc.stop(); } catch (_) {}
          }
          sound._scuttleSrc = src;
          src.onended = () => { if (sound._scuttleSrc === src) sound._scuttleSrc = null; };
        }
        src.start(c.currentTime + delay);
        played = true;
      };
      try {
        fire(this.resolve(id, action));
        if (id === 'ui') fire(this.resolve('buttonUp'), played ? .065 : 0);
      } catch (_) {}
      return played;
    };

    const prevRestore27 = EffectBank.prototype.restore;
    EffectBank.prototype.restore = async function () {
      await prevRestore27.call(this);
      let upgraded = false;
      for (const [id, row] of this.clips.entries()) {
        if (row && !row.v27 && this.valid(row)) {
          const channels = processClip27(id, row.rate, row.channels);
          this.clips.set(id, { id, rate: row.rate, channels, v27: 1 });
          this.buffers.delete(id);
          upgraded = true;
        }
      }
      if (upgraded) {
        try { await this.storage([...this.clips.values()]); } catch (_) {}
      }
    };

    EffectBank.prototype.load = async function (files, target, ctx) {
      await this.ready;
      if (this.busy) return;
      this.busy = true;
      this.refresh?.();
      const loaded = new Map();
      const bestRank = new Map();
      const candidates = [];
      for (const file of files) {
        if (!file.size || file.size > 2 * 1024 * 1024) continue;
        if (target) {
          if (Object.hasOwn(EffectBank.events, target)) candidates.push({ file, id: target, rank: 0 });
        } else {
          const m = EffectBank.matchRanked(file.name);
          if (m && Object.hasOwn(EffectBank.events, m.id)) candidates.push({ file, id: m.id, rank: m.rank });
        }
      }
      candidates.sort((a, b) => a.rank - b.rank);
      try {
        let decoder;
        for (const { file, id, rank } of candidates) {
          if (bestRank.has(id) && bestRank.get(id) <= rank) continue;
          try {
            decoder ??= globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, 44100) : ctx;
            const b = await decoder.decodeAudioData(await file.arrayBuffer());
            if (b.duration > 20 || b.numberOfChannels > 2) continue;
            const raw = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
            const channels = processClip27(id, b.sampleRate, raw);
            const row = { id, rate: b.sampleRate, channels, v27: 1 };
            if (!this.valid(row)) continue;
            bestRank.set(id, rank);
            loaded.set(id, row);
            this.clips.set(id, row);
            this.buffers.delete(id);
          } catch (_) {}
        }
        this.message = loaded.size + ' assigned. ' + (files.length - loaded.size) + ' skipped.';
        if (loaded.size) {
          this.last = [...loaded.keys()].at(-1);
          await this.storage([...this.clips.values()]);
          this.saved = true;
        }
      } catch (_) {
        this.saved = false;
      } finally {
        this.busy = false;
        this.refresh?.();
      }
    };
  }

  // Upgrade optional private local bake loader to use processClip27 too
  let bakedPromise27 = null;
  window.loadBakedSfx25 = function loadBakedSfx25() {
    if (bakedPromise27) return bakedPromise27;
    if (!window.LAST_DRAW_BAKED_SFX || !audio?.ctx || !audio?.bank) return Promise.resolve(0);
    bakedPromise27 = (async () => {
      await audio.bank.ready;
      let added = 0;
      for (const [id, dataUrl] of Object.entries(window.LAST_DRAW_BAKED_SFX)) {
        if (!Object.hasOwn(EffectBank.events, id) || audio.bank.clips.has(id)) continue;
        try {
          const b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;
          const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
          const decoded = await audio.ctx.decodeAudioData(bytes.buffer.slice(0));
          const raw = Array.from({ length: Math.min(2, decoded.numberOfChannels) }, (_, i) => decoded.getChannelData(i));
          const channels = processClip27(id, decoded.sampleRate, raw);
          audio.bank.clips.set(id, { id, rate: decoded.sampleRate, channels, v27: 1 });
          audio.bank.buffers.delete(id);
          added++;
        } catch (_) {}
      }
      if (added > 0) {
        audio.bank.refresh?.();
        if (typeof Ambient21 === 'object') Ambient21.sync();
      }
      return added;
    })();
    return bakedPromise27;
  };

  // Clear playfield DOM cursors instantly whenever a dialog opens or pointer enters Action Drop-Down Bar
  if (typeof modal !== 'undefined' && modal) {
    new MutationObserver(() => {
      if (modal.open && typeof clearSight === 'function') {
        clearSight();
        if (typeof field !== 'undefined' && field) delete field.dataset.panEdge;
      }
    }).observe(modal, { attributes: true, attributeFilter: ['open'] });
  }
})();
