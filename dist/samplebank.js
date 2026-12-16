'use strict';

// Only explicit, local file selections enter the bank. Keep the cue IDs in
// Soundscape so animation, mute, debounce and synth fallback share one path.
class EffectBank {
  // Label, optional legacy stem, then any shorthand aliases. See docs/audio-v9.md.
  static events = {
    ui:         ['Button press', 'IB1P1XX1', 'click'],
    buttonUp:   ['Button release', 'IB1LU1X1'],
    tick:       ['Switch', 'TOGGLE'],
    select:     ['Selection'],
    denied:     ['Action denied'],
    lift:       ['Lift item'],
    pickup:     ['Take item', 'IPICKUP1'],
    drop:       ['Put down item', 'IPUTDOWN'],
    step:       ['Left boot', '', 'step-left', 'footstep'],
    stepAlt:    ['Right boot', '', 'step-right'],
    engage:     ['Enter combat', 'ICIBOXX1'],
    turn:       ['Enemy turn', 'ICOMBAT1'],
    ready:      ['Your turn', 'ICOMBAT2'],
    punch:      ['Punch swing', 'HMXXXXAQ'],
    impact:     ['Punch hit', 'HMXXXXZQ', 'punch-impact'],
    kick:       ['Kick swing', 'HMXXXXAR'],
    kickImpact: ['Kick hit', 'HMXXXXZR'],
    critical:   ['Critical hit'],
    miss:       ['Miss'],
    dodge:      ['Dodge', 'HMXXXXAN'],
    recoil:     ['Front hit', 'HMXXXXAO', 'hit1'],
    brace:      ['Rear hit', 'HMXXXXAP', 'hit2', 'back-hit'],
    scuttle:    ['Scorpion walk', '', 'radscorpion-walk'],
    claw:       ['Scorpion claw'],
    sting:      ['Scorpion sting'],
    death:      ['Scorpion death'],
    victory:    ['Victory', 'ICIBCXX1'],
    defeat:     ['Player defeat'],
    talk:       ['Intercom'],
    power:      ['Power on'],
    pump:       ['Pump']
  };
  static match(name) {
    const key = s => s.toLowerCase().replace(/[\s_.-]/g, '');
    const stem = key(name.replace(/(?:\.acm)?\.[a-z0-9]+$/i, ''));
    if (!stem) return;
    return Object.keys(this.events).find(id =>
      [id, ...this.events[id]].some(alias => key(alias) === stem));
  }
  constructor() {
    this.clips = new Map();
    this.buffers = new Map();
    this.busy = true;
    this.message = '';
    this.ready = this.restore();
  }
  // A blocked database, quota error or opaque origin must never block play.
  // An empty array means "clear", undefined means "read".
  async storage(rows) {
    if (!globalThis.indexedDB) throw new Error('Storage unavailable');
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('last-draw-effects', 1);
      let expired = false;
      request.onupgradeneeded = () => request.result.createObjectStore('clips', {keyPath: 'id'});
      request.onerror = request.onblocked = () => { expired = true; reject(new Error('Storage unavailable')); };
      request.onsuccess = () => {
        const db = request.result;
        try {
          if (expired) return;
          const tx = db.transaction('clips', rows ? 'readwrite' : 'readonly');
          const store = tx.objectStore('clips');
          const found = rows ? null : store.getAll();
          tx.oncomplete = () => resolve(found?.result);
          tx.onabort = () => reject(tx.error);
          if (rows?.length === 0) store.clear();
          if (rows) for (const row of rows) store.put(row);
        } catch (err) {
          reject(err);
        } finally {
          db.close();
        }
      };
    });
  }
  async restore() {
    try {
      const rows = await this.storage();
      for (const row of rows) {
        if (Object.hasOwn(EffectBank.events, row.id) && this.valid(row)) this.clips.set(row.id, row);
      }
      this.saved = true;
    } catch (_) {
      this.saved = false;
    } finally {
      this.busy = false;
      this.refresh?.();
    }
  }
  // Decoded channel arrays are structured-cloneable. Restored cues need no
  // asynchronous decoding or audio device before the first user gesture.
  valid({rate, channels}) {
    return Number.isFinite(rate) && rate >= 8000 && rate <= 96000 &&
      Array.isArray(channels) && [1,2].includes(channels.length) &&
      channels.every(a => a instanceof Float32Array && a.length === channels[0].length &&
        a.length > 0 && a.length <= rate * 5 && a.every(Number.isFinite)) &&
      channels.some(a => a.some(n => Math.abs(n) > .0001));
  }
  async load(files, target, ctx) {
    await this.ready;
    if (this.busy) return;
    this.busy = true;
    this.refresh?.();
    const loaded = new Map();
    try {
      let decoder;
      for (const file of files) {
        const id = target || EffectBank.match(file.name);
        if (!Object.hasOwn(EffectBank.events, id) || loaded.has(id) || !file.size || file.size > 2 * 1024 * 1024) continue;
        try {
          // An offline context works even when the player has muted audio.
          decoder ??= globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, 44100) : ctx;
          const b = await decoder.decodeAudioData(await file.arrayBuffer());
          if (b.duration > 5 || b.numberOfChannels > 2) continue;
          const channels = Array.from({length:b.numberOfChannels}, (_,i) => b.getChannelData(i));
          const row = {id, rate:b.sampleRate, channels};
          if (!this.valid(row)) continue;
          // Keep stereo balance and the recording's dynamics. Only loud peaks
          // are attenuated to leave room for the other effects and score.
          let peak = 0;
          for (const channel of channels) for (const v of channel) peak = Math.max(peak, Math.abs(v));
          if (peak > .55) for (const channel of channels) {
            for (let i = 0; i < channel.length; i++) channel[i] *= .55 / peak;
          }
          loaded.set(id, row);
          this.clips.set(id, row);
          this.buffers.delete(id);
        } catch (_) { /* One unsupported clip cannot displace an existing sound. */ }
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
  }
  async reset() {
    await this.ready;
    if (this.busy) return;
    this.busy = true;
    this.clips.clear();
    this.buffers.clear();
    this.last = null;
    this.refresh?.();
    try {
      await this.storage([]);
      this.message = 'Built-in sounds restored.';
      this.saved = true;
    } catch (_) {
      this.saved = false;
      this.message = 'Reset here. Saved copies could not be cleared.';
    } finally {
      this.busy = false;
      this.refresh?.();
    }
  }
  resolve(id, action) {
    if (this.clips.has(id)) return id;
    const alternate = {
      step:'stepAlt', stepAlt:'step', lift:'pickup',
      critical:action === 'kick' ? 'kickImpact' : 'impact'
    }[id];
    if (this.clips.has(alternate)) return alternate;
  }
  play(sound, id, action) {
    if (!this.clips.size) return false;
    let played = false;
    const fire = (key, delay = 0) => {
      if (!key) return;
      const c = sound.ctx, clip = this.clips.get(key);
      let buffer = this.buffers.get(key);
      if (!buffer) {
        buffer = c.createBuffer(clip.channels.length, clip.channels[0].length, clip.rate);
        clip.channels.forEach((data,i) => buffer.getChannelData(i).set(data));
        this.buffers.set(key, buffer);
      }
      const src = c.createBufferSource();
      src.buffer = buffer;
      src.connect(sound.mix);
      src.start(c.currentTime + delay);
      played = true;
    };
    try {
      fire(this.resolve(id, action));
      // The menu emits a single activation after mouse or keyboard input.
      if (id === 'ui') fire(this.resolve('buttonUp'), played ? .065 : 0);
    } catch (_) { /* Leave Soundscape free to play its synthesized cue. */ }
    return played;
  }
  openEffects(sound, back) {
    const events = EffectBank.events;
    const options = Object.keys(events).map(id => '<option value="'+id+'"></option>').join('');
    show('Field menu', 'Sound effects',
      'Match filenames automatically or pick an event for a single clip. WAV, MP3 or OGG, up to 5 seconds and 2 MiB each. Files stay in this browser.',
      [['Choose files.', pick, 'gold'], ['Preview.', preview], ['Restore defaults.', confirmReset], ['Back.', back]],
      '<label>Event<select id="fx-event"><option value="">Match by filename</option>'+options+'</select></label>'+
      '<input id="fx-files" hidden type="file" accept=".wav,.ogg,.mp3,.flac,.m4a" multiple>'+
      '<p id="fx-status" class="sub" role="status"></p>', 'effects', back);
    const input = $('#fx-files'), select = $('#fx-event'), status = $('#fx-status');
    const buttons = $('.choices').children, bank = this;
    function refresh() {
      if (!select.isConnected) return;
      for (const option of select.options) {
        if (!option.value) continue;
        const [label, legacy] = events[option.value];
        option.textContent = label + ' · ' + (legacy || option.value) + (bank.clips.has(option.value) ? ' ✓' : '');
      }
      buttons[0].disabled = buttons[1].disabled = buttons[2].disabled = bank.busy;
      buttons[0].lastElementChild.textContent = select.value ? 'Choose file.' : 'Choose files.';
      status.textContent = bank.busy ? 'Reading sounds…' :
        (bank.message + ' ' + bank.clips.size + ' local / ' + Object.keys(events).length + ' events.' +
          (bank.saved ? '' : ' Session only.')).trim();
    }
    function pick() {
      input.multiple = !select.value;
      input.value = '';
      input.click();
    }
    function preview() {
      const id = select.value || bank.last || bank.clips.keys().next().value || 'punch';
      const local = bank.resolve(id) || (id === 'ui' && bank.resolve('buttonUp'));
      const msg = !sound.enabled ? 'Sound off. Press M to enable.' :
        id === 'buttonUp' && !local ? 'No separate release clip assigned.' :
        events[id][0] + (local ? ' · local.' : ' · built-in.');
      status.textContent = msg;
      sound.play(id, id === 'step' ? 'L' : undefined);
    }
    function confirmReset() {
      show('Sound effects', 'Restore defaults?', 'Remove all local sound assignments on this device? Your original files stay untouched.',
        [['Restore.', () => { bank.reset(); reopen(); },'gold'], ['Cancel.',reopen]], '', '', reopen);
    }
    function reopen() { bank.openEffects(sound,back); }
    this.refresh = refresh;
    select.onchange = refresh;
    select.onkeydown = e => { if (/^[1-4m]$/i.test(e.key)) e.stopPropagation(); };
    input.onchange = () => { if (input.files.length) bank.load(Array.from(input.files),select.value,sound.ctx); };
    buttons[1].onclick = preview; // Preview one cue without the generic menu click.
    refresh();
  }
}
