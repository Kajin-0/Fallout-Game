'use strict';
// Build 22 · Authentic Fallout 2 Combat Audio Overhaul, Radscorpion Pain Cues,
// Exact fallout2-ce Weapon/Critter Sound Stem Auto-Mapper, & In-Browser .zip Pack Importer.

// === 1. Punchy, Authentic Fallout 2 Procedural Combat Cues ===
// Fixes thin/blurry pistol puff, quiet punch/kick swings, missing Radscorpion hurt cry,
// and layers crisp transient crack/thud/formant synthesis when official .wav files aren't loaded yet.
(function installFallout2AudioOverhaul22() {
  if (typeof Soundscape !== 'function') return;

  // Custom high-impact PCM builders for signature Fallout 2 combat sounds.
  const customBuilders22 = {
    // Colt 6520 10mm Pistol (WA41XXX1 style): crisp mechanical snap + explosive gunpowder bark + outdoor slap-back
    pistol18(rate) {
      const len = Math.floor(rate * 0.56);
      const out = new Float32Array(len);
      let seed = 0x71b3c91;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      let lp1 = 0, lp2 = 0, hp = 0, prevN = 0, bpLow = 0, bpBand = 0, phaseSub = 0, phaseSnap = 0;
      for (let i = 0; i < len; i++) {
        const t = i / rate;
        const n = rand();
        // 1) Razor-sharp supersonic muzzle crack (0 - 38 ms)
        const crackEnv = t < 0.0005 ? t / 0.0005 : Math.exp(-t / 0.014);
        hp = 0.86 * (hp + n - prevN); prevN = n;
        const crack = (hp * 1.45 + n * 0.65) * crackEnv;

        // 2) Explosive mid-range 10mm bark (850 Hz -> 210 Hz resonant sweep, 0 - 110 ms)
        const barkEnv = t < 0.0012 ? t / 0.0012 : Math.exp(-t / 0.036);
        const fBark = 2 * Math.sin(Math.PI * (240 + 1350 * Math.exp(-t / 0.022)) / rate);
        bpLow += fBark * bpBand;
        bpBand += fBark * (n - bpLow - 0.52 * bpBand);
        const bark = bpBand * 1.9 * barkEnv;

        // 3) Deep gunpowder chest thump (175 Hz -> 46 Hz, 0 - 140 ms)
        const subHz = 46 + 150 * Math.exp(-t / 0.024);
        phaseSub += 2 * Math.PI * subHz / rate;
        const subEnv = t < 0.0015 ? t / 0.0015 : Math.exp(-t / 0.048);
        const sub = Math.sin(phaseSub) * 1.15 * subEnv;

        // 4) Mechanical Colt steel slide snap (2.4 kHz + 4.2 kHz ping at 3 - 40 ms)
        phaseSnap += 2 * Math.PI * (2380 + 850 * Math.exp(-t / 0.008)) / rate;
        const snapEnv = t > 0.003 ? Math.exp(-(t - 0.003) / 0.016) : 0;
        const snap = Math.sin(phaseSnap) * 0.34 * snapEnv;

        // 5) Concrete wasteland slap-back echo tail (55 - 520 ms)
        lp1 += 0.14 * (n - lp1);
        lp2 += 0.055 * (lp1 - lp2);
        const tailEnv = t < 0.035 ? 0 : Math.min(1, (t - 0.035) / 0.015) * Math.exp(-(t - 0.035) / 0.145);
        const slap = (t > 0.095 && t < 0.24 ? Math.exp(-(t - 0.095) / 0.055) * 0.28 : 0);
        const tail = (lp1 * 0.62 + lp2 * 0.55) * (tailEnv * 0.52 + slap);

        let s = crack * 0.95 + bark * 0.72 + sub * 0.85 + snap + tail;
        // Soft punchy saturation keeping crisp transient headroom
        s = Math.tanh(s * 1.65) * 0.94;
        const endFade = i > len - 128 ? (len - 1 - i) / 128 : 1;
        out[i] = s * endFade;
      }
      return out;
    },

    // Crisp 10mm bullet impact on target carapace/flesh (WH41FXX1 style)
    bulletHit(rate) {
      const len = Math.floor(rate * 0.19);
      const out = new Float32Array(len);
      let seed = 0x3b8f125, low = 0, band = 0, ph = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate;
        const n = rand();
        const f = 2 * Math.sin(Math.PI * (520 + 2400 * Math.exp(-t / 0.016)) / rate);
        low += f * band; band += f * (n - low - 0.45 * band);
        ph += 2 * Math.PI * (78 + 140 * Math.exp(-t / 0.018)) / rate;
        const thud = Math.sin(ph) * Math.exp(-t / 0.038) * 0.92;
        const crunch = band * Math.exp(-t / 0.028) * 1.45;
        const snap = n * (t < 0.001 ? t / 0.001 : Math.exp(-t / 0.009)) * 0.7;
        const fade = i > len - 64 ? (len - 1 - i) / 64 : 1;
        out[i] = Math.tanh((thud + crunch + snap) * 1.45) * 0.86 * fade;
      }
      return out;
    },

    // Crisp martial-arts punch air-cut swing (HMXXXXAQ style)
    punch(rate) {
      const len = Math.floor(rate * 0.19);
      const out = new Float32Array(len);
      let seed = 0x19d4a2f, low = 0, band = 0, lp = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, u = i / len;
        const n = rand();
        // Fast accelerating air-slice whoosh peaking near u = 0.58
        const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
        const freq = 340 + 1680 * Math.sin(u * Math.PI * 0.92);
        const f = 2 * Math.sin(Math.PI * freq / rate);
        low += f * band; band += f * (n - low - 0.34 * band);
        lp += 0.08 * (n - lp);
        const s = (band * 1.55 + lp * 0.55) * env * 0.92;
        out[i] = Math.tanh(s * 1.35) * 0.82;
      }
      return out;
    },

    // Heavy sweeping boot kick swing (HMXXXXAR style)
    kick(rate) {
      const len = Math.floor(rate * 0.25);
      const out = new Float32Array(len);
      let seed = 0x44c2e19, low = 0, band = 0, lp = 0, ph = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, u = i / len;
        const n = rand();
        const env = Math.sin(Math.pow(u, 0.78) * Math.PI);
        const freq = 210 + 1120 * Math.sin(u * Math.PI * 0.88);
        const f = 2 * Math.sin(Math.PI * freq / rate);
        low += f * band; band += f * (n - low - 0.31 * band);
        lp += 0.06 * (n - lp);
        ph += 2 * Math.PI * (95 + 115 * Math.sin(u * Math.PI)) / rate;
        const body = Math.sin(ph) * 0.22 * env;
        const s = (band * 1.7 + lp * 0.75 + body) * env * 0.96;
        out[i] = Math.tanh(s * 1.4) * 0.86;
      }
      return out;
    },

    // Satisfying meaty Fallout 2 punch hit (HMXXXXZQ style: leather/knuckle slap + deep gut thump + chitin crack)
    impact(rate) {
      const len = Math.floor(rate * 0.26);
      const out = new Float32Array(len);
      let seed = 0x628e411, low = 0, band = 0, ph = 0, ph2 = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, n = rand();
        const slapEnv = t < 0.001 ? t / 0.001 : Math.exp(-t / 0.015);
        const f = 2 * Math.sin(Math.PI * (420 + 2100 * Math.exp(-t / 0.019)) / rate);
        low += f * band; band += f * (n - low - 0.42 * band);
        ph += 2 * Math.PI * (56 + 155 * Math.exp(-t / 0.025)) / rate;
        ph2 += 2 * Math.PI * (120 + 260 * Math.exp(-t / 0.014)) / rate;
        const thump = Math.sin(ph) * Math.exp(-t / 0.058) * 1.25;
        const punchMid = Math.sin(ph2) * Math.exp(-t / 0.028) * 0.65;
        const smack = (band * 1.55 + n * 0.7) * slapEnv;
        const crunch = t > 0.014 ? band * Math.exp(-(t - 0.014) / 0.044) * 0.68 : 0;
        const fade = i > len - 64 ? (len - 1 - i) / 64 : 1;
        out[i] = Math.tanh((thump + punchMid + smack + crunch) * 1.55) * 0.92 * fade;
      }
      return out;
    },

    // Heavy boot kick hit (HMXXXXZR style: deeper sub-thump + heavier shell/bone crunch)
    kickImpact(rate) {
      const len = Math.floor(rate * 0.32);
      const out = new Float32Array(len);
      let seed = 0x8a17c33, low = 0, band = 0, ph = 0, ph2 = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, n = rand();
        const f = 2 * Math.sin(Math.PI * (340 + 1850 * Math.exp(-t / 0.024)) / rate);
        low += f * band; band += f * (n - low - 0.38 * band);
        ph += 2 * Math.PI * (44 + 145 * Math.exp(-t / 0.032)) / rate;
        ph2 += 2 * Math.PI * (96 + 220 * Math.exp(-t / 0.018)) / rate;
        const thump = Math.sin(ph) * Math.exp(-t / 0.075) * 1.45;
        const slam = Math.sin(ph2) * Math.exp(-t / 0.036) * 0.72;
        const smack = (band * 1.65 + n * 0.62) * (t < 0.0012 ? t / 0.0012 : Math.exp(-t / 0.021));
        const crack = t > 0.018 ? band * Math.exp(-(t - 0.018) / 0.056) * 0.85 : 0;
        const fade = i > len - 96 ? (len - 1 - i) / 96 : 1;
        out[i] = Math.tanh((thump + slam + smack + crack) * 1.6) * 0.95 * fade;
      }
      return out;
    },

    // Visceral critical hit crunch (layered sub-slam + double bone/chitin snap)
    critical(rate) {
      const len = Math.floor(rate * 0.38);
      const out = new Float32Array(len);
      let seed = 0x5c3e917, low = 0, band = 0, ph = 0, ph2 = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, n = rand();
        const f = 2 * Math.sin(Math.PI * (480 + 2800 * Math.exp(-t / 0.026)) / rate);
        low += f * band; band += f * (n - low - 0.36 * band);
        ph += 2 * Math.PI * (42 + 175 * Math.exp(-t / 0.034)) / rate;
        ph2 += 2 * Math.PI * (140 + 340 * Math.exp(-t / 0.016)) / rate;
        const thump = Math.sin(ph) * Math.exp(-t / 0.088) * 1.55;
        const crack1 = (band * 1.8 + n * 0.8) * (t < 0.001 ? t / 0.001 : Math.exp(-t / 0.022));
        const crack2 = t > 0.032 ? (band * 1.5 + Math.sin(ph2) * 0.8) * Math.exp(-(t - 0.032) / 0.048) : 0;
        const fade = i > len - 96 ? (len - 1 - i) / 96 : 1;
        out[i] = Math.tanh((thump + crack1 + crack2) * 1.65) * 0.96 * fade;
      }
      return out;
    },

    // Subtle airy whiff follow-through on unarmed miss (no jarring motor whine)
    miss(rate) {
      const len = Math.floor(rate * 0.14);
      const out = new Float32Array(len);
      let seed = 0x22a91b7, low = 0, band = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const u = i / len, n = rand();
        const f = 2 * Math.sin(Math.PI * (620 - 380 * u) / rate);
        low += f * band; band += f * (n - low - 0.55 * band);
        out[i] = band * Math.sin(u * Math.PI) * 0.42;
      }
      return out;
    },

    // Authentic Fallout 2 Radscorpion Injured / Pain cry (MASCRPAO / MASCRPAP style:
    // raspy chitinous arthropod shriek + modulated mandible hiss/rattle)
    foeHit(rate) {
      const len = Math.floor(rate * 0.36);
      const out = new Float32Array(len);
      let seed = 0x91e4b3d, low1 = 0, band1 = 0, low2 = 0, band2 = 0, phCar = 0, phMod = 0, phRat = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, u = i / len;
        const n = rand();
        const env = (t < 0.014 ? t / 0.014 : Math.exp(-(t - 0.014) / 0.125)) * (i > len - 96 ? (len - 1 - i) / 96 : 1);
        // Insectoid chitin rattle AM (~58 Hz pulsing)
        phRat += 2 * Math.PI * (62 - 22 * u) / rate;
        const rasp = 0.58 + 0.42 * Math.sin(phRat);
        // FM shrieking vocal tract (downward pitch glide 1450 -> 490 Hz)
        phMod += 2 * Math.PI * (240 - 95 * u) / rate;
        const shriekHz = (490 + 980 * Math.exp(-t / 0.085)) + 165 * Math.sin(phMod);
        phCar += 2 * Math.PI * shriekHz / rate;
        const shriek = Math.sin(phCar) * rasp * 0.56;
        // High raspy hiss formant (2.7 kHz -> 1.1 kHz)
        const f1 = 2 * Math.sin(Math.PI * (1150 + 1750 * Math.exp(-t / 0.09)) / rate);
        low1 += f1 * band1; band1 += f1 * (n - low1 - 0.24 * band1);
        // Lower gritty thorax scrape (580 -> 260 Hz)
        const f2 = 2 * Math.sin(Math.PI * (260 + 360 * Math.exp(-t / 0.11)) / rate);
        low2 += f2 * band2; band2 += f2 * (n - low2 - 0.35 * band2);
        const s = (shriek + band1 * 1.15 * rasp + band2 * 0.72) * env;
        out[i] = Math.tanh(s * 1.55) * 0.88;
      }
      return out;
    }
  };

  // Register bulletHit & foeHit keys on Soundscape.cues so Object.hasOwn checks pass cleanly.
  Soundscape.cues.bulletHit = [[0, 60, 2100, 420, .35, .5, .7]];
  Soundscape.cues.foeHit = [[0, 240, 1850, 520, .35, 8, .35]];
  // Sharper metallic 10mm magazine snap & slide rack on reload18 / draw18
  Soundscape.cues.reload18 = [
    [0, 48, 2240, 880, .34, .6, .58], [4, 72, 520, 210, .26, 1],
    [125, 65, 2980, 1140, .36, .6, .72], [128, 95, 420, 185, .30, 1],
    [225, 58, 3650, 1480, .42, .5, .64], [242, 74, 1420, 740, .28, 1, 'plate']
  ];
  Soundscape.cues.draw18 = [
    [0, 140, 680, 1840, .18, 16, .82], [118, 42, 2740, 1180, .28, .6, .65],
    [136, 62, 740, 420, .22, 1, 'plate']
  ];

  // Override _oneShot to use high-impact custom PCM buffers for the key Fallout 2 combat sounds.
  const origOneShot = Soundscape.prototype._oneShot;
  Soundscape.prototype._oneShot = function (id, pitch = 1) {
    if (Object.hasOwn(customBuilders22, id)) {
      if (!this.samples.has(id)) {
        const pcm = customBuilders22[id](this.ctx.sampleRate);
        const clip = this.ctx.createBuffer(1, pcm.length, this.ctx.sampleRate);
        clip.getChannelData(0).set(pcm);
        this.samples.set(id, clip);
      }
      const source = this.ctx.createBufferSource();
      source.buffer = this.samples.get(id);
      source.playbackRate.value = pitch;
      source.connect(this.mix);
      source.start();
      return;
    }
    return origOneShot.call(this, id, pitch);
  };

  // Update EffectBank with exact fallout2-ce game_sound.cc weapon & radscorpion injured stems!
  if (typeof EffectBank === 'function' && EffectBank.events) {
    // Format: [Display label, Primary Fallout 2 stem, ...priority-ordered fallback aliases]
    // sfxBuildWeaponName: W + (A=Attack, R=Ready/Reload, O=OutOfAmmo, H=Hit) + SoundID ('4'=10mm pistol) + Variant + Material + 1
    Object.assign(EffectBank.events, {
      pistol18:   ['10mm pistol fire',       'WA41XXX1', 'WAG1XXX1', 'WAJ1XXX1', 'WAA1XXX1', 'WAO1XXX1', 'WAS1XXX1', 'pistol'],
      reload18:   ['10mm pistol reload',     'WR41XXX1', 'WRG1XXX1', 'WRJ1XXX1', 'WRA1XXX1', 'WRO1XXX1', 'WAG1XXXR', 'WAJ1XXXR', 'reload'],
      dryFire:    ['10mm empty click',       'WO41XXX1', 'WOG1XXX1', 'WOJ1XXX1', 'WOA1XXX1', 'WOO1XXX1', 'WAG1XXXE', 'WAE1XXXE', 'emptyClick'],
      bulletHit:  ['10mm bullet hit',        'WH41FXX1', 'WHG1FXX1', 'WHJ1FXX1', 'WHA1FXX1', 'WHO1FXX1', 'WH41SXX1', 'WH41MXX1', 'gunHit'],
      draw18:     ['10mm draw / holster',    'HMXXXXAD', 'HAPOWRAD', 'HMXXXXAC', 'HAPOWRAC', 'WAG1XXXD', 'WAJ1XXXD', 'holster'],
      foeHit:     ['Radscorpion injured',    'MASCRPAO', 'MASCRPAP', 'scorpionHit', 'scorpionPain'],
      punch:      ['Punch swing',            'HMXXXXAQ', 'HAPOWRAQ', 'HFXXXXAQ', 'punchSwing'],
      impact:     ['Punch hit',              'HMXXXXZQ', 'HAPOWRZQ', 'HFXXXXZQ', 'punch-impact', 'punchHit'],
      kick:       ['Kick swing',             'HMXXXXAR', 'HAPOWRAR', 'HFXXXXAR', 'kickSwing'],
      kickImpact: ['Kick hit',               'HMXXXXZR', 'HAPOWRZR', 'HFXXXXZR', 'kickHit'],
      jam:        ['Weapon jam / misfire',   'WAG1XXXJ', 'misfire'],
      armorClang: ['Armor deflects blow',    '',         'ricochet'],
      levelUp:    ['Level up chime',         'LEVELUP',  'level'],
      capClink:   ['Bottle caps barter',     'IBARTR1',  'barter']
    });
  }
})();

