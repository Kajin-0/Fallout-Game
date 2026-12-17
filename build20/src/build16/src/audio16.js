'use strict';
// Complete Fallout 2 (fallout2-ce + The Sounds Resource) auto-mapping audio layer:
// 1. Expands EffectBank with priority-ranked Fallout 2 SFX stems (Interface, Humans, Power Armor, Radscorpion)
//    plus folder import (webkitdirectory) so unzipped packs auto-assign in one click.
// 2. Adds MusicBank16 for local zone-aware Fallout 2 soundtrack crossfading (Yard / Pump House / Combat),
//    falling back seamlessly to the embedded Gold Slouch (24REDD) score.

(function installFallout2AudioMap16() {
  if (typeof EffectBank !== 'function') return;

  // Format: [Display label, Primary Fallout 2 stem, ...priority-ordered fallback aliases]
  // Earlier aliases have higher priority when importing an entire folder at once.
  EffectBank.events = {
    ui:           ['Button press',            'IB1P1XX1', 'IB2P1XX1', 'IB3P1XX1', 'MENUBUT1', 'BUTIN1', 'click'],
    buttonUp:     ['Button release',          'IB1LU1X1', 'IB2LU1X1', 'IB3LU1X1', 'BUTOUT1'],
    tick:         ['Switch / toggle',         'TOGGLE',   'BUTOUT2',  'BUTOUT3',  'BUTIN4'],
    select:       ['Selection / move',        'IISXXXX1', 'IIMXXXX1', 'BUTIN3'],
    denied:       ['Action denied / locked',  'IACCUXX1', 'ILCNTNRA', 'ILCNTNRB', 'ILCNTNRC', 'ILCNTNRD'],
    skillOk:      ['Skill / unlock success',  'ISDXXXX1', 'INCNTNRA', 'INCNTNRB', 'INCNTNRC', 'INCNTNRD'],
    lift:         ['Lift item',               'ICSXXXX1'],
    pickup:       ['Take item',               'IPICKUP1'],
    drop:         ['Put down item',           'IPUTDOWN'],
    lootOpen:     ['Open drums / loot',       'IOCNTNRA', 'IOCNTNRB', 'IOCNTNRC', 'IOCNTNRD', 'IOCNTNRE', 'ICCNTNRA'],
    step:         ['Power armor left step',   'HAPOWRAB', 'HAPOWRAT', 'step-left', 'footstep'],
    stepAlt:      ['Power armor right step',  '',         'step-right'],
    bootStep:     ['Boot left step',          'HMXXXXAB', 'HMXXXXAT', 'boot-left'],
    bootStepAlt:  ['Boot right step',         '',         'boot-right'],
    engage:       ['Combat shutter open',     'ICIBOXX1'],
    shutterClose: ['Combat shutter close',    'ICIBCXX1'],
    turn:         ['Enemy turn (red lights)', 'ICOMBAT1'],
    ready:        ['Player turn (green)',     'ICOMBAT2'],
    reel:         ['Odometer counter roll',   '',         'odometer'],
    punch:        ['Punch swing',             'HMXXXXAQ', 'HAPOWRAQ'],
    impact:       ['Punch hit',               'HMXXXXZQ', 'HAPOWRZQ', 'punch-impact'],
    kick:         ['Kick swing',              'HMXXXXAR', 'HAPOWRAR'],
    kickImpact:   ['Kick hit',                'HMXXXXZR', 'HAPOWRZR'],
    critical:     ['Critical hit',            '',         'crit'],
    knockback:    ['Knockback slam',          '',         'slam'],
    miss:         ['Miss',                    ''],
    fumble:       ['Critical miss fumble',    ''],
    dodge:        ['Dodge',                   'HMXXXXAN', 'HAPOWRAN'],
    recoil:       ['Front hit',               'HMXXXXAO', 'HAPOWRAO', 'hit1'],
    brace:        ['Rear hit',                'HMXXXXAP', 'HAPOWRAP', 'hit2', 'back-hit'],
    poison:       ['Radscorpion venom',       ''],
    scuttle:      ['Scorpion walk',           'MASCRPAB', 'MASCRPAT', 'radscorpion-walk'],
    claw:         ['Scorpion claw',           'MASCRPAQ', 'MASCRPZQ'],
    sting:        ['Scorpion sting',          'MASCRPAR', 'MASCRPZR'],
    death:        ['Scorpion death',          'MASCRPBA', 'MASCRPBB', 'MASCRPBD'],
    victory:      ['Victory',                 ''],
    defeat:       ['Player defeat',           'HMXXXXBA', 'HMXXXXBB', 'HMXXXXBD', 'HAPOWRBA', 'HAPOWRBD'],
    talk:         ['Intercom / dialogue',     ''],
    power:        ['Power on',                ''],
    pump:         ['Pump',                    '']
  };

  EffectBank.matchRanked = function (name) {
    const key = s => String(s || '').toLowerCase().replace(/[\s_.-]/g, '');
    const base = String(name || '').split(/[\\/]/).pop();
    const stem = key(base.replace(/(?:\.acm)?\.[a-z0-9]+$/i, ''));
    if (!stem) return null;
    for (const id of Object.keys(this.events)) {
      const list = [id, ...this.events[id]];
      for (let rank = 0; rank < list.length; rank++) {
        if (!list[rank]) continue;
        if (key(list[rank]) === stem) return { id, rank };
      }
    }
    return null;
  };

  EffectBank.match = function (name) {
    return this.matchRanked(name)?.id;
  };

  EffectBank.prototype.resolve = function (id, action) {
    if (this.clips.has(id)) return id;
    const fallbacks = {
      step: ['stepAlt'],
      stepAlt: ['step'],
      bootStep: ['bootStepAlt', 'step'],
      bootStepAlt: ['bootStep', 'stepAlt', 'step'],
      lift: ['pickup'],
      lootOpen: ['pickup'],
      shutterClose: ['victory'],
      victory: ['shutterClose'],
      critical: [action === 'kick' ? 'kickImpact' : 'impact'],
      knockback: [action === 'kick' ? 'kickImpact' : 'impact']
    }[id] || [];
    for (const alt of fallbacks) if (this.clips.has(alt)) return alt;
  };

  // Priority-aware batch loader so dropping an entire Sounds Resource folder picks
  // the most authentic Fallout 2 file per slot (e.g., IB1P1XX1 over BUTIN1).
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
          if (b.duration > 5 || b.numberOfChannels > 2) continue;
          const channels = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
          const row = { id, rate: b.sampleRate, channels };
          if (!this.valid(row)) continue;
          let peak = 0;
          for (const ch of channels) for (const v of ch) peak = Math.max(peak, Math.abs(v));
          if (peak > .55) for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= .55 / peak;
          bestRank.set(id, rank);
          loaded.set(id, row);
          this.clips.set(id, row);
          this.buffers.delete(id);
        } catch (_) { /* Unsupported file does not replace existing sound. */ }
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

  // Upgraded Effects modal with one-click Folder import (webkitdirectory) + filename auto-matching.
  EffectBank.prototype.openEffects = function (sound, back) {
    const events = EffectBank.events;
    const options = Object.keys(events).map(id => '<option value="' + id + '"></option>').join('');
    show('Field menu', 'Sound effects',
      'Select unzipped Fallout 2 WAV folders (Interface, Humans, Radscorpion) with Match by filename to auto-assign cues at once. Files stay local in this browser.',
      [['Choose folder…', pickDir, 'gold'], ['Choose files.', pick], ['Preview.', preview], ['Restore defaults.', confirmReset], ['Back.', back]],
      '<label>Event<select id="fx-event"><option value="">Match by filename (Fallout 2 stems)</option>' + options + '</select></label>' +
      '<input id="fx-files" hidden type="file" accept=".wav,.ogg,.mp3,.flac,.m4a" multiple>' +
      '<input id="fx-dir" hidden type="file" webkitdirectory directory multiple>' +
      '<p id="fx-status" class="sub" role="status"></p>', 'effects', back);
    const input = $('#fx-files'), dirInput = $('#fx-dir'), select = $('#fx-event'), status = $('#fx-status');
    const buttons = $('.choices').children, bank = this;
    function refresh() {
      if (!select.isConnected) return;
      for (const option of select.options) {
        if (!option.value) continue;
        const [label, legacy] = events[option.value];
        option.textContent = label + ' · ' + (legacy || option.value) + (bank.clips.has(option.value) ? ' ✓' : '');
      }
      buttons[0].disabled = buttons[1].disabled = buttons[2].disabled = buttons[3].disabled = bank.busy;
      buttons[0].hidden = !!select.value;
      buttons[1].lastElementChild.textContent = select.value ? 'Choose file.' : 'Choose files.';
      status.textContent = bank.busy ? 'Reading sounds…' :
        (bank.message + ' ' + bank.clips.size + ' local / ' + Object.keys(events).length + ' events.' +
          (bank.saved ? '' : ' Session only.')).trim();
    }
    function pickDir() { dirInput.value = ''; dirInput.click(); }
    function pick() { input.multiple = !select.value; input.value = ''; input.click(); }
    function preview() {
      const id = select.value || bank.last || bank.clips.keys().next().value || 'punch';
      const local = bank.resolve(id) || (id === 'ui' && bank.resolve('buttonUp'));
      const msg = !sound.enabled ? 'Sound off. Press M to enable.' :
        id === 'buttonUp' && !local ? 'No separate release clip assigned.' :
        events[id][0] + (local ? ' · local.' : ' · built-in.');
      status.textContent = msg;
      sound.play(id, id === 'step' || id === 'bootStep' ? 'L' : undefined);
    }
    function confirmReset() {
      show('Sound effects', 'Restore defaults?', 'Remove all local sound assignments on this device? Your original files stay untouched.',
        [['Restore.', () => { bank.reset(); reopen(); }, 'gold'], ['Cancel.', reopen]], '', '', reopen);
    }
    function reopen() { bank.openEffects(sound, back); }
    this.refresh = refresh;
    select.onchange = refresh;
    select.onkeydown = e => { if (/^[1-5m]$/i.test(e.key)) e.stopPropagation(); };
    input.onchange = () => { if (input.files.length) bank.load(Array.from(input.files), select.value, sound.ctx); };
    dirInput.onchange = () => { if (dirInput.files.length) bank.load(Array.from(dirInput.files), '', sound.ctx); };
    buttons[2].onclick = preview; // Preview without triggering menu click SFX.
    refresh();
  };
})();

