// Reuse one instance. Only a player gesture can start audio.
class Soundscape {
  constructor() {
    this.enabled = false;
    this.trackReady = false;
    this._visibility = () => this._sync();
  }
  setEnabled(on) {
    if (!on && !this.enabled) return false;
    try {
      if (!this.ctx) this._init();
      if (this.enabled !== !!on) {
        this.enabled = !!on;
        document[on ? 'addEventListener' : 'removeEventListener']('visibilitychange', this._visibility);
      }
      this._sync();
    } catch (_) {
      this.enabled = false;
      document.removeEventListener('visibilitychange', this._visibility);
      clearTimeout(this.next);
      this._close();
    }
    return this.enabled;
  }
  _init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    const c = this.ctx = new AC();
    this.mix = c.createGain();
    this.mix.gain.value = .75;
    this.out = c.createGain();
    this.out.gain.value = 0;
    this.mix.connect(this.out).connect(c.destination);
    // Short, dark reflections off the concrete walls.
    const delay = c.createDelay(), damp = c.createBiquadFilter(), wet = c.createGain();
    delay.delayTime.value = .132;
    damp.frequency.value = 1850;
    wet.gain.value = .155;
    this.mix.connect(delay).connect(damp).connect(wet).connect(this.out);
    this.noise = c.createBuffer(2, 3 * c.sampleRate, c.sampleRate);
    for (let side = 0; side < 2; side++) {
      const data = this.noise.getChannelData(side);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    this.last = {};
    this.motif = 1;
    this.gustAt = 0;
  }
  _close() {
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = this.noise = this.mix = this.out = null;
    this.music = this.trackReady = false;
  }
  async _startMusic(url) {
    // Private builds supply either a local file or an embedded data URI.
    // Keep the score dry, bypassing the concrete reflections on the effects bus.
    const c = this.ctx;
    this.music = true;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Soundtrack unavailable');
      const buffer = await c.decodeAudioData(await response.arrayBuffer());
      if (this.ctx !== c) return;

      // Skip trailing silence and blend the opening into the tail in memory.
      // The hardware loop then picks up at the next sample past the overlap.
      const channels = Array.from({length: buffer.numberOfChannels}, (_, i) => buffer.getChannelData(i));
      let end = 0;
      for (const data of channels) {
        let p = data.length;
        while (p > end && Math.abs(data[p-1]) < .0018) p--;
        end = p;
      }
      if (end < buffer.sampleRate) throw new Error('Empty soundtrack');
      const overlap = Math.floor(Math.min(2.4 * buffer.sampleRate, end / 4));
      for (let i = 0; i < overlap; i++) {
        const angle = i / (overlap - 1) * Math.PI / 2;
        const tail = Math.cos(angle), head = Math.sin(angle), n = end - overlap + i;
        for (const data of channels) data[n] = data[n] * tail + data[i] * head;
      }
      const track = c.createBufferSource(), level = c.createGain();
      track.buffer = buffer;
      track.loop = true;
      track.loopStart = overlap / buffer.sampleRate;
      track.loopEnd = end / buffer.sampleRate;
      level.gain.value = .18;
      track.connect(level).connect(this.out);
      track.start();
      this.trackReady = true;
    } catch (_) {
      // Missing or unsupported audio leaves the procedural score intact.
      if (this.ctx === c) this.music = false;
    } finally {
      this.onTrackChange?.();
    }
  }
  _sync() {
    const c = this.ctx, live = this.enabled && !document.hidden;
    clearTimeout(this.off);
    this.out.gain.setTargetAtTime(live ? 1 : 0, c.currentTime, .015);
    if (live) {
      c.resume().catch(() => {});
      if (window.LAST_DRAW_MUSIC && !this.triedMusic) {
        this.triedMusic = true;
        this._startMusic(window.LAST_DRAW_MUSIC);
      }
      if (!this.next) {
        const remaining = (this.gustAt - c.currentTime) * 1000;
        if (remaining > 0) this.next = setTimeout(() => this._yard(), remaining);
        else this._yard();
      }
    } else {
      clearTimeout(this.next);
      this.next = null;
      this.off = setTimeout(() => {
        // Suspended audio time preserves the playhead across mute and tab changes.
        if (!this.enabled && !this.music) this._close();
        else if (!this.enabled || document.hidden) c.suspend().catch(() => {});
      }, 100);
    }
  }
  // A single shared stereo noise buffer feeds all filtered transients.
  _voice(hz, level, len, wait = 0, end = hz, kind = 'sine', attack = .004) {
    const c = this.ctx, t = c.currentTime + wait, amp = c.createGain();
    const noise = typeof kind === 'number';
    const src = noise ? c.createBufferSource() : c.createOscillator();
    let timbre = src;
    if (noise) {
      src.buffer = this.noise;
      src.loop = true;
      timbre = c.createBiquadFilter();
      timbre.type = 'bandpass';
      timbre.Q.value = kind;
      src.connect(timbre);
    } else src.type = kind;
    timbre.frequency.setValueAtTime(hz, t);
    timbre.frequency.exponentialRampToValueAtTime(end, t + len);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level, t + attack);
    amp.gain.exponentialRampToValueAtTime(level * .002, t + len);
    timbre.connect(amp).connect(this.mix);
    if (noise) src.start(t, Math.random() * 2.9);
    else src.start(t);
    src.stop(t + len + .01);
  }
  _yard() {
    // Wind gusts and intermittent resonance in the empty pipes.
    const v = this._voice.bind(this), r = Math.random();
    v(225 + 145*r, .077, 11, 0, 515 - 170*r, .66, 3.4);
    v(1600, .016 + .013*r, 9, .35, 820, .93, 2.6);
    if (r < .47) v(106, .056, 6.5, 1.1, 94, 4.5, 1.4);
    if (!this.music && --this.motif <= 0) {
      this.motif = 4 + Math.floor(Math.random()*4);
      const n = [146.83, 164.81, 174.61, 220, 261.63][Math.floor(Math.random()*5)];
      v(73.42, .017, 9.8, 0, 73.2, 'sine', 1.8);
      v(n, .012, 7.6, .75, n * .994, 'triangle', .72);
      v(n*2.002, .0047, 5.3, .8, n*2, 'sine', .12);
      v(r < .5 ? 110 : 196, .01, 6.4, 2.75, r < .5 ? 109.4 : 196.3, 'sine', .68);
    }
    const interval = 2800 + Math.random()*850;
    this.gustAt = this.ctx.currentTime + interval / 1000;
    this.next = setTimeout(() => this._yard(), interval);
  }
  play(id) {
    if (!this.enabled || !this.ctx || document.hidden) return;
    const now = this.ctx.currentTime;
    if (now - this.last[id] < (id === 'step' ? .14 : id === 'tick' ? .055 : .075)) return;
    this.last[id] = now;
    const v = this._voice.bind(this), k = .92 + Math.random() * .16;
    const clunk = (t, a = 1) => {
      v(138*k, .195*a, .29, t, 43);
      v(405*k, .25*a, .26, t, 128, .85);
      v(1810*k, .11*a, .085, t+.014, 1160, 1.5);
      v(622*k, .028*a, .235, t+.012, 606*k);
    };
    switch (id) {
      case 'step':
        v(1140*k, .086, .145, 0, 480, 1.1, .021);
        clunk(.034, .82);
        v(3450, .066, .235, .066, 1380, .93, .021);
        v(790*k, .013, .113, .116, 721*k);
        break;
      case 'ui':
      case 'tick':
        v(1260*k, id === 'ui' ? .028 : .011, .056, 0, 740, 'triangle');
        v(3100, .033, .05, 0, 2000, .8);
        break;
      case 'talk':
        v(2130, .124, .275, 0, 1260, 1.1);
        v(695, .034, .16, .027, 696, 'triangle');
        v(1200, .071, .17, .103, 1750, 1.7);
        break;
      case 'select':
        v(386, .057, .134, 0, 308, 'triangle');
        v(830, .032, .162, .046, 816);
        v(1790, .053, .09, 0, 820, .9);
        break;
      case 'denied':
        for (const t of [0, .17]) v(172, .079, .32, t, 128, 'triangle', .012);
        break;
      case 'power':
        clunk(0, .59);
        v(58, .087, 2, .12, 158, 'triangle', .64);
        v(440, .083, 1.8, .087, 2200, 1.7, .42);
        v(880, .036, .35, .89, 882);
        break;
      case 'pump':
        v(370, .19, 3.5, .15, 1360, .6, .64);
        for (let i = 0; i < 5; i++) {
          const t = .37*i;
          v(87, .14 - i*.017, .49, t, 48, 'triangle', .04);
          v(960, .115 - i*.019, .54, t + .11, 225, .72, .047);
        }
        break;
      case 'door':
        clunk(0);
        v(225, .24, 2.27, .14, 88, .82, .49);
        v(96, .065, 1.88, .11, 73, 'triangle', .46);
        v(1480, .107, 1.58, .235, 685, .76, .18);
        clunk(1.34, 1.12);
        break;
      case 'pickup':
        [587.33, 880].forEach((n,i) => {
          v(n, .044, .92, i*.101, n*.999);
          v(n*2.03, .008, .32, i*.101);
        });
        break;
      case 'end':
        if (this.music) break; // let the soundtrack carry the ending
        this.motif = 5;
        [73.42, 146.83, 220, 293.66, 329.63].forEach((n,i) =>
          v(n, .063/(1+i*.58), 6.8-i*.58, .31*i, n*.998, 'sine', .24));
        break;
    }
  }
}