// === 2. Pure-Browser ZIP Extractor (zero external dependencies) for Fallout 2 Official SFX/Music Packs ===
// Allows dropping/selecting Spriters Resource .zip downloads (Weapons.zip, Humans.zip, Radscorpion.zip, Interface.zip)
// directly in Options -> Sound effects / Music tracks without even unzipping them first!
async function unpackAudioZip22(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  // Locate End of Central Directory record (0x06054b50)
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return [];
  const total = view.getUint16(eocd + 10, true);
  let ptr = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder('utf-8');
  const extracted = [];
  for (let k = 0; k < total && ptr + 46 <= buf.length; k++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const lfhOff = view.getUint32(ptr + 42, true);
    const name = decoder.decode(buf.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;
    if (!/\.(wav|mp3|ogg|flac|m4a)$/i.test(name) || name.endsWith('/')) continue;
    if (lfhOff + 30 > buf.length || view.getUint32(lfhOff, true) !== 0x04034b50) continue;
    const lNameLen = view.getUint16(lfhOff + 26, true);
    const lExtraLen = view.getUint16(lfhOff + 28, true);
    const dataStart = lfhOff + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(dataStart, dataStart + compSize);
    let bytes = null;
    if (method === 0) {
      bytes = raw;
    } else if (method === 8 && typeof DecompressionStream === 'function') {
      try {
        const ds = new DecompressionStream('deflate-raw');
        const out = await new Response(new Blob([raw]).stream().pipeThrough(ds)).arrayBuffer();
        bytes = new Uint8Array(out);
      } catch { continue; }
    } else continue;
    const baseName = name.split('/').pop();
    const ext = baseName.split('.').pop().toLowerCase();
    const mime = ext === 'wav' ? 'audio/wav' : ext === 'mp3' ? 'audio/mpeg' : ext === 'ogg' ? 'audio/ogg' : 'application/octet-stream';
    const f = new File([bytes], baseName, { type: mime });
    Object.defineProperty(f, 'webkitRelativePath', { value: name });
    extracted.push(f);
  }
  return extracted;
}

async function expandAudioInputs22(fileList) {
  const out = [];
  for (const f of Array.from(fileList || [])) {
    if (/\.zip$/i.test(f.name)) {
      const inner = await unpackAudioZip22(f);
      out.push(...inner);
    } else {
      out.push(f);
    }
  }
  return out;
}