// === Zone-Aware Fallout 2 Music Bank (Yard / Pump House / Optional Combat) ===
class MusicBank16 {
  static zones = {
    yard: {
      label: 'Station yard',
      fallback: 'Gold Slouch (Redding)',
      aliases: [
        ['24redd', 'Gold Slouch (Redding)'],
        ['14redd', 'Gold Slouch (Redding)'],
        ['goldslouch', 'Gold Slouch (Redding)'],
        ['07desert', 'Desert Wind'],
        ['desertwind', 'Desert Wind'],
        ['18modoc', 'Dream Town (Modoc)'],
        ['dreamtown', 'Dream Town (Modoc)'],
        ['22vcity', 'All-Clear Signal (Vault City)'],
        ['allclearsignal', 'All-Clear Signal (Vault City)'],
        ['01hub', 'A Trader’s Life (NCR)'],
        ['atraderslife', 'A Trader’s Life (NCR)'],
        ['17arroyo', 'Beyond the Canyon (Arroyo)'],
        ['beyondthecanyon', 'Beyond the Canyon (Arroyo)'],
        ['23world', 'California Revisited'],
        ['21sf', 'Many Contrasts (San Francisco)'],
        ['yard', 'Station yard']
      ]
    },
    room: {
      label: 'Pump house',
      fallback: 'Uses yard track',
      aliases: [
        ['12junktn', 'Industrial Junk (Gecko)'],
        ['industrialjunk', 'Industrial Junk (Gecko)'],
        ['08vats', 'Vats of Goo'],
        ['vatsofgoo', 'Vats of Goo'],
        ['13carvrn', 'Underground Troubles'],
        ['13cavern', 'Underground Troubles'],
        ['undergroundtroubles', 'Underground Troubles'],
        ['10labone', 'City of Lost Angels'],
        ['cityoflostangels', 'City of Lost Angels'],
        ['14necro', 'City of the Dead'],
        ['16follow', 'Followers’ Credo'],
        ['metallicmonks', 'Metallic Monks'],
        ['vaultofthefuture', 'Vault of the Future'],
        ['room', 'Pump house'],
        ['pumphouse', 'Pump house']
      ]
    },
    combat: {
      label: 'Combat (optional)',
      fallback: 'Uses area track',
      aliases: [
        ['05raider', 'Khans of New California'],
        ['05raiders', 'Khans of New California'],
        ['khansofnewcalifornia', 'Khans of New California'],
        ['03wrldmp', 'Moribund World'],
        ['moribundworld', 'Moribund World'],
        ['19reno', 'Biggest Little City'],
        ['alarm1', 'Station Alarm'],
        ['alarm2', 'Station Alarm 2'],
        ['combat', 'Combat']
      ]
    }
  };

