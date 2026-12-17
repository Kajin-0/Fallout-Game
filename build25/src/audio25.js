'use strict';
// Build 25 · Ear-Verified Official Fallout 2 Sound Stem Mappings (40/53 events across
// Interface, Humans, Radscorpion & Weapons ZIPs), Separate Holster/Stand-Up/Door Cues,
// Official Wasteland Wind Ambient Hook, & Optional Private Local SFX Bake Loader.

(function installBuild25AudioMappings() {
  if (typeof Soundscape === 'function') {
    // Procedural fallbacks for the newly separated holster18 & foeStand cues
    Soundscape.cues.holster18 = [
      [0, 44, 2420, 980, .24, .6, .68],
      [34, 130, 1520, 560, .16, 12, .84],
      [115, 58, 620, 340, .18, 1, 'plate']
    ];
    Soundscape.cues.foeStand = [
      [0, 90, 980, 1640, .16, 10, .42],
      [68, 120, 1480, 620, .20, 8, .38],
      [155, 85, 740, 420, .14, 6, .55]
    ];
  }

  if (typeof EffectBank === 'function' && EffectBank.events) {
    // Ear-verified against official Fallout 2 WAVs & alexbatalov/fallout2-ce (art.cc, game_sound.cc).
    // Format: [Display label, Primary Fallout 2 stem, ...priority-ordered fallback aliases]
    Object.assign(EffectBank.events, {
      // Colt 6520 10mm Pistol ('H' = authentic Fallout 2 10mm pistol/SMG family!)
      pistol18:   ['10mm pistol fire',       'WAH1XXX1', 'WAA1XXX1', 'PISTOL', 'WAG1XXX1'],
      reload18:   ['10mm pistol reload',     'WRH1XXX1', 'WRA1XXX1', 'WRG1XXX1', 'reload'],
      dryFire:    ['10mm empty click',       'WOH1XXX1', 'WOG1XXX1', 'emptyClick'],
      bulletHit:  ['10mm bullet hit',        'WH41FXX1', 'WHA1FXX1', 'WHC1FXX1', 'gunHit'],
      draw18:     ['10mm pistol draw',       'HMXXXXHC', 'HMXXXXAD', 'HAPOWRAD', 'draw'],
      holster18:  ['10mm pistol holster',    'HMXXXXHD', 'HMXXXXAC', 'HAPOWRAC', 'holster'],
      jam:        ['Weapon jam / misfire',   'WOA1XXX1', 'WAG1XXXJ', 'misfire'],

      // Radscorpion (all 7 cues verified in Radscorpion.zip)
      scuttle:    ['Scorpion scuttle',       'MASCRPAA', 'MASCP2AA', 'MASCRPAB', 'radscorpion-walk'],
      claw:       ['Scorpion claw',          'MASCRPAQ', 'MASCRPZQ'],
      sting:      ['Scorpion sting',         'MASCP2AQ', 'MASCP2ZQ', 'MASCRPAR'],
      foeHit:     ['Radscorpion injured',    'MASCRPAO', 'MASCP2AO', 'scorpionHit', 'scorpionPain'],
      knockback:  ['Knockback slam',         'MASCRPYA', 'HMXXXXYA', 'slam'],
      foeStand:   ['Scorpion stand up',      'MASCRPCJ', 'MASCP2CJ'],
      death:      ['Scorpion death',         'MASCRPBA', 'MASCRPBE', 'MASCRPZA'],

      // Deflection, Barter currency, Station Door, & Wasteland Desert Wind
      armorClang: ['Armor deflects blow',    'WHA1MXX1', 'WH41MXX1', 'WHC1MXX1', 'ricochet'],
      capClink:   ['NCR dollars barter',     'WINNER',   'IBARTR1',  'barter'],
      door:       ['Station blast door',     'WINDDOOR', 'WINDDOO1'],
      windAmb:    ['Wasteland desert wind',  'WIND1',    'WIND2',    'AMBDESRT']
    });

    // Extend resolve() so holster18 falls back to draw18 & foeStand falls back to scuttle if only one is imported.
    const prevResolve = EffectBank.prototype.resolve;
    EffectBank.prototype.resolve = function (id, action) {
      if (this.clips.has(id)) return id;
      if (id === 'holster18' && this.clips.has('draw18')) return 'draw18';
      if (id === 'foeStand' && this.clips.has('scuttle')) return 'scuttle';
      if (id === 'sting' && this.clips.has('claw')) return 'claw';
      return prevResolve.call(this, id, action);
    };
  }

  // Optional private local bake hook (undefined in public Git releases; populated only in private local builds).
  let bakedPromise25 = null;
  window.loadBakedSfx25 = function loadBakedSfx25() {
    if (bakedPromise25) return bakedPromise25;
    if (!window.LAST_DRAW_BAKED_SFX || !audio?.ctx || !audio?.bank) return Promise.resolve(0);
    bakedPromise25 = (async () => {
      await audio.bank.ready;
      let added = 0;
      for (const [id, dataUrl] of Object.entries(window.LAST_DRAW_BAKED_SFX)) {
        if (!Object.hasOwn(EffectBank.events, id) || audio.bank.clips.has(id)) continue;
        try {
          const b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;
          const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
          const decoded = await audio.ctx.decodeAudioData(bytes.buffer.slice(0));
          const channels = Array.from({ length: Math.min(2, decoded.numberOfChannels) }, (_, i) => decoded.getChannelData(i).slice());
          let peak = 0;
          for (const ch of channels) for (const v of ch) peak = Math.max(peak, Math.abs(v));
          if (peak > .85) for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= .85 / peak;
          audio.bank.clips.set(id, { id, rate: decoded.sampleRate, channels });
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
    return bakedPromise25;
  };
})();
