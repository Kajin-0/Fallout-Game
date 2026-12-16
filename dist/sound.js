// Reuse one instance. Only a player gesture can start audio.
class Soundscape {
  constructor() {
    this.enabled = false;
    this.trackReady = false;
    this.samples = new Map();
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
    this.otherFoot = false;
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
  // Render each short cue once. Mono, 22.05 kHz, with the yard's shared
  // reflections on playback. No extra audio files or timer-driven layers.
  _oneShot(id, pitch) {
    if (!this.samples.has(id)) {
      const rate = 22050, frames = ms => Math.round(ms * rate / 1000);
      const layers = Soundscape.cues[id];
      const end = Math.max(...layers.map(([at, len]) => frames(at) + frames(len)));
      const clip = this.ctx.createBuffer(1, end, rate), out = clip.getChannelData(0);
      let seed = id === 'stepAlt' ? 0xa3bbd35 : 0x52a7bf;
      for (const [at, len, from, to, level, rise, width] of layers) {
        const offset = frames(at), n = frames(len), attack = frames(rise);
        const decay = Math.exp(-6.9 / (n - attack)), slide = Math.exp(-10 / n);
        let phase = 0, low = 0, band = 0, envelope = 0, hz = from;
        for (let i = 0; i < n; i++) {
          envelope = i <= attack ? i / attack : envelope * decay;
          let sample;
          if (typeof width === 'number') {
            // Swept band of noise for air, grit and shell textures.
            seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
            const f = 2 * Math.sin(Math.PI * (from + (to-from)*i/n) / rate);
            low += f * band;
            band += f * (seed / 2147483648 - low - width * band);
            sample = band * Math.sqrt(width / f);
          } else {
            // Motor whine glides evenly. Impacts fall rapidly in pitch.
            phase += 2 * Math.PI * hz / rate;
            hz = width === 'motor' ? hz + (to-from)/n : to + (hz - to) * slide;
            sample = Math.sin(phase);
          }
          out[offset+i] += sample * level * envelope * Math.min(1, (n-1-i)/32);
        }
      }
      // Round off coincident peaks and leave room for the music and footsteps.
      for (let i = 0; i < out.length; i++) out[i] = .68 * Math.tanh(1.45 * out[i]);
      this.samples.set(id, clip);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = this.samples.get(id);
    source.playbackRate.value = pitch;
    source.connect(this.mix);
    source.start();
  }
  // Layers: offset ms, duration ms, start Hz, end Hz, level, attack ms,
  // optional noise bandwidth or 'motor' (otherwise a pitched resonance).
  static _boot(side) {
    // Heel, toe, loose buckle, then the servo takes the weight off the tread.
    const toe = side ? 36 : 29, buckle = side ? 61 : 74;
    return [
      [0,66,3060,1740,.087,.6,.72], [1,206,493,134,.162,4,.51],
      [2,223,side?140:166,59,.172,3], [8,205,771,762,.043,.8],
      [7,194,1342,1330,.031,.8], [9,101,2353,2344,.019,.6],
      [toe,137,312,118,.104,2], [toe+4,155,2090,684,.094,9,.94],
      [buckle,46,2660,1720,.071,.6,.61], [buckle+2,132,1124,1114,.029,.5],
      [83,145,side?616:563,side?550:640,.016,57,'motor'],
      [81,139,side?1280:1132,side?1100:1270,.048,59,.094],
      [110,117,2770,1900,.039,31,.78]
    ];
  }
  static cues = {
    step: Soundscape._boot(false),
    stepAlt: Soundscape._boot(true),
    // A sprung metal switch. Detent, travel, release, settling spring.
    ui: [
      [0,26,3320,1570,.19,.4,.72], [1,79,668,265,.112,.9],
      [4,47,958,426,.115,1,.76], [1,77,1464,1452,.033,.4],
      [5,96,502,420,.045,.8], [57,36,2520,1640,.139,.5,.82],
      [58,66,1162,986,.056,.6], [66,37,2120,1010,.057,.7,.71]
    ],
    tick: [[0,28,2890,1400,.088,.4,.8], [1,52,1152,796,.039,.8]],
    // Pulling a stack out of canvas, then seating it in a metal well.
    lift: [
      [0,48,1890,2480,.072,.7,.56], [1,70,463,658,.041,1],
      [8,151,502,2200,.108,56,.68], [59,91,1090,3020,.062,25,.92],
      [78,67,1780,1300,.049,.7,.59]
    ],
    drop: [
      [0,46,2830,1220,.15,.4,.84], [1,119,551,226,.127,2,.73],
      [3,167,274,105,.156,2], [6,96,946,891,.034,.5],
      [46,54,2180,622,.104,1,.66], [47,74,442,321,.058,1],
      [71,99,1575,468,.052,12,.89]
    ],
    // Heavy panel latch and a much lighter ratchet at turn handoff.
    engage: [
      [0,88,2180,860,.22,1,.86], [1,116,467,320,.09,1],
      [35,142,390,1770,.18,56,.73], [101,82,3170,660,.21,.5,.93],
      [102,301,184,58,.35,2], [105,225,569,536,.065,1],
      [114,212,1190,1160,.032,1]
    ],
    turn: [
      [0,44,3060,1870,.095,.4,.78], [1,73,802,691,.062,.7],
      [40,76,1510,645,.125,.5,.71], [41,105,327,175,.101,1]
    ],
    ready: [
      [0,46,1760,968,.114,.5,.72], [1,85,410,238,.083,1],
      [32,44,2760,1440,.08,.5,.74], [58,74,3090,1520,.102,.5,.81],
      [60,188,752,737,.065,2], [61,117,1490,1481,.024,2]
    ],
    // Wind-ups only. Resolve contact separately at 145 / 210 / 125 / 165 ms.
    punch: [
      [0,69,1980,925,.091,2,.74], [7,81,522,279,.064,2],
      [12,157,325,1250,.205,83,.67], [49,116,1070,3050,.103,58,.92],
      [9,104,415,823,.035,40,'motor']
    ],
    kick: [
      [0,131,275,86,.15,4], [0,113,715,278,.157,8,.93],
      [31,203,146,635,.262,115,.77], [70,160,595,1680,.179,96,.87],
      [117,112,1870,2960,.078,50,.7], [17,157,320,791,.053,68,'motor']
    ],
    claw: [
      [0,39,2860,1760,.116,.5,.72], [17,36,1940,980,.143,.5,.79],
      [24,116,984,3670,.175,57,.36], [43,88,535,1890,.137,48,.78]
    ],
    sting: [
      [0,72,449,896,.114,6,.29], [29,115,895,2940,.129,54,.19],
      [55,127,1264,3740,.146,76,.63], [91,92,2230,3510,.072,40,.85],
      [3,28,1420,990,.099,.5,.35], [24,22,1680,1170,.081,.5,.26]
    ],
    // Split the initial crack, body resonance and scatter in time.
    impact: [
      [0,54,2940,1310,.236,.5,.89], [2,113,1170,311,.31,1,.83],
      [4,223,187,67,.391,2], [11,157,348,122,.142,3,.4],
      [34,64,1930,973,.115,1,.89], [61,97,897,360,.08,2,.72],
      [6,135,811,791,.046,1], [92,121,1790,805,.099,11,.15],
      [133,142,1217,522,.084,12,.19]
    ],
    kickImpact: [
      [0,63,2850,980,.262,.5,.77], [2,126,809,217,.351,1,.87],
      [3,269,184,52,.422,2], [11,122,519,172,.149,2,.45],
      [16,146,338,133,.101,2], [42,72,2106,708,.149,2,.81],
      [80,59,1710,842,.09,.8,.66], [96,145,1380,721,.105,9,.17],
      [8,189,569,551,.048,.8], [146,143,901,448,.085,13,.18]
    ],
    critical: [
      [0,73,3630,1410,.32,.4,.81], [1,122,1010,424,.36,.8,.86],
      [2,302,204,50,.46,2], [7,136,423,92,.191,1],
      [27,86,2590,828,.259,.6,.92], [31,158,710,177,.234,2,.8],
      [67,77,2030,841,.165,1,.73], [92,163,443,156,.138,4,.58],
      [126,101,1390,567,.09,2,.61]
    ],
    miss: [
      [0,154,1360,332,.153,12,.62], [2,136,3260,567,.071,9,.87],
      [8,201,385,105,.165,15,.58]
    ],
    armorHit: [
      [0,64,3600,1690,.22,.5,.83], [1,135,909,369,.25,1,.95],
      [2,192,238,98,.215,1], [1,374,796,769,.106,.5],
      [2,271,1352,1331,.063,1], [3,169,2370,2364,.036,.5],
      [43,76,1760,1230,.106,1,.58], [44,98,514,432,.061,1]
    ],
    scuttle: [0,39,71,123,151,195].flatMap((at,i) => [
      [at,47,1810+183*i,659,.133,.8,.75],
      [at+2,69,493-i*34,173,.102,1,.6],
      [at+4,55,312+i*27,105+i*9,.073,1]
    ]),
    death: [
      [0,239,1460,223,.152,11,.19], [14,245,736,138,.147,13,.35],
      [36,198,3260,790,.075,14,.88], [119,149,519,117,.13,8,.29],
      [174,249,163,51,.269,3], [174,152,856,232,.185,1,.88],
      [210,132,1580,547,.104,3,.72], [281,108,930,440,.082,2,.71],
      [352,112,777,273,.064,2,.7]
    ],
    victory: [
      [0,91,1960,500,.144,1,.71], [2,164,268,98,.155,2],
      [31,307,447,440,.09,2], [33,226,1110,1102,.021,1],
      [123,478,664,659,.083,3], [125,391,1321,1318,.026,1]
    ],
    defeat: [
      [0,176,685,217,.162,3,.8], [4,344,303,88,.125,12],
      [29,343,840,162,.113,17,.41], [181,474,117,34,.254,13],
      [187,237,1660,360,.137,4,.9], [269,283,365,147,.134,8,.65],
      [289,83,1920,790,.135,1,.86], [291,166,532,392,.071,1]
    ]
  };
  play(id, action) {
    if (!this.enabled || !this.ctx || document.hidden) return;
    const now = this.ctx.currentTime;
    if (now - this.last[id] < (id === 'step' ? .14 : id === 'tick' ? .055 : .075)) return;
    this.last[id] = now;
    // Apply debounce before alternating sides. A suppressed step never
    // advances the cadence, and every combat result still plays just once.
    if (id === 'step') {
      if (this.otherFoot) id = 'stepAlt';
      this.otherFoot = !this.otherFoot;
    } else if (id === 'impact' && action === 'kick') id = 'kickImpact';
    if (Object.hasOwn(Soundscape.cues, id)) {
      // Slight variation for repeat actions. Keep panel sounds and cadences in tune.
      const fixed = ['ui', 'tick', 'turn', 'ready', 'engage', 'victory', 'defeat'].includes(id);
      this._oneShot(id, fixed ? 1 : .96 + .08 * Math.random());
      return;
    }
    const v = this._voice.bind(this), k = .92 + Math.random() * .16;
    const clunk = (t, a = 1) => {
      v(138*k, .195*a, .29, t, 43);
      v(405*k, .25*a, .26, t, 128, .85);
      v(1810*k, .11*a, .085, t+.014, 1160, 1.5);
      v(622*k, .028*a, .235, t+.012, 606*k);
    };
    switch (id) {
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
        this._oneShot('drop', .98);
        [587.33, 880].forEach((n,i) => {
          v(n, .035, .83, .042+i*.101, n*.999);
          v(n*2.03, .006, .32, .042+i*.101);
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