  static match(name) {
    const key = s => String(s || '').toLowerCase().replace(/[\s_.-]/g, '');
    const base = String(name || '').split(/[\\/]/).pop();
    const stem = key(base.replace(/(?:\.acm)?\.[a-z0-9]+$/i, ''));
    if (!stem) return null;
    for (const [zone, def] of Object.entries(this.zones)) {
      for (let rank = 0; rank < def.aliases.length; rank++) {
        const [alias, title] = def.aliases[rank];
        if (stem === alias || stem.startsWith(alias)) return { zone, title, rank };
      }
    }
    return null;
  }

  constructor() {
    this.tracks = new Map();  // zone -> { zone, title, data: ArrayBuffer }
    this.buffers = new Map(); // zone -> AudioBuffer
    this.busy = true;
    this.saved = false;
    this.message = '';
    this.activeZone = 'yard';
    this.current = null;      // { zone, src, gain, title }
    this.ready = this.restore();
  }

  async storage(rows) {
    if (!globalThis.indexedDB) throw new Error('Storage unavailable');
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('last-draw-music', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('tracks', { keyPath: 'zone' });
      req.onerror = req.onblocked = () => reject(new Error('Storage unavailable'));
      req.onsuccess = () => {
        const db = req.result;
        try {
          const tx = db.transaction('tracks', rows ? 'readwrite' : 'readonly');
          const store = tx.objectStore('tracks');
          const found = rows ? null : store.getAll();
          tx.oncomplete = () => resolve(found?.result || []);
          tx.onabort = () => reject(tx.error);
          if (rows?.length === 0) store.clear();
          if (rows) for (const row of rows) store.put(row);
        } catch (err) { reject(err); } finally { db.close(); }
      };
    });
  }

  async restore() {
    try {
      const rows = await this.storage();
      for (const row of rows) {
        if (Object.hasOwn(MusicBank16.zones, row.zone) && row.data instanceof ArrayBuffer && row.data.byteLength > 0) {
          this.tracks.set(row.zone, row);
        }
      }
      this.saved = true;
    } catch (_) {
      this.saved = false;
    } finally {
      this.busy = false;
      this.refresh?.();
    }
  }

  async load(files, targetZone, sound) {
    await this.ready;
    if (this.busy) return;
    this.busy = true;
    this.refresh?.();
    const candidates = [];
    for (const file of files) {
      if (!file.size || file.size > 20 * 1024 * 1024) continue;
      if (targetZone && Object.hasOwn(MusicBank16.zones, targetZone)) {
        const cleanTitle = file.name.replace(/\.[^.]+$/, '');
        candidates.push({ file, zone: targetZone, title: cleanTitle, rank: 0 });
      } else {
        const m = MusicBank16.match(file.name);
        if (m) candidates.push({ file, zone: m.zone, title: m.title, rank: m.rank });
      }
    }
    candidates.sort((a, b) => a.rank - b.rank);
    const assigned = new Map();
    try {
      for (const { file, zone, title } of candidates) {
        if (assigned.has(zone)) continue;
        try {
          const data = await file.arrayBuffer();
          // Verify browser can decode the track cleanly before saving.
          const probe = globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, 44100) : sound?.ctx;
          if (probe) await probe.decodeAudioData(data.slice(0));
          const row = { zone, title, data };
          this.tracks.set(zone, row);
          this.buffers.delete(zone);
          assigned.set(zone, row);
        } catch (_) { /* Skip undecodable file. */ }
      }
      this.message = assigned.size + ' track' + (assigned.size === 1 ? '' : 's') + ' assigned. ' + (files.length - assigned.size) + ' skipped.';
      if (assigned.size) {
        await this.storage([...this.tracks.values()]);
        this.saved = true;
        if (sound) this.syncZone(sound, this.activeZone, true);
      }
    } catch (_) {
      this.saved = false;
    } finally {
      this.busy = false;
      this.refresh?.();
      sound?.onTrackChange?.();
    }
  }

  async reset(sound) {
    await this.ready;
    if (this.busy) return;
    this.busy = true;
    this.tracks.clear();
    this.buffers.clear();
    this.stopCurrent(sound);
    this.refresh?.();
    try {
      await this.storage([]);
      this.message = 'Default Gold Slouch score restored.';
      this.saved = true;
    } catch (_) {
      this.saved = false;
      this.message = 'Reset for this session.';
    } finally {
      this.busy = false;
      this.refresh?.();
      if (sound) this.syncZone(sound, this.activeZone, true);
      sound?.onTrackChange?.();
    }
  }

  stopCurrent(sound) {
    if (!this.current) return;
    const prev = this.current;
    this.current = null;
    try {
      const t = sound?.ctx?.currentTime || 0;
      prev.gain.gain.cancelScheduledValues(t);
      prev.gain.gain.setTargetAtTime(0, t, .22);
      setTimeout(() => { try { prev.src.stop(); prev.src.disconnect(); } catch (_) {} }, 900);
    } catch (_) {}
  }

  activeLabel(sound) {
    if (this.current) return 'Playing · ' + this.current.title + ' (' + MusicBank16.zones[this.current.zone].label + ')';
    return null;
  }

  async syncZone(sound, zone, force = false) {
    this.activeZone = zone || 'yard';
    await this.ready;
    if (!sound?.ctx || !sound.enabled) return;
    // Choose exact zone track, falling back to yard custom track, or built-in Gold Slouch.
    const wantZone = this.tracks.has(this.activeZone) ? this.activeZone :
      (this.activeZone !== 'yard' && this.tracks.has('yard') ? 'yard' : null);

    if (!wantZone) {
      // Revert smoothly to built-in Gold Slouch track if a custom zone track was playing.
      if (this.current) this.stopCurrent(sound);
      if (sound._baseMusicGain) {
        const t = sound.ctx.currentTime;
        sound._baseMusicGain.gain.setTargetAtTime(.18, t, .35);
      }
      sound.onTrackChange?.();
      return;
    }
    if (!force && this.current?.zone === wantZone) return;
    const row = this.tracks.get(wantZone);
    if (!row) return;
    try {
      let buf = this.buffers.get(wantZone);
      if (!buf) {
        buf = await sound.ctx.decodeAudioData(row.data.slice(0));
        this.buffers.set(wantZone, buf);
      }
      if (!sound.ctx || !sound.enabled) return;
      const t = sound.ctx.currentTime;
      // Duck built-in Gold Slouch cleanly during custom zone playback.
      if (sound._baseMusicGain) sound._baseMusicGain.gain.setTargetAtTime(0, t, .3);
      if (this.current) this.stopCurrent(sound);
      const src = sound.ctx.createBufferSource();
      const gain = sound.ctx.createGain();
      src.buffer = buf;
      src.loop = true;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.setTargetAtTime(.2, t, .38);
      src.connect(gain).connect(sound.out);
      src.start(t);
      this.current = { zone: wantZone, src, gain, title: row.title };
      sound.music = true;
      sound.trackReady = true;
      sound.onTrackChange?.();
    } catch (_) { /* Keep existing score playing on decode error. */ }
  }

  openMusic(sound, back) {
    const zones = MusicBank16.zones;
    const options = Object.entries(zones).map(([k, v]) => '<option value="' + k + '"></option>').join('');
    show('Field menu', 'Fallout 2 music tracks',
      'Assign authentic Fallout 2 soundtrack files (MP3, OGG or WAV) to the Yard, Pump House, and Combat. Select a whole folder with Match by filename (24REDD, 07DESERT, 12JUNKTN, 08VATS, 05RAIDER…).',
      [['Choose folder…', pickDir, 'gold'], ['Choose files.', pick], ['Restore Gold Slouch.', confirmReset], ['Back.', back]],
      '<label>Zone<select id="mu-zone"><option value="">Match by Fallout 2 track name</option>' + options + '</select></label>' +
      '<input id="mu-files" hidden type="file" accept=".wav,.ogg,.mp3,.flac,.m4a" multiple>' +
      '<input id="mu-dir" hidden type="file" webkitdirectory directory multiple>' +
      '<p id="mu-status" class="sub" role="status"></p>', 'effects', back);
    const input = $('#mu-files'), dirInput = $('#mu-dir'), select = $('#mu-zone'), status = $('#mu-status');
    const buttons = $('.choices').children, bank = this;
    function refresh() {
      if (!select.isConnected) return;
      for (const option of select.options) {
        if (!option.value) continue;
        const def = zones[option.value], cur = bank.tracks.get(option.value);
        option.textContent = def.label + ' · ' + (cur ? cur.title + ' ✓' : def.fallback);
      }
      buttons[0].disabled = buttons[1].disabled = buttons[2].disabled = bank.busy;
      buttons[0].hidden = !!select.value;
      buttons[1].lastElementChild.textContent = select.value ? 'Choose file.' : 'Choose files.';
      status.textContent = bank.busy ? 'Reading tracks…' :
        (bank.message + ' ' + bank.tracks.size + ' custom / 3 zones.' + (bank.saved ? '' : ' Session only.')).trim();
    }
    function pickDir() { dirInput.value = ''; dirInput.click(); }
    function pick() { input.multiple = !select.value; input.value = ''; input.click(); }
    function confirmReset() {
      show('Music tracks', 'Restore default score?', 'Remove local music assignments and revert to built-in Gold Slouch (Redding)?',
        [['Restore.', () => { bank.reset(sound); reopen(); }, 'gold'], ['Cancel.', reopen]], '', '', reopen);
    }
    function reopen() { bank.openMusic(sound, back); }
    this.refresh = refresh;
    select.onchange = refresh;
    select.onkeydown = e => { if (/^[1-4m]$/i.test(e.key)) e.stopPropagation(); };
    input.onchange = () => { if (input.files.length) bank.load(Array.from(input.files), select.value, sound); };
    dirInput.onchange = () => { if (dirInput.files.length) bank.load(Array.from(dirInput.files), '', sound); };
    refresh();
  }
}

const musicBank16 = new MusicBank16();

function syncMusicZone16() {
  if (typeof audio === 'undefined') return;
  const zone = inBattle() ? 'combat' : state.room ? 'room' : 'yard';
  musicBank16.syncZone(audio, zone);
}
