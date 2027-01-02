'use strict';
// === Build 37 Module 1 ===
// Attach listeners first. The normal load event also works in browsers where
// decode() rejects during navigation or while the graphics cache is under pressure.
// Keep in-flight decodes bounded so queued atlases never burn their timeout waiting
// behind thousands of world tiles or spike peak memory on standalone HTML startup.
const IMAGE_LOAD_CONCURRENCY=160;
const imageQueueHigh=[], imageQueueLow=[];
let imageQueueHighHead=0, imageQueueLowHead=0, imageLoadsActive=0, bootProgressHook=null;
function popImageQueue(){
  if(imageQueueHighHead<imageQueueHigh.length){
    const fn=imageQueueHigh[imageQueueHighHead];
    imageQueueHigh[imageQueueHighHead++]=null;
    if(imageQueueHighHead===imageQueueHigh.length){imageQueueHigh.length=0;imageQueueHighHead=0;}
    return fn;
  }
  if(imageQueueLowHead<imageQueueLow.length){
    const fn=imageQueueLow[imageQueueLowHead];
    imageQueueLow[imageQueueLowHead++]=null;
    if(imageQueueLowHead===imageQueueLow.length){imageQueueLow.length=0;imageQueueLowHead=0;}
    return fn;
  }
  return null;
}
function drainImageQueue(){
  while(imageLoadsActive<IMAGE_LOAD_CONCURRENCY){
    const next=popImageQueue();
    if(!next)break;
    imageLoadsActive++;
    next();
  }
}
function enqueueImageLoad(lowPriority,fn){
  return new Promise((resolve,reject)=>{
    const q=lowPriority?imageQueueLow:imageQueueHigh;
    q.push(()=>{
      fn().then(
        val=>{imageLoadsActive--;drainImageQueue();resolve(val)},
        err=>{imageLoadsActive--;drainImageQueue();reject(err)}
      );
    });
    drainImageQueue();
  });
}
async function loadImage(name,src,timeout=60000,opts){
  if(!src)throw new Error(name+' is missing');
  const embedded=src.startsWith('data:');
  const low=!!opts?.lowPriority;
  const keepSrc=name==='Station background'||name==='cistern.webp';
  function attempt(url,useBlob){
    return enqueueImageLoad(low,()=>new Promise((resolve,reject)=>{
      const img=new Image();
      let timer, objectUrl;
      function finish(reason){
        if(objectUrl)URL.revokeObjectURL(objectUrl);
        img.onload=img.onerror=null;
        clearTimeout(timer);
        if(reason){
          img.removeAttribute?.('src');
          reject(new Error(name+' '+reason));
        }else {
          combatPages.bind(name,img);
          bootProgressHook?.();
          resolve(img);
        }
      }
      img.onload=()=>finish(img.naturalWidth&&img.naturalHeight?'':'has no pixels');
      img.onerror=()=>finish('could not be read');
      timer=setTimeout(()=>finish('timed out'),timeout);
      if(useBlob && window.GATE_PLAY_PAGES && !keepSrc && Uint8Array.fromBase64 && url.startsWith('data:image/webp;base64,')){
        try{
          const bytes=Uint8Array.fromBase64(url.slice(url.indexOf(',')+1));
          objectUrl=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
        }catch(_){objectUrl=null;}
      }
      img.src=objectUrl||url;
    }));
  }
  try{return await attempt(src,true)}
  catch(error){
    if(embedded)return attempt(src,false);
    if(/^(blob:|file:)/i.test(src))return attempt(src,false);
    return attempt(src+(src.includes('?')?'&':'?')+'retry='+Date.now(),false);
  }
}
function startupProblem(e){
  const stage=document.querySelector('#loading');
  if(!stage||stage.hidden)return;
  stage.classList.add('problem');
  stage.querySelector('[role=status]').textContent='Could not enter Vault City. '+(e?.message||'Check your connection.');
  console.error(e);
}
function startupProgress(n,total){
  const stage=document.querySelector('#loading');
  if(!stage||stage.hidden||stage.classList.contains('problem'))return;
  stage.querySelector('[role=status]').textContent='Entering Vault City  ·  '+n+' / '+total;
  stage.querySelector('progress').value=n/total;
}



// === Build 37 Module 2 ===
// Music loaded via engine/music.js

// === Build 37 Module 3 ===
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
        a.length > 0 && a.length <= rate * 20 && a.every(Number.isFinite)) &&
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
        [['Restore.', () => { bank.reset(); reopen(); },'gold'], ['Cancel.',reopen]], '', 'system', reopen);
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



// === Build 37 Module 4 ===

// Reuse one instance. Only a player gesture can start audio.
class Soundscape {
  // A complete private bake uses only its existing recordings for effects.
  // An unbound event or a clip still decoding stays silent.
  get suppliedEffectsOnly() {
    return !!(window.LAST_DRAW_BAKED_SFX && window.LAST_DRAW_BAKED_EXTRAS32);
  }
  constructor() {
    this.enabled = false;
    this.trackReady = false;
    this.samples = new Map();
    this.bank = typeof EffectBank === 'function' ? new EffectBank() : null;
    this._visibility = () => this._sync();
  }
  openEffects(back) {
    if (this.bank) this.bank.openEffects(this, back);
    else back();
  }
  setEnabled(on) {
    if (!on && !this.enabled) return false;
    try {
      if (!this.ctx || this.ctx.state === 'closed') this._init();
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
  prepare() {
    const device = pendingAudioContext;
    pendingAudioContext = null;
    if (!device || device.state === 'closed') return;
    try {
      this._init(device);
      const url = window.LAST_DRAW_MUSIC;
      if (url?.startsWith('data:audio/mpeg;base64,') && Uint8Array.fromBase64) {
        this.scoreBytes = {url, bytes:Uint8Array.fromBase64(url.slice(url.indexOf(',')+1)).buffer};
      }
    } catch {
      this._close();
    }
  }
  _init(device) {
    const AC = window.AudioContext || window.webkitAudioContext;
    const c = this.ctx = device || new AC();
    this.mix = c.createGain();
    this.mix.gain.value = .88;
    this.out = c.createGain();
    this.out.gain.value = 0;
    // Keep crossfades and late track decodes behind one dialogue gate.
    this.score = c.createGain();
    this.score.gain.value = this.inConversation ? 0 : 1;
    this.score.connect(this.out);
    this.mix.connect(this.out).connect(c.destination);
    this.dry = c.createGain();
    this.dry.gain.value = .94;
    this.dry.connect(this.out);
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
    this._releasePreview();
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = this.noise = this.mix = this.dry = this.score = this.out = null;
    this._scuttleSrc = null;
    this.music = this.trackReady = this.triedMusic = false;
  }
  silenceScore(active) {
    this.inConversation = active;
    if (!this.score) return;
    const gain = this.score.gain, t = this.ctx.currentTime;
    gain.cancelScheduledValues(t);
    gain.setValueAtTime(active ? 0 : gain.value, t);
    if (!active) gain.linearRampToValueAtTime(1, t + .25);
  }
  _releasePreview() {
    const track = this.previewTrack;
    if (!track) return;
    this.previewTrack = null;
    track.onerror = null;
    track.pause();
    URL.revokeObjectURL(track.src);
    track.removeAttribute('src');
    track.load();
  }
  _playPreview(track) {
    track.play().catch(err => {
      if (track !== this.previewTrack || err.name === 'AbortError' && track.paused) return;
      this._releasePreview();
      this.music = this.trackReady = false;
      this.onTrackChange?.();
    });
  }
  _streamPreview(c, bytes) {
    // Large decoded PCM buffers arrive on the renderer thread all at
    // once. Let the browser stream the existing embedded recording in
    // district previews. Keep the score bus, dialogue gate and zone mix.
    const track = this.previewTrack = new Audio();
    const source = c.createMediaElementSource(track), level = c.createGain();
    level.gain.value = .18;
    source.connect(level).connect(this.score);
    this._baseMusicGain = level;
    track.loop = true;
    track.onplaying = () => {
      if (track !== this.previewTrack) return;
      this.trackReady = true;
      this.onTrackChange?.();
    };
    track.onerror = () => {
      this._releasePreview();
      this.music = this.trackReady = false;
      this.onTrackChange?.();
    };
    track.src = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
    if (this.enabled && !document.hidden) this._playPreview(track);
  }
  async _startMusic(url) {
    // Private builds supply either a local file or an embedded data URI.
    // Keep the score dry, bypassing the concrete reflections on the effects bus.
    const c = this.ctx;
    this.music = true;
    try {
      // Parsing a multi-megabyte data URL in fetch can block the first
      // gesture. Decode the exact embedded bytes directly where supported.
      let bytes;
      if(this.scoreBytes?.url===url){
        bytes=this.scoreBytes.bytes;
        this.scoreBytes=null;
      }else if(url.startsWith('data:audio/mpeg;base64,') && Uint8Array.fromBase64){
        bytes=Uint8Array.fromBase64(url.slice(url.indexOf(',')+1)).buffer;
      }else{
        const response=await fetch(url);
        if(!response.ok)throw new Error('Soundtrack unavailable');
        bytes=await response.arrayBuffer();
      }
      if (this.ctx !== c) return;
      if (window.mapperSession?.map?.streetBounds && url.startsWith('data:audio/mpeg;base64,') &&
          c.createMediaElementSource && typeof Audio === 'function') {
        this._streamPreview(c, bytes);
        return;
      }
      const buffer = await c.decodeAudioData(bytes);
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
      level.gain.value = .18; this._baseMusicGain = level;
      track.connect(level).connect(this.score);
      track.start();
      this.trackReady = true;
    } catch (_) {
      // Missing or unsupported audio leaves the procedural score intact.
      if (this.ctx === c) {
        this._releasePreview();
        this.music = false;
      }
    } finally {
      this.onTrackChange?.();
    }
  }
  _sync() {
    const c = this.ctx, live = this.enabled && !document.hidden;
    clearTimeout(this.off);
    this.out.gain.setTargetAtTime(live ? 1 : 0, c.currentTime, .015);
    if (live) {
      c.resume?.()?.catch(() => {});
      if (this.previewTrack?.paused) this._playPreview(this.previewTrack);
      if (window.LAST_DRAW_MUSIC && !this.triedMusic) {
        this.triedMusic = true;
        this._startMusic(window.LAST_DRAW_MUSIC);
      }
      if (typeof syncMusicZone16 === "function") syncMusicZone16();
      if (typeof loadBakedSfx25 === "function") loadBakedSfx25();
      if (typeof Ambient21 === "object") Ambient21.sync();
      if (!this.next) {
        const remaining = (this.gustAt - c.currentTime) * 1000;
        if (remaining > 0) this.next = setTimeout(() => this._yard(), remaining);
        else this._yard();
      }
    } else {
      this.previewTrack?.pause();
      clearTimeout(this.next);
      this.next = null;
      this.off = setTimeout(() => {
        // Suspended audio time preserves the playhead across mute and tab changes.
        if (this.ctx===c && (!this.enabled || document.hidden)) c.suspend?.()?.catch(() => {});
      }, 100);
    }
  }
  // A single shared stereo noise buffer feeds all filtered transients.
  _voice(hz, level, len, wait = 0, end = hz, kind = 'sine', attack = .004, bus = this.mix) {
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
    timbre.connect(amp).connect(bus);
    if (noise) src.start(t, Math.random() * 2.9);
    else src.start(t);
    src.stop(t + len + .01);
  }
  _yard() {
    // Wind gusts and intermittent resonance in the empty pipes (suppressed indoors or when official windAmb loops).
    const v = this._voice.bind(this), r = Math.random();
    const indoor = !!(typeof state === 'object' && (state?.room || window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.indoor));
    const hasOfficialWind = !!(typeof Ambient21 === 'object' && Ambient21.mode?.() === 'yard' && this.bank?.clips?.has('windAmb'));
    if (!indoor && !hasOfficialWind && !this.suppliedEffectsOnly) {
      v(225 + 145*r, .077, 11, 0, 515 - 170*r, .66, 3.4);
      v(1600, .016 + .013*r, 9, .35, 820, .93, 2.6);
      if (r < .47) v(106, .056, 6.5, 1.1, 94, 4.5, 1.4);
    }
    if (!this.music && --this.motif <= 0) {
      this.motif = 4 + Math.floor(Math.random()*4);
      const n = [146.83, 164.81, 174.61, 220, 261.63][Math.floor(Math.random()*5)];
      v(73.42, .017, 9.8, 0, 73.2, 'sine', 1.8, this.score);
      v(n, .012, 7.6, .75, n * .994, 'triangle', .72, this.score);
      v(n*2.002, .0047, 5.3, .8, n*2, 'sine', .12, this.score);
      v(r < .5 ? 110 : 196, .01, 6.4, 2.75, r < .5 ? 109.4 : 196.3, 'sine', .68, this.score);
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
      const out = new Float32Array(end);
      let seed = id === 'stepAlt' ? 0xa3bbd35 : 0x52a7bf;
      for (const [at, len, from, to, level, rise, width] of layers) {
        const offset = frames(at), n = frames(len), attack = frames(rise);
        const ring = width === 'plate';
        const decay = Math.exp((ring ? -3.65 : -6.9) / (n - attack)), slide = Math.exp(-10 / n);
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
            hz = width === 'motor' || ring ? hz + (to-from)/n : to + (hz - to) * slide;
            sample = Math.sin(phase);
          }
          out[offset+i] += sample * level * envelope * Math.min(1, (n-1-i)/(ring ? 128 : 32));
        }
      }
      // Keep the leading timing intact. Where the whole tail falls below
      // -60 dBFS, keep another 64 samples and ease it down to zero.
      let last = end - 1;
      while (last > 0 && Math.abs(out[last]) < .001) last--;
      const count = Math.min(end, last + 65);
      const clip = this.ctx.createBuffer(1, count, rate), pcm = clip.getChannelData(0);
      for (let i = 0; i < count-1; i++) {
        const fade = count === end || i <= last ? 1 : (count-1-i)/64;
        pcm[i] = .68 * Math.tanh(1.45 * out[i]) * fade;
      }
      this.samples.set(id, clip);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = this.samples.get(id);
    source.playbackRate.value = pitch;
    source.connect(this.mix);
    source.start();
  }
  // Layers: offset ms, duration ms, start Hz, end Hz, level, attack ms,
  // optional noise bandwidth, 'motor' glide or slowly decaying 'plate' mode.
  static _boot(side) {
    // Heel, toe, loose buckle, then the servo takes the weight off the tread.
    const toe = side ? 39 : 27, buckle = side ? 59 : 78;
    return [
      [0,49,2960,1530,.12,.6,.69], [1,206,535,128,.168,4,.51],
      [2,223,side?138:165,side?58:62,.238,3],
      [5,154,side?292:322,158,.072,4], [8,211,771,762,.062,.8,'plate'],
      [7,194,1342,1330,.039,.8,'plate'], [9,101,2353,2344,.023,.6,'plate'],
      [toe+5,143,side?466:459,454,.049,3,'plate'],
      [toe,152,316,112,.141,2], [toe+4,155,2090,684,.098,9,.94],
      [toe+9,139,side?414:373,169,.097,3,.39],
      [buckle,46,2660,1720,.089,.6,.61], [buckle+2,132,1124,1114,.031,.5],
      [buckle+19,51,side?2020:1710,762,.065,1,.45],
      [83,145,side?616:563,side?550:640,.016,57,'motor'],
      [81,139,side?1280:1132,side?1100:1270,.048,59,.094],
      [110,117,2770,1900,.039,31,.78]
    ];
  }
  static cues = {
    pistol18:[[0,80,4410,386,.57,.25,.98],[0,189,221,48,.46,.3],[6,138,1107,145,.3,2,.94],[71,350,832,193,.125,7,.99],[183,385,754,380,.056,24,.97]],
    reload18:[[0,60,920,435,.22,1,.61],[132,101,387,152,.18,1],[198,73,2923,946,.21,1,.9],[242,81,1189,631,.17,1,.48]],
    draw18:[[0,186,545,1641,.10,24,.87],[153,39,1919,704,.15,1,.78],[191,64,583,351,.10,1]],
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
      [3,76,998,967,.05,.9,'plate'], [24,128,241,726,.139,55,.43],
      [12,157,325,1250,.232,83,.67], [49,116,1070,3050,.111,58,.92],
      [9,104,415,823,.036,40,'motor']
    ],
    kick: [
      [0,131,275,86,.15,4], [0,113,715,278,.157,8,.93],
      [5,87,2160,970,.082,4,.62], [25,143,771,754,.053,2,'plate'],
      [31,203,146,635,.273,115,.77], [70,160,595,1680,.179,96,.87],
      [45,179,117,437,.111,88,.39],
      [117,112,1870,2960,.078,50,.7], [17,157,320,791,.053,68,'motor']
    ],
    claw: [
      [0,39,2860,1760,.116,.5,.72], [17,36,1940,980,.143,.5,.79],
      [22,59,843,379,.093,.8], [31,52,2170,903,.126,.5,.49],
      [24,116,984,3670,.184,57,.36], [43,88,535,1890,.151,48,.78],
      [47,82,309,860,.106,30,.55]
    ],
    sting: [
      [0,72,449,896,.114,6,.29], [29,115,895,2940,.129,54,.19],
      [55,127,1264,3740,.158,76,.63], [91,92,2230,3510,.082,40,.85],
      [3,28,1420,990,.099,.5,.35], [24,22,1680,1170,.081,.5,.26],
      [42,46,1860,1075,.087,1,.31], [57,102,372,1370,.137,45,.21]
    ],
    // Split the initial crack, body resonance and scatter in time.
    impact: [
      [0,54,2940,1310,.236,.5,.89], [2,113,1170,311,.31,1,.83],
      [4,223,187,67,.402,2], [11,157,348,122,.156,3,.4],
      [5,134,432,178,.119,2], [28,150,310,121,.109,2,.51],
      [34,64,1930,973,.115,1,.89], [61,97,897,360,.08,2,.72],
      [6,135,811,791,.056,1,'plate'], [92,121,1790,805,.099,11,.15],
      [133,142,1217,522,.084,12,.19]
    ],
    kickImpact: [
      [0,63,2850,980,.262,.5,.77], [2,126,809,217,.351,1,.87],
      [3,269,184,52,.447,2], [11,122,519,172,.149,2,.45],
      [4,172,316,143,.121,2], [31,174,254,84,.094,3,.41],
      [16,146,338,133,.101,2], [42,72,2106,708,.149,2,.81],
      [80,59,1710,842,.09,.8,.66], [96,145,1380,721,.105,9,.17],
      [8,189,569,551,.063,.8,'plate'], [146,143,901,448,.085,13,.18]
    ],
    critical: [
      [0,73,3630,1410,.32,.4,.81], [1,122,1010,424,.36,.8,.86],
      [2,302,204,50,.46,2], [7,136,423,92,.191,1],
      [27,86,2590,828,.259,.6,.92], [31,158,710,177,.234,2,.8],
      [67,77,2030,841,.165,1,.73], [92,163,443,156,.138,4,.58],
      [126,101,1390,567,.09,2,.61]
    ],
    miss: [
      [0,154,1360,332,.162,12,.62], [2,136,3260,567,.077,9,.87],
      [8,201,385,105,.174,15,.58], [22,153,864,285,.043,47,'motor'],
      [70,107,2490,870,.088,8,.86]
    ],
    // Three mutually exclusive responses to an incoming strike. A dodge
    // passes through air, a brace skims the casing, recoil shifts the boot.
    dodge: [
      [0,128,2350,658,.143,12,.75], [3,138,708,195,.142,18,.38],
      [12,139,474,807,.039,42,'motor'], [66,114,2860,1164,.104,19,.82],
      [78,147,1290,338,.124,23,.79], [101,137,373,108,.128,8,.47],
      [114,117,852,790,.036,2], [135,76,1710,800,.068,1,.57]
    ],
    brace: [
      [0,63,3400,1450,.213,.6,.86], [1,91,927,390,.169,1,.79],
      [1,254,804,798,.116,.5,'plate'], [2,211,1347,1330,.095,.6,'plate'],
      [3,115,2396,2382,.056,.4,'plate'], [5,97,302,145,.117,2],
      [8,142,2380,2371,.038,.6,'plate'],
      [14,154,2885,957,.163,18,.38], [28,115,1718,751,.111,15,.59],
      [61,68,2037,1332,.104,1,.61], [62,132,1127,1093,.052,.7]
    ],
    recoil: [
      [0,61,3550,1390,.228,.5,.81], [1,129,903,278,.246,1,.78],
      [2,263,219,69,.371,2], [3,317,800,771,.091,.6,'plate'],
      [4,194,1330,1319,.053,.5,'plate'], [4,123,2374,2365,.04,.6],
      [19,244,364,345,.076,1,'plate'],
      [6,159,442,148,.129,2], [41,131,1498,495,.196,1,.89],
      [44,185,368,96,.166,3], [71,172,960,512,.038,21,'motor'],
      [112,169,461,135,.116,4,.71], [115,196,149,58,.141,4],
      [134,89,2150,953,.112,6,.8]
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
    const fastShotCue = id === 'pistol18' || id === 'smgBurst' || id === 'pistol223Fire' || id === 'rifleFire' ||
      id === 'shotgunFire' || id === 'shotgunBurst' || id === 'plasmaFire' || id === 'laserFire' || id === 'laserPistolFire' ||
      id === 'bulletHit' || id === 'pistol223Hit' || id === 'rifleHit' || id === 'shotgunHit' || id === 'plasmaHit' || id === 'laserHit';
    if (now - this.last[id] < (id === 'scuttle' ? .58 : id === 'step' ? .14 : id === 'tick' ? .055 : fastShotCue ? .038 : .075)) return;
    this.last[id] = now;
    // Apply debounce before alternating sides. A suppressed step never
    // advances the cadence, and every combat result still plays just once.
    if (id === 'step') {
      const right = action === 'R' || (action !== 'L' && this.otherFoot);
      if (right) id = 'stepAlt';
      this.otherFoot = !right;
    } else if (id === 'impact' && action === 'kick') id = 'kickImpact';
    if (this.bank?.play(this, id, action)) return;
    if (Object.hasOwn(Soundscape.cues, id)) {
      // Slight variation for repeat actions. Keep panel sounds and cadences in tune.
      const fixed = ['ui', 'tick', 'turn', 'ready', 'engage', 'victory', 'defeat'].includes(id);
      // Longer sweeps sit lower. The sharper sting shifts the same reaction
      // slightly higher than a claw hit without layering a second contact.
      let offset = 0;
      if (action === 'kick' && (id === 'miss' || id === 'critical')) offset = -.085;
      if (id === 'dodge' || id === 'brace' || id === 'recoil') {
        offset = action === 'sting' ? .047 : action === 'claw' ? -.047 : 0;
      }
      this._oneShot(id, fixed ? 1 : .96 + .08 * Math.random() + offset);
      return;
    }
    const v = this._voice.bind(this), k = .92 + Math.random() * .16;
    if (this.suppliedEffectsOnly && id !== 'end') return;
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



// === Build 37 Module 5 ===
// 0–2 come from the first row of remasters, 3–5 from the second.
// The station's own tag is stamped directly in the interface.
// One owner for the inventory and its exit transition. No delayed combat callbacks.
// Exploration actions own their clock until the last recovery key.
// Keep the route, combat checkpoint and equipped hand independent of the prop.
let motion20=null;
function syncDose20(){
 const t=targets.dose,hidden=!!(state.story?.workStreet||state.room||state.tookDose||window.ACTIVE_ZONE_ID!=='processingGate');
 $('#dose20').hidden=hidden;
 t.marker.hidden=hidden;
 t.marker.style.display=hidden?'none':'';
}
function collect20(){
 if(state.tookDose)return;
 state.tookDose=true;
 state.bag.shot=(state.bag.shot||0)+1;
 syncDose20();hint('');audio.play('pickup');
 update('Picked up a Stimpak.');
}
function interact20(id,commit){
 if(motion20||state.room||inBattle()||state.ending||modal.open||!ready||gate18)return;
 const pickup=id==='dose',t=targets[id];
 const nearTarget=player.cell===t.cell||t.cell.near.includes(player.cell);
 if(pickup){
  if(state.tookDose||!nearTarget)return;
 }else{
  if(!nearTarget)return;
 }
 maleMotion.interrupt();
 const view=toward(t.x-player.x,t.y-player.y);
 player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
 closeYardMenu16();clearTimeout(yardHold16);swipe=null;
 field.classList.remove('shift-peek');shiftPeek16=false;clearSight();hint('');
 const armed=maleMotion.held();
 motion20={id,owner:state,commit,contact:false,clock:0,...reach20(id),frames:pickup?9:11,
  first:pickup?400:409,at:pickup?4:5,weapon:armed,lead:maleMotion.duration(armed)/1000,pose:armed?305:pickup?400:409};
 previous=performance.now();
 step20(0);
 syncAttackMode();renderScene16();
}
function yardAction20(id){
 if(tryFieldSkill(id))return;
 if(!state.room){
  if(id==='dose')return state.tookDose?collect20():interact20(id,collect20);
  // When a method has to be chosen, play the reach for that choice.
  if(id==='pump'&&state.key&&!state.primed){
   player.dir=-1;player.row=0;
   return interact(id);
  }
  if(id==='pump'||id==='console'||id==='cache')return interact20(id,()=>interact(id));
 }
 interact(id);
}
function wheel20(commit){
 if(state.room||player.cell!==targets.pump.cell)return commit();
 hide();interact20('pump',commit);
}
// Live municipal props have no standalone mapperSession. Keep the same
// body, six headings, holster, contact key and recovery clock as the yard.
function reachFixture2274(item,commit){
 const m=SERVANTS_ZONES[ACTIVE_ZONE_ID]?.mapper,owner=state,cell=player.cell;
 const valid=()=>state===owner&&m===SERVANTS_ZONES[ACTIVE_ZONE_ID]?.mapper&&player.cell===cell&&
   !modal.open&&!state.ending&&!state.story.imprisoned&&!inBattle()&&!m.hidden(item)&&m.closeTo(item,player);
 if(!valid()||motion20||gate18||player.moving)return;
 const at=item.goal;
 const view=toward(at.x-player.x,at.y-player.y);
 player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
 const female=femaleClaimant(state.profile)&&state.armor!=='power';
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||
    (female?!window.castMotion?.surveyClock?.():!art.interactions?.[playerSkin()]))return commit();
 playMotion37(item.reach||'use',()=>{if(valid())commit()},null,{fixture:true});
}
function playMotion37(kind,commit,present=null,opts={}){
 if(motion20||gate18||!ready)return false;
 maleMotion.interrupt();
 const pickup=kind==='pickup';
 closeYardMenu16();clearTimeout(yardHold16);swipe=null;
 field.classList.remove('shift-peek');shiftPeek16=false;clearSight();hint('');
 const armed=maleMotion.held();
 motion20={id:kind,owner:state,commit,present,contact:false,clock:0,dx:0,dy:0,step:0,
  allowBattle:!!opts.allowBattle,allowRoom:!!opts.allowRoom,fixture:!!opts.fixture,
  frames:pickup?9:11,first:pickup?400:409,at:pickup?4:5,
  weapon:armed,lead:maleMotion.duration(armed)/1000,pose:armed?305:pickup?400:409};
 previous=performance.now();
 step20(0);
 syncAttackMode();renderScene16();
 return true;
}
function step20(dt){
 const m=motion20;
 if(m.owner!==state||(!m.allowBattle&&inBattle())||(!m.allowRoom&&state.room)){motion20=null;return}
 if(m.verticalStep)return m.verticalStep(dt);
 m.clock+=dt;
 const elapsed=m.clock-m.step;
 if(elapsed<0)return stride20(m,m.clock/m.step);
 m.offset=1;
 if(m.lead&&!m.stowed){m.stowed=true;audio.play('holster18')}
 const t=elapsed-m.lead;
 if(t<0){m.pose=maleMotion.equip(m.weapon,Math.max(0,Math.round(m.lead/.08)-1-Math.floor(elapsed/.08)));return}
 const frame=Math.floor(t*11+1e-7);
 if(frame<m.frames){
  m.pose=m.first+frame;
  if(!m.contact&&frame>=m.at){
   m.contact=true;
   m.commit();
  }
  return;
 }
 if(!m.contact){m.contact=true;m.commit();}
 const tail=t-m.frames/11;
 if(tail<m.lead&&m.lead){
  if(!m.drawing){m.drawing=true;audio.play('draw18')}
  m.pose=maleMotion.equip(m.weapon,Math.max(0,Math.floor(tail/.08)));return;
 }
 if(tail<m.lead+m.step)return stride20(m,1-(tail-m.lead)/m.step);
 motion20=null;syncAttackMode();renderScene16();
 if(m.present)m.present();
}
// Servants of the Gate anchors already stand flush with each prop — never teleport to legacy Pump Station coordinates.
function reach20(id){
 return {dx:0,dy:0,step:0};
}
function stride20(m,u){
 m.offset=limit(u,0,1);
 const phase=m.offset*Math.min(.999,m.step/.64),i=Math.floor(phase*8);
 m.pose=m.lead?maleMotion.walk(m.weapon,i):1+(playerSkin()==='T51b'?i:Math.floor(phase*16));
}
function footing20(x,y){
 const m=motion20;
 return m?[x+m.dx*m.offset,y+m.dy*m.offset]:[x,y];
}
function drawHands20(g,skin,row,pose,x,y,h){
 const s=h/310,cell=skin==='T51b'?312:294;
 g.drawImage(art.interactions[skin],(pose-400)*300,row*cell,300,cell,x-200*s,y-348*s,400*s,cell*s/0.75);
}

let pack18=null,gate18=null;
function firearm18(){return !!goods[handAction(state)]?.weapon?.capacity}
function armed18(){return !!goods[handAction(state)]?.weapon}
function startPack18(){
 return pack18={owner:state,ac:state.ac+(state.combat.guard||0),armed:maleMotion.held(),history:state.history.length};
}
function cancel18(){pack18?.cancel?.();pack18=null;gate18=null;motion20=null;maleMotion.reset()}
function finishPack18(entry,after){
 if(entry!==pack18||entry.owner!==state)return;
 pack18=null;
 if(state.history.length!==entry.history)latest16();
 transition18(entry.ac,entry.armed,true,after);
}
function transition18(from,was,close,after){
 const to=state.ac+(state.combat.guard||0),next=maleMotion.held(),gear=next===was?0:next?1:-1;
 const out=gear?maleMotion.duration(was):0;
 swipe=null;
 if(from!==to||gear){
  gate18={owner:state,from,value:from,to,elapsed:0,last:performance.now(),gear,after,was,next,out,duration:out+maleMotion.duration(next)};
  if(gear)audio.play(was?'holster18':'draw18');
 }
 if(close)hide();
 // The first change can paint with the newly uncovered field.
 if(gate18&&from!==to)gate18.value+=Math.sign(to-from);
 renderVitals();renderSlot();positionFoe();if(!close)renderScene16();
 if(!gate18&&typeof after==='function')after();
}
function roll18(ms){
 const g=gate18;
 if(g.owner!==state){cancel18();return}
 if(!document.hidden&&g.last!==null)g.elapsed+=limit(ms-g.last,0,80);
 g.last=ms;
 if(document.hidden)return;
 if(g.gear&&g.out&&g.next&&!g.redrawn&&g.elapsed>=g.out){g.redrawn=true;audio.play('draw18')}
 if(g.value!==g.to&&g.elapsed>=(Math.abs(g.value-g.from)+1)*16){
  g.value+=Math.sign(g.to-g.value);
  const meter=$('#ac'),digits=String(g.value).padStart(3,'0');
  let changed=false;
  for(let i=0;i<3;i++)if(meter.children[i].textContent!==digits[i]){meter.children[i].textContent=digits[i];changed=true;}
  meter.setAttribute('aria-label','Armor class '+g.value);
  meterPrev16.ac=digits;
  if(changed)audio.play('reel');
 }
 if(g.value===g.to&&(!g.gear||g.elapsed>=g.duration)){
  gate18=null;syncAttackMode();if(g.gear)renderScene16();
  if(typeof g.after==='function')g.after();
  }else if(g.gear){
  const sample=window.actorTakes?.gearFrame(g)??Math.floor(g.elapsed/80);
  if(sample!==g.drawn){g.drawn=sample;renderScene16()}
 }
}
for(const evt of ['keydown','keyup','pointerdown','pointerup','click','dblclick','contextmenu','wheel']){
 window.addEventListener(evt,e=>{
  if(!gate18&&(!motion20||modal?.open)&&!maleMotion.demo)return;
  if(evt==='keydown'&&e.key==='Escape'&&motion20?.fixture){
   motion20=null;hide();syncAttackMode();renderScene16();
  }
  if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();
 },{capture:true,passive:false});
}
function pause18(){
 pack18?.cancel?.();swipe=null;
 if(gate18&&document.hidden)gate18.last=null;
}
window.addEventListener('blur',pause18);
document.addEventListener('visibilitychange',pause18);
// A bag is still a count per prototype. Copy zero uses the original save
// fields. Additional magazines and hand indices are local to that owner.
// Never keep a reference to an actor in a transferred magazine.
function weaponState(id=handAction(state),slot){
 const w=goods[id]?.weapon;
 if(!w)return null;
 if(!state.loadVersion&&state.hands)migrateLoads2274(state);
 const i=loadIndex2274(state,id,slot);
 if(i===0&&id==='pistol')return state;
 const list=i?((state.extraLoads??={})[id]??=[]):(state.weapons??={});
 if(i)while(list.length<i)list.push(emptyLoad2274(id));
 const mag=list[i?i-1:id]??=emptyLoad2274(id);
 if(w.chargeCapacity)mag.ammoType??=w.ammo[0];
 return mag;
}
// Devices travel through the same copy slots as magazines. Old saves
// have no charge record, so an untouched device starts at capacity.
function emptyLoad2274(id){
 if(goods[id].deviceCharges)return {charges:goods[id].deviceCharges};
 return {rounds:0,ammoType:goods[id].weapon.ammo?.[0],gunMode:0};
}
function loadIndex2274(s,id,slot){
 if(typeof slot==='object'&&slot)return slot.copy;
 const h=slot??(s.hands?.[s.active]===id?s.active:s.hands?.indexOf(id));
 if(h>=0&&s.hands?.[h]===id)return s.handLoad?.[h]??Number(h===1&&s.hands[0]===id);
 return freeLoads2274(s,id)[0]??0;
}
function freeLoads2274(s,id){
 const held=(s.hands||[]).map((h,i)=>h===id?loadIndex2274(s,id,i):-1);
 return Array.from({length:s.bag?.[id]||0},(_,i)=>i).filter(i=>!held.includes(i));
}
function readLoad2274(s,id,i=0){
 const m=i?s.extraLoads?.[id]?.[i-1]:id==='pistol'&&s.hands?s:s.weapons?.[id];
 const load=emptyLoad2274(id);
 if(goods[id].deviceCharges)return m?{...m}:load;
 if(m){
  load.rounds=m.rounds??0;
  load.ammoType=m.ammoType??load.ammoType;
  load.gunMode=m.gunMode??0;
  if(m.attachment)load.attachment=true;
 }
 if(!i&&!s.loadVersion&&s.story?.weaponMods?.[id])load.attachment=true;
 return load;
}
function writeLoads2274(s,id,loads){
 const first=loads[0];
 if(id==='pistol'&&s.hands){
  Object.assign(s,first||emptyLoad2274(id));
  if(!first?.attachment)delete s.attachment;
 }else if(first)(s.weapons??={})[id]=first;
 else if(s.weapons)delete s.weapons[id];
 if(loads.length>1)(s.extraLoads??={})[id]=loads.slice(1);
 else if(s.extraLoads)delete s.extraLoads[id];
}
function useDevice2274(id,slot){
 const s=state,i=loadIndex2274(s,id,slot);
 if(!Number.isSafeInteger(i)||i<0||!(i<s.bag[id]))return null;
 const m=readLoad2274(s,id,i);
 if(m.nextDrain)delete m.nextDrain;
 else{
  if(!(m.charges>0))return null;
  m.charges--;
  if(id==='geigerCounter')m.nextDrain=gameTicks2274(s)+3000;
 }
 const loads=Array.from({length:s.bag[id]},(_,j)=>j===i?m:readLoad2274(s,id,j));
 writeLoads2274(s,id,loads);
 return m;
}
// item.cc miscItemTrickleEventProcess. Consume elapsed periods even on
// a large time jump. The last charge lasts until the following tick.
function tickGeiger2274(s,now){
 let depleted=false;
 const drain=m=>{
  if(!m?.nextDrain||m.nextDrain>now)return;
  const due=1+Math.floor((now-m.nextDrain)/3000);
  if(due>m.charges){delete m.nextDrain;depleted=true;}
  else m.nextDrain+=due*3000;
  m.charges=Math.max(0,m.charges-due);
  if(m.charges<=0&&m.nextDrain){delete m.nextDrain;depleted=true;}
 };
 drain(s.weapons.geigerCounter);
 s.extraLoads?.geigerCounter?.forEach(drain);
 if(depleted){
  if(s===state&&typeof update==='function')update('Geiger Counter battery depleted.');
  if(s===state&&typeof renderStatus16==='function')renderStatus16();
 }
}
function migrateLoads2274(s){
 if(!s?.bag||s.loadVersion)return;
 const keys=new Set([...Object.keys(s.weapons||{}),...Object.keys(s.story?.weaponMods||{})]);
 if(s.hands)keys.add('pistol');
 for(const id of keys){
  const w=goods[id]?.weapon,capacity=magazineCapacity18(w);
  if(!capacity)continue;
  const first=readLoad2274(s,id),n=s.bag[id]||0;
  const keep=n&&w.ammo.includes(first.ammoType)?Math.min(first.rounds,capacity):0;
  if(first.rounds>keep)(s.loadQuarantine??=[]).push({id,...first,rounds:first.rounds-keep});
  first.rounds=keep;
  if(!keep)first.ammoType=w.ammo.includes(first.ammoType)?first.ammoType:w.ammo[0];
  writeLoads2274(s,id,n?[first]:[]);
 }
 if(s.hands){
  s.handLoad=[0,Number(!!s.hands[0]&&s.hands[0]===s.hands[1])];
  s.reserved=s.hands.map((id,i)=>id?(magazineCapacity18(goods[id]?.weapon)?1:s.reserved?.[i]||1):0);
 }
 s.loadVersion=1;
}
function takeCopies2274(s,id,n,slot){
 const quantity=s.bag[id]||0,hasSlot=slot===0||slot===1;
 const limit=!s.hands?quantity:hasSlot?(s.hands[slot]===id?amount16(s,slot):0):loose16(s,id);
 if(!Number.isSafeInteger(n)||n<1||n>limit||n>quantity)return null;
 const moved=[];
 if(goods[id]?.deviceCharges||magazineCapacity18(goods[id]?.weapon)){
  const ix=slot!=null&&slot!==-1?[loadIndex2274(s,id,slot)]:freeLoads2274(s,id).slice(0,n);
  if(ix.length!==n||ix.some(j=>j<0||j>=quantity||!Number.isInteger(j)))return null;
  if(!hasSlot&&s.hands&&!ix.every(j=>freeLoads2274(s,id).includes(j)))return null;
  const indexes=new Set(ix),keep=[];
  for(let j=0;j<quantity;j++)(indexes.has(j)?moved:keep).push(readLoad2274(s,id,j));
  if(moved.some(m=>m.nextDrain))return null;
  for(let h=0;h<2;h++)if(s.hands?.[h]===id&&h!==slot){
   const j=loadIndex2274(s,id,h);
   (s.handLoad??=[0,0])[h]=j-ix.filter(k=>k<j).length;
  }
  writeLoads2274(s,id,keep);
 }
 if(hasSlot){
  const left=amount16(s,slot)-n;
  (s.reserved??=[0,0])[slot]=left;
  if(!left){s.hands[slot]=null;if(s.handLoad)s.handLoad[slot]=0;}
 }
 if(quantity===n)delete s.bag[id];else s.bag[id]-=n;
 return moved;
}
function receiveCopies2274(s,id,n,loads=[]){
 const count=s.bag[id]||0;
 if(goods[id]?.deviceCharges||magazineCapacity18(goods[id]?.weapon)){
  const all=Array.from({length:count},(_,i)=>readLoad2274(s,id,i));
  for(let j=0;j<n;j++)all.push(loads[j]?{...loads[j]}:emptyLoad2274(id));
  writeLoads2274(s,id,all);
 }
 s.bag[id]=count+n;
}
function loadValue2274(id,mag,price=k=>goods[k]?.value||0){
 return price(id)+(mag?.rounds?mag.rounds*price(mag.ammoType):0);
}
// Build both final bags before checking capacity, even if both parties
// offer the same prototype. Commit in place so open containers stay bound.
function planGoods2274(a,b,give={},take={},pay=0,change=0){
 if(!a?.bag||!b?.bag||a.bag===b.bag||![pay,change].every(n=>Number.isSafeInteger(n)&&n>=0)
    ||pay>(a.caps||0)||change>(b.caps||0))return null;
 const draft=s=>({...s,bag:{...s.bag},weapons:{...s.weapons},extraLoads:{...s.extraLoads},
   ...(s.hands?{hands:s.hands.slice(),handLoad:s.handLoad?.slice(),reserved:s.reserved?.slice()}:{}),
   ...(s.loadQuarantine?{loadQuarantine:s.loadQuarantine.slice()}:{}),caps:s.caps||0});
 const p=draft(a),q=draft(b),moves=[];
 for(const [from,to,offer] of [[p,q,give],[q,p,take]]){
  if(!from.loadVersion&&from.hands)migrateLoads2274(from);
  for(const [id,n] of Object.entries(offer)){
   if(!Object.hasOwn(goods,id)||!Number.isSafeInteger(n)||n<1||n>1000000)return null;
   const loads=takeCopies2274(from,id,n);
   if(!loads)return null;
   moves.push({to,id,n,loads});
  }
 }
 for(const {to,id,n,loads} of moves){
  if((to.bag[id]||0)+n>1000000)return null;
  receiveCopies2274(to,id,n,loads);
 }
 p.caps+=change-pay;q.caps+=pay-change;
 for(const [from,next] of [[a,p],[b,q]]){
  const max=from.hands?carryWeight21(next):from.carryMax;
  if(next.caps>1000000||(Number.isFinite(max)&&totalWeight21(next)>Math.max(max,totalWeight21(from))))return null;
 }
 const apply=(dst,src)=>{
  for(const k of Object.keys(dst.bag))if(!Object.hasOwn(src.bag,k))delete dst.bag[k];
  Object.assign(dst.bag,src.bag);
  for(const k of ['weapons','extraLoads','loadVersion','loadQuarantine','hands','reserved','handLoad','rounds','ammoType','gunMode','attachment','caps']){
   if(Object.hasOwn(src,k))dst[k]=src[k];
   else if(k==='attachment')delete dst[k];
  }
 };
 return ()=>{apply(a,p);apply(b,q)};
}
window.planGoods2274=planGoods2274;
// 'capacity' still classifies firearms for reach, perks, poses and AI.
function magazineCapacity18(w){return w?.chargeCapacity||w?.capacity||0}
// CE combat.cc 3900, 5349, 5679 and item.cc _item_w_compute_ammo_cost.
// A final single cell can power a punch. Never count two cells as two hits.
function dischargeMelee18(w,mag){
 if(!w?.chargeCapacity)return true;
 if(!(mag.rounds>0))return false;
 mag.rounds=Math.max(0,mag.rounds-w.chargeCost);
 return true;
}
function unload18(id,slot){
 const mag=weaponState(id,slot);
 if(!state.bag[id]||!mag?.rounds)return false;
 state.bag[mag.ammoType]=(state.bag[mag.ammoType]||0)+mag.rounds;
 mag.rounds=0;
 return true;
}
// CE item.cc weaponCanBeReloadedWith: a partial magazine accepts its own
// prototype only. Choosing another type requires an explicit unload first.
function canLoad18(id,type,slot){
 const w=goods[id]?.weapon;
 if(!state.bag[id]||!magazineCapacity18(w)||armLocked(id)||!w.ammo.includes(type)||!(state.bag[type]>0))return false;
 const mag=weaponState(id,slot);
 return mag.rounds<magazineCapacity18(w)&&(!mag.rounds||mag.ammoType===type);
}
function reserve18(id,slot){
 const mag=weaponState(id,slot);
 return canLoad18(id,mag.ammoType,slot)?mag.ammoType:goods[id].weapon.ammo.find(k=>canLoad18(id,k,slot));
}
function reloadDistrictStock18(actor,w){
 if(actor.rounds>0)return false;
 const current=actor.fieldAmmo||actor.ammoType;
 const type=w.ammo.includes(current)&&actor.loot?.[current]>0?current:w.ammo.find(k=>actor.loot?.[k]>0);
 if(!type)return false;
 actor.rounds=Math.min(magazineCapacity18(w),actor.loot[type]);
 actor.fieldAmmo=type;
 actor.loot[type]-=actor.rounds;
 if(!actor.loot[type])delete actor.loot[type];
 return true;
}
function load18(prefer,id=handAction(state),slot){
 const w=goods[id]?.weapon;
 if(!state.bag[id]||!magazineCapacity18(w))return false;
 const want=prefer||reserve18(id,slot);
 if(!canLoad18(id,want,slot))return false;
 const mag=weaponState(id,slot);
 const n=Math.min(magazineCapacity18(w)-mag.rounds,state.bag[want]);
 if(n<=0)return false;
 mag.ammoType=want;
 mag.rounds+=n;state.bag[want]-=n;
 if(state.bag[want]<=0)delete state.bag[want];
 // Sync any hand slot holding this ammo stack so depleted stacks never leave a ghost slot
 for(let h=0;h<2;h++){
  if(state.hands[h]===want){
   const av=state.bag[want]||0;
   if(av<=0){state.hands[h]=null;if(state.reserved)state.reserved[h]=0;}
   else if(state.reserved)state.reserved[h]=Math.min(state.reserved[h]||1,av);
  }
 }
 return true;
}
// Authentic Fallout 2 per-weapon sound profile (covers all core + cataloged Fallout 2 weapons cleanly).
function weaponSfx2274(id) {
  const map = {
    pistol:             { fire: 'pistol18',        burst: null,           reload: 'reload18',          dry: 'dryFire',        hit: 'bulletHit' },
    smg10:              { fire: 'pistol18',        burst: 'smgBurst',     reload: 'reload18',          dry: 'dryFire',        hit: 'bulletHit' },
    pistol14mm:         { fire: 'pistol223Fire',   burst: null,           reload: 'pistol223Reload',   dry: 'pistol223Dry',   hit: 'pistol223Hit' },
    pistol223:          { fire: 'pistol223Fire',   burst: null,           reload: 'pistol223Reload',   dry: 'pistol223Dry',   hit: 'pistol223Hit' },
    needlerPistol:      { fire: 'pistol18',        burst: null,           reload: 'pistol223Reload',   dry: 'pistol223Dry',   hit: 'bulletHit' },
    gaussPistol:        { fire: 'pistol223Fire',   burst: null,           reload: 'pistol223Reload',   dry: 'pistol223Dry',   hit: 'pistol223Hit' },
    greaseGun:          { fire: 'pistol18',        burst: 'smgBurst',     reload: 'reload18',          dry: 'dryFire',        hit: 'bulletHit' },
    tommyGun:           { fire: 'pistol18',        burst: 'smgBurst',     reload: 'reload18',          dry: 'dryFire',        hit: 'bulletHit' },
    hkP90c:             { fire: 'pistol18',        burst: 'smgBurst',     reload: 'reload18',          dry: 'dryFire',        hit: 'bulletHit' },
    hkG11:              { fire: 'rifleFire',       burst: 'smgBurst',     reload: 'rifleReload',       dry: 'rifleDry',       hit: 'rifleHit' },
    huntingRifle:       { fire: 'rifleFire',       burst: null,           reload: 'rifleReload',       dry: 'rifleDry',       hit: 'rifleHit' },
    sniperRifle:        { fire: 'rifleFire',       burst: null,           reload: 'rifleReload',       dry: 'rifleDry',       hit: 'rifleHit' },
    gaussRifle:         { fire: 'rifleFire',       burst: null,           reload: 'rifleReload',       dry: 'rifleDry',       hit: 'rifleHit' },
    bozar:              { fire: 'rifleFire',       burst: 'smgBurst',     reload: 'rifleReload',       dry: 'rifleDry',       hit: 'rifleHit' },
    lightSupportWeapon: { fire: 'rifleFire',       burst: 'smgBurst',     reload: 'rifleReload',       dry: 'rifleDry',       hit: 'rifleHit' },
    m60:                { fire: 'rifleFire',       burst: 'smgBurst',     reload: 'rifleReload',       dry: 'rifleDry',       hit: 'rifleHit' },
    vindicatorMinigun:  { fire: 'rifleFire',       burst: 'smgBurst',     reload: 'rifleReload',       dry: 'rifleDry',       hit: 'rifleHit' },
    combatShotgun:      { fire: 'shotgunFire',     burst: 'shotgunBurst', reload: 'shotgunReload',     dry: 'shotgunDry',     hit: 'shotgunHit' },
    pancorJackhammer:   { fire: 'shotgunFire',     burst: 'shotgunBurst', reload: 'shotgunReload',     dry: 'shotgunDry',     hit: 'shotgunHit' },
    flamer:             { fire: 'explosion',       burst: null,           reload: 'rifleReload',       dry: 'rifleDry',       hit: 'explosion', energy: true },
    rocketLauncher:     { fire: 'explosion',       burst: null,           reload: 'shotgunReload',     dry: 'rifleDry',       hit: 'explosion' },
    plasmaPistol:       { fire: 'plasmaFire',      burst: null,           reload: 'plasmaReload',      dry: 'plasmaDry',      hit: 'plasmaHit', energy: true },
    plasmaRifle:        { fire: 'plasmaFire',      burst: null,           reload: 'plasmaReload',      dry: 'plasmaDry',      hit: 'plasmaHit', energy: true },
    laserRifle:         { fire: 'laserFire',       burst: null,           reload: 'laserReload',       dry: 'laserDry',       hit: 'laserHit',  energy: true },
    laserRifleExt:      { fire: 'laserFire',       burst: null,           reload: 'laserReload',       dry: 'laserDry',       hit: 'laserHit',  energy: true },
    gatlingLaser:       { fire: 'laserFire',       burst: 'laserFire',    reload: 'laserReload',       dry: 'laserDry',       hit: 'laserHit',  energy: true },
    laserPistol:        { fire: 'laserPistolFire', burst: null,           reload: 'laserPistolReload', dry: 'laserPistolDry', hit: 'laserHit',  energy: true },
    pulsePistol:        { fire: 'yk32Fire', burst: null, reload: 'yk32Load', dry: 'yk32Dry', hit: 'yk32Flesh', energy: true },
    pulseRifle:         { fire: 'laserFire',       burst: null,           reload: 'laserReload',       dry: 'laserDry',       hit: 'laserHit',  energy: true },
    spear:              { fire: 'spearThrust',     burst: 'spearThrow',   reload: 'reload18',          dry: 'dryFire',        hit: 'spearHit' },
    sharpenedSpear:     { fire: 'spearThrust',     burst: 'spearThrow',   reload: 'reload18',          dry: 'dryFire',        hit: 'spearHit' },
    throwingSpear:      { fire: 'spearThrow',      burst: 'spearThrow',   reload: 'reload18',          dry: 'dryFire',        hit: 'spearHit' },
    ripper:             { fire: 'spearThrust',     burst: null,           reload: 'plasmaReload',      dry: 'dryFire',        hit: 'spearHit' },
    megaPowerFist:      { fire: 'punch',           burst: null,           reload: 'plasmaReload',      dry: 'dryFire',        hit: 'impact' },
    molotov:            { fire: 'spearThrow',      burst: 'spearThrow',   reload: 'reload18',          dry: 'dryFire',        hit: 'explosion' },
    fragGrenade:        { fire: 'spearThrow',      burst: 'spearThrow',   reload: 'reload18',          dry: 'dryFire',        hit: 'explosion' },
    plasmaGrenade:      { fire: 'spearThrow',      burst: 'spearThrow',   reload: 'reload18',          dry: 'dryFire',        hit: 'plasmaHit', energy: true },
    pulseGrenade:       { fire: 'spearThrow',      burst: 'spearThrow',   reload: 'reload18',          dry: 'dryFire',        hit: 'laserHit',  energy: true },
    flare:              { fire: 'spearThrow',      burst: 'spearThrow',   reload: 'reload18',          dry: 'dryFire',        hit: 'tick' }
  };
  if (map[id]) return map[id];
  // Existing sound families only. Do not invent item-specific recordings.
  const cue = {shotgun:'combatShotgun',hkCaws:'combatShotgun',minigun:'vindicatorMinigun',
    scopedHuntingRifle:'huntingRifle',pipeRifle:'huntingRifle',fnFal:'hkG11',
    desertEagle:'pistol',cattleProd:'ripper',throwingKnife:'throwingSpear'}[id];
  if (cue && map[cue]) return map[cue];
  const w = typeof goods === 'object' ? goods?.[id]?.weapon : null;
  if (w?.energy === 'plasma') return map.plasmaPistol;
  if (w?.energy === 'laser' || w?.energy === 'electrical') return w.twoHanded ? map.laserRifle : map.laserPistol;
  if (w?.energy === 'fire' || w?.energy === 'explode') return map.rocketLauncher;
  if (w?.throwOnly) return map.throwingSpear;
  if (w && !w.capacity) return w.skill === 'unarmed' ? map.megaPowerFist : map.spear;
  if (w?.twoHanded) return w.burst ? map.bozar : map.huntingRifle;
  return { fire: 'pistol18', burst: w?.burst ? 'smgBurst' : null, reload: 'reload18', dry: 'dryFire', hit: 'bulletHit' };
}
window.weaponSfx2274 = weaponSfx2274;
function reload18(){
 const id=handAction(state),w=goods[id]?.weapon;
 if(!magazineCapacity18(w)||!canManage()||modal.open)return;
 if(armLocked(id))return warn('Your injured arms cannot handle this weapon.');
 const mag=weaponState(id);
 if(mag.rounds>=magazineCapacity18(w))return warn('Magazine full.');
 const type=reserve18(id);
 if(!type){
  if(mag.rounds&&w.ammo.some(k=>state.bag[k]>0))return warn('Unload the weapon before changing ammunition.');
  return warn('No '+w.ammo.map(k=>AMMO21[k].short).join(' or ')+' left.');
 }
 if(!spend(2))return;
 load18(type,id);startAudio();audio.play(weaponSfx2274(id).reload);mag.gunMode=0;
 if(inBattle())nextAction('reload',.52);
 else if(id==='cattleProd')maleMotion.battery();
 update(AMMO21[type].short+' loaded. '+(state.bag[type]||0)+' rounds in reserve.');
}
function range18(target=activeTarget()){
 const f=target||state.combat.foe;
 if(!f)return Infinity;
 return Math.max(1,localRange(player,f));
}
// Preserve the old selector numbers (0 single, 1 aimed, 2 reload).
function isSpearWeapon2274(id){
 return id==='spear'||id==='sharpenedSpear'||!!goods[id]?.weapon?.spearFlight;
}
function modes18(id){
 const w=goods[id].weapon,fast=hasTrait21('fastShot');
 // CE item.cc critterCanAim. Keep the original selector numbers in saved games.
 if(w.burstOnly)return [3,2];
 const aim=!fast&&!w.cone&&!['explode','explosive','fire','emp'].includes(w.energy);
 const throws=aim&&w.energy!=='plasma'?[3,4]:[3];
 if(w.throwOnly)return throws;
 const primary=aim?[0,1]:[0];
 // CE extended flags distinguish secondary swings and thrusts from ranged bursts.
 if(w.secondary)return [...primary,...(aim?[3,4]:[3]),...(w.chargeCapacity?[2]:[])];
 if(w.chargeCapacity)return [...primary,2];
 if(!w.capacity)return w.throwable?[...primary,...throws]:primary;
 return [...primary,...(w.burst?[3]:[]),2];
}
function canAimAttack2274(id){
 if(unarmed(id))return !hasTrait21('fastShot');
 if(!goods[id]?.weapon)return false;
 const modes=modes18(id);
 return modes.includes(1)||modes.includes(4);
}
function throwRange2274(limit,strength){
 return Math.min(limit,3*Math.min(10,strength+2*(typeof perkRank2274==='function'?perkRank2274('heaveHo'):0)));
}
function attackMoveAP2274(steps){
 const cost=typeof moveStepCost2274==='function'?moveStepCost2274():(state.crippled==='leg'?4:1);
 return Math.max(0,steps*cost-(state.combat.freeMoveAP||0));
}
function mode18(id=handAction(state),target=activeTarget(),originCell=null){
 const w=goods[id].weapon,mag=weaponState(id),fast=hasTrait21('fastShot');
 const allowed=modes18(id);
 const sel=allowed.includes(mag.gunMode)?mag.gunMode:allowed[0];
 const secondary=!!w.secondary&&sel>=3;
 const aimed=sel===1||sel===4,reload=sel===2;
 const throwing=!!w.throwOnly||!!w.throwFirst&&!secondary&&!reload||(!w.capacity&&w.throwable===true&&sel>=3);
 const thrust=!w.capacity&&!throwing,burst=!!w.burst&&sel===3;
 const swing=thrust&&(secondary?w.secondary:goods[id].verb)==='SWING';
 const name=reload?'Reload':burst?'Burst':throwing?'Throw':swing?'Swing':thrust?'Thrust':aimed?'Aim':'Shoot';
 const bonusRof=(w.capacity||throwing)&&typeof hasPerk2274==='function'&&hasPerk2274('bonusRof')?1:0;
 const bonusHth=thrust&&typeof hasPerk2274==='function'&&hasPerk2274('bonusHth')?1:0;
 const baseAp=secondary?w.secondaryAp:w.throwOnly||w.throwFirst?(w.ap??5):thrust?(w.ap??4):throwing?(w.throwAp??6):burst&&!w.burstOnly?(w.burstAp??6):(w.ap??5);
 const effSt=typeof effectiveStat2274==='function'?effectiveStat2274('strength'):(state.profile.strength??5);
 const bonus=thrust?Math.max(1,effSt-5):0;
 const mod=!!mag.attachment;
 const modMin=mod?(id==='pistol'?3:4):0,modMax=mod?(id==='pistol'?4:5):0,modCrit=mod&&id==='huntingRifle'?8:0;
 const maxRange=secondary?(w.secondaryRange??w.range):throwing?throwRange2274(w.throwOnly||w.throwFirst?w.range:(w.throwRange??8),effSt):burst?w.burstRange:w.range+(mod&&id==='huntingRifle'?6:0);
 const ap=reload?2:Math.max(1,baseAp+Number(aimed)-Number(fast&&maxRange>2)-bonusRof-bonusHth);
 return {id:w.capacity?'pistol':'spear',weapon:id,name,ap,aimed,reload,throwing,thrust,swing,burst,
  aoe:w.aoe||0,energy:w.energy||null,
  skill:throwing?'throwing':w.skill,ammoType:mag.ammoType,penetrating:w.perk==='Penetrate',
  shots:burst?Math.min(mag.rounds,w.burst):magazineCapacity18(w)&&mag.rounds>0?1:0,
  minDamage:w.min+modMin,maxDamage:w.max+bonus+modMax,critical:modCrit,
  range:originCell?cellRangeToTarget2274(originCell,target):range18(target),maxRange,...(originCell?{originCell}:{})};
}
// CE combat.cc _combat_check_bad_shot uses the weapon prototype's 0x0200 flag.
function armLocked(id,actor=state){
  if(!id||!goods[id]?.weapon)return false;
  if(actor===state){
    const arms=typeof crippledArmCount2274==='function'?crippledArmCount2274(actor):(actor?.crippled==='arm'?1:0);
    if(arms>=2)return true;
    if(arms===1)return !!goods[id].weapon.twoHanded;
    return false;
  }
  const arms=typeof crippledArmCount2274==='function'?crippledArmCount2274(actor):0;
  return arms>=2||!!(arms||actor?.arms)&&!!goods[id].weapon.twoHanded;
}
function energyShotLife2274(weaponId){
 const e=goods[weaponId]?.weapon?.energy;
 return e==='plasma'?.34:e==='laser'?.26:0;
}
function cellRangeToTarget2274(cell,target){
 if(!cell||!target)return Infinity;
 return Math.max(1,localRange(cell,target));
}
function weaponApproachPath2274(mode,target){
 if(!mode||!target||!player?.cell)return null;
 const wallNow=!!window.traceChannel(player,target,mode.thrust?'interact':'shot');
 if(mode.thrust){
  if(mode.range<=mode.maxRange&&!wallNow)return [];
 }else{
  if(mode.range<=mode.maxRange)return [];
 }
 const grid=activeGrid();
 if(!grid?.length)return null;
 const cands=[];
 for(const c of grid){
  const r=cellRangeToTarget2274(c,target);
  if(r>mode.maxRange)continue;
  if(window.traceChannel(c,target,mode.thrust?'interact':'shot'))continue;
  if(c!==player.cell&&!freeGround(c,null))continue;
  cands.push({c,d:dist(c.x-player.x,c.y-player.y)});
 }
 cands.sort((a,b)=>a.d-b.d);
 let best=null,bestLen=Infinity;
 for(const {c} of cands.slice(0,24)){
  if(c===player.cell)return [];
  const p=accessiblePath(player.cell,c);
  if(p.length&&p.length<bestLen){best=p;bestLen=p.length;}
 }
 return best;
}
window.weaponApproachPath2274=weaponApproachPath2274;
function commitWeaponStrike2274(id,part,f,owner=state){
 const c=state.combat,mag=weaponState(id),mode=mode18(id,f);
 if(mode.reload||magazineCapacity18(goods[id].weapon)&&!mode.shots||owner!==state||armLocked(id)||!canManage()||modal.open||!c.active||handAction(state)!==id||mag.rounds<mode.shots||!f||f.hp<=0||f.dead)return false;
 if(mode.thrust&&window.traceChannel(player,f,'interact'))return warn('No clear reach.');
 if(mode.range>mode.maxRange)return warn('Out of range. Move closer.');
 if(!spend(mode.ap))return false;
 hint('');
 const wall=window.traceChannel(player,f,mode.thrust?'interact':'shot');
 const d=toward(f.x-player.x,f.y-player.y);
 player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
 window.fieldMotion?.prime(f,id);
 if(id==='rocketLauncher')rocketWarm(f);
 const isHumanTarget=!!(f?.isNpc&&!f.isRat&&!f.isDog&&!f.isWild&&f.skin!=='Radscorpion');
 const high=isHumanTarget?(!f.prone&&part!=='leftLeg'&&part!=='rightLeg'):(part==='tail'||part==='head'||part==='eyes');
 const clip=high?shot26.high:shot26.low;
 const wSpec=goods[id]?.weapon;
 const throwOnly=!!wSpec?.throwOnly||!!(wSpec?.throwFirst&&mode.throwing);
 const hasSpearFlight=!!wSpec?.spearFlight;
 const meleeOrThrow=!wSpec?.capacity;
 const spear=isSpearWeapon2274(id)||throwOnly,motion=(throwOnly&&!hasSpearFlight)?null:maleMotion.timing(mode,high);
 const energyHold=!meleeOrThrow&&!motion?energyShotLife2274(id):0;
 const baseHold=energyHold?((clip.ms[clip.contact+2]??clip.end)-clip.ms[clip.contact])/1000:0;
 const energyExtra=energyHold?Math.max(0,energyHold-baseHold):0;
 // Freeze the selected magazine, target, and rolls on the paid order.
 // Animation may still stop a round against new solid geometry.
 const pending=wall?null:weaponStrike(mode,part,state.profile,Math.random,f);
 c.action={kind:meleeOrThrow?'punch':'pistol',part,mode,target:f,wall,high,t:0,pending,mag,
   committed:true,sourceCell:player.cell,aimCell:f.cell,slot:state.active,
   landing:mode.throwing?previewLanding2274(mode,f,pending||{hit:true}):null,
   motion,thrustClip:mode.thrust?maleMotion.thrustClip(high,f):null,
   energyHold,energyExtra,
   wind:(throwOnly&&!hasSpearFlight)?.32:(motion?.wind??clip.ms[clip.contact]/1000),
   span:(throwOnly&&!hasSpearFlight)?.58:(motion?.span??(clip.end/1000+energyExtra)),contact:false};
 previous=performance.now();frameDuel();renderSlot();
 return true;
}
function fire18(forceAim,explicitTarget){
 const id=handAction(state),mag=weaponState(id);
 if(forceAim&&!canAimAttack2274(id))return warn('Aimed attacks unavailable.');
 if(mag.gunMode===2&&!forceAim)return reload18();
 if(armLocked(id))return warn('Crippled arm. Switch to a one-handed weapon.');
 if(magazineCapacity18(goods[id].weapon)&&!mag.rounds){audio.play(weaponSfx2274(id).dry);return warn('Out of ammo.');}
 const f=explicitTarget!==undefined?explicitTarget:(state.combat.target||(foeAlive()?state.combat.foe:null));
 if(!f||f.hp<=0||f.dead||(f.zoneId&&f.zoneId!==ACTIVE_ZONE_ID))return warn('Select a living target to attack.');
 if(!startCombat(false,f))return;
 state.combat.target=f;
 if(forceAim){mag.gunMode=mode18(id,f).throwing?4:1;renderSlot()}
 const owner=state,c=state.combat,mode=mode18(id,f);
 const approach=weaponApproachPath2274(mode,f);
 if(approach===null)return warn('Out of range — no clear path within '+mode.maxRange+' hexes.');
 const netMoveCost=attackMoveAP2274(approach.length);
 if(netMoveCost+mode.ap>c.ap){
  return warn(approach.length
   ? 'Need '+netMoveCost+' AP to move into range + '+mode.ap+' AP to '+mode.name.toLowerCase()+' ('+c.ap+' AP available).'
   : 'Need '+mode.ap+' AP to attack ('+c.ap+' AP available).');
 }
 function commit(part){
  if(approach.length){
   c.target=f;
   c.queue={weaponAttack:true,id,mode,part,target:f};
   moveCombat(approach,false);
   return;
  }
  commitWeaponStrike2274(id,part,f,owner);
 }
 const shotOrigin=approach.length?approach[approach.length-1]:player;
 if(mode.aimed)showAim(mode,netMoveCost,commit,f,shotOrigin);else commit(f.isNpc&&!f.isDog&&!f.isRat&&!f.isWild&&f.skin!=='Radscorpion'?'torso':'body');
}
const high18=[325,326,327,328,329,328,327,326,325],low18=[325,326,330,331,330,332,325];
const shot26={
 high:{poses:high18,ms:[0,105,215,355,440,540,685,805,910],contact:3,end:1010},
 low:{poses:low18,ms:[0,115,290,375,485,645,770],contact:2,end:875}
};
function shotPose26(a){
 const s=a.high?shot26.high:shot26.low;
 let i=0;
 if(a.energyHold>0&&a.t>=a.wind){
  const age=a.t-a.wind;
  if(age<a.energyHold){
   // Keep weapon pointed squarely on target until the laser/plasma shot lands.
   const recoilAt=(s.ms[s.contact+1]-s.ms[s.contact])/1000;
   i=age<recoilAt?s.contact:s.contact+1;
  }else{
   const tMs=(a.t-(a.energyExtra||0))*1000+1e-6;
   while(i+1<s.ms.length&&s.ms[i+1]<=tMs)i++;
   i=Math.max(i,s.contact+2);
  }
 }else{
  while(i+1<s.ms.length&&s.ms[i+1]<=a.t*1000+1e-6)i++;
 }
 return maleMotion.pistol(a.mode.weapon)?maleMotion.frame(a.mode.weapon,a.high?'High':'Low',i):s.poses[i];
}
function gunPose18(name,i){
 return (name==='Idle'?306:name==='Walk'?317:300)+i;
}
function pose18(p,c,plain){
 if(p===player&&(motion20||gate18?.gear||c.action||plain&&!p.moving))maleMotion.interrupt();
 // Resolve travel before optional armed rest, draw and walk overlays.
 // Actions, interrupted routes and incapacitation still have priority.
 if(p===player&&!motion20&&!gate18?.gear&&!c.action&&!c.death&&c.turn!=='down'){
  const run=maleMotion.runPose();
  if(run)return run;
 }
 // A registered plate can change presentation only. The combat state,
 // hit markers, hand slots, gate and movement clocks still belong to F04.
 if(p===player&&window.actorTakes){
  const pose=window.actorTakes.select(p,c,plain,gate18,motion20);
  if(pose!=null)return pose;
 }
 if(p===player){
  const held=maleMotion.classPose(p,c,plain,gate18,motion20);
  if(held!=null)return held;
 }
 if(motion20)return motion20.pose;
 if(gate18?.gear)return maleMotion.swap(gate18);
 const a=c.action,special=maleMotion.actionPose(a);
 if(special!==null)return special;
 const id=maleMotion.held();
 if(!id)return plain;
 if(a?.kind==='pistol')return shotPose26(a);
 // A small actor takes two short strides across the same world distance.
 // Advance, AP consumption, footsteps and the logical phase stay unchanged.
 if(p.moving)return maleMotion.carry(p,id);
 if(plain>=200&&plain<=212&&plain!==204&&playerSkin()==='Combat'&&maleMotion.authored(id))return maleMotion.recoil(id,plain);
 if(plain)return plain;
 if(maleMotion.authored(id))return maleMotion.restPose(id);
 const phase=Math.floor((window.fieldFidgets?.phase(player,1.155)||0)*11);
 return gunPose18('Idle',reduced||phase>10?0:phase);
}
function flashPoint18(a){
 if(maleMotion.pistol(a.mode.weapon))return maleMotion.point(a,shotPose26(a));
 if(a.motion?.pulses)return maleMotion.point(a);
 return maleMotion.point(a,maleMotion.frame('pistol',a.high?'High':'Low',a.high?3:2));
}
function drawEnergyShot2274(sx,sy,tx,ty,age,life,plasma,hitTarget){
  const dx=tx-sx,dy=ty-sy,distLen=Math.hypot(dx,dy)||1;
  const r=armorSize*(reduced?.045:.105);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  if(!plasma){
    // One short packet per discharge. Retract its tail at impact, including on misses.
    const flight=life*.68, u=Math.min(1,age/flight);
    const impact=Math.max(0,(age-flight)/(life-flight));
    const tail=Math.max(0,u-Math.min(.24,armorSize*.31/distLen)*(1-impact));
    if(age<life*.24){
      const flash=1-age/(life*.24);
      const mg=ctx.createRadialGradient(sx,sy,0,sx,sy,r*1.35);
      mg.addColorStop(0,'rgba(255,245,214,'+flash+')');
      mg.addColorStop(.32,'rgba(255,56,24,'+(flash*.72)+')');
      mg.addColorStop(1,'rgba(220,10,8,0)');
      ctx.fillStyle=mg;ctx.beginPath();ctx.arc(sx,sy,r*1.35,0,Math.PI*2);ctx.fill();
    }
    const a=1-impact;
    if(u>tail && impact<.35){
      ctx.globalAlpha=a*(reduced?.55:.98);
      ctx.beginPath();ctx.moveTo(sx+dx*tail,sy+dy*tail);ctx.lineTo(sx+dx*u,sy+dy*u);
      ctx.shadowColor='#ff1a12';ctx.shadowBlur=r*.75;
      ctx.strokeStyle='#d60a08';ctx.lineWidth=r*.43;ctx.stroke();
      ctx.shadowBlur=0;
      ctx.strokeStyle='#ff4824';ctx.lineWidth=r*.25;ctx.stroke();
      ctx.strokeStyle='#fff6eb';ctx.lineWidth=Math.max(1.4,r*.10);ctx.stroke();
    }
    if(hitTarget && u===1){
      const sr=r*(.65+impact*1.65);
      const sg=ctx.createRadialGradient(tx,ty,0,tx,ty,sr);
      sg.addColorStop(0,'rgba(255,252,232,'+(a*.95)+')');
      sg.addColorStop(.3,'rgba(255,112,38,'+(a*.75)+')');
      sg.addColorStop(.7,'rgba(210,16,10,'+(a*.32)+')');
      sg.addColorStop(1,'rgba(180,0,0,0)');
      ctx.globalAlpha=1;ctx.fillStyle=sg;
      ctx.beginPath();ctx.arc(tx,ty,sr,0,Math.PI*2);ctx.fill();
      if(!reduced){
        ctx.strokeStyle='rgba(255,222,150,'+(a*.85)+')';ctx.lineWidth=1.6;
        ctx.beginPath();
        for(let i=0;i<7;i++){
          const ang=i*0.91+age*6,sp=r*(0.45+impact*1.7);
          ctx.moveTo(tx+Math.cos(ang)*sp*.35,ty+Math.sin(ang)*sp*.35);
          ctx.lineTo(tx+Math.cos(ang)*sp,ty+Math.sin(ang)*sp);
        }
        ctx.stroke();
      }
    }
  }else{
    // Authentic Fallout 2 ionized emerald plasma bolt: muzzle vent + fast orb with luminous wake + plasma splatter burst
    const flightLife=life*0.76,u=Math.min(1,age/flightLife);
    const hx=sx+dx*u,hy=sy+dy*u;
    if(age<life*.36){
      const ma=(1-age/(life*.36))*.9;
      const mg=ctx.createRadialGradient(sx,sy,0,sx,sy,r*1.6);
      mg.addColorStop(0,'rgba(232,255,215,'+ma+')');
      mg.addColorStop(.4,'rgba(64,255,72,'+(ma*.65)+')');
      mg.addColorStop(1,'rgba(20,200,40,0)');
      ctx.fillStyle=mg;ctx.beginPath();ctx.arc(sx,sy,r*1.6,0,Math.PI*2);ctx.fill();
    }
    if(u<1||age<life*.88){
      const trailU=Math.max(0,u-Math.min(.20,armorSize*.24/distLen));
      const bx=sx+dx*trailU,by=sy+dy*trailU;
      const fade=u<1?1:Math.max(0,1-(age-flightLife)/(life-flightLife));
      const grad=ctx.createLinearGradient(bx,by,hx,hy);
      grad.addColorStop(0,'rgba(36,230,52,0)');
      grad.addColorStop(.55,'rgba(74,255,82,'+(fade*.62)+')');
      grad.addColorStop(1,'rgba(220,255,195,'+(fade*.95)+')');
      ctx.shadowColor='#38ff46';ctx.shadowBlur=r*1.1;
      ctx.strokeStyle=grad;ctx.lineWidth=r*.46;
      ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(hx,hy);ctx.stroke();
      ctx.strokeStyle='rgba(242,255,226,'+(fade*.85)+')';ctx.lineWidth=Math.max(1.8,r*.14);
      ctx.beginPath();ctx.moveTo(bx+(hx-bx)*.45,by+(hy-by)*.45);ctx.lineTo(hx,hy);ctx.stroke();
      const orbR=r*(reduced?.55:.82);
      const og=ctx.createRadialGradient(hx,hy,0,hx,hy,orbR*1.85);
      og.addColorStop(0,'rgba(248,255,240,'+fade+')');
      og.addColorStop(.34,'rgba(116,255,98,'+(fade*.92)+')');
      og.addColorStop(.68,'rgba(34,218,54,'+(fade*.45)+')');
      og.addColorStop(1,'rgba(16,160,28,0)');
      ctx.shadowBlur=0;ctx.fillStyle=og;
      ctx.beginPath();ctx.arc(hx,hy,orbR*1.85,0,Math.PI*2);ctx.fill();
      if(!reduced){
        ctx.strokeStyle='rgba(195,255,168,'+(fade*.8)+')';ctx.lineWidth=1.3;
        ctx.beginPath();
        for(let i=0;i<5;i++){
          const ang=i*1.26+age*26,rr=orbR*(0.9+0.45*Math.sin(age*45+i*2));
          ctx.moveTo(hx+Math.cos(ang)*orbR*.3,hy+Math.sin(ang)*orbR*.3);
          ctx.lineTo(hx+Math.cos(ang+.25)*rr,hy+Math.sin(ang+.25)*rr);
        }
        ctx.stroke();
      }
    }
    if(hitTarget&&u===1){
      const imp=Math.min(1,(age-flightLife)/(life-flightLife));
      const ia=Math.max(0,1-imp);
      const sr=r*(0.85+imp*2.2);
      const sg=ctx.createRadialGradient(tx,ty,0,tx,ty,sr);
      sg.addColorStop(0,'rgba(242,255,228,'+(ia*.95)+')');
      sg.addColorStop(.38,'rgba(82,255,88,'+(ia*.72)+')');
      sg.addColorStop(.78,'rgba(24,195,40,'+(ia*.28)+')');
      sg.addColorStop(1,'rgba(10,120,20,0)');
      ctx.fillStyle=sg;ctx.beginPath();ctx.arc(tx,ty,sr,0,Math.PI*2);ctx.fill();
      if(!reduced){
        ctx.strokeStyle='rgba(148,255,124,'+(ia*.85)+')';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(tx,ty,sr*.62,0,Math.PI*2);ctx.stroke();
      }
    }
  }
  ctx.restore();
}
// Tube lips on the Launch contact cell, in native pixels relative to
// the signed foot pin. Rows are NE E SE SW W NW. The joined 109 page
// has different art, double density and its own cropped registration.
const launcherSockets={
 SuperMutant:[[27,-79],[39.5,-64.75],[21.5,-53.25],[-25,-49],[-40,-72],[-12,-81.75]],
 MutantLeather:[[26,-77],[36.5,-65.75],[21.25,-57.5],[-23.5,-52.5],[-40,-72.5],[-14,-78]],
 FieldCombat:[[21.5,-59.25],[27,-46.5],[12.5,-38],[-15,-37.75],[-33.75,-50.5],[-20.25,-66.25]],
 FieldLeather:[[21.5,-58.5],[35.5,-45.5],[13.5,-37.25],[-22,-37],[-34.5,-49.5],[-17.5,-65.5]],
 FieldJacket:[[20.5,-59.5],[26.25,-47],[12.25,-37.5],[-14.75,-37.25],[-31.75,-51],[-20.25,-66.25]],
 FieldMetal:[[22.25,-59.5],[26.25,-47],[12.5,-39],[-15.5,-39.75],[-33.75,-51.5],[-20.25,-66.75]]
};
const joinedLauncher=[[25.25,-75.25,89,156],[26.25,-63.25,93,150],[2,-56.75,107,175],
 [-24.75,-62,119,185],[-26.25,-72.75,117,165],[-2.75,-79.5,93,166]];
function launcherOrigin(t,row,a){
 if(t===player)return flashPoint18(a);
 const x=t.x,y=t.y;
 const mark=launcherSockets[t.skin]?.[row];
 const f=mark&&window.sheetCast?.sample?.(t,['Rocket','Launch',2/8]);
 if(f?.group==='Rocket'&&f.name==='Launch'){
  if(t.skin==='SuperMutant'&&window.restoredCast?.active?.().includes('SuperMutant/Rocket/Launch')){
   const [dx,dy,ox,oy]=joinedLauncher[row],k=f.k/2;
   return [Math.round(x-ox*k)+(ox+2*dx)*k,Math.round(y-oy*k)+(oy+2*dy)*k];
  }
  const ox=f.cell[5],oy=f.cell[6];
  return [Math.round(x+f.left)+(ox+mark[0])*Math.round(f.w*f.k)/f.w,
          Math.round(y+f.top)+(oy+mark[1])*Math.round(f.h*f.k)/f.h];
 }
 const h=armorSize*(t.scale||.9);
 const ally=window.actorTakes?.launcherPoint?.(t.skin,row,[Math.round(x),Math.round(y)],h);
 if(ally)return ally;
 const [dx,dy]=mark||launcherSockets.FieldCombat[row];
 return [x+dx*h/62,y+dy*h/62];
}

// Freeze both points before hit reactions, then publish only a confirmed
// discharge. Nothing in the painter advances combat, plays sound or rolls.
function rocketAim(t,target,a){
 if(!t||!target)return;
 const row=t===player?heading(player.dir,player.row):t.dir??toward(target.x-t.x,target.y-t.y);
 const [sx,sy]=launcherOrigin(t,row,a);
 const [tx,ty]=target===player?[player.x,player.y-armorSize*.56]:targetAimPoint(target,a?.high,a?.part);
 return {row,sx,sy,tx,ty,from:t.y,to:target.y,missLift:armorSize*(target===player?.36:.38)};
}
// FX03. A reaction owns the victim until both the registered fall and the
// straight path finish. The shooter's recovery runs alongside it. Neither
// drawing nor loading an image can extend a turn.
function impactReactions(){
  const step=.1; // CE artGetFramesPerSecond fallback when no FRM rate is available.
  let owner,room,zone,session;
  const tracks=new Map();
  function clear(){
    tracks.clear();
    owner=state.combat;room=state.room;zone=window.ACTIVE_ZONE_ID;session=window.mapperSession;
  }
  function sync(){
    if(owner!==state.combat||room!==state.room||zone!==window.ACTIVE_ZONE_ID||
       session!==window.mapperSession||!state.combat?.active)clear();
  }
  function clips(t,front){
    const skin=t===player?playerSkin():t.skin;
    if(t.isFoe||skin==='Radscorpion')return {family:'scorpion',fall:9,rise:9};
    const body=typeof humanFrames==='object'&&humanFrames[skin];
    const name=front?'Forward':'Back',up=front?'RiseChest':'RiseBack';
    if(body?.['body/'+name]&&body['body/'+up])
      return {family:'human',fall:body['body/'+name].length,rise:body['body/'+up].length};
    const city=window.fieldMotion?.fallCounts?.(skin,name,up);
    if(city)return {family:'city',...city};
    // Some banks (notably 109) have the two down poses and the recoveries
    // but no falling strip. Only use that actor's own exposures.
    const counts=window.sheetCast?.fallCounts?.(t,front);
    if(counts)return {family:'sheet',...counts};
    return {family:'hit',fall:0,rise:0};
  }
  function riseTime(t,otherwise){
    if(reduced)return otherwise;
    return clips(t,!!t.faceDown).rise*step||otherwise;
  }
  // On the classic grid E/W spans 32 pixels and the four obliques span
  // 16 x 12. CE walks the dominant axis four pixels per animation tick.
  function pathTime(start,end){
    return step*Math.max(Math.abs(end.x-start.x)*8/HEX_DX,Math.abs(end.y-start.y)*4/HEX_DY);
  }
  function begin(a,t,from,to,terminal=false){
    sync();
    if(reduced||!owner?.active||tracks.has(t)||t.downed||t.terminalPose||t.death)return;
    const row=t===player?heading(player.dir,player.row):t.isFoe?adultRow31(t):t.dir??2;
    const incoming=toward(t.x-from.x,t.y-from.y);
    const gap=Math.abs(row-incoming);
    const front=t.prone?!!t.faceDown:gap<=1||gap===5;
    const profile=clips(t,front);
    if(terminal&&profile.family!=='sheet')return;
    const start=rocketCell(t);
    const travel=to?pathTime(start,to):0;
    // Without a registered fall the existing hit response is safer
    // than translating an upright idle for the length of the path.
    if(!profile.fall)return;
    const rec={...profile,action:a,t,row,front,terminal,age:0,travel,to,
      x:t.x,y:t.y,grounded:!!t.prone,pending:true};
    tracks.set(t,rec);
  }
  function position(m,final){
    const {t,to}=m;
    if(!to||!m.travel)return;
    // Preserve the distance and time of every node. Ease just the last
    // four classic pixels to a stop. Signed pins stay in the actor atlas.
    let u=final?1:Math.min(1,m.age/m.travel);
    const tail=step/m.travel;
    if(u>1-tail&&u<1){
      const p=(u-1+tail)/tail;
      u=1-tail+tail*(p+p*p-p*p*p);
    }
    t.x=u===1?to.x:m.x+(to.x-m.x)*u;
    t.y=u===1?to.y:m.y+(to.y-m.y)*u;
    t.cell=u===1?to:activeNearest(t.x,t.y);
    if(t.isNpc)syncNpcVisual(t);
    if(t.isFoe)positionFoe();
  }
  // Called after all damage, collision reservations, critical flags and
  // knockdown decisions have settled, before the first impact paint.
  function commit(){
    for(const m of tracks.values()){
      if(!m.pending)continue;
      m.pending=false;
      const t=m.t;
      if(t.dead&&!m.terminal||t.downed||t.terminalPose||t.death){
        tracks.delete(t);continue;
      }
      m.hold=!!(m.terminal||t.prone||t.ko);
      if(m.hold&&!m.grounded&&!t.isFoe){t.faceDown=m.front;t.downDir=m.row}
      m.floor=Math.max(m.travel,m.grounded?0:m.fall*step);
      m.end=m.floor+(m.hold?0:m.rise*step);
      position(m,false);
    }
  }
  function tick(dt){
    sync();
    for(const m of tracks.values()){
      if(m.pending)continue;
      const t=m.t;
      m.age+=dt;
      const interrupted=t.dead&&!m.terminal||t.downed||t.terminalPose||t.death;
      const done=interrupted||reduced||m.age+1e-7>=m.end||m.action!==owner.action;
      // A new terminal animation owns the point of interruption.
      if(!interrupted&&m.age-dt<m.travel)position(m,done);
      if(done)tracks.delete(t);
    }
  }
  function sample(t){
    const m=tracks.get(t);
    if(!m||m.pending||owner!==state.combat||reduced)return;
    const {family,age,row,front,fall,rise,floor,travel,end}=m;
    const phase=age+1e-7>=floor&&!m.hold?'rise':
      m.grounded||age+1e-7>=fall*step?'down':'fall';
    const elapsed=phase==='rise'?Math.max(0,age-floor):age;
    const count=phase==='rise'?rise:fall;
    const key=phase==='down'||!count?0:Math.min(count-1,Math.floor((elapsed+1e-7)/step));
    const name=phase==='rise'?(front?'RiseChest':'RiseBack'):
      phase==='fall'?(front?'Forward':'Back'):(front?'Prone':'Supine');
    return {family,phase,name,key,row,front,age,travel,floor,end};
  }
  function human(t){
    const f=sample(t);
    if(f?.family==='human')return {pose:'body/'+f.name+':'+f.key,row:f.row};
  }
  function recover(t){
    // The KO timer already consumed this turn. A separate real prone
    // condition still needs the normal AP-gated npcStand next turn.
    if(t.prone||reduced)return false;
    const profile=clips(t,!!t.faceDown);
    if(!profile.rise)return false;
    sync();
    const end=profile.rise*step;
    nextAction('wait',end,{recovered:t});
    tracks.set(t,{...profile,t,action:owner.action,row:t.downDir??t.dir??2,
      front:!!t.faceDown,age:0,floor:0,travel:0,end});
    return true;
  }
  function scorpion(t){
    const f=sample(t);
    if(f?.family==='scorpion')return f.phase==='down'?8:f.phase==='rise'?8-f.key:f.key;
  }
  return {begin,commit,tick,clear,recover,sample,human,scorpion,riseTime,pathTime,
    active:t=>tracks.has(t),busy(){sync();return tracks.size>0}};
}
window.impactMotion=impactReactions();

// FX02. The action owns the discharge and deadline. Presentation is optional.
// Fallout 2 CE item.cc explosionsReset and combat.cc compute_explosion_on_extras.
const rocketSeconds=.26*.68;
const rocketImpacts=new WeakMap();
function rocketHex(a,b){
  // Odd rows are offset by half a column. Measure axial rings on the
  // underlying lattice, never path distance around solid cover.
  const r=Math.round((b.y-a.y)/HEX_DY),q=Math.round((b.x-a.x)/HEX_DX-r/2);
  return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));
}
function rocketPeople(){
  const party=typeof companionsPresentHere2274==='function'?companionsPresentHere2274():[companionPresentHere()];
  return [...new Set([player,...getZoneHumanCombatants(),...party,yardDog.here(),
    foeAlive()?state.combat.foe:null])].filter(t=>t&&!t.dead&&!t.downed&&(t===player?state:t).hp>0);
}
function rocketCell(t){
  return t.cell&&t.cell.x===t.x&&t.cell.y===t.y?t.cell:activeNearest(t.x,t.y);
}
function rocketEnd(source,target,hit,wall,people){
  const start=rocketCell(source),aim=rocketCell(target);
  if(!wall&&hit.hit)return {cell:aim,direct:target};
  // Continue a clean miss beyond the intended hex. Stop at the first
  // blocking object, intervening actor, range limit or last map cell.
  let cell=aim,accidental=null;
  if(!wall){
    const n=Math.max(1,rocketHex(start,aim)),dx=(aim.x-start.x)/n,dy=(aim.y-start.y)/n;
    const occupied=new Map(people.filter(t=>t!==target&&t!==source).map(t=>[rocketCell(t),t]));
    for(let i=n+1;i<=goods.rocketLauncher.weapon.range;i++){
      const x=start.x+dx*i,y=start.y+dy*i;
      const next=activeNearest(x,y);
      if(!next)break;
      wall=window.traceChannel(cell,{x,y},'shot');
      if(wall)break;
      if(Math.abs(next.x-x)>HEX_DX*.6||Math.abs(next.y-y)>HEX_DY*.7)break;
      cell=next;
      if(occupied.has(cell)){accidental=occupied.get(cell);break}
    }
  }
  if(wall){
    // The trace is on the surface. Start damage rays in the last open
    // hex on the incoming side, including when the surface bisects a tile.
    const dist=Math.max(1,Math.ceil(Math.hypot(source.x-wall.x,(source.y-wall.y)*1.32)*4/HEX_DX));
    cell=start;
    for(let i=1;i<=dist;i++){
      const next=activeNearest(source.x+(wall.x-source.x)*i/dist,source.y+(wall.y-source.y)*i/dist);
      if(!next||window.traceChannel(source,next,'shot')||window.traceChannel(source,next,'damage'))break;
      cell=next;
    }
  }
  return {cell,wall,accidental};
}
function rocketVictims(cell,direct,source,people,radius=goods.rocketLauncher.weapon.aoe){
  const around=[];
  for(const t of new Set(people)){
    if(t===direct)continue;
    const at=rocketCell(t);
    if(!at)continue;
    const distance=Math.max(0,rocketHex(cell,at)-Number(!!t.multiHex));
    if(distance>radius||t.shootThrough||window.traceChannel(cell,t,'damage'))continue;
    const angle=Math.atan2((at.y-cell.y)/HEX_DY,(at.x-cell.x)/HEX_DX);
    around.push({t,distance,order:(angle+Math.atan2(1,.5)+Math.PI*2)%(Math.PI*2)});
  }
  around.sort((a,b)=>a.distance-b.distance||a.order-b.order);
  // CE keeps six secondary defenders. The attacker's backwash has
  // its own damage slot and never consumes an extra defender slot.
  const list=direct?[direct]:[];
  let extras=0;
  for(const v of around){
    if(v.t!==source&&extras++>=6)continue;
    list.push(v.t);
  }
  return list;
}
function rocketDamage(source,t,ammoType,mode){
  const w=goods.rocketLauncher.weapon,def=t===player?state:t;
  const lo=mode?.minDamage??w.min,hi=mode?.maxDamage??w.max;
  const raw=lo+Math.floor(Math.random()*(hi-lo+1));
  if(source===player)return applyAmmoAndTraitsDamage21(mode,raw,def.dt??0,false,state.profile,def);
  const ammo=AMMO21[ammoType]||{};
  const {dt,dr}=defenseForType2274(def,'explode',def.dt??0,def.dr??0);
  return Rules.normalDamage(raw,{dt,dr},{ammo,difficulty:combatSettings2274(source).damage});
}
function rocketTiles(cell,wall){
  // Keep the first burst on the actual surface. Ring and damage rays
  // start from the last open cell, never on the far side of a wall.
  return [wall||cell,...cell.near.filter(p=>!window.traceChannel(cell,p,'damage'))]
    .map(p=>({x:p.x,y:p.y}));
}
function rocketWarm(center){
  const people=rocketPeople();
  if(center)people.sort((a,b)=>rocketHex(a,center)-rocketHex(b,center));
  window.fieldMotion?.primeRocket?.(people);
}
function rocketFire(a,source,target,hit,ammoType,wall){
  const c=state.combat;
  if(!source||!target||source.dead||source.downed||target.dead||a.contact)return;
  const people=rocketPeople(),aim=rocketAim(source,target,a);
  const end=rocketEnd(source,target,hit,wall,people);
  const cell=end.cell;
  if(!end.direct){
    aim.tx=end.wall?.x??cell.x;
    aim.ty=end.wall?end.wall.y-armorSize*.52:cell.y-16;
    aim.to=end.wall?.y??cell.y;
  }
  const targets=rocketVictims(cell,end.direct||end.accidental,source,people);
  window.fieldMotion?.primeRocket?.(targets);
  const victims=targets.map(t=>({t,hit:t===end.direct?hit:{
    hit:true,critical:false,damage:rocketDamage(source,t,ammoType,a.mode)}}));
  const shot={a,source,target,cell,victims,hit,wall:end.wall,age:0,origin:{x:source.x,y:source.y},
    reaction:a.rocketReaction||a.reaction,
    zone:window.ACTIVE_ZONE_ID,room:state.room,session:window.mapperSession};
  a.contact=true;a.fired=1;a.pending=null;a.reaction=null;
  rocketImpacts.set(c,shot);
  audio.play(weaponSfx2274('rocketLauncher').fire);
  window.rocketFlights.release(aim,hit,end.wall,rocketTiles(cell,end.wall));
}
function rocketRelease(a){
  const mine=a.kind==='pistol',c=state.combat;
  if(mine&&state.sneak)stopSneak2274();
  const source=mine?player:a.attacker,target=mine?a.target||activeTarget()||c.foe:a.mark||player;
  if(!source||source.dead||source.downed||!target||target.dead||
     a.mark&&!window.mapperSession?.sides?.legal(source,target,goods.rocketLauncher.weapon)){
    a.contact=true;a.reaction=null;a.result={blocked:true,hit:false,damage:0};return;
  }
  const wall=a.wall||window.traceChannel(source,target,'shot');
  const hit=wall?{hit:false,damage:0,blocked:true}:a.rocketRoll||a.pending||weaponStrike(a.mode,a.part,state.profile,Math.random,target);
  // NPCs roll on commitment, but the magazine still belongs to the
  // firing actor until the release key.
  if(a.reserveRocket){
    if(source.rounds==null)source.rounds=0;
    if(!source.rounds){a.contact=true;a.result={hit:false,blocked:true,damage:0};return}
    if(window.mapperSession?.tactics)mapperSession.tactics.consume(source,goods.rocketLauncher.weapon);
    else source.rounds--;
  }
  if(hit.fumble){
    a.pending=hit;
    return makeImpact(a);
  }
  if(mine)(a.mag||weaponState('rocketLauncher')).rounds-=a.mode.shots;
  rocketFire(a,source,target,hit,a.mode?.ammoType||a.rocketAmmo,wall);
  if(mine)renderSlot();
}
function rocketPush(t,from,damage,a,reserved=new Set(),weapon=null,explosive=true){
  const start=rocketCell(t);
  if(!start||t.multiHex||t.noKnockback||t.dead||t.downed)return;
  const dir=toward(start.x-from.x,start.y-from.y);
  const steps=forceDistance2274(damage,weapon,t,explosive,
    t===player&&typeof hasPerk2274==='function'&&hasPerk2274('stonewall'));
  if(!steps)return;
  let dest=start;
  for(let n=steps;n>0;n--){
    const p=dest.near.find(v=>toward(v.x-dest.x,v.y-dest.y)===dir);
    if(!p||reserved.has(p)||window.isPointOnExit2274?.(p)||
       window.traceChannel(dest,p,'move')||!freeGround(p,t))break;
    reserved.add(p);
    dest=p;
  }
  window.impactMotion.begin(a,t,from,dest===start?null:dest);
  if(dest===start)return;
  t.cell=dest;t.x=dest.x;t.y=dest.y;
  if(t.isNpc){t.moved=true;delete t.escape;syncNpcVisual(t)}
  spawnFloat16(t,'KNOCKBACK!','knockback');
}
function rocketDeath(t,hit,before,shot,explode){
  const {source,a}=shot,ally=source===state.companion,credit=source===player||ally;
  if(t===player){
    const incoming={kind:'npcShoot',weapon:'rocketLauncher',attacker:source,contact:true,
      result:explode?{...hit,damageType:'explosive'}:hit,reaction:a.reaction};
    maleMotion.lethal(incoming,before);
    window.fieldMotion?.struck(incoming,before,a);
    audio.play(explode?'deathExplode':humanDeathSfx2274(state.combat.death,incoming,hit));
    return;
  }
  if(allCompanions2274().includes(t)){
    t.downed=true;t.hitT=.28;
    spawnFloat16(t,'DOWNED!','fumble');
    update(t.name+' is down. Use a Stimpak or Doctor.');return;
  }
  if(t.isFoe){
    t.downAtDeath31=!!t.prone;t.deathRow=t.downRow31??toward(source.x-t.x,source.y-t.y);
    t.fallT=0;t.engaged=false;audio.play('death');
    if(credit&&!state.foeXP){state.foeXP=true;awardXP21(110,'defeating the radscorpion')}
    return;
  }
  if(!t.isNpc||t.dead)return;
  Object.assign(t,{dead:true,hostile:false,fallT:0,attackPose:null});
  roadImpact.settle(t,rocketHex(shot.cell,rocketCell(t))?shot.cell:shot.origin);
  if(explode)window.fieldMotion?.fragment(t);
  const cue=t.terminalPose==='Explode'?'deathExplode':t.isRat||t.isDog||t.isWild?'impact':
    t.skin==='Radscorpion'?'death':'defeat';
  audio.play(cue);
  if(credit&&t!==source){
    const extra=playerKillConsequences(t,ally?source.name:'');
    if(extra)update(extra);
  }else{t.xpGiven=true;syncSharedPersona2274(t);syncNpcVisual(t)}
}
function rocketLand(shot){
  const {a,source,target,cell,victims,hit,wall}=shot,c=state.combat;
  const party=source===player||source===state.companion;
  a.result=hit;a.arrived=true;a.rocketAt=a.t;a.wall=wall;
  const name=source===player?'You':source.name;
  audio.play('explosion');
  if(party&&!wall&&!victims.some(v=>v.t===target))engageTarget(target);
  if(wall){spawnFloat16(wall,'BLOCKED','bark');update((wall.name||'Cover')+' stops the rocket.')}
  else if(!hit.hit){spawnFloat16(target,'MISS','miss');update(name+(source===player?' miss.':' misses.'))}
  const {origin}=shot;
  // Resolve the entire set against pre-displacement positions. Set all
  // HP before any witness, XP, death or movement callback observes it.
  for(const v of victims){
    const t=v.t,hp=t===player?state:t;
    v.before=hp.hp;
    if(party&&t!==player&&t!==state.companion)engageTarget(t);
    hp.hp=Math.max(0,hp.hp-v.hit.damage);
    v.died=v.before>0&&hp.hp===0;
    v.at=rocketCell(t);
  }
  for(const v of victims){
    const {t,hit:result,before,died}=v,damage=result.damage;
    const label=t===player?'You':t.name||'Radscorpion';
    spawnFloat16(t,damage?'−'+damage:'BLOCK',result.critical?'crit':t===player?'enemy':'info');
    if(t.isDog&&!t.roadDog)yardDog.react(true);
    if(t===player){
      a.reaction=shot.reaction&&hit.hit?shot.reaction:'hit1';
      if(!damage)audio.play('armorClang');
    }
    noteWound2274(source,t,result);
    if(died)recordKill2274(t,source);
    if(died){
      rocketDeath(t,result,before,shot,damage>=45||source===player&&hasTrait21('bloodyMess'));
      if(t.dead&&t.isNpc){
        t.fallDone=true;
        a.rocketFall=Math.max(a.rocketFall||0,window.fieldMotion?.endTime(t)??.72);
      }
    }else if(damage>0){
      if(t!==player){
        roadImpact.flash(t,rocketHex(v.at,cell)?cell:origin);
        window.actorTakes?.noteImpact?.(t,source,a);
      }
    }
    if(t===state.companion&&a.kind==='wait')
      window.actorTakes?.exchange?.(a,source,t,'rocketLauncher',result);
    update(label+(t===player?' take ':' takes ')+damage+' explosive damage.'+(died&&t!==state.companion?' Killed.':''));
  }
  // Keep initial occupancy and every traversed cell for this impulse.
  // Later victims cannot move through an earlier victim's vacated hex.
  const reserved=new Set(victims.map(v=>v.at));
  for(const v of victims){
    const {t,hit:result,at}=v;
    const from=rocketHex(at,cell)?cell:origin;
    if(v.died){
      if(t.dead&&t.isNpc)window.impactMotion.begin(a,t,from,null,true);
      continue;
    }
    if(!result.damage)continue;
    rocketPush(t,from,result.damage,a,reserved);
    if(result.effect==='ko')window.impactMotion.begin(a,t,from,null);
  }
  if(source===player&&!wall)window.mapperSession?.tactics?.pressure(a,target);
  if(!party&&(source.dead||source.downed))c.enemyAP=0;
  const witnesses=victims.map(v=>v.t);
  if(!wall&&!witnesses.includes(target))witnesses.push(target);
  witnessImpact(witnesses,source,true,wall?target:null);
  renderSlot();renderVitals();
}
function rocketTick(c,dt){
  const shot=rocketImpacts.get(c);
  if(!shot)return;
  if(!c.active||shot.zone!==window.ACTIVE_ZONE_ID||shot.room!==state.room||shot.session!==window.mapperSession){
    rocketImpacts.delete(c);return;
  }
  c.action=shot.a;
  if((shot.age+=dt)<rocketSeconds)return;
  rocketImpacts.delete(c);
  rocketLand(shot);
}

function rocketPresenter(){
 const flight=rocketSeconds,blast=.384;
 let live=[],owner,zone,room,session;
 function clear(){
  live=[];owner=state;zone=window.ACTIVE_ZONE_ID;room=state.room;session=window.mapperSession;
 }
 function sync(){
  if(owner!==state||zone!==window.ACTIVE_ZONE_ID||room!==state.room||session!==window.mapperSession)clear();
 }
 function release(aim,result,wall,tiles){
  if(!aim||!result||result.fumble||result.blocked&&!wall)return;
  sync();
  const shot={...aim,tiles,age:0,explode:!!(tiles||wall||result.hit)};
  if(wall){
   shot.tx=wall.x;shot.ty=wall.y-armorSize*.52;shot.to=wall.y;
  }else if(!tiles&&!result.hit)shot.ty-=shot.missLift;
  if(live.length>=16)live.shift();
  live.push(shot);
 }
 function tick(dt){
  sync();
  if(live.length)live=live.filter(s=>(s.age+=dt)<flight+(s.explode?blast:0)+(s.tiles?.length>1?.096:0));
 }
 function paint(g,s,u){
  const {sx,sy,tx,ty,row,age}=s;
  if(age>=flight){
   if(!reduced)window.fieldMotion?.detonation(g,s,tx,ty,age-flight);
   return;
  }
  const dx=tx-sx,dy=ty-sy,x=sx+dx*u,y=sy+dy*u;
  const len=Math.hypot(dx,dy)||1,nx=dx/len,ny=dy/len;
  const size=armorSize/148;
  g.save();
  if(!reduced){
   // Resample the wake in world space. A skipped paint cannot extend it.
   const tail=(row===1||row===4?11:7)*size;
   const span=Math.min(70*size,len*.32);
   for(let i=6;i>=0;i--){
    const back=tail+span*i/6;
    if(back>len*u)continue;
    g.fillStyle='rgba(171,159,138,'+(.53-.072*i)+')';
    g.beginPath();g.arc(x-nx*back,y-ny*back-i*i*.14*size,(3+i*.65)*size,0,2*Math.PI);g.fill();
   }
   g.translate(x,y);g.rotate(Math.atan2(dy,dx));g.scale(size,size);
   g.fillStyle='#e08132';g.beginPath();g.moveTo(-tail/size-13,0);g.lineTo(-4,-3.4);g.lineTo(-4,3.4);g.fill();
   g.fillStyle='#fff0a3';g.fillRect(-tail/size-5,-1.4,9,2.8);
  }
  g.restore();
  if(!window.actorTakes?.rocket?.(g,row,x,y)){
   g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));g.scale(size,size);
   g.fillStyle='#413c2e';g.fillRect(-9,-3,17,6);
   g.fillStyle='#b4ac82';g.fillRect(-8,-2,14,2);g.restore();
  }
 }
 function enqueue(list,g){
  sync();
  for(const s of live){
   const u=Math.min(1,s.age/flight);
   if(s.tiles&&u===1){
    if(!reduced)s.tiles.forEach((p,i)=>{
     const age=s.age-flight-(i?.096:0);
     if(age>=0&&age<blast)list.push({y:p.y+1,draw:()=>
       window.fieldMotion?.detonation(g,s,p.x,p.y-16,age,2.65)});
    });
    continue;
   }
   list.push({y:s.from+(s.to-s.from)*u+1,draw:()=>paint(g,s,u)});
  }
 }
 return {release,tick,enqueue,clear,get active(){return !!live.length}};
}
window.rocketFlights=rocketPresenter();
// PID 396. Stage from the private palette, directional FRM and primary ACMs.
// The contact clock and combat results remain owned by makeImpact.
const yk32Pack=null;
const yk32Art=typeof Image==='function'?new Image():null;
async function prepareYK32(){
 if(!yk32Pack)return;
 yk32Art.src='data:image/png;base64,'+yk32Pack.art;
 await yk32Art.decode();
 for(const [id,[rate,encoded]] of Object.entries(yk32Pack.clips)){
  const bytes=Uint8Array.from(atob(encoded),v=>v.charCodeAt(0));
  const pcm=Float32Array.from(new Int16Array(bytes.buffer),v=>v/32768);
  audio.bank.clips.set(id,{id,rate,channels:[pcm]});
  audio.bank.buffers.delete(id);
 }
}
// The electrical packet occupies one existing shot interval. Its contact
// cue and colour burst share the same point on that clock.
const pulseFlight=.68;
function drawYK32(row,x,y,tx,ty,age,life,contact){
 if(!yk32Pack||age<0||age>=life)return;
 const seq=yk32Pack.cells[row],t=age/life;
 const [u,v,w,h]=seq[Math.min(seq.length-1,Math.floor(t*seq.length))];
 const travel=Math.min(1,t/pulseFlight),fade=Math.max(0,(t-pulseFlight)/(1-pulseFlight));
 const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy)||1;
 const cx=x+dx*travel,cy=y+dy*travel,z=armorSize/66;
 const r=armorSize*(reduced?.045:.105),strength=(1-fade)*(reduced?.65:1);
 ctx.save();
 ctx.globalCompositeOperation='lighter';
 ctx.lineCap='round';
 ctx.lineJoin='round';
 function glow(px,py,size,power){
   const g=ctx.createRadialGradient(px,py,0,px,py,size);
   g.addColorStop(0,'#f9edff');
   g.addColorStop(.21,'#b666ff');
   g.addColorStop(.54,'rgba(104,25,242,.48)');
   g.addColorStop(1,'rgba(74,4,196,0)');
   ctx.globalAlpha=power;
   ctx.fillStyle=g;
   ctx.fillRect(px-size,py-size,2*size,2*size);
 }
 if(t<.27)glow(x,y,r*1.8,(1-t/.27)*strength);
 // A short, deterministic filament in the local ray frame. The tail
 // retracts on arrival and cannot extend behind a nearby muzzle.
 const tail=Math.min(travel*len,r*3.7)*(1-fade);
 if(tail>0&&!reduced){
   ctx.beginPath();
   ctx.moveTo(cx,cy);
   for(let i=1;i<=8;i++){
     const along=tail*i/8;
     const bend=Math.min(r*.34,tail*.14)*Math.sin(i*4+t*31)*Math.sin(i*Math.PI/8);
     ctx.lineTo(cx-(dx*along+dy*bend)/len,cy-(dy*along-dx*bend)/len);
   }
   ctx.globalAlpha=strength*.7;
   ctx.strokeStyle='#8225ff';ctx.lineWidth=r*.51;ctx.stroke();
   ctx.strokeStyle='#e4cbff';ctx.lineWidth=r*.13;ctx.stroke();
 }
 // Retain ELECT's directional palette and silhouette over the halo.
 glow(cx,cy,1.66*r,.69*strength);
 ctx.globalCompositeOperation='source-over';
 ctx.imageSmoothingEnabled=false;
 ctx.globalAlpha=1-fade;
 ctx.drawImage(yk32Art,u,v,w,h,cx-z*w/2,cy-z*h/2,z*w,z*h);
 ctx.globalCompositeOperation='lighter';
 glow(cx,cy,r*.62,strength);
 if(contact&&t>=pulseFlight){
   glow(tx,ty,r*(1.6+fade),strength);
   if(!reduced){
     ctx.globalAlpha=strength;
     ctx.lineWidth=r*.12;ctx.strokeStyle='#dcadff';
     ctx.beginPath();
     for(let i=0;i<7;i++){
       const a=row+i*2.4,b=r*(.82+fade*1.45)*(i%2?.72:1);
       ctx.moveTo(tx+Math.cos(a)*b*.25,ty+Math.sin(a)*b*.25);
       ctx.lineTo(tx+Math.cos(a+.28)*b*.58,ty+Math.sin(a+.28)*b*.58);
       ctx.lineTo(tx+Math.cos(a)*b,ty+Math.sin(a)*b);
     }
     ctx.stroke();
   }
 }
 ctx.restore();
}
function yk32Impact(owner,wall){
 // A clear miss has no contact cue. Walls retain their material sound.
 const tag=String(wall?.material||'').toLowerCase();
 const clip=['metal','plastic','glass'].includes(tag)?'Metal':tag==='wood'?'Wood':
  ['stone','cement','dirt'].includes(tag)?'Stone':wall?null:'Flesh';
 if(clip)setTimeout(()=>{if(state===owner&&audio.enabled)audio.play('yk32'+clip)},Math.round(.26*pulseFlight*1000));
}
function flash18(a){
 if((a?.kind==='npcShoot'?a.weapon:a?.mode?.weapon)==='rocketLauncher')return;
 if(!a||!a.contact)return;
 if(a.wall && !goods[a.kind==='npcShoot'?a.weapon:a.mode?.weapon]?.weapon?.energy){
   const age=a.t-a.wind;
   if(age>=0&&age<.3){
     ctx.save();ctx.translate(a.wall.x,a.wall.y-armorSize*.54);
     ctx.globalAlpha=1-age/.3;ctx.strokeStyle='#ffe6ab';ctx.lineWidth=2;
     ctx.beginPath();
     for(let i=0;i<6;i++){
       const r=reduced?3:age*62+2;
       ctx.moveTo(Math.cos(i)*r,Math.sin(i)*r);
       ctx.lineTo(Math.cos(i)*(r+6),Math.sin(i)*(r+6));
     }
     ctx.stroke();ctx.restore();
   }
 }
 if(a.kind==='npcShoot'){
  const w=goods[a.weapon]?.weapon;
  if(!w?.energy)return;
  const age=a.t-a.wind,plasma=w.energy==='plasma',life=energyShotLife2274(a.weapon)||(plasma?.34:.26);
  if(age<0||age>=life)return;
  const att=a.attacker;
  const [sx,sy]=maleMotion.guardMuzzle(a)||[att.x,att.y-armorSize*.62];
  const tx=(a.wall||player).x,ty=(a.wall||player).y-armorSize*(a.wall||a.result?.hit?.56:.92);
  if(a.weapon==='pulsePistol'){
    if(a.result?.fumble||(!a.wall&&a.result?.blocked))return;
    const end=a.wall||a.mark||player;
    const [ex,ey]=a.mark&&!a.wall?targetAimPoint(end,a.high,a.part):[tx,ty];
    const miss=a.mark&&!a.wall&&!a.result?.hit?armorSize*.38:0;
    return drawYK32(toward(end.x-att.x,end.y-att.y),sx,sy,ex,ey-miss,age,life,!!(a.wall||a.result?.hit));
  }
  drawEnergyShot2274(sx,sy,tx,ty,age,life,plasma,!!(a.wall||a.result?.hit));
  return;
 }
 if(a.kind!=='pistol')return;
 const w=goods[a.mode.weapon].weapon;
 if(w.energy){
   if(a.result?.fumble)return;
   const age=a.t-a.wind,plasma=w.energy==='plasma',life=energyShotLife2274(a.mode.weapon)||(plasma?.34:.26);
   if(age<0||age>=life)return;
   const [x,y]=(a.muzzlePt ||= flashPoint18(a));
   const f=a.target||activeTarget()||state.combat.foe;
   const [tx,targetY]=targetAimPoint(a.wall||f,a.high,a.part),ty=targetY-(a.wall||a.result?.hit?0:armorSize*.38);
   if(a.mode.weapon==='flamer'&&window.actorTakes?.streaming?.(a))return;
   if(a.mode.weapon==='pulsePistol'){
     const end=a.wall||f;
     return drawYK32(toward(end.x-player.x,end.y-player.y),x,y,tx,ty,age,life,!!(a.wall||a.result?.hit));
   }
   drawEnergyShot2274(x,y,tx,ty,age,life,plasma,!!(a.wall||a.result?.hit));
   return;
 }
}

const goods = {
  metal:{name:'Metal Armor',kind:'Armor',skin:'Metal',pid:2,weight:35,value:1100,ac:10,dt:4,dr:30,st:0,equippable:false,
   resist:{normal:[4,30],laser:[6,75],fire:[4,10],plasma:[4,20],electrical:[0,0],explosive:[4,25]},
   description:'Spiked steel plates. Heavy, with strong laser protection.'},
  pistol:{weapon:{animationCode:5,failureClass:2,min:5,max:12,range:25,capacity:12,ammo:['ammo','ammoAP'],skill:'smallGuns'},name:'10mm pistol',kind:'Small Guns',verb:'SHOOT',weight:3,value:250,minST:3,description:'Colt 6520 10mm autoloader. Dmg 5–12, Rng 25, Min ST 3. Press D for aimed fire or reload. R reloads directly.'},
  ammo:{name:'10mm JHP rounds',kind:'Ammo',box:24,weight:1,value:75/24,equippable:false,description:'Jacketed hollow-point 10mm rounds. Target DR +25%, Dmg ×2.'},
  ammoAP:{name:'10mm AP rounds',kind:'Ammo',box:24,weight:1,value:100/24,equippable:false,description:'Armor-piercing 10mm rounds. Target DR −25%, Dmg ×0.5.'},
  power: {name:'T-51b power armor',kind:'Armor',skin:'T51b',weight:85,value:12500,radRes:30,ac:25,dt:12,dr:40,st:3,equippable:false,
    resist:{normal:[12,40],laser:[18,80],fire:[12,60],plasma:[10,40],electrical:[12,40],explosive:[20,50]},
    description:'Powered servos add 3 Strength. The sealed plates absorb heavy blows.'},
  leather: {name:'Leather armor Mk I',kind:'Armor',skin:'Leather',weight:8,value:700,ac:15,dt:2,dr:25,st:0,equippable:false,
    resist:{normal:[2,25],laser:[0,20],fire:[0,20],plasma:[0,10],electrical:[0,30],explosive:[0,20]},
    description:'A stitched leather vest with reinforced shoulders.'},
  jacket: {name:'Leather jacket',kind:'Armor',skin:'Jacket',weight:5,value:250,ac:8,dt:0,dr:20,st:0,equippable:false,
    resist:{normal:[0,20],laser:[0,20],fire:[0,10],plasma:[0,10],electrical:[0,30],explosive:[0,20]},
    description:'A tough leather jacket with a worn collar.'},
  combat: {name:'Combat armor',kind:'Armor',skin:'Combat',weight:20,value:6500,radRes:20,ac:20,dt:5,dr:40,st:0,equippable:false,
    resist:{normal:[5,40],laser:[8,60],fire:[4,30],plasma:[4,50],electrical:[2,50],explosive:[6,40]},
    description:'Interlocking plates over a padded undersuit.'},
  shot: {name:'Stimpak', cell:0, verb:'USE', heal:20, healMin:10, weight:0, value:175, kind:'Medical', description:'Restores 10–20 HP. The needle is clean and the seal is intact.'},
  super: {name:'Super Stimpak', cell:4, verb:'USE', heal:75, weight:1, value:350, kind:'Medical', description:'Restores up to 75 HP. Delayed damage of 3 HP, then 6 HP. A scuffed leather cuff holds the injector in place.'},
  soda: {name:'Nuka-Cola', weight:0, value:3, dose:{pid:106,risk:10,onset:30,withdraw:{}}, cell:1, verb:'DRINK', heal:5, kind:'Drink', description:'Still fizzy after all these years. Restores up to 5 HP. Can be habit forming.'},
  wrench: {name:'Wrench', weight:4, value:65, cell:2, verb:'USE', kind:'Tool', equippable:true, targetUse:true, description:'Heavy water-detail wrench. Fits the Annex bolts and the Gecko manifold.'},
  radio: {name:'Field radio', weight:6, value:350, cell:5, verb:'TUNE', kind:'Electronics', description:'The speaker crackles on the station frequency. Tune in for news and clues.'},
  key: {name:'Station key', cell:3, verb:'USE', kind:'Access', description:'Unlock the handwheel or access the terminal once the main pump is primed.'},
  tag: {name:'Service tag', verb:'READ', kind:'Maintenance', description:'A drop of water marks the reserve line. The reverse is stamped 6 BAR.'},
  tail: {name:'Scorpion tail', verb:'INSPECT', kind:'Barter', weight:20, value:10, equippable:false,
    description:'A heavy, armored radscorpion tail. The venom sac is still intact. A doctor could use it to make an antidote.'}
};
function newLoadout(){
  return {hp:65,maxHP:90,baseStrength:5,armor:"power",ac:35,dt:12,dr:40,hands:[null,null],reserved:[0,0],poison:0,sneak:false,tookDose:false,firstAidUses:3,doctorUses:3,treatmentHistory:{},picked:false,persuaded:false,active:0,rounds:12,ammoType:'ammo',gunMode:0,caps:150,crippled:null,clockMin:360,xpEarned:0,levelUps:0,foeXP:false,traits:[],drops:[],cacheBag:null,merchants:null,bag:{shot:2,radio:1,power:1,leather:1,jacket:1,combat:1,metal:1,ammo:24,pistol:1},searched:false};
}
function protection(s,id=s.armor){
  const a=goods[id];
  const tough=(typeof perkRank2274==='function'?perkRank2274('toughness',s):0)*10;
  const psychoDr=typeof chemMod2274==='function'?chemMod2274('dr',s):0;
  const dodge=(typeof hasPerk2274==='function'&&hasPerk2274('dodger',s))?5:0;
  const effAg=typeof effectiveStat2274==='function'?effectiveStat2274('agility',s):(s.profile?.agility??10);
  const rawSt=typeof baseStrength2274==='function'?baseStrength2274(s):(s.baseStrength??5);
  const baseAC=(typeof hasTrait21==='function'&&hasTrait21('kamikaze',s?.profile))?0:effAg;
  return {ac:baseAC+(a?.ac??0)+dodge,dt:(a?.dt??0)+(s.story?.reclamation_clamp==='leg'?1:0),dr:Math.min(90,(a?.dr??0)+tough+psychoDr),
    strength:Math.min(10,Math.max(1,rawSt+(a?.st??0)))};
}
function playerSkin(){return goods[state.armor]?.skin || 'Vault'}
function outfit(){return goods[state.armor]?.name || 'Vault 13 suit'}
function wear(s,id){
  if(id===s.armor || (id!==null && (!Object.hasOwn(goods,id)||goods[id].kind!=='Armor'||!(s.bag[id]>0))))return false;
  if(s.combat?.active&&(s.combat.turn!=='player'||s.combat.action))return false;
  const rawSt=typeof baseStrength2274==='function'?baseStrength2274(s):(s.baseStrength??5);
  const {ac,dt,dr,strength}=protection(s,id);
  s.baseStrength=rawSt;
  s._lastArmorStrength=strength;
  Object.assign(s,{armor:id,ac,dt,dr});
  // Keep s.profile.strength at natural baseStrength so removing armor restores the exact starting rating.
  // effectiveStat2274('strength') applies goods[s.armor].st dynamically everywhere.
  if(s.profile)s.profile={...s.profile,strength:rawSt};
  if(s.combat)s.combat.modes=[0,0];
  return true;
}
function order(s){return Object.keys(goods).filter(id=>s.bag[id]>0)}
// A hand points to one stack. Moving a stack never changes its quantity.
function handAction(s,index=s.active){
  return s.hands[index] ?? (index===0?'punch':'kick');
}
function equip(s,id,index=s.active){
  if((index!==0&&index!==1)||!Object.hasOwn(goods,id)||goods[id].equippable===false||!(s.bag[id]>0))return false;
  if(goods[id].deviceCharges||magazineCapacity18(goods[id].weapon)){
    migrateLoads2274(s);
    if(s.hands[index]===id)return true;
    const free=freeLoads2274(s,id);
    if(!free.length&&s.hands[1-index]===id)unequip(s,1-index);
    s.handLoad[index]=free[0]??0;s.hands[index]=id;s.reserved[index]=1;
    return true;
  }
  if(s.hands[1-index]===id){s.hands[1-index]=null;if(s.reserved)s.reserved[1-index]=0};
  s.hands[index]=id; if(s.reserved)s.reserved[index]=s.bag[id];
  return true;
}
function unequip(s,index=s.active){
  if((index!==0&&index!==1)||s.hands[index]===null)return false;
  s.hands[index]=null; if(s.reserved)s.reserved[index]=0; if(s.handLoad)s.handLoad[index]=0;
  return true;
}
function cycle(s){s.active=1-s.active}
// A ranged healing effect is rolled only at consumption, never on hover.
function medicalGain2274(item, target, random = Math.random){
  const room = Math.max(0, target.maxHP - target.hp);
  if (!room) return 0;
  const amount = item.healMin == null ? item.heal :
    item.healMin + Math.floor(random() * (item.heal - item.healMin + 1));
  return Math.min(room, amount);
}
function consume(s,id,slot=s.hands.indexOf(id)){
  if(!Object.hasOwn(goods,id)||!(s.bag[id]>0))return 'You have none left.';
  const item=goods[id];
  if(!item.heal)return 'This item is reusable.';
  if(s.hp>=s.maxHP)return 'Already at full health.';
  const gain=medicalGain2274(item,s);
  s.hp+=gain;
  deduct16(s,id,slot);s.bag[id]--;
  if(id==='super'&&typeof queueSuperStimpak2274==='function')queueSuperStimpak2274(s,s);
  if(item.dose&&typeof takeDose2274==='function')takeDose2274(id,s,s);
  if(s.bag[id]===0){for(let h=0;h<s.hands.length;h++)if(s.hands[h]===id){s.hands[h]=null;if(s.reserved)s.reserved[h]=0}}
  return item.name+' · '+'+'+gain+' HP'+(id==='super'?' (backlash warning)':'')+'.';
}
function takeCache(s){
  if(s.searched)return false;
  s.searched=true;
  Object.assign(s.bag,{soda:1,wrench:1,super:1});
  return true;
}
function prime(s,tool){
  if(!s.key||s.primed||tool&&!s.bag.wrench)return false;
  s.primed=true;
  if(!tool)s.hp-=10; // Steam hazard, separate from the chance to hit.;
  return true;
}



// === Build 37 Module 6 ===
// Empty-hand mode selection. Skill is a percentage, not a fraction.
// Reference values: Fallout 2 manual pp. 92–94 and Fallout 2 CE e97087b9
// (combat.cc 6343–6505, interface.cc 1218–1258, item.cc 1665–1714).
// CE's Jab differs from the printed table. Use its 3 AP, +3 damage, 10% roll.
const Unarmed = (() => {
  // Each list is strongest first. Only its best eligible entry appears.
  //                        level  ST  AG  skill   AP  bonus  crit   pierce
  const punch = [
    [
      ['Haymaker',             9,  5,  7,   100,   3,    7,   15],
      ['Hammer Punch',         6,  5,  6,    75,   3,    5,    5],
      ['Strong Punch',         1,  1,  6,    55,   3,    3,    0],
      ['Punch',                1,  1,  1,     0,   3,    0,    0]
    ], [
      ['Piercing Strike',     16,  5,  7,   130,   8,   10,   40,  true],
      ['Palm Strike',         12,  5,  7,   115,   6,    7,   20,  true],
      ['Jab',                  5,  5,  7,    75,   3,    3,   10]
    ]
  ];
  const kick = [
    [
      ['Power Kick',           9,  6,  6,    80,   4,    9,    5],
      ['Snap Kick',            6,  1,  6,    60,   4,    7,    0],
      ['Strong Kick',          1,  1,  6,    40,   4,    5,    0],
      ['Kick',                 1,  1,  1,     0,   3,    0,    0]
    ], [
      ['Piercing Kick',       15,  6,  8,   125,   9,   12,   50,  true],
      ['Hook Kick',           12,  6,  7,   100,   7,    9,   10,  true],
      ['Hip Kick',             6,  6,  7,    60,   7,    7,    0]
    ]
  ];

  function modes(id, profile = {}) {
    const choices = id === 'punch' ? punch : id === 'kick' ? kick : [];
    const { level = 1, strength = 1, agility = 1, unarmed = 0, fastShot = false,
      bonusHthAttacks = false, meleeDamage = Math.max(1, strength - 5) } = profile;
    const effSt = typeof effectiveStat2274 === 'function' ? effectiveStat2274('strength') : strength;
    const effAg = typeof effectiveStat2274 === 'function' ? effectiveStat2274('agility') : agility;
    const effUnarmed = typeof state!=='undefined' && profile===state.profile && typeof skillVal16==='function'
      ? skillVal16('unarmed') : Math.max(unarmed || 0, profile.skills?.unarmed || 0);
    const hasHthPerk = bonusHthAttacks || (typeof hasPerk2274 === 'function' && hasPerk2274('bonusHth'));
    const eligible = ([,lv,st,ag,skill]) =>
      level >= lv && effSt >= st && effAg >= ag && effUnarmed >= skill;
    const result = [];
    for (const [slot, tiers] of choices.entries()) {
      const selected = tiers.find(eligible);
      if (!selected) continue;
      const [name,,,,,cost,bonus,critical,penetrating = false] = selected;
      // 'critical' is an extra roll after an ordinary hit. The raw bounds
      // include the damage bonus. The encounter can apply its own tuning.
      const hthBonus=typeof perkRank2274==='function'?perkRank2274('bonusHthDmg',state)*2:0;
      const liveMelee=Math.max(1,effSt-5)+hthBonus;
      const mode = {
        id, name, secondary: slot === 1, aimed: false, _hthDmgApplied: true,
        ap: Math.max(2, cost - (hasHthPerk ? 1 : 0)), bonus, critical, penetrating,
        minDamage: 1 + bonus + hthBonus, maxDamage: 2 + bonus + liveMelee
      };
      result.push(mode);
      if (!fastShot && !hasTrait21('fastShot',profile)) result.push({ ...mode, aimed: true, ap: mode.ap + 1 });
    }
    return result;
  }
  return Object.freeze({ modes });
})();



// Combat reference e97087b9, default corrections enabled. Each outcome stores
// damage in halves, immediate flags, save stat, modifier, failed-save flags.
// Family rows use six outcomes per site in criticalSite2274 order. The last
// group documents the unused uncalled cells. Play maps uncalled to torso.
const injuryOutcomes2274=[
  [2,0,-1,0,0],[2,32768,-1,0,0],[3,0,-1,0,0],[3,0,2,-8,16],[3,0,2,-8,32],
  [3,0,2,-6,16],[3,0,2,-6,32],[3,0,2,-6,64],[3,0,2,-5,6],[3,0,2,-5,10],
  [3,0,2,-4,6],[3,0,2,-4,10],[3,0,2,-4,16],[3,0,2,-4,32],[3,0,2,-4,64],
  [3,0,2,-4,32770],[3,0,2,-3,2],[3,0,2,-3,4],[3,0,2,-3,8],[3,0,2,-3,16],
  [3,0,2,-3,32],[3,0,2,-2,4],[3,0,2,-2,8],[3,0,2,-2,16],[3,0,2,-2,32],
  [3,0,2,-2,64],[3,0,2,-2,2048],[3,0,2,-1,4],[3,0,2,-1,8],[3,0,2,-1,2048],
  [3,0,2,-1,32770],[3,0,2,0,2],[3,0,2,0,4],[3,0,2,0,8],[3,0,2,0,16],
  [3,0,2,0,32],[3,0,2,0,64],[3,0,2,0,2048],[3,0,2,0,32768],[3,0,2,1,4],
  [3,0,2,1,8],[3,0,5,-3,2],[3,0,5,-2,2],[3,0,5,-1,2],[3,0,5,0,2],
  [3,0,5,0,32768],[3,0,5,0,49152],[3,0,5,1,2],[3,0,5,2,2],[3,0,6,0,2048],
  [3,0,6,3,64],[3,1,-1,0,0],[3,2,-1,0,0],[3,2,2,-5,4],[3,2,2,-3,1],
  [3,2,2,-3,4],[3,2,2,-3,8],[3,2,2,-2,4],[3,2,2,-2,8],[3,2,2,0,1],
  [3,2,2,0,4],[3,2,2,0,8],[3,2,2,4,1],[3,4,-1,0,0],[3,4,5,-1,2],
  [3,6,-1,0,0],[3,8,-1,0,0],[3,8,5,-1,2],[3,10,-1,0,0],[3,16,-1,0,0],
  [3,32,-1,0,0],[3,64,-1,0,0],[3,2048,-1,0,0],[3,2048,2,-3,2],[3,2048,2,-2,2],
  [3,2048,2,0,2],[3,2048,2,3,2],[3,2048,6,3,64],[3,2049,6,2,64],[3,2050,-1,0,0],
  [3,2050,2,2,1],[3,2064,-1,0,0],[3,2080,-1,0,0],[3,32768,-1,0,0],[3,32770,2,-4,0],
  [3,32770,2,0,0],[3,34816,-1,0,0],[4,0,-1,0,0],[4,0,2,-6,48],[4,0,2,-4,4],
  [4,0,2,-4,8],[4,0,2,-4,16],[4,0,2,-4,32],[4,0,2,-4,2048],[4,0,2,-3,2],
  [4,0,2,-3,16],[4,0,2,-3,32],[4,0,2,-3,32768],[4,0,2,-2,16],[4,0,2,-2,32],
  [4,0,2,-2,2048],[4,0,2,-2,32768],[4,0,2,-1,2048],[4,0,2,0,1],[4,0,2,0,2],
  [4,0,2,0,4],[4,0,2,0,8],[4,0,2,0,16],[4,0,2,0,32],[4,0,2,0,32768],
  [4,0,2,0,32770],[4,0,2,1,64],[4,0,2,2,32],[4,0,2,3,2],[4,0,5,-5,2],
  [4,0,5,-4,2],[4,0,5,-3,2],[4,0,5,-1,2],[4,0,5,0,2],[4,0,5,3,64],
  [4,0,6,2,64],[4,0,6,3,64],[4,0,6,4,64],[4,0,6,5,64],[4,1,-1,0,0],
  [4,2,-1,0,0],[4,2,2,-6,4],[4,2,2,-6,8],[4,2,2,-5,4],[4,2,2,-5,8],
  [4,2,2,-4,4],[4,2,2,-4,8],[4,2,2,-3,1],[4,2,2,-3,4],[4,2,2,-3,8],
  [4,2,2,-1,12],[4,2,2,0,4],[4,2,2,0,8],[4,2,2,2,1],[4,4,-1,0,0],
  [4,4,2,-3,10],[4,4,2,0,2],[4,6,-1,0,0],[4,8,-1,0,0],[4,8,2,-3,6],
  [4,8,2,0,2],[4,10,-1,0,0],[4,16,-1,0,0],[4,16,2,0,32],[4,32,-1,0,0],
  [4,32,2,0,16],[4,128,-1,0,0],[4,2048,-1,0,0],[4,2048,2,-2,1],[4,2048,2,-1,2],
  [4,2048,2,0,1],[4,2048,2,0,32768],[4,2048,2,2,2],[4,2048,5,0,2],[4,2048,6,0,64],
  [4,2048,6,2,64],[4,2048,6,3,64],[4,2048,6,5,64],[4,2049,-1,0,0],[4,2050,-1,0,0],
  [4,2050,2,-3,12],[4,2050,2,0,1],[4,2050,6,2,128],[4,2052,-1,0,0],[4,2053,-1,0,0],
  [4,2054,-1,0,0],[4,2054,2,0,1],[4,2056,-1,0,0],[4,2057,-1,0,0],[4,2058,-1,0,0],
  [4,2058,2,0,1],[4,2064,-1,0,0],[4,2080,-1,0,0],[4,18448,-1,0,0],[4,18464,-1,0,0],
  [4,32768,-1,0,0],[4,32768,2,-2,16],[4,32768,2,-2,32],[4,32768,2,0,16],[4,32768,2,0,32],
  [4,32774,-1,0,0],[4,32778,-1,0,0],[4,32784,-1,0,0],[4,32800,-1,0,0],[4,32816,-1,0,0],
  [4,34816,-1,0,0],[4,34816,2,-3,16],[4,34816,2,-3,32],[4,34816,2,-1,16],[4,34816,2,-1,32],
  [4,34880,-1,0,0],[4,49152,2,0,16],[4,49152,2,0,32],[4,51200,2,0,16],[4,51200,2,0,32],
  [5,0,-1,0,0],[5,0,2,-5,2],[5,0,2,-3,2],[5,0,2,-3,32770],[5,0,2,-1,2],
  [5,0,2,0,2],[5,0,2,0,64],[5,0,2,2,2],[5,0,5,-3,2],[5,0,5,0,2],
  [5,2,-1,0,0],[5,2,2,-1,1],[5,2,2,0,1],[5,2,6,0,64],[5,128,-1,0,0],
  [5,2048,-1,0,0],[5,2048,2,-6,32768],[5,2048,2,-4,2],[5,2048,2,-3,1],[5,2048,2,-3,64],
  [5,2048,2,-3,32768],[5,2048,2,-3,32770],[5,2048,2,-1,1],[5,2050,-1,0,0],[5,2050,2,-3,1],
  [5,2050,2,-2,1],[5,32832,-1,0,0],[5,34818,-1,0,0],[6,0,2,-5,32770],[6,0,2,-4,32770],
  [6,0,5,-3,64],[6,0,5,0,64],[6,1,-1,0,0],[6,2,-1,0,0],[6,2,2,-3,1],
  [6,128,-1,0,0],[6,1152,-1,0,0],[6,2048,-1,0,0],[6,2048,2,-6,32768],[6,2048,2,-4,64],
  [6,2048,2,-3,1],[6,2048,2,-3,32768],[6,2048,2,-3,32770],[6,2048,2,-2,64],[6,2048,2,-2,128],
  [6,2048,2,-1,64],[6,2048,2,3,64],[6,2048,6,-3,64],[6,2048,6,-1,64],[6,2048,6,2,64],
  [6,2048,6,3,64],[6,2049,-1,0,0],[6,2049,6,0,64],[6,2050,-1,0,0],[6,2050,2,-3,1],
  [6,2050,2,0,1],[6,2112,-1,0,0],[6,2114,-1,0,0],[6,34816,2,-3,64],[6,34816,6,0,64],
  [6,34880,-1,0,0],[8,0,5,-3,64],[8,128,-1,0,0],[8,2048,2,0,64],[8,2112,-1,0,0],
  [8,2113,-1,0,0],[8,34818,2,-3,64]
];
const injuryIndex2274=[
  // man
  [87,155,218,224,252,235, 2,83,95,176,176,176, 2,83,96,177,177,177, 2,72,164,164,251,235, 52,61,134,174,175,173, 52,60,133,170,171,169, 122,161,249,260,265,262, 2,73,54,51,166,163, 2,72,164,164,251,235],
  // woman
  [87,155,240,254,252,235, 2,83,98,91,176,176, 2,83,99,92,177,177, 2,72,164,164,251,235, 52,137,134,174,175,173, 52,136,133,170,171,169, 122,161,249,260,265,262, 2,31,59,51,166,163, 2,72,164,164,251,235],
  // child
  [103,153,153,251,251,235, 2,183,181,176,176,176, 2,184,182,177,177,177, 2,152,164,164,163,235, 2,68,68,174,174,174, 2,65,65,170,170,170, 123,160,248,260,265,262, 2,2,52,52,52,125, 2,152,164,164,163,235],
  // super mutant
  [87,154,217,224,255,235, 2,45,193,191,176,176, 2,45,194,192,177,177, 2,72,164,164,163,235, 2,44,134,146,174,173, 2,44,133,142,170,169, 87,162,250,259,265,262, 2,49,74,52,166,163, 2,72,164,164,163,235],
  // ghoul
  [87,155,222,225,251,235, 2,46,196,198,178,178, 2,46,197,199,179,179, 2,72,2,164,163,235, 2,44,137,146,175,173, 2,44,136,142,171,169, 121,159,247,260,265,262, 2,49,75,52,166,163, 2,72,2,164,163,235],
  // brahmin
  [87,87,207,204,232,235, 2,2,105,105,139,139, 2,2,106,106,143,143, 2,2,87,152,152,235, 2,2,106,106,143,143, 2,2,105,105,139,139, 87,159,247,260,265,262, 2,72,72,152,152,237, 2,2,87,152,152,235],
  // radscorpion
  [87,113,205,202,233,235, 2,2,87,107,147,147, 2,2,87,112,108,149, 2,72,87,152,158,151, 2,48,137,172,174,174, 2,48,136,168,170,170, 87,119,231,230,261,262, 2,2,87,124,124,151, 2,72,87,152,158,151],
  // rat
  [152,152,151,151,235,235, 69,69,69,147,147,147, 70,70,70,149,149,149, 2,52,52,125,125,151, 66,66,66,143,143,143, 63,63,63,139,139,139, 152,151,151,235,235,235, 2,2,152,152,235,235, 2,52,52,125,125,151],
  // floater
  [87,118,208,212,234,235, 2,38,101,86,190,151, 2,38,101,86,190,151, 2,44,42,125,164,151, 2,47,117,135,165,236, 2,2,180,180,189,189, 87,152,206,219,256,257, 2,2,31,16,79,79, 2,44,42,125,164,151],
  // centaur
  [87,110,203,221,242,235, 2,2,109,107,147,176, 2,2,109,108,149,177, 2,87,152,157,223,214, 2,52,137,146,146,186, 2,52,136,142,142,185, 87,111,245,260,265,262, 0,0,0,0,0,0, 2,87,152,157,223,214],
  // robot
  [87,87,200,210,253,235, 2,2,34,19,147,148, 2,2,35,20,149,150, 2,72,87,152,237,235, 2,87,33,90,145,144, 2,87,32,89,141,140, 2,36,25,14,7,71, 2,2,30,15,85,84, 2,72,87,152,237,235],
  // dog
  [87,104,94,88,132,151, 2,27,17,8,64,65, 2,28,18,9,67,68, 2,43,87,116,125,235, 40,33,22,11,67,68, 39,32,21,10,64,65, 87,152,237,246,263,262, 2,42,87,114,125,235, 2,43,87,116,125,235],
  // mantis
  [87,104,202,211,234,235, 34,34,23,91,91,187, 35,35,24,92,92,188, 2,37,26,100,93,235, 44,42,115,61,134,146, 44,41,57,57,53,65, 87,156,241,258,266,262, 2,2,72,87,87,164, 2,37,26,100,93,235],
  // death claw
  [87,104,202,201,229,228, 2,34,23,12,5,3, 2,35,24,13,6,4, 2,29,87,102,223,227, 44,33,58,131,129,127, 44,32,57,130,128,126, 87,97,238,243,264,264, 2,2,87,87,209,208, 2,29,87,102,223,227],
  // plant
  [87,152,200,215,241,238, 2,2,2,2,2,2, 2,2,2,2,2,2, 2,2,72,87,87,152, 2,2,2,2,2,2, 2,2,2,2,2,2, 87,152,200,215,239,256, 2,2,152,152,220,216, 2,2,72,87,87,152],
  // gecko
  [87,155,218,224,252,235, 2,83,95,176,176,176, 2,83,96,177,177,177, 2,72,164,164,251,235, 52,61,134,174,175,173, 52,60,133,170,171,169, 122,161,249,260,265,262, 2,73,54,51,166,163, 2,72,164,164,251,235],
  // alien
  [87,155,218,224,252,235, 2,83,95,176,176,176, 2,83,96,177,177,177, 2,72,164,164,251,235, 52,61,134,174,175,173, 52,60,133,170,171,169, 122,161,249,260,265,262, 2,73,54,51,166,163, 2,72,87,164,251,235],
  // giant ant
  [87,155,218,224,252,235, 2,83,95,176,176,176, 2,83,96,177,177,177, 2,72,164,164,251,235, 52,61,134,174,175,173, 52,60,133,170,171,169, 122,161,249,260,265,262, 2,73,54,51,166,163, 2,72,87,164,251,235],
  // big bad boss
  [2,2,87,180,213,233, 2,2,83,180,147,147, 2,2,83,180,149,149, 2,2,2,87,125,210, 52,61,56,146,146,143, 52,60,55,142,142,139, 2,2,120,180,226,226, 2,16,52,52,87,125, 2,2,2,87,125,210],
  // player
  [2,76,75,80,78,244, 0,1,34,72,81,81, 0,1,35,72,82,82, 2,2,72,79,164,167, 2,52,61,174,174,173, 2,52,60,170,170,169, 2,50,77,190,195,235, 2,31,52,62,138,124, 2,2,72,79,164,167],
];
const failureEffects2274=[
  [0,32768,32768,524290,2097152],
  [0,32768,16384,1048576,65536],
  [0,131072,16384,1048576,8192],
  [32768,163840,49152,1048576,36864],
  [262144,16384,540672,1048576,4096],
  [32768,262144,8192,1048576,36866],
  [0,32768,1048576,8192,37888]
];
const injuryFlags2274=Object.freeze({
  ko:1,down:2,leftLeg:4,rightLeg:8,leftArm:16,rightArm:32,eye:64,dead:128,
  fire:1024,bypass:2048,explode:4096,destroy:8192,drop:16384,turn:32768,
  hitSelf:65536,ammo:131072,dud:262144,hurt:524288,random:1048576,limb:2097152
});
const criticalSite2274=Object.freeze({head:0,leftArm:1,rightArm:2,torso:3,rightLeg:4,leftLeg:5,eyes:6,groin:7,
  tail:1,claw:2,carapace:3,hindlegs:4,forelegs:5,brain:7,body:3,uncalled:3});
function criticalFamily2274(actor){
  if(actor===state||actor===player)return 19;
  if(Number.isInteger(actor?.killType)&&actor.killType>=0&&actor.killType<=18)return actor.killType;
  const family={Child:2,SuperMutant:3,MutantLeather:3,Ghoul:4,GlowingGhoul:4,Brahmin:5,Radscorpion:6,
    Rat:7,MoleRat:7,PigRat:7,Floater:8,Centaur:9,Robot:10,Dog:11,Mantis:12,Deathclaw:13,
    MutantPlant:14,Gecko:15,FireGecko:15,GoldenGecko:15,Wanamingo:16,GiantAnt:17};
  return family[actor?.skin]??(actor?.isFoe?6:actor?.isRat?7:actor?.isDog?11:actor?.robot?10:
    actor?.female||actor?.gender==='female'||actor?.sex==='female'||/Female|Woman/.test(actor?.skin)?1:0);
}
function actorStat2274(actor,key){
  if(actor===player||actor===state)return (typeof effectiveStat2274==='function'?effectiveStat2274(key):state.profile?.[key])??5;
  return actor?.[key]??actor?.stats?.[key]??5;
}
function injuryCell2274(family,site,band){
  return injuryOutcomes2274[injuryIndex2274[family][site*6+band-1]];
}
function injuryMask2274(mask,target,weapon,rng){
  const F=injuryFlags2274;
  if(mask&F.limb)mask=(mask&~F.limb)|(4<<Math.floor(rng()*4));
  if(target?.noDrop||weapon?.hidden)mask&=~F.drop;
  if(target?.noInstantDeath||target?.boss)mask&=~F.dead;
  return mask;
}
function injuryRoll2274(target,part,band,rng,perk){
  const family=criticalFamily2274(target),site=criticalSite2274[part]??3;
  const [halves,base,stat,mod,extra]=injuryCell2274(family,site,band);
  const key={0:'strength',2:'endurance',5:'agility',6:'luck'}[stat];
  const save=key?1+Math.floor(rng()*10)<=actorStat2274(target,key)+mod:null;
  const F=injuryFlags2274;
  const mask=injuryMask2274(base|(save===false?extra:0)|(perk==='Enhanced Knockout'?F.ko:0),
    target,goods[target?.weapon]?.weapon,rng);
  return {family,site,tier:band,save,mask,multiplier:halves/2,
    bypass:!!(mask&F.bypass),instantDeath:!!(mask&F.dead),dropWeapon:!!(mask&F.drop),
    effect:mask&F.ko?'ko':mask&F.down?'prone':mask&F.eye?'blind':mask&48?'arms':mask&12?'slow':''};
}
function forceDistance2274(damage,weapon,target,explosive,stonewall,rng=Math.random){
  if(target?.multiHex||target?.noKnockback||target?.rooted||target?.skin==='MutantPlant'||
     (!explosive&&weapon&&(weapon.capacity||weapon.throwOnly)))return 0;
  if(stonewall&&Math.floor(rng()*101)<50)return 0;
  const step=weapon?.perk==='Knockback'?5:10;
  return Math.floor(damage/(stonewall?2*step:step));
}
function failureRoll2274(attacker,weapon,luck,rng,ranged){
  const score=1+Math.floor(rng()*100)-5*(luck-5);
  const band=score<=20?0:score<=50?1:score<=75?2:score<=95?3:4;
  const row=failureEffects2274[weapon?.failureClass]||failureEffects2274[0];
  const F=injuryFlags2274;
  let mask=injuryMask2274(row[band],attacker,weapon,rng);
  if(!ranged)mask&=~F.ammo;
  if(!weapon)mask&=~(F.drop|F.destroy);
  const fumble=mask&F.explode?'explode':mask&F.destroy?'destroy':mask&F.drop?'drop':
    mask&F.hitSelf?'hitSelf':mask&F.random?'hitRandom':mask&F.ammo?'jam':
    mask&F.dud?'dud':mask&F.turn?'turn':mask&F.down?'selfProne':mask?'injury':null;
  return {failureMask:mask,fumble};
}
// The direct trial is inside the centre budget. Its misses remain on that
// ray unless the centre has just one round, reserved for the direct trial.
function burstShares2274(shots){
  const left=Math.floor(shots/3),center=Math.max(1,left);
  return {center,left,right:shots-center-left,direct:Math.max(1,Math.floor(center/2))};
}
function roundHex2274(q,r){
  const x=Math.round(q),z=Math.round(r),y=Math.round(-q-r);
  const a=Math.abs(x-q),b=Math.abs(y+q+r),c=Math.abs(z-r);
  if(a>b&&a>c)return [-y-z,z];
  return [x,c>b?-x-y:z];
}
function rayOffset2274(a,b){
  const r=(b.y-a.y)/32;
  return roundHex2274((b.x-a.x)/84-r/2,r);
}
function rayHex2274(a,q,r){
  return {x:a.x+84*(q+r/2),y:a.y+32*r};
}
const direction2274=[[1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1]];
function rayLength2274(q,r){return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));}
function rayCells2274(start,end,range,flank=0){
  let [q,r]=rayOffset2274(start,end),n=rayLength2274(q,r);
  if(!n)return [];
  if(flank){
    if(n<3)[q,r]=roundHex2274(3*q/n,3*r/n);
    let back=0,score=-Infinity;
    for(let i=0;i<6;i++){
      const [x,z]=direction2274[i],dot=-(2*q*x+q*z+r*x+2*r*z);
      if(dot>score){score=dot;back=i;}
    }
    const [x,z]=direction2274[(back+flank+6)%6];
    q+=x;r+=z;n=rayLength2274(q,r);
  }
  const cells=[];
  for(let i=1;i<=range;i++)cells.push(rayHex2274(start,...roundHex2274(i*q/n,i*r/n)));
  return cells;
}
function rayActors2274(source,cells,people,wall){
  const hits=[],seen=new Set([source]);
  for(const point of cells){
    if(wall(source,point))break;
    for(const actor of people){
      if(seen.has(actor)||actor.shootThrough||actor.hidden||actor.dead||actor.downed)continue;
      if(rayLength2274(...rayOffset2274(point,actor))>Number(!!actor.multiHex))continue;
      if(wall(source,actor))continue;
      seen.add(actor);hits.push(actor);
    }
  }
  return hits;
}
function spray2274(o,critical,rng){
  const {source,target,people,shots,range,continuous,accuracy,odds,wall}=o;
  const split=burstShares2274(shots),strays=new Map();
  const trial=n=>1+Math.floor(100*rng())<=n;
  let hits=0;
  for(let i=0;i<split.direct;i++){
    const score=accuracy+(critical?20:0)-1-Math.floor(100*rng());
    if(score>=0)hits++;
    if((state.clockMin??0)>=1440)rng(); // randomRoll with a zero critical modifier
  }
  for(const [side,rounds] of [[0,split.center===1?0:split.center-hits],[1,split.left],[-1,split.right]]){
    let left=rounds;
    if(!left&&!continuous)continue;
    const line=rayActors2274(source,rayCells2274(source,target,range,side),people,wall);
    for(const actor of line){
      if(!continuous&&!left)break;
      if(continuous&&(actor===target||strays.has(actor)))continue;
      if(actor!==target&&!strays.has(actor)&&strays.size===6)continue;
      const p=odds(actor);
      let count=0;
      if(continuous)count=Number(trial(p));
      else while(left>0&&trial(p)){left--;count++;}
      if(!count)continue;
      if(actor===target)hits+=count;
      else strays.set(actor,(strays.get(actor)||0)+count);
    }
  }
  const extras=Array.from(strays,([target,count])=>({target,count}));
  const spent=hits+(continuous?0:extras.reduce((n,v)=>n+v.count,0));
  return {split,hits,extras,shots,continuous:!!continuous,missed:shots-spent};
}
function resolveLanes2274(o,result,rng){
  if(!o||result.fumble)return;
  if(!o.burst&&!o.continuous&&!result.hit&&!result.severe){
    const {source,target,range,people,wall,odds}=o;
    const actors=rayActors2274(source,rayCells2274(source,target,range),people,wall);
    const t=actors.find(t=>t!==target&&1+Math.floor(100*rng())<=Math.floor(odds(t)/3));
    if(t)result.extras=[{target:t,count:1}];
  }
  for(const entry of result.extras||[]){
    entry.at={x:entry.target.x,y:entry.target.y};
    entry.damage=secondaryDamage2274(o.source,entry.target,o.id,o.ammoType,entry.count,rng);
  }
}
function shotLanes2274(source,target,id,mode,accuracy,odds){
  const w=goods[id]?.weapon;
  if(!w?.capacity||id==='rocketLauncher')return null;
  const burst=mode?.burst??(w.burstOnly||mode?.shots>1);
  const people=typeof rocketPeople==='function'?rocketPeople():[target];
  return {source,target,id,burst,continuous:!!w.cone,people,accuracy,odds,
    range:mode?.maxRange??(burst?w.burstRange:w.range)??w.range,
    shots:mode?.shots||1,ammoType:mode?.ammoType,wall:(a,b)=>window.traceChannel(a,b,'shot')};
}
function landStrays2274(a,source,result){
  if(!result.extras?.length||result.extrasApplied)return '';
  result.extrasApplied=true;
  const notes=[];
  for(const e of result.extras){
    const t=e.target;
    if(t.dead||t.downed||t.x!==e.at.x||t.y!==e.at.y||window.traceChannel(source,t,'shot'))continue;
    secondaryImpact2274(a,source,t,e.damage,result.continuous?'FIRE':'STRAY');
    notes.push((t===player?'You take':(t.name||'Bystander')+' takes')+' '+e.damage+' damage.');
  }
  return notes.length?' '+notes.join(' '):'';
}
// random.cc tests the absolute game-day quotient. A forced upgrade has
// its own draw, and no natural critical draw is consumed before day one.
function combatDice2274(channel,rng){
  if(!window.mechanicsTrace2274)return rng;
  return ()=>{
    const draw=rng();
    window.mechanicsTrace2274(channel,{draw});
    return draw;
  };
}
function attackRoll2274(o,rng){
  const {attacker,target,accuracy,weapon,part='body',ranged=false,throwing=false,technique=0}=o;
  const mine=attacker===player||attacker===state;
  const time=(state.clockMin??360)*600+(state.clockTick||0);
  const day=Math.floor(time/864000),margin=accuracy-1-Math.floor(rng()*100);
  const luck=actorStat2274(attacker,'luck');
  const has=id=>mine&&typeof hasPerk2274==='function'&&hasPerk2274(id);
  const outcome={hit:margin>=0,damage:0,critical:false,margin};
  const check=n=>1+Math.floor(rng()*100)<=n;
  const criticalChance=o.criticalChance??attacker?.criticalChance??luck;
  const severe=margin<0&&day>=1&&check(Math.floor(-margin/10));
  let critical=margin>=0&&day>=1&&check(Math.floor(margin/10)+criticalChance+(o.aim||0));
  if(!severe&&(o.lanes?.burst||o.lanes?.continuous)){
    Object.assign(outcome,spray2274(o.lanes,critical,rng));
    outcome.hit=outcome.hits>0;
  }
  if(!outcome.hit){
    const jinx=!severe&&!outcome.extras?.length&&
      (hasTrait21('jinxed',o.profile)||typeof hasPerk2274==='function'&&hasPerk2274('jinxed'))&&rng()>=.5;
    if(severe||jinx){
      outcome.severe=true;
      if((!mine||day>=6)&&!attacker?.invulnerable)
        Object.assign(outcome,failureRoll2274(attacker,weapon,luck,rng,ranged));
    }
    return outcome;
  }
  if(!critical&&mine){
    if(!ranged&&!throwing){
      critical=has('slayer');
      if(technique&&check(technique))critical=true;
    }else if(ranged&&has('sniper'))critical=1+Math.floor(rng()*10)<=luck;
  }
  if(!critical||target?.invulnerable||target?.protected)return outcome;
  const score=1+Math.floor(rng()*100)+(mine?((has('betterCriticals')||o.profile?.betterCriticals?20:0)
    -(hasTrait21('heavyHanded',o.profile)?30:0)):attacker?.betterCriticals||0);
  const band=score<=20?1:score<=45?2:score<=70?3:score<=90?4:score<=100?5:6;
  return Object.assign(outcome,{critical:true},injuryRoll2274(target,part,band,rng,weapon?.perk));
}

// === Build 37 Module 7 ===
// Unarmed timing and probabilities refer to the original manual and Fallout 2 CE
// e97087b9 (combat.cc 172–182, 694–776, 3852, 3878, 4102–4138, 4434–4444,
// random.cc 85–127). The creature stats and retaliation are tuned for Last Draw.
const Rules = (() => {
  const foe = { hp: 36, ac: 8, sizeBonus: 15, threshold: 1, endurance: 5, agility: 5 };
  const costs = { move: 1, inventory: 4, heal: 2, shot: 2, super: 2, soda: 2, swap: 0 };
  const penalty = {
    head: 40, tail: 30, claw: 30, carapace: 0, forelegs: 20,
    hindlegs: 20, eyes: 60, brain: 30, body: 0,
    torso: 0, leftArm: 30, rightArm: 30, leftLeg: 20, rightLeg: 20, groin: 30
  };
  const counters = {
    claw:  { accuracy: 100, low: 9, high: 16 },
    sting: { accuracy: 94, low: 13, high: 21 }
  };
  const clamp = n => Math.max(0, Math.min(95, Math.floor(n)));
  const die = (rng, faces = 100) => 1 + Math.floor(rng() * faces);
  const miss = () => ({ hit: false, damage: 0, critical: false });

  function price(id, aimed = false) {
    // Untrained fallback. Trained techniques carry their own final AP cost.
    if (id === 'punch' || id === 'kick') return aimed ? 4 : 3;
    if (id === 'inventory' && typeof hasPerk2274 === 'function' && hasPerk2274('quickPockets')) return 2;
    return Object.hasOwn(costs, id) ? costs[id] : 0;
  }

  function chance(mode, part = 'body', profile = {}, target = null) {
    const tgt = target || (typeof activeTarget === 'function' ? activeTarget() : null);
    if (armLocked(mode?.weapon)) return 0;
    if (mode?.weapon && Object.hasOwn(penalty, part)) {
      return rangedChance21(mode, part, profile, penalty, tgt);
    }
    if (!['punch', 'kick'].includes(mode?.id) || !Object.hasOwn(penalty, part)) return 0;
    const armsCrip = typeof crippledArmCount2274 === 'function' ? crippledArmCount2274() : (state?.crippled === 'arm' ? 1 : 0);
    if (mode.id === 'punch' && armsCrip >= 2) return 0;
    const skill=typeof state!=='undefined' && profile===state.profile && typeof skillVal16==='function'
      ? skillVal16('unarmed') : profile.unarmed??profile.skills?.unarmed??74;
    return attackOdds2274({mine:true,skill,ranged:false,
      ac:(tgt?.ac??foe.ac)+(tgt?.guard||0),size:tgt?.sizeBonus??(tgt?.multiHex||tgt?.skin==='Radscorpion'||tgt?.isFoe?15:0),
      aim:penalty[part],blind:isLimbCrippled2274('eye'),prone:tgt?.prone||tgt?.ko,light:targetLight2274(tgt)});

  }

  function surprise(mode,tgt) {
    if(!state.sneak||!state.sneakSuccess||!tgt||mode.id==='pistol'||mode.throwing||
      typeof hasPerk2274!=='function'||!hasPerk2274('silentDeath'))return false;
    const id=combatId2274(tgt);
    const unseen=!(tgt.hostile&&!tgt.watch||tgt.engaged||tgt.lastDamage?.source==='@player'||
      state.combat.damageBy?.[id]==='@player'||state.combat.victims?.includes(id));
    if(!unseen||window.traceChannel(player,tgt,'interact'))return false;
    // actions.cc 1512. Compare the attack facing with the victim's
    // facing, independent of visibility flags such as blindness.
    const diff=Math.abs(toward(tgt.x-player.x,tgt.y-player.y)-(tgt.dir??2));
    return diff===0||diff===1||diff===5;
  }
  function strike(mode, part = 'body', profile = {}, rng = Math.random, target = null) {
    const tgt = target || (typeof activeTarget === 'function' ? activeTarget() : null);
    const concealed=surprise(mode,tgt);
    const accuracy = chance(mode, part, profile, tgt);
    if (!accuracy) return miss();
    const technique = mode.id === 'punch' || mode.id === 'kick';
    const isRangedAtk = mode.id === 'pistol' || !!mode.throwing;
    const criticalChance=actorStat2274(state,'luck')+(hasTrait21('finesse',profile)?10:0)
      +(typeof chemMod2274==='function'?chemMod2274('crit'):0)
      +(typeof perkRank2274==='function'?perkRank2274('moreCriticals')*5:0)
      +(technique?0:mode.critical||0);
    rng=combatDice2274('playerAttack',rng);
    const lanes=shotLanes2274(player,tgt,mode.weapon,mode,accuracy,t=>
      chance({...mode,range:localRange(player,t)},'torso',profile,t));
    const result=attackRoll2274({attacker:state,target:tgt,accuracy,part,profile,criticalChance,lanes,
      weapon:goods[mode.weapon]?.weapon,aim:penalty[part],ranged:mode.id==='pistol',
      throwing:!!mode.throwing,technique:technique?mode.critical:0},rng);
    resolveLanes2274(lanes,result,rng);
    if(!result.hit)return result;
    const {bypass,instantDeath}=result;
    let multiplier=result.multiplier||1;
    // Keep the original normal-hit bonus separate from the optional
    // extension which doubles the critical multiplier as well.
    const silentBackstab=concealed&&!result.critical;
    if(silentBackstab)multiplier*=2;
    // Authentic Fallout 2: Heavy Handed raises max Melee Damage by +4 BEFORE critical multiplier
    const heavyMelee = !isRangedAtk && hasTrait21('heavyHanded', profile);
    const maxDmg = mode.maxDamage + (heavyMelee ? 4 : 0);
    const baseDT = tgt?.dt ?? (tgt?.isNpc ? 0 : foe.threshold);
    let damage=0;
    for(let i=0;i<(result.hits??1);i++){
      const raw=mode.minDamage-1+die(rng,Math.max(1,maxDmg-mode.minDamage+1));
      const perRound={...mode,_heavyApplied:heavyMelee,_flatBonusApplied:i>0};
      damage+=applyAmmoAndTraitsDamage21(perRound,raw,baseDT,bypass,profile,tgt,multiplier);
    }
    if (instantDeath && tgt?.hp > 0) damage = Math.max(damage, tgt.hp);
    return {...result,damage,silentDeath:!!silentBackstab};
  }

  // CE combat.cc 4529–4619. Penetration affects DT alone. A bypass replaces
  // both base defenses before ammunition modifies DR, skipping Finesse.
  function normalDamage(raw,{dt=0,dr=0}={},{ammo,penetrating,bypass,finesse,multiplier=1,difficulty=100}={}){
    const threshold=penetrating||bypass?Math.floor(dt/5):dt;
    const resistance=bypass?Math.floor(dr/5):dr+(finesse?30:0);
    const percent=Math.max(0,Math.min(100,resistance+(ammo?.drMod??0)));
    const remaining=Math.max(0,Math.floor(Math.floor(raw*multiplier*(ammo?.dmgMult??1))*difficulty/100)-threshold);
    return remaining-Math.floor(remaining*percent/100);
  }

  function counter(id, armorClass = 25, crippled = false, rng = Math.random, blind = false, defense = {}) {
    if (!Object.hasOwn(counters, id)) return miss();
    // Caller includes the player's unused AP in AC for this turn only.
    const attack = counters[id];
    const difficulty=combatSettings2274(state.combat.foe);
    const odds = clamp(attack.accuracy + difficulty.hit - armorClass - (crippled ? 25 : 0) - (blind ? 25 : 0));
    if(!odds)return miss();
    rng=combatDice2274('counter',rng);
    const result=attackRoll2274({attacker:state.combat.foe,target:state,accuracy:odds},rng);
    if(!result.hit)return result;
    const raw = attack.low - 1 + die(rng, attack.high - attack.low + 1);
    result.damage = normalDamage(Math.round(raw*(crippled?.6:1)),defense,
      {difficulty:difficulty.damage,multiplier:result.multiplier,bypass:result.bypass});
    if(result.instantDeath)result.damage=Math.max(state.hp,result.damage);
    return result;
  }

  function npcAttack(attacker, armorClass = 25, defense = {}, rng = Math.random, opts = null) {
    const wId = armLocked(attacker?.weapon,attacker) ? null : attacker?.weapon;
    const w = wId && goods[wId]?.weapon;
    const skill=actorSkill2274(attacker,w);
    const ammoInfo = opts?.ammoType && typeof AMMO21 === 'object' ? AMMO21[opts.ammoType] : null;
    const targetObj = defense === state ? player : defense;
    const ranged=!!w?.capacity, difficulty=combatSettings2274(attacker);
    const dist=ranged&&Number.isFinite(attacker.x)&&Number.isFinite(targetObj?.x)?Math.max(1,localRange(attacker,targetObj)):null;
    const maxRange=opts?.burst?w.burstRange??w.range:w?.range;
    const toHit=(t,def,ac,d,aim,trace)=>attackOdds2274({skill,ranged:ranged&&d!=null,range:d,maxRange,pe:attacker.perception??5,aim,
      perk:attacker.attachment&&wId==='huntingRifle'?'Scope Range':w?.perk,
      strength:attacker.strength??5,minST:goods[wId]?.minST,
      blind:attacker.blind,prone:def?.prone||def?.ko||def===state&&state.playerProne,
      ac,ammoAC:ammoInfo?.acMod,size:def?.sizeBonus??(def?.multiHex?15:0),
      cover:ranged?window.coverAC2274?.(attacker,t):0,
      bodies:ranged&&d!=null?crittersInLineOfFire21(t,attacker):0,difficulty:difficulty.hit},trace);
    const aim=penalty[opts?.part]||0;
    const odds=toHit(targetObj,defense,armorClass,dist,aim,opts?.trace);
    if(opts?.preview)return {odds};
    if(!odds)return miss();
    rng=combatDice2274('actorAttack',rng);
    const lanes=shotLanes2274(attacker,targetObj,wId,opts,odds,t=>{
      const def=t===player?state:t;
      return toHit(t,def,(def.ac??8)+(t===player?state.combat.guard:def.guard||0),localRange(attacker,t),0);
    });
    const result=attackRoll2274({attacker,target:targetObj,accuracy:odds,weapon:w,ranged,lanes,
      part:opts?.part,aim},rng);
    resolveLanes2274(lanes,result,rng);
    if(!result.hit)return result;
    const small=attacker?.isRat||attacker?.young;
    const [baseLow,baseHigh]=w?[w.min,w.max]:attacker?.isWild?(window.sheetCast?.profile(attacker.skin)?.damage??roadFauna.damage(attacker)):small?[1,3]:[3,7];
    const npcSt=attacker?.strength??attacker?.stats?.strength??5;
    const meleeStAdd=(w&&!w.capacity)?Math.max(1,npcSt-5):(!w&&!attacker?.isWild&&!small?Math.max(0,npcSt-5):0);
    const low=baseLow,high=baseHigh+meleeStAdd;
    const shots=result.hits??1;
    const energy=w?.energy||(attacker?.isWild&&window.sheetCast?.profile(attacker.skin)?.energy);
    const typedDef = (energy && typeof defenseForType2274 === 'function' && (defense === state || defense?.isNpc || defense?.isFoe || defense?.armor || defense?.resist))
      ? defenseForType2274(defense, energy, defense.dt ?? 0, defense.dr ?? 0)
      : defense;
    const penetrating = w?.perk === 'Penetrate';
    let total = 0, hits = 0;
    for (let i = 0; i < shots; i++) {
      hits++;
      const raw = low - 1 + die(rng, Math.max(1, high - low + 1));
      total += normalDamage(raw, typedDef, { ammo: ammoInfo, penetrating, difficulty:difficulty.damage, multiplier:result.multiplier,bypass:result.bypass });
    }
    if(result.instantDeath)total=Math.max(defense.hp||0,total);
    return {...result,damage:total,hits};
  }
  return Object.freeze({ maxAP: 10, foeHP: foe.hp, price, chance, strike, counter, npcAttack, normalDamage });
})();



// === Build 37 Module 8 ===
// One time source drives movement, contact, recovery and counterattacks.
// Authentic Fallout 2 multi-target NPC combat + free combat start/end when no hostiles are engaged.
const NPC_COMBAT_SPECS = {
  keeper:           { hp: 42, ac: 28, dt: 5, dr: 40, weapon: 'pistol',        skill: 94, faction: 'vcSecurity', xp: 95,  caps: 12, loot: { pistol: 1, ammo: 3, shot: 1 }, questDrop: ['annexCard', () => !state.bag.annexCard] },
  cook:             { hp: 26, ac: 8,  dt: 0, dr: 10, weapon: null,            skill: 55, faction: 'stacks',     xp: 55,  caps: 18, loot: { shot: 1 } },
  fitter:           { hp: 28, ac: 9,  dt: 0, dr: 10, weapon: null,            skill: 58, faction: 'stacks',     xp: 60,  caps: 15, loot: { soda: 1 }, questDrop: ['wrench', () => !state.bag.wrench && !state.story?.toolIssued] },
  clerk:            { hp: 24, ac: 8,  dt: 0, dr: 10, weapon: null,            skill: 48, faction: 'vcCitizen',  xp: 50,  caps: 8,  flee: true, loot: { shot: 1 } },
  walker21:         { hp: 34, ac: 12, dt: 1, dr: 20, weapon: 'pistol',        skill: 70, faction: 'stacksBell', xp: 80,  caps: 9,  loot: { ammo: 2 } },
  courtyardTrader:  { hp: 34, ac: 10, dt: 1, dr: 15, weapon: 'huntingRifle',  skill: 72, faction: 'caravan',    xp: 80,  caps: 18, loot: { fmj223: 2, shot: 1 } },
  caravanMira:      { hp: 24, ac: 7,  dt: 0, dr: 5,  weapon: null,            skill: 45, faction: 'neutral',    xp: 40,  caps: 9,  flee: true, loot: { soda: 1 } },
  barracksServant:  { hp: 22, ac: 6,  dt: 0, dr: 5,  weapon: null,            skill: 45, faction: 'stacks',     xp: 40,  caps: 8,  flee: true, loot: { soda: 1 } },
  fieldClerk:       { hp: 24, ac: 8,  dt: 0, dr: 10, weapon: null,            skill: 48, faction: 'vcCitizen',  xp: 50,  caps: 10, flee: true, loot: { shot: 1 }, questDrop: ['notarySeal', () => !state.bag.notarySeal] },
  inspectorKrell:   { hp: 68, ac: 28, dt: 5, dr: 40, weapon: 'smg10',         skill: 84, faction: 'vcSecurity', perception: 8, xp: 145, caps: 20, loot: { ammo: 6, shot: 2 }, questDrop: ['enclaveFragment', () => !state.bag.enclaveFragment] },
  followersMedic:   { hp: 24, ac: 7,  dt: 0, dr: 5,  weapon: null,            skill: 48, faction: 'followers',  xp: 45,  caps: 20, flee: true, loot: { shot: 2 } },
  innerGateGuard:   { hp: 82, ac: 28, dt: 6, dr: 45, weapon: 'combatShotgun', skill: 88, faction: 'vcSecurity', perception: 8, xp: 165, caps: 24, loot: { shells12: 4, shot: 2 }, questDrop: ['downtownPass', () => !state.bag.downtownPass] },
  tessaStacks:      { hp: 22, ac: 7,  dt: 0, dr: 5,  weapon: null,            skill: 46, faction: 'stacks',     xp: 45,  caps: 12, flee: true, loot: {} },
  ricoStacks:       { hp: 26, ac: 9,  dt: 0, dr: 10, weapon: null,            skill: 56, faction: 'stacks',     xp: 50,  caps: 14, loot: { soda: 1 } },
  vexStacks:        { hp: 32, ac: 12, dt: 1, dr: 20, weapon: 'pistol',        skill: 68, faction: 'stacksBell', xp: 75,  caps: 8,  loot: { ammo: 3 } },
  joraStacks:       { hp: 22, ac: 6,  dt: 0, dr: 5,  weapon: null,            skill: 45, faction: 'stacks',     xp: 40,  caps: 10, flee: true, loot: {} },
  tomaStacks:       { hp: 22, ac: 6,  dt: 0, dr: 5,  weapon: null,            skill: 45, faction: 'stacks',     xp: 40,  caps: 5,  flee: true, loot: {} },
  tunnelRunner:     { hp: 30, ac: 12, dt: 1, dr: 20, weapon: 'pistol',        skill: 66, faction: 'stacks',     xp: 70,  caps: 8,  loot: { ammo: 2, shot: 1 } },
  tunnelLurker:     { hp: 36, ac: 14, dt: 2, dr: 25, weapon: 'pistol',        skill: 70, faction: 'scavenger',  xp: 90,  caps: 15, loot: { pistol: 1, ammo: 2 } },
  deputyRook:       { hp: 40, ac: 15, dt: 2, dr: 25, weapon: 'pistol223',     skill: 78, faction: 'ncr',        xp: 110, caps: 80, loot: { pistol: 1, ammo: 10, shot: 1 } },
  correctionsGuard: { hp: 64, ac: 28, dt: 5, dr: 40, weapon: 'smg10',         skill: 82, faction: 'vcSecurity', xp: 125, caps: 40, loot: { ammo: 6, shot: 2 }, questDrop: ['cellKey', () => !state.bag.cellKey] },
  prisonerJora:     { hp: 22, ac: 6,  dt: 0, dr: 5,  weapon: null,            skill: 45, faction: 'stacks',     xp: 40,  caps: 5,  flee: true, loot: {} },
  vault8Guard:      { hp: 88, ac: 28, dt: 6, dr: 45, weapon: 'laserRifle',    skill: 90, faction: 'vcSecurity', perception: 8, xp: 175, caps: 60, loot: { fusionCell: 6, shot: 2 }, questDrop: ['vault8Pass', () => !state.bag.vault8Pass] },
  permitClerk:      { hp: 24, ac: 8,  dt: 0, dr: 10, weapon: null,            skill: 46, faction: 'vcCitizen',  xp: 50,  caps: 55, flee: true, loot: { shot: 1 }, questDrop: ['autoDocMeds', () => state.story?.chemDilemma !== 'delivered' && !state.bag.autoDocMeds] },
  curtisBar:        { hp: 38, ac: 10, dt: 1, dr: 15, weapon: 'pistol',        skill: 68, faction: 'caravan',    xp: 75,  caps: 55, loot: { whiskey: 2, ammo: 10 } },
  cassVisitor:      { hp: 52, ac: 15, dt: 2, dr: 25, weapon: 'combatShotgun', skill: 84, faction: 'caravan',    xp: 120, caps: 95, loot: { whiskey: 2, shells12: 8, jacket: 1 } },
  oldSkeev:         { hp: 26, ac: 6,  dt: 0, dr: 5,  weapon: 'pistol',        skill: 52, faction: 'scavenger',  xp: 50,  caps: 65, flee: true, loot: { pistol: 1 }, questDrop: ['notarySeal', () => !state.bag.notarySeal] },
  redGambler:       { hp: 40, ac: 12, dt: 2, dr: 20, weapon: 'pistol',        skill: 72, faction: 'scavenger',  xp: 85,  caps: 80, loot: { pistol: 1, ammo: 12, leather: 1 } },
  valerieMech:      { hp: 36, ac: 10, dt: 1, dr: 15, weapon: 'pistol',        skill: 68, faction: 'vcCitizen',  xp: 75,  caps: 70, loot: { wrench: 1, shot: 1 }, questDrop: ['opticKit', () => !state.bag.opticKit] },
  drTroy:           { hp: 30, ac: 8,  dt: 0, dr: 10, weapon: null,            skill: 50, faction: 'vcCitizen',  xp: 65,  caps: 85, flee: true, loot: { shot: 3 } },
  citizenPhyllis:   { hp: 24, ac: 6,  dt: 0, dr: 5,  weapon: null,            skill: 42, faction: 'vcCitizen',  xp: 45,  caps: 45, flee: true, loot: { soda: 1 } },
  councilorMarsh:   { hp: 26, ac: 8,  dt: 0, dr: 10, weapon: null,            skill: 50, faction: 'vcCitizen',  xp: 75,  caps: 75, flee: true, loot: { shot: 1 }, questDrop: ['patronCharter', () => !state.bag.patronCharter] },
  councilGuard:     { hp: 84, ac: 28, dt: 6, dr: 45, weapon: 'laserRifle',    skill: 88, faction: 'vcSecurity', perception: 8, xp: 165, caps: 55, loot: { fusionCell: 6, shot: 2 } },
  chamberGuard:     { hp: 82, ac: 28, dt: 6, dr: 45, weapon: 'laserRifle',    skill: 88, faction: 'vcSecurity', perception: 8, xp: 160, caps: 50, loot: { fusionCell: 6, shot: 2 } },
  yardLockdown1:    { hp: 76, ac: 28, dt: 6, dr: 45, weapon: 'combatShotgun', skill: 86, faction: 'vcSecurity', perception: 8, xp: 150, caps: 30, loot: { shells12: 4, shot: 2 } },
  yardLockdown2:    { hp: 74, ac: 28, dt: 6, dr: 45, weapon: 'smg10',         skill: 86, faction: 'vcSecurity', perception: 8, xp: 150, caps: 30, loot: { ammo: 6, shot: 2 } },
  dtLockdown1:      { hp: 80, ac: 28, dt: 6, dr: 45, weapon: 'laserRifle',    skill: 88, faction: 'vcSecurity', perception: 8, xp: 160, caps: 35, loot: { fusionCell: 6, shot: 2 } },
  dtLockdown2:      { hp: 78, ac: 28, dt: 6, dr: 45, weapon: 'combatShotgun', skill: 88, faction: 'vcSecurity', perception: 8, xp: 155, caps: 35, loot: { shells12: 4, shot: 2 } },
  cnLockdown1:      { hp: 82, ac: 28, dt: 6, dr: 45, weapon: 'laserRifle',    skill: 90, faction: 'vcSecurity', perception: 8, xp: 165, caps: 40, loot: { fusionCell: 6, shot: 2 } },
  cnLockdown2:      { hp: 78, ac: 28, dt: 6, dr: 45, weapon: 'smg10',         skill: 88, faction: 'vcSecurity', perception: 8, xp: 160, caps: 40, loot: { ammo: 6, shot: 2 } },
  auctionClerk:     { hp: 24, ac: 8,  dt: 0, dr: 10, weapon: null,            skill: 48, faction: 'vcCitizen',  xp: 55,  caps: 60, flee: true, loot: {} },
  chamberMarsh:     { hp: 26, ac: 8,  dt: 0, dr: 10, weapon: null,            skill: 50, faction: 'vcCitizen',  xp: 75,  caps: 75, flee: true, loot: { shot: 1 } },
  chamberCorvus:    { hp: 28, ac: 8,  dt: 0, dr: 10, weapon: null,            skill: 52, faction: 'vcCitizen',  xp: 80,  caps: 90, flee: true, loot: { shot: 1 } },
  chamberRook:      { hp: 40, ac: 15, dt: 2, dr: 25, weapon: 'pistol223',     skill: 78, faction: 'ncr',        xp: 110, caps: 80, loot: { pistol: 1, ammo: 10, shot: 1 } },
  dornBounty:       { hp: 52, ac: 14, dt: 4, dr: 30, weapon: 'combatShotgun', skill: 74, faction: 'slaver',     xp: 135, caps: 95, loot: { metal: 1, shells12: 8, shot: 1 } },
  scrapRat: {hp:9,ac:4,dt:0,dr:0,skill:54,faction:'creature',xp:15},
  ragRat:   {hp:8,ac:4,dt:0,dr:0,skill:52,faction:'creature',xp:15},
  cisternScorp1:    { hp: 26, ac: 8,  dt: 1, dr: 15, weapon: null,            skill: 62, faction: 'creature',   xp: 75,  caps: 0,  loot: { tail: 1 } },
  cisternScorp2:    { hp: 30, ac: 8,  dt: 1, dr: 15, weapon: null,            skill: 65, faction: 'creature',   xp: 85,  caps: 0,  loot: { tail: 1 } },
  cisternScorp3:    { hp: 38, ac: 10, dt: 2, dr: 20, weapon: null,            skill: 70, faction: 'creature',   xp: 105, caps: 0,  loot: { tail: 1 } },
  bexCistern:       { hp: 32, ac: 12, dt: 1, dr: 20, weapon: 'pistol',        skill: 68, faction: 'stacks',     xp: 70,  caps: 18, loot: { ammo: 8, shot: 1 } },
  // Power Armor Teasers / Deterrents — intentionally dangerous & NEVER drop wearable Power Armor (servo locks fuse on power-down)
  haldenBos:        { hp: 110, ac: 25, dt: 12, dr: 40, weapon: 'laserRifle',  skill: 92, faction: 'bos',        xp: 220, caps: 45, loot: { fusionCell: 6, shot: 2 } },
  haleEnclave:      { hp: 125, ac: 28, dt: 15, dr: 45, weapon: 'plasmaPistol',skill: 94, faction: 'enclave',    xp: 260, caps: 30, loot: { smallCell: 6 }, questDrop: ['enclaveHolodisk', () => !state.bag.enclaveHolodisk] },
  proconsulExam:    { hp: 26, ac: 8,  dt: 0, dr: 10, weapon: null,            skill: 50, faction: 'vcCitizen',  xp: 65,  caps: 60, flee: true, loot: { shot: 1 } },
  caravanScout:     { hp: 42, ac: 14, dt: 2, dr: 25, weapon: 'huntingRifle',  skill: 76, faction: 'caravan',    xp: 95,  caps: 90, loot: { huntingRifle: 1, fmj223: 8, shot: 1 } },
  pitPromoter:      { hp: 44, ac: 12, dt: 1, dr: 20, weapon: null,            skill: 78, faction: 'caravan',    xp: 85,  caps: 80, brawler: true, loot: { buffout: 1, jacket: 1 } }
};
const AMBIENT_COMBAT_SPECS = {
  citizen:      { hp: 24, ac: 8,  dt: 0, dr: 10, weapon: null,     skill: 44, faction: 'vcCitizen',  xp: 45, caps: 32, flee: true, loot: { soda: 1 } },
  guard:        { hp: 64, ac: 26, dt: 5, dr: 40, weapon: 'combatShotgun', skill: 84, faction: 'vcSecurity', perception: 8, xp: 135, caps: 28, loot: { shells12: 4, shot: 2 } },
  servant:      { hp: 20, ac: 6,  dt: 0, dr: 5,  weapon: null,     skill: 42, faction: 'stacks',     xp: 35, caps: 8,  flee: true, loot: {} },
  resident:     { hp: 24, ac: 7,  dt: 0, dr: 5,  weapon: null,     skill: 48, faction: 'neutral',    xp: 40, caps: 14, flee: true, loot: { soda: 1 } },
  caravanGuard: { hp: 38, ac: 13, dt: 2, dr: 20, weapon: 'pistol', skill: 72, faction: 'caravan',    xp: 85, caps: 30, loot: { pistol: 1, ammo: 8, leather: 1 } },
  patron:       { hp: 28, ac: 8,  dt: 0, dr: 10, weapon: null,     skill: 54, faction: 'neutral',    xp: 45, caps: 18, flee: true, loot: { whiskey: 1 } }
};

function activeGrid(){return state?.room?house:cells}
function activeNearest(x,y){
  const g=activeGrid();
  if(!g?.length)return null;
  if(g.length>2048){
    const near=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.mapper?.nearest?.(g,x,y,dist);
    if(near)return near;
  }
  return g.reduce((a,b)=>dist(b.x-x,b.y-y)<dist(a.x-x,a.y-y)?b:a);
}
const PERSONA_GROUPS_2274 = [
  [['vcCouncil','councilorMarsh'], ['vcCouncilChamber','chamberMarsh']],
  [['vcDowntown','deputyRook'], ['vcCouncilChamber','chamberRook'], ['vcCouncil','chamberRook']],
  ...['chamberCorvus','auctionClerk','chamberGuard'].map(id=>[['vcCouncilChamber',id],['vcCouncil',id]]),
  [['maintenanceTunnels','tunnelRunner'], ['vcOverflowCistern','bexCistern']],
  [['vcDowntown','prisonerJora'], ['stacksTenements','joraStacks']]
];
function personaPeers2274(zoneId,id){
  for(const grp of PERSONA_GROUPS_2274){
    if(grp.some(([z,a])=>a===id&&deskZone2274(z,a)===zoneId))return grp;
  }
  return null;
}
function syncSharedPersona2274(rec){
  if(!rec?.isNpc||!state?.npcCombat)return;
  const grp=personaPeers2274(rec.zoneId,rec.id);
  if(!grp)return;
  let anyDead=!!rec.dead,anyHostile=!!rec.hostile,anyAssaulted=!!rec.assaulted,maxWitness=rec.witnessedCrime||0,maxReported=rec.reported||0;
  for(const [z,a] of grp){
    const peer=state.npcCombat[npcKey(z,a)];
    if(!peer)continue;
    if(peer.dead)anyDead=true;
    if(peer.hostile)anyHostile=true;
    if(peer.assaulted)anyAssaulted=true;
    if((peer.witnessedCrime||0)>maxWitness)maxWitness=peer.witnessedCrime;
    if((peer.reported||0)>maxReported)maxReported=peer.reported;
  }
  for(const [z,a] of grp){
    const peer=state.npcCombat[npcKey(z,a)];
    if(!peer)continue;
    if(anyDead){peer.dead=true;peer.hp=0;peer.hostile=false;}
    else if(anyHostile&&!peer.hostile){peer.hostile=true;if(peer.zoneId!==window.ACTIVE_ZONE_ID)peer.watch=true;}
    if(anyAssaulted)peer.assaulted=true;
    if(maxWitness>(peer.witnessedCrime||0))peer.witnessedCrime=maxWitness;
    if(maxReported>(peer.reported||0))peer.reported=maxReported;
  }
}
window.syncSharedPersona2274=syncSharedPersona2274;
const INDOOR_GUARDED_ZONES_2274 = new Set(['vcMaintenance','vcVault8','vcLaboratory','vcSpittoon','vcCouncilChamber','processingAnnex']);
const KIN_MURDER_PROFILES_2274 = {
  valerieMech:     { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'You killed Valerie! Security — shoot on sight!' },
  prisonerJora:    { sides: ['stacks','vaultCity'],    lockdown: true,  immediateExit: true,  bark: 'You murdered Della in Corrections! Take them down!' },
  joraStacks:      { sides: ['stacks'],                lockdown: false, immediateExit: true,  bark: 'You murdered Della! Put them down!' },
  drTroy:          { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Vault 8 medical murder! Shoot on sight!' },
  citizenPhyllis:  { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Murder inside Vault 8! Security — lockdown!' },
  councilorMarsh:  { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Councilor Marsh is dead! Lockdown — shoot on sight!' },
  chamberMarsh:    { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Councilor Marsh is dead! Lockdown — shoot on sight!' },
  chamberCorvus:   { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Councilor Halvorsen is dead! Lockdown!' },
  proconsulExam:   { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Proconsul down! Vault City lockdown!' },
  deputyRook:      { sides: ['ncr','vaultCity'],       lockdown: true,  immediateExit: true,  bark: 'NCR commissioner murdered! Lockdown!' },
  chamberRook:     { sides: ['ncr','vaultCity'],       lockdown: true,  immediateExit: true,  bark: 'NCR commissioner murdered! Lockdown!' },
  auctionClerk:    { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Murder in Council Hall! Stop them!' },
  permitClerk:     { sides: ['vaultCity'],             lockdown: false, immediateExit: false, bark: 'Murderer! Vault City Security — halt!' },
  fieldClerk:      { sides: ['vaultCity'],             lockdown: false, immediateExit: false, bark: 'Clerk down! Security — halt!' },
  curtisBar:       { sides: ['caravan','vaultCity'],   lockdown: false, immediateExit: true,  bark: 'You killed Curtis! Stop that killer!' },
  cassVisitor:     { sides: ['caravan','vaultCity'],   lockdown: false, immediateExit: true,  bark: 'Blood in the Spittoon! Take them down!' },
  cook:            { sides: ['stacks'],                lockdown: false, immediateExit: true,  bark: 'You killed Marta! Put them down!' },
  fitter:          { sides: ['stacks'],                lockdown: false, immediateExit: true,  bark: 'You killed Old Sneed! Take them down!' },
  tessaStacks:     { sides: ['stacks'],                lockdown: false, immediateExit: true,  bark: 'You killed Tessa! Make them pay!' },
  tomaStacks:      { sides: ['stacks'],                lockdown: false, immediateExit: true,  bark: 'You killed Toma! Put them down!' },
  tunnelRunner:    { sides: ['stacks'],                lockdown: false, immediateExit: false, bark: 'You killed Trix! Watch out!' },
  bexCistern:      { sides: ['stacks'],                lockdown: false, immediateExit: false, bark: 'You killed Trix! Watch out!' },
  followersMedic:  { sides: ['followers','stacks'],    lockdown: false, immediateExit: true,  bark: 'You murdered Dr. Lin! Stop them!' },
  innerGateGuard:  { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Officer down! Vault City lockdown!' },
  vault8Guard:     { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Vault 8 guard down! Lockdown!' },
  councilGuard:    { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Council guard down! Lockdown!' },
  chamberGuard:    { sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Chamber guard down! Lockdown!' },
  correctionsGuard:{ sides: ['vaultCity'],             lockdown: true,  immediateExit: true,  bark: 'Corrections officer down! Lockdown!' }
};
function recordKinMurder2274(t,fromWitness=false){
  const s=state?.story;
  if(!s||!t?.isNpc||!t.dead||!t.assaulted||t.faction==='creature')return false;
  const prof=KIN_MURDER_PROFILES_2274[t.id];
  if(!prof&&!fromWitness)return false;
  const rawSide=localSide(t);
  const mSide=(t.faction==='caravan'||t.id==='caravanMira')?'caravan':rawSide;
  const sides=prof?[...prof.sides]:(mSide&&mSide!=='neutral'?[mSide]:[]);
  if(!sides.length)return false;
  s.recordedMurders??={};
  s.witnessedMurders??={};
  s.factionCrimes??={};
  s.factionHostile??={};
  s.kinMurders??={};
  const alreadyRecorded=!!s.recordedMurders[t.key];
  s.recordedMurders[t.key]=true;
  s.kinMurders[t.id]={id:t.id,name:t.name,zoneId:t.zoneId,faction:t.faction,sides:[...sides],bark:prof?.bark||'Murderer! Take them down!'};
  let lockdownTriggered=false;
  if(!alreadyRecorded){
    for(const sd of sides){
      s.witnessedMurders[sd]=(s.witnessedMurders[sd]||0)+1;
      (s.factionCrimes[sd]??=[]).push({key:t.key,id:t.id,name:t.name,zoneId:t.zoneId,level:2});
      if(sd==='vaultCity'){
        s.vcWantedMurder=true;
        const senior=!!prof?.lockdown||s.witnessedMurders.vaultCity>=2||(s.rep?.vaultCity??0)<=-5;
        if(senior){
          s.factionHostile.vaultCity=true;
          if(!s.vcLockdown){s.vcLockdown=true;lockdownTriggered=true;}
        }
      }else if(['stacks','caravan','ncr','followers','bos','enclave'].includes(sd)){
        s.factionHostile[sd]=true;
      }
    }
  }
  const immediate=!!prof?.immediateExit||INDOOR_GUARDED_ZONES_2274.has(t.zoneId)||!!prof?.lockdown;
  if(immediate){
    s.pendingExitAlarm={
      fromZone:t.zoneId,
      victimId:t.id,
      victimName:t.name,
      sides:[...sides],
      bark:prof?.bark||(sides.includes('vaultCity')?'Murderer! Security — shoot on sight!':'You killed one of ours! Take them down!'),
      lockdown:!!s.vcLockdown,
      triggeredZones:{}
    };
  }
  if(!fromWitness){
    const prev=t.reported||0;
    if(prev<2){
      t.reported=2;
      const heatAdd=5-(prev?2:0);
      const karmaDrop=25-(prev?5:0);
      const repDrop=3-(prev?1:0);
      const old=s.heat||0;
      s.heat=Math.min(10,old+heatAdd);
      addKarma2274(-karmaDrop);
      for(const sd of sides){
        const repKey=['stacks','followers','ncr','bos'].includes(sd)?sd:'vaultCity';
        addRep2274(repKey,-repDrop);
        if(sd==='caravan')addRep2274('caravan',-repDrop);
      }
      if(s.rep?.vaultCity<=-5&&s.vcWantedMurder&&!s.vcLockdown){
        s.factionHostile.vaultCity=true;s.vcLockdown=true;lockdownTriggered=true;
      }
      if(lockdownTriggered||old<4&&s.heat>=4)window.refreshZoneMarkers?.();
      update('Murder committed: '+t.name+' is dead! Heat '+s.heat+'/10.'+(lockdownTriggered?' VAULT CITY LOCKDOWN declared across all districts!':''));
    }
  }else if(lockdownTriggered){
    window.refreshZoneMarkers?.();
    update('VAULT CITY LOCKDOWN: Security rapid-response squads deployed across all districts!');
  }
  return true;
}
window.recordKinMurder2274=recordKinMurder2274;
function isFactionHostile2274(faction){
  const s=state?.story;
  if(!s||!faction||faction==='neutral'||faction==='creature'||faction==='scavenger')return false;
  const side=localSide({faction});
  if(s.factionHostile?.[side])return true;
  if(side==='vaultCity'&&s.vcLockdown)return true;
  return false;
}
window.isFactionHostile2274=isFactionHostile2274;
function syncZoneHostility2274(zoneId=window.ACTIVE_ZONE_ID,fromZone=null,restoring=false){
  if(!state||!zoneId||zoneId==='processingAnnex')return;
  const s=state.story;
  const list=getZoneHumanCombatants(zoneId);
  const alarm=s?.pendingExitAlarm;
  const alarmApplies=!restoring&&!!alarm&&!alarm.triggeredZones?.[zoneId]&&
    (alarm.fromZone===fromZone||INDOOR_GUARDED_ZONES_2274.has(fromZone)||alarm.lockdown);
  const indoorExit=!restoring&&INDOOR_GUARDED_ZONES_2274.has(fromZone);
  const engaged=[];
  const civiliansToFlee=[];
  for(const t of list){
    if(!t?.isNpc||t.isDog||t.isRat||t.faction==='creature')continue;
    syncSharedPersona2274(t);
    if(t.dead||t.hp<=0)continue;
    if(t.ko>0&&t.koUntil)continue;
    const side=localSide(t);
    const alarmSideMatch=alarmApplies&&(alarm.sides.includes(side)||(alarm.sides.includes('vaultCity')&&t.faction==='vcSecurity'));
    const kinFactionHostile=isFactionHostile2274(t.faction)||alarmSideMatch;
    if(kinFactionHostile){
      if(t.weapon||t.brawler){
        t.hostile=true;
        const closeSight=seesIncident(t,player,indoorExit?16:12);
        const indoorGuardIntercept=indoorExit&&(t.faction==='vcSecurity'||alarmSideMatch)&&localRange(t,player)<=16;
        if(!restoring&&!inBattle()&&alarmApplies&&(closeSight||indoorGuardIntercept)){
          t.watch=false;
          t.dir=toward(player.x-t.x,player.y-t.y);
          syncNpcVisual(t);
          engaged.push(t);
        }else if(!inBattle()){
          t.watch=true;
        }
      }else{
        t.witnessedCrime=Math.max(t.witnessedCrime||0,2);
        t.flee=true;
        t.shaken='murder';
        if(alarm?.victimName)t.lastWitnessedVictim=alarm.victimName;
        if(!restoring&&(alarmApplies||s?.vcLockdown||s?.vcWantedMurder))civiliansToFlee.push(t);
      }
    }else if(t.hostile&&!inBattle()){
      t.watch=true;
    }else if(!restoring&&!t.weapon&&!t.brawler&&(alarmApplies&&t.faction==='vcCitizen'||s?.vcLockdown&&t.faction==='vcCitizen')){
      t.witnessedCrime=Math.max(t.witnessedCrime||0,2);
      t.flee=true;
      t.shaken='murder';
      civiliansToFlee.push(t);
    }
  }
  // If exiting a guarded indoor building with an active murder alarm and guards are just around a corner, pull nearest 2 interceptors!
  if(!restoring&&!inBattle()&&alarmApplies&&indoorExit&&!engaged.length){
    const fallback=list.filter(t=>t?.isNpc&&!t.dead&&t.hp>0&&!t.isDog&&!t.isRat&&!t.isWild&&(t.weapon||t.brawler)&&t.hostile)
      .sort((a,b)=>localRange(a,player)-localRange(b,player)).slice(0,2);
    for(const t of fallback){
      t.watch=false;
      t.dir=toward(player.x-t.x,player.y-t.y);
      syncNpcVisual(t);
      engaged.push(t);
    }
  }
  if(!restoring&&civiliansToFlee.length){
    let barks=0;
    for(const civ of civiliansToFlee){
      seekCover(civ,player,5);
      if(barks<2&&localRange(civ,player)<=14){
        spawnFloat16(civ,barks===0?'Murderer! Guards!':'Stay away from me!','bark');
        barks++;
      }
    }
  }
  if(!restoring&&!inBattle()&&engaged.length){
    if(alarm){alarm.triggeredZones??={};alarm.triggeredZones[zoneId]=true;}
    engaged.sort((a,b)=>localRange(a,player)-localRange(b,player));
    const primary=engaged[0];
    spawnFloat16(primary,alarm?.bark||(primary.faction==='vcSecurity'?'Security! Shoot on sight!':'Murderer! Take them down!'),'bark');
    update('ALARM: '+primary.name+' intercepts you — weapons drawn!');
    startCombat(true,primary);
  }
}
window.syncZoneHostility2274=syncZoneHostility2274;

function deskZone2274(zone,id){
 if(zone==='vcMaintenance'&&id==='valerieMech'&&state?.story?.streetWorkshop)return 'vcDowntown';
 if(zone!=='outerCourtyard'&&state?.story?.courtBuildings&&window.SERVANTS_ZONES?.outerCourtyard?.buildingFor?.(id)===zone)return 'outerCourtyard';
 return id==='keeper'&&zone==='processingGate'&&state?.story?.workStreet?'outerCourtyard':zone;
}
function npcKey(zoneId,id){
  const place=deskZone2274(zoneId||window.ACTIVE_ZONE_ID||'processingGate',id);
  const visitor=place==='vcOrchard'&&window.SERVANTS_ZONES?.vcOrchard?.visitors?.has(id);
  return (visitor?'outerCourtyard':place)+':'+id;
}
function isNpcDead(id,zoneId=window.ACTIVE_ZONE_ID){
  if(id==='yardDog')return zoneId==='outerCourtyard'&&!!state.dog?.dead;
  if(state?.npcCombat?.[npcKey(zoneId,id)]?.dead)return true;
  const grp=personaPeers2274(zoneId,id);
  if(grp)return grp.some(([z,a])=>!!state?.npcCombat?.[npcKey(z,a)]?.dead);
  return false;
}
function foeAlive(){
  return window.ACTIVE_ZONE_ID==='processingGate'&&!state?.room&&state?.combat?.foe?.hp>0;
}
function getNpcSource(id,zoneId=window.ACTIVE_ZONE_ID){
  if(zoneId==='processingGate'){
    if(id==='keeper')return {
      id:'keeper',name:window.SERVANTS_NPCS?.keeper?.name||'Gate Guard Vance',
      skin:npc.skin||'Combat',appearance:window.SERVANTS_NPCS?.keeper?.appearance||'',
      x:npc.x,y:npc.y,dir:toward(player.x-npc.x,player.y-npc.y),scale:1.025,buildingId:null
    };
    const cw=crew.find(w=>w.id===id);
    if(cw)return {id:cw.id,name:cw.name,skin:cw.skin,appearance:cw.appearance||'',x:cw.x,y:cw.feet,dir:cw.row,scale:cw.scale||.9,buildingId:null};
    if(id==='walker21')return {
      id:'walker21',name:window.SERVANTS_NPCS?.walker?.name||'Roxy',
      skin:walker19.skin||'Vest',appearance:window.SERVANTS_NPCS?.walker?.appearance||'',
      x:walker19.x,y:walker19.feet,dir:walker19.row,scale:walker19.scale||.91,buildingId:null
    };
    return null;
  }
  const z=window.SERVANTS_ZONES?.[zoneId];
  const a=z?.zoneActors?.find(v=>v.id===id);
  if(!a)return null;
  if(a.hiddenWhen&&a.hiddenWhen())return null;
  if(a.showWhen&&!a.showWhen())return null;
  return {
    id:a.id,name:a.name,skin:a.skin||'Peasant',appearance:a.appearance||'',
    x:a.x,y:a.y,dir:a.dir??2,scale:a.scale||.90,buildingId:a.buildingId||null,actorRef:a
  };
}
// Rolled road families have a fresh purse on first materialization.
// Loaded residents replace this initial amount with their saved balance.
function encounterCaps2274(zoneId,amount,s=state){
  return (amount||0)*(zoneId?.startsWith('mapper-trail-range-')&&s.perks?.includes('fortuneFinder')?2:1);
}
function getNpcCombatant(id,zoneId=window.ACTIVE_ZONE_ID){
  zoneId=deskZone2274(zoneId,id);
  if(id==='yardDog')return zoneId===ACTIVE_ZONE_ID?yardDog.here():null;
  if(!state)return null;
  state.npcCombat??={};
  const key=npcKey(zoneId,id);
  const src=getNpcSource(id,zoneId);
  let rec=state.npcCombat[key];
  if(!rec){
    if(!src)return null;
    const sp=src.actorRef?.fieldSpec||NPC_COMBAT_SPECS[id]||(src.actorRef?.ambientRole&&AMBIENT_COMBAT_SPECS[src.actorRef.ambientRole])||{hp:28,ac:8,dt:0,dr:10,weapon:null,skill:55,faction:'neutral',xp:50,caps:15,loot:{}};
    const loot={...(sp.loot||{})};
    if(sp.questDrop&&sp.questDrop[1]())loot[sp.questDrop[0]]=1;
    const basePE = sp.perception ?? (sp.faction === 'bos' || sp.faction === 'enclave' || sp.faction === 'ncr' ? 8 : sp.faction === 'vcSecurity' ? 7 : sp.faction === 'caravan' || sp.faction === 'stacksBell' ? 6 : 5);
    const wCap = magazineCapacity18(goods[sp.weapon]?.weapon);
    if(sp.weapon&&!loot[sp.weapon]&&!sp.noDrop)loot[sp.weapon]=1;
    rec={
      key,zoneId,id,isNpc:true,kind:'human',
      name:src.name,skin:src.skin,appearance:src.appearance||'',
      faction:sp.faction||'neutral',weapon:sp.weapon||null,skill:sp.skill||55,flee:!!sp.flee,brawler:!!sp.brawler,
      hp:sp.hp,maxHP:sp.hp,ac:sp.ac,dt:sp.dt,dr:sp.dr,sizeBonus:0,perception:basePE,endurance:5,agility:6,apMax:sp.faction==='vcSecurity'?10:8,
      rounds:Math.min(wCap,sp.load??wCap),_roundsFor:sp.weapon||null,prone:false,
      fieldAmmo:sp.fieldAmmo||goods[sp.weapon]?.weapon?.ammo?.[0],aiProfile:sp.profile,
      intelligence:sp.stats?.intelligence??sp.intelligence??5,strength:sp.stats?.strength??sp.strength??5,
      luck:sp.stats?.luck??sp.luck??5,runAway:sp.runAway,minHP:sp.minHP,minToHit:sp.minToHit,
      calledFrequency:sp.calledFrequency,preference:sp.preference,reckless:sp.reckless,noDrop:!!sp.noDrop,
      hostile:false,dead:false,stun:false,blind:false,slow:false,arms:false,
      x:src.x,y:src.y,dir:src.dir??2,scale:src.scale||.90,buildingId:src.buildingId||null,
      xp:sp.xp||50,xpGiven:false,fallT:null,hitT:0,attackPose:null,
      loot,caps:encounterCaps2274(zoneId,sp.caps),moved:false
    };
    if(roadFauna.has(src.skin)||window.sheetCast?.profile(src.skin)?.damage)Object.assign(rec,{kind:src.skin,isWild:true});
    if(src.skin==='Dog')Object.assign(rec,{kind:'dog',isDog:true,roadDog:true});
    if(src.skin==='Rat')Object.assign(rec,{kind:'rat',isRat:true,perception:2,apMax:5,hostile:true,watch:true});
    if(src.skin==='Radscorpion')Object.assign(rec,{kind:'radscorpion',sizeBonus:15,perception:sp.perception??4,hostile:true,watch:true});
    if(src.actorRef?.fieldSpec){
      rec.hostile=!!sp.hostile;
      rec.watch=rec.hostile;
      rec.stats=sp.stats;rec.skills=sp.skills;rec.skill=sp.skill??55;
      rec.xp=sp.xp??0;
      rec.endurance=sp.endurance??5;rec.agility=sp.agility??6;
      rec.apMax=sp.apMax??8;
    }
    state.npcCombat[key]=rec;
  }else if(src){
    rec.name=src.name;rec.skin=src.skin;rec.appearance=src.appearance||'';
    rec.scale=src.scale||rec.scale||.90;rec.buildingId=src.buildingId||null;
    // Scripted consequences can precede a character's first appearance.
    // Keep any recorded pose and never grant a fresh loadout on reveal.
    rec.dir??=src.dir??2;
    if(!Number.isFinite(rec.x)||!Number.isFinite(rec.y)){
      rec.x=src.x;rec.y=src.y;
    }else if(!rec.dead&&!rec.hostile&&!rec.moved&&!inBattle()){
      rec.x=src.x;rec.y=src.y;rec.dir=src.dir??rec.dir;
    }
  }
  if(id==='keeper'&&state.bag.annexCard)delete rec.loot?.annexCard;
  if(id==='fitter'&&state.story?.toolIssued)delete rec.loot?.wrench;
  syncSharedPersona2274(rec);
  if(zoneId===window.ACTIVE_ZONE_ID&&Number.isFinite(rec.x)&&Number.isFinite(rec.y)){
    rec.cell=window.SERVANTS_ZONES?.[zoneId]?.mapper?.scene.at(rec)||activeNearest(rec.x,rec.y);
  }
  return rec;
}
function resetZoneActorHomes(){
  if(!window.SERVANTS_ZONES)return;
  for(const z of Object.values(window.SERVANTS_ZONES)){
    for(const a of (z.zoneActors||[])){
      if(a._homeX==null){a._homeX=a.x;a._homeY=a.y;a._homeDir=a.dir;}
      else{a.x=a._homeX;a.y=a._homeY;a.dir=a._homeDir;}
      a._movingPose=0;a._patrolIdx=null;a._pauseT=0;
    }
  }
}
function syncNpcVisual(t){
  if(t?.isDog&&!t.roadDog)return yardDog.marker(document.querySelector('[data-zone-prop="yardDog"]'));
  if(!t?.isNpc||t.zoneId!==window.ACTIVE_ZONE_ID)return;
  if(t.zoneId==='processingGate'){
    if(t.id==='keeper'){npc.x=t.x;npc.y=t.y;if(typeof setSize==='function'&&targets.keeper){targets.keeper.box=[npc.x-.31*armorSize,npc.y-armorSize,npc.x+.31*armorSize,npc.y+12];}}
    else if(t.id==='walker21'){walker19.x=t.x;walker19.feet=t.y;walker19.row=t.dir;}
    else{
      const cw=crew.find(w=>w.id===t.id);
      if(cw){cw.x=t.x;cw.feet=t.y;cw.row=t.dir;placeWorker(cw);}
    }
  }else{
    const z=window.SERVANTS_ZONES?.[t.zoneId];
    const a=z?.zoneActors?.find(v=>v.id===t.id);
    if(a){
      if(a._homeX==null){a._homeX=a.x;a._homeY=a.y;a._homeDir=a.dir;}
      a.x=t.x;a.y=t.y;a.dir=t.dir;
    }
    const btn=document.querySelector('[data-zone-prop="'+t.id+'"]');
    if(btn){
      btn.style.left=t.x+'px';btn.style.top=t.y+'px';
      if(!t.isDog&&window.sheetCast?.uses(t))return sheetCast.marker(btn,t);
      if(t.isDog)return yardDog.marker(btn,t);
      if(t.isWild)return roadFauna.marker(btn,t);
      if(t.isRat)return rats.marker(btn,t);
      if(t.dead&&cityCast.has(t.skin))return cityCast.corpseBox(btn,t);
      if(t.dead){btn.style.width='124px';btn.style.height='72px';btn.style.marginLeft='-62px';btn.style.marginTop='-36px';}
    }
  }
}
function getZoneHumanCombatants(zoneId=window.ACTIVE_ZONE_ID){
  const list=[];
  if(zoneId==='processingGate'&&!state?.room){
    for(const id of ['keeper','cook','fitter','clerk','walker21']){
      if(id==='keeper'&&state.story?.workStreet)continue;
      if(id==='walker21'&&(state.companion?.id==='kess'||window.frontierExit?.held?.('kess')))continue;
      const t=getNpcCombatant(id,zoneId);
      if(t)list.push(t);
    }
  }else if(zoneId!=='processingAnnex'){
    const z=window.SERVANTS_ZONES?.[zoneId];
    if(z?.zoneActors){
      for(const a of z.zoneActors){
        if(a.hiddenWhen&&a.hiddenWhen())continue;
        if(a.showWhen&&!a.showWhen())continue;
        const t=getNpcCombatant(a.id,zoneId);
        if(t)list.push(t);
      }
    }
  }
  return list;
}
function getLivingHostiles(zoneId=window.ACTIVE_ZONE_ID){
  const out=[];
  if(zoneId==='processingGate'&&!state?.room&&state?.combat?.foe?.hp>0&&state.combat.foe.engaged){
    out.push(state.combat.foe);
  }
  for(const t of getZoneHumanCombatants(zoneId)){
    if(!t.dead&&t.hp>0&&t.hostile&&!t.watch)out.push(t);
  }
  return out;
}
function hasEngagedHostile(){return getLivingHostiles().length>0}
function hasAwakeHostile(){return getLivingHostiles().some(h=>!(h.ko>0))}
function hasHostile(){return hasEngagedHostile()}
function activeTarget(){
  const c=state?.combat;
  if(!c)return null;
  if(c.target){
    if(c.target.isFoe)return window.ACTIVE_ZONE_ID==='processingGate'&&!state.room?c.target:null;
    if(c.target.isNpc&&c.target.zoneId===window.ACTIVE_ZONE_ID)return c.target;
  }
  return foeAlive()?c.foe:null;
}
function targetAimPoint(f,high=false,part=''){
  const t=f||activeTarget()||state.combat.foe;
  if(t?.isWild||(!t?.isDog&&window.sheetCast?.uses(t))){
    const b=window.sheetCast?.uses(t)?sheetCast.box(t):roadFauna.box(t);
    return [t.x+b.left+b.w*.5,t.y+b.top+b.h*.5];
  }
  if(t?.isRat)return [t.x,t.y-armorSize*.067];
  if(t?.isDog)return [t.x,t.y-armorSize*.25];
  if(t?.prone&&!t.isFoe&&t.skin!=='Radscorpion')return [t.x,t.y-armorSize*.12];
  if(!t||t.isFoe)return adultAim31(t||state.combat.foe,high);
  if(t.skin==='Radscorpion'){
    const z=adultScale31()*(t.scale||0.90);
    return [t.x,t.y-(adultGround31+(high?48:8))*z];
  }
  const frac=part==='head'||part==='eyes'?.80:part==='leftLeg'||part==='rightLeg'?.26:part==='groin'?.48:high?.63:.52;
  return [t.x,t.y-armorSize*frac];
}
function resolveTargetById(id){
  if(!id)return null;
  if(id==='companion')return state?.companion||null;
  if(id.startsWith('companion:'))return allCompanions2274().find(c=>c.id===id.slice(10))||null;
  if(id==='enemy')return window.ACTIVE_ZONE_ID==='processingGate'&&!state.room?state.combat.foe:null;
  if(id.startsWith('zactor:'))return getNpcCombatant(id.slice(7),window.ACTIVE_ZONE_ID);
  if(window.ACTIVE_ZONE_ID==='processingGate'&&!state.room&&['keeper','cook','fitter','clerk','walker21'].includes(id)){
    return getNpcCombatant(id,'processingGate');
  }
  return null;
}
function meleePathToTarget(t){
  if(!t)return null;
  if(!t.multiHex&&(t.isFoe||t.isRat||t.isWild))return closePath(player.cell,t.cell);
  if(!window.traceChannel(player,t,'interact')&&localRange(player,t)<=1)return [];
  const g=activeGrid();
  const nearCells=g.filter(c=>localRange(c,t)===1&&freeGround(c,null)&&!window.traceChannel(c,t,'interact')).sort((a,b)=>dist(a.x-player.x,a.y-player.y)-dist(b.x-player.x,b.y-player.y));
  let best=null,bestLen=Infinity;
  for(const cell of nearCells.slice(0,8)){
    if(cell===player.cell)return [];
    const p=findPath(player.cell,cell);
    if(p.length&&p.length<bestLen){best=p;bestLen=p.length;}
  }
  return best;
}
function isInMeleeReach(t){
  if(!t||window.traceChannel(player,t,'interact'))return false;
  return localRange(player,t)<=1;
}
// Player-initiated violence and scripted hostility are distinct. Resolve
// witnesses after the whole impact so casualties cannot report a blast.
function engageTarget(t){
  if(!t)return;
  if(t.isFoe){
    t.engaged=true;
    if(state.story)state.story.foeProvoked=true;
    return;
  }
  if(!t.isNpc||t.dead)return;
  // A new assault after the victim got clear is a new incident. Repeated
  // pellets and a saved/reloaded turn retain the current report.
  if(t.escapedIncident&&!t.hostile){delete t.reported;delete t.escapedIncident;}
  if(window.mapperSession?.sides)return window.mapperSession.sides.provoke(t);
  if(t.isDog){t.assaulted=true;return;}
  if(!t.hostile&&t.faction!=='creature')t.assaulted=true;
  provokeNpc(t);
}
function provokeNpc(t){
  if(!t?.isNpc||t.isDog||t.dead)return;
  const wasEngaged=t.hostile&&!t.watch;
  t.watch=false;
  t.hostile=true;
  if(t.faction==='creature'){
    let woke=false;
    for(const other of getZoneHumanCombatants(t.zoneId)){
      if(other===t||other.dead||other.hp<=0||other.faction!=='creature')continue;
      if(other.isRat!==t.isRat)continue;
      if(!other.hostile||other.watch){
        other.hostile=true;
        other.watch=false;
        other.dir=toward(player.x-other.x,player.y-other.y);
        syncNpcVisual(other);
        woke=true;
      }
    }
    if(wasEngaged&&!woke)return;
  }else if(wasEngaged)return;
  t.dir=toward(player.x-t.x,player.y-t.y);
  syncSharedPersona2274(t);
  syncNpcVisual(t);
  if(t.faction==='creature'){
    spawnFloat16(t,t.isRat?'*Squeak!*':'*Hiss!*','bark');
  }else if(!t.assaulted){
    spawnFloat16(t,'Back off!','bark');
  }
}
function localRange(a,b){
  // Distance on the staggered lattice. Motion and sound use continuous
  // coordinates, pathfinding owns detours. Art dimensions never add reach.
  const center=t=>t.cell&&Number.isFinite(t.cell.x)&&Number.isFinite(t.cell.y)?t.cell:t;
  const p=center(a),q=center(b);
  const rows=Math.abs(q.y-p.y)/32,cols=Math.abs(q.x-p.x)/84;
  return Math.max(0,Math.round(Math.max(rows,cols+rows/2))-Number(!!a.multiHex)-Number(!!b.multiHex));
}
function soundRange2274(a,b){
  return Math.hypot(a.x-b.x,(a.y-b.y)*1.32)/HEX_DX;
}
function seesIncident(who,where,range){
  return !who.blind && localRange(who,where)<=range &&
    !window.traceChannel(who,where,'sight');
}
function localSide(t){
  if(t.faction==='stacksBell')return 'stacks';
  if(t.faction==='vcSecurity'||t.faction==='vcCitizen')return 'vaultCity';
  return t.faction;
}
// Local movement uses the same hex links as the player. Never put a cell
// (with cyclic neighbor links) in a saved escape or follow plan.
function freeGround(p,actor){
  if(!p)return false;
  if(actor?.multiHex&&(p.near||activeNearest(p.x,p.y)?.near)?.length!==6)return false;
  const radius=actor?.multiHex?1:0;
  const clear=t=>!t||t===actor||t.dead||(!t.grazing||(
    dist(t.x-p.x,t.y-p.y)>126&&(!t.grazing.next||dist(t.grazing.next.x-p.x,t.grazing.next.y-p.y)>126)
  ))&&localRange(t,p)>radius&&
    (!t.escape||localRange(t.escape.to,p)>radius)&&
    (!followSteps.get(t)||localRange(followSteps.get(t).to,p)>radius);
  return (actor===player||localRange(p,player)>radius)&&companionsPresentHere2274().every(clear)&&
    clear(yardDog.here())&&(!foeAlive()||clear(state.combat.foe))&&
    Object.values(state.npcCombat||{}).every(t=>t.zoneId!==ACTIVE_ZONE_ID||clear(t));
}
function groundPaths(t,depth,score){
  const start=activeNearest(t.x,t.y);
  if(!start)return [];
  const todo=[{p:start,path:[]}],seen=new Set([start]);
  let best=[],value=score(t,0);
  for(const {p,path} of todo){
    if(path.length>=depth)continue;
    for(const dest of p.near){
      if(seen.has(dest)||window.traceChannel(path.length?p:t,dest,'move')||!freeGround(dest,t))continue;
      seen.add(dest);
      const steps=path.concat({x:dest.x,y:dest.y});
      const gain=score(dest,steps.length);
      if(gain>value){value=gain;best=steps;}
      todo.push({p:dest,path:steps});
    }
  }
  return best;
}
function seekCover(t,threat,steps=4){
  if(t.escape||t.dead||t.hp<=0||t.ko||t.stun)return;
  const path=groundPaths(t,steps,(p,n)=>localRange(p,threat)+
    (window.traceWall(p,threat)?3:0)-.14*n);
  if(!path.length)return;
  t.moved=true;
  t.escape={from:{x:t.x,y:t.y},to:path.shift(),path,time:0};
  window.castMotion?.shelter(t);
  t.dir=toward(t.escape.to.x-t.x,t.escape.to.y-t.y);
  t.movingPose=1;
  syncNpcVisual(t);
}
const combatWalks=new WeakMap();
function combatStepSpan(from,to,secPerHex=.46){
  const dx=to.x-from.x,dy=to.y-from.y;
  const len=Math.hypot(dx,dy*HEX_DX*Math.sqrt(.75)/HEX_DY);
  return Math.max(.24,(len/HEX_DX)*secPerHex);
}
function combatWalkPose(att,a,u){
  if(typeof cityCast==='object'&&cityCast.has(att.skin))return cityCast.walkPose(att,a,u);
  const dx=a.to.x-a.from.x,dy=a.to.y-a.from.y;
  const len=Math.hypot(dx,dy*HEX_DX*Math.sqrt(.75)/HEX_DY);
  if(att.skin==='SuperMutant')window.restoredCast?.walk109?.move(att,a,u,len/HEX_DX);
  window.castMotion?.fleeing(att,a,u,len);
  const armed8=att.skin==='Combat'||(typeof humanFrames==='object'&&!!humanFrames[att.skin]&&maleMotion.equipped(att));
  const frames=(armed8||att.skin==='Peasant'||att.skin==='T51b'||att.skin==='Enclave')?8:16;
  const cyclePx=(frames===16?168:112)*(att.scale||.92);
  const prev=combatWalks.get(att);
  const delta=Math.max(0,u-(prev?.action===a?prev.u:0));
  const phase=((prev?.phase||0)+(delta*len)/Math.max(1,cyclePx))%1;
  combatWalks.set(att,{action:a,u,phase});
  return 1+Math.min(frames-1,Math.floor(phase*frames));
}
// Only the Passenger's unarmed 106 walk uses the archive clock. Keep
// the logical position at the occupied cell until a signed CE crossing.
function passengerClock(t){
  return t?.skin==='RoadLocal'&&!t.weapon&&window.sheetCast?.passenger;
}
function passengerClear(t,to){
  const cell=t.cell||activeNearest(t.x,t.y);
  return !!to&&cell?.near.includes(to)&&freeGround(to,t)&&!window.traceChannel(t,to,'move');
}
function passengerInterrupted(t){
  return t.hp<=0||t.dead||t.downed||t.ko||t.prone||t.stun||!passengerClock(t);
}
function passengerCover(t,a,dt,walk){
  if(passengerInterrupted(t)){
    delete t.escape;t.movingPose=0;syncNpcVisual(t);return;
  }
  const dest=activeNearest(a.to.x,a.to.y);
  const w=a.passenger??=walk.start(toward(a.to.x-t.x,a.to.y-t.y),null,!a.path?.length);
  t.dir=w.dir;t.movingPose=w.frame+1;
  if(walk.advance(w,dt)){
    let next;
    if(dest&&passengerClear(t,dest)){
      t.cell=dest;t.x=dest.x;t.y=dest.y;
      next=a.path?.shift();
    }
    if(next&&passengerClear(t,activeNearest(next.x,next.y))){
      a.from={x:t.x,y:t.y};a.to=next;t.dir=toward(next.x-t.x,next.y-t.y);
      a.passenger=walk.start(t.dir,w,!a.path?.length);
    }else{delete t.escape;t.movingPose=0;}
  }else t.movingPose=w.frame+1;
  syncNpcVisual(t);
}
function moveToCover(t,dt,walkDt=dt){
  const a=t.escape;
  if(!a)return;
  const walk=passengerClock(t);
  if(walk||a.passenger)return passengerCover(t,a,walkDt,walk);
  if(t.dead||t.ko||t.hp<=0){delete t.escape;t.movingPose=0;return;}
  if(!a.seg)a.seg={from:a.from,to:a.to};
  const span=a.span||(a.span=combatStepSpan(a.from,a.to,.44));
  const u=Math.min(1,(a.time+=dt)/span);
  t.x=a.from.x+(a.to.x-a.from.x)*u;
  t.y=a.from.y+(a.to.y-a.from.y)*u;
  t.movingPose=combatWalkPose(t,a.seg,u);
  if(u===1){
    t.cell=activeNearest(t.x,t.y);
    const next=a.path?.shift();
    if(next&&freeGround(next,t)&&!window.traceChannel(t,next,'move')){
      a.from=a.to;a.to=next;a.time=0;a.span=combatStepSpan(a.from,a.to,.44);a.seg={from:a.from,to:a.to};t.dir=toward(next.x-t.x,next.y-t.y);
    }else{t.movingPose=0;delete t.escape;}
  }
  syncNpcVisual(t);
}
function defeatReward(t,helper=''){
  if(t.isDog&&!window.mapperSession?.sides||t.xpGiven)return;
  t.xpGiven=true;
  if(t.assaulted&&!t.weapon&&!t.disarmed){
    // Shooting an innocent noncombatant grants no XP and tracks Berserker infamy!
    if(state?.story&&t.faction!=='creature'&&t.faction!=='slaver'&&t.faction!=='scavenger'){
      state.story.innocentKills=(state.story.innocentKills||0)+1;
      if(state.story.innocentKills>=3&&typeof awardKarmaBadge2274==='function')awardKarmaBadge2274('berserker');
    }
    return;
  }
  if(window.mapperSession&&t.xp===0)return;
  awardXP21(t.xp||50,'defeating '+t.name+(helper?' with '+helper:''));
}
const recentAlarm=new WeakMap();
function rallyFactionAllies(origin,reason='ally'){
  if(!origin?.isNpc||origin.faction==='neutral'||origin.faction==='creature'||origin.faction==='scavenger')return 0;
  const side=localSide(origin);
  const zId=origin.zoneId||window.ACTIVE_ZONE_ID;
  let joined=0;
  for(const w of getZoneHumanCombatants(zId)){
    if(w===origin||w.dead||w.downed||w.hp<=0||w.ko||w.stun||w.hostile||w.isDog||w.isRat||w.flee)continue;
    if(window.unseenActor(w))continue;
    if(!w.weapon&&!w.brawler)continue;
    if(localSide(w)!==side)continue;
    const range=w.faction==='vcSecurity'?13:10;
    if(!seesIncident(w,origin,range)&&!seesIncident(w,player,range))continue;
    w.hostile=true;w.watch=false;
    w.dir=toward(player.x-w.x,player.y-w.y);
    syncNpcVisual(w);
    const bark=w.faction==='vcSecurity'?(reason==='steal'?'Halt, thief!':'Security! Backup!'):
      side==='stacks'?'Back ’em up!':side==='caravan'?'Watch their flank!':'Hostile spotted!';
    spawnFloat16(w,bark,'bark');

    joined++;
  }
  return joined;
}
function alertNearbyGuards(victim,bark='Halt, thief!'){
  const zId=victim?.zoneId||window.ACTIVE_ZONE_ID;
  const guards=[];
  for(const w of getZoneHumanCombatants(zId)){
    if(w===victim||w.dead||w.downed||w.hp<=0||w.ko||w.stun||w.faction!=='vcSecurity')continue;
    if(window.unseenActor(w))continue;
    if(localSide(w)!==localSide(victim))continue;
    if(!seesIncident(w,player,10)||!seesIncident(w,victim,10)){
      if(window.fo2Heard2274?.(w,victim))w.lastSeen={x:victim.x,y:victim.y};
      continue;
    }
    if(!w.hostile){
      w.hostile=true;w.watch=false;
      w.dir=toward(player.x-w.x,player.y-w.y);
      syncNpcVisual(w);
      spawnFloat16(w,bark,'bark');
    }
    guards.push(w);
  }
  if(guards.length&&!inBattle())startCombat(true,guards[0]);
  return guards.length;
}
function witnessImpact(targets,source,loud,shielded=null){
  // A sound permits a search of the reported cell. It cannot supply a
  // firing solution, identify a thief or follow a target through a door.
  if(loud&&state.combat.active&&source){
    for(const t of targets)if(t?.isNpc&&t!==source&&!t.dead&&!t.ko&&
      soundRange2274(source,t)<=Math.max(6,(t.perception??5)*2)&&!window.traceChannel(source,t,'sound'))
      t.investigate={x:source.x,y:source.y,round:state.combat.round,heard:true};
  }
  if(rats.localNest()&&rats.incident(targets,source))return;
  const local=window.mapperSession;
  if(local?.sides)return local.sides.witness(targets,source);
  const party=source===player||allCompanions2274().includes(source);
  const victims=targets.filter(t=>party&&t?.isNpc&&t.assaulted&&t.zoneId===window.ACTIVE_ZONE_ID);
  const people=getZoneHumanCombatants().filter(w=>w.faction!=='creature'&&!w.dead&&!w.downed&&w.hp>0&&!w.ko&&!w.stun);
  for(const t of victims)if(!t.weapon&&!t.disarmed&&!t.brawler)t.hostile=false;
  // When an already-hostile NPC attacks the player in public, nearby armed comrades of their faction rally cleanly.
  if(!party&&source?.isNpc&&source.hostile&&source.faction!=='creature'&&source.faction!=='neutral'){
    rallyFactionAllies(source,'combat');
  }
  const reports=new Set();
  const guardCallers=[];
  const factionCallers=new Map();
  for(const w of people){
    if(w===source||w===shielded)continue;
    const hidden=window.unseenActor(w);
    const guard=w.faction==='vcSecurity'||local?.watch?.(w)&&(w.weapon||w.brawler);
    const range=guard?12:9;
    const visible=hidden?[]:targets.filter(v=>v!==w&&seesIncident(w,v,range));
    const seen=visible.filter(v=>victims.includes(v)&&seesIncident(w,source,range+1));
    for(const victim of seen)reports.add(victim);
    const direct=victims.includes(w);
    const hears=(v,n)=>soundRange2274(w,v)<=n*(1-(window.traceChannel(w,v,'sound')?.opacity||0));
    const heard=targets.some(v=>hears(v,loud?7:2))||loud&&hears(source,6);
    if(!direct&&!visible.length&&!heard)continue;
    local?.observe?.(w,{direct,heard,loud,where:targets[0],visible,seen});
    if(hidden&&!direct){
      // A closed, undiscovered room can hear the disturbance without
      // identifying the shooter, drawing a bark or exposing a new marker.
      if(heard){
        w.shaken='noise';
        if(victims[0])(w.alerts??={})[victims[0].key]??=0;
      }
      continue;
    }
    const murder=seen.some(v=>v.dead);
    const alarm=direct||seen.length;
    const stage=murder?2:alarm?1:0;
    const key=(seen.find(v=>v.dead)||seen[0]||victims[0])?.key;
    if(key)(w.alerts??={})[key]=Math.max(stage,w.alerts[key]??0);
    if(alarm&&party){
      w.witnessedCrime=Math.max(w.witnessedCrime||0,stage);
      const seenList=direct?[w,...seen]:seen;
      for(const sv of seenList){
        const svSide=localSide(sv);
        (w.witnessedSides??={})[svSide]=Math.max(w.witnessedSides[svSide]||0,sv.dead?2:1);
        if(sv!==w)w.lastWitnessedVictim=sv.name;
      }
      syncSharedPersona2274(w);
    }
    // The report persists. Panic is a short local response even to legal
    // combat, stray shots and sounds for which no shooter was identified.
    const last=recentAlarm.get(w);
    if(last&&now-last.time<3.4&&last.stage>=stage&&(!alarm||last.key===key))continue;
    recentAlarm.set(w,{time:now,stage,key});
    w.shaken=murder?'murder':alarm?'attack':'noise';
    const ally=seen.some(v=>localSide(v)===localSide(w)||
      (w.faction==='caravan'&&v.id==='caravanMira'));
    if(!direct&&seen.length&&(guard||(w.weapon||w.brawler)&&ally)){
      w.hostile=true;w.watch=false;
      w.dir=toward(source.x-w.x,source.y-w.y);
      syncSharedPersona2274(w);
      syncNpcVisual(w);

      const order=w.id==='innerGateGuard'?'Seal the gate!':'Security! Stand down!';
      spawnFloat16(w,guard?(murder?'Murder! Drop it!':order):'Get behind me!','bark');
    }else if(!w.weapon&&!w.brawler){
      // A scared bystander is never a required enemy turn, but their call can alert visible Security guards and faction allies.
      const call=w.faction==='followers'?'Get inside!':direct?'Help! Get away!':'Help! Guards!';
      if(alarm||visible.some(v=>v.dead)||!w.quietAlarm)spawnFloat16(w,murder?'Murder! Guards!':alarm?call:visible.some(v=>v.dead)?'Somebody’s down!':loud?'Shots! Get down!':'Get back!','bark');
      if(alarm&&party&&seen.length){
        guardCallers.push(w);
        const wSide=localSide(w);
        if(ally&&wSide&&wSide!=='neutral')(factionCallers.get(wSide)||factionCallers.set(wSide,[]).get(wSide)).push(w);
      }
      w.quietAlarm=!w.quietAlarm;
      seekCover(w,alarm?source:targets[0]||source);
    }else{
      const challenge=w.faction==='caravan'?'Get away from my stall!':guard?'Drop your weapon!':'Back off!';
      spawnFloat16(w,direct?challenge:murder?'Murder!':alarm?'Guards!':loud?'Shots nearby!':'Who’s there?','bark');
    }
  }
  // If civilians witness an assault and cry for guards, visible Security officers nearby respond immediately.
  if(guardCallers.length&&party){
    for(const g of people){
      if(g.faction!=='vcSecurity'||g.hostile||window.unseenActor(g))continue;
      if((seesIncident(g,source,13)||guardCallers.some(c=>seesIncident(g,c,12)))&&guardCallers.some(c=>seesIncident(g,c,12))){
        g.hostile=true;g.watch=false;
        g.dir=toward(source.x-g.x,source.y-g.y);
        syncNpcVisual(g);

        spawnFloat16(g,'Security! Stand down!','bark');
      }
    }
  }
  // If faction bystanders shout after witnessing an attack on their kin, nearby armed comrades of that faction rally immediately.
  if(factionCallers.size&&party){
    for(const [cSide,callers] of factionCallers){
      for(const u of people){
        if(u.hostile||(!u.weapon&&!u.brawler)||window.unseenActor(u))continue;
        if(localSide(u)!==cSide)continue;
        if(callers.some(c=>seesIncident(u,c,12))){
          u.hostile=true;u.watch=false;
          u.dir=toward(source.x-u.x,source.y-u.y);
          syncSharedPersona2274(u);
          syncNpcVisual(u);

          spawnFloat16(u,cSide==='stacks'?'Hands off the Stacks!':'Watch their flank!','bark');
        }
      }
    }
  }
  // A surviving on-duty officer can call in their own assault. A lone
  // corpse cannot report a killer unless they are a named kin/indoor Vault City anchor.
  for(const t of victims)if((t.faction==='vcSecurity'||local?.watch?.(t))&&people.includes(t))reports.add(t);
  if(local?.charges?.(reports))return;
  const s=state.story;
  if(!s)return;
  // Unwitnessed named/kin/indoor murders (e.g. Valerie in vcMaintenance, Della/jora, Vault 8/Council officials)
  // still record persistent kin fallout & exit-zone escalation even if nobody else was inside the room.
  for(const t of victims){
    if(t.dead&&!reports.has(t)&&KIN_MURDER_PROFILES_2274[t.id])recordKinMurder2274(t,false);
  }
  if(!reports.size)return;
  // Zone-wide murder alarm & persistent cross-zone faction hostility when a murder is witnessed!
  const vcDistrict=['processingGate','outerCourtyard','vcDowntown','vcCouncil','vcCouncilChamber','vcVault8','vcMaintenance',
    'vcAmenities','vcGarden','vcAllocation','vcLaboratory','vcOrchard'].includes(window.ACTIVE_ZONE_ID);
  const seniorVcIds=new Set(['innerGateGuard','vault8Guard','councilGuard','chamberGuard','correctionsGuard','valerieMech','councilorMarsh','chamberMarsh','chamberCorvus','proconsulExam','drTroy','citizenPhyllis']);
  let lockdownTriggered=false;
  for(const t of reports){
    if(!t.dead)continue;
    const rawSide=localSide(t);
    const mSide=(t.faction==='caravan'||t.id==='caravanMira')?'caravan':rawSide;
    // Propagate murder alarm across the current zone to kin/colleagues & Vault City Security (no selective patrol amnesia).
    for(const u of people){
      if(u===t||window.unseenActor(u))continue;
      const uSide=localSide(u);
      const isKin=uSide===mSide||(mSide==='caravan'&&u.faction==='caravan');
      const isDistrictSec=vcDistrict&&u.faction==='vcSecurity';
      if((u.weapon||u.brawler)&&(isKin||isDistrictSec)){
        if(!u.hostile){
          u.hostile=true;u.watch=false;
          u.dir=toward(source.x-u.x,source.y-u.y);
          syncSharedPersona2274(u);
          syncNpcVisual(u);

          spawnFloat16(u,isDistrictSec?'Security! Lockdown!':'Murder! Take them down!','bark');
        }
      }else if(isKin){
        u.witnessedCrime=Math.max(u.witnessedCrime||0,2);
        u.flee=true;u.shaken='murder';
        (u.witnessedSides??={})[mSide]=2;
        u.lastWitnessedVictim=t.name;
        syncSharedPersona2274(u);
        seekCover(u,source,5);
      }
    }
    recordKinMurder2274(t,true);
    s.recordedMurders??={};
    if(!s.recordedMurders[t.key]){
      s.recordedMurders[t.key]=true;
      s.witnessedMurders??={};
      s.witnessedMurders[mSide]=(s.witnessedMurders[mSide]||0)+1;
      s.factionCrimes??={};
      (s.factionCrimes[mSide]??=[]).push({key:t.key,id:t.id,name:t.name,zoneId:t.zoneId,level:2});
      s.factionHostile??={};
      if(mSide==='vaultCity'){
        s.vcWantedMurder=true;
        if(s.witnessedMurders.vaultCity>=2||seniorVcIds.has(t.id)||(s.rep?.vaultCity??0)<=-5){
          s.factionHostile.vaultCity=true;
          if(!s.vcLockdown){s.vcLockdown=true;lockdownTriggered=true;}
        }
      }else if(['stacks','caravan','ncr','followers','bos','enclave'].includes(mSide)){
        s.factionHostile[mSide]=true;
      }
    }
  }
  let heat=0,karma=0;
  const factions=new Map();
  for(const t of reports){
    const prev=t.reported||0,level=t.dead?2:1;
    if(prev>=level)continue;
    t.reported=level;
    heat=Math.max(heat,(level===2?5:2)-(prev?2:0));
    karma=Math.max(karma,(level===2?25:5)-(prev?5:0));
    const side=localSide(t);
    const faction=['stacks','followers','ncr','bos'].includes(side)?side:'vaultCity';
    const points=(level===2?3:1)-(prev?1:0);
    factions.set(faction,Math.max(factions.get(faction)||0,points));
    if(side==='caravan'||t.id==='caravanMira')factions.set('caravan',Math.max(factions.get('caravan')||0,points));
  }
  if(lockdownTriggered){
    window.refreshZoneMarkers?.();
    update('VAULT CITY LOCKDOWN: Security rapid-response squads deployed across all districts!');
  }
  if(!heat)return;
  const old=s.heat||0;
  s.heat=Math.min(10,old+heat);
  addKarma2274(-karma);
  for(const [f,n] of factions)addRep2274(f,-n);
  if(s.rep?.vaultCity<=-5&&s.vcWantedMurder&&!s.vcLockdown){
    s.factionHostile??={};s.factionHostile.vaultCity=true;s.vcLockdown=true;
    window.refreshZoneMarkers?.();
  }
  if(old<4&&s.heat>=4)window.refreshZoneMarkers?.();
  const names={vaultCity:'Vault City',stacks:'the Stacks',followers:'the Followers',ncr:'the NCR',bos:'the Brotherhood',caravan:'the caravans'};
  update((karma>5?'Murder witnessed.':'Assault reported.')+' Heat '+s.heat+'/10. Standing fell with '+[...factions.keys()].map(f=>names[f]).join(', ')+'.');
}
function canBreakContact(){
  const awake=getLivingHostiles().filter(t=>!t.ko);
  return awake.length>0&&awake.every(t=>
    localRange(t,player)>10||localRange(t,player)>3&&!seesIncident(t,player,10));
}
function resumeWatch(){
  if(inBattle()||modal.open||state.hp<=0)return false;
  // Project sentries use authored range and physical sight on each crossed
  // cell, just as when standing still. The district patrol radius is wider.
  const fieldTarget=window.mapperSession?.zone?.mapper.detect;
  if(fieldTarget){
    // A periodic check in mid-stride can leave a body on one hex and
    // its occupied cell on another. Road sentries check on landing.
    if(window.mapperSession.sides&&player.moving&&
       (player.x!==player.cell.x||player.y!==player.cell.y))return false;
    const t=fieldTarget();
    if(!t)return false;
    route=[];plan=null;swipe=null;maleMotion.cancelRoute();
    player.moving=false;player.step=-1;player.phase=0;
    return window.mapperSession.api.fight(t);
  }
  const living=getZoneHumanCombatants().filter(t=>!t.dead&&t.hp>0&&!(t.ko>0)&&t.hostile&&!window.unseenActor(t));
  if(!living.length)return false;
  // Authentic Fallout 2 perception radius (fallout2-ce combat_ai.cc isWithinPerception: facing cone + PE + LOS + Sneak)
  const patrol=living.filter(t=>{
    const opts=t.isRat?{frontCap:4,backCap:2}:t.skin==='Radscorpion'?{frontCap:8,backCap:3}:
      t.watch?{frontCap:t.faction==='vcSecurity'?10:8,backCap:4}:{frontCap:t.faction==='vcSecurity'?14:10,backCap:5};
    return window.fo2WithinPerception2274?window.fo2WithinPerception2274(t,player,opts):seesIncident(t,player,opts.frontCap);
  });
  if(!patrol.length)return false;
  const watch=patrol[0];
  for(const t of patrol){
    t.watch=false;
    if(t.faction==='creature'){
      for(const pack of living){
        if(pack.faction==='creature'&&pack.isRat===t.isRat)pack.watch=false;
      }
    }
  }
  route=[];plan=null;swipe=null;maleMotion.cancelRoute();
  player.moving=false;player.step=-1;player.phase=0;
  spawnFloat16(watch,watch.isRat?'*Squeak!*':watch.skin==='Radscorpion'?'*Hiss!*':watch.faction==='vcSecurity'?'Security! Shoot on sight!':'There!','bark');
  return startCombat(true,watch);
}

window.startHostileEncounter=function startHostileEncounter(zoneId,actorIds,barkLine=''){
  zoneId=deskZone2274(zoneId,actorIds);
  const ids=Array.isArray(actorIds)?actorIds:[actorIds];
  let primary=null;
  for(const aid of ids){
    const t=getNpcCombatant(aid,zoneId||window.ACTIVE_ZONE_ID);
    if(t&&!t.dead&&t.hp>0){
      if(!primary)primary=t;
      provokeNpc(t);
      if(barkLine&&t===primary)spawnFloat16(t,barkLine,'bark');
    }
  }
  if(primary)rallyFactionAllies(primary,'encounter');
  hide();
  if(primary){
    startCombat(true,primary);
    renderVitals();renderSlot();renderScene16();
  }
  return !!primary;
};
const COMBAT_LOOT_PROPS_2274 = new Set(['cache','tunnelCache','correctionsArmory','connarFootlocker','vault8WaterChips','nixonDollShelf']);
window.COMBAT_LOOT_PROPS_2274 = COMBAT_LOOT_PROPS_2274;
function queueCombatLoot2274(dest, openFn, reachPx = 152, chargesOwnAP = true) {
  if (!inBattle() || !canManage() || modal.open) return false;
  const c = state.combat;
  const lootAP = Rules.price('inventory');
  const near = () => !dest || (localRange(player,dest)<=1 && !window.traceChannel(player,dest,'interact'));
  const nearNow = near();
  const runOpen = () => {
    if (!near()) return warn('Cannot reach the loot.');
    if (!chargesOwnAP && !spend(lootAP)) return;
    openFn();
  };
  if (nearNow) {
    if (c.ap < lootAP) return warn('Need ' + lootAP + ' AP to loot (' + c.ap + ' AP available).');
    runOpen();
    return true;
  }
  let path = accessiblePath(player.cell, dest);
  if (!path.length && dest !== player.cell) path = closePath(player.cell, dest) || [];
  if (!path.length) return warn('No path to loot target.');
  const stepCost = typeof moveStepCost2274 === 'function' ? moveStepCost2274() : (state.crippled === 'leg' ? 4 : 1);
  const netMoveCost = Math.max(0, path.length * stepCost - (c.freeMoveAP || 0));
  if (netMoveCost + lootAP > c.ap) {
    return warn('Need ' + netMoveCost + ' AP to reach + ' + lootAP + ' AP to loot (' + c.ap + ' AP available).');
  }
  c.pendingLoot = runOpen;
  moveCombat(path, false);
  return true;
}
window.queueCombatLoot2274 = queueCombatLoot2274;
function openNpcCorpseLoot(t){
  if(!t?.isNpc||!t.dead)return;
  if(t.isWild)return update(t.name+' lies still.');
  if(t.isRat)return rats.examine(t);
  if(t.isDog)return t.roadDog?update(t.name+' lies still.'):yardDog.examine();
  if(inBattle()&&!canManage())return;
  if(t.id==='keeper'&&state.bag.annexCard)delete t.loot.annexCard;
  if(t.id==='fitter'&&state.story?.toolIssued)delete t.loot.wrench;
  const open=()=>loot22('npc:'+t.key,t.name,t.loot,false,t);
  if(inBattle())return open();
  if(!reduced&&playMotion37('pickup',()=>{},()=>{if(!$('#modal').open&&t.dead)open()}))return;
  open();
}
// Workers already have a .28 s hit timer and the player's empty-hand
// roll has an advance miss cue. Reuse the equipped actor's six facings
// and the original reaction tables. No prediction or independent timer.
function workerResponse(t){
  const a=state.combat.action;
  if(reduced||a?.target!==t||!t.isNpc||t.attackPose||t.dead||t.prone||
     t.downed||t.ko||t.isDog||t.isRat)return null;
  if(t.skin==='Peasant')return window.actorTakes?.defend?.(t,a)??null;
  if(!art.reactions?.[t.skin])return null;
  if(t.skin==='T51b')return t.weapon?window.actorTakes?.defend?.(t,a)??null:null;
  if(!['Vault','Combat','Metal','Leather','Jacket'].includes(t.skin))return null;
  if(t.weapon)return window.actorTakes?.defend?.(t,a)??null;
  if(a.contact&&a.result?.hit&&t.hitT>0){
    const hit=counterReaction(true,t.dir??2,toward(player.x-t.x,player.y-t.y));
    return playerCell(t.skin,clipFrame(hit,1-t.hitT/.28));
  }
  if(!unarmed(a.kind)||a.mode?.weapon||a.pending?.hit!==false||a.pending.fumble||a.wall)return null;
  const elapsed=a.t-a.wind+.125;
  if(elapsed<0||elapsed>=.5)return null;
  return playerCell(t.skin,clipFrame('dodge',elapsed/.5));
}
// The district fighter has the same contact cell (113) as the
// player's punch. Play its neighbours on the enemy's own clock.
// The shorter suit banks have standing bookends at 109 and 118.
function fistBank(t){
  return art.strikes?.[t.skin]&&['Vault','Combat','Metal','Leather','Jacket'].includes(t.skin);
}
function workerPunch(t){
  const bare=t===state.companion&&!t.weapon&&!t.attackPose&&partyShot(t);
  const reply=bare||window.actorTakes?.partnerStrike?.(t);
  const a=reply||state.combat.action;
  if(reduced||(!reply&&t.attackPose!==113)||t.weapon||(!bare&&!t.isNpc)||
     a?.kind!=='npcPunch'||a.attacker!==t||a.weapon||!fistBank(t))return null;
  const i=a.t<a.wind?Math.floor(4*a.t/a.wind):
    4+Math.floor(7*(a.t-a.wind)/(a.span-a.wind));
  if(i>=10||t.skin!=='Vault'&&(i===0||i===9))return 0;
  return playerCell(t.skin,9+i);
}
// District party attacks resolve immediately. Use the same contact and
// recoil window as mapper/tactics.mjs during the existing handoff. Keep
// this out of the saved party, turn queue, attack rolls and ammunition.
let partyVolley=null;
function partyShot(t){
  const shot=partyVolley;
  if(!shot||t!==state.companion||shot.attacker!==t||shot.weapon!==t.weapon||
     !state.combat.active||t.dead||t.downed||t.ko||t.prone||t.movingPose||reduced)return null;
  return shot;
}
function drawHumanCombatant(t,x,y,h,isHovered=false,useLocalOrigin=false,g=ctx,reuseRim=null){
  const skin=t.skin||'Peasant',id=Appearance.clean(t.appearance);
  const row=t.dir??2;
  let gx=useLocalOrigin?0:x,gy=useLocalOrigin?0:y;
  const fall=window.impactMotion.human(t);
  if(fall){
    g.save();g.translate(Math.round(gx),Math.round(gy));
    if(g===ctx)maleMotion.shade(g,skin,fall.row,fall.pose,h);
    castFrame(g,skin,fall.row,fall.pose,0,0,h,id);
    g.restore();return;
  }
  if(g===ctx&&!useLocalOrigin)window.fieldFidgets?.see(t,x,y,h);
  if(window.sheetCast?.uses(t)&&sheetCast.draw(t,gx,gy,g))return;
  if(t.isWild)return roadFauna.draw(t,gx,gy,g);
  if(t.isRat)return rats.draw(t,gx,gy,g);
  if(cityCast.has(skin))return cityCast.world(t,gx,gy,h,isHovered,g,g!==ctx);
  if(skin==='Radscorpion'&&typeof adultFrames31==='object'&&art.rad){
    const sc=t.scale||0.90,z=adultScale31()*sc;
    const facing=t.prone&&t.downDir!=null?t.downDir:row;
    const r=((facing%6)+6)%6;
    const {frame,mirror,spread,page=art.rad}=districtPose31(t,r);
    const [sx,sy,w,fh,px,py]=frame;
    const hoverAttack=!t.dead&&isHovered&&(yardMode16==='attack'||field.classList.contains('attack-mode')||inBattle());
    const hoverCmd=!t.dead&&isHovered&&!hoverAttack&&(yardMode16==='command'||shiftPeek16);
    g.save();
    g.translate(Math.round(gx),Math.round(gy-adultGround31*z));
    if(!t.dead){
      g.save();g.translate(0,adultGround31*z);g.scale(1,.32);window.actorGround2274(g,()=>glow(0,-8,88*z,'#140b03',.72));g.restore();
    }
    g.scale(mirror?-z:z,z);
    if(!radShadows.has(frame)){
      const shade=document.createElement('canvas');shade.width=w;shade.height=fh;
      const sg=shade.getContext('2d');
      combatPages.blit(sg,page,sx,sy,w,fh,0,0,w,fh);
      sg.globalCompositeOperation='source-in';sg.fillStyle='#140b03';sg.fillRect(0,0,w,fh);
      radShadows.set(frame,shade);
    }
    if(!t.dead&&g===ctx){
      g.save();g.transform(1,.015,mirror?.53:-.53,.24,0,adultGround31*.76);g.globalAlpha=.44;
      window.actorGround2274(g,()=>g.drawImage(radShadows.get(frame),-px,-py));g.restore();
    }
    if(spread&&spread<1)adultPool31(g,r,w,fh,spread);
    const drawR=()=>combatPages.blit(g,page,sx,sy,w,fh,-px,-py,w,fh);
    if(hoverAttack){
      g.shadowColor='#ff1c0a';g.shadowBlur=4;
      for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]]){g.shadowOffsetX=dx;g.shadowOffsetY=dy;drawR();}
    }else if(hoverCmd){
      g.shadowColor=shiftPeek16?'#ffd557':'#86f552';g.shadowBlur=3;
      for(const [dx,dy] of [[-1.6,0],[1.6,0],[0,-1.6],[0,1.6]]){g.shadowOffsetX=dx;g.shadowOffsetY=dy;drawR();}
    }else drawR();
    g.restore();
    return;
  }
  const has3D=typeof humanFrames==='object'&&!!humanFrames[skin];
  const sleeping=has3D&&t.resting&&window.mapperSession&&!inBattle()&&!t.movingPose;
  if(!t.dead&&(t.prone||t.ko>0||t.downed||sleeping)){
    if(has3D){
      g.save();
      if(!useLocalOrigin)g.translate(Math.round(x),Math.round(y));
      const a=state.combat.action,rising=a?.kind==='npcStand'&&a.attacker===t;
      const clip=t.faceDown?'body/RiseChest':'body/RiseBack';
      const count=humanFrames[skin][clip].length;
      const pose=rising?clip+':'+Math.min(count-1,Math.floor(a.t/a.span*count)):
        maleMotion.falling(a,t)??(t.faceDown?'body/Prone:0':'body/Supine:0');
      if(g===ctx)maleMotion.shadeFall(g,t,skin,t.downDir??row,pose,h);
      castFrame(g,skin,t.downDir??row,pose,0,0,h,id);
      g.restore();
      return;
    }
    g.save();
    if(!useLocalOrigin)g.translate(Math.round(x),Math.round(y));
    g.rotate(row<3?1.48:-1.48);g.scale(1,.72);
    castFrame(g,skin,row,0,0,h*.30,h,id);
    g.restore();
    return;
  }
  if(t.dead){
    if(has3D){
      if(window.fieldMotion?.terminal(g,t,gx,gy,h,row))return;
      const death=skin==='Vault'&&!maleMotion.alreadyDown(t)&&t.death;
      const ft=t.fallT??(death?.duration??1);
      const pose=death?maleMotion.shotPose(death,ft):maleMotion.ordinary(t,ft);
      const facing=death?death.heading:t.downDir??row;
      g.save();
      if(!useLocalOrigin)g.translate(Math.round(x),Math.round(y));
      if(pose==='body/Supine:0'||pose==='body/Pool:0')
        maleMotion.ground(g,skin,facing,pose==='body/Supine:0'?'wound':pose,0,0,h,ft-(maleMotion.alreadyDown(t)?0:.68));
      maleMotion.shade(g,skin,facing,pose,h);
      castFrame(g,skin,facing,pose,0,0,h,id);
      g.restore();
      return;
    }
    // Clean fallen corpse for Skirt / Vest civilian sheets
    g.save();
    if(!useLocalOrigin)g.translate(Math.round(x),Math.round(y));
    g.save();g.scale(1,.36);window.actorGround2274(g,()=>glow(0,4,h*.36,'#3d0606',.82));g.restore();
    g.rotate(row<3?1.48:-1.48);
    g.scale(1,.72);
    castFrame(g,skin,row,0,0,h*.30,h,id);
    g.restore();
    return;
  }
  // Keep the response and targeting outline on the same source cell.
  const response=workerPunch(t)??workerResponse(t)??window.actorTakes?.partnerHit?.(t)??
    (t.isNpc&&t.skin==='Peasant'?window.actorTakes?.civilian?.(t):null)??null;
  if(response!==null&&g===ctx&&!useLocalOrigin&&!isHovered){
    return drawCast(skin,row,response,x,y,h,false,t.id,id);
  }
  let pose=0;
  const volley=has3D&&partyShot(t);
  const answer=has3D&&window.actorTakes?.answer?.(t);
  const reply=has3D&&(window.mapperSession?.tactics?.reply(t)||answer||(volley&&!volley.dedicated&&volley));
  const carried=has3D&&t===state.companion?window.actorTakes?.ally?.(t,reply):null;
  if(response!==null)pose=response;
  else if(carried)pose=carried;
  else if(reply&&maleMotion.authored(reply.weapon))pose=maleMotion.guardPose(t,reply);
  else if(t===state.companion&&t.id==='bex'&&t.weapon==='pistol'&&has3D){
    pose=t.attackPose||(t.movingPose?(skin==='Peasant'||skin==='T51b'?t.movingPose:2*t.movingPose-1):0);
  }else if(t===state.companion&&has3D&&maleMotion.authored(t.weapon)){
    pose=t.movingPose?maleMotion.walk(t.weapon,t.movingPose-1):maleMotion.idle(t.weapon,Math.max(0,window.fieldFidgets?.age(t)??0));
  }else if(skin==='Combat'||has3D&&maleMotion.equipped(t))pose=maleMotion.guardPose(t,state.combat.action);
  else if(t.attackPose){
    if(has3D&&typeof t.attackPose==='string')pose=t.attackPose;
    else if(typeof t.attackPose==='number'&&art.strikes?.[skin])pose=t.attackPose;
  }else if(t.hitT>0&&art.reactions?.[skin]){
    pose=201;
  }else if(t.movingPose){
    pose=t.movingPose;
  }
  const flight=has3D&&response===null&&!carried&&window.castMotion?.flight(t,pose);
  if(flight){
    pose=flight.pose;
    if(!useLocalOrigin){gx+=flight.x;gy+=flight.y}
  }
  const armedHit=response===null&&t.hitT>0&&has3D&&maleMotion.equipped(t)&&!humanFrames[skin]?.[maleMotion.family(t.weapon)+'/React'];
  const jitter=response===null&&t.hitT>0&&(!art.reactions?.[skin]||armedHit)?(Math.sin(t.hitT*55)*4):0;
  const hoverAttack=isHovered&&(yardMode16==='attack'||field.classList.contains('attack-mode'));
  const hoverCmd=isHovered&&!hoverAttack&&(yardMode16==='command'||shiftPeek16);
  if(hoverAttack){
    g.save();
    g.shadowColor='#ff1c0a';g.shadowBlur=4;
    for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]]){
      g.shadowOffsetX=dx;g.shadowOffsetY=dy;
      castFrame(g,skin,row,pose,gx+jitter,gy,h,id);
    }
    g.restore();
    return;
  }
  if(hoverCmd&&!inBattle()){
    g.save();
    g.shadowColor=shiftPeek16?'#ffd557':'#86f552';g.shadowBlur=3;
    for(const [dx,dy] of [[-1.6,0],[1.6,0],[0,-1.6],[0,1.6]]){
      g.shadowOffsetX=dx;g.shadowOffsetY=dy;
      castFrame(g,skin,row,pose,gx+jitter,gy,h,id);
    }
    g.restore();
    return;
  }
  if(flight&&g===ctx&&!useLocalOrigin)return drawCast(skin,row,pose,gx,gy,h,false,t.id,id);
  if(carried&&pose===carried&&g===ctx&&!useLocalOrigin){
    drawCast(skin,row,pose,gx+jitter,gy,h,false,t.id,id);
    window.actorTakes.allyLight(g,t,reply,pose,row,h,Math.round(gx+jitter),Math.round(gy));
    return;
  }
  // One world-space cast with its own shadow. The outline above
  // samples the same pose without duplicating the firing light.
  if(g===ctx&&!useLocalOrigin&&typeof pose==='string'&&t.isNpc&&
     t!==state.companion&&maleMotion.equipped(t)){
    drawCast(skin,row,pose,gx+jitter,gy,h,false,t.id,id);
    const a=answer||state.combat.action;
    if(a?.kind==='npcShoot'&&a.attacker===t){
      g.save();g.translate(Math.round(gx+jitter),Math.round(gy));
      maleMotion.discharge(g,skin,row,pose,h,a);
      g.restore();
    }
    return;
  }
  // Only the outline caller supplies this check. Select the frame and
  // impact displacement afresh, including immediate changes of facing.
  if(reuseRim&&typeof pose==='string'&&pose[0]!=='@'&&reuseRim(skin,row,pose,gx+jitter,gy,id))return;
  castFrame(g,skin,row,pose,gx+jitter,gy,h,id);
  if(volley&&g===ctx&&!useLocalOrigin&&typeof pose==='string'&&volley.t-volley.wind<.08&&
     !goods[volley.weapon].weapon.energy&&humanLayers[skin]?.lights[pose]?.[row]){
    g.save();g.translate(gx+jitter,gy);
    maleMotion.discharge(g,skin,row,pose,h,volley);
    g.restore();
  }
}

function initCombat(){
  const cell=nearest(998,748);
  state.profile??={level:5,strength:protection(state).strength,agility:10,unarmed:75};
  state.npcCombat={};
  resetZoneActorHomes();
  state.combat={active:false,round:0,turn:'free',ap:0,guard:0,action:null,queue:null,attackMode:false,
    target:null,enemyQueue:[],activeEnemy:null,
    modes:[0,0],notice:null,bursts:[],foe:{isFoe:true,kind:'radscorpion',id:'enemy',name:'Radscorpion',x:cell.x,y:cell.y,cell,hp:Rules.foeHP,maxHP:Rules.foeHP,ac:8,dt:1,dr:20,sizeBonus:15,engaged:false,tail:false,claws:false,slow:false,stun:false,blind:false,loot:{tail:1}}};
  positionFoe();
}
function inBattle(){return !!state.combat?.active}
function canManage(){
  const c=state.combat;
  return !!(!motion20&&!gate18&&!maleMotion.demo&&ready&&state.hp>0&&!state.ending&&!player.moving&&(!c?.active||c.turn==='player'&&!c.action));
}
function syncAttackMode(){
  const enabled=(yardMode16==='attack'||(inBattle()&&state.combat.attackMode))&&canManage()&&hasWeaponOrFist20();
  field.classList.toggle('attack-mode',enabled);
  if(!enabled&&yardMode16==='attack'&&!canManage()){}
  else if(!hasWeaponOrFist20()&&yardMode16==='attack'){yardMode16='move';if(state.combat)state.combat.attackMode=false;}
  field.classList.toggle('hex-mode',yardMode16==='move');
  field.classList.toggle('cmd-mode',yardMode16==='command');
  if(inBattle())field.style.cursor='';
}
function toggleAttackMode(){
  if(!canManage()||modal.open||!hasWeaponOrFist20())return;
  cycleYardMode16();
}
function warn(line){update(line);audio.play('denied');return false}
function spend(cost){
  if(!inBattle())return true;
  const c=state.combat;
  if(!canManage())return false;
  if(c.ap<cost)return warn('Not enough Action Points.');
  c.ap-=cost;renderVitals();return true;
}
function unarmed(id){return id==='punch'||id==='kick'}
function currentMode(id=handAction(state),target=activeTarget(),originCell=null){
  if(goods[id]?.weapon)return mode18(id,target,originCell);
  const list=Unarmed.modes(id,state.profile);
  return list[state.combat.modes[id==='kick'?1:0]]||list[0];
}
function labelOf(id){return unarmed(id)?currentMode(id).name:goods[id].name}
function aimChance(part,target=activeTarget(),originCell=null){
  const from=originCell||player;
  if(target&&armed18()&&window.traceWall(from,target))return 0;
  const id=handAction(state);
  return Rules.chance(currentMode(id,target,originCell),part,state.profile,target);
}
function accessiblePath(from,to){
  const foe=state.combat?.foe;
  return findPath(from,to,foeAlive()?foe.cell:null);
}
function closePath(from,to){
  // A short route to contact, biased toward a side view for readability.
  let best=null,score=Infinity;
  for(const cell of to.near){
    const path=from===cell?[]:findPath(from,cell,to);
    if(from!==cell&&!path.length)continue;
    const rank=path.length*10+(cell.y===to.y?0:cell.y>to.y?2:1);
    if(rank<score){score=rank;best=path}
  }
  return best;
}
function frameDuel(){
  // Free Fallout 2 camera: never yank or bounce the viewport back to the hero during combat.
}
// Keep the two silhouettes legible on one projected hex. Small figures can
// stand a little closer together so that the strikes still make contact.
function duelOffset(){
  const c=state.combat,f=activeTarget();
  if(!c?.active||!f||f.isNpc||f.hp<=0||player.moving)return 0;
  if(window.ACTIVE_ZONE_ID!=='processingGate'||!f.cell?.near?.includes(player.cell))return 0;
  return (armorSize*(f.cell.y===player.cell.y?.63:.35)-Math.abs(f.x-player.x))*.5;
}
function facing(){
  const f=activeTarget();
  if(!f)return player?.dir||1;
  return f.x>=player.x?1:-1;
}
// Check completed hexes, including the last one on a queued interaction.
// findPath() returns [] for an unreachable cell as well as for distance zero.
function checkHostileRange(){
  if(state.room||inBattle()||!foeAlive()||state.hp<=0||state.ending||modal.open)return false;
  const foe=state.combat.foe;
  const path=findPath(player.cell,foe.cell);
  if(!path.length||path.length>sneakRange16(foe))return false;
  if(window.traceChannel?.(foe,player,'sight'))return false;
  route=[];plan=null;swipe=null;
  maleMotion.cancelRoute();
  player.moving=false;player.step=-1;player.phase=0;
  return startCombat(true,foe);
}
const retryFields2274=['treatmentHistory','clockTick','eventSerial','events2274','flares','loadVersion','handLoad','extraLoads','attachment',
  'loadQuarantine','containerLoads','sneak','sneakSuccess','sneakDue','sneakCheck','playerKO','loseTurn','koUntil','killCounts','playerBlind','lastDamage','exposure','effects'];
function duelSnapshot(){
  const c=state.combat;
  const npcSnap={};
  for(const [k,v] of Object.entries(state.npcCombat||{})){
    npcSnap[k]=structuredClone({...v,cell:undefined,attackPose:null});
  }
  return {timed:structuredClone(Object.fromEntries(retryFields2274.map(k=>[k,state[k]]))),dog:structuredClone(state.dog),story:structuredClone(state.story),profile:structuredClone(state.profile),
    xpEarned:state.xpEarned,levelUps:state.levelUps,maxHP:state.maxHP,foeXP:state.foeXP,zoneId:window.ACTIVE_ZONE_ID,ammoType:state.ammoType,weapons:structuredClone(state.weapons||{}),drops:structuredClone(state.drops||[]),
    rounds:state.rounds,gunMode:state.gunMode,armor:state.armor,hp:state.hp,poison:state.poison||0,rads:state.rads||0,
    poisonSeconds:state.poisonSeconds||0,antidoteSeconds:[...(state.antidoteSeconds||[])],
    radFlush:structuredClone(state.radFlush||[]),radiationMinutes:state.radiationMinutes||0,
    crippled:structuredClone(state.crippled||null),playerProne:!!state.playerProne,playerStun:state.playerStun||0,superBacklash:structuredClone(state.superBacklash||[]),radFlush:structuredClone(state.radFlush||[]),
    caps:state.caps??0,karma:state.karma??0,clockMin:state.clockMin??480,
    traits:(state.traits||[]).slice(),perks:(state.perks||[]).slice(),
    appearance:structuredClone(state.appearance),
    companion:state.companion?structuredClone({...state.companion,cell:undefined,movingPose:0}):null,
    party:(state.party||[]).filter(Boolean).map(cp=>structuredClone({...cp,cell:undefined,movingPose:0})),
    chems:structuredClone(state.chems||{active:{},addicted:{}}),
    traps:structuredClone(state.traps||[]),
    merchants:structuredClone(state.merchants||{}),
    firstAidUses:state.firstAidUses??3,doctorUses:state.doctorUses??2,
    bag:{...state.bag},hands:state.hands.slice(),reserved:state.reserved.slice(),active:state.active,
    here:player.cell,dir:player.dir,row:player.row,foe:{...c.foe,loot:{...c.foe.loot}},npcCombat:npcSnap,modes:c.modes.slice(),history:state.history.length};
}
// CE combat.cc 2933–3066. The first exchange is special. The next
// rounds sort the whole participating roster by Sequence, then Luck.
// Equal keys retain their previous relative order, including after load.
function sequenceOrder2274(rows,opening=null){
  const seen=new Set();
  const present=rows.filter(r=>r.id&&r.alive!==false&&!seen.has(r.id)&&seen.add(r.id));
  if(opening){
    const ids=new Set(present.map(r=>r.id));
    return [...new Set([...opening,'@player'])].filter(id=>ids.has(id));
  }
  return present.sort((a,b)=>b.sequence-a.sequence||b.luck-a.luck).map(r=>r.id);
}
function enemySequence(t){
  return t===player?playerSequence16():t.sequence??2*(t.perception??(t.isFoe?2:5));
}
function orderedHostiles(){
  return getLivingHostiles().sort((a,b)=>enemySequence(b)-enemySequence(a)||(b.luck??5)-(a.luck??5));
}
function combatRows2274(extras=[]){
  const sides=window.mapperSession?.sides,c=state.combat;
  const fleeing=getZoneHumanCombatants().filter(t=>!t.hostile&&t.escape);
  const actors=new Set([player,...(sides?.queue()||orderedHostiles()),...companionsPresentHere2274(),...fleeing,...extras]);
  const eligible=t=>t===player||t?.hp>0&&!t.dead&&!t.withdrawn;
  const old=(c.actorOrder||[]).map(combatActor2274).filter(t=>actors.has(t));
  return [...new Set([...old,...actors])].filter(eligible).map(t=>({
    id:combatId2274(t),sequence:enemySequence(t),luck:t===player?effectiveStat2274('luck'):t.luck??5
  }));
}
function nextRound2274(){
  const c=state.combat;
  if(!hasEngagedHostile()&&!window.mapperSession?.sides?.queue().length)return leaveBattle('No opponent is pursuing you.');
  c.round++;c.ratsActed=false;
  advanceClock21(5/60,{combat:true});
  if(state.hp<=0||!c.active)return;
  c.actorOrder=sequenceOrder2274(combatRows2274());
  c.remaining=c.actorOrder.slice();c.acted=[];delete c.pushSpent;
  dispatchActor2274();
}
function dispatchActor2274(){
  const c=state.combat;
  c.activeEnemy=null;c.enemyQueue=[];c.enemyAP=0;c.attacks=0;
  while(c.remaining.length){
    const id=c.remaining.shift(),t=combatActor2274(id);
    if(!t||c.acted.includes(id))continue;
    if(window.mechanicsTrace2274)window.mechanicsTrace2274('actor',{id,round:c.round});
    c.acted.push(id);
    if(t===player){
      nextAction('handoff',.24);
      return;
    }
    const ally=allCompanions2274().includes(t);
    if(!t.hp||t.dead||t.withdrawn||t.downed||ally&&!companionsPresentHere2274().includes(t))continue;
    if(!ally&&!t.isFoe&&!t.hostile&&!t.escape&&!window.mapperSession?.sides?.active(t))continue;
    c.enemyQueue=[t];c.activeEnemy=t;t.guard=0;
    c.enemyAP=t.apMax??8;
    if(ally&&c.pushSpent?.[id]){
      c.enemyAP=Math.max(0,c.enemyAP-c.pushSpent[id]);
      delete c.pushSpent[id];
    }
    nextAction('wait',.46);
    return;
  }
  if(rats.localNest()&&rats.support())return;
  finishAllies();
}
function startCombat(detected=false,initialTarget=null,observing=false,initiator=null){
  if(state?.story?.imprisoned)return warn('Cell B is sealed. Speak to Barkus or inspect the force-field relay.');
  if(!canManage()||modal.open)return false;
  const c=state.combat;
  if(initialTarget){
    c.target=initialTarget;
    window.fieldMotion?.prime(initialTarget,handAction(state));
    if(initialTarget.watch&&seesIncident(initialTarget,player,10))initialTarget.watch=false;
  }
  if(detected&&(!initialTarget||initialTarget.isFoe)&&foeAlive()){c.foe.engaged=true;c.target=c.foe;}
  if(c.active){
    // Combat may be opened with A, before any opponent has been chosen.
    if(c.round===1&&c.actorOrder?.length===1&&initialTarget&&c.turn==='player'){
      const id=combatId2274(initialTarget);
      if(id&&!c.actorOrder.includes(id)){c.openingPair.push(id);c.actorOrder.push(id);c.remaining.push(id);}
    }
    return true;
  }
  startAudio();hint('');closeYardMenu16();
  // Choosing combat does not consume concealment. Detection does.
  if(detected&&state.sneak)stopSneak2274();
  c.checkpoint=duelSnapshot();
  clearFieldSkill();
  const sides=window.mapperSession?.sides,plot=observing?sides.queue():[];
  const attacker=initiator||(observing?plot[0]:detected?initialTarget:player)||player;
  const defender=observing?plot.find(t=>t!==attacker&&sides.spec(t)?.side===sides.spec(attacker)?.opposed):
    detected?player:initialTarget;
  c.actorOrder=[];delete c.pushSpent;
  const openingPair=[attacker,defender].filter(Boolean).map(combatId2274).filter(Boolean);
  const order=sequenceOrder2274(combatRows2274([attacker,defender]),openingPair);
  const pSeq=playerSequence16();
  const maxAPNow = typeof effectiveMaxAP2274 === 'function' ? effectiveMaxAP2274() : Rules.maxAP;
  Object.assign(c,{active:true,round:1,turn:'enemy',guard:order[0]!=='@player'?maxAPNow:0,ap:0,freeMoveAP:0,enemyAP:0,
    actorOrder:order,remaining:order.slice(),acted:[],initiative:pSeq,openingPair,damageBy:{},victims:[],
    enemyQueue:[],activeEnemy:null,opening:false,blasts:[],attacks:0,attackMode:false});
  if(order[0]!=='@player'){
    setYardMode16('move',true);
    frameDuel();positionFoe();audio.play('engage');syncMusicZone16();
    dispatchActor2274();
    update(observing?'Crossfire! You have not taken a side.':attacker.name+' gets the first move.');
    return true;
  }
  c.acted.push(c.remaining.shift());
  Object.assign(c,{active:true,round:1,turn:'player',guard:0,ap:maxAPNow,freeMoveAP:(typeof perkRank2274==='function'?perkRank2274('bonusMove')*2:0),enemyQueue:[],activeEnemy:null,blasts:[],attackMode:hasWeaponOrFist20()});
  if(state.playerProne){
    const standAp=standCost2274(c.ap,hasPerk2274('quickRecovery'));
    c.ap=Math.max(0,c.ap-standAp);state.playerProne=false;
  }
  setYardMode16(c.attackMode?'attack':'move',true);
  frameDuel();positionFoe();audio.play('engage');syncMusicZone16();
  if(observing)update('Crossfire. Space to watch a round or Enter to break off.');
  else if(detected===true){
    update('Your turn. Sequence '+pSeq+'.');
  }else if(hasEngagedHostile()){
    update('Combat started (Sequence '+pSeq+' vs '+enemySequence(initialTarget||orderedHostiles()[0]||c.foe)+'). Your turn.');
  }else{
    update('Combat started. Select a target to attack, or press Enter to end combat.');
  }
  return true;
}
function endCombat(){
  if(!inBattle()||!canManage()||modal.open)return false;
  // The nest is territorial. Withdrawing clears its aggression, not wounds or XP.
  const enemies=getLivingHostiles();
  if(enemies.length&&enemies.every(t=>t.isRat&&localRange(t,player)>4)){
    for(const t of enemies){t.hostile=true;t.watch=true;}
    leaveBattle('You shake off the rats.');return true;
  }
  if(canBreakContact()){
    for(const t of getLivingHostiles())if(t.isNpc)t.watch=true;
    leaveBattle('You broke contact. Stay out of their sight.');
    return true;
  }
  if(hasAwakeHostile())return warn('Cannot end combat while hostiles are engaged.');
  const knocked=getLivingHostiles().filter(h=>h.ko>0);
  if(knocked.length){
    for(const k of knocked){k.watch=true;}
    leaveBattle('Hostiles knocked unconscious — slipped away without killing.');
    return true;
  }
  leaveBattle('Combat ended.');
  return true;
}
function leaveBattle(line){
  const c=state.combat;
  if(rocketImpacts.has(c)||window.impactMotion.busy())return;
  window.impactMotion.clear();
  const wasActive=c.active;
  c.ratsActed=false;c.opening=false;c.initiative=null;
  for(const t of getZoneHumanCombatants()){delete t.investigate;delete t.lostSince;}
  c.actorOrder=[];c.acted=[];c.remaining=[];c.openingPair=[];delete c.pushSpent;
  for(const t of allCompanions2274()){t.guard=0;if(!t.hostile)delete t.holdFire;}
  if(wasActive)for(const t of [...getZoneHumanCombatants(),yardDog.here()]){
    if(t)t.guard=0;
    if(t&&!t.dead&&t.hp>0&&t.weapon){
      const w=goods[t.weapon]?.weapon,cap=magazineCapacity18(w);
      if(cap&&(t.rounds||0)<cap&&t.loot){
        const ammoId=t.fieldAmmo&&t.loot[t.fieldAmmo]>0?t.fieldAmmo:w.ammo?.find(k=>t.loot[k]>0);
        if(ammoId){
          const need=cap-(t.rounds||0),take=Math.min(need,t.loot[ammoId]);
          t.rounds=(t.rounds||0)+take;t.fieldAmmo=ammoId;
          t.loot[ammoId]-=take;if(t.loot[ammoId]<=0)delete t.loot[ammoId];
        }
      }
    }
    if(t?.isRat&&!window.mapperSession?.sides){
      t.hostile=!t.dead;
      t.watch=!t.dead;
    }
    if(t?.reported===1&&!t.dead&&!t.hostile)t.escapedIncident=true;
  }
  if(wasActive){state.playerProne=false;state.playerKO=false;state.playerStun=0;state.loseTurn=false;}
  if(c.foe)delete c.foe.fallT;
  delete c.death;delete c.faceDown;
  Object.assign(c,{active:false,action:null,queue:null,pendingLoot:null,target:null,enemyQueue:[],activeEnemy:null,turn:'free',ap:0,freeMoveAP:0,guard:0,checkpoint:null,attackMode:false});
  setYardMode16('move',true);previewAP16(0);
  if(wasActive){audio.play('shutterClose');syncMusicZone16();}
  hint('');positionFoe();update(line);
}
function restoreDuel(){
  const k=state.combat.checkpoint;
  if(!k)return restart();
  if(k.story)Object.assign(state,{dog:structuredClone(k.dog),story:structuredClone(k.story),profile:structuredClone(k.profile),xpEarned:k.xpEarned,
    levelUps:k.levelUps,maxHP:k.maxHP,foeXP:k.foeXP});
  cancel18();state.ammoType=k.ammoType;state.weapons=structuredClone(k.weapons||{});state.drops=structuredClone(k.drops||[]);renderDrops21();
  state.rounds=k.rounds;state.gunMode=k.gunMode;state.hp=k.hp;state.poison=k.poison||0;state.rads=k.rads||0;
  state.poisonSeconds=k.poisonSeconds||0;state.antidoteSeconds=[...(k.antidoteSeconds||[])];
  state.radFlush=structuredClone(k.radFlush||[]);state.radiationMinutes=k.radiationMinutes||0;
  state.crippled=structuredClone(k.crippled||null);state.playerProne=!!k.playerProne;state.playerStun=k.playerStun||0;state.superBacklash=structuredClone(k.superBacklash||[]);state.radFlush=structuredClone(k.radFlush||[]);
  state.caps=k.caps??state.caps;state.karma=k.karma??state.karma;if(k.clockMin!=null)state.clockMin=k.clockMin;
  if(k.traits)state.traits=k.traits.slice();
  if(k.perks)state.perks=k.perks.slice();
  if(k.appearance!==undefined){state.appearance=structuredClone(k.appearance);Appearance.apply(state.appearance);}
  state.companion=k.companion?structuredClone(k.companion):null;
  state.party=Array.isArray(k.party)?k.party.map(cp=>structuredClone(cp)):[];
  if(k.chems)state.chems=structuredClone(k.chems);
  if(k.traps)state.traps=structuredClone(k.traps);
  if(k.merchants)state.merchants=structuredClone(k.merchants);
  state.firstAidUses=k.firstAidUses??3;state.doctorUses=k.doctorUses??2;Object.assign(state,structuredClone(k.timed||{}));state.bag={...k.bag};state.hands=k.hands.slice();state.reserved=k.reserved.slice();state.active=k.active;state.history.length=k.history;
  maleMotion.cancelRoute();
  Object.assign(player,{cell:k.here,x:k.here.x,y:k.here.y,row:k.row,dir:k.dir,step:-1,moving:false});
  route=[];plan=null;hide();state.combat.active=false;wear(state,k.armor);initCombat();
  Object.assign(state.combat.foe,{...k.foe,loot:{...(k.foe.loot||{})}});state.combat.modes=k.modes.slice();
  if(k.npcCombat){
    state.npcCombat={};
    for(const [nk,nv] of Object.entries(k.npcCombat)){
      state.npcCombat[nk]=structuredClone({...nv,loot:{...(nv.loot||{})}});
      syncNpcVisual(state.npcCombat[nk]);
    }
  }
  if(typeof syncCompanionMarker2274==='function')syncCompanionMarker2274();
  window.refreshZoneMarkers?.();
  positionFoe();startCombat();
  if(k.savedTurn){
    resumeTurn2274(k.savedTurn);
  }
  renderVitals();renderSlot();if(typeof renderStatus16==='function')renderStatus16();
}
function openInventory(){
  if(!canManage()||modal.open)return;
  if(inBattle()){
    const need=Rules.price('inventory');
    if(state.combat.ap<need){audio.play('denied');return warn("You don't have enough action points to use inventory.");}
    if(!spend(need))return;
  }
  audio.play('ui');renderSlot();inventory();
}
function targetStatus(target=null){
  const c=state.combat,f=target||c.foe,id=handAction(state);
  if(!f)return '';
  const nm=f.name||'Radscorpion';
  if(f.isDog&&f.roadDog&&(f.dead||!inBattle()&&yardMode16!=='attack'))return f.name+(f.dead?' · Dead.':' · Approach');
  if(f.isDog&&(f.dead||!inBattle()&&yardMode16!=='attack'))return f.dead?'Courtyard dog · Dead.':'Courtyard dog · Approach';
  if(f.hp<=0||f.dead){
    if(f.isFoe)return f.loot.tail?'Search radscorpion.':'Radscorpion · Empty.';
    const hasLoot=f.caps>0||Object.values(f.loot||{}).some(v=>v>0);
    return hasLoot?'Loot '+nm+'.':nm+' · Dead.';
  }
  const atkCursor=yardMode16==='attack'||field.classList.contains('attack-mode');
  const aware=(typeof hasPerk2274==='function'&&hasPerk2274('awareness'));
  const awareTag=aware?(' · '+f.hp+'/'+(f.maxHP||f.hp)+' HP'+(f.weapon&&goods[f.weapon]?' · '+goods[f.weapon].name:'')+' · AC '+(f.ac??8)+(f.ko>0?' · KO':'')):'';
  if(!inBattle()&&!atkCursor){
    if(f.skin==='Brahmin'&&!f.hostile)return nm+awareTag+' · Look.';
    if(f.isRat||f.isWild)return nm+awareTag+' · Look.';
    if(f.isFoe)return 'Radscorpion'+awareTag+' · Look.';
    return f.hostile?(nm+awareTag+' · Hostile'):('Talk to '+nm+awareTag);
  }
  if(inBattle()&&c.turn!=='player')return nm+' · '+f.hp+' HP';
  if(armed18()){
    const m=mode18(id,f);
    if(armLocked(id))return nm+' · Crippled arm · Two hands required';
    if(m.reload)return nm+awareTag+' · Reload · '+m.ap+' AP';
    if(magazineCapacity18(goods[id].weapon)&&!m.shots)return nm+awareTag+' · Out of ammo';
    const approach=weaponApproachPath2274(m,f);
    if(approach===null)return nm+awareTag+' · Out of range';
    if(!approach.length){
      const wall=window.traceChannel(player,f,m.thrust?'interact':'shot');
      if(wall)return nm+awareTag+' · 0% · '+wall.name+' · '+m.ap+' AP';
    }
    const part=f.isNpc&&!f.isDog&&!f.isRat&&!f.isWild&&f.skin!=='Radscorpion'?'torso':'body';
    const shotOrigin=approach.length?approach[approach.length-1]:player;
    if(approach.length)return nm+awareTag+' · '+m.name+' '+aimChance(part,f,shotOrigin)+'% · '+attackMoveAP2274(approach.length)+' move + '+m.ap+' AP';
    return nm+awareTag+' · '+m.name+' '+aimChance(part,f)+'% · '+m.ap+' AP'+(window.mapperSession?.tactics?.warning(m,f)||'');
  }
  if(!unarmed(id))return 'Swap items or free a hand in INV.';
  const path=meleePathToTarget(f),m=currentMode(id,f);
  if(!path)return nm+awareTag+' · No path to target';
  return nm+awareTag+' · '+(m.aimed?'Aim '+m.name:m.name+' '+aimChance(f.isNpc&&!f.isDog&&!f.isRat&&!f.isWild&&f.skin!=='Radscorpion'?'torso':'body',f)+'%')+' · '+attackMoveAP2274(path.length)+' move + '+m.ap+' AP';
}
function aimAttack(){
  if(!canManage()||modal.open)return;
  const id=handAction(state);
  if(armed18()){
    const mag=weaponState(id),cap=magazineCapacity18(goods[id]?.weapon);
    const filtered=modes18(id).filter(m=>m!==2||!(cap>0&&mag.rounds>=cap));
    const modes=filtered.length?filtered:modes18(id);
    mag.gunMode=modes[(Math.max(0,modes.indexOf(mag.gunMode))+1)%modes.length];
    startAudio();audio.play('tick');renderSlot();
    if(tracked)hint(tracked,true);
    return;
  }
  if(!unarmed(id))return warn('Free an item slot in INV first.');
  const c=state.combat,i=state.active,list=Unarmed.modes(id,state.profile);
  c.modes[i]=(c.modes[i]+1)%list.length;
  startAudio();audio.play('tick');renderSlot();
  if(tracked)hint(tracked,true);
}
function attackTarget(forceAim=false,explicitTarget){
  if(!canManage()||modal.open)return;
  const c=state.combat;
  const target=explicitTarget!==undefined?explicitTarget:(c.target||(foeAlive()?c.foe:null));
  if(!target||target.hp<=0||target.dead||(target.zoneId&&target.zoneId!==ACTIVE_ZONE_ID))return warn('Choose a living target to attack.');
  c.target=target;
  const id=handAction(state);
  if(armed18())return fire18(forceAim,target);
  if(!unarmed(id))return warn('Use B to swap or free a hand in INV.');
  if(forceAim&&!canAimAttack2274(id))return warn('Aimed attacks unavailable.');
  if(!startCombat(false,target))return;
  hint('');
  if(forceAim===true&&!currentMode(id,target).aimed){
    const list=Unarmed.modes(id,state.profile),i=c.modes[state.active]+1;
    if(!list[i]?.aimed)return warn('Aimed attacks unavailable.');
    c.modes[state.active]=i;renderSlot();
  }
  const mode=currentMode(id,target),steps=meleePathToTarget(target);
  if(steps===null)return warn('No path to target.');
  if(!mode.aimed)return requestStrike(mode,target.isNpc&&!target.isDog&&!target.isRat&&!target.isWild&&target.skin!=='Radscorpion'?'torso':'body',target);
  showAim(mode,attackMoveAP2274(steps.length),part=>requestStrike(mode,part,target),target);
}
function requestStrike(mode,part,target=activeTarget()){
  const c=state.combat;
  const f=target||activeTarget();
  if(!f||f.hp<=0||f.dead)return;
  const steps=meleePathToTarget(f);
  if(!canManage()||!c.active||steps===null||handAction(state)!==mode.id||!Rules.chance(mode,part,state.profile,f))return;
  const netMoveCost=attackMoveAP2274(steps.length);
  if(netMoveCost+mode.ap>c.ap)return warn(steps.length?'Need '+netMoveCost+' AP to move into range + '+mode.ap+' AP to strike ('+c.ap+' AP available).':'Need '+mode.ap+' AP for '+mode.name+' ('+c.ap+' AP available).');
  c.target=f;
  c.queue={mode,part,target:f};
  if(steps.length)moveCombat(steps,false);
  else beginStrike();
}
function moveCombat(path,allowPartial=false,exit){
  if(!inBattle()||!canManage()||!path.length)return;
  const stepCost=typeof moveStepCost2274==='function'?moveStepCost2274():(state.crippled==='leg'?4:1);
  const totalMovePool=state.combat.ap+(state.combat.freeMoveAP||0);
  const maxSteps=Math.floor(totalMovePool/stepCost);
  if(!maxSteps)return spend(stepCost);
  if(!allowPartial&&path.length*stepCost>totalMovePool)return spend(path.length*stepCost-(state.combat.freeMoveAP||0));
  const walk=allowPartial&&path.length>maxSteps?path.slice(0,maxSteps):path.slice();
  if(!walk.length)return;
  if(exit)window.armCrossing2274(walk,exit,path.at(-1));
  plan=null;hint('');route=walk;maleMotion.beginStep();player.moving=true;player.phase=0;
  positionFoe();
  previous=performance.now();renderSlot();
}
// One shared rig exposure across all views. Rise, reach and height are suit fractions.
const vaultFists18=[[-0.02479,0.58743],[0.3412,0.51752],[0.36599,0.36128],[-0.02479,0.27493],[0.3412,0.34484],[0.36599,0.50109]];
const kickContacts={"T51b":[[6,0,0.67883,0.97668],[6,0,0.61139,0.69162],[6,0,0.06744,0.57144],[6,0,0.67883,0.73632],[6,0,0.61139,1.02138],[6,0,0.06744,1.14156]],"Vault":[[6,0.6664,0.51831,0.8014],[6,0.42311,0.46966,0.58311],[6,0.31009,-0.04865,0.49009],[6,0.43536,0.51831,0.61536],[6,0.67364,0.46966,0.83364],[6,0.79166,-0.04865,0.92666]],"Leather":[[6,0,0.60893,0.82652],[6,0,0.53795,0.57312],[6,0,0.07097,0.46995],[6,0,0.60893,0.62017],[6,0,0.53795,0.87356],[6,0,0.07097,0.97674]],"Jacket":[[6,0,0.60893,0.82652],[6,0,0.53795,0.57312],[6,0,0.07097,0.46995],[6,0,0.60893,0.62017],[6,0,0.53795,0.87356],[6,0,0.07097,0.97674]],"Combat":[[6,0,0.60893,0.82652],[6,0,0.53795,0.57312],[6,0,0.07097,0.46995],[6,0,0.60893,0.62017],[6,0,0.53795,0.87356],[6,0,0.07097,0.97674]],"Metal":[[6,0,0.60893,0.82652],[6,0,0.53795,0.57312],[6,0,0.07097,0.46995],[6,0,0.60893,0.62017],[6,0,0.53796,0.87356],[6,0,0.07097,0.97674]]};
const fists=[[.27,.67],[.53,.46],[.25,.32],[.28,.32],[.52,.5],[.25,.69]];
function strikeView(target=activeTarget()){
  const f=target||state.combat.foe;
  const side=Math.sign(f.y-player.y);
  const dir=f.x>=player.x?1:-1;
  return dir===1?1+side:4-side;
}
function beginStrike(){
  const c=state.combat,q=c.queue;
  c.queue=null;
  if(!q)return;
  if(q.weaponAttack){
    commitWeaponStrike2274(q.id,q.part,q.target);
    return;
  }
  const {mode,part,target}=q;
  const f=target||activeTarget();
  if(!f||f.hp<=0||f.dead||!isInMeleeReach(f)||!spend(mode.ap))return;
  c.target=f;
  const d=toward(f.x-player.x,f.y-player.y);
  player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;frameDuel();
  const kick=mode.id==='kick';
  // Contact is in the center of the selected exposure.
  c.action={kind:mode.id,mode,part,target:f,pending:Rules.strike(mode,part,state.profile,Math.random,f),t:0,wind:kick?(kickContacts[playerSkin()][strikeView(f)][0]+.5)/16:4.5/15,span:kick?1:10/15,contact:false}; if(kick)previous=performance.now();
  renderSlot();
}
// This handoff exists only during the synchronous next AI decision.
// Waiting, changing actors or leaving combat discards the walk state.
let passengerHandoff=null;
function nextAction(kind,span,extra={}){
  if(rocketImpacts.has(state.combat)||window.impactMotion.busy())return;
  if(kind==='npcShoot'&&extra.weapon==='rocketLauncher'){
    rocketWarm(extra.mark||player);
    // A pending miss normally cues an early dodge on the target sheet.
    // Until the missile lands even a miss can still catch that actor.
    extra.rocketRoll=extra.pending;
    extra.pending=null;
    extra.rocketReaction=extra.reaction;
    extra.reaction=null;
  }
  const a=state.combat.action={kind,t:0,span,...extra};
  if(kind!=='npcMove')return;
  const actor=a.attacker,walk=passengerClock(actor);
  if(walk){
    const prev=passengerHandoff;
    const resume=prev?.attacker===actor&&prev.to===actor.cell&&prev.to.x===a.from.x&&prev.to.y===a.from.y;
    actor.dir=toward(a.to.x-a.from.x,a.to.y-a.from.y);
    a.passenger=walk.start(actor.dir,resume?prev.passenger:null,state.combat.enemyAP<=(a.stepCost??1));
    a.span=walk.duration(a.passenger);
    actor.movingPose=0;
    if(actor.escape)delete actor.escape.passenger;
    syncNpcVisual(actor);
  }
}
function endTurn(){
  if(!canManage()||!inBattle()||modal.open)return;
  const c=state.combat;
  c.guard=turnGuard2274(c.ap,state.hands,hasPerk2274('hthEvade'));c.ap=0;c.freeMoveAP=0;c.turn='enemy';hint('');
  const hostiles=orderedHostiles();
  if(hostiles.some(t=>t.isNpc)){
    window.actorTakes?.watchPartner?.(state.companion);
    window.fieldMotion?.cover?.(state.companion,hostiles);
  }
  // Panicked non-combatants keep fleeing turn by turn if still within sight of the player.
  for(const t of getZoneHumanCombatants()){
    if(!t.dead&&t.hp>0&&!t.hostile&&!t.weapon&&!t.brawler&&!t.ko&&!t.stun&&!t.escape&&
       (t.shaken==='murder'||t.shaken==='attack'||(t.flee&&(t.witnessedCrime||0)>=2))&&
       seesIncident(t,player,8)){
      seekCover(t,player,4);
    }
  }
  renderVitals();audio.play('turn');
  const spare=c.guard;
  dispatchActor2274();
  if(c.active)update((c.activeEnemy?.name?c.activeEnemy.name+'’s turn.':'Turn ended.')+(spare?' +'+spare+' AC.':''));

}
// Six facings. Only the three sectors behind the courier use the rear hit.
function counterReaction(hit,look,incoming){
  if(!hit)return 'dodge';
  const delta=Math.abs(incoming-look);
  return delta>=2&&delta<=4?'hit2':'hit1';
}
// Freeze the contact side at the resolved blow, before either actor can
// turn or leave. Tracking it does not confer knowledge of an attacker.
const roadImpact=(()=>{
  const blows=new WeakMap();
  const paired=new Set(['SuperMutant','MutantLeather','Ghoul','GlowingGhoul','Brahmin','Gecko','Deathclaw']);
  function behind(t,source){
    const x=source.x-t.x,y=source.y-t.y;
    return !!(x||y)&&counterReaction(true,t.dir??2,toward(x,y))==='hit2';
  }
  function flash(t,source,duration=.28){
    blows.set(t,behind(t,source));
    t.hitT=duration;
  }
  function settle(t,source){
    maleMotion.settle(t,source);
    if((!paired.has(t.skin)&&!t.roadDog)||t.prone||t.ko>0||t.downed||t.death)return;
    t.downDir=t.dir??2;
    t.faceDown=behind(t,source);
  }
  return {flash,settle,rear:t=>blows.get(t)??behind(t,player)};
})();
function advanceEnemyQueue(){
  const c=state.combat;
  if(c.enemyQueue?.length){
    const prev=c.enemyQueue.shift();
    if(prev&&!prev.dead&&!prev.ko&&!prev.stun&&!prev.prone&&prev.hp>0){
      prev.guard=Math.max(0,c.enemyAP||0);
    }else if(prev){
      prev.guard=0;
    }
  }
  dispatchActor2274();
}
function finishAllies(){
  const c=state.combat;
  // The backup and party member share a sidearm and a single turn.
  if(ACTIVE_ZONE_ID==='vcOverflowCistern'&&state.story.bexCisternAlly&&!allCompanions2274().some(cp=>cp.id==='bex')&&!window.frontierExit?.held?.('bex')&&!isNpcDead('tunnelRunner','maintenanceTunnels')){
    const bex=getNpcCombatant('bexCistern');
    const scorp=getLivingHostiles().find(h=>h.skin==='Radscorpion'&&bexLane(bex,h));
    if(scorp&&readyBex(bex,scorp))return;
  }
  c.activeEnemy=null;
  nextRound2274();
}

function bexLane(actor,mark){
  return actor&&!actor.dead&&!actor.downed&&!actor.hostile&&!actor.stun&&!actor.ko&&actor.hp>0&&
    (mark.hostile||mark.isFoe&&mark.engaged)&&!mark.dead&&mark.hp>0&&!window.traceWall(actor,mark)&&
    localRange(actor,mark)<=goods.pistol.weapon.range;
}
function actorStock2274(t){
  const count=Math.min(t.loot?.ammo||0,goods.pistol.weapon.capacity);
  if(count&&!(t.loot.ammo-=count))delete t.loot.ammo;
  return count;
}
function readyBex(actor,mark){
  const isPartyComp=actor===state?.companion;
  const s=state.story;
  let needReload=false;
  if(isPartyComp){
    ensureCompanionInventory2274(actor);
    const mag=companionWeaponState2274(actor,'pistol');
    needReload=mag.rounds<=0;
    s.bexRounds=mag.rounds;
  }else{
    s.bexRounds??=actor.rounds??0;
    needReload=s.bexRounds<=0;
    if(needReload&&!actor.loot?.ammo)return false;
  }
  actor.dir=toward(mark.x-actor.x,mark.y-actor.y);
  if(actor.isNpc)syncNpcVisual(actor);
  nextAction('bexFire',1.28,{attacker:actor,mark,wind:.56,reload:needReload});
  if(isPartyComp&&!needReload&&window.mapperSession?.tactics&&mark.isNpc)
    window.actorTakes?.watchPartner?.(mark);
  actor.attackPose=maleMotion.equip('pistol',0);
  return true;
}
function tickBex(a,dt){
  const {attacker:t,mark}=a;
  a.t+=dt;
  // Six equip keys in each direction, surrounding the standard High cycle.
  if(a.t<.36||a.t>=.92)
    t.attackPose=maleMotion.equip('pistol',limit(Math.floor(Math.min(a.t,a.span-a.t)/.06),0,5));
  else if(a.reload)t.attackPose=maleMotion.idle('pistol',0);
  else t.attackPose=maleMotion.guardPose(t,{kind:'npcShoot',attacker:t,weapon:'pistol',
    t:a.t-.36,wind:a.wind-.36,span:.56});
  if(!a.contact&&a.t>=a.wind){
    a.contact=true;
    const isPartyComp=t===state?.companion;
    if(a.reload){
      if(isPartyComp){
        const loaded=companionReloadWeapon2274(t,'pistol');
        state.story.bexRounds=companionWeaponState2274(t,'pistol').rounds;
        if(loaded>0){audio.play('reload18');spawnFloat16(t,'Reloading!','bark');update(t.name+' reloads '+goods.pistol.name+' ('+state.story.bexRounds+' rds).');}
        else{audio.play(weaponSfx2274('pistol').dry);spawnFloat16(t,'Out of ammo!','fumble');}
      }else{
        state.story.bexRounds=actorStock2274(t);
        t.rounds=state.story.bexRounds;
        audio.play('reload18');spawnFloat16(t,'Reloading!','bark');
      }
    }else if(bexLane(t,mark)){
      let ammoType='ammo';
      if(isPartyComp){
        const mag=companionWeaponState2274(t,'pistol');
        if(mag.rounds<=0){audio.play(weaponSfx2274('pistol').dry);spawnFloat16(t,'Out of ammo!','fumble');}
        else{
          ammoType=mag.ammoType||'ammo';
          mag.rounds=Math.max(0,mag.rounds-1);
          state.story.bexRounds=mag.rounds;
          resolveCompanionFire(t,mark,true,1,ammoType);
        }
      }else{
        t.rounds=--state.story.bexRounds;
        if(t.id==='bexCistern')state.story.bexServed=true;
        resolveCompanionFire(t,mark,true,1,'ammo');
      }
    }
  }
  if(a.t<a.span)return;
  t.attackPose=null;
  state.combat.activeEnemy=null;
  if(!hasEngagedHostile())return leaveBattle('Hostiles cleared with Trix!');
  if(state.combat.enemyQueue?.[0]===t){
    if(state.combat.enemyAP>0)nextAction('wait',.26);
    else advanceEnemyQueue();
  }else nextRound2274();
}

// === Authentic Fallout 2 Cross-Zone Companion Party Engine (Trix, Della, Roxy) ===
const COMPANION_ROSTER_2274={
  bex:  {id:'bex',  name:'Trix (Gate Runner)',     skin:'Jacket',appearance:'B',portrait:'Jacket',maxHP:42,ac:12,dt:1,dr:20,weapon:'pistol',       skill:72,scale:.89,faction:'stacksGate',carryMax:150,preferredSkills:['smallGuns','meleeWeapons','unarmed'],starterBag:{pistol:1,ammo:24,shot:1},starterWeapons:{pistol:{rounds:12,ammoType:'ammo'}},bark:'Covering your flank, Thirteen!'},
  jora: {id:'jora', name:'Della (Modoc Survivor)', skin:'Skirt', appearance:'', portrait:'Skirt',maxHP:38,ac:10,dt:0,dr:10,weapon:'huntingRifle', skill:68,scale:.87,faction:'modoc',     carryMax:135,preferredSkills:['smallGuns','meleeWeapons','unarmed'],starterBag:{huntingRifle:1,fmj223:20,shot:1},starterWeapons:{huntingRifle:{rounds:10,ammoType:'fmj223'}},bark:'Nobody collars us again!'},
  kess: {id:'kess', name:'Roxy (The Bell)',       skin:'Vest',  appearance:'', portrait:'Vest', maxHP:48,ac:14,dt:2,dr:25,weapon:'smg10',        skill:76,scale:.91,faction:'stacksBell',carryMax:165,preferredSkills:['smallGuns','bigGuns','meleeWeapons','unarmed'],starterBag:{smg10:1,ammo:45,shot:2},starterWeapons:{smg10:{rounds:30,ammoType:'ammo'}},bark:'Burn ’em down, Thirteen!'}
};
window.COMPANION_ROSTER_2274=COMPANION_ROSTER_2274;

// Original roles use the cadence and relative gains of party.txt rows
// 13, 5, 4 and 3. Keep their authored starting builds and gear. Each
// entry is a delta from the preceding rank, never from equipped stats.
// [HP, weapon skill, AP, natural ST, natural AC, specialist skill]
const partyTraining2274={
  bex:{minimum:5,every:4,specialty:'repair',base:49,
    steps:[[8,15,0,0,0,5],[0,10,1,0,0,12],[24,15,0,0,0,5],[9,21,1,1,1,10],[6,15,0,1,0,7],[15,1,2,0,1,18]]},
  jora:{minimum:10,every:5,specialty:'doctor',base:68,
    steps:[[25,5,0,0,0,6],[27,10,0,0,0,13],[25,10,0,0,0,19]]},
  kess:{minimum:6,every:3,specialty:'meleeWeapons',base:47,
    steps:[[8,5,1,0,0,10],[10,5,0,0,0,10],[10,5,1,0,0,15],[10,5,0,0,0,10],[11,15,1,1,0,8],[12,5,1,0,0,10]]},
  'dw-lark':{minimum:10,every:4,specialty:'outdoorsman',base:4,
    steps:[[12,10,0,0,0,20],[12,20,1,0,0,5],[12,11,0,0,1,5],[12,20,1,0,0,5]]}
};
function companionBase2274(cp){
  if(cp.natural)return cp.natural;
  const spec=COMPANION_ROSTER_2274[cp.id],track=partyTraining2274[cp.id];
  const unarmored=cp.armor||cp.customArmor?spec||{}:cp;
  const st=cp.stats?.strength??cp.strength??5,ag=cp.stats?.agility??cp.agility??6;
  const skill=cp.skills?.smallGuns??cp.skill??spec?.skill??60;
  const skills={smallGuns:skill,...cp.skills};
  if(track)skills[track.specialty]??=track.base;
  return cp.natural={strength:st,agility:ag,intelligence:cp.stats?.intelligence??cp.intelligence??5,
    carry:cp.carryMax??spec?.carryMax??110,ac:unarmored.ac??10,dt:unarmored.dt??0,dr:unarmored.dr??10,
    maxHP:cp.maxHP,skill,skills,ap:cp.apMax??(5+Math.floor(ag/2))};
}
function companionStats2274(cp){
  const b=companionBase2274(cp),armor=goods[cp.armor||cp.customArmor],effect={};
  for(const dose of Object.values(cp.partyDoses||{})){
    for(const [k,v] of Object.entries(dose.mods||{}))effect[k]=(effect[k]||0)+v;
  }
  const therapy=cp.effects?.medication;
  if(therapy)for(const key of ['st','ag','en','pe','in','dr','ap'])
    effect[key]=(effect[key]||0)+doseModifiers2274(therapy,key,state.clockMin);
  const clamp=n=>Math.max(1,Math.min(10,n));
  if(therapy){
    b.endurance??=cp.endurance??cp.stats?.endurance??5;
    b.perception??=cp.perception??cp.stats?.perception??5;
    cp.endurance=clamp(b.endurance+(effect.en||0));
    cp.perception=clamp(b.perception+(effect.pe||0));
  }
  cp.strength=clamp(b.strength+(armor?.st||0)+(effect.st||0));
  cp.agility=clamp(b.agility+(effect.ag||0));
  cp.intelligence=clamp(b.intelligence+(effect.in||0));
  cp.carryMax=Math.max(0,b.carry+25*(cp.strength-b.strength));
  cp.maxHP=b.maxHP;
  cp.hp=Math.min(cp.hp,b.maxHP);
  cp.apMax=Math.max(1,b.ap+Math.floor(cp.agility/2)-Math.floor(b.agility/2)+(effect.ap||0));
  cp.skill=b.skill;cp.skills={...b.skills};
  cp.ac=b.ac+cp.agility-b.agility+(armor?.ac||0);
  cp.dt=armor?.dt??b.dt;
  cp.dr=Math.min(90,Math.max(0,(armor?.dr??b.dr)+(effect.dr||0)));
  return cp;
}
function advanceCompanions2274(level,rng=Math.random,s=state){
  const trained=[];
  for(const cp of allCompanions2274(s)){
    const spec=partyTraining2274[cp.id];
    if(!spec||cp.dead||cp.downed||cp.hp<=0||cp.waitingZone||cp.hostile||cp.separated||level<spec.minimum)continue;
    const t=cp.training??={seen:0,rank:0,early:false};
    if(t.rank>=spec.steps.length||level<=(t.last||0))continue;
    t.last=level;
    const mod=++t.seen%spec.every;
    if(t.early){if(!mod)t.early=false;continue;}
    if(mod&&Math.floor(rng()*101)>Math.floor(100*mod/spec.every))continue;
    t.early=!!mod;
    const [hp,skill,ap,st,ac,special]=spec.steps[t.rank++],b=companionBase2274(cp);
    b.maxHP+=hp;b.ap+=ap;b.ac+=ac;b.strength+=st;b.carry+=25*st;b.skill+=skill;
    b.skills.smallGuns+=skill;b.skills[spec.specialty]+=special;
    cp.hp+=hp;companionStats2274(cp);trained.push(cp.id);
    spawnFloat16(cp,'LEVEL UP!','heal');
    update(cp.name+' improves to rank '+t.rank+' ('+cp.maxHP+' HP, '+cp.skill+'% with small guns).');
  }
  return trained;
}
function partyOwner2274(id,s=state){
  return allCompanions2274(s).find(m=>m.id===id)||s.story?.train?.reserve?.[id]||s.story?.homePost?.[id]||
    Object.values(s.npcCombat||{}).find(t=>t.id===id&&t.formerMember)||
    window.mapperSession?.visit?.dismissed?.[id]||null;
}
function currentPartyDoses2274(cp){
  return [...Object.keys(cp.partyDoses||{}),...(cp.effects?.medication?.doses||[]).map(d=>d.id)];
}
function companionDose2274(cp,id,rng=Math.random){
  if(!goods[id]?.chem||!cp.bag[id]||currentPartyDoses2274(cp).includes(id)||cp.dead||cp.downed||cp.hp<=0||
     (typeof isMechanicalTarget2274==='function'&&isMechanicalTarget2274(cp)))return false;
  if(!takeDose2274(id,cp,state,rng))return false;
  if(!--cp.bag[id])delete cp.bag[id];
  return true;
}
// Compatibility with a queued single expiry on an earlier companion.
function expirePartyDose2274(event,s){
  const cp=partyOwner2274(event.owner.slice(7),s),id=event.data.partyDose;
  if(!cp||cp.partyDoses?.[id]?.serial!==event.id)return;
  delete cp.partyDoses[id];companionStats2274(cp);
}
function specialist2274(id,own,target){
  if(!['doctor','firstAid','lockpick','traps','science','repair'].includes(id)||!target||target.personal||
     target.zoneId&&target.zoneId!==window.ACTIVE_ZONE_ID||state.combat?.active)return null;
  const here=companionsPresentHere2274().filter(cp=>cp!==target&&!cp.waitingZone&&!cp.hostile&&!cp.downed&&cp.hp>0&&
    !cp.stun&&!cp.ko&&!cp.prone&&!cp.movingPose&&cp.skills?.[id]>own);
  const best=here.sort((a,b)=>b.skills[id]-a.skills[id])[0];
  if(!best||Object.values(best.skills).some(n=>n>best.skills[id]))return null;
  const start=best.cell||activeNearest(best.x,best.y),end=target.cell||activeNearest(target.x,target.y);
  if(!start||!end)return null;
  if(localRange(best,target)<=1&&!window.traceChannel(best,target,'interact'))return best;
  const path=closePath(start,end);
  if(!path?.length)return null;
  let prior=start;
  for(const step of path){
    if(!prior.near.includes(step)||window.traceChannel(prior,step,'move')||step!==end&&!freeGround(step,best))return null;
    if(step===end)break;
    prior=step;
  }
  return localRange(prior,target)<=1&&!window.traceChannel(prior,target,'interact')?best:null;
}
function partyIncident2274(cp,source,direct){
  if(source!==player||!allCompanions2274().includes(cp))return;
  if(!direct){cp.accidents=(cp.accidents||0)+1;return;}
  cp.grudge=(cp.grudge||0)+1;
  cp.holdFire=true;
  spawnFloat16(cp,'WATCH IT!','bark');
}
const COMPANION_HEAL_ORDER_2274=['super','shot','healingPowder','mutatedFruit'];

function ensureCompanionInventory2274(cp=state?.companion){
  if(!cp)return null;
  const spec=COMPANION_ROSTER_2274[cp.id]||{};
  cp.faction ||= spec.faction||'stacksGate';
  cp.carryMax ??= spec.carryMax||150;
  cp.preferredSkills ||= (spec.preferredSkills||['smallGuns','meleeWeapons','unarmed']).slice();
  cp.caps ??= 0;
  cp.playerGiven ||= {};
  if(!cp.bag||typeof cp.bag!=='object'){
    cp.bag={...(spec.starterBag||{})};
    if(cp.weapon&&goods[cp.weapon]&&!(cp.bag[cp.weapon]>0))cp.bag[cp.weapon]=1;
    if(cp.customArmor&&goods[cp.customArmor]&&!(cp.bag[cp.customArmor]>0))cp.bag[cp.customArmor]=1;
  }
  if(!cp.weapons||typeof cp.weapons!=='object'){
    cp.weapons={};
    for(const [wId,mag] of Object.entries(spec.starterWeapons||{})){
      cp.weapons[wId]={rounds:mag.rounds,ammoType:mag.ammoType};
    }
  }
  // Ensure equipped armor alias stays aligned with customArmor
  if(cp.customArmor&&!cp.armor)cp.armor=cp.customArmor;
  else if(cp.armor&&!cp.customArmor)cp.customArmor=cp.armor;
  if(!cp.natural)companionStats2274(cp);
  return cp;
}
window.ensureCompanionInventory2274=ensureCompanionInventory2274;

function companionWeight2274(cp=state?.companion){
  if(!cp)return 0;
  ensureCompanionInventory2274(cp);
  let total=0;
  for(const [k,n] of Object.entries(cp.bag||{})){
    if(n>0)total+=typeof stackWeight==='function'?stackWeight(k,n,cp):(n*(weights16[k]??goods[k]?.weight??0));
  }
  return Math.round(total*10)/10;
}
window.companionWeight2274=companionWeight2274;

function companionWeaponState2274(cp,wId){
  if(!cp||!wId||!goods[wId]?.weapon)return {rounds:0,ammoType:null};
  ensureCompanionInventory2274(cp);
  const w=goods[wId].weapon;
  if(!magazineCapacity18(w))return {rounds:0,ammoType:null};
  if(!cp.weapons[wId]){
    cp.weapons[wId]={rounds:0,ammoType:w.ammo?.[0]||'ammo'};
  }
  if(w.chargeCapacity)cp.weapons[wId].ammoType??=w.ammo[0];
  return cp.weapons[wId];
}
window.companionWeaponState2274=companionWeaponState2274;

function companionAmmoCount2274(cp,wId){
  if(!cp||!wId||!goods[wId]?.weapon)return {loaded:0,reserve:0,total:0,bestAmmoType:null};
  ensureCompanionInventory2274(cp);
  const w=goods[wId].weapon;
  if(!magazineCapacity18(w))return {loaded:0,reserve:0,total:Infinity,bestAmmoType:null};
  const mag=companionWeaponState2274(cp,wId);
  const loaded=Math.max(0,mag.rounds||0);
  const types=Array.isArray(w.ammo)?w.ammo:[];
  let reserve=0,bestAmmoType=null,bestScore=-1;
  for(const a of types){
    const qty=Math.max(0,cp.bag[a]||0);
    reserve+=qty;
    if(qty>0){
      const mult=(typeof AMMO21==='object'&&AMMO21[a]?.dmgMult)||1;
      const pref=(a===mag.ammoType?1.08:1)*mult;
      if(pref>bestScore){bestScore=pref;bestAmmoType=a;}
    }
  }
  return {loaded,reserve,total:loaded+reserve,bestAmmoType:bestAmmoType||(loaded>0?mag.ammoType:types[0]||null)};
}
window.companionAmmoCount2274=companionAmmoCount2274;

function companionReloadWeapon2274(cp,wId){
  if(!cp||!wId||!goods[wId]?.weapon)return 0;
  ensureCompanionInventory2274(cp);
  const w=goods[wId].weapon;
  if(!magazineCapacity18(w))return 0;
  const mag=companionWeaponState2274(cp,wId);
  const info=companionAmmoCount2274(cp,wId);
  if(info.reserve<=0)return 0;
  const pickType=(cp.bag[mag.ammoType]>0)?mag.ammoType:info.bestAmmoType;
  if(!pickType||!(cp.bag[pickType]>0))return 0;
  if(mag.rounds&&mag.ammoType!==pickType)return 0;
  mag.ammoType=pickType;
  const need=Math.max(0,magazineCapacity18(w)-mag.rounds);
  const take=Math.min(need,cp.bag[pickType]||0);
  if(take<=0)return 0;
  cp.bag[pickType]-=take;
  if(cp.bag[pickType]<=0)delete cp.bag[pickType];
  mag.rounds+=take;
  if(cp.id==='bex'&&wId==='pistol'&&state?.story)state.story.bexRounds=mag.rounds;
  return take;
}
window.companionReloadWeapon2274=companionReloadWeapon2274;

function companionCanWearArmor2274(cp,aId){
  if(!cp||!aId)return {ok:false,reason:'Invalid armor.'};
  const g=goods[aId];
  if(!g||g.kind!=='Armor')return {ok:false,reason:'Not armor.'};
  if((aId==='power'||g.powerArmor)&&!cp.powerArmorTrained){
    return {ok:false,reason:cp.name+' lacks Power Armor training.'};
  }
  if(Array.isArray(g.factionRestrict)&&g.factionRestrict.length&&!g.factionRestrict.includes(cp.faction)){
    return {ok:false,reason:cp.name+' refuses to wear '+g.name+' (faction restriction).'};
  }
  return {ok:true,reason:''};
}
window.companionCanWearArmor2274=companionCanWearArmor2274;

function companionArmorScore2274(ac=0,dt=0,dr=0){
  return ac*2+dt*3+dr*0.5;
}

function companionBestArmor2274(cp=state?.companion){
  if(!cp)return null;
  ensureCompanionInventory2274(cp);
  const base=COMPANION_ROSTER_2274[cp.id]||{ac:10,dt:0,dr:10};
  let bestId=null;
  let bestScore=companionArmorScore2274(base.ac-8,base.dt,base.dr);
  for(const [k,n] of Object.entries(cp.bag||{})){
    if(n<=0)continue;
    if(!companionCanWearArmor2274(cp,k).ok)continue;
    const g=goods[k];
    const sc=companionArmorScore2274(g.ac||0,g.dt||0,g.dr||0);
    if(sc>bestScore){bestScore=sc;bestId=k;}
  }
  return bestId;
}
window.companionBestArmor2274=companionBestArmor2274;

function companionApplyArmor2274(cp,aId){
  if(!cp)return false;
  ensureCompanionInventory2274(cp);
  const base=COMPANION_ROSTER_2274[cp.id]||{ac:10,dt:0,dr:10,skin:'Jacket'};
  if(!aId){
    cp.armor=null;cp.customArmor=null;
    cp.skin=cp.defaultSkin||base.skin;companionStats2274(cp);
    return true;
  }
  const check=companionCanWearArmor2274(cp,aId);
  if(!check.ok||!(cp.bag[aId]>0))return false;
  const g=goods[aId];
  cp.armor=aId;cp.customArmor=aId;
  cp.skin=g.skin;companionStats2274(cp);
  return true;
}

function companionBestWeapon2274(cp=state?.companion,opts={}){
  if(!cp)return null;
  ensureCompanionInventory2274(cp);
  if(cp.weaponPref==='unarmed')return null;
  const exclude=opts.exclude||null;
  const hexDist=opts.hexDist??null;
  let bestId=null,bestScore=-1;
  for(const [k,n] of Object.entries(cp.bag||{})){
    if(n<=0||k===exclude)continue;
    const w=goods[k]?.weapon;
    if(!w||w.throwOnly||armLocked(k,cp)||(w.burstOnly&&cp.burstPref==='never'))continue;
    const ammo=companionAmmoCount2274(cp,k);
    if(magazineCapacity18(w)&&ammo.total<=0)continue;
    let avg=(w.min+w.max)/2;
    if(w.burst&&cp.burstPref!=='never')avg*=1.35;
    if(w.perk==='Penetrate')avg*=1.12;
    if(w.perk==='Accurate')avg*=1.06;
    const prefMult=(cp.preferredSkills||[]).includes(w.skill)?1.25:0.9;
    let score=avg*prefMult;
    if(cp.weaponPref==='ranged')score*=w.capacity>0?1.65:0.45;
    else if(cp.weaponPref==='melee')score*=w.capacity>0?0.45:1.65;
    if(k===cp.defaultWeapon)score*=1.08;
    if(magazineCapacity18(w)&&ammo.loaded>0)score*=1.06;
    if(hexDist!=null&&w.range<hexDist)score*=w.capacity>0?0.78:0.65;
    if(score>bestScore){bestScore=score;bestId=k;}
  }
  return bestId;
}
window.companionBestWeapon2274=companionBestWeapon2274;

function companionAutoEquip2274(cp=state?.companion,opts={}){
  if(!cp||cp.dead)return null;
  ensureCompanionInventory2274(cp);
  const prevWep=cp.weapon,prevArm=cp.armor;
  // Armor: if worn armor was removed from bag, or auto-upgrading, pick best legal armor
  const bestArm=companionBestArmor2274(cp);
  if(bestArm)companionApplyArmor2274(cp,bestArm);
  else if(cp.armor&&!(cp.bag[cp.armor]>0))companionApplyArmor2274(cp,null);
  // Weapon: prefer current if requested and still in bag & usable, else pick best usable weapon
  let chosen=null;
  if(opts.keepCurrentIfUsable&&cp.weapon&&cp.bag[cp.weapon]>0){
    const w=goods[cp.weapon]?.weapon;
    if(w&&!w.throwOnly&&!armLocked(cp.weapon,cp)&&(!magazineCapacity18(w)||companionAmmoCount2274(cp,cp.weapon).total>0)){
      chosen=cp.weapon;
    }
  }
  if(!chosen)chosen=companionBestWeapon2274(cp);
  cp.weapon=chosen;
  if(chosen&&magazineCapacity18(goods[chosen]?.weapon)&&companionWeaponState2274(cp,chosen).rounds<=0){
    companionReloadWeapon2274(cp,chosen);
  }
  if(cp.id==='bex'&&chosen==='pistol'&&state?.story){
    state.story.bexRounds=companionWeaponState2274(cp,'pistol').rounds;
  }
  if(!opts.silent&&(prevWep!==cp.weapon||prevArm!==cp.armor)){
    const wLabel=cp.weapon?(goods[cp.weapon]?.name||cp.weapon):'Unarmed';
    const aLabel=cp.armor?(goods[cp.armor]?.name||cp.armor):'Default gear';
    update(cp.name+' auto-equipped: '+wLabel+' · '+aLabel+' (AC '+cp.ac+').');
  }
  if(typeof renderScene16==='function')renderScene16();
  return {weapon:cp.weapon,armor:cp.armor,ac:cp.ac,dt:cp.dt,dr:cp.dr};
}
window.companionAutoEquip2274=companionAutoEquip2274;

function companionUseHealingItem2274(cp=state?.companion,opts={}){
  if(!cp||cp.dead)return false;
  ensureCompanionInventory2274(cp);
  if(!cp.downed&&cp.hp>=cp.maxHP)return false;
  let pick=null;
  for(const k of COMPANION_HEAL_ORDER_2274){
    if((cp.bag[k]||0)>0&&(goods[k]?.heal>0)){
      if(cp.downed&&k!=='super'&&k!=='shot')continue;
      pick=k;break;
    }
  }
  if(!pick){
    for(const [k,n] of Object.entries(cp.bag||{})){
      if(n>0&&goods[k]?.heal>0&&!cp.downed){pick=k;break;}
    }
  }
  if(!pick)return false;
  const g=goods[pick];
  cp.bag[pick]--;
  if(cp.bag[pick]<=0)delete cp.bag[pick];
  if(pick==='super')queueSuperStimpak2274(cp);
  if(cp.downed){
    cp.downed=false;
    cp.hp=Math.min(cp.maxHP,Math.max(12,Math.round(cp.maxHP*0.45)));
    if(!opts.silent){
      audio.play('stimpak');
      spawnFloat16(cp,'REVIVED!','heal');
      update(cp.name+' uses '+g.name+' and gets back into the fight ('+cp.hp+'/'+cp.maxHP+' HP)!');
    }
    return true;
  }
  const gained=medicalGain2274(g,cp);
  cp.hp+=gained;
  if(g.dose&&typeof takeDose2274==='function')takeDose2274(pick,cp);
  if(!opts.silent){
    audio.play('stimpak');
    spawnFloat16(cp,'+'+gained+' HP','heal');
    update(cp.name+' uses '+g.name+' (+'+gained+' HP, '+cp.hp+'/'+cp.maxHP+' HP).');
  }
  return true;
}
window.companionUseHealingItem2274=companionUseHealingItem2274;

function companionInventorySummary2274(cp=state?.companion){
  if(!cp)return null;
  ensureCompanionInventory2274(cp);
  const ammo=cp.weapon?companionAmmoCount2274(cp,cp.weapon):{loaded:0,reserve:0,total:0,bestAmmoType:null};
  return {
    id:cp.id,name:cp.name,hp:cp.hp,maxHP:cp.maxHP,dead:!!cp.dead,downed:!!cp.downed,
    ac:cp.ac??10,dt:cp.dt??0,dr:cp.dr??0,skin:cp.skin,
    weapon:cp.weapon,weaponName:cp.weapon?(goods[cp.weapon]?.name||cp.weapon):'Unarmed',
    armor:cp.armor||null,armorName:cp.armor?(goods[cp.armor]?.name||cp.armor):'Default gear',
    ammoLoaded:ammo.loaded,ammoReserve:ammo.reserve,ammoTotal:ammo.total,ammoType:ammo.bestAmmoType,
    weight:companionWeight2274(cp),carryMax:cp.carryMax||150,caps:cp.caps||0,
    bag:{...(cp.bag||{})}
  };
}
window.companionInventorySummary2274=companionInventorySummary2274;

// Authentic Fallout 2 Charisma Party Limit: floor(CH / 2) + Magnetic Personality active companions (max 5)
function partyLimit2274(s=state){
  const ch=typeof effectiveStat2274==='function'?effectiveStat2274('charisma',s):(s?.profile?.charisma??5);
  const mag=typeof hasPerk2274==='function'&&hasPerk2274('magneticPersonality',s)?1:0;
  return Math.max(0,Math.min(5,Math.floor(ch/2)+mag));
}
function allCompanions2274(s=state){
  const out=[];
  if(s?.companion)out.push(s.companion);
  if(Array.isArray(s?.party)){
    for(const cp of s.party)if(cp&&!out.some(t=>t===cp||cp.id&&t.id===cp.id))out.push(cp);
  }
  return out;
}
function companionsPresentHere2274(s=state){
  return allCompanions2274(s).filter(cp=>cp&&!cp.dead&&!cp.separated&&
    (!cp.waitingZone||cp.waitingZone===window.ACTIVE_ZONE_ID)&&(!cp.zoneId||cp.zoneId===window.ACTIVE_ZONE_ID));
}
window.partyLimit2274=partyLimit2274;
window.allCompanions2274=allCompanions2274;
// Earlier saves lack training sheets. Initialize the party at adoption so
// a specialist's first action does not depend on opening trade or combat.
function restorePartyStats2274(s=state){
  for(const cp of allCompanions2274(s)){
    if(!cp.natural&&Number.isFinite(cp.hp)&&Number.isFinite(cp.maxHP))companionStats2274(cp);
  }
}
window.restorePartyStats2274=restorePartyStats2274;
window.companionsPresentHere2274=companionsPresentHere2274;

function companionPresentHere(){
  const cp=state?.companion;
  if(companionsPresentHere2274().includes(cp))return cp;
  return companionsPresentHere2274()[0]||null;
}
window.companionPresentHere=companionPresentHere;

function placeCompanionNearPlayer(cp=null,force=false){
  if(!player)return;
  const list=cp?[cp]:allCompanions2274();
  const g=activeGrid();
  if(!g?.length)return;
  const usedCells=new Set();
  for(const member of list){
    if(!member||member.dead)continue;
    const stays=member.waitingZone||member.downed||member.ko||member.hp<=0;
    if(stays&&member.zoneId&&member.zoneId!==window.ACTIVE_ZONE_ID)continue;
    if((stays||!force)&&member.zoneId===window.ACTIVE_ZONE_ID&&Number.isFinite(member.x)&&!member.separated){
      member.cell=activeNearest(member.x,member.y);
      if(member.cell)usedCells.add(member.cell);
      continue;
    }
    followSteps.delete(member);
    const occupied=(cell)=>cell===player.cell||usedCells.has(cell)||window.isPointOnExit2274?.(cell)||(foeAlive()&&cell===state.combat?.foe?.cell);
    const cands=g.filter(c=>!occupied(c)&&!window.traceChannel(player,c,'move')&&freeGround(c,member)&&dist(c.x-player.x,c.y-player.y)>=72&&dist(c.x-player.x,c.y-player.y)<=240)
      .sort((a,b)=>Math.abs(dist(a.x-player.x,a.y-player.y)-115)-Math.abs(dist(b.x-player.x,b.y-player.y)-115));
    const m=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.mapper;
    const connected=c=>m?.path?m.path(player.cell,c)?.length:
      player.cell?.near?.includes(c)||closePath(player.cell,c)?.length;
    const pick=cands.find(connected)||g.find(c=>!occupied(c)&&freeGround(c,member)&&connected(c));
    if(!pick){member.separated=true;member.cell=null;continue;}
    delete member.separated;
    member.cell=pick;member.x=pick.x;member.y=pick.y;member.zoneId=window.ACTIVE_ZONE_ID;
    member.dir=toward(player.x-member.x,player.y-member.y);
    member.movingPose=0;
    if(pick)usedCells.add(pick);
  }
}
window.placeCompanionNearPlayer=placeCompanionNearPlayer;

function lootCompanion2274(cp){
  if(!cp?.dead||cp.zoneId!==ACTIVE_ZONE_ID||inBattle()||modal.open||!allCompanions2274().includes(cp))return;
  ensureCompanionInventory2274(cp);
  loot22('companion',cp.name,cp.bag,false,cp);
}
// The combat HUD hides and disables non-actor markers. Expose the
// companion's existing hit area only while the hold command is legal.
// The normal zone NPC selector specifically uses data-zone-actor="1".
const companionButtons2274=new WeakMap();
function syncCompanionHit2274(cp,btn){
  const enabled=inBattle()&&canPush2274(cp);
  if(enabled===(btn.dataset.zoneActor==='companion'))return;
  if(enabled)btn.dataset.zoneActor='companion';
  else delete btn.dataset.zoneActor;
  btn.inert=inBattle()&&!enabled;
}
function syncCompanionMarker2274(){
  const host=$('#markers');
  if(!host)return;
  const shownList=[...companionsPresentHere2274(),...allCompanions2274().filter(cp=>cp.dead&&cp.zoneId===window.ACTIVE_ZONE_ID)];
  const wantedKeys=new Set(shownList.map(cp=>cp===state.companion?'1':cp.id));
  for(const old of host.querySelectorAll('[data-companion-mark]')){
    if(!wantedKeys.has(old.dataset.companionMark))old.remove();
  }
  for(const shown of shownList){
    const key=shown===state.companion?'1':shown.id;
    let btn=host.querySelector('[data-companion-mark="'+key+'"]');
    if(!btn){
      btn=document.createElement('button');
      btn.type='button';btn.className='mark';
      btn.dataset.companionMark=key;
      btn.style.pointerEvents='auto';
      btn.style.width='82px';btn.style.height='152px';
      btn.style.marginLeft='-41px';btn.style.marginTop='-140px';
      let holdTimer=null,heldMenu=false,holdOrigin=null;
      const getCur=()=>key==='1'?state?.companion:(state?.party||[]).find(c=>c&&c.id===key);
      btn.onpointerdown=e=>{
        if(e.button!==0||modal.open||gate18)return;
        const armedSkill=!!(selectedSkill()||window.selectedFieldItem2274?.());
        if(yardMode16==='move'&&!armedSkill)return;
        e.stopPropagation();
        heldMenu=false;holdOrigin={x:e.clientX,y:e.clientY};
        clearTimeout(holdTimer);
        if(yardMode16!=='command'||armedSkill)return;
        const cx=e.clientX,cy=e.clientY;
        holdTimer=setTimeout(()=>{
          const cur=getCur();
          if(!cur||modal.open)return;
          heldMenu=true;
          openYardMenu16('companion:'+cur.id,cx,cy,null,true);
          window.armHoldMenuRelease2274?.(cx,cy,'companion:'+cur.id);
        },240);
      };
      btn.onpointermove=e=>{
        if(holdOrigin&&!heldMenu&&Math.hypot(e.clientX-holdOrigin.x,e.clientY-holdOrigin.y)>14){
          clearTimeout(holdTimer);holdOrigin=null;
        }
      };
      btn.onpointerup=btn.onpointercancel=btn.onpointerleave=()=>{clearTimeout(holdTimer);holdOrigin=null;};
      btn.onclick=e=>{
        const armedSkill=!!(selectedSkill()||window.selectedFieldItem2274?.());
        if(yardMode16==='move'&&!armedSkill)return;
        e.stopPropagation();btn.blur();
        if(heldMenu){heldMenu=false;return;}
        const cur=getCur();
        if(!cur)return;
        if(tryFieldSkill('companion',{actor:cur}))return;
        if(yardMode16==='attack'){
          if(cur.hp>0&&!cur.dead)return attackTarget(false,cur);
          return warn('Choose a living target to attack.');
        }
        if(cur.dead)return lootCompanion2274(cur);
        if(inBattle())return examineTarget16('companion:'+cur.id);
        if(!modal.open)approachCompanion2274(cur,()=>openCompanionControl2274(hide,cur));
      };
      btn.onmouseenter=()=>{
        const cur=getCur();
        window._hoverZoneBadge=yardMode16!=='command'?'':inBattle()?(canPush2274(cur)?'PUSH':'LOOK'):cur?.dead?'LOOT':'TALK';
        const line=$('#hint');
        if(line&&!modal.open){
          line.textContent=inBattle() ? (cur.name+' · '+(canPush2274(cur)?'Hold to Push / Use Item':'Hold to Examine / Use Item')) : cur?.dead
            ?(cur.name+' (Deceased) · Click to search remains')
            :((cur?.name||'Companion')+' · '+(cur?.hp||0)+'/'+(cur?.maxHP||0)+' HP · Click for Combat Control · Hold for Menu');
          line.hidden=false;const old=$('#oldline');if(old)old.hidden=true;
        }
      };
      btn.onmouseleave=()=>{
        window._hoverZoneBadge='';
        const line=$('#hint');
        if(line){line.textContent='';line.hidden=true;const old=$('#oldline');if(old)old.hidden=false;}
      };
      host.appendChild(btn);
    }
    companionButtons2274.set(shown,btn);
    syncCompanionHit2274(shown,btn);
    const cl=Math.round(shown.x),ct=Math.round(shown.y);
    const al=(shown.dead?'Loot fallen companion: ':'Companion: ')+shown.name;
    if(btn._al!==al){btn._al=al;btn.setAttribute('aria-label',al);}
    if(btn._lx!==cl){btn._lx=cl;btn.style.left=cl+'px';}
    if(btn._ly!==ct){btn._ly=ct;btn.style.top=ct+'px';}
  }
}
window.syncCompanionMarker2274=syncCompanionMarker2274;

const followSteps=new WeakMap();
function tickCompanionFollow2274(dt){
  if(modal.open||!player||!dt)return;
  const party=companionsPresentHere2274();
  if(!party.length)return;
  const mapper=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.mapper;
  for(let idx=0;idx<party.length;idx++){
    const cp=party[idx];
    const mark=companionButtons2274.get(cp);
    if(mark)syncCompanionHit2274(cp,mark);
    if(!cp||cp.downed||cp.waitingZone||cp.ko||cp.stun||cp.prone)continue;
    const baseGap=cp.distance==='close'?1:cp.distance==='far'?4:2;
    const gap=baseGap+idx*0.65;
    let step=followSteps.get(cp);
    if(inBattle()&&!step?.combat){
      followSteps.delete(cp);cp.movingPose=0;continue;
    }
    const turn=!step&&mapper?.followCorners&&mapper.trace(cp,player,'move');
    const aside=!step&&!turn&&!player.moving&&mapper?.followCorners&&
      mapper.passingPlace?.(cp,player,gap,freeGround,localRange,mapper.actors);
    if(!step&&(aside||turn||localRange(cp,player)>gap+(cp.movingPose ? .18 : 1.05))){
      const path=aside?[aside]:mapper?.followCorners?mapper.path(mapper.scene.at(cp),player.cell):
        groundPaths(cp,24,(p,n)=>-Math.abs(localRange(p,player)-gap)-n*.018);
      if(path.length){
        const {x,y}=path[0];
        step={to:{x,y}};followSteps.set(cp,step);
        cp.dir=toward(step.to.x-cp.x,step.to.y-cp.y);
      }
    }
    if(step&&freeGround(step.to,cp)&&!(mapper?.path&&(route.some(c=>c.x===step.to.x&&c.y===step.to.y)||window.traceChannel(cp,step.to,'move')))){
      const dx=step.to.x-cp.x,dy=step.to.y-cp.y;
      const left=Math.hypot(dx,dy*Math.sqrt(.75)*HEX_DX/HEX_DY);
      const distance=Math.min(left,HEX_DX*Math.min(dt,.08)/.55);
      const f=left?distance/left:1;
      cp.x+=dx*f;cp.y+=dy*f;
      cp._phase=((cp._phase||0)+distance*8/HEX_DX)%8;
      cp.movingPose=1+Math.floor(cp._phase);
      cp.cell=activeNearest(cp.x,cp.y);
      if(f===1)followSteps.delete(cp);
    }else{
      followSteps.delete(cp);cp.movingPose=0;cp._phase=0;
    }
    const key=cp===state.companion?'1':cp.id;
    const btn=document.querySelector('[data-companion-mark="'+key+'"]');
    if(btn){btn.style.left=Math.round(cp.x)+'px';btn.style.top=Math.round(cp.y)+'px';}
  }
}
window.tickCompanionFollow2274=tickCompanionFollow2274;

function recruitCompanion2274(id){
  const spec=COMPANION_ROSTER_2274[id];
  if(!spec)return false;
  const lost=window.Travellers?.lost(state.story,id);
  if(lost)return warn(lost);
  const existing=allCompanions2274();
  if(existing.some(c=>c.id===id))return warn(spec.name+' is already in your party.');
  const limit=partyLimit2274();
  const effCh=typeof effectiveStat2274==='function'?effectiveStat2274('charisma'):(state.profile?.charisma??5);
  if(limit<=0){
    audio.play('denied');
    warn('Your Charisma ('+effCh+') is too low to lead a companion (requires Charisma 2+ for 1 slot).');
    return false;
  }
  state.party||=[];
  if(existing.filter(t=>!t.dead&&!t.partyException).length>=limit){
    audio.play('denied');
    warn('Your party is full ('+existing.length+'/'+limit+' at Charisma '+effCh+'). Dismiss a companion first.');
    return false;
  }
  if(state.story?.homePost?.[id]?.dead)return false;
  const starterBag={...(spec.starterBag||{})};
  const starterWeapons={};
  for(const [wId,mag] of Object.entries(spec.starterWeapons||{})){
    starterWeapons[wId]={rounds:mag.rounds,ammoType:mag.ammoType};
  }
  const fresh={
    ...spec,
    starterBag:undefined,starterWeapons:undefined,
    defaultSkin:spec.skin,defaultWeapon:spec.weapon,
    customWeapon:null,customArmor:null,armor:null,
    bag:starterBag,weapons:starterWeapons,playerGiven:{},caps:0,
    hp:spec.maxHP,distance:'medium',tactic:'defensive',
    attackWho:'closest',weaponPref:'best',burstPref:'safe',runAway:'never',chemPref:'stimpaks',
    waitingZone:null,
    dead:false,downed:false,x:0,y:0,dir:2,zoneId:window.ACTIVE_ZONE_ID,movingPose:0,hitT:0
  };
  if(state.companion){
    state.party.unshift(state.companion);
  }
  const returning=state.story?.homePost?.[id];
  state.companion=returning||fresh;
  if(returning)delete state.story.homePost[id];
  else if(id==='bex'&&state.story?.bexRounds!=null)fresh.weapons.pistol.rounds=state.story.bexRounds;
  companionStats2274(state.companion);
  if(id==='bex'&&state.story)state.story.bexRounds=state.companion.weapons.pistol?.rounds??0;
  placeCompanionNearPlayer(state.companion,true);
  window.refreshZoneMarkers?.();
  syncCompanionMarker2274();
  if(typeof renderScene16==='function')renderScene16();
  audio.play('skillOk');
  const countNow=allCompanions2274().length;
  update(spec.name+' joined your party ('+countNow+'/'+limit+' slots)! Click for Combat Control & Trade, or hold to Push.');
  return true;
}
window.recruitCompanion2274=recruitCompanion2274;

function dismissCompanion2274(targetCp=null){
  const cp=targetCp||state?.companion;
  if(!cp)return;
  if(cp.dead||cp.downed||cp.hp<=0||!companionsPresentHere2274().includes(cp))return warn('Meet your companion on their feet before parting.');
  const nm=cp.name;
  ensureCompanionInventory2274(cp);
  if(cp.id==='bex')state.story.bexServed=true;
  const returned={};
  for(const [k,n] of Object.entries(cp.playerGiven||{})){
    const avail=Math.min(n,cp.bag[k]||0);
    if(avail>0)returned[k]=avail;
  }
  for(const id of [cp.customWeapon,cp.customArmor])if(id&&!returned[id]&&cp.bag[id])returned[id]=1;
  // Dismissing a follower returns already-owned gear even when encumbered.
  for(const [id,n] of Object.entries(returned)){
    const loads=takeCopies2274(cp,id,n);
    if(loads)receiveCopies2274(state,id,n,loads);
  }
  cp.playerGiven={};cp.customWeapon=null;cp.customArmor=null;cp.waitingZone=null;
  if(!cp.bag[cp.weapon])cp.weapon=cp.bag[cp.defaultWeapon]?cp.defaultWeapon:null;
  if(!cp.bag[cp.armor])companionApplyArmor2274(cp,null);
  if(COMPANION_ROSTER_2274[cp.id]&&state.story){
    const {cell,attackPose,nextCell,kb,...kept}=cp;
    (state.story.homePost??={})[cp.id]=structuredClone({...kept,hitT:0,movingPose:0});
  }
  if(cp===state.companion){
    state.companion=Array.isArray(state.party)&&state.party.length?state.party.shift():null;
  }else if(Array.isArray(state.party)){
    state.party=state.party.filter(x=>x!==cp);
  }
  window.refreshZoneMarkers?.();
  syncCompanionMarker2274();
  if(typeof renderScene16==='function')renderScene16();
  update(nm+' left your party and returned to their post.');
}
window.dismissCompanion2274=dismissCompanion2274;

function equipCompanionWeapon2274(wId){
  const cp=state?.companion;
  if(!cp||cp.dead)return false;
  ensureCompanionInventory2274(cp);
  if(wId===null){
    if(cp.customWeapon){
      const back=planGoods2274(state,cp,{},{[cp.customWeapon]:1});
      if(!back)return false;
      back();
      if(cp.playerGiven[cp.customWeapon]>0&&!--cp.playerGiven[cp.customWeapon])delete cp.playerGiven[cp.customWeapon];
      cp.customWeapon=null;
    }
    const defW=cp.defaultWeapon||'pistol';
    cp.weapon=cp.bag[defW]>0?defW:companionBestWeapon2274(cp);
    audio.play('tick');update(cp.name+' switched back to '+(cp.weapon?goods[cp.weapon].name:'Unarmed')+'.');
    return true;
  }
  if(!goods[wId]?.weapon||goods[wId].weapon.throwOnly)return false;
  // Support equipping either from companion's own bag OR directly handing from player's pack
  if(cp.bag[wId]>0&&!(loose16(state,wId)>0&&cp.weapon!==wId)){
    cp.weapon=wId;
    if(magazineCapacity18(goods[wId].weapon)&&companionWeaponState2274(cp,wId).rounds<=0)companionReloadWeapon2274(cp,wId);
    audio.play(weaponSfx2274(wId).reload);update(cp.name+' equipped '+goods[wId].name+' from their pack.');
    return true;
  }
  if(loose16(state,wId)<1){
    if(cp.bag[wId]>0){
      cp.weapon=wId;
      if(magazineCapacity18(goods[wId].weapon)&&companionWeaponState2274(cp,wId).rounds<=0)companionReloadWeapon2274(cp,wId);
      audio.play(weaponSfx2274(wId).reload);update(cp.name+' equipped '+goods[wId].name+'.');
      return true;
    }
    return false;
  }
  const exchange=planGoods2274(state,cp,{[wId]:1},cp.customWeapon?{[cp.customWeapon]:1}:{});
  if(!exchange)return false;
  exchange();
  if(cp.customWeapon&&cp.playerGiven[cp.customWeapon]>0&&!--cp.playerGiven[cp.customWeapon])delete cp.playerGiven[cp.customWeapon];
  cp.playerGiven[wId]=(cp.playerGiven[wId]||0)+1;
  cp.customWeapon=wId;cp.weapon=wId;
  if(magazineCapacity18(goods[wId].weapon)&&companionWeaponState2274(cp,wId).rounds<=0)companionReloadWeapon2274(cp,wId);
  audio.play(weaponSfx2274(wId).reload);update('Handed '+goods[wId].name+' to '+cp.name+'.');
  return true;
}
function equipCompanionArmor2274(aId){
  const cp=state?.companion;
  if(!cp||cp.dead)return false;
  ensureCompanionInventory2274(cp);
  if(aId===null){
    if(cp.customArmor){
      const back=planGoods2274(state,cp,{},{[cp.customArmor]:1});
      if(!back)return false;
      back();
      if(cp.playerGiven[cp.customArmor]>0&&!--cp.playerGiven[cp.customArmor])delete cp.playerGiven[cp.customArmor];

    }
    companionApplyArmor2274(cp,null);
    audio.play('tick');if(typeof renderScene16==='function')renderScene16();
    update('Took custom armor back from '+cp.name+'.');
    return true;
  }
  const legal=companionCanWearArmor2274(cp,aId);
  if(!legal.ok){audio.play('denied');warn(legal.reason);return false;}
  const g=goods[aId];
  if(loose16(state,aId)<1){
    if(cp.bag[aId]>0){
      companionApplyArmor2274(cp,aId);
      audio.play('pickup');if(typeof renderScene16==='function')renderScene16();
      update(cp.name+' put on '+g.name+' (AC '+cp.ac+', '+cp.dt+'/'+cp.dr+'%).');
      return true;
    }
    return false;
  }
  const exchange=planGoods2274(state,cp,{[aId]:1},cp.customArmor?{[cp.customArmor]:1}:{});
  if(!exchange)return false;
  exchange();
  if(cp.customArmor&&cp.playerGiven[cp.customArmor]>0&&!--cp.playerGiven[cp.customArmor])delete cp.playerGiven[cp.customArmor];
  cp.playerGiven[aId]=(cp.playerGiven[aId]||0)+1;
  companionApplyArmor2274(cp,aId);
  audio.play('pickup');if(typeof renderScene16==='function')renderScene16();
  update('Equipped '+g.name+' on '+cp.name+' (AC '+cp.ac+', '+cp.dt+'/'+cp.dr+'%).');
  return true;
}
window.equipCompanionWeapon2274=equipCompanionWeapon2274;
window.equipCompanionArmor2274=equipCompanionArmor2274;

function openCompanionControl2274(backFn=hide,targetCp=null){
  const cp=targetCp||state?.companion;
  if(!cp)return;
  ensureCompanionInventory2274(cp);
  cp.attackWho||='closest';
  cp.weaponPref||='best';
  cp.burstPref||='safe';
  cp.runAway||='never';
  cp.chemPref||='stimpaks';
  const distLabels={close:'Stay Close (1 hex)',medium:'Medium Range (2 hexes)',far:'Keep Back (4 hexes)'};
  const tacLabels={defensive:'Defensive (support)',aggressive:'Aggressive (push forward)',passive:'Hold Fire (passive)'};
  const attackWhoLabels={closest:'Closest Enemy',attackingMe:'Attacking Me',strongest:'Strongest Enemy',weakest:'Weakest Enemy',myTarget:'My Target'};
  const wepPrefLabels={best:'Best Weapon',ranged:'Ranged Preferred',melee:'Melee Preferred',unarmed:'Unarmed'};
  const burstLabels={safe:'Burst When Clear',never:'Single Shot Only',always:'Burst Freely'};
  const runLabels={never:'Stand & Fight',hurt:'Retreat <25% HP',coward:'Retreat <50% HP'};
  const chemLabels={stimpaks:'Stimpaks When Hurt',combatChems:'Combat Chems + Stimpaks',never:'Never Use Chems'};
  const reopen=()=>openCompanionControl2274(backFn,cp);
  const info=companionInventorySummary2274(cp);
  const wName=info.weaponName;
  const ammoTxt=magazineCapacity18(goods[cp.weapon]?.weapon)?(' ['+info.ammoLoaded+'/'+magazineCapacity18(goods[cp.weapon].weapon)+' · Res '+info.ammoReserve+']'):'';
  const aName=info.armorName;
  const opts=[];
  if(cp.dead){
    opts.push(['Search '+cp.name.split(' (')[0]+'’s remains.',()=>{hide();loot22('companion',cp.name,cp.bag,false,cp);}]);
    opts.push(['Close.',backFn]);
    show('Party   /   Fallen Companion',cp.name,'',opts,
      cp.name+' has fallen (0/'+cp.maxHP+' HP). You can inspect and recover their gear.','dialogue',null,{focus:cp});
    return;
  }
  opts.push(['Trade / Manage Inventory (Barter Screen)…',()=>{
    if(typeof openAllyTrade2274==='function')openAllyTrade2274(reopen,cp);
    else openBarter21('companion',reopen,{ally:true,actor:cp});
  },'gold','barter']);
  opts.push(['Use Best Weapon & Armor (Auto-Equip)',()=>{
    const eq=companionAutoEquip2274(cp);
    audio.play(eq?.weapon?weaponSfx2274(eq.weapon).reload:'tick');
    reopen();
  }]);
  if(cp.downed||cp.hp<cp.maxHP||patientDamage2274(cp).length){
    if(!cp.downed&&cp.hp<cp.maxHP&&COMPANION_HEAL_ORDER_2274.some(k=>cp.bag[k]>0)){
      opts.push(['Tell '+cp.name.split(' (')[0]+' to heal from their own pack.',()=>{companionUseHealingItem2274(cp);reopen();}]);
    }
    if(state.bag.shot>0&&cp.hp<cp.maxHP){
      opts.push([(cp.downed?'Revive with':'Use')+' 1 Stimpak from your pack (+10–20 HP).',()=>{
        hide();approachItem2274('shot','companion',{actor:cp});
      }]);
    }
    for(const [id,name] of [['firstAid','First Aid'],['doctor','Doctor']]){
      opts.push([name+' · '+treatmentSlots2274(id)+' uses left',()=>{hide();treatPatient2274(id,cp);}]);
    }
  }
  if(!cp.downed&&state.hp<state.maxHP&&((cp.bag.shot||0)>0||(cp.bag.super||0)>0)){
    opts.push(['Ask '+cp.name.split(' (')[0]+' to patch you up with a Stimpak.',()=>{
      if(!withinReach(cp)||cp.dead||cp.downed||state.hp>=state.maxHP)return warn('Move closer to a companion with supplies.');
      const itemId=(cp.bag.shot||0)>0?'shot':'super';
      if(!cp.bag[itemId])return warn('No supplies left.');
      cp.bag[itemId]--;if(cp.bag[itemId]<=0)delete cp.bag[itemId];
      const gain=medicalGain2274(goods[itemId],state);
      state.hp+=gain;
      if(itemId==='super'&&typeof queueSuperStimpak2274==='function')queueSuperStimpak2274(state,state);
      audio.play('stimpak');spawnFloat16(player,'+'+gain+' HP','heal');
      renderVitals();
      update(cp.name+' patches you up with '+goods[itemId].name+' (+'+gain+' HP).');
      reopen();
    }]);
  }
  const looseWeps=Object.keys(state.bag).filter(k=>goods[k]?.weapon&&!goods[k].weapon.throwOnly&&loose16(state,k)>0);
  if(looseWeps.length||cp.customWeapon){
    opts.push(['Equip Weapon ('+wName+')…',()=>{
      const prevLead=state.companion;
      const wOpts=looseWeps.map(k=>['Give '+goods[k].name,()=>{state.companion=cp;equipCompanionWeapon2274(k);state.companion=prevLead;reopen();}]);
      if(cp.customWeapon)wOpts.push(['Take back '+goods[cp.customWeapon].name,()=>{state.companion=cp;equipCompanionWeapon2274(null);state.companion=prevLead;reopen();}]);
      wOpts.push(['Back.',reopen]);
      show('Party   /   Companion Gear',cp.name+' — Weapons','Select a loose firearm or melee weapon from your pack to equip on '+cp.name+'.',wOpts,'','system');
    }]);
  }
  const looseArms=Object.keys(state.bag).filter(k=>companionCanWearArmor2274(cp,k).ok&&loose16(state,k)>0);
  if(looseArms.length||cp.customArmor){
    opts.push(['Equip Armor ('+aName+')…',()=>{
      const prevLead=state.companion;
      const aOpts=looseArms.map(k=>['Equip '+goods[k].name+' (AC +'+goods[k].ac+', '+goods[k].dt+'/'+goods[k].dr+'%)',()=>{state.companion=cp;equipCompanionArmor2274(k);state.companion=prevLead;reopen();}]);
      if(cp.customArmor)aOpts.push(['Take back '+goods[cp.customArmor].name,()=>{state.companion=cp;equipCompanionArmor2274(null);state.companion=prevLead;reopen();}]);
      aOpts.push(['Back.',reopen]);
      show('Party   /   Companion Armor',cp.name+' — Armor','Equipping armor visibly updates '+cp.name+'’s sprite and combat defenses.',aOpts,'','system');
    }]);
  }
  opts.push(['Follow Distance: '+distLabels[cp.distance],()=>{
    const ord=['close','medium','far'];
    cp.distance=ord[(ord.indexOf(cp.distance)+1)%ord.length];
    audio.play('tick');reopen();
  }]);
  opts.push(['Combat Tactics: '+tacLabels[cp.tactic],()=>{
    const ord=['defensive','aggressive','passive'];
    cp.tactic=ord[(ord.indexOf(cp.tactic)+1)%ord.length];
    audio.play('tick');reopen();
  }]);
  opts.push(['Combat Control Settings (Target / Weapon / Burst / Morale / Chems)…',()=>{
    const openSub=()=>{
      const sub=[
        ['Attack Who: '+attackWhoLabels[cp.attackWho],()=>{const o=['closest','attackingMe','strongest','weakest','myTarget'];cp.attackWho=o[(o.indexOf(cp.attackWho)+1)%o.length];audio.play('tick');openSub();}],
        ['Weapon Preference: '+wepPrefLabels[cp.weaponPref],()=>{const o=['best','ranged','melee','unarmed'];cp.weaponPref=o[(o.indexOf(cp.weaponPref)+1)%o.length];companionAutoEquip2274(cp,{silent:true});audio.play('tick');openSub();}],
        ['Burst Control: '+burstLabels[cp.burstPref],()=>{const o=['safe','never','always'];cp.burstPref=o[(o.indexOf(cp.burstPref)+1)%o.length];audio.play('tick');openSub();}],
        ['Run Away / Morale: '+runLabels[cp.runAway],()=>{const o=['never','hurt','coward'];cp.runAway=o[(o.indexOf(cp.runAway)+1)%o.length];audio.play('tick');openSub();}],
        ['Chem Use: '+chemLabels[cp.chemPref],()=>{const o=['stimpaks','combatChems','never'];cp.chemPref=o[(o.indexOf(cp.chemPref)+1)%o.length];audio.play('tick');openSub();}],
        ['Back to '+cp.name+'.',reopen]
      ];
      show('Party   /   Fallout 2 Combat Control',cp.name+' — Tactical Orders',
        'Configure how '+cp.name+' chooses targets, weapons, bursts, retreats, and chems during turn-based combat.',sub,'','system',reopen);
    };
    openSub();
  }]);
  if(canPush2274(cp)){
    opts.push(['“Step aside for a second.” (Push)',()=>{hide();pushActor2274(cp);}]);
  }
  if(cp.waitingZone){
    opts.push(['“Let’s move — follow me again.”',()=>{
      cp.waitingZone=null;followSteps.delete(cp);syncCompanionMarker2274();
      audio.play('skillOk');update(cp.name+' is following you again.');backFn();
    }]);
  }else{
    opts.push(['“Wait right here until I come back for you.”',()=>{
      cp.waitingZone=window.ACTIVE_ZONE_ID;followSteps.delete(cp);cp.movingPose=0;
      audio.play('tick');update(cp.name+' will wait for you here.');backFn();
    }]);
  }
  if(!cp.downed&&!inBattle()&&window.Travellers&&cp===state.companion)
    opts.push(...Travellers.options(reopen));
  opts.push(['“Let’s part ways for now — head back to your post.”',()=>{dismissCompanion2274(cp);backFn();}]);
  opts.push(['“Stay ready.”',backFn]);
  const partyNow=allCompanions2274().length,partyCap=partyLimit2274();
  const copyHtml=
    'Rank '+(cp.training?.rank||0)+' &nbsp;·&nbsp; ST '+cp.strength+' &nbsp;·&nbsp; Skill '+cp.skill+'% &nbsp;·&nbsp; '+cp.apMax+' AP'+
    currentPartyDoses2274(cp).map(id=>' &nbsp;·&nbsp; '+goods[id].name).join('')+'<br>'+
    'HP: '+cp.hp+'/'+cp.maxHP+(cp.downed?' (DOWNED — NEEDS REVIVE)':'')+' &nbsp;·&nbsp; AC: '+(cp.ac??10)+' ('+(cp.dt??0)+'/'+(cp.dr??0)+'%) &nbsp;·&nbsp; Party: '+partyNow+'/'+partyCap+'<br>'+
    'Weapon: '+wName+ammoTxt+' &nbsp;·&nbsp; Pref: '+wepPrefLabels[cp.weaponPref]+'<br>'+
    'Armor: '+aName+' &nbsp;·&nbsp; Carry: '+info.weight+'/'+info.carryMax+' lb<br>'+
    'Distance: '+distLabels[cp.distance]+' &nbsp;·&nbsp; Tactics: '+tacLabels[cp.tactic]+'<br>'+
    'Target: '+attackWhoLabels[cp.attackWho]+' &nbsp;·&nbsp; Burst: '+burstLabels[cp.burstPref]+' &nbsp;·&nbsp; Morale: '+runLabels[cp.runAway];
  show('Party   /   Companion Combat Control',cp.name,'',opts,copyHtml,'dialogue',null,{focus:cp});
  const loading=window.mapperBanks?.ensure(state,window.mapperSession?.map.actors,false,true);
  if(loading){
    const buttons=[...pane.querySelectorAll('.choices button')].filter((_,i)=>
      /^(Trade |Use Best |Equip )/.test(opts[i][0]));
    for(const b of buttons)b.disabled=true;
    loading.then(()=>{for(const b of buttons)b.disabled=false;},e=>warn(e.message));
  }
}
window.openCompanionControl2274=openCompanionControl2274;

function resolveCompanionFire(cp,target,recover=false,shotsUsed=1,ammoType=null,burst=null){
  const wId=cp.weapon;
  const w=wId&&goods[wId]?.weapon;
  const isRanged=!!(w&&w.capacity>0);
  if(isRanged&&!recover)window.mapperSession?.tactics?.volley(cp,wId);
  // With no loaded weapon or reserve the existing AI can choose a
  // bare-fist strike. Its first visible cell is the resolved contact.
  const closeStrike=!isRanged&&!recover&&
    (!wId?fistBank(cp):window.actorTakes?.closeAlly?.(cp));
  const districtShot=isRanged&&!window.mapperSession?.tactics&&
     (maleMotion.authored(wId)||window.actorTakes?.armedAlly?.(cp));
  if((closeStrike||districtShot)&&cp===state.companion&&!reduced&&humanFrames[cp.skin]){
    // Trix has a dedicated pistol sequence. Let it keep all its poses.
    partyVolley={attacker:cp,kind:closeStrike?'npcPunch':'npcShoot',weapon:wId,wind:.2,t:.2,span:.61,
      contact:true,dedicated:recover};
  }
  if((isRanged||closeStrike)&&!recover&&cp===state.companion)
    window.actorTakes?.noteReply?.(window.mapperSession?.tactics?.reply(cp)||partyShot(cp),target,shotsUsed);
  const priorHP=target.hp;

  const res=Rules.npcAttack(cp,(target.ac??8)+(target.guard||0),target,Math.random,isRanged?{shots:Math.max(1,shotsUsed),ammoType,burst}:null);
  if(res.fumble){update(resolveFailure2274({shots:shotsUsed},cp,target,res,wId));return false;}
  landStrays2274(partyVolley||{},cp,res);
  if(wId==='rocketLauncher'&&!recover){
    rocketWarm(target);
    nextAction('rocketReply',.54,{attacker:cp,weapon:wId,wind:0,ally:true});
    rocketFire(state.combat.action,cp,target,res,ammoType,window.traceChannel(cp,target,'shot'));
    return true;
  }
  if(!res.hit||res.damage<target.hp||target.isFoe)witnessImpact([target],cp,true);
  const sfx=wId?weaponSfx2274(wId):{fire:'punch'};
  audio.play(sfx.fire||'punch');
  spawnFloat16(cp,cp.bark||'Covering you!','bark');
  const wLabel=wId?(goods[wId]?.name||wId):'bare fists';
  if(res.hit){
    target.hp=Math.max(0,target.hp-res.damage);
    applyWound2274(partyVolley||{},cp,target,res,wId);
    if(target.isNpc){
      roadImpact.flash(target,cp);
      window.actorTakes?.noteImpact?.(target,cp,window.mapperSession?.tactics?.reply(cp)||partyShot(cp));
    }
    spawnFloat16(target,'−'+res.damage,'info');
    update(cp.name+(isRanged?' fires ':' strikes with ')+wLabel+(isRanged?' into ':' against ')+(target.name||'Radscorpion')+' for '+res.damage+' damage!');
    if(target.hp<=0){
      if(target.isFoe){
        target.fallT=0;target.engaged=false;audio.play('death');
        if(!state.foeXP){state.foeXP=true;awardXP21(110,'defeating the radscorpion with '+cp.name);}
      }else if(target.isNpc&&!target.dead){
        target.dead=true;target.hostile=false;target.fallT=0;target.attackPose=null;
        roadImpact.settle(target,cp);
        window.fieldMotion?.covered?.(target,wId,res,priorHP);
        audio.play(target.isRat||target.isWild?'impact':target.skin==='Radscorpion'?'death':'defeat');
        witnessImpact([target],cp,true);
        defeatReward(target,cp.name);
        syncNpcVisual(target);
      }
      if(!hasEngagedHostile()){
        if(window.ACTIVE_ZONE_ID==='vcOverflowCistern'&&state.story)state.story.cisternCleared=true;
        if(!recover)leaveBattle('Hostiles cleared with '+cp.name+'!');
        return true;
      }
    }
  }else{
    spawnFloat16(target,'MISS','miss');
    update(cp.name+(isRanged?' fires ':' swings ')+'at '+(target.name||'Radscorpion')+' and misses.');
  }
  return false;
}
function districtLaneUnsafe2274(shooter,target,isBurst=false){
  if(!shooter||!target||!player)return false;
  const dx=target.x-shooter.x,dy=target.y-shooter.y,len=Math.hypot(dx,dy);
  if(len<1)return false;
  const ux=dx/len,uy=dy/len,wide=isBurst?72:32,over=isBurst?96:0;
  const friendlies=[player,...companionsPresentHere2274().filter(c=>c!==shooter)];
  for(const fr of friendlies){
    if(!fr||fr.dead||fr.downed)continue;
    const px=fr.x-shooter.x,py=fr.y-shooter.y;
    const proj=px*ux+py*uy;
    if(proj<=24||proj>=len+over)continue;
    if(Math.abs(px*uy-py*ux)<=wide)return true;
  }
  return false;
}
function selectCompanionTarget2274(cp,hostiles,team){
  const pref=cp.attackWho||'closest';
  if(pref==='myTarget'&&state.combat?.target&&hostiles.includes(state.combat.target))return state.combat.target;
  if(pref==='strongest')return hostiles.slice().sort((a,b)=>(b.hp||0)-(a.hp||0))[0];
  if(pref==='weakest')return hostiles.slice().sort((a,b)=>(a.hp||0)-(b.hp||0))[0];
  if(pref==='attackingMe'){
    const prior=hostiles.find(t=>combatId2274(t)===cp.lastDamage?.source);
    if(prior)return prior;
    const nearMe=hostiles.slice().sort((a,b)=>localRange(player,a)-localRange(player,b));
    return nearMe[0];
  }
  return team?.selectAllyTarget(cp,hostiles,goods[cp.weapon]?.weapon)||
    hostiles.slice().sort((a,b)=>localRange(cp,a)-localRange(cp,b))[0];
}
// Selection commits the prototype burst, including a partial magazine.
function npcBurstRounds2274(w,rounds){
  return Math.min(rounds??0,w.burst);
}
// Issue one paid action. The normal completion path re-evaluates this
// same actor until it cannot (or elects not to) act again.
function runSingleCompanionTurn2274(cp){
  const c=state.combat;
  if(!cp||cp.dead||cp.downed||cp.ko||cp.stun||cp.holdFire||cp.hostile||!(c.enemyAP>0))return false;
  ensureCompanionInventory2274(cp);
  const hostiles=getLivingHostiles().filter(t=>!t.withdrawn&&!t.downed&&!window.traceChannel(cp,t,'sight'));
  if(!hostiles.length)return false;
  const team=window.mapperSession?.tactics;
  const target=selectCompanionTarget2274(cp,hostiles,team);
  if(!target)return false;
  cp.cell=activeNearest(cp.x,cp.y);
  const hexDist=cellRangeToTarget2274(cp,target),stepCost=moveStepCost2274(cp);
  const paid=(amount,what)=>{
    c.enemyAP-=amount;
    window.mechanicsTrace2274?.('partyAction',{id:cp.id,action:what,cost:amount,left:c.enemyAP});
  };
  const pause=(amount,what,span=.42)=>{
    paid(amount,what);nextAction('wait',span,{attacker:cp});return true;
  };
  const step=score=>{
    if(cp.waitingZone||c.enemyAP<stepCost||!cp.cell)return false;
    const [dest]=groundPaths(cp,Math.min(5,Math.floor(c.enemyAP/stepCost)),score);
    if(!dest)return false;
    const to=activeNearest(dest.x,dest.y);
    if(!to||!passengerClear(cp,to))return false;
    cp.dir=toward(to.x-cp.x,to.y-cp.y);
    queueNpcStep(cp,to,.46,stepCost);audio.play('bootStep');return true;
  };
  if(cp.chemPref!=='never'&&c.enemyAP>=2){
    const healThresh=cp.tactic==='defensive'?.60:.48;
    if(cp.hp<=Math.floor(cp.maxHP*healThresh)&&companionUseHealingItem2274(cp))
      return pause(2,'heal',.55);
    if(cp.chemPref==='combatChems'&&!currentPartyDoses2274(cp).length){
      const id=['psycho','buffout','jet'].find(k=>cp.bag[k]>0);
      if(id&&companionDose2274(cp,id)){
        audio.play('stimpak');spawnFloat16(cp,goods[id].name,'heal');
        update(cp.name+' uses '+goods[id].name+'.');
        return pause(2,'chem',.55);
      }
    }
  }
  const runThresh=cp.runAway==='coward'?.50:cp.runAway==='hurt'?.25:0;
  if(cp.hp<cp.maxHP*runThresh){
    return step((p,n)=>Math.min(...hostiles.map(t=>localRange(p,t)))-n*.15);
  }
  const gap=cp.distance==='close'?1:cp.distance==='far'?4:2;
  if(cp.tactic==='passive'||cp.distance==='close'&&localRange(cp,player)>gap&&cp.tactic!=='aggressive')
    return step((p,n)=>-Math.abs(localRange(p,player)-gap)-n*.1);
  const switchTo=id=>{
    if(c.enemyAP<2||cp.weapon===id)return false;
    cp.weapon=id;
    update(cp.name+' switches to '+(goods[id]?.name||'bare hands')+'.');
    return pause(2,'switch');
  };
  const w=goods[cp.weapon]?.weapon;
  if(cp.weaponPref==='unarmed'&&cp.weapon)return switchTo(null);
  if(cp.weapon&&(!cp.bag[cp.weapon]||!w||w.throwOnly||armLocked(cp.weapon,cp)||w.burstOnly&&cp.burstPref==='never'))
    return switchTo(companionBestWeapon2274(cp,{hexDist,exclude:cp.weapon}));
  if(!cp.weapon&&cp.weaponPref!=='unarmed'||cp.weaponPref==='ranged'&&!w?.capacity||cp.weaponPref==='melee'&&w?.capacity){
    const best=companionBestWeapon2274(cp,{hexDist});
    if(best&&best!==cp.weapon)return switchTo(best);
  }
  const mag=magazineCapacity18(w)?companionWeaponState2274(cp,cp.weapon):null;
  if(mag&&mag.rounds<=0){
    if(c.enemyAP<2)return false;
    if(companionReloadWeapon2274(cp,cp.weapon)>0){
      audio.play(weaponSfx2274(cp.weapon).reload);
      spawnFloat16(cp,'RELOAD','bark');
      update(cp.name+' reloads '+goods[cp.weapon].name+' ('+mag.rounds+'/'+magazineCapacity18(w)+').');
      return pause(2,'reload',.58);
    }
    return switchTo(companionBestWeapon2274(cp,{exclude:cp.weapon,hexDist}));
  }
  const ranged=!!w?.capacity;
  const burstCost=w?.burstOnly?w.ap:w?.burstAp??6;
  let burst=!!w?.burst&&cp.burstPref!=='never'&&hexDist<=(w.burstRange??w.range)&&c.enemyAP>=burstCost;
  const isLaneUnsafe=b=>ranged&&(w.aoe||cp.burstPref!=='always')&&
    (team?team.unsafe(cp,target,b):districtLaneUnsafe2274(cp,target,b)||!!w.aoe&&riskyLane2274(cp,target,w,b,team));
  let unsafe=isLaneUnsafe(burst);
  if(burst&&unsafe&&!w.burstOnly){
    const singleUnsafe=isLaneUnsafe(false);
    if(!singleUnsafe){burst=false;unsafe=false;}
  }
  const cost=burst?burstCost:w?.ap??(ranged?5:w?4:3);
  const reach=burst?w.burstRange??w.range:w?.range??1;
  const blocked=window.traceChannel(cp,target,ranged?'shot':'interact');
  if((!w?.burstOnly||burst)&&!blocked&&!unsafe&&hexDist<=reach){
    if(c.enemyAP<cost)return false;
    cp.dir=toward(target.x-cp.x,target.y-cp.y);
    if(w?.chargeCapacity&&!dischargeMelee18(w,mag))return false;
    if(cp.id==='bex'&&cp.weapon==='pistol'&&cp===state.companion){
      if(!bexLane(cp,target))return false;
      paid(cost,'attack');c.attacks++;return readyBex(cp,target);
    }
    const shots=ranged?(burst?npcBurstRounds2274(w,mag.rounds):1):0;
    if(ranged)mag.rounds-=shots;
    paid(cost,'attack');c.attacks++;
    const queued=resolveCompanionFire(cp,target,false,shots,mag?.ammoType||null,burst);
    if(queued||!c.active)return true;
    nextAction('wait',.62,{attacker:cp});return true;
  }
  const lane=unsafe&&team?.laneCheck(cp,target,burst);
  return step((p,n)=>-Math.max(0,localRange(p,target)-reach)-(window.traceWall(p,target)?5:0)-
    (lane?.(p)?8:0)-(cp.tactic==='aggressive'?0:Math.max(0,localRange(p,player)-gap)*.5)-n*.08);
}
function runCompanionCombatTurn2274(){
  const party=companionsPresentHere2274();
  for(const cp of party){
    if(runSingleCompanionTurn2274(cp))return true;
  }
  return false;
}
// A field party uses the ordinary action clock. Only the intended mark
// differs. Reserve a step now and debit it only on a legal arrival.
function queueNpcStep(e,to,pace,cost){
  const from={x:e.x,y:e.y},step={attacker:e,from,to,stepCost:cost};
  if(cost>state.combat.enemyAP||!passengerClear(e,to))return advanceEnemyQueue();
  nextAction('npcMove',combatStepSpan(from,to,pace),step);
}
// Numeric references from AI.TXT (base packets 12, 136, 2, 33, 21, 48
// and 133). They describe decisions after engagement, never allegiances.
const behaviour2274={
  guard:     {aggression:80,call:5,  min:20,hp:4, distance:20,careful:true},
  raider:    {aggression:90,call:3,  min:10,hp:1, distance:20,careful:true},
  scavenger: {aggression:10,call:3,  min:40,hp:15,distance:12,careful:true},
  civilian:  {aggression:20,call:20, min:30,hp:30,distance:10,careful:true},
  dog:       {aggression:80,call:600,min:0, hp:0, distance:18},
  rat:       {aggression:87,call:20, min:0, hp:0, distance:10},
  predator:  {aggression:90,call:5,  min:10,hp:1, distance:20}
};
function behaviourFor2274(e){
  if(e.isRat)return behaviour2274.rat;
  if(e.isDog)return behaviour2274.dog;
  if(e.isWild||e.isFoe||e.faction==='creature'||e.skin==='Radscorpion')return behaviour2274.predator;
  if(e.flee||e.aiProfile==='civilian')return behaviour2274.civilian;
  if(e.aiProfile==='scavenger'||e.faction==='scavenger')return behaviour2274.scavenger;
  if(e.brawler||['vcSecurity','bos','enclave','ncr'].includes(e.faction))return behaviour2274.guard;
  return behaviour2274.raider;
}
function minimumHealth2274(e){
  const ratios={coward:0,finger_hurts:25,bleeding:40,not_feeling_good:60,tourniquet:75,never:100};
  const value=ratios[e.runAway];
  if(value==null)return e.minHP??behaviourFor2274(e).hp;
  return e.maxHP-Math.floor(e.maxHP*value/100);
}
function actorSkill2274(e,w){
  const k=w?.skill||(!w?'unarmed':w.capacity?'smallGuns':'meleeWeapons');
  return e.skills?.[k]??e.skill??(w?72:58);
}
function stowEnemyWeapon2274(e){
  const id=e.weapon,w=goods[id]?.weapon;
  if(!w)return;
  if(magazineCapacity18(w)){
    (e.weapons??={})[id]={rounds:e.rounds||0,ammoType:e.fieldAmmo||w.ammo[0],attachment:!!e.attachment,gunMode:0};
  }
  e.weapon=null;e.disarmed=true;e.attackPose=null;e.rounds=0;e._roundsFor=null;e.fieldAmmo=null;e.attachment=false;
}
function drawEnemyWeapon2274(e,id,load=null){
  if(!goods[id]?.weapon||!e.loot?.[id]||armLocked(id,e))return false;
  if(e.weapon)stowEnemyWeapon2274(e);
  const next=load||e.weapons?.[id]||emptyLoad2274(id);
  if(e.weapons)delete e.weapons[id];
  Object.assign(e,{weapon:id,disarmed:false,_roundsFor:id,rounds:next.rounds||0,
    fieldAmmo:next.ammoType||null,attachment:!!next.attachment});
  return true;
}
function weaponScore2274(e,id,range,load=null){
  const w=goods[id]?.weapon;
  if(!w||e.isDog||e.isRat||e.isWild||e.faction==='creature'||armLocked(id,e)||w.throwOnly)return -Infinity;
  const rounds=load?.rounds??(e.weapon===id?e.rounds:e.weapons?.[id]?.rounds)??0;
  const ready=!magazineCapacity18(w)||rounds>0;
  if(!ready&&!w.ammo.some(k=>e.loot?.[k]>0))return -Infinity;
  const skill=actorSkill2274(e,w),st=e.strength??e.stats?.strength??5;
  const effective=skill-20*Math.max(0,(goods[id].minST??1)-st);
  if(effective<=0)return -Infinity;
  const usable=w.range>=range;
  const favoured=e.preference===w.skill||e.preference===id;
  return effective+(usable?15:0)+(favoured?20:0)+(ready?4:0)-Math.max(0,range-w.range);
}
function bestBackup2274(e,range){
  return Object.keys(e.loot||{}).filter(id=>e.loot[id]>0&&id!==e.weapon&&Number.isFinite(weaponScore2274(e,id,range)))
    .sort((a,b)=>weaponScore2274(e,b,range)-weaponScore2274(e,a,range))[0];
}
function npcChoice2274(e,t,ap,burst=false,rng=Math.random){
  const w=goods[e.weapon]?.weapon,profile=behaviourFor2274(e);
  const ranged=!!w?.capacity,mode=!!w?.burstOnly||burst;
  const cost=w?(mode&&!w.burstOnly?w.burstAp??6:w.ap??(ranged?5:4)):3;
  if(ap<cost||armLocked(e.weapon,e)||magazineCapacity18(w)&&!(e.rounds>0)||
     w?.throwOnly||localRange(e,t)>(mode?w?.burstRange??w?.range:w?.range??window.sheetCast?.profile(e.skin)?.range??1))return null;
  const def=t===player?state:t,ac=(def.ac??8)+(t===player?state.combat.guard||0:def.guard||0);
  const chance=part=>Rules.npcAttack(e,ac,def,rng,{preview:true,burst:mode,part,ammoType:e.fieldAmmo||w?.ammo?.[0]}).odds;
  const accuracy=chance('body'),min=e.minToHit??profile.min;
  if(accuracy<=0||accuracy<min)return null;
  const plan={cost,burst:mode,part:'body',accuracy};
  // combat_ai.cc checks AP and mode before drawing a frequency, then IN.
  if(mode||ap===cost||e.isRat||e.isDog||e.isWild||w?.cone||['explode','explosive','fire','emp'].includes(w?.energy))return plan;
  const frequency=e.calledFrequency??profile.call;
  rng=combatDice2274('actorChoice',rng);
  if(frequency<=0||Math.floor(rng()*frequency)!==0)return plan;
  if((e.intelligence??e.stats?.intelligence??5)<[7,5,3][state.combatDifficulty??1])return plan;
  const part=['head','leftArm','rightArm','torso','rightLeg','leftLeg','eyes','groin'][Math.floor(rng()*8)];
  const odds=chance(part);
  if(odds>0&&odds>=min)return {...plan,cost:cost+1,part,accuracy:odds};
  return plan;
}
function riskyLane2274(e,t,w,burst,team){
  if(!w?.capacity)return false;
  if(w.aoe&&!w.cone&&localRange(e,t)<=w.aoe)return true;
  if(e.reckless&&!w.aoe)return false;
  if(team?.unsafe(e,t,burst||w.cone))return true;
  const friends=rocketPeople().filter(p=>p!==t&&p!==e&&
    (e.hostile?p!==player&&!allCompanions2274().includes(p):p===player||!p.hostile));
  if(w.aoe&&!w.cone&&friends.some(p=>localRange(t,p)<=w.aoe&&!window.traceChannel(t,p,'damage')))return true;
  const stops=(a,b)=>window.traceChannel(a,b,'shot');
  const range=burst?w.burstRange??w.range:w.range;
  for(const side of burst||w.cone?[0,-1,1]:[0])
    if(rayActors2274(e,rayCells2274(e,t,range,side),friends,stops).length)return true;
  return false;
}
function observeTarget2274(e,t){
  const p=behaviourFor2274(e),c=state.combat;
  const range=localRange(e,t);
  if((t!==player&&(t.dead||t.downed||t.hp<=0))||range>p.distance||e.blind&&range>1||
    window.traceChannel(e,t,'sight'))return false;
  if(t===player&&state.sneak&&typeof window.fo2WithinPerception2274==='function'&&
    !window.fo2WithinPerception2274(e,player,{frontCap:p.distance,backCap:Math.max(2,Math.floor(p.distance/3))}))return false;
  e.investigate={x:t.x,y:t.y,round:c.round,who:combatId2274(t)};
  return true;
}
function searchLastSeen2274(e){
  const c=state.combat,last=e.investigate;
  if(last&&last.round+1>=c.round){
    const dest=activeNearest(last.x,last.y);
    const path=dest&&dest!==e.cell&&closePath(e.cell,dest);
    const p=path?.[0];
    if(p&&c.enemyAP>=moveStepCost2274(e)&&freeGround(p,e)&&!window.traceChannel(e,p,'move')){
      queueNpcStep(e,p,.46,moveStepCost2274(e));return;
    }
  }else if(!e.ko&&!e.prone){e.watch=true;delete e.investigate;}
  return advanceEnemyQueue();
}
function roadsideAction(e,w,team,sides){
  const c=state.combat;
  if(!sides.active(e))return advanceEnemyQueue();
  if(magazineCapacity18(w)&&!e.rounds&&!e.breaking&&c.enemyAP>=2){
    if(team.reload(e,w)){
      c.enemyAP-=2;audio.play(weaponSfx2274(e.weapon).reload);
      update(e.name+' reloads.');nextAction('wait',.58,e.weapon==='cattleProd'?{batteryActor:e}:{});return;
    }
    const putAway=e.weapon;
    stowEnemyWeapon2274(e);w=null;
    const backup=bestBackup2274(e,localRange(e,player));
    if(backup&&drawEnemyWeapon2274(e,backup)){
      c.enemyAP-=2;
      update(e.name+' puts the empty gun away and draws '+goods[backup].name+'.');
      nextAction('wait',.38,{attacker:e,putAway});return;
    }
  }
  const plan=sides.choose(e,w,c.enemyAP,c.attacks);
  if(window.mechanicsTrace2274)window.mechanicsTrace2274('decision',{id:e.key,ap:c.enemyAP,
    action:plan?.withdraw?'withdraw':plan?.breaking?'retreat':plan?.step?'step':plan?.target?'attack':'hold',cost:plan?.cost||0});
  if(plan?.withdraw){sides.withdraw(e);return advanceEnemyQueue();}
  if(!plan||plan.cost<=0||plan.cost>c.enemyAP){
    if(!plan&&sides.canLocate&&!sides.canLocate(e)&&!e.ko&&!e.prone){
      e.lostSince??=c.round;
      if(c.round>e.lostSince+1&&e.hostile){e.watch=true;delete e.investigate;}
    }
    return advanceEnemyQueue();
  }
  delete e.lostSince;
  if(plan.step){
    if(!e.cell.near.includes(plan.step)||!freeGround(plan.step,e)||window.traceChannel(e,plan.step,'move'))return advanceEnemyQueue();
    if(plan.breaking&&!e.breaking){
      e.breaking=true;update(e.name+' breaks away!');
      if(e.faction!=='creature')spawnFloat16(e,'Fall back!','bark');
    }
    e.moved=true;
    queueNpcStep(e,plan.step,e.isRat?.66:.46,plan.cost);
    return;
  }
  const t=plan.target;
  if(!t||!sides.legal(e,t,w)||magazineCapacity18(w)&&!e.rounds)return advanceEnemyQueue();
  const choice=npcChoice2274(e,t,c.enemyAP,plan.burst);
  if(!choice||riskyLane2274(e,t,w,choice.burst,null))return advanceEnemyQueue();
  c.enemyAP-=choice.cost;c.attacks++;
  e.dir=toward(t.x-e.x,t.y-e.y);
  const victim=t===player?state:t;
  const rocket=e.weapon==='rocketLauncher';
  const shot=rocket?{shots:1,ammoType:e.fieldAmmo||w.ammo[0]}:team.consume(e,w,plan.burst);
  const pending=Rules.npcAttack(e,(victim.ac??8)+(t===player?c.guard:victim.guard||0),victim,Math.random,{...shot,part:choice.part});
  const mark=t===player?null:t,weapon=e.weapon;
  const look=player.dir>0?1+player.row:4-player.row;
  const reaction=mark?null:counterReaction(pending.hit,look,toward(e.x-t.x,e.y-t.y));
  const rad=e.skin==='Radscorpion',animal=rad||e.isRat||e.isDog||e.isWild;
  const flame=e.isWild&&e.skin==='FireGecko';
  const wind=flame?.36:w?.capacity ? .32 : w ? .30 : e.isRat ? .25 : .26;
  const span=flame?1.45:w?.capacity ? .88 : w ? .90 : e.isRat ? .56 : .76;
  e.attackPose=w?.capacity?'pistol/High:3':w?'spear/Thrust:3':animal?1:cityCast.has(e.skin)?'punch':113;
  syncNpcVisual(e);
  if(!w?.capacity)audio.play(rad?'sting':animal?'impact':w?'spearThrust':'punch');
  nextAction(w?.capacity?'npcShoot':'npcPunch',span,{attacker:e,weapon,wind,contact:false,pending,reaction,mark,part:choice.part,shots:shot?.shots,burst:choice.burst,
    ...(rocket?{reserveRocket:true,rocketAmmo:shot.ammoType}:{}),
    radSting:rad&&!e.young&&Math.random()<.35});
}
function roadsideImpact(a){
  const t=a.mark,e=a.attacker,hit=a.pending,w=goods[a.weapon]?.weapon;
  a.contact=true;
  if(!window.mapperSession?.sides?.legal(e,t,w)){
    a.result={hit:false,damage:0,blocked:true};return;
  }
  a.result=hit;
  if(w?.capacity&&!(a.weapon==='rocketLauncher'&&hit.fumble)){
    const cue=weaponSfx2274(a.weapon);
    audio.play(a.weapon==='smg10'&&audio.bank?.clips.has(cue.burst)?cue.burst:cue.fire);
  }
  if(hit.fumble){update(resolveFailure2274(a,e,t,hit,a.weapon));return;}
  if(a.weapon==='pulsePistol'&&hit.hit)yk32Impact(state);
  landStrays2274(a,e,hit);
  const previous=t.hp;
  t.hp=Math.max(0,t.hp-hit.damage);
  if(hit.damage>0){
    roadImpact.flash(t,e);
    window.actorTakes?.noteImpact?.(t,e,a);
  }
  const injury=applyWound2274(a,e,t,hit,a.weapon);
  spawnFloat16(t,hit.hit?hit.damage?'−'+hit.damage:'BLOCK':'MISS',hit.hit?'info':'miss');
  update(e.name+(hit.hit?' hits ':' misses ')+t.name+(hit.hit?' for '+hit.damage+' damage.':'.')+injury);
  if(t.hp<=0&&allCompanions2274().includes(t)){
    t.downed=true;update(t.name+' is down. Use a Stimpak or Doctor.');
  }else if(t.hp<=0&&!t.dead){
    Object.assign(t,{dead:true,hostile:false,fallT:0,attackPose:null,xpGiven:true});
    roadImpact.settle(t,e);
    const cue=t.isRat||t.isDog||t.isWild?'impact':t.skin==='Radscorpion'?'death':humanDeathSfx2274(null,a,hit);
    window.fieldMotion?.finish(t,a,previous,cue);
    audio.play(cue);a.target=t;
    update(t.name+' was killed by '+e.name+'.');
  }else if(hit.hit&&a.weapon!=='pulsePistol')audio.play(hit.damage?'impact':'armorClang');
  if(t.isNpc)syncNpcVisual(t);
}
function npcEnemyAction(e){
  const c=state.combat;
  e.cell=activeNearest(e.x,e.y);
  if(!e.prone&&!window.mapperSession?.sides)e.dir=toward(player.x-e.x,player.y-e.y);
  syncNpcVisual(e);
  if(e.ko>0){
    if(e.koUntil){c.enemyAP=0;return advanceEnemyQueue();}
    e.ko--;c.enemyAP=0;
    update(e.ko>0?(e.name+' lies unconscious.'):(e.name+' groans and struggles back up!'));
    if(e.ko===0){
      spawnFloat16(e,'RECOVERED','bark');
      if(window.impactMotion.recover(e))return;
    }
    return advanceEnemyQueue();
  }
  if(e.stun){e.stun=false;c.enemyAP=0;update(e.name+' is stunned and cannot act.');return advanceEnemyQueue();}
  if(e.prone){
      e.downDir??=e.dir;c.enemyAP-=standCost2274(c.enemyAP);
      audio.play(e.skin==='Radscorpion'?'foeStand':'humanStand');
      spawnFloat16(e,'STANDS UP','bark');
      update(e.name+' scrambles back to their feet.');
      nextAction('npcStand',window.impactMotion.riseTime(e,reduced ? .12 : e.faceDown ? .77 : 1.02),{attacker:e});return;
  }
  if(e.skin==='MutantPlant'&&!window.mapperSession?.sides&&
     !e.cell.near.includes(player.cell))return advanceEnemyQueue();
  if(e.isRat&&!window.mapperSession?.sides)return rats.turn(e);
  // Turn-based fleeing for panicked non-hostile bystanders (strictly spends AP on their own turn!)
  if(!e.hostile&&!window.mapperSession?.sides){
    const esc=e.escape;
    const stepCost=moveStepCost2274(e);
    if(esc?.to&&c.enemyAP>=stepCost){
      const dest=activeNearest(esc.to.x,esc.to.y);
      if(dest&&dest!==e.cell&&!window.traceChannel(e,dest,'move')&&freeGround(dest,e)){
        e.moved=true;
        const next=esc.path?.shift();
        if(next){esc.from={x:dest.x,y:dest.y};esc.to=next;esc.time=0;}
        else delete e.escape;
        queueNpcStep(e,dest,.42,stepCost);
        window.castMotion?.shelter(e,c.action);
        audio.play('bootStep');return;
      }
      delete e.escape;
    }
    return advanceEnemyQueue();
  }
  // Smart Fallout 2 AI: wounded human fighters carrying a Stimpak inject one below 42% HP (consumes it from loot!)
  if(!e.flee&&e.skin!=='Radscorpion'&&e.hp<=e.maxHP*.42&&(e.loot?.shot||0)>0&&c.enemyAP>=2){
    e.loot.shot--;
    if(!e.loot.shot)delete e.loot.shot;
    const healed=Math.min(e.maxHP-e.hp,18);
    e.hp+=healed;c.enemyAP-=2;
    audio.play('stimpak');
    spawnFloat16(e,'+'+healed+' HP','heal');
    update(e.name+' injects a Stimpak (+'+healed+' HP)!');
    nextAction('wait',.58);return;
  }
  if(armLocked(e.weapon,e)){
    dropCombatWeapon(e,e.weapon);e.attackPose=null;
    spawnFloat16(e,'ARM DISABLED','bark');
  }
  // Authentic Fallout 2 AI: disarmed/unarmed human fighters pick up an adjacent dropped weapon or draw a backup weapon from inventory (2 AP)!
  if(e.weapon&&!e.flee&&!e.breaking&&c.enemyAP>=2&&e.loot){
    const gap=localRange(e,player),better=bestBackup2274(e,gap);
    if(better&&weaponScore2274(e,better,gap)>weaponScore2274(e,e.weapon,gap)+10){
      if(drawEnemyWeapon2274(e,better)){
        c.enemyAP-=2;update(e.name+' draws '+goods[better].name+'.');
        nextAction('wait',.35);return;
      }
    }
  }
  if(!e.weapon&&!e.flee&&crippledArmCount2274(e)<2&&e.faction!=='creature'&&!e.isRat&&!e.isDog&&!e.isWild&&c.enemyAP>=2){
    const range=localRange(e,player);
    const nearDropIdx=(state.drops||[]).findIndex(d=>d&&d.zoneId===ACTIVE_ZONE_ID&&localRange(e,d)<=1&&
      Number.isFinite(weaponScore2274(e,d.id,range,d.loads?.[0]||{}))&&!window.traceChannel(e,d,'interact'));
    if(nearDropIdx>=0){
      const picked=state.drops[nearDropIdx];
      if((picked.qty||1)>1)picked.qty--;
      else state.drops.splice(nearDropIdx,1);
      const load=picked.loads?.shift()||emptyLoad2274(picked.id);
      e.loot??={};e.loot[picked.id]=(e.loot[picked.id]||0)+1;
      drawEnemyWeapon2274(e,picked.id,load);
      c.enemyAP-=2;
      renderDrops21();
      audio.play('pickup');
      spawnFloat16(e,'PICKS UP WEAPON!','bark');
      update(e.name+' snatches up the '+goods[picked.id].name+'!');
      nextAction('wait',.52);return;
    }
    const backupId=bestBackup2274(e,range);
    if(backupId&&drawEnemyWeapon2274(e,backupId)){
      c.enemyAP-=2;
      audio.play('pickup');
      spawnFloat16(e,'DRAWS BACKUP!','bark');
      update(e.name+' draws a backup '+goods[backupId].name+'!');
      nextAction('wait',.52);return;
    }
  }
  const wId=e.weapon,w=wId&&goods[wId]?.weapon;
  const NPC_BURST_2274=new Set(['smg10','combatShotgun','greaseGun','tommyGun','hkP90c','hkG11','pancorJackhammer','bozar','lightSupportWeapon','m60','vindicatorMinigun','gatlingLaser','minigun','hkCaws','fnFal']);
  const npcAtkCost=(spec,burst=false)=>!spec?3:!spec.capacity?(spec.ap??4):burst&&!spec.burstOnly?(spec.burstAp??6):(spec.ap??5);
  const npcCanBurst=(id,spec,rngHex,tgtObj)=>!!spec?.burstOnly||!!(spec?.burst&&NPC_BURST_2274.has(id)&&
    rngHex<=(spec.burstRange||spec.range)&&e.rounds>0&&c.enemyAP>=npcAtkCost(spec,true)&&
    (behaviourFor2274(e).aggression>=50||rngHex<=3)&&!riskyLane2274(e,tgtObj,spec,true,team));
  const team=window.mapperSession?.tactics;
  if(window.mapperSession?.sides)return roadsideAction(e,w,team,window.mapperSession.sides);
  const visible=observeTarget2274(e,player);
  const cpTarget=companionsPresentHere2274().filter(t=>!t.downed&&!t.waitingZone&&
    (t.tactic==='aggressive'||!visible||localRange(e,t)<localRange(e,player))&&observeTarget2274(e,t))
    .sort((a,b)=>localRange(e,a)-localRange(e,b))[0];
  if(!visible&&!cpTarget)return searchLastSeen2274(e);
  // Retreat policy belongs to the actor and never changes its faction.
  if(visible&&!e.flee&&e.hp<minimumHealth2274(e)&&!(e.loot?.shot>0)&&c.enemyAP>=(moveStepCost2274(e))&&e.cell){
    const away=pushCell16(player.cell,e.cell,1);
    const escapeStep=(away.moved&&away.cell!==e.cell&&!window.traceChannel(e,away.cell,'move')&&freeGround(away.cell,e))
      ? away.cell
      : (()=>{const gp=groundPaths(e,3,(p,n)=>localRange(p,player)+(window.traceWall(p,player)?2:0)-.15*n);return gp.length?activeNearest(gp[0].x,gp[0].y):null;})();
    if(escapeStep&&escapeStep!==e.cell){
      e.moved=true;
      // Movement costs one action per hex. The same retreat is one shout.
      if(c.attacks===0&&(!window.mapperSession||!floats16.some(b=>b.who===e&&b.kind==='bark')))
        spawnFloat16(e,'I’m out of here!','bark');
      window.mechanicsTrace2274?.('decision',{id:e.key,ap:c.enemyAP,action:'retreat',cost:moveStepCost2274(e)});
      queueNpcStep(e,escapeStep,.44,moveStepCost2274(e));
      window.castMotion?.shelter(e,c.action);
      audio.play('bootStep');return;
    }
  }
  const losBlocked=!visible||window.traceChannel(e,player,w?.capacity?'shot':'interact');
  const hexDist=cellRangeToTarget2274(e,player);
  // Authentic Fallout 2 enemy weapon reloading (2 AP when magazine runs empty — finite ammo even in base districts!)
  if(magazineCapacity18(w)){
    if(e._roundsFor!==wId||e.rounds==null){
      e.rounds=0;e._roundsFor=wId;
      e.fieldAmmo=w.ammo.includes(e.ammoType)?e.ammoType:w.ammo[0];
    }
    if(e.rounds<=0){
      if(c.enemyAP>=2){
        if(!(team?team.reload(e,w):reloadDistrictStock18(e,w))){
          stowEnemyWeapon2274(e);
          spawnFloat16(e,'Empty!','bark');
          update(e.name+' is out of compatible ammunition.');
          nextAction('wait',.32);return;
        }
        c.enemyAP-=2;
        audio.play(weaponSfx2274(wId).reload);
        spawnFloat16(e,'RELOAD','bark');
        update(e.name+' reloads their '+goods[wId].name+'.');
        nextAction('wait',.58,wId==='cattleProd'?{batteryActor:e}:{});return;
      }
      return advanceEnemyQueue();
    }
  }
  const wantsPartner=!!cpTarget;
  if(team&&w?.capacity&&c.attacks<2){
    const partnerLane=wantsPartner&&!window.traceWall(e,cpTarget)&&!team.unsafe(e,cpTarget,wId==='smg10'||w.burstOnly);
    const cell=team.actorStep(e,partnerLane?cpTarget:player,w,c.enemyAP,c.attacks);
    if(cell){
      e.moved=true;
      queueNpcStep(e,cell,.46,moveStepCost2274(e));
      audio.play('bootStep');return;
    }
  }
  // A single-step fallback for district actors.
  if(visible&&(!team||!w?.capacity)&&w&&losBlocked&&e.cell?.near?.length&&c.enemyAP>=(moveStepCost2274(e))&&c.attacks<2){
    const clearCell=e.cell.near.find(nc=>nc!==player.cell&&!window.traceChannel(e,nc,'move')&&!window.traceWall(nc,player)&&freeGround(nc,e));
    if(clearCell){
      e.moved=true;
      queueNpcStep(e,clearCell,.46,moveStepCost2274(e));
      audio.play('bootStep');return;
    }
  }
  // Panicked unarmed civilians try to back away when wounded (turn-based AP!)
  if(!w&&e.flee&&e.hp<minimumHealth2274(e)&&c.enemyAP>=(moveStepCost2274(e))&&e.cell){
    const away=pushCell16(player.cell,e.cell,1);
    const escapeStep=(away.moved&&away.cell!==e.cell&&!window.traceChannel(e,away.cell,'move')&&freeGround(away.cell,e))
      ? away.cell
      : (()=>{const gp=groundPaths(e,3,(p,n)=>localRange(p,player)+(window.traceWall(p,player)?2:0)-.15*n);return gp.length?activeNearest(gp[0].x,gp[0].y):null;})();
    if(escapeStep&&escapeStep!==e.cell){
      e.moved=true;
      if(c.attacks===0)spawnFloat16(e,'Help! Guards!','bark');
      window.mechanicsTrace2274?.('decision',{id:e.key,ap:c.enemyAP,action:'retreat',cost:moveStepCost2274(e)});
      queueNpcStep(e,escapeStep,.42,moveStepCost2274(e));
      window.castMotion?.shelter(e,c.action);
      audio.play('bootStep');return;
    }
  }
  // Smart enemy targeting: if an active companion is closer (or aggressive) and within reach/LOS, enemies can attack them!
  if(wantsPartner&&c.attacks<6){
    const compLos=window.traceChannel(e,cpTarget,w?.capacity?'shot':'interact');
    const compHex=cellRangeToTarget2274(e,cpTarget);
    const cpBurst=w?npcCanBurst(wId,w,compHex,cpTarget):false;
    const choice=npcChoice2274(e,cpTarget,c.enemyAP,cpBurst),cpCost=choice?.cost??Infinity;
    if(choice&&!compLos&&!riskyLane2274(e,cpTarget,w,cpBurst,team)&&((w&&compHex<=w.range&&c.enemyAP>=cpCost)||(!w&&compHex<=1&&c.enemyAP>=3))){
      c.attacks++;c.enemyAP-=cpCost;
      e.dir=toward(cpTarget.x-e.x,cpTarget.y-e.y);syncNpcVisual(e);
      if(w?.capacity)team?.volley(e,wId);
      const cpShots=cpBurst?npcBurstRounds2274(w,e.rounds):1;
      if(!team&&w?.chargeCapacity)dischargeMelee18(w,e);
      if(!team&&w?.capacity&&wId!=='rocketLauncher')e.rounds=Math.max(0,(e.rounds??0)-cpShots);
      const shot=team?.consume(e,w,cpBurst)||{shots:cpShots,burst:cpBurst,ammoType:e.fieldAmmo||e.ammoType||w?.ammo?.[0]};
      const res=Rules.npcAttack(e,(cpTarget.ac??10)+(cpTarget.guard||0),cpTarget,Math.random,{...shot,part:choice.part});
      if(wId==='rocketLauncher'){
        if(!team)e.rounds=Math.max(0,(e.rounds??1)-1);
        if(res.fumble){update(resolveFailure2274(shot,e,cpTarget,res,wId));nextAction('wait',.64);return;}
        rocketWarm(cpTarget);
        nextAction('wait',.64,{attacker:e,weapon:wId,wind:0});
        rocketFire(c.action,e,cpTarget,res,shot?.ammoType||e.fieldAmmo||w.ammo[0]);
        return;
      }
      if(res.fumble){update(resolveFailure2274(shot,e,cpTarget,res,wId));nextAction('wait',.64);return;}
      landStrays2274(shot,e,res);
      audio.play(w?weaponSfx2274(wId).fire:(e.skin==='Radscorpion'?'sting':'punch'));
      if(res.hit){
        cpTarget.hp=Math.max(0,cpTarget.hp-res.damage);cpTarget.hitT=.28;
        applyWound2274({},e,cpTarget,res,wId);
        spawnFloat16(cpTarget,'−'+res.damage,'enemy');
        if(cpTarget.hp<=0){
          cpTarget.downed=true;
          spawnFloat16(cpTarget,'DOWNED!','fumble');
          update(e.name+' knocks '+cpTarget.name+' down (−'+res.damage+')! Revive them with a Stimpak or Doctor skill.');
        }else{
          update(e.name+' hits '+cpTarget.name+' for '+res.damage+' damage ('+cpTarget.hp+'/'+cpTarget.maxHP+' HP).');
        }
      }else{
        spawnFloat16(cpTarget,'MISS','miss');
        update(e.name+' attacks '+cpTarget.name+' and misses.');
      }
      nextAction('wait',.64);
      window.actorTakes?.exchange?.(c.action,e,cpTarget,wId,res);
      return;
    }
  }
  // Ranged & melee armed NPCs attack using weapon-specific AP costs & expanded burst weapons!
  const wantsBurst=w?npcCanBurst(wId,w,hexDist,player):false;
  if(!visible)return searchLastSeen2274(e);
  const choice=npcChoice2274(e,player,c.enemyAP,wantsBurst);
  const wCost=choice?.cost??Infinity;
  if(w&&!losBlocked&&hexDist<=w.range&&c.enemyAP>=wCost&&c.attacks<6){
    if(riskyLane2274(e,player,w,wantsBurst,team)){
      team?.hold();return advanceEnemyQueue();
    }
    c.attacks++;c.enemyAP-=wCost;
    const rocket=wId==='rocketLauncher';
    const burstRounds=wantsBurst?npcBurstRounds2274(w,e.rounds):1;
    if(!team&&w.chargeCapacity)dischargeMelee18(w,e);
    if(!team&&w.capacity&&!rocket)e.rounds=Math.max(0,(e.rounds??0)-burstRounds);
    const shot=rocket?{shots:1,ammoType:e.fieldAmmo||e.ammoType||w.ammo[0]}:(team?.consume(e,w,wantsBurst)||{shots:burstRounds,burst:wantsBurst,ammoType:e.fieldAmmo||e.ammoType||w.ammo?.[0]});
    const pending=Rules.npcAttack(e,state.ac+c.guard,state,Math.random,{...shot,part:choice.part});
    if(!w.capacity){
      const look=player.dir>0?1+player.row:4-player.row;
      const reaction=counterReaction(pending.hit,look,toward(e.x-player.x,e.y-player.y));
      e.attackPose=cityCast.has(e.skin)?'punch':isSpearWeapon2274(wId)?'spear/Thrust:3':(art.strikes?.[e.skin]?113:0);
      nextAction('npcPunch',.9,{attacker:e,weapon:wId,wind:.30,contact:false,pending,reaction});return;
    }
    const look=player.dir>0?1+player.row:4-player.row;
    const incoming=toward(e.x-player.x,e.y-player.y);
    const reaction=counterReaction(pending.hit,look,incoming);
    const fam=typeof maleMotion==='object'?maleMotion.family(wId):'pistol';
    const has3D=typeof humanFrames==='object'&&!!humanFrames[e.skin];
    e.attackPose=cityCast.has(e.skin)?'shoot':has3D?(fam==='smg10'?'smg10/Fire:1':fam==='huntingRifle'?'huntingRifle/Fire:1':'pistol/High:3'):0;
    const eHold=energyShotLife2274(wId);
    const shootSpan=eHold?Math.max(.88,.32+eHold+.38):.88;
    window.fieldMotion?.preparePlayer?.(wId);
    nextAction('npcShoot',shootSpan,{attacker:e,weapon:wId,shots:shot.shots,part:choice.part,burst:wantsBurst,wind:.32,energyHold:eHold,contact:false,pending,reaction,
      ...(rocket?{reserveRocket:true,rocketAmmo:shot.ammoType}:{})});
    return;
  }
  // Melee unarmed NPCs (and multi-zone Radscorpions) strike if within reach (up to full AP pool!)
  if(!w&&choice&&isInMeleeReach(e)&&c.enemyAP>=wCost&&c.attacks<6){
    c.attacks++;c.enemyAP-=wCost;
    const pending=Rules.npcAttack(e,state.ac+c.guard,state,Math.random,{part:choice.part});
    const look=player.dir>0?1+player.row:4-player.row;
    const incoming=toward(e.x-player.x,e.y-player.y);
    const reaction=counterReaction(pending.hit,look,incoming);
    const isRad=e.skin==='Radscorpion';
    e.attackPose=isRad?1:cityCast.has(e.skin)?'punch':(art.strikes?.[e.skin]?113:0);
    nextAction('npcPunch',.76,{attacker:e,wind:.26,contact:false,pending,reaction,radSting:isRad&&Math.random()<.35});
    audio.play(isRad?'sting':'punch');return;
  }
  // Once in range with insufficient AP left, keep the covered position (unused AP carries over as enemy AC!).
  if(team&&w?.capacity&&!losBlocked&&hexDist<=w.range)return advanceEnemyQueue();
  // Otherwise move closer along walkable hex grid
  if(e.cell&&c.enemyAP>=(moveStepCost2274(e))&&c.attacks<6){
    const path=closePath(e.cell,player.cell);
    if(path?.length&&path[0]!==player.cell&&!window.traceChannel(e,path[0],'move')&&freeGround(path[0],e)){
      e.moved=true;
      queueNpcStep(e,path[0],e.skin==='Radscorpion'?.42:.46,moveStepCost2274(e));
      audio.play(e.skin==='Radscorpion'?'scuttle':'bootStep');return;
    }
  }
  advanceEnemyQueue();
}
function enemyAction(){
  const c=state.combat;
  if(!c.enemyQueue?.length)return dispatchActor2274();
  const active=c.enemyQueue[0];
  c.activeEnemy=active;
  if(!active||active.hp<=0||active.dead)return advanceEnemyQueue();
  if(active.loseTurn||active.koUntil){active.loseTurn=false;c.enemyAP=0;return advanceEnemyQueue();}
  if(allCompanions2274().includes(active)){
    if(active.ko||active.stun||active.downed){active.stun=false;c.enemyAP=0;return advanceEnemyQueue();}
    if(active.prone){
      c.enemyAP-=standCost2274(c.enemyAP,active.perks?.includes('quickRecovery'));
      nextAction('npcStand',.52,{attacker:active});return;
    }
    if(c.enemyAP>0&&runSingleCompanionTurn2274(active)||!c.active)return;
    return advanceEnemyQueue();
  }
  if(active.isNpc)return npcEnemyAction(active);

  const f=c.foe;
  if(f.stun){f.stun=false;c.enemyAP=0;update('Radscorpion is stunned and cannot act.')}
  if(f.prone){
    c.enemyAP-=standCost2274(c.enemyAP);
    nextAction('stand',window.impactMotion.riseTime(f,.30));
    audio.play('foeStand');
    update('Radscorpion struggles back to its feet.');
    return;
  }
  if(!f.cell.near.includes(player.cell)||window.traceWall(f,player)){
    const path=closePath(f.cell,player.cell);
    const stepCost=moveStepCost2274(f);
    if(c.enemyAP>=stepCost&&path?.length){
      nextAction('scuttle',combatStepSpan(f.cell,path[0],.42),{from:f.cell,to:path[0],stepCost});
      audio.play('scuttle');return;
    }
  }else if(f.hp<=8&&(f.tail||f.claws||f.slow||f.blind)&&!f.retreated&&c.enemyAP>=moveStepCost2274(f)&&c.attacks>0){
    const away=pushCell16(player.cell,f.cell,1);
    if(away.moved){
      f.retreated=true;
      nextAction('scuttle',combatStepSpan(f.cell,away.cell,.42),{from:f.cell,to:away.cell,stepCost:moveStepCost2274(f)});
      audio.play('scuttle');spawnFloat16(f,'RETREAT','bark');update('Radscorpion skitters back defensively.');return;
    }
  }else if(c.enemyAP>=3&&c.attacks<2){
    let kind=(c.attacks===0)===(c.round%2===0)&&c.enemyAP>=4?'sting':'claw';
    if(f.tail&&!f.claws)kind='claw';
    else if(f.claws&&!f.tail&&c.enemyAP>=4)kind='sting';
    c.attacks++;c.enemyAP-=kind==='claw'?3:4;
    const pending=rollCounter(kind),wind=kind==='claw'?.16:.25;
    const look=player.dir>0?1+player.row:4-player.row;
    const reaction=counterReaction(pending.hit,look,strikeView(f));
    window.castMotion?.anticipate(kind);
    nextAction(kind,wind+.46,{attacker:f,wind,contact:false,pending,reaction});
    audio.play(kind);return;
  }
  advanceEnemyQueue();
}
// Choose the defensive pose in advance, but commit health and sound at contact.
function rollCounter(kind){
  const c=state.combat,f=c.foe;
  return Rules.counter(kind,state.ac+c.guard,kind==='claw'?f.claws:f.tail,Math.random,f.blind,state);
}
function weaponStrike(mode,part,profile,rng=Math.random,target=activeTarget()){
  return Rules.strike(mode,part,profile,rng,target);
}
function isLitByFlare2274(pt,s=state){
  if(!pt||!Array.isArray(s?.flares)||!s.flares.length)return false;
  const nowMin=s.clockMin??0,z=window.ACTIVE_ZONE_ID;
  for(const fl of s.flares){
    if(fl.zoneId===z&&(fl.untilTick!=null?fl.untilTick>gameTicks2274(s):fl.until>nowMin)&&localRange(fl,pt)<=8&&!window.traceChannel(fl,pt,'sight'))return true;
  }
  return false;
}
function tickFlares2274(minutes=0,s=state){
  if(!Array.isArray(s?.flares)||!s.flares.length)return;
  const nowMin=s.clockMin??0;
  s.flares=s.flares.filter(fl=>fl.untilTick!=null?fl.untilTick>gameTicks2274(s):fl.until>nowMin);
}
window.isLitByFlare2274=isLitByFlare2274;
window.tickFlares2274=tickFlares2274;
// Only the weapon in hand moves. A corpse must not grant it again.
function recoverActor2274(event,s){
  const actor=event.owner.startsWith('@party/')?partyOwner2274(event.owner.slice(7),s):combatActor2274(event.owner),own=actor===player;
  const body=own?s:actor;
  if(!body||body.dead||body.hp<=0||body.koUntil!==event.due)return;
  delete body.koUntil;
  if(own){s.playerStun=0;s.playerKO=false;s.playerProne=!!s.combat.active;}
  else{body.ko=0;body.stun=false;body.prone=!!s.combat.active;}
  if(!own&&body.zoneId&&body.zoneId!==window.ACTIVE_ZONE_ID)return;
  spawnFloat16(actor,'RECOVERED','bark');
  update((own?'You regain':(actor.name||'The creature')+' regains')+' consciousness.');
  if(!own&&!body.prone)window.impactMotion?.recover?.(actor);
}
function injuryStatus2274(target,mask){
  const own=target===player,body=own?state:target,F=injuryFlags2274;
  const id=combatId2274(target),notes=[];
  if((mask&F.ko)||body.hp<=0){
    if(id&&state.events2274)state.events2274=state.events2274.filter(e=>e.kind!=='recover'||e.owner!==id);
    delete body.koUntil;
  }
  if(body.hp<=0)return '';
  const arms=F.leftArm|F.rightArm,legs=F.leftLeg|F.rightLeg;
  for(const key of ['eye','leftArm','rightArm','leftLeg','rightLeg']){
    if(!(mask&F[key]))continue;
    if(own&&(F[key]&legs)&&state.story?.reclamation_clamp==='leg'){notes.push('clamp absorbs the blow');continue;}
    if(!crippleLimb2274(key,body))continue;
    const family=criticalFamily2274(target);
    const site=key==='eye'?'eyes':family===6?({leftArm:'tail',rightArm:'claw',leftLeg:'forelegs',rightLeg:'hindlegs'})[key]:key;
    const label=aimSites2274(target).find(([k])=>k===site)?.[3]||site;
    notes.push(label.toLowerCase()+' injured');
    if(!own){
      if(key==='eye')body.blind=true;
      if(F[key]&arms)body.arms=true;
      if(F[key]&legs)body.slow=true;
      if(family===6&&key==='leftArm')body.tail=true;
      if(family===6&&key==='rightArm')body.claws=true;
    }
  }
  if(mask&(F.ko|F.down)){
    if(own)state.playerProne=true;
    else{body.prone=true;body.downDir??=body.dir??2;}
    if((mask&F.ko)&&id){
      const delay=10*(35-3*Math.max(1,Math.min(10,actorStat2274(target,'endurance'))));
      schedule2274('recover',id,delay);
      body.koUntil=gameTicks2274()+delay;
      if(own){state.playerStun=1;state.playerKO=true;}
      else{body.ko=1;body.stun=true;}
      notes.push('knocked unconscious');
    }else notes.push('knocked down');
  }
  if(mask&F.turn){
    if(own&&state.combat.turn==='player'){state.combat.ap=0;state.combat.freeMoveAP=0;}
    else if(state.combat.activeEnemy===body)state.combat.enemyAP=0;
    else body.loseTurn=true;
    notes.push('turn lost');
  }
  if((mask&F.drop)&&!body.noDrop){
    const id=own?handAction(state):body.weapon;
    if(id&&dropCombatWeapon(target,id))notes.push('weapon dropped');
  }
  if(!notes.length)return '';
  spawnFloat16(target,notes[0].toUpperCase(),'crit');
  if(own){renderStatus16();renderSlot();}
  return ' '+notes.join(', ')+'.';
}
function noteWound2274(source,target,hit){
  if(!hit.hit)return '';
  const body=target===player?state:target;
  if(hit.damage||hit.mask){
    body.lastDamage={source:combatId2274(source),damage:hit.damage,flags:hit.mask||0,tick:gameTicks2274()};
    const c=state.combat,key=combatId2274(target);
    if(key&&c.active)(c.damageBy??={})[key]=body.lastDamage.source;
  }
  let text=hit.save===true?' Resisted the additional injury.':'';
  if(hit.mask||body.hp<=0)text+=injuryStatus2274(target,hit.mask||0);
  return text;
}
function recordKill2274(t,source){
  if(!t||t.hp>0||t.killRecorded||t===player||allCompanions2274().includes(t))return;
  t.killRecorded=true;
  if(source!==player&&!allCompanions2274().includes(source))return;
  const family=criticalFamily2274(t);
  const stats=state.killCounts??={};
  stats[family]=(stats[family]||0)+1;
}
function applyWound2274(a,source,target,hit,id){
  const body=target===player?state:target;
  const text=noteWound2274(source,target,hit);
  if(source===player&&a.target===target&&allCompanions2274().includes(target))partyIncident2274(target,source,true);
  if(!hit.hit)return '';
  if(body.hp<=0){recordKill2274(target,source);return text;}
  const w=goods[id]?.weapon;
  if(!a.mode?.throwing&&(!w||!w.capacity)&&hit.damage>0)
    rocketPush(target,rocketCell(source),hit.damage,a,new Set(),w,false);
  if(hit.mask&3&&target!==player)window.impactMotion.begin(a,target,source,null);
  return text;
}
// Secondary contacts take one damage roll per delivered round. They never
// make a second accuracy/critical roll or debit a magazine.
function secondaryDamage2274(source,target,id,ammoType,count=1,rng=Math.random){
  const body=target===player?state:target,w=goods[id]?.weapon;
  const defense=defenseForType2274(body,w?.energy||'normal',body.dt??0,body.dr??0);
  let total=0;
  for(let i=0;i<count;i++){
    const min=w?.min??1,max=w?.max??3,raw=min+Math.floor(rng()*(max-min+1));
    total+=source===player?applyAmmoAndTraitsDamage21({id:w?.capacity?'pistol':'spear',weapon:id,ammoType,
      energy:w?.energy,penetrating:w?.perk==='Penetrate',_flatBonusApplied:i>0},raw,defense.dt,false,state.profile,body):
      Rules.normalDamage(raw,defense,{ammo:AMMO21[ammoType],penetrating:w?.perk==='Penetrate',
        difficulty:combatSettings2274(source).damage});
  }
  return total;
}
function secondaryImpact2274(a,source,t,damage,label){
  const body=t===player?state:t;
  if(body.hp<=0||body.dead||body.invulnerable)return;
  const ally=allCompanions2274().includes(t),mine=source===player||allCompanions2274().includes(source);
  if(ally)partyIncident2274(t,source,false);
  if(mine&&t!==player&&!ally)engageTarget(t);
  const before=body.hp;
  body.hp=Math.max(0,body.hp-damage);
  const hit={hit:true,damage};
  noteWound2274(source,t,hit);
  spawnFloat16(t,label+(damage?' −'+damage:' BLOCK'),'enemy');
  if(t.isNpc&&t.hp>0)roadImpact.flash(t,source);
  if(source!==t)witnessImpact([t],source,true);
  if(body.hp>0||t===player)return;
  if(ally){t.downed=true;spawnFloat16(t,'DOWNED!','fumble');return;}
  recordKill2274(t,source);
  if(t.isFoe){
    t.fallT=0;t.engaged=false;
    if(mine&&!state.foeXP){state.foeXP=true;awardXP21(110,'defeating the radscorpion');}
  }else if(t.isNpc&&!t.dead){
    Object.assign(t,{dead:true,hostile:false,fallT:0,attackPose:null});
    roadImpact.settle(t,source);
    window.fieldMotion?.finish?.(t,{...a,result:hit},before,'defeat');
    if(mine)playerKillConsequences(t,source===player?'':source.name);
    else{t.xpGiven=true;syncNpcVisual(t);}
  }
}
function resolveFailure2274(a,source,original,hit,id){
  if(!hit.failureMask||hit.failureApplied)return '';
  hit.failureApplied=true;
  const own=source===player,F=injuryFlags2274,mask=hit.failureMask,w=goods[id]?.weapon;
  const ally=allCompanions2274().includes(source);
  const mag=own?(a.mag||id&&weaponState(id)):ally?companionWeaponState2274(source,id):source;
  let line=(own?'You fumble':(source.name||'The creature')+' fumbles')+'.';
  audio.play('fumble');
  if((mask&F.ammo)&&mag){
    hit.lostAmmo=mag.rounds||0;mag.rounds=0;
    window.mechanicsTrace2274?.('lostAmmo',{actor:combatId2274(source),id,count:hit.lostAmmo,reason:'failure'});
    line+=' Lost '+hit.lostAmmo+' rounds.';
  }
  if(mask&F.dud)line+=' A dud.';
  if((mask&F.explode)&&w?.aoe&&!w.cone){
    line+=areaAttack2274(a,source,rocketCell(source),id,null,a.mode?.ammoType||mag?.ammoType);
  }else if(mask&(F.hitSelf|F.explode|F.random)){
    const range=w?.range??1;
    const available=(mask&F.random)?rocketPeople().filter(t=>t!==source&&t!==original&&
      localRange(source,t)<=range&&!window.traceChannel(source,t,w?.capacity?'shot':'interact')):[source];
    const victim=available.length===1?available[0]:available.length?available[Math.floor(Math.random()*available.length)]:null;
    if(victim){
      if(a.mode?.throwing&&w?.aoe&&!w.cone&&(mask&F.random)){
        line+=areaAttack2274(a,source,rocketCell(victim),id,victim,a.mode?.ammoType||mag?.ammoType);
      }else{
        const count=(mask&F.explode)?1:a.mode?.shots||a.shots||1;
        const damage=secondaryDamage2274(source,victim,id,a.mode?.ammoType||mag?.ammoType||mag?.fieldAmmo,count);
        secondaryImpact2274(a,source,victim,damage,victim===source?'BACKFIRE':'STRAY');
        line+=' '+(victim===player?'You take':(victim.name||'The creature')+' takes')+' '+damage+' damage.';
      }
    }
  }
  if((mask&(F.destroy|F.explode))||((mask&F.dud)&&a.mode?.throwing)){
    if(dropCombatWeapon(source,id,true))line+=' '+goods[id].name+' destroyed.';
  }else if(a.mode?.throwing&&(mask&(F.random|F.hitSelf|F.turn))&&!(mask&F.drop)&&!a.thrown&&own&&state.bag[id]>0){
    takeCopies2274(state,id,1,state.active);
    a.thrown=true;
  }
  line+=injuryStatus2274(source,mask);
  if((mask&F.down)&&own){
    const standAp=typeof standCost2274==='function'?standCost2274(state.combat.ap,hasPerk2274('quickRecovery')):2;
    if(state.combat.ap>=standAp&&standAp>0&&!state.playerKO&&!(mask&F.turn)){
      state.combat.ap-=standAp;state.playerProne=false;
      line+=' You scramble back up (−'+standAp+' AP).';
    }else{
      state.combat.ap=0;state.combat.freeMoveAP=0;
    }
  }
  if(own)renderSlot();
  return line;
}
function dropCombatWeapon(actor,id,destroy=false){
  const own=actor===player,origin=own?player.cell:activeNearest(actor.x,actor.y);
  if(!origin||!goods[id]?.weapon)return;
  const spot=origin.near.find(p=>freeGround(p,actor)&&!window.traceChannel(actor,p,'move'))||origin;
  let loads=[];
  if(own){
    if(!state.bag[id]||handAction(state)!==id)return;
    loads=takeCopies2274(state,id,1,state.active);
    if(!loads)return;
  }else{
    if(actor.weapon!==id)return;
    if(allCompanions2274().includes(actor)){
      ensureCompanionInventory2274(actor);
      loads=takeCopies2274(actor,id,1);
      if(!loads)return;
      actor.weapon=null;actor.disarmed=true;
    }else{
    if(magazineCapacity18(goods[id].weapon))loads=[{...emptyLoad2274(id),rounds:actor.rounds??0,
      ammoType:actor.fieldAmmo||actor.ammoType||goods[id].weapon.ammo[0],attachment:!!actor.attachment}];
    actor.disarmed=true;actor.weapon=null;actor.rounds=0;actor.attachment=false;actor._roundsFor=null;
    if(actor.loot?.[id]&&!--actor.loot[id])delete actor.loot[id];
    }
  }
  if(destroy){
    const count=loads.reduce((n,v)=>n+(v.rounds||0),0);
    window.mechanicsTrace2274?.('lostAmmo',{actor:combatId2274(actor),id,count,reason:'destroyed'});
    spawnFloat16(actor,'DESTROYED!','fumble');renderSlot();return true;
  }
  (state.drops??=[]).push({id,qty:1,loads,owner:combatId2274(actor),zoneId:ACTIVE_ZONE_ID,x:spot.x,y:spot.y,cellIdx:activeGrid().indexOf(spot)});
  audio.play('fumble');spawnFloat16(actor,'DROPPED!','fumble');
  renderDrops21();renderSlot();return true;
}
function humanDeathSfx2274(death,a,hit){
  const clip=death?.clip;
  if(clip==='Explode'||hit?.damageType==='explosive')return 'deathExplode';
  if(clip==='Ripped'||a?.mode?.burst||(a?.kind==='npcShoot'&&(a.weapon==='smg10'||a.weapon==='combatShotgun')&&((hit?.hits??1)>=2||a.weapon==='smg10')))return 'deathBurst';
  if(clip==='Chunk')return 'deathChunk';
  if(clip==='Chest')return 'deathHole';
  if(clip==='Forward')return 'deathForward';
  if(typeof hasTrait21==='function'&&hasTrait21('bloodyMess')&&hit?.critical)return 'deathChunk';
  return 'defeat';
}
function playerKillConsequences(f,helper=''){
  let extra='';
  if(f.id==='haldenBos'||f.id==='haleEnclave'){
    extra+=' The power armor’s servo-locks fuse solid on power-down — the suit cannot be stripped.';
    if(f.id==='haleEnclave'&&state.story&&!state.story.haleOutcome)state.story.haleOutcome='killed';
  }
  if(f.id==='dornBounty'&&state.story&&!state.story.dornResolved)state.story.dornResolved='duel';
  if(f.zoneId==='vcOverflowCistern'&&f.skin==='Radscorpion'&&state.story){
    const anyLeft=['cisternScorp1','cisternScorp2','cisternScorp3'].some(sid=>!isNpcDead(sid,'vcOverflowCistern'));
    if(!anyLeft)state.story.cisternCleared=true;
  }
  defeatReward(f,helper);
  syncSharedPersona2274(f);
  syncNpcVisual(f);
  return extra;
}
// Throwing uses the same lattice and solid-shot channel as a gun. A
// grenade scatters from the aim hex, a missed spear travels beyond it.
function throwLanding2274(source,target,mode,hit,people,nearest,wall,rng=Math.random){
  const start=source.cell||source,aim=target.cell||target;
  if(hit?.fumble)return start;
  let cell=start;
  const range=rayLength2274(...rayOffset2274(start,aim));
  const advance=(origin,path,stopOnActor)=>{
    for(const point of path){
      const next=nearest(point.x,point.y);
      if(!next||localRange(next,point)>0||wall(origin,next))return false;
      cell=next;
      if(stopOnActor&&people.some(t=>t!==source&&t!==target&&!t.shootThrough&&!t.dead&&localRange(t,cell)===0))return false;
    }
    return true;
  };
  if(!advance(start,rayCells2274(start,aim,range),false)||hit?.hit)return cell;
  if(mode.aoe){
    const n=1+Math.floor(rng()*Math.max(1,Math.floor(range/2)));
    const [x,z]=direction2274[Math.floor(rng()*6)];
    advance(cell,rayCells2274(cell,rayHex2274(cell,x,z),n),true);
  }else{
    advance(cell,rayCells2274(start,aim,mode.maxRange).slice(range),true);
  }
  return cell;
}
function previewLanding2274(mode,target,hit){
  return throwLanding2274(player,target,mode,hit,rocketPeople(),activeNearest,
    (p,q)=>window.traceChannel(p,q,'shot')||window.traceChannel(p,q,'damage'));
}
function landThrow2274(a,hit){
  if(a.thrown)return a.thrown;
  const mode=a.mode,id=mode.weapon,w=goods[id].weapon;
  if(!takeCopies2274(state,id,1,a.slot??state.active))return null;
  const point=a.landing||a.target;
  let cell=point?.near?point:activeNearest(point.x,point.y);
  if(!cell||a.wall||window.traceChannel(player,cell,'shot')){
    cell=throwLanding2274(player,a.target,mode,{hit:true},[],activeNearest,
      (p,q)=>window.traceChannel(p,q,'shot')||window.traceChannel(p,q,'damage'));
  }
  a.thrown=cell;
  if(id==='flare'){
    (state.flares??=[]).push({zoneId:window.ACTIVE_ZONE_ID,x:cell.x,y:cell.y,
      until:(state.clockMin??360)+120,untilTick:gameTicks2274()+72000});
    spawnFloat16(cell,'FLARE LIT','heal');
  }else if(w.recoverable){
    (state.drops??=[]).push({id,qty:1,zoneId:window.ACTIVE_ZONE_ID,x:cell.x,y:cell.y,cellIdx:activeGrid().indexOf(cell)});
    renderDrops21();
    if(!hit.hit&&!hit.blocked){
      const t=rocketPeople().find(t=>t!==player&&t!==a.target&&!t.shootThrough&&localRange(t,cell)===0);
      if(t)secondaryImpact2274(a,player,t,secondaryDamage2274(player,t,id,null),'STRAY');
    }
  }
  renderSlot();return cell;
}
function areaAttack2274(a,source,cell,id,direct=null,ammoType=null){
  if(!cell||a.areaResolved)return '';
  a.areaResolved=true;
  const w=goods[id].weapon,fire=w.energy==='fire',r=w.aoe||0;
  if(!r)return '';
  const c=state.combat;
  const flash={x:cell.x,y:cell.y,r:r*HEX_DX,t:0,span:.52,fire};
  (c.blasts??=[]).push(flash);
  if(w.energy==='explode')window.fieldMotion?.area?.(flash);
  audio.play('explosion');
  const people=rocketPeople();
  const victims=rocketVictims(cell,direct,source,people,r);
  const reserved=new Set(victims.map(rocketCell));
  const bodies=victims.filter(t=>t!==direct).map(t=>({t,damage:secondaryDamage2274(source,t,id,ammoType)}));
  // Start every ray from the same cell, even if backwash moves the thrower.
  const origin=rocketCell(source);
  for(const {t,damage} of bodies)secondaryImpact2274(a,source,t,damage,fire?'BURN':'BLAST');
  if(w.energy==='explode'||w.energy==='explosive'){
    for(const {t,damage} of bodies){
      if(damage>0&&(t===player?state:t).hp>0)rocketPush(t,localRange(t,cell)?cell:origin,damage,a,reserved);
    }
    if(direct&&direct!==source&&direct.hp>0)rocketPush(direct,origin,a.result?.damage||0,a,reserved);
  }
  return bodies.length?' Blast catches '+bodies.map(({t,damage})=>(t===player?'you':t.name||'creature')+' (−'+damage+')').join(', ')+'.':'';
}
function makeImpact(a){
  if(a.mark&&!a.contact)return roadsideImpact(a);
  if(a.contact)return;
  const owner=state,c=state.combat,mine=unarmed(a.kind)||a.kind==='pistol';
  const f=mine?(a.target||activeTarget()||c.foe):c.foe;
  // Keep a committed wall shot blocked even if the target steps out.
  // Recheck at contact as well, before crits, aggro, splash or status rolls.
  const source=mine?player:a.attacker||f;
  if(mine&&a.committed&&!a.mode?.throwing&&(f.dead||f.hp<=0||a.aimCell&&f.cell!==a.aimCell)){
    if(a.kind==='pistol')a.mag.rounds=Math.max(0,a.mag.rounds-a.mode.shots);
    else if(a.mode.thrust)dischargeMelee18(goods[a.mode.weapon].weapon,a.mag);
    a.contact=true;a.result={hit:false,damage:0};renderSlot();return;
  }
  if(!mine&&a.attacker?.isWild&&window.mapperSession?.sides&&
     !mapperSession.sides.legal(source,player,null)){
    a.contact=true;a.result={hit:false,damage:0,blocked:true};return;
  }
  const melee=mine?!a.mode?.throwing&&(unarmed(a.kind)||a.mode?.thrust):a.kind!=='npcShoot';
  const wall=a.wall||window.traceChannel(source,mine?f:player,melee?'interact':'shot');
  if(wall){
    a.wall=wall;a.contact=true;a.reaction=null;
    a.result={hit:false,critical:false,blocked:true,hits:0,damage:0};
    const id=a.mode?.weapon||a.weapon;
    if(a.kind==='pistol'||a.kind==='npcShoot'){
      if(mine)(a.mag||weaponState(id)).rounds-=a.mode.shots;
      const sfx=weaponSfx2274(id);
      audio.play(a.mode?.burst&&sfx.burst&&audio.bank?.clips.has(sfx.burst)?sfx.burst:sfx.fire);
      a.burstClipPlayed=true;a.fired=1;
    }else if(mine&&a.mode?.throwing){
      const cell=landThrow2274(a,a.result);
      if(a.mode.aoe)areaAttack2274(a,player,cell,id);
    }
    if(id==='pulsePistol')yk32Impact(owner,wall);
    else if(!a.areaResolved)audio.play('armorClang');
    spawnFloat16({...wall,feet:wall.y+armorSize*.29},'BLOCKED','bark');
    update(wall.name+' stops the attack.');
    witnessImpact([wall],source,!!id,mine?f:null);
    renderSlot();return;
  }
  if(mine&&a.mode?.thrust&&goods[a.mode.weapon]?.weapon?.chargeCapacity){
    // Debit exactly once at contact, including a miss. Blocked reach was
    // rejected above and a cancelled animation never reaches this point.
    if(!dischargeMelee18(goods[a.mode.weapon].weapon,a.mag||weaponState(a.mode.weapon))){
      a.contact=true;a.result={hit:false,damage:0};return;
    }
  }
  if(mine&&f.roadDog)window.fieldMotion?.approach(a,f);
  if(mine&&state.sneak)stopSneak2274();
  if(mine){
    const id=combatId2274(f);
    if(id&&!(c.victims??=[]).includes(id))c.victims.push(id);
    engageTarget(f);
  }
  const hit=a.pending||(mine?weaponStrike(a.mode,a.part,state.profile,Math.random,f):rollCounter(a.kind));
  if(mine&&a.mode?.throwing&&!hit.fumble){
    if(f.dead||f.hp<=0||a.aimCell&&a.aimCell!==f.cell)Object.assign(hit,{hit:false,damage:0,mask:0,critical:false});
    landThrow2274(a,hit);
  }
  a.contact=true;a.result=hit;
  const target=mine?f:player;
  const hp=mine?f:state;
  const victims=mine?[f]:[];
  const previousHP=hp.hp;
  hp.hp=Math.max(0,hp.hp-hit.damage);
  if(!mine&&previousHP>0&&hp.hp===0){
    maleMotion.lethal(a,previousHP);
    window.fieldMotion?.struck?.(a,previousHP);
  }
  if(mine&&f.isDog&&!f.roadDog)yardDog.react(hit.hit);
  const effect=hit.effect||'';
  if(mine&&f.isNpc&&!f.isDog&&hit.hit&&f.hp>0)roadImpact.flash(f,player);

  const failedRocket=hit.fumble&&(a.mode?.weapon||a.weapon)==='rocketLauncher';
  if(failedRocket){
    if(mine)(a.mag||weaponState(a.mode.weapon)).rounds-=a.mode.shots;
  }else if(a.kind==='pistol'){
    (a.mag||weaponState(a.mode.weapon)).rounds-=a.mode.shots;
    const sfx=weaponSfx2274(a.mode.weapon);
    const useBurstWav=!!(a.mode.burst&&sfx.burst&&audio.bank?.clips.has(sfx.burst));
    audio.play(useBurstWav?sfx.burst:sfx.fire);
    a.burstClipPlayed=useBurstWav;
    a.fired=1;
    if(a.mode.weapon==='pulsePistol'&&hit.hit)yk32Impact(owner);
    else if(hit.hit){
      if(hit.damage===0){
        setTimeout(()=>{if(state===owner&&audio.enabled)audio.play('armorClang')},36);
      }else if(f.hp>0&&(f.isNpc||sfx.energy||!(audio.bank?.clips.has(sfx.fire)&&audio.bank?.clips.has('foeHit')))){
        setTimeout(()=>{if(state===owner&&audio.enabled)audio.play(hit.critical&&!sfx.energy?'critical':sfx.hit,'pistol')},42);
      }
    }
  }else if(a.kind==='npcShoot'){
    const sfx=weaponSfx2274(a.weapon);
    const useBurstWav=!!(hit.split&&!hit.continuous&&sfx.burst&&audio.bank?.clips.has(sfx.burst));
    audio.play(useBurstWav?sfx.burst:sfx.fire);
    if(a.weapon==='pulsePistol'&&hit.hit)yk32Impact(owner);
    else if(hit.hit){
      if(hit.damage===0){
        setTimeout(()=>{if(state===owner&&audio.enabled)audio.play('armorClang')},36);
      }else{
        setTimeout(()=>{if(state===owner&&audio.enabled)audio.play(a.reaction==='hit1'?'recoil':'brace')},40);
      }
    }else if(!a.dodgeSfx){
      audio.play('dodge');
    }
  }else if(a.kind==='npcPunch'){
    const cue=!hit.hit?'dodge':hit.damage===0?'armorClang':a.reaction==='hit1'?'recoil':'brace';
    if(cue!=='dodge'||!a.dodgeSfx)audio.play(cue,'punch');
  }else{
    const isSpear=isSpearWeapon2274(a.mode?.weapon);
    const isScorpTgt=!!(f?.isFoe||f?.skin==='Radscorpion');
    const isHumanTgt=!!(f?.isNpc&&!f.isDog&&!f.isRat&&!f.isWild&&f.skin!=='Radscorpion');
    const cue=mine?(!hit.hit?(isHumanTgt?'dodge':isScorpTgt?'miss':null):isSpear?'spearHit':hit.critical?'critical':'impact'):
      !hit.hit?'dodge':a.reaction==='hit1'?'recoil':'brace';
    if(cue&&(cue!=='dodge'||!a.dodgeSfx)&&(cue!=='miss'||!a.foeDodgeSfx)){const skipSynthMiss=cue==='miss'&&!audio.bank?.clips.has('miss')&&!!audio.bank?.clips.has(a.kind);if(!skipSynthMiss)audio.play(cue,a.kind);}
  }

  let extra='';
  if(a.thrown&&a.mode.aoe){
    if(!hit.hit)extra+=' The throw scatters.';
    extra+=areaAttack2274(a,source,a.thrown,a.mode.weapon,hit.hit?f:null);
  }
  if(mine&&hit.silentDeath){spawnFloat16(f,'SILENT DEATH!','crit');extra+=' Silent Death strike from behind (2× damage)!';}
  if(mine&&hit.instantDeath){spawnFloat16(f,'INSTANT KILL!','crit');extra+=' Instant death! The shot tears straight through vital organs!';}
  if(a.mode?.burst&&hit.hits)extra+=' '+hit.hits+'/'+a.mode.shots+' hit.';
  extra+=landStrays2274(a,source,hit);
  if(hit.hit){
    extra+=applyWound2274(a,source,target,hit,a.mode?.weapon||a.weapon);
    if(!mine){
      if(!hit.damage){audio.play('armorClang');extra+=' Your armor absorbs the blow.';}
      else if(a.kind==='claw'||a.kind==='sting'||a.radSting){
        if(typeof playExtra32==='function')playExtra32((a.kind==='sting'||a.radSting)?'stingHit':'clawHit');
        if((a.kind==='sting'||a.radSting)&&applyPoison16(hit.critical?4:2))extra+=' You feel poison coursing through your veins.';
      }
    }
  }else if(hit.fumble)extra+=resolveFailure2274(a,source,mine?f:player,hit,a.mode?.weapon||a.weapon);
  if(mine&&!f.isDog&&!f.isRat&&!f.isWild&&hit.hit&&hit.damage>0&&f.hp>0){
    const hurtDelay=15;
    setTimeout(()=>{if(state===owner&&audio.enabled)audio.play((f.isNpc&&f.skin!=='Radscorpion')?'recoil':'foeHit',hit.critical?'heavy':'normal')},hurtDelay);
  }
  if(mine&&hit.hit&&f.hp===0){
    if(allCompanions2274().includes(f)){
      f.downed=true;spawnFloat16(f,'DOWNED!','fumble');
    }else if(f.isFoe){
      f.downAtDeath31=!!f.prone;f.deathRow=f.downRow31??toward(player.x-f.x,player.y-f.y);
      f.fallT=0;f.engaged=false;
      audio.play('death');
      extra+=' Radscorpion was killed.';
      if(hasTrait21('bloodyMess'))extra+=' Chitin and ichor burst across the cracked concrete!';
      if(!state.foeXP){state.foeXP=true;awardXP21(110,'defeating the radscorpion');}
    }else if(f.isNpc&&!f.dead){
      f.dead=true;f.hostile=false;f.fallT=0;f.attackPose=null;
      const death=!f.isDog&&!f.isRat&&!f.isWild&&maleMotion.shotDeath(a,previousHP,f.skin,f.dir);
      const cue=(f.isRat||f.isDog||f.isWild)?'impact':f.skin==='Radscorpion'?'death':humanDeathSfx2274(death,a,hit);
      if(death){
        // Retain the native duration and contact heading. The existing
        // terminal key also identifies the same plate after a reload.
        f.death=f.ko>0&&window.fieldMotion?.wasStanding?.(f)
          ?Object.freeze({...death,terminalPose:death.clip}):death;
      }else{
        roadImpact.settle(f,player);
        window.fieldMotion?.finish(f,a,previousHP,cue);
      }
      audio.play(cue);
      extra+=' '+f.name+' was killed.';
      window.impactMotion.begin(a,f,player,null,true);
      extra+=playerKillConsequences(f);
    }
  }else if(mine&&hit.critical&&hit.damage>0&&hasTrait21('bloodyMess')){
    extra+=f.isNpc?' The blow tears brutally through them!':' The blow tears cleanly through its carapace!';
  }

  if(mine)window.mapperSession?.tactics?.pressure(a,f);
  witnessImpact(mine?victims:[player],source,a.kind==='pistol'||a.kind==='npcShoot'||!!a.mode?.aoe);
  if(hit.fumble)update(extra.trim());
  else if(!mine&&a.attacker?.isWild){
    const verb=window.sheetCast?.profile(a.attacker.skin)?.verb||(a.attacker.skin==='Deathclaw'?' claws':' bites');
    update(a.attacker.name+verb+(hit.hit?' for '+hit.damage+' HP.':' and misses.'));
  }else if(!mine&&a.attacker?.roadDog){
    update(a.attacker.name+(hit.hit?' bites you for '+hit.damage+' HP.':' snaps at your boots and misses.'));
  }else if(!mine&&a.kind==='npcPunch'&&window.mapperSession?.sides&&(a.weapon==='spear'||source.skin==='Radscorpion')){
    const verb=a.weapon==='spear'?' thrusts':' strikes';
    update(source.name+verb+(hit.hit?' for '+hit.damage+' HP.':' and misses.'));
  }else update(formatCombatLog16(mine,a,hit,'',extra));
  const label=hit.hit?(hit.damage?'−'+hit.damage:'BLOCK'):'MISS';
  c.notice={text:label,age:0,who:target,critical:hit.critical};
  spawnFloat16(target,label,hit.critical?'crit':!hit.hit?'miss':mine?'info':'enemy');

  if(hit.hit&&!reduced){
    const dir=facing(),h=armorSize;
    const [reach,height]=a.kind==='kick'?kickContacts[playerSkin()][strikeView(f)].slice(2):(playerSkin()==='Vault'?vaultFists18:fists)[strikeView(f)];
    const sting31=a.mode?.thrust&&a.motion?maleMotion.point(a):a.kind==='sting'?stingPoint31(c):null;
    const [aimX,aimY]=targetAimPoint(f,a.high);
    const px=sting31?sting31[0]:mine&&a.kind==='kick'?f.x+dir*(duelOffset()-.105*h):a.mode?.weapon?aimX:mine?player.x+dir*(h*reach-duelOffset()):target.x+dir*(h*.16-duelOffset());
    const py=sting31?sting31[1]:mine&&a.kind==='kick'?f.y-(f.isFoe?adultGround31*adultScale31():h*.45):a.mode?.weapon?aimY:mine?player.y-h*height:target.y-h*.36;
    for(let i=0;i<(hit.critical?15:8);i++){
      const t=i*2.4,v=70+(i*137%170);
      c.bursts.push({x:px,y:py,
        t:0,vx:Math.cos(t)*v,vy:Math.sin(t)*v-55,light:!mine||i%3===0});
    }
  }
}
function battleTick(dt,walkDt=dt){
  window.rocketFlights.tick(dt);
  const c=state.combat,f=c.foe;
  window.mapperSession?.tactics?.tick(dt);
  if(partyVolley&&(!partyShot(partyVolley.attacker)||(partyVolley.t+=dt)>=partyVolley.span))
    partyVolley=null;
  if(c.notice&&(c.notice.age+=dt)>.72)c.notice=null;
  c.bursts=c.bursts.filter(b=>(b.t+=dt)<.33);
  if(c.blasts?.length)c.blasts=c.blasts.filter(b=>(b.t+=dt)<b.span);
  for(const nt of Object.values(state.npcCombat||{})){
    if(nt.zoneId!==window.ACTIVE_ZONE_ID)continue;
    if(nt.escape&&!inBattle())moveToCover(nt,dt,walkDt);
    else if(nt.escape?.passenger){
      delete nt.escape.passenger;nt.movingPose=0;
    }
    maleMotion.dress(nt,dt);
    if(nt.hitT>0)nt.hitT=Math.max(0,nt.hitT-dt);
    const end=nt.death?.duration??window.fieldMotion?.endTime(nt)??1;
    if(nt.dead&&nt.fallT!=null&&nt.fallT<end)nt.fallT=Math.min(end,nt.fallT+dt);
  }
  window.impactMotion.tick(dt);
  rocketTick(c,dt);
  if(!c.active||player.moving)return;
  if(c.queue){beginStrike();return}
  const a=c.action;
  if(!a){if(!c.ap&&c.turn==='player')endTurn();return}
  if(a.waitedForImpact)a.extraRecovery+=dt;
  if(a.kind==='bexFire')return tickBex(a,dt);
  if(a.kind==='ratStep'||a.kind==='ratStrike')return rats.tickHelp(a,dt);
  if(a.passenger){
    const t=a.attacker;
    if(passengerInterrupted(t)||t.cell?.x!==a.from.x||t.cell?.y!==a.from.y){
      c.action=null;t.movingPose=0;syncNpcVisual(t);
      if(c.turn==='enemy')advanceEnemyQueue();
      return;
    }
    a.t+=walkDt;
    passengerClock(t).advance(a.passenger,walkDt);
    syncNpcVisual(t);
  }else if(a.motion){
    // Stop on every discharge or release even on a slow frame, then consume
    // the time left over. Only the first discharge rolls an attack.
    const desired=a.t+dt+(a.carry||0);
    const marks=a.motion.pulses?.map(v=>a.wind+v)??[a.motion.release,a.wind];
    a.t=marks.find(t=>t>a.t+1e-7&&t<=desired)??desired;
    a.carry=desired-a.t;
  }else if((a.kind==='claw'||a.kind==='sting'||a.kind==='npcShoot'||a.kind==='npcPunch')&&a.pending?.hit&&!a.contact&&
           a.pending.damage>=(a.mark?.hp??state.hp)&&a.t<a.wind&&a.t+dt>=a.wind){
    a.carry=a.t+dt-a.wind;a.t=a.wind;
  }else{
    a.t+=dt;
    if(a.carry){a.t+=a.carry;a.carry=0}
  }
  if(a.kind==='scuttle'){
    const u=Math.min(a.t/a.span,1);
    f.x=a.from.x*(1-u)+a.to.x*u;f.y=a.from.y*(1-u)+a.to.y*u;
    positionFoe();frameDuel();
  }
  if(a.kind==='npcMove'&&a.attacker&&!a.passenger){
    const u=Math.min(a.t/a.span,1),att=a.attacker;
    att.x=a.from.x*(1-u)+a.to.x*u;att.y=a.from.y*(1-u)+a.to.y*u;
    att.dir=toward(a.to.x-a.from.x,a.to.y-a.from.y);
    att.movingPose=combatWalkPose(att,a,u);
    syncNpcVisual(att);
  }
  if(f.hp<=0&&f.fallT!=null&&a.kind!=='fall')f.fallT+=dt;
  if(a.reaction==='dodge'&&!a.dodgeSfx&&a.t>=a.wind-.125&&(!a.attacker||!window.traceWall(a.attacker,player))){
    a.dodgeSfx=true;audio.play('dodge',a.kind);
  }
  if(unarmed(a.kind)&&!a.mode?.weapon&&!a.foley&&(a.kind==='kick'||a.t>=a.wind-.145)){
    a.pending??=Rules.strike(a.mode,a.part,state.profile,Math.random,a.target||activeTarget());
    a.foley=true;audio.play(a.kind);
  }
  if(isSpearWeapon2274(a.mode?.weapon)&&!a.foley&&a.t>=Math.max(0,(a.motion?.release??a.wind)-.14)){
    a.foley=true;audio.play(a.mode.throwing?'spearThrow':'spearThrust');
  }
  if(unarmed(a.kind)&&a.pending&&!a.pending.hit&&!a.foeDodgeSfx&&a.t>=a.wind-.145){
    a.foeDodgeSfx=true;
    const tgt=a.target||activeTarget();
    const missCue=(tgt?.isFoe||tgt?.skin==='Radscorpion')?'miss':(tgt?.isNpc&&!tgt.isDog&&!tgt.isRat&&!tgt.isWild?'dodge':null);
    if(missCue&&audio.bank?.clips.has(missCue))audio.play(missCue,a.kind);
  }
  if(a.kind==="kick"&&!a.contact&&a.t>=7/16)a.t=a.wind;
  if(a.wind&&!a.contact&&a.t>=a.wind){
    if(a.kind==='pistol'||a.kind==='punch')a.t=a.wind;
    if((a.kind==='pistol'&&a.mode?.weapon==='rocketLauncher')||
       (a.kind==='npcShoot'&&a.weapon==='rocketLauncher'))rocketRelease(a);
    else makeImpact(a);
  }
  if(a.mode?.burst&&a.contact&&!a.result.fumble&&!a.burstClipPlayed){
    const gap=a.mode.weapon==='smg10'?.055:.13;
    const count=Math.min(a.mode.shots,1+Math.floor((a.t-a.wind+1e-7)/gap));
    const sfx=weaponSfx2274(a.mode.weapon);
    while(count>a.fired){a.fired++;audio.play(sfx.fire)}
  }
  window.impactMotion.commit();
  if((a.passenger?!a.passenger.arrived:a.t<a.span)||rocketImpacts.has(c))return;
  // Complete the attack once. A longer reaction borrows no additional
  // frames from the weapon or turn. Consequences resume below on expiry.
  if(window.impactMotion.busy()){
    if(!a.waitedForImpact)a.extraRecovery=Math.max(0,a.t-a.span);
    if(state.hp>0)a.t=a.span;
    if(a.attacker)a.attacker.attackPose=null;
    a.waitedForImpact=true;
    return;
  }
  if(a.kind==='scuttle'){
    if(a.stepCost>c.enemyAP||!a.from.near.includes(a.to)||!freeGround(a.to,f)||window.traceChannel(a.from,a.to,'move')){
      f.cell=a.from;positionFoe();c.action=null;return advanceEnemyQueue();
    }
    c.enemyAP-=a.stepCost;f.cell=a.to;f.phase=((f.phase||0)+4)%8;positionFoe();
    if(typeof checkTrapTrigger2274==='function')checkTrapTrigger2274(f);
  }
  if(a.kind==='npcMove'&&a.attacker){
    if(a.stepCost!=null){
      const cost=a.stepCost;
      if(!passengerClear(a.attacker,a.to)||window.traceChannel(a.from,a.to,'move')||
          cost>c.enemyAP||a.attacker.dead||a.attacker.ko||a.attacker.prone){
        Object.assign(a.attacker,a.from);
        c.action=null;a.attacker.movingPose=0;syncNpcVisual(a.attacker);
        if(c.turn==='enemy')advanceEnemyQueue();
        return;
      }
      if(cost)c.enemyAP-=cost;
    }
    const att=a.attacker;att.x=a.to.x;att.y=a.to.y;att.cell=a.to;att.movingPose=0;syncNpcVisual(att);
    if(typeof checkTrapTrigger2274==='function')checkTrapTrigger2274(att);
    if(a.passenger&&(c.action!==a||!c.active||state.combat!==c))return;
  }
  if((a.kind==='npcShoot'||a.kind==='npcPunch')&&a.attacker){a.attacker.attackPose=null;}
  if(a.recovered){
    delete a.recovered.downDir;delete a.recovered.faceDown;
    return advanceEnemyQueue();
  }
  if(a.kind==='npcStand'){
    a.attacker.prone=false;delete a.attacker.downDir;delete a.attacker.faceDown;
  }
  if(a.kind==='stand'){f.prone=false;delete f.downRow31;positionFoe()}
  if(a.arrived&&state.hp<=0){
    const death=c.death;
    c.faceDown=death?death.clip==='Forward':a.reaction==='hit2';
    nextAction('down',death?.duration??.67,{t:Math.max(0,a.t-a.rocketAt-(death?0:a.span-a.rocketAt))});
    return;
  }
  if(a.arrived&&a.ally){
    c.activeEnemy=null;
    if(!hasEngagedHostile())return leaveBattle('Hostiles cleared.');
    if(c.enemyAP>0)nextAction('wait',.26);else advanceEnemyQueue();
    return;
  }
  if(a.arrived&&a.rocketFall){
    const remaining=a.rocketFall-(a.t-a.rocketAt)-(a.extraRecovery||0);
    if(remaining>1e-7){nextAction('npcFall',remaining,{target:a.target});return}
    if(!hasEngagedHostile()&&!window.mapperSession?.sides?.queue().length)
      return leaveBattle((a.target?.name||'Target')+' defeated.');
  }
  if(a.kind==='handoff'){
    c.opening=false;
    const maxAPNow = typeof effectiveMaxAP2274 === 'function' ? effectiveMaxAP2274() : Rules.maxAP;
    c.action=null;c.guard=0;c.ap=maxAPNow;c.freeMoveAP=(typeof perkRank2274==='function'?perkRank2274('bonusMove')*2:0);c.turn='player';
    if(state.hp<=0)return;
    if(state.loseTurn){state.loseTurn=false;c.ap=0;c.freeMoveAP=0;update('Your injuries cost you this turn.');nextAction('wait',.72);return;}
    if(state.playerStun>0){
      if(!state.koUntil)state.playerStun--;
      c.ap=0;c.freeMoveAP=0;renderVitals();
      spawnFloat16(player,'UNCONSCIOUS!','fumble');
      update('You are knocked unconscious and cannot act this round!');
      nextAction('wait',.72);return;
    }
    if(state.playerProne){
      const standCost=standCost2274(c.ap,hasPerk2274('quickRecovery'));c.ap=Math.max(0,c.ap-standCost);state.playerProne=false;
      audio.play('humanStand');spawnFloat16(player,'STANDS UP (−'+standCost+' AP)','bark');
      update('You scramble back to your feet (−'+standCost+' AP). Round '+c.round+'.');
      renderSlot();renderVitals();return;
    }
    audio.play('ready');update('Your turn. Round '+c.round+'.');
    renderSlot();return;
  }
  if(a.kind==='fall'){
    f.fallenDone=true;
    if(!hasEngagedHostile()){leaveBattle('Radscorpion down. Search the remains.');return;}
    c.action=null;
    if(c.turn==='enemy')enemyAction();else if(!c.ap&&!(c.freeMoveAP>0))endTurn();else renderSlot();
    return;
  }
  if(a.kind==='npcFall'){
    if(!hasEngagedHostile()&&!window.mapperSession?.sides?.queue().length){leaveBattle((a.target?.name||'Target')+' defeated.');return;}
    c.action=null;
    if(c.turn==='enemy')enemyAction();else if(!c.ap&&!(c.freeMoveAP>0))endTurn();else renderSlot();
    return;
  }
  if(a.kind==='down'){
    c.turn='down';c.action=null;
    if(window.mapperSession?.defeat)return window.mapperSession.defeat(restoreDuel);
    show('Servants of the Gate   /   Defeated','You fell in Vault City','Try the fight again with the supplies you carried into it.',
      [['Retry fight.',restoreDuel,'gold'],['Restart Act I.',restart]],'','defeatPanel',restoreDuel);return;
  }
  if(a.target?.isNpc&&a.target.dead&&!a.target.fallDone){
    a.target.fallDone=true;
    const remaining=(a.target.death?.duration??0)-(a.target.fallT??0);
    if(!a.waitedForImpact||remaining>0){
      nextAction('npcFall',a.waitedForImpact?remaining:Math.max(.52,remaining),{target:a.target});return;
    }
    if(!hasEngagedHostile()&&!window.mapperSession?.sides?.queue().length)
      return leaveBattle((a.target.name||'Target')+' defeated.');
  }
  if(window.ACTIVE_ZONE_ID==='processingGate'&&!state.room&&f.hp<=0&&!f.fallenDone){
    const elapsed=f.fallT??0;
    if(f.fallT==null){f.fallT=0;audio.play('death');}
    nextAction('fall',Math.max(.18,.75-elapsed),{offset:elapsed});return;
  }
  if(state.hp<=0){
    const death=c.death;
    c.faceDown=death?death.clip==='Forward':a.reaction==='hit2';
    nextAction('down',death?.duration??.67,{t:death?Math.max(0,a.t-a.wind):0});
    audio.play(humanDeathSfx2274(death,a,a.result));return;
  }
  c.action=null;
  if(c.turn==='enemy'){
    if((a.kind==='npcShoot'||a.kind==='npcPunch'||a.kind==='claw'||a.kind==='sting')&&c.enemyAP>=3&&c.attacks<6){
      nextAction('wait',.38);return;
    }
    if(a.passenger&&c.enemyAP>0&&!passengerInterrupted(a.attacker)){
      passengerHandoff=a;
      try{enemyAction();}finally{passengerHandoff=null;}
    }else enemyAction();
  }
  else if(a.kind==='scuttle')positionFoe();
  else if(!c.ap&&!(c.freeMoveAP>0))endTurn();
  else renderSlot();
}



// === Build 37 Module 9 ===
// All baked views share the camera pivot and scale from rig/import-v9.cjs.
// Headings are NE, E, SE, SW, W, NW. Each sheet has the same frame layout.
function splitFrames(img,cols,rows){
  const stage=document.createElement('canvas');stage.width=img.width;stage.height=img.height;
  const g=stage.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
  const pixels=g.getImageData(0,0,img.width,img.height),d=pixels.data;
  // Discard low-opacity matte left between cutouts. Keep opaque plate detail.
  for(let i=3;i<d.length;i+=4){
    if(d[i]<160){d[i]=0;continue}
  }
  g.putImageData(pixels,0,0);
  const sequence=[];
  for(let j=0;j<cols*rows;j++){
    const col=j%cols,row=Math.floor(j/cols);
    const x0=Math.round(col*img.width/cols),x1=Math.round((col+1)*img.width/cols);
    const y0=Math.round(row*img.height/rows),y1=Math.round((row+1)*img.height/rows);
    let l=x1,t=y1,r=x0,b=y0;
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      if(d[(y*img.width+x)*4+3]<171)continue;
      t=Math.min(t,y);l=Math.min(l,x);r=Math.max(r,x);b=Math.max(b,y);
    }
    if(r<=l||b<=t)throw Error('Missing pose '+j);
    const frame=document.createElement('canvas');frame.width=r-l+5;frame.height=b-t+5;
    frame.getContext('2d').drawImage(stage,l,t,r-l+1,b-t+1,2,2,r-l+1,b-t+1);
    sequence.push(frame);
  }
  return sequence;
}
function heading(dir,row){return dir>0?1+row:4-row}
function clipFrame(kind,t){
  const u=Math.min(.999999,Math.max(0,t));
  switch(kind){
    case 'walk':return 1+Math.floor(8*u);
    case 'punch':return 9+Math.floor(10*u);
    case 'kick':return 19+Math.floor(16*u);
    case 'reel':return 36;
    case 'down':return 37;
    case 'dodge':return 38+Math.floor(8*u);
    case 'hit1':return 46+Math.floor(6*u);
    case 'hit2':return 52+Math.floor(6*u);
    default:return 0;
  }
}
function poseFor(p,c){
  if(p.moving)return clipFrame('walk',p.phase);
  if(!c.active)return 0;
  const a=c.action;
  if(c.turn==='down'||a?.kind==='down')return 37;
  if(a&&unarmed(a.kind))return clipFrame(a.kind,a.t/a.span);
  if(a?.reaction){
    const age=a.t-(a.rocketAt??a.wind);
    // Dodge starts two frames before the incoming strike. Hits respond on contact.
    if(a.reaction==='dodge'&&age>=-.125)return clipFrame('dodge',(age+.125)/.5);
    if(age>=0)return clipFrame(a.reaction,age/.4);
  }
  return 0;
}
function humanCell(index){
  if(index<=8)return index?2*index-1:0;
  if(index<=34)return index+100;
  if(index===37)return 204;
  if(index>=52)return [202,203,203,202,202,0][index-52];
  if(index>=46)return [200,201,201,200,200,0][index-46];
  if(index>=38)return 205+index-38;
  return 201;
}
function playerCell(skin,index){
 if(skin==='Vault'&&index>=37)return index===37?220:index<46?212+index-38:200+index-46;
 return skin==='T51b'&&index<=8?index:humanCell(index)}
function drawSuit(g,row,index,x,y,h,identity=state.appearance){
 if(window.castMotion?.record?.(g,row,index,x,y,h))return;
 const skin=playerSkin();return castFrame(g,skin,row,playerCell(skin,index),x,y,h,identity);
}




















function unit(p,n){
  const c=state.combat,h=armorSize*(n?1.025:1);
  const inDuel=!n&&c.active&&!p.moving;
  const dir=n?(player.x<npc.x?-1:1):p.dir;
  const row=!n&&c.death?c.death.heading:!n&&c.action?.kind==='kick'?strikeView(c.action.target):heading(dir,p.row);
  const index=n?0:poseFor(p,c);
  const x=p.x-(inDuel?facing()*duelOffset():0), y=p.y;
  if(n){
    const kt=getNpcCombatant('keeper','processingGate');
    if(kt&&(window.impactMotion.active(kt)||kt.dead||kt.prone||kt.ko||maleMotion.equipped(kt)||kt.attackPose||kt.hitT>0||kt.movingPose||workerResponse(kt)!==null)){
      return drawHumanCombatant(kt,kt.x,kt.y,h,false,false);
    }
    const kRow=player.y>y+86?(player.x<x?3:2):toward(player.x-x,player.y-y);
    return drawCast(npc.skin||'Enclave',kRow,0,x,y,h,false,'keeper',window.SERVANTS_NPCS.keeper.appearance);
  }
  const skin=c.death?.skin??playerSkin();
  const fall=window.impactMotion.human(player);
  if(fall&&state.hp>0)return drawCast(skin,fall.row,fall.pose,x,y,h*(skin==='T51b'?1:.94),true);
  if(!motion20)window.fieldFidgets?.see(player,x,y,h);
  const lab=maleMotion.sample();
  if(lab)return maleMotion.stage(lab,x,y,h);
  const pose=pose18(p,c,p.moving&&skin!=='T51b'?1+Math.min(15,Math.floor(p.phase*16)):playerCell(skin,index));
  const [px,py]=footing20(x,y);
  const scale=h*(skin==='T51b'?1:.94);
  if(state.hp===0&&window.fieldMotion?.fallenPlayer?.(ctx,skin,row,px,py,scale))return;
  if(window.castMotion?.hero(ctx,skin,row,pose,px,py,scale,index))return;
  drawCast(skin,row,pose,px,py,scale,true);
}
// Immutable atlas metadata. Frame coordinates are measured from the ground pivot.
// Side view ~200 art pixels across vs 247.2 art pixels of standing actor height.
const adultFrames31={"walk":[[[3,3,161,139,82,78],[170,3,161,138,82,78],[337,3,158,134,78,76],[501,3,162,132,80,76],[669,3,165,137,82,76],[840,3,163,142,80,74],[1009,3,159,139,77,74],[1174,3,160,139,80,76]],[[1340,3,201,153,100,95],[1547,3,198,151,98,94],[1751,3,195,148,97,91],[1952,3,196,146,97,89],[2154,3,198,145,98,88],[3,162,198,146,99,88],[207,162,198,145,100,88],[411,162,200,148,100,91]],[[617,162,166,166,82,110],[789,162,164,168,80,109],[959,162,160,167,77,106],[1125,162,161,164,80,105],[1292,162,161,163,82,106],[1459,162,161,161,82,105],[1626,162,159,161,79,106],[1791,162,162,164,80,109]],[[1959,162,161,162,78,107],[2126,162,161,152,78,105],[2293,162,158,149,79,103],[3,336,161,150,80,105],[170,336,165,155,82,108],[341,336,163,157,82,109],[510,336,159,158,81,108],[675,336,160,161,79,108]],[[841,336,201,145,101,87],[1048,336,198,142,100,85],[1252,336,195,143,98,85],[1453,336,197,145,100,88],[1656,336,198,149,100,92],[1860,336,199,150,100,92],[2065,336,198,147,98,90],[2269,336,200,147,100,89]],[[3,503,165,135,82,74],[174,503,164,140,83,73],[344,503,160,138,82,73],[510,503,161,138,80,75],[677,503,161,137,78,77],[844,503,161,136,78,76],[1011,503,159,132,79,74],[1176,503,162,129,81,74]]],"strike":[[[1344,503,172,114,94,50],[1522,503,204,117,122,53],[1732,503,153,212,76,148],[1891,503,159,127,76,64],[2056,503,159,141,76,77],[2221,503,159,162,76,98],[2386,503,159,165,76,101],[3,721,158,169,76,105],[167,721,158,209,76,145],[331,721,157,146,76,82],[494,721,157,136,76,73]],[[657,721,275,153,179,96],[938,721,281,93,186,36],[1225,721,189,218,88,161],[1420,721,194,102,74,45],[1620,721,191,120,77,63],[1817,721,185,150,83,93],[2008,721,186,157,84,100],[2200,721,187,162,86,105],[3,945,188,207,88,150],[197,945,198,162,99,105],[401,945,196,149,98,92]],[[603,945,165,201,86,142],[774,945,190,190,109,134],[970,945,153,220,75,171],[1129,945,159,122,75,48],[1294,945,159,123,75,59],[1459,945,159,148,75,89],[1624,945,158,160,75,101],[1788,945,158,168,75,110],[1952,945,157,212,75,154],[2115,945,157,181,75,124],[2278,945,157,167,75,110]],[[3,1171,172,188,77,138],[181,1171,204,183,81,133],[391,1171,153,220,77,170],[550,1171,158,110,82,48],[714,1171,158,112,82,59],[878,1171,158,139,82,89],[1042,1171,158,150,82,100],[1206,1171,157,158,81,108],[1369,1171,157,202,81,152],[1532,1171,156,171,80,121],[1694,1171,156,157,80,107]],[[1856,1171,275,147,96,89],[2137,1171,282,84,96,26],[3,1397,191,215,102,157],[200,1397,193,103,120,45],[399,1397,191,119,114,61],[596,1397,186,147,103,89],[788,1397,186,154,101,96],[980,1397,187,158,101,100],[1173,1397,188,205,100,147],[1367,1397,198,155,99,97],[1571,1397,196,147,98,89]],[[1773,1397,166,111,78,48],[1945,1397,191,103,81,40],[2142,1397,153,210,77,147],[2301,1397,159,124,83,62],[3,1618,158,137,82,74],[167,1618,159,157,83,94],[332,1618,158,160,82,97],[496,1618,158,164,82,101],[660,1618,158,206,82,143],[824,1618,157,143,81,80],[987,1618,157,134,81,72]]],"hit":[[[1150,1618,156,172,77,108],[1312,1618,160,179,82,116],[1478,1618,156,161,76,97],[1640,1618,157,142,76,78],[1803,1618,157,137,76,74],[1966,1618,157,140,76,76]],[[2129,1618,194,161,131,104],[2329,1618,209,172,154,116],[3,1830,191,150,119,93],[200,1830,197,149,111,92],[403,1830,197,148,103,91],[606,1830,196,147,98,90]],[[808,1830,154,162,77,127],[968,1830,155,167,79,133],[1129,1830,154,160,75,122],[1289,1830,156,157,75,113],[1451,1830,157,158,75,109],[1614,1830,157,164,75,107]],[[1777,1830,156,160,78,125],[1939,1830,159,162,77,129],[2104,1830,156,158,79,120],[2266,1830,156,157,80,113],[3,2003,156,157,80,109],[165,2003,156,157,80,107]],[[327,2003,194,147,63,90],[527,2003,209,159,55,102],[742,2003,190,146,73,89],[938,2003,197,145,86,88],[1141,2003,198,145,95,88],[1345,2003,196,147,98,89]],[[1547,2003,155,159,77,95],[1708,2003,155,167,75,103],[1869,2003,154,147,78,83],[2029,2003,156,129,80,67],[2191,2003,157,134,81,72],[2354,2003,157,137,81,74]]],"dodge":[[[3,2176,157,140,76,76],[166,2176,167,136,76,74],[339,2176,175,136,78,73],[520,2176,174,158,79,94],[700,2176,166,173,80,110]],[[872,2176,196,147,98,90],[1074,2176,199,146,97,88],[1279,2176,209,145,97,86],[1494,2176,220,169,98,110],[1720,2176,227,178,101,119]],[[1953,2176,157,164,75,107],[2116,2176,167,158,76,104],[2289,2176,175,155,78,99],[3,2360,175,187,79,124],[184,2360,166,195,80,126]],[[356,2360,156,157,80,107],[518,2360,167,153,90,103],[691,2360,175,151,97,100],[872,2360,174,173,95,122],[1052,2360,165,184,84,124]],[[1223,2360,196,147,98,89],[1425,2360,199,144,102,86],[1630,2360,209,142,112,83],[1845,2360,220,166,122,107],[2071,2360,227,174,126,116]],[[2304,2360,157,137,81,74],[3,2561,168,135,91,72],[177,2561,175,133,97,70],[358,2561,175,157,96,93],[539,2561,166,172,85,108]]],"back":[[[711,2561,112,117,52,66]],[[829,2561,193,93,102,56]],[[1028,2561,128,82,74,53]],[[1162,2561,111,86,59,63]],[[1279,2561,193,75,91,47]],[[1478,2561,128,105,55,62]]],"pool":[[[1612,2561,178,127,86,66]],[[1796,2561,193,122,102,56]],[[1995,2561,146,117,77,53]],[[2147,2561,179,121,93,63]],[[2332,2561,193,103,91,47]],[[3,2739,145,132,69,62]]],"fall":[[[154,2739,160,130,84,69],[320,2739,155,156,80,95],[481,2739,150,180,73,117],[637,2739,150,188,72,124],[793,2739,134,172,46,110],[933,2739,139,122,23,65],[1078,2739,148,88,61,27],[1232,2739,128,101,59,39]]],"bleed":[[[1366,2739,128,108,55,62],[1500,2739,128,117,55,62],[1634,2739,131,125,58,62],[1771,2739,145,132,69,62]]]};
// This atlas registers the thorax. Leg contacts and the pool center lie
// about 37 source pixels lower. Keep that plane on the world ground pivot.
const adultGround31=37;
const adultScale31=()=>armorSize*.94*1.50/(310*.8);
function adultAim31(f,high=false){
  const z=adultScale31();
  // The raised tail curls behind the thorax. Aim high along that arc.
  const row=adultRow31(f),rear=high&&!f.prone;
  const dx=rear?[-40,-86,-46,45,85,39][row]:0;
  const dy=rear?[42,57,70,71,57,42][row]:-10;
  return [f.x+facing()*duelOffset()+dx*z,f.y-(adultGround31+dy)*z];
}
function adultRow31(f){
  const a=state.combat.action;
  if(f.hp&&a?.kind==='scuttle')return heading(Math.sign(a.to.x-a.from.x),Math.sign(a.to.y-a.from.y));
  if(!f.hp)return f.deathRow??=toward(player.x-f.x,player.y-f.y);
  return f.prone&&f.downRow31!=null?f.downRow31:toward(player.x-f.x,player.y-f.y);
}
// Outside combat the creature turns as the player passes it, sometimes
// without a camera or combat event to refresh the pointer bounds.
let targetRow31=-1;
function positionFoe(){
  if(!state.combat)return;
  const el=$('#enemy'),f=state.combat.foe;
  el.hidden=window.ACTIVE_ZONE_ID!=='processingGate'||f.hp===0&&inBattle();
  el.setAttribute('aria-label',f.hp?'Attack radscorpion':'Loot radscorpion');
  el.style.cursor='';
  // Stable idle bounds, never a hit box following a whipping tail.
  const row=adultRow31(f),scale=adultScale31();
  targetRow31=row;
  const [,,w,h,px,py]=adultFrames31[!f.hp?'pool':f.prone?'back':'hit'][row][f.hp&&!f.prone?5:0];
  el.style.transform='none';
  el.style.left=(f.x+(f.hp?facing()*duelOffset():0)-px*scale-3)+'px';
  el.style.top=(f.y-(py+adultGround31)*scale-3)+'px';
  el.style.width=(w*scale+6)+'px';
  el.style.height=(h*scale+6)+'px';
}
// The gate and district adults use the same registered atlas. Select
// exposures on their native attack clocks, independent of screen origin.
function adultAttack31(a,sting){
  const age=a.t-a.wind;
  if(age<0)return Math.min(2,Math.floor(3*a.t/a.wind));
  if(!sting)return Math.max(0,4-Math.floor(7*age/(a.span-a.wind)));
  if(age<.075)return 3;
  return Math.min(10,4+Math.floor((age-.075)*7/(a.span-a.wind-.075)));
}
function adultDuck31(age){
  const i=age<0?Math.floor(Math.max(0,1+age/.145)*4):4-Math.floor(age/.057);
  return Math.max(0,Math.min(4,i));
}
// Keep both existing rear views. The four lateral views can use the
// registered roll at the same key. The original recoil is the fallback.
function adultDrop31(pose,row,n){
  if(n>=8)return pose('back',0);
  if(row===0||row===5)return pose('fall',n,0,row===0);
  const roll=window.fieldMotion?.rolling?.(row,n);
  if(roll)return {...pose('back',0),...roll};
  return pose('hit',[3,2,1,0,0,1,2,2][n]);
}
function adultDeath31(pose,row,time,down,poolTime){
  if(time<.40&&!down)return adultDrop31(pose,row,Math.floor(time*20));
  if(time<poolTime)return pose('back',0);
  if(time<poolTime+.28){
    const stage=Math.min(3,Math.floor((time-poolTime)/.07));
    if(row===0||row===5)return pose('bleed',stage,0,row===0);
    return {...pose('pool',0),spread:[.36,.62,.84,1][stage]};
  }
  return pose('pool',0);
}
function adultPool31(g,row,w,h,spread){
  // Reveal the directional pool under the stationary shell.
  const [u,v,bw,bh,bx,by]=adultFrames31.back[row][0];
  combatPages.blit(g,art.rad,u,v,bw,bh,-bx,-by,bw,bh);
  g.beginPath();g.ellipse(0,0,w*.87*spread,h*.95*spread,0,0,2*Math.PI);g.clip();
}
// Only the blow that put a creature on its back can play the fall.
// A restored prone actor or a second hit starts on the ground.
const districtDrop31=new WeakMap();
function districtPose31(t,row){
  const a=state.combat.action;
  const pose=(name,i,r=row,mirror=false)=>({
    frame:adultFrames31[name]?.[r]?.[i]||((t.dead||t.prone)&&adultFrames31.back?.[row]?.[0])||
      adultFrames31.hit?.[row]?.[5]||adultFrames31.walk?.[row]?.[0]||adultFrames31.back[row][0],mirror
  });
  const moving=window.impactMotion.scorpion(t);
  if(moving!=null)return adultDrop31(pose,row,moving);
  if(t.dead){
    const time=t.fallT??1;
    if(reduced)return pose(time<.44?'back':'pool',0);
    return adultDeath31(pose,row,time,t.prone,.44);
  }
  if(t.prone){
    if(!reduced&&a?.kind==='npcStand'&&a.attacker===t){
      return adultDrop31(pose,row,Math.min(8,Math.floor(9*(1-a.t/a.span))));
    }
    if(!reduced&&districtDrop31.get(a)===t){
      return adultDrop31(pose,row,Math.floor(Math.max(0,a.t-(a.rocketAt??a.wind))*25));
    }
    return pose('back',0);
  }
  const reply=window.actorTakes?.partnerStrike?.(t);
  if(reply?.radSting)return pose('strike',adultAttack31(reply,true));
  if(t.attackPose){
    if(!reduced&&a?.kind==='npcPunch'&&a.attacker===t){
      return pose(a.radSting?'strike':'dodge',adultAttack31(a,a.radSting));
    }
    return pose('strike',3);
  }
  if(!reduced&&a?.mark===t&&a.kind==='npcPunch'&&!t.hitT&&
     a.pending?.hit===false&&!a.pending.fumble&&!a.result?.blocked){
    const age=a.t-a.wind;
    if(age>=-.145&&age<.285)return pose('dodge',adultDuck31(age));
  }
  if(!reduced&&a?.target===t&&(unarmed(a.kind)||a.kind==='pistol')){
    const age=a.t-(a.rocketAt??a.wind),outcome=a.result||a.pending;
    if(outcome&&!outcome.hit&&!outcome.fumble&&age>=-.145&&age<.285){
      return pose('dodge',adultDuck31(age));
    }
    if(a.contact&&outcome?.hit&&age>=0&&age<.305)return pose('hit',Math.floor(age/.061));
  }
  if(t.hitT>0)return pose('hit',reduced?2:Math.min(5,Math.floor(6*(1-t.hitT/.28))));
  if(t.movingPose)return pose('walk',(t.movingPose-1)%8);
  return pose('hit',5);
}
function adultPose31(c){
  const f=c.foe,a=c.action,row=adultRow31(f),dir=facing(),h=armorSize;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const x=f.x+dir*duelOffset(),y=f.y-adultGround31*adultScale31();
  const pose=(name,i,r=row,mirror=false,dx=0,dy=0)=>({
    name,i,row,frame:adultFrames31[name][r][i],mirror,x:x+dx,y:y+dy
  });
  const idle=()=>pose('hit',5);
  const back=()=>pose('back',0);
  const drop=n=>adultDrop31(pose,row,n);
  const moving=window.impactMotion.scorpion(f);
  if(moving!=null)return drop(moving);
  if(!f.hp){
    const time=!c.active?1:a?.kind==='fall'?(a.offset||0)+a.t:(f.fallT??1);
    const p=adultDeath31(pose,row,time,f.downAtDeath31,.46);
    // Same death clock through strike recovery and the dedicated fall action.
    p.x=f.x+(x-f.x)*(1-clamp(time/.32));
    return p;
  }
  if(f.prone){
    if(a?.kind==='stand')return drop(Math.min(8,Math.floor(9*(1-clamp(a.t/a.span)))));
    if(a?.down31)return drop(Math.floor(Math.max(0,a.t-a.wind)*25));
    return back();
  }
  if(!a)return idle();
  if(a.kind==='scuttle'){
    return pose('walk',((f.phase||0)+Math.min(3,Math.floor(4*a.t/a.span)))%8);
  }
  const age=a.t-(a.rocketAt??a.wind);
  if(a.kind==='sting'||a.kind==='claw'){
    const u=clamp(a.t/a.wind),v=clamp(age/(a.span-a.wind));
    // Frame 3 is the forward snap. Contact and audio use the same action clock.
    const sting=a.kind==='sting';
    const i=adultAttack31(a,sting);
    const drive=reduced?0:age<0?u*u:Math.max(0,1-v*1.65)**2;
    // The larger claw and stinger now span most of the gap themselves.
    // Drive only the remaining distance without changing combat reach.
    const side=row===1||row===4;
    const reach=adultScale31()*(side?(sting?114:120):(sting?57:64));
    const gap=Math.abs(f.x-player.x)+2*duelOffset();
    return pose(sting?'strike':'dodge',i,row,false,
                -dir*Math.max(0,gap-reach)*drive,(player.y-f.y)*drive*.68);
  }
  if(!unarmed(a.kind)&&a.kind!=='pistol')return idle();
  if(a.target&&!a.target.isFoe)return idle();
  const outcome=a.result||a.pending;
  if(!outcome)return idle();
  if(!outcome.hit){
    if(outcome.fumble||age<-.145||age>=.285)return idle();
    const duck=adultDuck31(age);
    return pose('dodge',duck,row,false,reduced?0:dir*h*.025*duck,0);
  }
  if(age<0||!a.contact)return idle();
  return pose('hit',Math.min(5,Math.floor(age/.061)));
}
// Tip on the actual contact cell, relative to each registered ground pivot.
function stingPoint31(c){
  const p=adultPose31(c),z=adultScale31();
  // Build 33 projects the spur about row 256, packs about row 224 and
  // scales by .98. Only hit particles consume this six-view socket.
  const [x,y]=[[54,-50],[114,-13],[60,25],[-54,27],[-114,-10],[-60,-49]][p.row];
  return [p.x+z*x,p.y+z*y];
}
function adultPortrait31(g,f){
  const [sx,sy,w,h]=adultFrames31.pool[adultRow31(f)][0];
  const scale=Math.min(220/w,200/h);
  g.drawImage(art.rad,sx,sy,w,h,120-w*scale/2,184-h*scale/2,w*scale,h*scale);
}
function scorpion(){
  const c=state.combat,f=c.foe,p=adultPose31(c),z=adultScale31();
  const [sx,sy,w,h,px,py]=p.frame;
  if(p.row!==targetRow31)positionFoe();
  window.fieldFidgets?.see(f,p.x,p.y,h*z);
  if(f.hp&&gridOn)drawHex(f);
  ctx.save();ctx.translate(p.x,p.y);
  ctx.save();ctx.translate(0,adultGround31*z);ctx.scale(1,.32);window.actorGround2274(ctx,()=>glow(0,-8,96*z,'#140b03',.78));ctx.restore();
  ctx.scale(p.mirror?-z:z,z);
  // Cache one shadow per source cell. No duplicate sprites or independent timers.
  if(!radShadows.has(p.frame)){
    const shade=document.createElement('canvas');shade.width=w;shade.height=h;
    const g=shade.getContext('2d');
    combatPages.blit(g,p.page||art.rad,sx,sy,w,h,0,0,w,h);
    g.globalCompositeOperation='source-in';g.fillStyle='#140b03';g.fillRect(0,0,w,h);
    radShadows.set(p.frame,shade);
  }
  ctx.save();ctx.transform(1,.015,p.mirror?.53:-.53,.24,0,adultGround31*.76);ctx.globalAlpha=.46;
  window.actorGround2274(ctx,()=>ctx.drawImage(radShadows.get(p.frame),-px,-py));ctx.restore();
  const draw=()=>combatPages.blit(ctx,p.page||art.rad,sx,sy,w,h,-px,-py,w,h);
  if(p.spread&&p.spread<1)adultPool31(ctx,p.row,w,h,p.spread);
  if(f.hp&&tracked==='enemy'&&(c.active||yardMode16==='attack'||field.classList.contains('attack-mode'))){
    ctx.shadowColor='#ff1c0a';ctx.shadowBlur=3;
    for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]]){
      ctx.shadowOffsetX=dx;ctx.shadowOffsetY=dy;draw();
    }
  }else draw();
  ctx.restore();
}
const radShadows=new Map();
// Armed copies leave the stack. A single event follows the copy through
// carrying, planting, dropping and death. All countdowns use game time.
function fuseDelay2274(seconds,result){
  if(!Number.isInteger(seconds)||seconds<10||seconds>180||seconds%10)throw Error('Invalid fuse setting');
  return result.ok?seconds*10:result.critical?0:seconds*5;
}
function fusePosition2274(tr){
  if(!tr.carrier)return;
  const t=combatActor2274(tr.carrier);
  if(!t||!Number.isFinite(t.x)||!Number.isFinite(t.y))return;
  tr.x=Math.round(t.x);tr.y=Math.round(t.y);
  tr.zoneId=t===player?window.ACTIVE_ZONE_ID:t.zoneId||tr.zoneId;
  if(t!==player&&(t.dead||t.hp<=0))tr.carrier=null;
}
function attachFuse2274(tr,carrier){
  if(!tr?.armed||tr.remote||!state.traps.includes(tr))return false;
  if(!tr.fuseId||!state.events2274?.some(e=>e.id===tr.fuseId&&e.kind==='fuse'))return false;
  const id=carrier?combatId2274(carrier):null;
  if(carrier&&(!id||carrier!==player&&!canPickPocket2274(carrier)))return false;
  fusePosition2274(tr);
  tr.carrier=id;
  fusePosition2274(tr);
  return true;
}
function fireFuse2274(event,s){
  const tr=s.traps?.find(t=>t.armed&&t.fuseId===event.id&&t.id===event.data.item);
  if(!tr||s!==state)return false;
  fusePosition2274(tr);
  if(tr.zoneId!==window.ACTIVE_ZONE_ID){
    // Inactive maps have no collision scene. Settle against their residents
    // before the first step on return. Arriving players and party are exempt.
    tr.remote=true;tr.carrier=null;
    return true;
  }
  return detonateTrapAt2274(tr);
}
function syncFuses2274(){
  for(const tr of state.traps||[]){
    if(!tr.armed||!tr.fuseId)continue;
    fusePosition2274(tr);
    if(tr.remote&&tr.zoneId===window.ACTIVE_ZONE_ID)detonateTrapAt2274(tr);
  }
}
function fuseSeconds2274(tr){
  const e=state.events2274?.find(e=>e.id===tr.fuseId);
  return Math.max(0,Math.ceil(((e?.due||0)-gameTicks2274())/10));
}
function formatFuseClock2274(sec){
  const s=Math.max(0,Math.floor(sec||0));
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
function manageFuse2274(){
  if(!canManage()||inBattle())return warn('Finish the turn before handling a live charge.');
  const carried=state.traps?.filter(t=>t.armed&&t.carrier==='@player')||[];
  if(!carried.length)return;
  show('Inventory','Live charges','Select a charge to drop or disarm. Use Steal to plant a live charge.',[
    ...carried.map(t=>[goods[t.id].name+' · '+formatFuseClock2274(fuseSeconds2274(t)),()=>{
      show('Traps',goods[t.id].name,'Countdown: '+formatFuseClock2274(fuseSeconds2274(t))+'. The clock is paused while this panel is open.',[
        ['Drop it here.',()=>{hide();if(attachFuse2274(t,null)){update('Live charge dropped.');renderStatus16();}}],
        ['Disarm.',()=>{hide();inspectMine(t);}],
        ['Back.',manageFuse2274]],'','system');
    }]),['Keep carrying.',hide]],'','system');
}
function plantTrap2274(id='mine',seconds=null,carry=false,packPaid=false){
  if(!ready||!player||!['mine','dynamite','plasticExplosives'].includes(id)||!(state.bag[id]>0))return false;
  const pack=packPaid||modal.open&&modal.classList.contains('inventory');
  const timed=id!=='mine',owner=state;
  // Normalize legacy millisecond test callers (e.g. 60000 -> 60s) while keeping strict 10..180s in 10s steps
  if(timed&&Number.isInteger(seconds)&&seconds>=10000&&seconds<=180000&&seconds%10000===0)seconds=seconds/1000;
  if(timed&&seconds==null){
    let sec=60;
    let carryLive=false;
    const combatNow=inBattle();
    const item=goods[id]||{name:id,art:''};
    const artUrl=item.art?new URL(item.art,document.baseURI).href:'';
    const html='<div class="tm2274-shell" data-explosive="'+id+'">'+
      '<div class="tm2274-well">'+
        (artUrl?'<img class="tm2274-art" src="'+artUrl+'" alt="'+item.name+'">':'')+
        '<div class="tm2274-itemlbl">'+item.name+'</div>'+
      '</div>'+
      '<div class="tm2274-odo" aria-live="polite" aria-label="Timer setting">'+
        '<span class="tm2274-drum" data-reel="m">1</span>'+
        '<span class="tm2274-drum colon" aria-hidden="true">:</span>'+
        '<span class="tm2274-drum" data-reel="s10">0</span>'+
        '<span class="tm2274-drum" data-reel="s1">0</span>'+
      '</div>'+
      '<button type="button" class="tm2274-step tm2274-plus" data-tstep="10" title="Increase timer (+10 seconds)" aria-label="Increase timer by 10 seconds"><span class="tm2274-sr">+10s</span></button>'+
      '<button type="button" class="tm2274-step tm2274-minus" data-tstep="-10" title="Decrease timer (-10 seconds)" aria-label="Decrease timer by 10 seconds"><span class="tm2274-sr">-10s</span></button>'+
      '<div class="tm2274-mode'+(combatNow?' locked':'')+'" role="group" aria-label="Charge placement">'+
        '<button type="button" data-tmode="drop" class="on"'+(combatNow?' disabled':'')+'>DROP HERE</button>'+
        (combatNow?'':'<button type="button" data-tmode="carry" title="Carry armed charge to reverse-pickpocket with Steal">CARRY LIVE</button>')+
      '</div>'+
      '<button type="button" class="tm2274-hwbtn tm2274-done" data-tact="done" title="Set timer and arm (Enter)" aria-label="Done — arm explosive"><span class="tm2274-led" aria-hidden="true"></span><span class="tm2274-sr">DONE</span></button>'+
      '<button type="button" class="tm2274-hwbtn tm2274-cancel" data-tact="cancel" title="Cancel (Esc)" aria-label="Cancel"><span class="tm2274-led" aria-hidden="true"></span><span class="tm2274-sr">CANCEL</span></button>'+
    '</div>';
    show('Explosives · Set Fuse Timer','SET TIMER · '+item.name,'',[],html,'timer2274');
    modal.dataset.plate='ui_explosive_timer_plate';
    const shell=pane.querySelector('.tm2274-shell');
    const rM=shell?.querySelector('[data-reel="m"]');
    const rS10=shell?.querySelector('[data-reel="s10"]');
    const rS1=shell?.querySelector('[data-reel="s1"]');
    const bPlus=shell?.querySelector('.tm2274-plus');
    const bMinus=shell?.querySelector('.tm2274-minus');
    const odoEl=shell?.querySelector('.tm2274-odo');
    const syncTimerUi=()=>{
      const mins=Math.floor(sec/60),rem=sec%60;
      if(rM)rM.textContent=String(mins);
      if(rS10)rS10.textContent=String(Math.floor(rem/10));
      if(rS1)rS1.textContent=String(rem%10);
      if(odoEl)odoEl.setAttribute('aria-label','Timer '+mins+':'+String(rem).padStart(2,'0')+' ('+sec+' seconds)');
      if(bPlus)bPlus.disabled=sec>=180;
      if(bMinus)bMinus.disabled=sec<=10;
    };
    const bump=delta=>{
      const next=Math.max(10,Math.min(180,sec+delta));
      if(next===sec){audio.play('denied');return;}
      sec=next;audio.play('tick');syncTimerUi();
    };
    const confirmArm=()=>{
      if(state!==owner)return;
      audio.play('ui');
      hide();
      plantTrap2274(id,sec,combatNow?false:carryLive,pack);
    };
    const cancelArm=()=>{audio.play('ui');hide();};
    bPlus?.addEventListener('click',()=>bump(10));
    bMinus?.addEventListener('click',()=>bump(-10));
    shell?.querySelectorAll('[data-tmode]').forEach(btn=>{
      btn.addEventListener('click',()=>{
        carryLive=btn.dataset.tmode==='carry';
        shell.querySelectorAll('[data-tmode]').forEach(x=>x.classList.toggle('on',x===btn));
        audio.play('tick');
      });
    });
    shell?.querySelector('[data-tact="done"]')?.addEventListener('click',confirmArm);
    shell?.querySelector('[data-tact="cancel"]')?.addEventListener('click',cancelArm);
    const onKey=e=>{
      if(!modal.open||!shell?.isConnected){window.removeEventListener('keydown',onKey,true);return;}
      if(e.key==='ArrowUp'||e.key==='+'||e.key==='='){e.preventDefault();bump(10);}
      else if(e.key==='ArrowDown'||e.key==='-'){e.preventDefault();bump(-10);}
      else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();window.removeEventListener('keydown',onKey,true);confirmArm();}
      else if(e.key==='Escape'){window.removeEventListener('keydown',onKey,true);}
    };
    window.addEventListener('keydown',onKey,true);
    const prevOnExit=onExit;
    onExit=()=>{window.removeEventListener('keydown',onKey,true);if(prevOnExit)prevOnExit();else hide();};
    if(modal.contains(document.activeElement))document.activeElement.blur();
    syncTimerUi();
    return true;
  }
  if(timed&&(!Number.isInteger(seconds)||seconds<10||seconds>180||seconds%10))return false;
  const hand=!pack&&state.hands[state.active]===id?state.active:loose16(state,id)?null:state.hands.indexOf(id);
  if(hand===-1||inBattle()&&!pack&&!spend(4)||!takeCopies2274(state,id,1,hand))return false;
  const plastic=id==='plasticExplosives';
  const tr={id,zoneId:window.ACTIVE_ZONE_ID,x:Math.round(player.x),y:Math.round(player.y),armed:true,playerPlanted:true,
    min:plastic?40:timed?30:16,max:plastic?80:timed?50:28,fire:false};
  (state.traps??=[]).push(tr);
  hide();
  if(timed){
    const r=hasPerk2274('demolitionExpert')?{ok:true}:skillRoll16('traps');
    const delay=fuseDelay2274(seconds,r);
    if(!delay){
      update('The charge fires in your hands!');
      detonateTrapAt2274(tr,player);
      if(state.hp<=0)timedDefeat2274(state);
      renderVitals();renderSlot();
      return true;
    }
    tr.carrier=carry?'@player':null;
    tr.fuseId=schedule2274('fuse','@charge',delay,{item:id});
    update((r.ok?'You set the timer. ':'The fuse is running fast! ')+formatFuseClock2274(delay/10)+' ('+(delay/10)+'s). '+(carry?'Carried live — use Steal to plant it.':'On the ground.'));
  }else update('Trip-mine set. Step clear.');
  window.fieldMotion?.primeArea?.(tr);
  audio.play('skillOk');
  spawnFloat16(player,timed?formatFuseClock2274(fuseSeconds2274(tr)):'MINE SET','heal');
  renderVitals();renderSlot();renderStatus16();
  return true;
}
function breachNearbyLocks2274(tr){
  if(tr.id==='mine')return 0;
  const session=window.mapperSession,scene=session?.zone?.mapper?.scene;
  let count=0;
  // Only generic mechanical locks. Access flags and script-only locks
  // belong to their original interactions.
  for(const entry of scene?.ids.values()||[]){
    const o=entry.o,k=o?.lock;
    if(!k?.level||k.key||k.electronic||k.scripted||k.unbreakable||!Number.isFinite(entry.x)||
      localRange(tr,entry)>2||window.traceChannel(tr,entry,'damage'))continue;
    if(o.door?.locked)o.door.locked=false;
    else if(o.container&&!session.area.unlocked[o.id])session.area.unlocked[o.id]=true;
    else continue;
    count++;
  }
  return count;
}
function detonateTrapAt2274(tr,triggerActor=null){
  if(!tr||!tr.armed)return false;
  tr.armed=false;
  if(tr.fuseId)cancelEvent2274(tr.fuseId);
  if(state.sneak&&!tr.remote)stopSneak2274();
  const hit=t=>localRange(tr,t)<=2&&!window.traceChannel(tr,t,'damage');
  const c=state.combat;
  if(c){
    c.blasts||=[];
    c.blasts.push({x:tr.x,y:tr.y,r:2*HEX_DX,t:0,span:.54,fire:false});
    window.fieldMotion?.area?.(c.blasts.at(-1));
  }
  audio.play('explosion');
  const breached=breachNearbyLocks2274(tr);
  const victims=[];
  if(foeAlive()&&hit(c.foe))victims.push(c.foe);
  for(const nt of getZoneHumanCombatants(tr.zoneId)){
    if(!nt.dead&&nt.hp>0&&hit(nt))victims.push(nt);
  }
  if(triggerActor&&triggerActor!==player&&!victims.includes(triggerActor)&&!triggerActor.dead&&triggerActor.hp>0)victims.push(triggerActor);
  const demoBonus=tr.playerPlanted&&typeof hasPerk2274==='function'&&hasPerk2274('demolitionExpert')?10:0;
  for(const v of victims){
    const raw=tr.min+Math.floor(Math.random()*(tr.max-tr.min+1))+demoBonus;
    if(!tr.remote&&tr.playerPlanted&&v.isNpc&&seesIncident(v,player,9))engageTarget(v);
    const trapDef=typeof defenseForType2274==='function'?defenseForType2274(v,'explosive'):v;
    const dmg=Rules.normalDamage(raw,trapDef);
    v.hp=Math.max(0,v.hp-dmg);
    noteWound2274(tr.playerPlanted?player:null,v,{hit:true,damage:dmg});
    recordKill2274(v,tr.playerPlanted?player:null);
    if(v.isNpc)roadImpact.flash(v,tr,.32);
    if(tr.id==='mine'||dmg>=18)v.slow=true;
    spawnFloat16(v,'BOOM −'+dmg,'crit');
    if(v.hp<=0){
      if(v.isFoe){v.fallT=0;v.engaged=false;audio.play('death');if(!state.foeXP){state.foeXP=true;awardXP21(110,'blasting the radscorpion with a trap');}}
      else if(v.isNpc&&!v.dead){
        v.dead=true;v.hostile=false;v.fallT=0;v.attackPose=null;
        roadImpact.settle(v,tr);
        window.fieldMotion?.fragment?.(v);
        audio.play(v.isRat||v.isWild?'impact':v.skin==='Radscorpion'?'death':'deathExplode');
        if(v.id==='haleEnclave'&&state.story&&!state.story.haleOutcome)state.story.haleOutcome='killed';
        if(v.id==='dornBounty'&&state.story&&!state.story.dornResolved)state.story.dornResolved='duel';
        if(v.zoneId==='vcOverflowCistern'&&v.skin==='Radscorpion'&&state.story){
          const anyLeft=['cisternScorp1','cisternScorp2','cisternScorp3'].some(sid=>!isNpcDead(sid,'vcOverflowCistern'));
          if(!anyLeft)state.story.cisternCleared=true;
        }
        defeatReward(v,'explosives');
        syncNpcVisual(v);
      }
    }
  }
  // Blast danger to player & companions standing right inside a ground explosion
  if(!tr.remote&&tr.zoneId===window.ACTIVE_ZONE_ID){
    if(player&&state.hp>0&&hit(player)){
      const rawP=tr.min+demoBonus+Math.floor(Math.random()*(tr.max-tr.min+1));
      const pDef=typeof defenseForType2274==='function'?defenseForType2274(state,'explosive'):state;
      const pdmg=Rules.normalDamage(rawP,pDef);
      if(pdmg>0){
        state.hp=Math.max(0,state.hp-pdmg);
        state.playerProne=true;
        spawnFloat16(player,'BOOM −'+pdmg,'fumble');
        renderVitals();
      }
    }
    const party=typeof companionsPresentHere2274==='function'?companionsPresentHere2274():(companionPresentHere()?[companionPresentHere()]:[]);
    for(const cp of party){
      if(!cp||cp.dead||cp.hp<=0||!hit(cp))continue;
      const rawC=tr.min+demoBonus+Math.floor(Math.random()*(tr.max-tr.min+1));
      const cDef=typeof defenseForType2274==='function'?defenseForType2274(cp,'explosive'):cp;
      const cdmg=Rules.normalDamage(rawC,cDef);
      cp.hp=Math.max(0,cp.hp-cdmg);
      spawnFloat16(cp,'BOOM −'+cdmg,'enemy');
      if(cp.hp<=0){cp.downed=true;spawnFloat16(cp,'DOWNED!','fumble');}
    }
    if(tr.playerPlanted&&victims.length)witnessImpact(victims,player,true);
    else witnessImpact([tr],tr,true);
  }
  update('KABOOM! '+(goods[tr.id]?.name||'Explosive')+' detonates, hitting '+victims.length+' target'+(victims.length===1?'':'s')+(breached?(' and blowing '+breached+' lock'+(breached>1?'s':'')+' open!'):'!'));
  if(inBattle()&&!hasEngagedHostile())leaveBattle('Hostiles eliminated by trap!');
  return true;
}
function checkTrapTrigger2274(actor){
  if(!actor||actor.dead||(actor!==player&&actor.hp<=0)||(actor===player&&state.hp<=0)||!state?.traps?.length)return false;
  for(const tr of state.traps){
    if(!tr.armed||tr.fuseId||tr.zoneId!==window.ACTIVE_ZONE_ID)continue;
    const d=localRange(actor,tr);
    if(actor===player){
      // Passive Fallout 2 floor trap spotting (PE + Cautious Nature + Traps) before stepping on hidden/hostile floor traps
      if(tr.hidden&&!tr.spotted&&d<=2&&!tr._spotChecked){
        tr._spotChecked=true;
        const pe=(typeof effectiveStat2274==='function'?effectiveStat2274('perception'):(state.profile?.perception??5))
          +(typeof hasPerk2274==='function'&&hasPerk2274('cautiousNature')?3:0);
        const spotOdds=Math.max(10,Math.min(95,pe*5+Math.floor(skillVal16('traps')/2)));
        if(die16(100)<=spotOdds){
          tr.spotted=true;tr.hidden=false;
          if(Array.isArray(route))route.length=0;
          audio.play('tick');
          spawnFloat16(player,'TRAP SPOTTED!','heal');
          update('You spot a concealed floor trap ahead! Use Traps skill to disarm it.');
          return false;
        }
      }
      // Player-planted mines don't immediately blow up under your own boots as you walk away unless triggerPlayer is set
      if(tr.playerPlanted&&!tr.triggerPlayer)continue;
      if(d===0){
        if(typeof hasPerk2274==='function'&&hasPerk2274('lightStep')&&Math.random()<0.5){
          spawnFloat16(player,'LIGHT STEP!','heal');
          update('Light Step! You step cleanly over the floor trap without triggering it.');
          continue;
        }
        tr.hidden=false;
        return detonateTrapAt2274(tr,player);
      }
      continue;
    }
    if(d===0){
      tr.hidden=false;
      return detonateTrapAt2274(tr,actor);
    }
  }
  return false;
}
const trapSpriteCache2274={};
function trapGroundSprite2274(id){
  const src=goods[id]?.art;
  if(!src)return null;
  if(!trapSpriteCache2274[id]){
    const im=new Image();im.src=new URL(src,document.baseURI).href;
    trapSpriteCache2274[id]=im;
  }
  const im=trapSpriteCache2274[id];
  return im.complete&&im.naturalWidth>0?im:null;
}
function drawTraps2274(){
  if(state?.flares?.length){
    const nowMin=state.clockMin??0;
    for(const fl of state.flares){
      if(fl.zoneId!==window.ACTIVE_ZONE_ID||fl.until<=nowMin)continue;
      ctx.save();
      const pulse=0.85+0.15*Math.sin(now*9);
      const gr=ctx.createRadialGradient(fl.x,fl.y-4,4,fl.x,fl.y-4,HEX_DX*2.2*pulse);
      gr.addColorStop(0,'rgba(255,140,80,0.48)');
      gr.addColorStop(0.5,'rgba(255,60,30,0.18)');
      gr.addColorStop(1,'rgba(255,40,20,0)');
      ctx.fillStyle=gr;
      ctx.beginPath();ctx.arc(fl.x,fl.y-4,HEX_DX*2.2*pulse,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ffe89c';
      ctx.beginPath();ctx.arc(fl.x,fl.y-4,3.5,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
  }
  if(!state?.traps?.length)return;
  for(const tr of state.traps){
    if(!tr.armed||tr.carrier||tr.hidden||tr.zoneId!==window.ACTIVE_ZONE_ID)continue;
    ctx.save();
    // Subtle ground contact shadow
    ctx.fillStyle='rgba(0,0,0,0.42)';
    ctx.beginPath();ctx.ellipse(tr.x,tr.y+1,14,6,0,0,Math.PI*2);ctx.fill();
    const spr=trapGroundSprite2274(tr.id);
    if(spr){
      const dw=tr.id==='mine'?22:28,dh=Math.round(dw*(spr.naturalHeight/spr.naturalWidth));
      ctx.drawImage(spr,Math.round(tr.x-dw/2),Math.round(tr.y-dh+4),dw,dh);
    }else{
      ctx.fillStyle=tr.id==='dynamite'?'#a8281c':tr.id==='plasticExplosives'?'#b88c28':'#4c5446';
      ctx.strokeStyle='#141812';ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(tr.x,tr.y-2,12,6,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    // Pulsing armed LED indicator (classic Fallout 2 active charge cue)
    const blink=Math.floor(now*5)%2===0;
    ctx.fillStyle=blink?'#ff361c':'#ffd447';
    ctx.shadowColor=blink?'#ff2810':'#ffaa22';ctx.shadowBlur=4;
    ctx.beginPath();ctx.arc(tr.x+5,tr.y-8,1.9,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
}
window.plantTrap2274=plantTrap2274;
window.checkTrapTrigger2274=checkTrapTrigger2274;

window.drawTraps2274=drawTraps2274;

function drawBlasts2274(){
  const blasts=state?.combat?.blasts;
  if(!blasts?.length)return;
  for(const b of blasts){
    if((window.fieldMotion?.areaPlate?.(ctx,b)??-1)>=0)continue;
    const u=Math.min(1,b.t/b.span);
    const rad=Math.max(18,b.r*(0.28+0.78*u));
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=(1-u)*0.82;
    const g=ctx.createRadialGradient(b.x,b.y-16,rad*0.1,b.x,b.y-16,rad);
    if(b.fire){
      g.addColorStop(0,'#fff5a8');g.addColorStop(0.45,'#ff7714');g.addColorStop(1,'rgba(180,25,0,0)');
    }else{
      g.addColorStop(0,'#ffffff');g.addColorStop(0.38,'#ffbc42');g.addColorStop(0.72,'#d94b16');g.addColorStop(1,'rgba(80,20,0,0)');
    }
    ctx.fillStyle=g;
    ctx.beginPath();ctx.ellipse(b.x,b.y-14,rad,rad*0.48,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=b.fire?'#ffcc44':'#ffe49e';ctx.lineWidth=3*(1-u);
    ctx.beginPath();ctx.ellipse(b.x,b.y-14,rad*0.92,rad*0.44,0,0,Math.PI*2);ctx.stroke();
    ctx.restore();
  }
}
window.drawBlasts2274=drawBlasts2274;
function paintCombat(){
  drawTraps2274();
  flash18(state.combat.action);
  maleMotion.flight(state.combat.action);
  drawBlasts2274();
  const c=state.combat;

  paintFloats16();
}
function paintRoute(){
  const c=state.combat;
  if(gridOn)(state.room?house:cells).forEach(cell=>drawHex(cell,'grid'));
  if(modal.open||motion20||gate18||(c.active&&c.turn!=='player'))return;
  // Authentic Fallout 1 & 2: red movement hex ONLY renders in Move mode — right-clicking to Pointer or Attack hides it immediately even mid-walk!
  if(yardMode16!=='move'||field.classList.contains('attack-mode')||field.classList.contains('skill-target'))return;
  const active=c.active&&c.turn==='player'&&!c.action&&!player.moving;
  const onPlayerFoot=pt=>!pt||(!player.moving&&(pt===player.cell||Math.hypot(pt.x-player.x,pt.y-player.y)<28));
  if(!field.classList.contains('pointing'))return;
  // Let roofCursor() draw the single live hex on top of an opaque closed roof so we never double-draw.
  if(worldMouse16&&typeof window.isOverClosedRoof2274==='function'&&window.isOverClosedRoof2274(worldMouse16))return;
  // Authentic Fallout 1 & 2: the red hex ALWAYS tracks the live mouse freely (both when idle AND while walking/running) — never locks to a destination!
  const live=pointer||worldMouse16;
  if(!live||onPlayerFoot(live))return;
  // Single authoritative hex draw (drawHex draws AP cost / red X cleanly in both combat & out-of-combat blocked tiles)
  drawHex(live,'active');
}

// Shared camera pivot. Keep the root fixed through toe-off and heel strike.
// Fit the two civilian sheets once, after applying the actor's individual
// size. Cached silhouettes pass through castFrame at their own density.
function castHeight(skin,h){
  return h*(skin==='PrimitiveFemale'||skin==='Vault13Female' ? .94 : skin==='Skirt' ? .955 : skin==='Vest' ? .94 : 1);
}
function castFrame(g,skin,row,pose,x,y,h,identity='',blit=combatPages.blit){
  h=castHeight(skin,h);
  if(cityCast.has(skin))return cityCast.frame(g,skin,row,pose,x,y,h);
  if(pose>=300&&pose<400&&humanFrames[skin])pose=maleMotion.legacy(pose);
  // Direct NPC and portrait draws also use the shared rifle.
  if(window.actorTakes)pose=window.actorTakes.carried(skin,pose);
  if(identity)g=Appearance.target(g,identity,skin,row,pose,blit);
  if(typeof pose==='string')return maleMotion.draw(g,skin,row,pose,x,y,h);
  if(pose>=400)return drawHands20(g,skin,row,pose,x,y,h);
  if(pose>=300)pose=0;
  if(skin==='Vault'&&pose>=109){
    const z=h/310,bank=pose>=200?art.reactions:pose>=119?art.kicks:art.strikes;
    const i=pose-(pose>=200?200:pose>=119?119:109);
    return combatPages.blit(g,bank.Vault,i*384,row*300,384,300,x-307.2*z,y-378*z,614.4*z,480*z);
  }
  if(pose>=200){
    const i=pose-200,z=h/310;
    return combatPages.blit(g,art.reactions[skin],i*320,row*300,320,300,
      x-256*z,y-(i===4?315:378)*z,512*z,480*z);
  }
  if(pose>=119){
    const z=h/310;
    return combatPages.blit(g,art.kicks[skin],(pose-119)*384,row*320,384,320,
      x-307.2*z,y-394*z,614.4*z,512*z);
  }
  if(pose>=110&&pose<=117){
    const z=h/310;
    return combatPages.blit(g,art.strikes[skin],(pose-110)*320,row*260,320,260,
      x-256*z,y-350*z,512*z,416*z);
  }
  if(pose>=100)pose=0;














  const img=art.cast[skin],cols=skin==='T51b'||skin==='Enclave'||skin==='Peasant'?9:17;
  const w=img.naturalWidth/cols,a=img.naturalHeight/6,z=h/310;
  blit(g,img,w*pose,a*row,w,a,x-z*160,y-z*326,320*z,368*z);
}
function toward(dx,dy){
  return (Math.round(Math.atan2(dy*2.31,dx)*3/Math.PI)+7)%6;
}
// Optional packed unarmed bake. Only the registered default head has
// corresponding pixels. NPCs and alternate faces own their original cells.
const vaultUnarmedBank=null;
const vaultUnarmedPages=[];
async function loadVaultUnarmed(){
  if(!vaultUnarmedBank)return;
  await Promise.all(Array.from({length:vaultUnarmedBank.count},async(_,i)=>{
    vaultUnarmedPages[i]=await loadImage('Unarmed Vault '+i,'art/V13U-'+i+'.webp',60000);
  }));
}
function vaultUnarmedCell(hero,skin,identity,pose,row){
  if(!vaultUnarmedBank||!hero||skin!=='Vault'||identity)return null;
  return vaultUnarmedBank.cells[pose]?.[row]??null;
}
function blitVaultUnarmed(g,cell,x,y,h){
  const [page,u,v,w,a,ox,oy,ppm]=cell;
  // Same six camera axes and floor pin as the packed source cells.
  const s=ppm===179?h/310:h/310*170/ppm;
  combatPages.blit(g,vaultUnarmedPages[page],u,v,w,a,x-ox*s,y-oy*s,w*s,a*s);
}
const shiftShadows=new Map();
const gatePoses=new Map();
function drawCast(skin,row,pose,x,y,h,hero=false,actorId='',npcIdentity=''){
  // The final rifle scoop on these suits leaves the support hand off the
  // stock. Use their seated grip for the actor, stencil and shadow together.
  // Keep the gear clock and logical pose unchanged.
  if(pose==='huntingRifle/Equip:5'&&(skin==='Metal'||skin==='Jacket'||skin==='Leather'))pose='huntingRifle/Idle:0';
  const identity=hero?state.appearance:Appearance.clean(npcIdentity);
  if(hero&&player.moving&&typeof pose==='string'&&pose.includes('/Walk:')){
    const [dx,dy]=maleMotion.stance(skin,row,pose,h);
    x+=dx;y+=dy;
  }
  const support=hero&&player.moving&&maleMotion.gait.adjust(skin,row,pose);
  if(support){pose=support[0];x+=support[1];y+=support[2]}
  // Preserve the logical pose for shadow, stencil callers and events.
  // Only castFrame needs the registered appearance alias for the raster.
  const unarmed=vaultUnarmedCell(hero,skin,identity,pose,row);
  const fast=hero&&typeof pose==='string'&&pose.includes('/Run:');
  if(fast){
    const [dx,dy]=maleMotion.runShift(row);
    x+=dx;y+=dy;
  }
  ctx.save();ctx.translate(fast||support?x:Math.round(x),fast||support?y:Math.round(y));
  if(typeof pose==='string'){
    const wound=hero&&pose==='body/Supine:0'&&maleMotion.wounded(state.combat);
    maleMotion.ground(ctx,skin,row,wound?'wound':pose,0,0,h);
  }
  if(typeof pose!=='string'||!maleMotion.shade(ctx,skin,row,pose,h)){
    const key=(unarmed?'v13u':identity||'')+':'+skin+':'+row+':'+pose;
    let shade=shiftShadows.get(key);
    if(!shade){
      shade=document.createElement('canvas');const large=typeof pose==='string';
      shade.width=large?432:192;shade.height=large?336:180;
      shade.ox=large?216:96;shade.oy=large?210:141.75;
      const g=shade.getContext('2d');
      if(unarmed)blitVaultUnarmed(g,unarmed,shade.ox,shade.oy,116.25);
      else castFrame(g,skin,row,pose,shade.ox,shade.oy,116.25,identity);
      g.globalCompositeOperation='source-in';g.fillStyle='#170f09';g.fillRect(0,0,shade.width,shade.height);
      if(shiftShadows.size>=192)shiftShadows.delete(shiftShadows.keys().next().value);
      shiftShadows.set(key,shade);
    }
    ctx.save();ctx.globalAlpha=.44;ctx.transform(.97,-.055,-.57,.225,0,-.016*h);
    const z=h/116.25;window.actorGround2274(ctx,()=>ctx.drawImage(shade,-shade.ox*z,-shade.oy*z,shade.width*z,shade.height*z));
    ctx.restore();
    ctx.save();ctx.scale(1,.37);window.actorGround2274(ctx,()=>glow(0,0,castHeight(skin,h)*.34,'#100902',.77));ctx.restore();
  }

  // Keep the exact animation cell used for the person, including unscripted
  // walks and the keeper facing the player, for the foreground silhouette.
  if(!hero&&actorId)gatePoses.set(actorId,{skin,row,pose,x:Math.round(x),y:Math.round(y),h,identity});
  if(hero&&state?.sneak)ctx.globalAlpha=.62;
  if(unarmed)blitVaultUnarmed(ctx,unarmed,0,0,h);
  else castFrame(ctx,skin,row,pose,0,0,h,identity);
  if(hero&&typeof pose==='string')maleMotion.discharge(ctx,skin,row,pose,h,state.combat.action);
  ctx.restore();
}



// === Build 37 Module 10 ===
const $=s=>document.querySelector(s),field=$('#field'),canvas=$('#scene'),ctx=canvas.getContext('2d'),world=$('#world');
const audio=new Soundscape(), art={};

const targets={
 dose:{name:'Stimpak',label:'Pick up Stimpak',examine:'A sealed Stimpak lies in the dust.',x:411,y:661,box:[378,629,444,694],anchor:[411,671]},
 cache:{examine:'A canvas flap sticks out under one of the lids.',label:'Search the drums',x:1515,y:660,box:[1364,681,1672,868],anchor:[1300,727]},
 pump:{examine:'Steam escapes around the handwheel. There are two gauges.',label:'Inspect pump',x:367,y:329,box:[64,213,446,528],anchor:[478,541]},
 keeper:{examine:'Her gauntlet has worn the paint off the doorframe.',label:'Talk to Ma Tibbett',x:1036,y:291,box:[967,328,1105,555],anchor:[883,564]},
 hatch:{examine:'The keeper’s key fits the service doors.',label:'Enter the pump house',x:995,y:225,box:[887,157,1164,366],anchor:[823,427]},
 console:{examine:'Two painted pipes lead east from the console.',label:'Use terminal',x:1480,y:314,box:[1407,339,1580,602],anchor:[1357,627]}
};
// Keep the work stations at the apron edges, clear of the walkable hexes.
// id, skin, name, examination, first x, last x, feet, conversation cell, delay, size
const stations=[
 ['cook','Vest','Dottie Tibbett','Half a dozen meal tickets stick out of her vest.',162,300,586,[285,631],4.3,.87],
 ['fitter','Vault','Two-Tap','The blue suit has a crescent of black grease across one cuff.',536,689,367,[663,431],1.8,.94],
 ['clerk','Skirt','Nurse Ceniceros','She carries an empty specimen jar marked VENOM.',1178,1310,476,[1167,551],6.8,.86]
];
const crew=stations.map(([id,skin,name,examine,lo,hi,feet,anchor,delay,scale])=>{
  const t=targets[id]={id,skin,appearance:skin==='Vault'?'A':'',name,examine,lo,hi,feet,anchor,delay,scale,label:'Talk to '+name};
  resetWorker(t);return t;
});
function resetWorker(t){
  t.lesson=null;t.dir=t.id==='clerk'?-1:1;t.x=t.dir>0?t.lo:t.hi;t.wait=t.delay;
  t.stride=0;t.pose=0;t.row=t.dir>0?2:3;
  const h=148*(t.scale||.9),half=Math.max(44,h*.34);
  t.y=t.feet-h-30;t.box=[t.x-half,t.feet-h-18,t.x+half,t.feet+16];
}
function placeWorker(t){
  const h=castHeight(t.skin,armorSize*t.scale),half=Math.max(44,h*.34);
  t.y=t.feet-h-30;t.box=[t.x-half,t.feet-h-18,t.x+half,t.feet+16];
  const lx=Math.round(t.x),ly=Math.round(gridOn?t.y:t.feet-h*.5);
  if(t.marker._lx!==lx){t.marker._lx=lx;t.marker.style.left=lx+'px';}
  if(t.marker._ly!==ly){t.marker._ly=ly;t.marker.style.top=ly+'px';}
}
// This actor participates only in the depth-sorted paint list. No marker or occupied cell.
const walker19={skin:'Peasant',lo:740,hi:906,feet:491,scale:.91};
function resetWalker19(){
 const t=walker19;
 Object.assign(t,{x:t.lo,dir:1,phase:0,pose:0,row:2,pause:.42});
}
window.holdNpcPatrol2274=function holdNpcPatrol2274(id,seconds=2.2){
  if(!id||inBattle())return;
  const clean=String(id).replace(/^zactor:/,'');
  if(clean==='walker21'){
    walker19.pause=Math.max(walker19.pause||0,seconds);
    walker19.pose=0;
    return;
  }
  const cw=crew.find(w=>w.id===clean);
  if(cw){cw.wait=Math.max(cw.wait||0,seconds);cw.pose=0;return;}
  const za=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.zoneActors?.find(a=>a.id===clean);
  if(za){
    za._holdUntil=Math.max(za._holdUntil||0,now+seconds);
    za._movingPose=0;
  }
};
function walkYard19(dt){
 const t=walker19;
 const wt=state?.npcCombat?.[npcKey('processingGate','walker21')];
 if(wt&&(wt.dead||wt.hostile||wt.moved))return;
 if(plan==='walker21'||plan==='steal:walker21'||tracked==='walker21'||dist(player.x-t.x,player.y-t.feet)<130){
  t.row=toward(player.x-t.x,player.y-t.feet);t.pose=0;return;
 }
 if(inBattle()||modal.open||gate18||state.room||reduced||gridOn)return;
 if(t.pause>0){
  t.pause=Math.max(0,t.pause-dt);
  if(t.pause===0)t.row=t.dir>0?1:4;
  return;
 }
 // Authentic Fallout 2 stroll cadence (~64 px/s) locked to the sheet's true stride cycle (no sprinting or foot-sliding).
 const span=Math.max(1,t.hi-t.lo);
 const steps=(t.skin==='T51b'||t.skin==='Enclave'||t.skin==='Peasant')?8:16;
 const stridePx=74*(t.scale||.91);
 t.row=t.dir>0?1:4;
 t.phase=Math.min(1,t.phase+(64*dt)/span);
 t.x=t.lo+span*(t.dir>0?t.phase:1-t.phase);
 t.pose=1+(Math.floor(((t.phase*span)/stridePx)*steps)%steps);
 if(t.phase>=1){
  t.pose=0;t.phase=0;t.dir*=-1;t.row=t.dir===1?2:3;
  t.pause=t.dir===1?3.1:2.4;
 }
}
function paintWalker19(){
 const t=walker19;
 const wt=getNpcCombatant('walker21','processingGate');
 if(wt&&(wt.dead||wt.prone||wt.ko||wt.attackPose||wt.hitT>0||wt.movingPose||workerResponse(wt)!==null)){
  return drawHumanCombatant(wt,wt.x,wt.y,armorSize*t.scale,false,false);
 }
 drawCast(t.skin,t.row,t.pose,t.x,t.feet,armorSize*t.scale,false,'walker21',window.SERVANTS_NPCS.walker.appearance);
}

function workShift(dt){
  walkYard19(dt);
  for(const t of crew){
    const ct=state?.npcCombat?.[npcKey('processingGate',t.id)];
    if(ct&&(ct.dead||ct.hostile||ct.moved)){t.lesson=null;t.pose=0;continue;}
    if(t.lesson&&!inBattle()){
      const a=t.lesson;a.age+=dt;
      t.row=t.x>620?4:1;t.pose=100+clipFrame(a.kind,a.age/a.span);
      if(a.age>=a.span){t.pose=0;t.lesson=null}
      continue;
    }
    if(inBattle())t.lesson=null;
    if(inBattle()||plan==="steal:"+t.id||plan===t.id||tracked===t.id||dist(player.x-t.x,player.y-t.feet)<130){
      t.row=toward(player.x-t.x,player.y-t.feet);t.pose=0;continue;
    }
    if(reduced||gridOn){t.pose=0;continue}
    if(t.wait>0){t.wait-=dt;t.pose=0;t.row=t.dir>0?2:3;continue}
    const span=Math.max(1,t.hi-t.lo);
    const steps=(t.skin==='T51b'||t.skin==='Enclave'||t.skin==='Peasant')?8:16;
    const stridePx=74*(t.scale||.9);
    t.stride=Math.min(1,t.stride+(56*dt)/span);
    const u=t.dir>0?t.stride:1-t.stride;
    t.x=t.lo+u*span;t.row=t.dir>0?1:4;
    t.pose=1+(Math.floor(((t.stride*span)/stridePx)*steps)%steps);
    if(t.stride===1){t.stride=0;t.dir*=-1;t.wait=4.8+t.delay*.72}
    placeWorker(t);
  }
}
const npc={x:1036,y:540};
let lastWidth=0,lastHeight=0;
let now=0,sceneScale=1,offsetX=0,offsetY=0,pan=0,gridOn=false,hintTimer,tracked='',pointer,swipe,ready=false,player,plan,route,particles,previous=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const limit=(x,low,high)=>Math.max(low,Math.min(high,x));
// Authentic Fallout 2 trimetric projection (yaw 30 deg, pitch 25.66 deg, sin(phi) = sqrt(3)/4 = 0.433):
// 1 / sin(25.66 deg) = 2.3094; at 84px horizontal hex step, vertical row step is (3/8)*84 = 31.5 -> 32px.
const HEX_DX=84,HEX_DY=32,HEX_RX=48.5,HEX_RY=21.33;
// Actor sheets use the Mapper's double-size (24 units per row) basis.
// One registration for every playable grid. Individual rigs, clothes and
// creatures still apply their own scale and signed ground pin at draw time.
const WORLD_ACTOR_HEIGHT=Math.round(148*HEX_DY/(2*12));
let armorSize=WORLD_ACTOR_HEIGHT;
const dist=(x,y)=>Math.hypot(x,y*2.31);
const inside=(x,y)=>{
  const border=[[81,620],[292,562],[460,489],[477,355],[598,366],[681,411],[888,386],[1112,417],[1290,481],[1364,520],[1364,615],[1535,660],[1340,754],[1230,824],[311,824],[181,705],[78,664]];
  let hit=false;
  for(let i=0,j=border.length-1;i<border.length;j=i++){
    const [a,b]=border[i],[c,d]=border[j];
    if((b>y)!=(d>y) && x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return hit && dist(x-npc.x,y-npc.y)>123;
};
// Pointy-top hexes in authentic Fallout 2 trimetric coordinates (84x32 step, 32:12 ratio). Odd rows move half a tile.
const cells=[];
for(let row=0;row<=16;row++) for(let col=0;col<19;col++){
  const x=75+col*HEX_DX+(row%2)*(HEX_DX/2),y=351+row*HEX_DY;
  if(inside(x,y))cells.push({x,y,col,row});
}
cells.forEach(c=>c.near=cells.filter(b=>b!==c&&Math.abs(c.y-b.y)<=HEX_DY+2&&Math.abs(c.x-b.x)<=HEX_DX+2));
const nearest=(x,y)=>cells.reduce((a,b)=>dist(b.x-x,b.y-y)<dist(a.x-x,a.y-y)?b:a);
for(const [id,t] of Object.entries(targets)){
  t.cell=nearest(...t.anchor);
  const m=document.createElement('button');
  m.className='mark'; m.dataset.id=id;m.setAttribute('aria-label',t.label);
  m.style.left=t.x+'px';m.style.top=t.y+'px';m.onclick=()=>go(id);
  m.onfocus=()=>{
    if(!ready||!m.matches(':focus-visible'))return;
    // Center off-screen targets when keyboard navigation crosses the yard.
    field.scrollLeft=field.scrollTop=0;
    const mid=field.clientWidth/2;
    if(Math.abs(t.x*sceneScale+offsetX-mid)>mid-28){pan=(836-t.x)*sceneScale;fit()}
    hint(id,true);
  };
  m.onblur=()=>hint('');$('#markers').append(m);t.marker=m;
}
// Doorway transition. Keep the outdoor graph, actors and loot intact.
const house=[];
for(let row=0;row<16;row++)for(let col=0;col<19;col++){
  const x=75+col*HEX_DX+(row%2)*(HEX_DX/2),y=391+row*HEX_DY;
  if(y>=380+Math.max(0,745-x,x-965)*.46&&y<=831&&x>153&&x<1530)house.push({x,y,row,col});
}
for(const c of house)c.near=house.filter(b=>b!==c&&Math.abs(c.y-b.y)<=HEX_DY+2&&Math.abs(c.x-b.x)<=HEX_DX+2);
const indoors=(x,y)=>house.reduce((a,b)=>dist(b.x-x,b.y-y)<dist(a.x-x,a.y-y)?b:a);
const fittings={
 hatch:{x:866,y:187,box:[719,56,1020,368],cell:indoors(845,420),label:'Return to the yard',examine:'Sunlight slips under the doors.'},
 pump:{x:367,y:352,box:[100,104,520,499],cell:indoors(437,558),label:'Adjust rain tank',examine:'The gauge is marked in bars.'},
 console:{x:1295,y:260,box:[1170,244,1420,455],cell:indoors(1260,550),label:'Read maintenance log',examine:'A green cursor blinks on the service screen.'}
};
const yardProps=Object.fromEntries(Object.keys(fittings).map(id=>[id,Object.fromEntries(Object.keys(fittings[id]).map(k=>[k,targets[id][k]]))]));
function setArea(room){
  cameraY22=null;
  if(state.room!==room&&state.combat?.death){
    delete state.combat.death;delete state.combat.faceDown;
    state.combat.action=null;state.combat.turn='free';
  }
  state.room=room;
  field.setAttribute('aria-label',room?'Servant Processing Annex':'Servant Processing Gate');
  if(art.yard){
    const plate=$('#plate');
    plate.src=(room?art.room:art.yard).src;
    plate.alt=room?'Rain tank on the left, exit in the center, maintenance log on the right.':'A red valve to the left of the station doors and a green terminal to the right.';
  }
  for(const [id,t] of Object.entries(targets)){
    if(fittings[id])Object.assign(t,room?fittings[id]:yardProps[id]);
    t.marker.style.display=room&&!fittings[id]?'none':'';
    t.marker.setAttribute('aria-label',t.label);
  }
  $('#enemy').style.display=room?'none':'';syncDose20();renderDrops21();syncSky21();Ambient21.sync();
  placeTargets();
}
function crossDoor(room){
  hide();
  if(room)state.outside=player.cell;
  const cell=room?indoors(845,465):state.outside;
  setArea(room);
  maleMotion.cancelRoute();
  Object.assign(player,{cell,x:cell.x,y:cell.y,phase:0,step:-1,moving:false,dir:1,row:1});
  route=[];particles=[];pointer=null;plan=null;pan=(836-cell.x)*sceneScale;fit();
  audio.play('door');syncMusicZone16();
  update(room?(state.reserve?'Rain tank running. Doors lead outside.':!state.tag?'Pump house · Check the green screen.':objective()[0]):state.reserve?'Both tanks ready. Use the yard terminal.':'Back in the yard. '+objective()[0]);
}
function findPath(a,b,blocked=null){
  const checkedEdges=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.mapper;
  if(checkedEdges?.path)return checkedEdges.path(a,b,blocked);
  const todo=[a], from=new Map([[a,null]]);
  for(let n=0;n<todo.length;n++){
    const u=todo[n];if(u===b)break;
    const next=u.near.slice().sort((p,q)=>dist(p.x-b.x,p.y-b.y)-dist(q.x-b.x,q.y-b.y));
    for(const v of next)if(v!==blocked&&!from.has(v)&&(checkedEdges||!window.traceWall(u,v))&&
      !rats.occupies(v)&&!(a===player.cell&&inBattle()&&yardDog.occupies(v))){todo.push(v);from.set(v,u)}
  }
  if(!from.has(b))return [];
  let path=[];for(let v=b;v!==a;v=from.get(v))path.unshift(v);
  return path;
}
function resetField(){
  window.rocketFlights.clear();
  window.impactMotion.clear();
  if(state?.combat)rocketImpacts.delete(state.combat);
  // Both starts are six walkable hexes from the radscorpion. On a phone,
  // use the upper diagonal to keep the courier and the keeper in view.
  const portrait=field.clientWidth<field.clientHeight;
  const start=portrait?nearest(705,551):nearest(570,692);
  player={x:start.x,y:start.y,cell:start,dir:1,row:1,moving:false,running:false,phase:0,step:-1};
  setArea(false);crew.forEach(resetWorker);resetWalker19();route=[];particles=[];plan=null;pointer=null;pan=portrait?(836-(start.x+npc.x)/2)*sceneScale:0;setSize(armorSize);hint('');
}
let cameraY22=null;
// Camera movement stays in screen space. fit() bounds the view to the plate.
const keys26=new Set();
let edge26=null,prevPan26=0;
function canPanDir2274(hx,vy){
 const W=window.WORLD_W||1672,H=window.WORLD_H||941;
 const vw=field.clientWidth,vh=field.clientHeight;
 const lim=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.mapper?.limitView;
 let canX=false,canY=false;
 if(hx<0&&vw+.5<W*sceneScale&&offsetX<-.5)canX=true;
 if(hx>0&&vw+.5<W*sceneScale&&offsetX+W*sceneScale>vw+.5)canX=true;
 if(vy<0&&vh+.5<H*sceneScale&&offsetY<-.5)canY=true;
 if(vy>0&&vh+.5<H*sceneScale&&offsetY+H*sceneScale>vh+.5)canY=true;
 if(lim&&(canX||canY)&&sceneScale>0){
  const cx=W/2-pan/sceneScale,cy=cameraY22,width=vw/sceneScale,height=vh/sceneScale;
  if(canX){
   const probe=lim(cx+hx*8,cy,width,height,player);
   if(Math.abs(probe.x-cx)<.5)canX=false;
  }
  if(canY){
   const probe=lim(cx,cy+vy*8,width,height,player);
   if(Math.abs(probe.y-cy)<.5)canY=false;
  }
 }
 return canX||canY;
}
function syncPanBlocked2274(){
 if(!edge26){delete field.dataset.panBlocked;return}
 field.dataset.panBlocked=canPanDir2274(edge26.x,edge26.y)?'0':'1';
}
window.canPanDir2274=canPanDir2274;
window.syncPanBlocked2274=syncPanBlocked2274;
function setPanEdge27(hx,vy){if(!hx&&!vy){delete field.dataset.panEdge;delete field.dataset.panBlocked;return}field.dataset.panEdge=(vy<0?'n':vy>0?'s':'')+(hx<0?'w':hx>0?'e':'');field.dataset.panBlocked=canPanDir2274(hx,vy)?'0':'1';clearSight()}
function stopPan26(){edge26=null;keys26.clear();prevPan26=0;delete field.dataset.panEdge;delete field.dataset.panBlocked}
function panAllowed26(){
 return ready&&!document.hidden&&!modal.open&&!gate18&&!motion20&&!yardMenuOpen16&&
  !swipe&&!state.ending;
}
function panBy26(dx,dy){
 const x=offsetX,y=offsetY;
 if(field.clientWidth+.1>=1672*sceneScale)dx=0;
 if(field.clientHeight+.1>=941*sceneScale)dy=0;
 if(!dx&&!dy){syncPanBlocked2274();return}
 pan-=dx;cameraY22+=dy/sceneScale;fit();
 syncPanBlocked2274();
 if(x===offsetX&&y===offsetY)return;
 pointer=null;worldMouse16=null;clearSight();hint('');previewAP16(0);
}
function scrollMap26(ms){
 if(!edge26&&!keys26.size)return;
 if(!panAllowed26()){stopPan26();return}
 const dt=Math.min(50,ms-(prevPan26||ms));prevPan26=ms;
 const a=keys26.size?[Number(keys26.has('ArrowRight'))-Number(keys26.has('ArrowLeft')),
  Number(keys26.has('ArrowDown'))-Number(keys26.has('ArrowUp'))]:ms>=edge26.after?[edge26.x,edge26.y]:[0,0];
 const speed=dt*.64*sceneScale;
 if(a[0]||a[1])panBy26(a[0]*speed,a[1]*speed);
 else if(edge26)syncPanBlocked2274();
}
window.addEventListener('keydown',e=>{
 if(!/^Arrow(Left|Right|Up|Down)$/.test(e.key)||e.ctrlKey||e.metaKey||e.altKey||!panAllowed26())return;
 e.preventDefault();edge26=null;
 if(!keys26.has(e.key)){
  keys26.add(e.key);
  const step=36*sceneScale;
  panBy26(e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0,e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0);
 }
},true);
window.addEventListener('keyup',e=>keys26.delete(e.key),true);
window.addEventListener('blur',stopPan26);
window.addEventListener('pointerdown',stopPan26,true);
window.addEventListener('resize',stopPan26);
document.addEventListener('visibilitychange',stopPan26);
window.addEventListener('pointermove',e=>{
 if(e.buttons||e.pointerType!=='mouse'||!panAllowed26()){edge26=null;delete field.dataset.panEdge;delete field.dataset.panBlocked;return}
 const r=field.getBoundingClientRect(),x=e.clientX,y=e.clientY;
 const hx=x<r.left+14?-1:x>=r.right-14?1:0;
 const vy=y<r.top+14?-1:(y>=r.bottom-14&&y<=r.bottom||y>=innerHeight-10)?1:0;
 if((!hx&&!vy)||(y>r.bottom&&!vy)){edge26=null;delete field.dataset.panEdge;delete field.dataset.panBlocked;return}
 if(edge26?.x!==hx||edge26?.y!==vy){edge26={x:hx,y:vy,after:performance.now()+130};setPanEdge27(hx,vy);}
 else syncPanBlocked2274();
},true);
document.documentElement.addEventListener('pointerleave',()=>{edge26=null;delete field.dataset.panEdge;delete field.dataset.panBlocked});
field.addEventListener('wheel',e=>{
 if(!panAllowed26()||e.ctrlKey||e.metaKey)return;
 e.preventDefault();edge26=null;
 const delta=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?24:1);
 if(field.clientWidth+.1<(window.WORLD_W||1672)*sceneScale)panBy26(delta,0);else panBy26(0,delta);
},{passive:false});

// The classic 380 px playfield shows 380/12 row intervals. Only the
// height above the HUD sets magnification. Wider fields reveal more map.
function fitWorldCamera(limitView){
  const {width:w,height:h}=field.getBoundingClientRect();
  if(!w||!h)return;
  const W=window.WORLD_W||1672,H=window.WORLD_H||941;
  sceneScale=h*12/(380*HEX_DY);
  const width=w/sceneScale,height=h/sceneScale;
  const resized=lastWidth!==w||lastHeight!==h;
  if(cameraY22==null||resized)cameraY22=player?player.y-armorSize*.42:H/2;
  if(player&&resized)pan=(W/2-player.x)*sceneScale;
  lastWidth=w;lastHeight=h;

  // A short axis stays centred even if a survey stop suggests another
  // centre. Keep the stored pan at the stop for immediate reversal.
  const maxPan=Math.max(0,(W*sceneScale-w)/2),half=Math.min(height,H)/2;
  pan=limit(pan,-maxPan,maxPan);
  cameraY22=limit(cameraY22,half,H-half);
  if(limitView){
    const center=limitView(W/2-pan/sceneScale,cameraY22,width,height,player);
    pan=limit((W/2-center.x)*sceneScale,-maxPan,maxPan);
    cameraY22=limit(center.y,half,H-half);
  }
  offsetX=(w-sceneScale*W)/2+pan;
  offsetY=h/2-sceneScale*cameraY22;
  world.style.transform='translate('+offsetX+'px,'+offsetY+'px) scale('+sceneScale+')';
}
function fit(){
  fitWorldCamera();
  for(const t of Object.values(targets))t.marker.style.scale=Math.max(.79,Math.min(1.7,.79/sceneScale));
}
// With the grid closed, center each accessible button in the actual
// hit region. The map's floating indicators sit above the objects.
function placeTargets(){
  for(const t of Object.values(targets)){
    const [l,t0,r,b]=t.box;
    t.marker.style.left=(gridOn?t.x:(l+r)/2)+'px';
    t.marker.style.top=(gridOn?t.y:(t0+b)/2)+'px';
  }
}
function setSize(n,paint=true){
  armorSize=n;crew.forEach(placeWorker);
  targets.keeper.y=npc.y-n-34;
  targets.keeper.box=[npc.x-.31*n,npc.y-n,npc.x+.31*n,npc.y+12];
  placeTargets();
  fit();window.resizeZoneActors?.();positionFoe();if(ready&&paint)renderScene16();
}
function hint(id,instant=false){
  if(id&&tracked===id&&!instant)return;
  clearTimeout(hintTimer);tracked=id;
  const line=$('#hint');line.hidden=true;$('#oldline').hidden=false;
  if(!id)return;
  const draw=()=>{
    if(tracked!==id||$('#modal').open)return;
    const combatant=resolveTargetById(id);
    if(combatant&&(combatant.isFoe||combatant.dead||combatant.hostile||yardMode16==='attack'||field.classList.contains('attack-mode'))){
      line.textContent=targetStatus(combatant);
    }else if(id.startsWith('zactor:')){
      const a=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.zoneActors?.find(v=>v.id===id.slice(7));
      line.textContent=a?.label||a?.name||id.slice(7);
    }else{
      line.textContent=id==='enemy'?targetStatus():id==='walker21'?'Talk to Roxy':id.startsWith('__drop:')?('Pick up '+(goods[state.drops?.[Number(id.slice(7))]?.id]?.name||'item')):targets[id]?.label||id;
    }
    line.hidden=false;$('#oldline').hidden=true;
  };
  if(instant)draw();else hintTimer=setTimeout(draw,215);
}
function navigate(cell,id='',exit){
  if(state?.story?.imprisoned)return warn('Cell B is sealed. Speak to Barkus or inspect the force-field relay.');
  if(motion20||gate18||(id==='dose'&&state.room))return;
  if(!ready||state.hp<=0||state.ending||$('#modal').open)return;
  startAudio();hint('');
  if(inBattle()){
    if(!canManage())return;
    if(id==='cache')return queueCombatLoot2274(cell,()=>inspectCache(),160,true);
    if(state.room&&id==='console')return queueCombatLoot2274(cell,()=>houseAction('console'),160,true);
    if(id==='enemy'&&!foeAlive())return queueCombatLoot2274(cell,()=>openLoot(),152,true);
    if(typeof id==='string'&&id.startsWith('npcloot:')){
      const t=state.npcCombat?.[id.slice(8)];
      if(t?.dead)return queueCombatLoot2274(cell,()=>openNpcCorpseLoot(t),152,true);
    }
    if(typeof id==='string'&&id.startsWith('__drop:')){
      const idx=Number(id.slice(7));
      return queueCombatLoot2274(cell,()=>pickupDrop21(idx),152,false);
    }
    if(id)return warn('Finish combat to interact.');
    if(exit&&player.cell===cell){
      window.armCrossing2274(route,exit,cell);
      return window.finishCrossing2274(route);
    }
    let p=accessiblePath(player.cell,cell);
    if(exit&&!p.length)return warn('No path to that crossing.');
    if(!p.length&&cell!==player.cell)p=closePath(player.cell,cell)||[];
    return moveCombat(p,true,exit);
  }
  const origin=player.moving&&route.length?route[0]:player.cell;
  const corpse=id==='enemy'?searchableCorpse(state):null;
  if(id==='enemy'&&(!corpse||corpse.cell!==cell))return;
  let rest;
  // Stop within reach of remains or a blocked station interaction. A body
  // is walkable, so a courier already standing over it can search in place.
  if(id==='dose'||(typeof id==='string'&&id.startsWith('npcloot:'))){
    rest=origin===cell?[]:(accessiblePath(origin,cell).length?accessiblePath(origin,cell):closePath(origin,cell));
    if(!rest)return warn('No path to that spot.');
  }else if(corpse||(id&&foeAlive()&&cell===state.combat.foe.cell)){
    rest=origin===cell?[]:closePath(origin,cell);
    if(!rest)return warn('No path to that spot.');
  }else{
    rest=accessiblePath(origin,cell);
    if(exit&&origin!==cell&&!rest.length)return warn('No path to that crossing.');
    if(!exit&&rest.length&&rest.some(c=>window.isPointOnExit2274?.(c))){
      const clear=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.mapper?.localPath?.(origin,cell,foeAlive()?state.combat.foe.cell:null);
      if(clear?.length&&clear.length<=rest.length+2)rest=clear;
    }
    if(origin!==cell&&!rest.length)rest=closePath(origin,cell)||[];
    if(origin!==cell&&!rest.length)return;
  }
  plan=corpse?{corpse}:id;
  route=origin===player.cell?rest:[origin,...rest];
  if(exit)window.armCrossing2274(route,exit,cell);
  if(!route.length){arrive();return}
  if(!player.moving){previous=performance.now();player.phase=0;maleMotion.beginStep()}
  player.moving=true;
}
function arrive(){
  maleMotion.finishStep();
  player.moving=false;player.running=false;player.step=-1;if(typeof stopFootstep29==='function')stopFootstep29();
  if(window.finishCrossing2274?.(route))return;
  if(inBattle()){
    frameDuel();positionFoe();syncAttackMode();
    if(state.combat.pendingLoot){
      const fn=state.combat.pendingLoot;
      state.combat.pendingLoot=null;
      fn();
    }
    return;
  }
  if(plan?.skillUse){const {skillUse}=plan;plan=null;return skillUse()}
  if(typeof plan==='string'&&plan.startsWith('steal:')){
    const ref=plan.slice(6);plan=null;
    const actor=resolveStealTarget22(ref);
    if(actor){
      const view=toward(actor.x-player.x,actor.y-player.y);
      player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
      return pockets22(actor);
    }
    return;
  }
  if(typeof plan==='string'&&plan.startsWith('npcloot:')){
    const key=plan.slice(8);plan=null;
    const t=state.npcCombat?.[key];
    if(t&&t.dead){
      const view=toward(t.x-player.x,t.y-player.y);
      player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
      openNpcCorpseLoot(t);
    }
    return;
  }
  if(plan?.corpse){
    const f=plan.corpse;plan=null;
    if($('#modal').open||f!==searchableCorpse(state))return;
    if(player.cell!==f.cell){
      if(!player.cell.near.includes(f.cell))return;
      player.dir=Math.sign(f.x-player.x)||player.dir;
      player.row=Math.sign(f.y-player.y);
    }
    if(!reduced&&playMotion37('pickup',()=>{},()=>{if(!$('#modal').open&&f===searchableCorpse(state))openLoot()}))return;
    openLoot();return;
  }
  if(typeof plan==='string'&&plan.startsWith('__drop:')){
    const idx=Number(plan.slice(7));plan=null;pickupDrop21(idx);return;
  }
  if(plan==='walker21'){
    plan=null;if(tryFieldSkill('walker21'))return;
    const wt=getNpcCombatant('walker21','processingGate');
    if(wt?.dead)return openNpcCorpseLoot(wt);
    const view=toward(walker19.x-player.x,walker19.feet-player.y);
    player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
    talkWalker21();return;
  }
  if(plan){
    const t=targets[plan];
    const view=toward(t.x-player.x,t.y-player.y);
    player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
    const id=plan;plan=null;yardAction20(id);
  }else plan=null;
}
// Authentic Fallout 2 360° NPC conversation approach: talk from any open adjacent angle (never jammed from the front!),
// falling back to authored walk-up anchors for counter-blocked NPCs like bartenders and clerks.
window.bestTalkCell2274=function bestTalkCell2274(actorPos,fallbackAnchor=null,originCell=null){
  const origin=originCell||player.cell;
  if(!origin||!actorPos)return fallbackAnchor?activeNearest(...fallbackAnchor):null;
  const anchorCell=fallbackAnchor?activeNearest(...fallbackAnchor):null;
  if((localRange(origin,actorPos)<=1.65&&!window.traceChannel(origin,actorPos,'interact'))||
     (anchorCell&&origin===anchorCell&&dist(origin.x-actorPos.x,origin.y-actorPos.y)<=215)){
    return origin;
  }
  const grid=activeGrid();
  const around=grid.filter(p=>localRange(p,actorPos)<=1.65&&localRange(p,actorPos)>.35&&!window.traceChannel(p,actorPos,'interact'));
  const pickBest=list=>{
    let best=null,bestLen=Infinity,bestDist=Infinity;
    for(const p of list){
      const path=p===origin?[]:accessiblePath(origin,p);
      if(p!==origin&&!path.length)continue;
      const d=localRange(p,actorPos);
      if(path.length<bestLen||(path.length===bestLen&&d<bestDist)){
        best=p;bestLen=path.length;bestDist=d;
      }
    }
    return best;
  };
  const freeAround=around.filter(p=>p===origin||freeGround(p,null));
  const found=pickBest(freeAround)||pickBest(around);
  if(found)return found;
  if(anchorCell&&(anchorCell===origin||accessiblePath(origin,anchorCell).length))return anchorCell;
  return anchorCell||activeNearest(actorPos.x,actorPos.y);
};
function go(id){
  if(ACTIVE_ZONE_ID==='processingGate'&&state.story?.workStreet&&
     ['keeper','dose','cache','hatch','pump','console'].includes(id))return;
  if(motion20||gate18||tryFieldSkill(id))return;
  const atkCursor=yardMode16==='attack'||field.classList.contains('attack-mode');
  const combatant=resolveTargetById(id);
  if(combatant){
    if(combatant.isDog||combatant.isRat||combatant.isWild)return window.triggerZoneActorClick(combatant.id);
    if(combatant.isFoe){
      if(!ready||$('#modal').open)return;
      if(combatant.hp>0)return attackTarget(false,combatant);
      if(inBattle())return queueCombatLoot2274(combatant.cell,()=>openLoot(),152,true);
      navigate(combatant.cell,'enemy');
      return;
    }
    if(combatant.dead){
      const dest=activeNearest(combatant.x,combatant.y);
      if(!dest)return;
      if(inBattle())return queueCombatLoot2274(dest,()=>openNpcCorpseLoot(combatant),152,true);
      if(dist(player.x-combatant.x,player.y-combatant.y)<=145)return openNpcCorpseLoot(combatant);
      return navigate(dest,'npcloot:'+combatant.key);
    }
    if(atkCursor)return attackTarget(false,combatant);
    if(combatant.hostile){
      if(inBattle())return warn('Switch to Attack cursor (Right-click or weapon slot) to target '+combatant.name+'.');
      return startCombat(true,combatant);
    }
    if(inBattle())return warn('Switch to Attack cursor (Right-click or weapon slot) to target '+combatant.name+', or press Enter to end combat.');
    if(id.startsWith('zactor:')){
      const a=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.zoneActors?.find(v=>v.id===id.slice(7));
      if(a&&typeof window.triggerZoneActorClick==='function')return window.triggerZoneActorClick(a.id);
      return;
    }
  }
  if(id==='walker21'){
    if(state.room)return warn('Return to the yard first.');
    window.holdNpcPatrol2274?.('walker21',10);
    const wPos={x:walker19.x,y:walker19.feet};
    if(localRange(player,wPos)<=1.65&&!window.traceChannel(player,wPos,'interact')){
      const view=toward(walker19.x-player.x,walker19.feet-player.y);
      player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
      if(tryFieldSkill('walker21'))return;
      return talkWalker21();
    }
    const wDest=window.bestTalkCell2274(wPos,[walker19.x,walker19.feet+24]);
    return navigate(wDest||nearest(walker19.x,walker19.feet+24),'walker21');
  }
  if(id.startsWith('__drop:'))return pickupDrop21(Number(id.slice(7)));
  if(state.room&&!fittings[id])return warn('Return to the yard first.');
  if(id!=='enemy'){
    if(['keeper','cook','fitter','clerk'].includes(id)){
      window.holdNpcPatrol2274?.(id,10);
      const moved=state.npcCombat?.[npcKey('processingGate',id)];
      const live=moved?.moved?moved:id==='keeper'?npc:crew.find(w=>w.id===id)||targets[id];
      const dest=window.bestTalkCell2274({x:live.x,y:live.y},moved?.moved?null:targets[id].anchor);
      if(dest===player.cell){
        const view=toward(live.x-player.x,live.y-player.y);
        player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
        return yardAction20(id);
      }
      if(dest)return navigate(dest,id);
    }
    const moved=state.npcCombat?.[npcKey('processingGate',id)];
    return navigate(moved?.moved?nearest(moved.x,moved.y+24):targets[id].cell,id);
  }
}
function locate(e){
  const box=field.getBoundingClientRect();
  const x=(e.clientX-box.left-offsetX)/sceneScale,y=(e.clientY-box.top-offsetY)/sceneScale;
  if(x<0||y<0||x>(window.WORLD_W||1672)||y>(window.WORLD_H||941))return {outside:true};
  if(!state.room&&window.ACTIVE_ZONE_ID==='processingGate'&&e.target.closest('#enemy'))return {id:'enemy'};
  if(yardMode16!=='attack'){const _di=hitDrop21(x,y);if(_di>=0)return {id:'__drop:'+_di};}
  // Hit-test present companions so Attack Crosshair & Command Arrow work cleanly on party members
  if(typeof companionsPresentHere2274==='function'){
    for(const cp of companionsPresentHere2274()){
      if(Math.abs(x-cp.x)<=44&&y>=cp.y-armorSize*0.95&&y<=cp.y+14)return {id:'companion:'+cp.id,actor:cp};
    }
  }
  if(!state.room&&window.ACTIVE_ZONE_ID!=='processingGate'){
    const z=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID];
    const dog=yardDog.bounds();
    if(dog&&x>=dog[0]&&y>=dog[1]&&x<=dog[0]+dog[2]&&y<=dog[1]+dog[3])return {id:'zactor:yardDog',actor:state.dog};
    const markActor=e.target?.closest?.('[data-zone-actor="1"]');
    if(markActor?.dataset?.zoneProp){
      const mid=markActor.dataset.zoneProp;
      const a=z?.zoneActors?.find(v=>v.id===mid);
      if(a&&!window.unseenActor(a))return {id:'zactor:'+mid,actor:a};
    }
    if(z?.zoneActors?.length){
      // Hit-test visible custom-zone & mapper-zone NPCs (front-to-back by Y) both in AND out of combat!
      const sorted=z.zoneActors.slice().sort((a,b)=>b.y-a.y);
      for(const a of sorted){
        if(a.hiddenWhen&&a.hiddenWhen())continue;
        if(a.showWhen&&!a.showWhen())continue;
        if(window.unseenActor(a))continue;
        const ct=getNpcCombatant(a.id,z.id);
        if(!ct?.isDog&&window.sheetCast?.uses(ct)){
          if(sheetCast.contains(ct,x,y))return {id:'zactor:'+a.id,actor:a};
          continue;
        }
        if(ct?.isWild){
          if(roadFauna.contains(ct,x,y))return {id:'zactor:'+a.id,actor:a};
          continue;
        }
        if(ct?.isRat){
          if(rats.contains(ct,x,y))return {id:'zactor:'+a.id,actor:a};
          continue;
        }
        const ax=ct?ct.x:a.x,ay=ct?ct.y:a.y;
        const h=castHeight(a.skin||'Peasant',armorSize*(a.scale||.90));
        const dead=!!ct?.dead;
        const hitX=dead?Math.abs(x-ax)<=72:Math.abs(x-ax)<=46;
        const hitY=dead?(y>=ay-42&&y<=ay+32):(y>=ay-Math.max(132,h)-10&&y<=ay+16);
        if(hitX&&hitY)return {id:'zactor:'+a.id,actor:a};
      }
    }
    if (z?.mapper) return {cell:z.mapper.cellAt(x,y)};
    const cell=nearest(x,y);
    return {cell:dist(cell.x-x,cell.y-y)<130?cell:null,closestCell:cell};
  }
  if(!state.room){
    // Hit-test ALL processingGate human NPCs both inside AND outside combat (front-to-back)
    for(const id of ['walker21','clerk','keeper','cook','fitter']){
      if(state.story?.workStreet&&id==='keeper')continue;
      const ct=getNpcCombatant(id,'processingGate');
      if(!ct)continue;
      if(ct.dead){
        if(Math.abs(x-ct.x)<=72&&y>=ct.y-42&&y<=ct.y+32)return {id};
      }else if(id==='walker21'){
        if(hitWalker21(x,y))return {id:'walker21'};
      }else{
        const t=targets[id];
        const [a,b,c,d]=t.box;
        if((x>a&&x<c&&y>b&&y<d)||(gridOn&&Math.hypot(x-t.x,y-t.y)<36))return {id};
      }
    }
  }
  if(!inBattle())for(const id of ['dose','hatch','pump','console','cache']){
    if(state.room?!fittings[id]:state.story?.workStreet)continue;
    const t=targets[id], [a,b,c,d]=t.box;
    if((x>a&&x<c&&y>b&&y<d)||(gridOn&&Math.hypot(x-t.x,y-t.y)<36))return {id};
  }
  // Authentic Fallout 2 (game_mouse.cc:979): Command Arrow & armed skills can hover/click/hold gDude (Rotate / Look / Use Item / Skill)
  if((yardMode16==='command'||selectedSkill()||window.selectedFieldItem2274?.())&&player&&Math.abs(x-player.x)<=40&&y>=player.y-armorSize*1.05&&y<=player.y+18){
    return {id:'player'};
  }
  const cell=state.room?indoors(x,y):nearest(x,y);
  return {cell:dist(cell.x-x,cell.y-y)<130?cell:null,closestCell:cell};
}
// Yard pointer and cursor controls are wired by wireYardControls16() in src/ce.js.
$('#enemy').onclick=()=>{if(!suppressEnemyClick16)go('enemy')};
$('#enemy').onfocus=()=>{if(ready&&$('#enemy').matches(':focus-visible'))hint('enemy',true)};
$('#enemy').onblur=()=>hint('');
// Resolve the installed district fit at resize time, after engine boot.
const refitField=()=>fit();
window.addEventListener('resize',refitField);
new ResizeObserver(refitField).observe(field);
function advance(dt){
 if(!player.moving)return;
 let budget=dt/(player.running?.18:.32);
 while(budget>0&&route.length){
   const dest=route[0],dx=dest.x-player.x,dy=dest.y-player.y;
   if(inBattle()&&(!player.cell.near.includes(dest)||window.traceChannel(player.cell,dest,'move')||!freeGround(dest,player))){
     player.x=player.cell.x;player.y=player.cell.y;route.length=0;
     player.moving=false;state.combat.queue=null;state.combat.pendingLoot=null;
     return warn('The way is blocked.');
   }
   if(inBattle()&&attackMoveAP2274(1)>state.combat.ap){
     player.x=player.cell.x;player.y=player.cell.y;route.length=0;
     player.moving=false;state.combat.queue=null;return warn('Not enough Action Points.');
   }
   if(state.story?.courtBuildings&&window.ACTIVE_ZONE_ID==='outerCourtyard'&&
      SERVANTS_ZONES.outerCourtyard.mapper.stoppedAtOffice(player.cell,dest)){
     route=[];player.moving=false;player.step=-1;player.phase=0;
     return warn('Speak to Vance for clearance.');
   }
   // Four poses per step, including on the shorter projected diagonals.
   const width=dist(dest.x-player.cell.x,dest.y-player.cell.y)||1;
   const d=dist(dx,dy)/width,f=Math.min(1,budget/Math.max(d,.0001));
   // In free movement use the edge under the feet, not the eventual
   // destination. Opposite diagonals need opposite source poses, even
   // within a single continuous stride. Combat keeps its facing rules.
   if(!inBattle())player.dir=Math.sign(dx)||player.dir;
   else {
     const lateral=route.at(-1).x-player.cell.x;
     if(!dy||Math.abs(lateral)>42||!player.row||Math.sign(dy)!==player.row||route.length===1&&player.step===-1)
       player.dir=Math.sign(dy?lateral:dx)||Math.sign(dx)||player.dir;
   }
   player.row=Math.sign(dy);
   player.x+=dx*f;player.y+=dy*f;
   maleMotion.runStep(dx*f,dy*f);
   // Carry the fractional stride across tile edges, even on a change of view.
   const foot=Math.floor(player.phase*2+.5),end=player.phase+Math.min(budget,d)*.5;
   player.phase=end%1;
   if(Math.floor(end*2+.5)>foot){
     player.step=foot%2;
     for(let j=0;j<(player.running?11:7);j++)particles.push({x:player.x+Math.random()*38-19,y:player.y-4,vx:Math.random()*52-17,vy:-8-Math.random()*26,t:0});
   }
   budget-=d;if(f<1)break;
   const previousCell=player.cell;
   player.cell=route.shift();player.x=dest.x;player.y=dest.y;
   rememberMap2274();
   if(inBattle()){
     payWalkStep2274(state.combat,moveStepCost2274());
     renderVitals();
   }
   window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.mapper?.approachSliders?.(player.cell);
   if(typeof checkTrapTrigger2274==='function'&&checkTrapTrigger2274(player)){route.length=0;break;}
   if(state.story?.courtBuildings&&window.ACTIVE_ZONE_ID==='outerCourtyard')
     window.courtStep2274?.(previousCell,player.cell);
   if(!inBattle()&&window.mapperSession?.sides&&resumeWatch())break;
   if(checkHostileRange())break;
   if(!route.length){arrive();break}
 }
 if(inBattle()&&!player.moving)return;
 // Authentic Fallout 2 free camera: never bounce or snap the viewport back to the hero.
}
const hexRed='#ff2118',hexEdge='#230605';
function drawHex(p,style='active'){
  const hs=Math.min(1,armorSize/148);
  ctx.save();
  ctx.beginPath();
  for(let i=0;i<6;i++){const a=Math.PI*(.5+i/3);ctx.lineTo(p.x+HEX_RX*hs*Math.cos(a),p.y+HEX_RY*hs*Math.sin(a))}
  ctx.closePath();ctx.lineJoin='round';
  if(style==='grid'){
    ctx.lineWidth=1.8;ctx.strokeStyle='#ffffff42';ctx.stroke();
  }else{
    if(style==='destination'){ctx.fillStyle=hexRed+'35';ctx.fill()}
    else if(style==='active'){ctx.fillStyle='rgba(176,18,12,.11)';ctx.fill()}
    // Scale the keyline with the view so it survives small screens.
    const width=2.5/limit(sceneScale,.55,1.25);
    ctx.lineWidth=width*2;ctx.strokeStyle=hexEdge;ctx.stroke();
    ctx.lineWidth=width;ctx.strokeStyle=hexRed;ctx.stroke();
    // Authentic Fallout 2 (game_mouse.cc:805-833): show movement AP cost (or red X on blocked/over-AP hexes) both in and out of combat
    if(style==='active'&&yardMode16==='move'&&!player.moving){
      const near=p&&p.near?p:(p?(state.room?indoors(p.x,p.y):nearest(p.x,p.y)):null);
      const isOverClosedRoof=typeof window.isOverClosedRoof2274==='function'&&window.isOverClosedRoof2274(p);
      const distOk=near&&Math.hypot(near.x-p.x,near.y-p.y)<120;
      const path=near&&distOk&&!isOverClosedRoof?(near===player.cell?[]:accessiblePath(player.cell,near)):[];
      if(inBattle()&&state.combat.turn==='player'&&!state.combat.action){
        const stepCost=typeof moveStepCost2274==='function'?moveStepCost2274():(state.crippled==='leg'?4:1);
        const reqAP=path.length?Math.max(0,path.length*stepCost-(state.combat.freeMoveAP||0)):99;
        const canReach=path.length>0&&reqAP<=state.combat.ap;
        const txt=near===player.cell?'':(canReach?String(reqAP):'X');
        if(txt){
          const fs=Math.max(14,Math.round(18/limit(sceneScale,.65,1.25)));
          ctx.font='700 '+fs+'px Panel,monospace';
          ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.lineWidth=3.5;ctx.strokeStyle='#000';ctx.strokeText(txt,p.x,p.y);
          ctx.fillStyle=canReach?'#ffe84a':'#ff3029';ctx.fillText(txt,p.x,p.y);
        }
      }else if(!inBattle()&&near!==player.cell&&(!distOk||isOverClosedRoof||!path.length)){
        const fs=Math.max(14,Math.round(18/limit(sceneScale,.65,1.25)));
        ctx.font='700 '+fs+'px Panel,monospace';
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.lineWidth=3.5;ctx.strokeStyle='#000';ctx.strokeText('X',p.x,p.y);
        ctx.fillStyle='#ff3029';ctx.fillText('X',p.x,p.y);
      }
    }
  }
  ctx.restore();
}
const glowCache=new Map();
function glow(x,y,r,c,alpha=1){
  if(r<=0||alpha<=0)return;
  let sp=glowCache.get(c);
  if(!sp){
    sp=document.createElement('canvas');sp.width=sp.height=96;
    const g=sp.getContext('2d'),f=g.createRadialGradient(48,48,0,48,48,48);
    f.addColorStop(0,c);f.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=f;g.fillRect(0,0,96,96);
    glowCache.set(c,sp);
  }
  const prev=ctx.globalAlpha;
  ctx.globalAlpha=prev*alpha;
  ctx.drawImage(sp,x-r,y-r,2*r,2*r);
  ctx.globalAlpha=prev;
}
// Cache the resized atlas and each matching umbra. The render loop uses small texture blits.
const cache=new WeakMap();
function prepareTexture(img,h) {
  const key=Math.min(img.height,Math.round(h*2));
  let set=cache.get(img);
  if(!set){set=new Map();cache.set(img,set)}
  if(set.has(key))return set.get(key);
  const body=document.createElement('canvas'),shade=document.createElement('canvas');
  body.width=shade.width=Math.round(img.width*key/img.height);
  body.height=shade.height=key;
  const b=body.getContext('2d'),g=shade.getContext('2d');
  b.imageSmoothingQuality='high';b.drawImage(img,0,0,body.width,key);
  g.drawImage(body,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#140f0b';g.fillRect(0,0,body.width,key);
  set.set(key,{body,shade});return set.get(key);
}
function renderScene16(dt=0,view){
 if(pack18&&modal.open)return;
 if(!art.cast||!state.combat||!player)return;
 window.mapperViewport?.follow();
 ctx.clearRect(0,0,window.WORLD_W||ctx.canvas.width,window.WORLD_H||ctx.canvas.height);
 gatePoses.clear();ctx.imageSmoothingQuality="medium";
 if(state.room){
   ctx.globalCompositeOperation='lighter';
   glow(1301,323,65,'#81fe52',.17+.04*Math.sin(now*9));
   if(state.reserve)glow(312,318,45,'#95ff54',.3);
   ctx.globalCompositeOperation='source-over';
   if(typeof window.drawZoneExitGrids==='function')window.drawZoneExitGrids();
 paintRoute();
 const annexParty=typeof companionsPresentHere2274==='function'?companionsPresentHere2274():(companionPresentHere()?[companionPresentHere()]:[]);
 const annexList=[{y:player.y,draw:()=>unit(player,0)}];
 for(const cpAnnex of annexParty)annexList.push({y:cpAnnex.y,draw:()=>drawHumanCombatant(cpAnnex,cpAnnex.x,cpAnnex.y,armorSize*(cpAnnex.scale||.9),false,false)});
 // The Mapper plate is just the floor. The old painted Annex
 // already contains scenery and continues to use actor-only sorting.
 const annex=window.SERVANTS_ZONES?.processingAnnex?.mapper;
 window.rocketFlights.enqueue(annexList,ctx);
 if(annex){
   annex.enqueue(annexList,ctx,player,dt);
   annex.sort(annexList);
 }else annexList.sort((a,b)=>a.y-b.y);
 annexList.forEach(v=>v.draw());
 paintCombat();return;
 }
 const apron=window.SERVANTS_ZONES?.processingGate?.mapper;
 ctx.globalCompositeOperation='lighter';
 if(!apron){
   glow(1034,159,58,'#ff910c',.37+.04*Math.cos(now*8));
   glow(1482,414,76,'#75ff38',.17+.04*Math.sin(now*13));
 }
 if(!apron&&state.primed)glow(373,418,48,'#ffe548',.2+.12*Math.sin(now*3));
 ctx.globalCompositeOperation='source-over';
 if(!reduced){
  for(let n=0;n<78;n++){
    const x=(n*551+now*(14+n%9*1.5))%1760-50,y=(n*197)%862+25+Math.sin(now+n)*6;
    ctx.fillStyle='rgba(255,233,171,'+(.22+.16*Math.cos(n+now*1.7))+')';ctx.fillRect(x,y,1.9,1.5);
  }
  if(dt>0)particles=particles.filter(a=>(a.t+=dt)<.57);
  for(let a of particles){if(dt>0){a.x+=dt*a.vx;a.y+=dt*a.vy}glow(a.x,a.y,12+a.t*28,'#fbd8a6',.26*(1-a.t/.57))}
 }
 if(typeof window.drawZoneExitGrids==='function')window.drawZoneExitGrids();
 paintRoute();
 const f=state.combat.foe;
 const toma=targets.dose;
 const gateParty=typeof companionsPresentHere2274==='function'?companionsPresentHere2274():(companionPresentHere()?[companionPresentHere()]:[]);
 const allPartyIds=new Set((typeof allCompanions2274==='function'?allCompanions2274():[]).map(c=>c.id));
 const actors=[
   ...(window.ACTIVE_ZONE_ID==='processingGate'&&!state.story?.workStreet&&toma&&art.reactions?.Jacket&&!state.story?.tomaSaved?[{
     y:toma.y+12,
     draw:()=>{
       drawCast('Jacket',2,204,toma.x,toma.y+12,armorSize*.92,false,'dose');
       if(!state.story?.metToma&&!state.tookDose){
         ctx.save();
         ctx.globalCompositeOperation='lighter';
         glow(toma.x+14,toma.y+2,16+4*Math.sin(now*4),'#ffda66',.32+.14*Math.sin(now*4));
         ctx.restore();
       }
     }
   }]:[]),
   ...(allPartyIds.has('kess')||window.frontierExit?.held?.('kess')?[]:[{y:maleMotion.corpseDepth(state.npcCombat?.[npcKey('processingGate','walker21')],walker19.feet),draw:paintWalker19}]),
   ...gateParty.map(cpGate=>({y:cpGate.y,draw:()=>{
     ctx.save();ctx.translate(cpGate.x,cpGate.y);ctx.save();ctx.scale(1,.34);window.actorGround2274(ctx,()=>glow(0,-4,castHeight(cpGate.skin,armorSize*(cpGate.scale||.9))*.28,'#140b03',.68));ctx.restore();ctx.restore();
     drawHumanCombatant(cpGate,cpGate.x,cpGate.y,armorSize*(cpGate.scale||.9),false,false);
   }})),
   ...crew.map(t=>{
     const ct=getNpcCombatant(t.id,'processingGate');
     const dead=!!ct?.dead;
     const fist=ct?.skin==='Peasant'&&state.combat.action?.attacker===ct&&state.combat.action.kind==='npcPunch';
     const customDraw=ct&&(window.impactMotion.active(ct)||fist||dead||ct.prone||ct.ko||maleMotion.equipped(ct)||ct.attackPose||ct.hitT>0||ct.movingPose||workerResponse(ct)!==null);
     return {
       y:maleMotion.corpseDepth(ct,t.feet),
       draw:()=>customDraw
         ?drawHumanCombatant(ct,ct.x,ct.y,armorSize*t.scale,false,false)
         :drawCast(t.skin,t.row,t.pose,t.x,t.feet,armorSize*t.scale,false,t.id,t.appearance)
     };
   }),
   {y:maleMotion.corpseDepth(state.npcCombat?.[npcKey('processingGate','keeper')],npc.y),draw:()=>{if(!state.story?.workStreet)unit(npc,1)}},{y:player.y,draw:()=>unit(player,0)},
   {y:!f.hp&&!inBattle()?-1:f.y-2,draw:scorpion}];
 window.rocketFlights.enqueue(actors,ctx);
 if(apron){
   apron.enqueue(actors,ctx,player,dt,view);
   apron.sort(actors);
 }else actors.sort((a,b)=>a.y-b.y);
 actors.forEach(actor=>actor.draw());
 paintCombat();
}
function frame(ms){
 // A campaign restart prepares the last city cursor before restoring a
 // different region. Patrols there must never see a player in transit.
 if(modal.open)window.cancelCrossing2274?.();
 if(window.frontierExit?.paused()){previous=ms;requestAnimationFrame(frame);return}
 scrollMap26(ms);
 if(pack18&&modal.open)pack18.spin?.(ms);
 if(gate18){previous=ms;roll18(ms);requestAnimationFrame(frame);return}
 if(document.hidden||$('#modal').open){previous=ms;requestAnimationFrame(frame);return}
 if(maleMotion.demo){
  maleMotion.tick(limit((ms-previous)/1000,0,.075));previous=ms;
  renderScene16();requestAnimationFrame(frame);return;
 }
 let npcAnim=false;
 const npcMap=state.npcCombat;
 if(npcMap){
  for(const k in npcMap){
   const nt=npcMap[k];
   if(nt.zoneId===window.ACTIVE_ZONE_ID&&(nt.hitT>0||nt.escape||(nt.dead&&nt.fallT!=null&&nt.fallT<(nt.death?.duration??window.fieldMotion?.endTime(nt)??1)))){
    npcAnim=true;break;
   }
  }
 }
 const gateActive=!state.room&&window.ACTIVE_ZONE_ID==='processingGate';
 const gateAnim=gateActive&&(walker19.pose||crew.some(t=>t.pose));
 const ambientAnim=followSteps.size>0||!!yardDog?.moving?.()||!!window._zoneAnimating2274?.();
 if(!window.rocketFlights.active&&!motion20&&!player.moving&&!state.combat.action&&!npcAnim&&!ambientAnim&&!floats16.length&&!gateAnim&&ms-previous<40){requestAnimationFrame(frame);return}
 if(state.traps?.length)syncFuses2274();
 const visitClock=window.mapperSession;
 if(visitClock?.chamberTime&&(visitClock.visit.flags.purging||visitClock.visit.flags['rescue-pending'])&&!visitClock.busy)
   visitClock.chamberTime(Math.max(0,ms-previous));
 const walkDt=Math.min(.25,Math.max(0,(ms-previous)/1000));
 now=ms*.001;const dt=Math.min(.075,walkDt);previous=ms;
 if(motion20)step20(dt);else advance(dt);
 battleTick((state.combat.action?.kind==='kick'||state.combat.action?.reaction==='dodge')?Math.min(dt,1/16):dt,walkDt);
 if(!state.room&&window.ACTIVE_ZONE_ID==='processingGate')workShift(dt);
 tickFloats16(dt);
 window.beginFidgets?.(ms);
 renderScene16(dt);
 window.tickIdleFidget32?.();
 requestAnimationFrame(frame);
}


































function skin(){
  const c=document.createElement('canvas');c.width=157;c.height=151;
  const g=c.getContext('2d'),p=g.createImageData(157,151);
  for(let i=0;i<p.data.length;i+=4){
    const noise=128+(Math.random()+Math.random()-1)*100;
    p.data[i]=p.data[i+1]=p.data[i+2]=noise;p.data[i+3]=255;
  }g.putImageData(p,0,0);document.documentElement.style.setProperty('--grain','url('+c.toDataURL()+')');
}
function asset(name){
  return loadImage(name,lastDrawFrames[name],60000);
}



















async function boot(){
  $('#dose20').innerHTML=icon('shot');
  const loader=$('#loading'),plate=$('#plate');
  const retry=loader.querySelector('form');
  retry.onsubmit=e=>{
    e.preventDefault();
    if(location.protocol==='file:'){location.reload();return}
    const here=new URL(location.href);
    here.searchParams.set('load',Date.now());
    location.replace(here);
  };
  skin();fit();
  const worldTileCount=Array.isArray(window.GATE_PLAY_PAGES)?window.GATE_PLAY_PAGES.reduce((s,p)=>s+(p?.[2]?.length||0),0):0;
  const extraCount=(typeof runSheets!=='undefined'?runSheets.length:0)+(typeof humanSheets!=='undefined'?humanSheets.length:0)+
    (typeof identitySources!=='undefined'?identitySources.length+1:0)+(typeof cityPages!=='undefined'?Object.keys(cityPages).length+1:0)+2;
  const totalAssets=39+extraCount+worldTileCount;
  let loadedAssets=0, progressScheduled=false;
  const bumpProgress=()=>{
    loadedAssets=Math.min(totalAssets,loadedAssets+1);
    if(!progressScheduled){
      progressScheduled=true;
      requestAnimationFrame(()=>{progressScheduled=false;startupProgress(loadedAssets,totalAssets);});
    }
  };
  bootProgressHook=bumpProgress;
  startupProgress(0,totalAssets);
  try{
    // Use a detached image for a bounded load with retries. Reuse the element
    // already on screen if the browser's preload scanner has finished.
    const background=plate.complete&&plate.naturalWidth?(bumpProgress(),Promise.resolve(plate)):
      loadImage('Station background',plate.src,60000);
    const skins=['T51b','Enclave','Vest','Vault','Skirt','Leather','Jacket','Combat','Metal','Peasant'];
    const players=['T51b','Vault','Leather','Jacket','Combat','Metal'];
    audio.prepare();
    const cityAssets=window.primeMapperCast?.();
    const worldTiles=combatPages.load();
    const [yard,faces,creature,room,rad,...cast]=await Promise.all([
      background,asset('shift-faces.webp'),asset('scorpion.png'),asset('cistern.webp'),asset('rad-adult.webp'),
      ...skins.map(k=>asset('shift-'+k+'.webp')),
      ...['punch','kick','react'].flatMap(kind=>players.map(k=>asset(kind+'-'+k+'.webp'))),
      ...players.map(k=>asset('interact-'+k+'.webp'))
    ]);




    if(yard!==plate){
      yard.id=plate.id;yard.alt=plate.alt;yard.draggable=false;
      plate.replaceWith(yard);
    }
    art.cast=Object.fromEntries(skins.map((k,i)=>[k,cast[i]]));
    window.primeMapperLocals?.();
    const bank=i=>Object.fromEntries(players.map((k,j)=>[k,cast[skins.length+i*players.length+j]]));
    art.faces=faces;art.yard={src:yard.src};art.room=room;art.rad=rad;
    art.strikes=bank(0);art.kicks=bank(1);art.reactions=bank(2);
    art.interactions=bank(3);
    art.creature=splitFrames(creature,4,3);
    await Promise.all([worldTiles,maleMotion.load(),loadVaultUnarmed(),prepareYK32(),window.castMotion?.intake?.(),Appearance.load(),cityAssets||cityCast.load(),yardDog.load(),rats.load()]);
    startupProgress(totalAssets,totalAssets);
  }finally{
    bootProgressHook=null;
  }

  restart();
  previous=performance.now()-42;
  frame(performance.now());
  ready=true;
  loader.hidden=true;
  if(!new URLSearchParams(location.search).has('motionLab')&&typeof openCharSelect2274==='function'){
    openCharSelect2274({isBoot:true});
  }

}



// === Build 37 Module 11 ===
function icon(id){
 if(unarmed(id))return '';
 return window.servantsLegacyIcon(id);
}
function renderVitals(){renderVitalsCE16()}
function renderSlot(){
 if(pack18)return;
 const id=handAction(state),attack=unarmed(id),info=goods[id];
 if(info?.weapon){window.actorTakes?.prepare(playerSkin(),id);window.castMotion?.hand(id)}
 const mode=attack&&currentMode(id),aimed=mode?.aimed;
 syncAttackMode();
 if(!attack && window.SERVANTS_ITEM_VIEWS[id]?.hud!=='inventory')throw Error('Unregistered hand icon '+id);
 $('#slotart').innerHTML=attack?'':icon(id);
 $('#slotart').hidden=attack;
 $('#slot').classList.toggle('unarmed',attack);
 const itemVerb=info?.kind==='Explosive'?'USE':info?.targetUse?'USE ON':(info?.verb||'USE');
 $('#verb').textContent=attack?mode.name.toUpperCase():itemVerb;
 $('#itemname').textContent=attack?'':info.name;
 const qty=amount16(state,state.active);
 $('#stack').textContent=(info?.heal&&qty>1)?'×'+qty:'';
 // Authentic Fallout 2 (interface.cc:1728): display "AP X" at bottom-left both in and out of combat
 const itemAp=attack?mode.ap:info?.kind==='Explosive'?4:(info?.heal||info?.targetUse)?Rules.price(id):-1;
 $('#cost').textContent=itemAp>=0&&itemAp<10?('AP '+itemAp):'';
 $('#swap').title='Switch to '+labelOf(handAction(state,1-state.active))+' (B)';
 $('#slot').classList.toggle('aimed',!!aimed);
 $('#slot').title=attack?((aimed?'Aimed ':'')+mode.name+' · Right-click or D to cycle attacks'):(info.name+' (U) · '+info.description);
 $('#slot').setAttribute('aria-label',attack?(aimed?'Aim '+labelOf(id):labelOf(id)):itemVerb+' '+info.name);
 $('#slot').classList.toggle('pistol18',armed18());
 $('#slot').classList.toggle('newGear',!!info?.art);
 $('#slot').classList.toggle('spear',isSpearWeapon2274(id));
 $('#slot').classList.toggle('has-ammo-gauge',!attack&&!!magazineCapacity18(info?.weapon));
 if(typeof syncSlotVisuals32==='function')syncSlotVisuals32(id,attack);
 if(armed18()){
   const m=mode18(),mag=weaponState(id),ammo=AMMO21[mag.ammoType],w=info.weapon;
   $('#slot').classList.toggle('aimed',m.aimed);
   // Authentic Fallout 2 interface.cc action words: SINGLE (with bullseye when aimed), BURST, RELOAD, THROW, PUNCH, SWING, THRUST
   const hudMode=m.reload?'RELOAD':m.burst?'BURST':m.throwing?'THROW':w.skill==='unarmed'?'PUNCH':m.thrust?(m.swing?'SWING':'THRUST'):'SINGLE';
   $('#verb').textContent=hudMode;
   $('#itemname').textContent=id==='pistol'?(mag.ammoType==='ammoAP'?'10mm AP':'10mm'):info.name;
   $('#stack').textContent=(w.throwOnly&&qty>1)?'×'+qty:'';
   $('#cost').textContent=m.ap>=0&&m.ap<10?('AP '+m.ap):'';
   const details=ammo?' · '+ammo.short+' · '+mag.rounds+'/'+magazineCapacity18(w)+' loaded · '+(state.bag[mag.ammoType]||0)+' spare · R reloads':'';
   $('#slot').title=(m.aimed?'Aimed ':'')+hudMode+' · '+info.name+details+' · Right-click or D cycles';
   $('#slot').setAttribute('aria-label',(m.aimed?'Aimed ':'')+hudMode+' '+info.name+details);
 }
}
function approachCompanion2274(cp, cb){
 if(!cp||!cb)return;
 if(dist(player.x-cp.x,player.y-cp.y)<=220){
  player.dir=Math.sign(cp.x-player.x)||player.dir;
  return cb();
 }
 const dest=nearest(cp.x,cp.y);
 if(!dest)return cb();
 const p=accessiblePath(player.cell,dest);
 if(!p.length){
  const alt=closePath(player.cell,dest);
  if(!alt?.length)return warn('No clear path to '+cp.name+'.');
  return navigate(alt.at(-1),{skillUse:cb});
 }
 navigate(p.length>1?p[p.length-2]:dest,{skillUse:cb});
}
window.approachCompanion2274=approachCompanion2274;

function cycleItem(){
 if(!ready||modal.open||!canManage())return;
 startAudio();const was=maleMotion.held();cycle(state);
 if(yardMode16==='attack')setYardMode16('move',true);
 clearFieldSkill();
 transition18(state.ac+(state.combat.guard||0),was,false);audio.play('tick');
}
function useActive(){
 if(!canManage()||modal.open)return;
 const id=handAction(state);
 if(armed18()&&weaponState().gunMode===2)return reload18();
 if(!unarmed(id)&&!armed18()){
  if(goods[id]?.kind==='Explosive')return plantTrap2274(id);
  if(goods[id]?.targetUse)return chooseFieldItem2274(id);
  return useItem(id);
 }
 // Authentic Fallout 2: clicking the weapon/gun button opens the combat turn-based HUD
 // and activates the Attack targeting crosshair without auto-attacking any enemy.
 startAudio();
 if(!inBattle()){
  if(!startCombat(false,null))return;
  setYardMode16('attack',true);
  return;
 }
 const wasAtk=yardMode16==='attack';
 setYardMode16('attack',false);
 if(!wasAtk)update('Select a target to attack.');
}
function useItem(id){
 if(!ready||!state.bag[id]||state.ending||!canManage())return;
 startAudio();
 if(inBattle()&&!goods[id].heal)return warn('Use INV to free this hand.');
 const fromPack=modal.open&&modal.classList.contains('inventory');
 if(goods[id].heal){
   const canHeal=state.hp<state.maxHP;
   const healCue=(id==='shot'||id==='super'||id==='antidote'||id==='doctorsBag'||id==='firstAidKit'||id==='fieldMedicKit')?'stimpak':'pickup';
   if(!fromPack&&canHeal){
     if(!spend(Rules.price(id)))return;
     const applyHeal=()=>{
       const before=state.bag[id],hp0=state.hp,message=consume(state,id,state.active);
       const gained=state.hp-hp0;
       update(message);
       audio.play(before>(state.bag[id]||0)?healCue:'denied');
       if(gained>0&&typeof spawnFloat16==='function')spawnFloat16(player,'+'+gained+' HP','heal');
     };
     hide();
     if(!reduced&&playMotion37('use',applyHeal,null,{allowBattle:true,allowRoom:true}))return;
     applyHeal();return;
   }
   if(canHeal&&!fromPack&&!spend(Rules.price(id)))return;
   const before=state.bag[id],message=consume(state,id,state.active);
   if(fromPack)inventory(id);else hide();
   update(message);audio.play(before>(state.bag[id]||0)?healCue:'denied');return;
 }
 hide();
 if(id==='key'){if(state.room)return go('hatch');go(state.primed?'console':'pump');return}
 if(id==='wrench'){
   if(!state.key){update('The wheel is locked. Ask the keeper.');audio.play('denied');return}
   go('pump');return
 }
 if(id==='tag'){
    show('Maintenance   /   Stamped brass','Service tag','The tag reads “Rain collector · engage only at 6 bar.”',[['Walk to the pump.',()=>{hide();go('pump')},'gold'],['Put it away.',hide]],'<div class="itemHero">'+icon('tag')+'</div>');return
 }
 if(id==='radio'){
   audio.play('talk');
   const zId=window.ACTIVE_ZONE_ID||'processingGate';
   const msg=zId==='vcPerimeterRidge'
     ?'“…Navarro Relay 04 carrier dead… automated ping repeats on band four… no mainland reply since 2253…”'
     :zId==='maintenanceTunnels'||zId==='vcOverflowCistern'
     ?'“Static and conduit hum. Faint Vault City Gate dispatch bleeds through the pipework: ‘Night shift, hold perimeter sectors 3 and 4.’”'
     :state.story?.lotSold||state.story?.freed
     ?'“Vault City Gate Dispatch: ‘Outer Courtyard traffic steady. Gecko power feed nominal. Caravan inspection line clear at South Gate.’”'
     :'“Vault City Gate Dispatch: ‘Processing Yard tally due before sunset. Report any unescorted bonded laborers past the yellow line to Sergeant Stark.’”';
   show('Vault City Dispatch   /   Band 4','Field radio',msg,[['Sign off.',hide,'gold']],'<div class="itemHero">'+icon('radio')+'</div>');
 }
}
function inspectCache(){return openCacheLoot21()}
function _legacyCacheUnused(){if(state.searched)return show('Southeast yard','Empty drums','Nothing left but a bottle cap.',[['Leave.',hide]]);
 show('Southeast yard','A mechanic’s cache','Under the canvas you find a wrench, a sealed Nuka-Cola and a Super Stimpak.',[
   ['Take all three.',()=>{if(takeCache(state)){audio.play('pickup');hide();update('Got a wrench, Nuka-Cola and a Super Stimpak.')}},'gold'],['Leave them.',hide]
 ],'<div class="itemHero">'+icon('wrench')+icon('soda')+icon('super')+'</div>');
}
function primeMain(tool){
 if(!prime(state,tool))return;
 hide();audio.play('pump');update(tool?'Main ready. Terminal to send, doors for rain.':'−10 HP. Terminal to send, doors for rain.');
}
$('#swap').onclick=cycleItem;
$('#slot').onclick=useActive;
$('#slot').oncontextmenu=e=>{e.preventDefault();aimAttack()};
$('#next').onclick=endTurn;
$('#peace').onclick=endCombat;
let offset16=0;
function history16(step=0){
 offset16=Math.max(0,Math.min(Math.max(0,state.history.length-1),offset16+step));
 const i=state.history.length-1-offset16;
 for(const [n,id] of ['event','oldline','prior'].entries())$('#'+id).textContent=state.history[i-n]||'';
}
function latest16(){offset16=0;history16()}
function scrollDir16(e){const b=$('#monitor').getBoundingClientRect();return e.clientY<b.y+b.height/2?1:-1}
$('#monitor').onpointermove=e=>{$('#monitor').dataset.scrollDir=scrollDir16(e)>0?'up':'down'};$('#monitor').onpointerleave=()=>{delete $('#monitor').dataset.scrollDir};
$('#monitor').onclick=e=>{if(!ready||modal.open)return;startAudio();history16(scrollDir16(e));audio.play('tick')};
$('#monitor').onwheel=e=>{if(!ready||modal.open)return;e.preventDefault();startAudio();history16(-Math.sign(e.deltaY));audio.play('tick')};
function automap16(request){
 if(!ready||modal.open)return;
 startAudio();audio.play('ui');
 const z=window.SERVANTS_ZONES[window.ACTIVE_ZONE_ID];
 show('Automap   /   Vault City (2274)',z.title,'',[
  [gridOn?'Hide hex grid.':'Show hex grid.',()=>{hide();toggleGrid()}],['Return.',hide,'gold']
 ],'<canvas class="auto16" width="836" height="470" aria-label="Explored area and local landmarks"></canvas>'+
  '<p class="sub">Gold · You &nbsp; Green · Landmarks and exits &nbsp; '+scanControls2274()+'</p>','system');
 mountAutomap2274($('.auto16'),request);
}
// Ephemeral targeting mode. A saved game, changed district, combat or
// cancelled approach must never apply an old skill or equipped item to a new target.
let fieldSkill=null;
let fieldItem2274=null;
const fieldSkills=['sneak','lockpick','steal','traps','firstAid','doctor','science','repair'];
function clearFieldSkill(){
  fieldSkill=null;
  fieldItem2274=null;
  field.classList.remove('skill-target');
  if(typeof reticle!=='undefined'&&reticle?.lastElementChild)reticle.lastElementChild.textContent='';
}
function chooseFieldSkill(id){
  if(id==='sneak')return toggleSneak16();
  if(inBattle())return warn('That skill is unavailable in combat.');
  if(!fieldSkills.includes(id)||!canManage())return;
  hide();closeYardMenu16();setYardMode16('move',true);
  fieldItem2274=null;
  fieldSkill={id,owner:state,zone:ACTIVE_ZONE_ID};
  field.classList.add('skill-target');
  const label=id.replace('firstAid','First Aid').toUpperCase();
  if(typeof reticle!=='undefined'&&reticle){
    reticle.dataset.tone='neutral';
    if(reticle.lastElementChild)reticle.lastElementChild.textContent=label;
  }
  update(label+' — choose a target. Right-click or Esc cancels.');
}
function chooseFieldItem2274(itemId){
  if(!canManage()||!goods[itemId]||!(state.bag?.[itemId]>0))return;
  if(inBattle()&&(state.combat?.ap||0)<2)return warn('Not enough Action Points.');
  hide();closeYardMenu16();setYardMode16('move',true);
  fieldSkill=null;
  fieldItem2274={id:itemId,owner:state,zone:ACTIVE_ZONE_ID};
  field.classList.add('skill-target');
  const label='USE '+(goods[itemId].name||itemId).toUpperCase();
  if(typeof reticle!=='undefined'&&reticle){
    reticle.dataset.tone='neutral';
    if(reticle.lastElementChild)reticle.lastElementChild.textContent=label;
  }
  update(label+' — choose a target. Right-click or Esc cancels.');
}
window.chooseFieldItem2274=chooseFieldItem2274;
function selectedSkill(){
  if(fieldSkill&&(fieldSkill.owner!==state||fieldSkill.zone!==ACTIVE_ZONE_ID||inBattle()))clearFieldSkill();
  return fieldSkill?.id;
}
function selectedFieldItem2274(){
  if(fieldItem2274&&(fieldItem2274.owner!==state||fieldItem2274.zone!==ACTIVE_ZONE_ID||!(state.bag?.[fieldItem2274.id]>0)))clearFieldSkill();
  return fieldItem2274?.id;
}
window.selectedFieldItem2274=selectedFieldItem2274;
function tryFieldSkill(id,meta=null){
  const itemId=selectedFieldItem2274();
  if(itemId){
    clearFieldSkill();
    approachItem2274(itemId,id,meta);
    return true;
  }
  const skill=selectedSkill();
  if(!skill)return false;
  clearFieldSkill();
  window.useSkillOnTarget2274(skill,id,meta);
  return true;
}
function approachItem2274(itemId,id,meta=null){
  if(modal.open||!canManage()||!(state.bag?.[itemId]>0))return;
  const owner=state,zone=ACTIVE_ZONE_ID,room=state.room;
  if(meta?.zoneId&&meta.zoneId!==zone)return;
  const key=String(id||'').replace(/^(zactor:|zprop:)/,'');
  if(key==='player'||key==='ground'){
    if(inBattle()&&!spend(2))return;
    return window.applyFieldItem2274?.(itemId,key,meta);
  }
  const actor=meta?.actor||(key==='companion'?companionPresentHere():key.startsWith('companion:')?allCompanions2274().find(c=>c.id===key.slice(10)):key==='enemy'?state.combat.foe:
    key==='yardDog'?state.dog:resolveStealTarget22(key));
  const prop=meta?.prop||SERVANTS_ZONES[zone]?.zoneProps?.[key]||targets[key]||meta;
  const subject=actor||prop;
  if(!subject||subject.zoneId&&subject.zoneId!==zone)return warn('No target in reach.');
  const anchor=prop?.anchor;
  const actorSpec=actor&&!actor.moved?SERVANTS_ZONES[zone]?.zoneActors?.find(a=>a.id===key):null;
  const m=SERVANTS_ZONES[zone]?.mapper;
  let fixed=!actor&&(m?.approach&&prop?.goal?m.approach(prop,player.cell):anchor?activeNearest(...anchor):prop?.cell);
  if(m?.approach&&prop?.goal&&!fixed)return warn('No clear approach.');
  const nearSpots=()=>activeGrid().filter(p=>localRange(p,subject)<=1.55&&
    !window.traceChannel(p,subject,'interact')&&(!actor||localRange(p,actor)>.48)).sort((a,b)=>localRange(player,a)-localRange(player,b));
  let reachSpot=null;
  if(!fixed){
    reachSpot=nearSpots().find(p=>p===player.cell||accessiblePath(player.cell,p).length)||null;
    if(!reachSpot&&actor&&actorSpec?.anchor){
      const ac=activeNearest(...actorSpec.anchor);
      if(ac&&(ac===player.cell||accessiblePath(player.cell,ac).length))fixed=ac;
    }else if(!reachSpot&&!actor&&prop?.look){
      const clear=activeGrid().filter(p=>!window.traceChannel(p,subject,'interact')).sort((a,b)=>localRange(a,subject)-localRange(b,subject));
      const fallback=(clear.length?clear:activeGrid().slice().sort((a,b)=>localRange(a,subject)-localRange(b,subject)))
        .find(p=>p===player.cell||accessiblePath(player.cell,p).length);
      if(fallback)fixed=fallback;
    }
  }
  const valid=()=>state===owner&&zone===ACTIVE_ZONE_ID&&room===state.room&&
    (state.bag?.[itemId]>0)&&(!actor||!actor.zoneId||actor.zoneId===zone)&&
    (fixed?player.cell===fixed:withinReach(subject));
  const perform=()=>{
    if(!valid())return warn('Target out of reach.');
    if(inBattle()&&!spend(2))return;
    const view=toward(subject.x-player.x,subject.y-player.y);
    player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
    playMotion37('use',()=>{},()=>{
      if(state!==owner||zone!==ACTIVE_ZONE_ID||modal.open)return;
      window.applyFieldItem2274?.(itemId,key,{...meta,actor,prop});
    },{allowBattle:true,allowRoom:true});
  };
  if(valid())return perform();
  const dest=fixed||reachSpot||nearSpots().find(p=>accessiblePath(player.cell,p).length);
  if(!dest||!accessiblePath(player.cell,dest).length)return warn('No clear approach.');
  if(inBattle())return queueCombatLoot2274(dest,perform,160,false);
  navigate(dest,{skillUse:perform});
}
window.approachItem2274=approachItem2274;
function skillMineAt(e){
  if(selectedSkill()!=='traps')return;
  const box=field.getBoundingClientRect();
  const x=(e.clientX-box.left-offsetX)/sceneScale,y=(e.clientY-box.top-offsetY)/sceneScale;
  return state.traps?.find(t=>t.armed&&!t.carrier&&!t.remote&&t.zoneId===ACTIVE_ZONE_ID&&dist(t.x-x,t.y-3-y)<24);
}
function inspectMine(tr){
  const title=tr.id==='mine'?'Live trip-mine':tr.id==='plasticExplosives'?'Armed Plastic Explosives':'Armed dynamite';
  show('Traps',title,'The firing circuit is live. The release is under tension.',[
    ['Disarm ('+skillVal16('traps')+'%).',()=>{
      hide();
      if(!tr.armed||!state.traps.includes(tr)||tr.zoneId!==ACTIVE_ZONE_ID||!withinReach(tr))return;
      const r=skillRoll16('traps');
      if(!r.ok){
        if(r.critical&&!(typeof hasPerk2274==='function'&&hasPerk2274('demolitionExpert'))){
          update('Critical failure! The release snaps and detonates right in your hands!');
          return detonateTrapAt2274(tr,player);
        }
        audio.play('denied');
        return update('The release sticks. The charge is still live.');
      }
      tr.armed=false;
      if(tr.fuseId)cancelEvent2274(tr.fuseId);
      renderStatus16();
      state.bag[tr.id]=(state.bag[tr.id]||0)+1;
      audio.play('skillOk');update(title+' disarmed and recovered.');
    }],['Leave it alone.',hide]]);
}
function withinReach(point){
  return localRange(player,point)<=1.55&&!window.traceChannel(player,point,'interact');
}
// Menus and cursor clicks share an approach. A moving subject is checked
// again after the reach, before spending supplies, time or a skill roll.
function approachSkill(skill,id,meta){
  if(inBattle()||modal.open||!canManage())return;
  const owner=state,zone=ACTIVE_ZONE_ID,room=state.room;
  if(meta?.zoneId&&meta.zoneId!==zone)return;
  const key=id.replace(/^(zactor:|zprop:)/,'');
  if(key==='player'||key==='ground')return window.applyFieldSkill(skill,key);
  const trap=meta?.trap;
  const actor=meta?.actor||(key==='companion'?companionPresentHere():key==='enemy'?state.combat.foe:
    key==='yardDog'?state.dog:resolveStealTarget22(key));
  const prop=meta?.prop||SERVANTS_ZONES[zone]?.zoneProps?.[key]||targets[key]||meta;
  const subject=trap||actor||prop;
  if(!subject||subject.zoneId&&subject.zoneId!==zone)return warn('No target in reach.');
  const anchor=prop?.anchor;
  const actorSpec=actor&&!actor.moved?SERVANTS_ZONES[zone]?.zoneActors?.find(a=>a.id===key):null;
  // Fixtures have authored walk-up points, often outside the solid art.
  const m=SERVANTS_ZONES[zone]?.mapper;
  let fixed=!actor&&!trap&&(m?.approach&&prop?.goal ? m.approach(prop,player.cell) : anchor?activeNearest(...anchor):prop?.cell);
  if(m?.approach&&prop?.goal&&!fixed)return warn('No clear approach.');
  const nearSpots=()=>activeGrid().filter(p=>localRange(p,subject)<=1.55&&
    !window.traceChannel(p,subject,'interact')&&(!trap||dist(p.x-trap.x,p.y-trap.y)>66)&&
    (!actor||localRange(p,actor)>.48)).sort((a,b)=>localRange(player,a)-localRange(player,b));
  let reachSpot=null;
  if(!fixed&&!trap){
    reachSpot=nearSpots().find(p=>p===player.cell||accessiblePath(player.cell,p).length)||null;
    // Counter-blocked stationary NPCs (e.g. Curtis behind the bar) use their authored walk-up anchor.
    if(!reachSpot&&actor&&actorSpec?.anchor){
      const ac=activeNearest(...actorSpec.anchor);
      if(ac&&(ac===player.cell||accessiblePath(player.cell,ac).length))fixed=ac;
    }else if(!reachSpot&&!actor&&prop?.look){
      // Wall/shelf scenery props hang outside the floor grid; walk to the nearest clear floor cell.
      const clear=activeGrid().filter(p=>!window.traceChannel(p,subject,'interact')).sort((a,b)=>localRange(a,subject)-localRange(b,subject));
      const fallback=(clear.length?clear:activeGrid().slice().sort((a,b)=>localRange(a,subject)-localRange(b,subject)))
        .find(p=>p===player.cell||accessiblePath(player.cell,p).length);
      if(fallback)fixed=fallback;
    }
  }
  const valid=()=>state===owner&&zone===ACTIVE_ZONE_ID&&room===state.room&&!inBattle()&&
    (!trap||trap.armed&&state.traps.includes(trap))&&(!actor||!actor.zoneId||actor.zoneId===zone)&&
    (fixed?player.cell===fixed:withinReach(subject));
  const perform=()=>{
    if(!valid())return warn('Target out of reach.');
    const view=toward(subject.x-player.x,subject.y-player.y);
    player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
    playMotion37(trap?'pickup':'use',()=>{},()=>{
      if(!valid()||modal.open)return warn('Target out of reach.');
      if(trap)return inspectMine(trap);
      window.applyFieldSkill(skill,key,{...meta,actor,prop});
    },{allowRoom:true});
  };
  if(valid())return perform();
  const dest=fixed||reachSpot||nearSpots().find(p=>accessiblePath(player.cell,p).length);
  if(!dest||!accessiblePath(player.cell,dest).length)return warn('No clear approach.');
  navigate(dest,{skillUse:perform});
}
function positionSkilldex(){
  if(!modal.open||!modal.classList.contains('skilldex'))return;
  const rect=$('#skill16').getBoundingClientRect();
  modal.style.setProperty('--drawer-base',Math.max(0,innerHeight-rect.top+3)+'px');
  modal.style.setProperty('--drawer-right',Math.max(3,innerWidth-rect.right)+'px');
}
window.addEventListener('resize',positionSkilldex);
function skill16(directTarget=null){
  clearFieldSkill();
  if(!canManage()||modal.open)return;
  startAudio();audio.play('ui');
  const combat=inBattle(),names=CharacterStats.open(state).skills;
  const options=fieldSkills.map((id,i)=>{
    const label=names.find(s=>s.id===id).name;
    return [label,()=>{
      hide();
      if(!i)return toggleSneak16();
      if(combat||inBattle())return warn('That skill is unavailable in combat.');
      if(directTarget)return window.useSkillOnTarget2274(id,directTarget.id,directTarget);
      chooseFieldSkill(id);
    }];
  });
  show('','Skilldex','',options,'','skilldex');
  modal.dataset.plate='ui_skilldex_plate';
  const buttons=pane.querySelectorAll('.choices button');
  buttons.forEach((button,i)=>{
    const id=fieldSkills[i],val=skillVal16(id);
    button.dataset.skill=id;
    button.disabled=combat&&i!==0;
    if(id==='sneak'){
      button.setAttribute('aria-pressed',state.sneak?'true':'false');
      if(state.sneak)button.classList.add('is-active');
    }
    const keyCap=document.createElement('span');
    keyCap.className='sdx-key';
    while(button.firstChild)keyCap.append(button.firstChild);
    const labelSpan=keyCap.querySelector('span:not(.number)');
    if(labelSpan)labelSpan.className='sdx-name';
    button.append(keyCap);
    // Authentic Fallout 2 3-drum mechanical odometer/roller readout + '%' suffix
    // Leading zero drums render via CSS ::before so output.textContent stays strictly `${val}%`.
    const digits=String(Math.max(0,Math.round(val)));
    const padCount=Math.max(0,3-digits.length);
    const meter=document.createElement('output');
    meter.className='sdx-meter';
    meter.setAttribute('aria-label',val+'%');
    for(let p=0;p<padCount;p++){
      const drum=document.createElement('span');
      drum.className='sdx-drum sdx-pad';
      drum.setAttribute('aria-hidden','true');
      meter.append(drum);
    }
    for(const ch of digits){
      const drum=document.createElement('span');
      drum.className='sdx-drum';
      drum.textContent=ch;
      meter.append(drum);
    }
    const pct=document.createElement('span');
    pct.className='sdx-pct';
    pct.textContent='%';
    meter.append(pct);
    button.append(meter);
    button.setAttribute('aria-keyshortcuts',String(i+1));
  });
  const info=pane.querySelector('small');
  const note=directTarget?.label||(combat?'Combat · Sneak 0 AP · Active skills unavailable':'');
  info.textContent=note;
  info.hidden=!note;
  const tools=pane.querySelector('.body');
  const cancelBtn=document.createElement('button');
  cancelBtn.type='button';
  cancelBtn.className='sdx-cancel';
  cancelBtn.setAttribute('aria-label','Cancel');
  cancelBtn.title='Cancel (Esc / Right-click)';
  cancelBtn.innerHTML='<i class="sdx-lamp" aria-hidden="true"></i><span class="sdx-cancel-label">Cancel</span>';
  cancelBtn.onclick=()=>{audio.play('ui');hide()};
  tools.append(cancelBtn);
  positionSkilldex();
  buttons[combat?4:0].focus({preventScroll:true});
}
$('#skill16').onclick=()=>skill16();
$('#modal').addEventListener('contextmenu',e=>{
  if(modal.classList.contains('skilldex')){e.preventDefault();audio.play('tick');hide()}
});
// === Build 37 Module 12 ===
// Quantities in hands are reservations against the existing bag, never extra stock.
const ratings16={
 metal:['laser','fire','plasma','explosive'].map(k=>goods.metal.resist[k]),
 power:[[18,80],[12,60],[10,40],[20,50]],leather:[[0,20],[0,20],[0,10],[0,20]],
 jacket:[[0,20],[0,10],[0,10],[0,20]],combat:[[8,60],[4,30],[4,50],[6,40]]
};
const weights16={metal:goods.metal.weight,pistol:3,ammo:1,ammoAP:1,power:85,leather:8,jacket:5,combat:20,shot:0,super:1,soda:0,wrench:4,radio:6,key:0,tag:0,tail:20};
function amount16(s,i){return s.hands[i]?Math.min(s.bag[s.hands[i]]||0,s.reserved?.[i]||1):0}
function loose16(s,id){
 return (s.bag[id]||0)-(s.armor===id?1:0)-s.hands.reduce((n,h,i)=>n+(h===id?amount16(s,i):0),0);
}
function playerPackList2274(s=state){
 if(!s)return [];
 const out=[];
 for(const id of Object.keys(s.bag||{}).reverse()){
  if(id==='key'||id==='tag'||!goods[id])continue;
  if(loose16(s,id)>0)out.push(id);
 }
 if((s.caps||0)>0)out.push('caps');
 return out;
}
window.playerPackList2274=playerPackList2274;
function deduct16(s,id,i){
 if(!s.reserved)s.reserved=[amount16(s,0),amount16(s,1)];
 if(i>=0&&s.hands[i]===id){
  if(--s.reserved[i]<=0){s.reserved[i]=0;s.hands[i]=null;}
 }
}
function inventory(selection,opts=null){
 migrateLoads2274(state);
 const copyOf=el=>el.dataset.copy!=null?{copy:Number(el.dataset.copy)}:Number(el.dataset.bin);
 hint('');
 const useTarget=opts?.useOn||null;
 const useLabel=useTarget?String(useTarget.label||useTarget.name||useTarget.id||'Target'):'';
 // Reserve optional locomotion and armament pages while browsing the pack.
 // Ordinary district and single-file loads already have every page.
 const reserve=()=>window.mapperBanks?.ensure(state,window.mapperSession?.map.actors,false,true);
 reserve()?.catch(e=>warn(e.message));
 const entry=startPack18();
 let command=false,chosen=null,hover=null,angle=2,gesture,ignore=false,closePopup=null;
 const held=i=>state.hands[i];
 state.reserved=state.hands.map((_,i)=>amount16(state,i));
 modal.className='inventory sixteen'+(useTarget?' use-on-mode':'');
 pane.innerHTML=`<div class="bag16" role="group" aria-label="${useTarget?'Use Item on '+useLabel.replace(/"/g,''):'Inventory'}">
  <div class="inv-pack" data-bin="pack" role="group" aria-label="Your pack"></div>
  <button id="up16" aria-label="Scroll pack up" class="bag-arrow"></button><button id="down16" aria-label="Scroll pack down" class="bag-arrow"></button>
  <button class="inv-portrait" data-bin="self" title="Turn portrait · Drag a medical item here to use"><canvas width="440" height="680"></canvas></button>
  <button class="inv-armor" data-bin="armor"></button>
  <button class="inv-select" data-bin="0" data-hand="0"></button><button class="inv-select" data-bin="1" data-hand="1"></button>
  <div class="inv-display" role="status"></div>
  <button class="inv-done" title="${useTarget?'Cancel (Esc)':'Close inventory (Esc)'}" aria-label="Done"></button>
  <div class="popup16" hidden></div>
 </div>`;
 const root=$('.bag16'),pack=$('.inv-pack'),screen=$('.inv-display'),popup=$('.popup16'),up=$('#up16'),down=$('#down16');
 if(useTarget)root.dataset.useTarget=String(useTarget.id||'');
 const portrait=$('.inv-portrait'),worn=$('.inv-armor'),slots=[...root.querySelectorAll('.inv-select')];
 const stat=(k,v)=>'<div class="inv-stat"><span>'+k+'</span><span>'+v+'</span></div>';
 const weight=()=>totalWeight21();
 const slotName=i=>'Item '+(i+1);
 const name=id=>id==='caps'?'Money':goods[id]?.name;
 function paint(){
  const cv=portrait.firstChild,g=cv.getContext('2d');
  g.clearRect(0,0,440,680);g.imageSmoothingQuality='high';
  const gun=maleMotion.held(),skin=playerSkin();
  // Start both actual hand slots before the pack closes. No gate waits
  // for the optional pages. Repaint only this open inventory and hand.
  for(const id of state.hands)if(goods[id]?.weapon)window.actorTakes?.prepare(skin,id);
  const current=window.castMotion?.current();
  if(current)Promise.all([window.castMotion.hand(gun),window.castMotion.layers?.(skin,window.castMotion.family?.(gun))].filter(Boolean)).then(ready=>{
   if(!ready.length)return;
   if(entry===pack18&&modal.open&&root.isConnected&&gun===maleMotion.held())paint();
  });
  const heldPose=current?undefined:window.actorTakes?.portrait?.(skin,gun,()=>{
   if(entry===pack18&&modal.open&&root.isConnected&&skin===playerSkin()&&gun===maleMotion.held())paint();
  });
  const pose=maleMotion.classPortrait(skin,gun)??(heldPose===undefined?(gun?maleMotion.idle(gun,0):0):(heldPose||0));
  const size=typeof pose==='string'||heldPose||maleMotion.authored(gun)?414:gun&&heldPose!==null?495:516;
  if(!window.castMotion?.inventory(g,angle,220,605,size,gun))
   castFrame(g,skin,angle,pose,220,605,size,state.appearance);
  cv.dataset.armed=String(gun);

  cv.dataset.skin=window.castMotion?.current()||skin;cv.dataset.row=angle;
 }
 function invWeaponDamage(id,slot){
  const w=goods[id]?.weapon;
  if(!w)return null;
  const effSt=typeof effectiveStat2274==='function'?effectiveStat2274('strength',state):(state.profile?.strength??5);
  const mod=!!weaponState(id,slot).attachment;
  const modMin=mod?(id==='pistol'?3:4):0,modMax=mod?(id==='pistol'?4:5):0;
  const isMelee=!w.capacity&&!w.throwOnly&&!w.throwFirst;
  const meleeBonus=isMelee?(Math.max(1,effSt-5)+(hasTrait21('heavyHanded',state.profile)?4:0)):0;
  const perkHth=isMelee&&(typeof perkRank2274==='function')?perkRank2274('bonusHthDmg',state)*2:0;
  const perkRng=(w.capacity>0)&&(typeof perkRank2274==='function')?perkRank2274('bonusRangedDmg',state)*2:0;
  const range=w.throwOnly||w.throwFirst?throwRange2274(w.range,effSt):w.range+(mod&&id==='huntingRifle'?6:0);
  return {min:w.min+modMin+perkHth+perkRng,max:w.max+modMax+meleeBonus+perkHth+perkRng,range};
 }
 function isSelfItem(item){
  return !!(item&&(item.heal||item.chem||item.antidoteChem||item.jetCure||item.radCure));
 }
 function stats(){
  if(useTarget){
   screen.innerHTML='<h3>Use Item On</h3><hr><div class="inv-use-target"></div><hr><div class="description">Select an item from your pack or active hand slots to use on this target.<br><br>Hover an item to inspect it. Click DONE, right-click, or press Esc to cancel.</div>';
   screen.querySelector('.inv-use-target').textContent=useLabel;
   return;
  }
  const d=CharacterStats.open(state);
  const values=[['Hit Points',state.hp+'/'+state.maxHP],['Armor Class',state.ac+(state.combat.guard||0)]];
  const ar=goods[state.armor]?.resist;
  const res=[
   [state.dt,state.dr],
   ar?.laser||ratings16[state.armor]?.[0]||[0,0],
   ar?.fire||ratings16[state.armor]?.[1]||[0,0],
   ar?.plasma||ratings16[state.armor]?.[2]||[0,0],
   ar?.explosive||ratings16[state.armor]?.[3]||[0,0]
  ];
  ['Normal','Laser','Fire','Plasma','Explode'].forEach((n,i)=>values.push([n,res[i].join('/')+'%']));
  const hands=state.hands.map((id,i)=>{
    const m=id?null:currentMode(i?'kick':'punch');
    const item=id?goods[id]:null;
    const w=item?.weapon;
    let desc='';
    if(w){
     const dm=invWeaponDamage(id,i),mag=magazineCapacity18(w)?weaponState(id,i):null;
     const ammoTag=mag&&mag.rounds>0&&AMMO21[mag.ammoType]?(' '+AMMO21[mag.ammoType].short):'';
     desc='Dmg: '+dm.min+'–'+dm.max+' &nbsp;Rng: '+dm.range+(mag?'<br>Ammo: '+mag.rounds+'/'+magazineCapacity18(w)+ammoTag:'');
    }else if(item){
     desc=item.kind==='Armor'?'(Not worn)':item.heal?'Restore '+(item.healMin?item.healMin+'–':'')+item.heal+' HP':item.chem?'Chem ('+(item.verb||'USE')+')':item.kind;
    }else{
     const heavyAdd=hasTrait21('heavyHanded',state.profile)?4:0;
     desc='Dmg: '+m.minDamage+'–'+(m.maxDamage+heavyAdd)+' &nbsp;Rng: 1';
    }
    return '<hr><div class="equip16">'+(id?name(id)+(amount16(state,i)>1?' ×'+amount16(state,i):''):m.name)+'<div>'+desc+'</div></div>';
  }).join('');
  const _cw=carryWeight21(),_w=weight();
  screen.innerHTML='<h3></h3><hr><div class="read16">'+d.special.map(({id:statId,code,value},i)=>{
   const eff=typeof effectiveStat2274==='function'?effectiveStat2274(statId,state):value;
   return '<span>'+code+'</span><span>'+eff+'</span><span class="'+(i>=2?'rating':'')+'">'+values[i][0]+'</span><span class="num">'+values[i][1]+'</span>';
  }).join('')+
   '</div>'+hands+'<div class="weight16'+(_w>_cw?' over21':'')+'">Total Wt '+_w+'/'+_cw+'</div>';
  screen.querySelector('h3').textContent=state.profile?.name||'Courier';
 }
 const action=(label,fn,cls='',iconKey='use')=>({label,fn,cls,icon:iconKey});
 function actions(src){
  const id=src.dataset.loot,item=goods[id];
  const list=[];
  if(id==="caps")return list;
  if(item.kind==='Explosive'||id==='mine')list.push(action(item.verb,()=>exitPack(()=>plantTrap2274(id,null,false,true)),'','use'));
  else if(isSelfItem(item))list.push(action('Use on self',()=>self(src),'','use'));
  else if(magazineCapacity18(item.weapon)){
    const slot=copyOf(src),loaded=weaponState(id,slot).rounds>0;
    if(loaded){
      list.push(action('Unload',()=>{
        if(!unload18(id,slot))return audio.play('denied');
        commit(weaponSfx2274(id).reload);
      },'','unload'));
    }
  }else if((item.verb||item.transcript||item.skillBook)&&!item.weapon&&id!=='tail'&&!inBattle()){
    list.push(action(item.verb||'USE',()=>exitPack(()=>useItem(id,copyOf(src))),'','use'));
  }
  const canDropHere=(!state.room||activeGrid().length>0)&&id!=='key'&&id!=='tag'&&id!=='bondReceipt';
  if(canDropHere){
    if(src.dataset.bin==='armor'){
      list.push(action('Drop',()=>{
        if(wear(state,null)&&dropItem21(id,1,-1))commit('drop');
        else audio.play('denied');
      },'','drop'));
    }else{
      const fromSlot=src.dataset.copy!=null?copyOf(src):src.dataset.bin==='pack'?-1:Number(src.dataset.bin);
      const maxQty=typeof fromSlot==='object'?1:fromSlot>=0?amount16(state,fromSlot):loose16(state,id);
      list.push(action('Drop',()=>{
        quantity(id,maxQty,n=>{if(dropItem21(id,n,fromSlot))commit('drop')});
      },'','drop'));
    }
  }
  return list;
 }
 function button(act,where){
  const b=document.createElement('button');b.className=act.cls;
  if(where.classList.contains('fo2-icon-menu')){
   const ik=act.icon||'use';
   b.dataset.icon=ik;
   if(window.FO2_NATIVE_ICONS16?.has(ik))b.dataset.fo2Icon=ik;
   b.setAttribute('aria-label',act.label);
   b.title=act.label;
   b.innerHTML=(window.FO2_ICONS16?.[ik]||'')+'<span class="sr-only">'+act.label+'</span><em class="fo2-tip" aria-hidden="true">'+act.label+'</em>';
  }else b.textContent=act.label;
  b.onclick=e=>{e.stopPropagation();if(closePopup)closePopup();act.fn()};
  where.append(b);return b;
 }
 function fmtVal(v){return '$'+(Math.round(v||0)).toLocaleString('en-US')}
 function details(src){
  const id=src.dataset.loot,item=goods[id];
  if(id==='caps'){
   screen.innerHTML='<h3>Money</h3><hr>'+stat('Carried','$'+state.caps)+'<hr><div class="description">Legal tender for the world of the wastes — Hub water-backed caps and NCR trade coin, priced at $1 per cap across Vault City and the northern roads while the NCR–Brotherhood War devalues Republic paper.</div>';
   return;
  }
  if(!item)return stats();
  const selected=magazineCapacity18(item.weapon)?weaponState(id,copyOf(src)):null;
  const weight=selected?stackWeight(id,1)+(selected.rounds?stackWeight(selected.ammoType,selected.rounds):0):stackWeight(id,state.bag[id],state);
  let text='<h3>'+item.name+'</h3><hr>'+stat(item.kind,weight+' lb');
  if(item.kind==='Armor'){
   const removing=state.armor===id,next=protection(state,removing?null:id);
   const acBonus=item.ac?(' (+'+item.ac+')'):'';
   text+=stat('Value',fmtVal(item.value))+'<hr>'+
     stat(removing?'If removed AC':'Armor Class',next.ac+(removing?'':acBonus))+
     (item.st?stat('Strength',next.strength+(removing?'':' (+'+item.st+')')):stat('Strength',next.strength));
   const resMap=item.resist||{normal:[item.dt||0,item.dr||0],laser:ratings16[id]?.[0]||[0,0],fire:ratings16[id]?.[1]||[0,0],plasma:ratings16[id]?.[2]||[0,0],explosive:ratings16[id]?.[3]||[0,0]};
   for(const [k,lbl] of [['normal','Normal'],['laser','Laser'],['fire','Fire'],['plasma','Plasma'],['explosive','Explode']]){
    const pair=resMap[k]||[0,0];
    text+=stat(lbl,pair[0]+' / '+pair[1]+'%');
   }
  }else text+=stat('Carried',state.bag[id]);
  const reading=window.TradeMarks?.examine(id,skillVal16);
  screen.innerHTML=text+'<hr><div class="description">'+(reading||item.description)+'</div><div class="commands16"></div>';
  if(window.TradeMarks?.marks[id])screen.firstElementChild.style.whiteSpace='normal';
  if(item.weapon){
    const w=item.weapon,mag=weaponState(id,copyOf(src)),dm=invWeaponDamage(id,copyOf(src));
    screen.lastChild.innerHTML=stat('Damage',dm.min+'–'+dm.max+' · Rng '+dm.range)+
      (magazineCapacity18(w)?stat(AMMO21[mag.ammoType].short,mag.rounds+'/'+magazineCapacity18(w)):'')+
      stat('Min ST',item.minST)+stat('Value',fmtVal(loadValue2274(id,mag)));
  }else if(item.kind==='Ammo'){
    const guns=order(state).filter(k=>goods[k].weapon?.ammo.includes(id));
    screen.lastChild.innerHTML=guns.map(k=>stat(goods[k].name,weaponState(k).rounds+'/'+magazineCapacity18(goods[k].weapon))).join('')+
      (item.box?stat('Box of '+item.box,fmtVal(item.value*item.box)):stat('Value',fmtVal(item.value)));
  }else if(item.deviceCharges){
    const m=readLoad2274(state,id,loadIndex2274(state,id,copyOf(src)));
    screen.lastChild.innerHTML=stat(m.nextDrain?'Charges (on)':'Charges',m.charges+'/'+item.deviceCharges)+stat('Value',fmtVal(item.value));
  }else if(item.kind!=='Armor'&&item.value>0){
    screen.lastChild.innerHTML=stat('Value',fmtVal(item.value));
  }
  if(useTarget&&src.dataset.bin!=='armor'){
    const hintEl=document.createElement('div');
    hintEl.className='inv-use-hint';
    hintEl.textContent='▶ Click to use on '+useLabel;
    screen.append(hintEl);
  }
 }
 function scrollState(){
  const focused=document.activeElement;
  up.disabled=pack.scrollTop<1;down.disabled=pack.scrollTop+pack.clientHeight>=pack.scrollHeight-1;
  if((focused===up||focused===down)&&focused.disabled)root.focus({preventScroll:true});
 }
 function scroll(n){pack.scrollTop+=n*pack.clientHeight/6;scrollState();audio.play('tick')}
 up.onclick=()=>scroll(-1);down.onclick=()=>scroll(1);pack.onscroll=scrollState;
 pack.onwheel=e=>{e.preventDefault();scroll(Math.sign(e.deltaY))};
 function mark(src){
  chosen=src;
  for(const b of root.querySelectorAll('[data-loot]'))b.setAttribute('aria-pressed',String(b===src));
  if(src)details(src);else stats();
 }
 function label(b,id,count,fallback){
  b.dataset.loot=id||'';b.innerHTML=id?icon(id)+(count>1?'<small>×'+count+'</small>':''):'';
  b.setAttribute('aria-label',id?(fallback?fallback+', ':'')+name(id)+', quantity '+count:fallback);
  b.setAttribute('aria-pressed','false');
 }
 function draw(){
  const y=pack.scrollTop;chosen=hover=null;pack.replaceChildren();
  for(const id of playerPackList2274(state)){
   const n=id==='caps'?state.caps:loose16(state,id);if(n<1)continue;
   const individual=!!goods[id]?.deviceCharges||magazineCapacity18(goods[id]?.weapon)>0;
   for(const index of individual?freeLoads2274(state,id):[null]){
    const b=document.createElement('button');b.dataset.bin='pack';
    if(individual)b.dataset.copy=index;
    label(b,id,individual?1:n,'');pack.append(b);
   }
  }
  label(worn,state.armor,1,state.armor?'Worn':'Empty armor slot');
  slots.forEach((b,i)=>{label(b,held(i),amount16(state,i),slotName(i));b.classList.toggle('active16',i===state.active)});
  pack.scrollTop=y;paint();stats();scrollState();
 }
 function commit(cue='drop'){
  draw();renderVitals();renderSlot();if(typeof renderStatus16==='function')renderStatus16();
  root.focus({preventScroll:true});if(cue)audio.play(cue);
 }
 function self(src){
  const id=src.dataset.loot,item=goods[id];if(!item)return;
  if(item.skillBook&&!inBattle())return exitPack(()=>useItem(id));
  if(item.treatment&&!inBattle())return exitPack(()=>treatPatient2274(item.treatment,state,id));
  if(item.chem||item.antidoteChem||item.jetCure||item.radCure){
   if(typeof useChem2274==='function'&&useChem2274(id)){commit(null);return;}
  }
  if(!item.heal)return;
  const before=state.bag[id]||0,hp=state.hp,poison0=state.poison;
  const msg=consume(state,id,Number(src.dataset.bin));
  const used=(state.bag[id]||0)<before||state.hp>hp||state.poison<poison0;
  const healCue=(id==='shot'||id==='super'||id==='antidote'||id==='doctorsBag'||id==='firstAidKit'||id==='fieldMedicKit')?'stimpak':'pickup';
  state.history.push(msg);commit(used?healCue:'denied');
 }
 function quantity(id,max,apply){
  if(max<=1){apply(max);return}
  popup.className='popup16 quantity';popup.hidden=false;
  popup.innerHTML='<span>'+name(id)+' ×'+max+'</span><section><button aria-label="Less">−</button><input aria-label="Quantity" type="number" min="1" max="'+max+'" value="1"><button aria-label="More">+</button><button>All</button></section><section><button>Done</button><button>Cancel</button></section>';
  const input=popup.querySelector('input');
  const n=()=>Math.min(max,Math.max(1,Math.floor(Number(input.value)||1)));
  const cancel=closePopup=()=>{popup.hidden=true;closePopup=null;popup.replaceChildren()};
  function accept(){const v=n();cancel();apply(v)}
  const fns=[()=>input.value=Math.max(1,n()-1),()=>input.value=Math.min(max,n()+1),()=>input.value=max,accept,cancel];
  popup.querySelectorAll('button').forEach((b,i)=>b.onclick=fns[i]);
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();accept()}};
  input.focus();input.select();
 }
 function legal(src,tgt){
  if(!src||!tgt||src===tgt)return false;
  const from=src.dataset.bin,to=tgt.dataset.bin,item=goods[src.dataset.loot];
  if(!item||!to)return false;
  if(item.kind==='Ammo')return canLoad18(tgt.dataset.loot,src.dataset.loot,copyOf(tgt));
  if(to==='pack')return from!=='pack';
  if(to==='self')return isSelfItem(item)||(!!(item.skillBook||item.treatment)&&!inBattle());
  if(to==='armor')return item.kind==='Armor';
  if(from==='armor')return to==='0'||to==='1';
  return item.equippable!==false;
 }
 function move(src,tgt){
  if(!legal(src,tgt))return audio.play('denied');
  if(window.mapperBanks){
   const loading=reserve();
   if(loading){
    loading.then(()=>{
     if(entry===pack18&&modal.open&&root.contains(src)&&root.contains(tgt))move(src,tgt);
    },e=>warn(e.message));
    return;
   }
  }
  const id=src.dataset.loot,from=src.dataset.bin,to=tgt.dataset.bin;
  if(goods[id].kind==='Ammo'){if(load18(id,tgt.dataset.loot,copyOf(tgt)))commit(weaponSfx2274(tgt.dataset.loot).reload);else audio.play('denied');return}
  if(to==='self')return self(src);
  if(to==='armor'){
   const prev=state.armor;
   if(!wear(state,id))return audio.play('denied');
   if(from==='0'||from==='1'){
    const i=Number(from);
    state.hands[i]=prev||null;
    state.reserved[i]=prev?1:0;
   }
   return commit();
  }
  if(from==='armor'){
   if(to==='0'||to==='1'){
    const j=Number(to),existing=held(j);
    if(existing&&goods[existing]?.kind==='Armor'){
     if(!wear(state,existing))return audio.play('denied');
     state.hands[j]=id;state.reserved[j]=1;
     return commit();
    }
    if(!wear(state,null))return audio.play('denied');
    state.hands[j]=id;state.reserved[j]=1;
    return commit();
   }
   if(wear(state,null))commit();
   return;
  }
  const i=Number(from),j=Number(to);
  if(from!=='pack'&&to!=='pack'){
    state.hands.reverse();state.reserved.reverse();state.handLoad.reverse();return commit();
  }
  if(to==='pack')return quantity(id,amount16(state,i),n=>{
   state.reserved[i]-=n;if(!state.reserved[i]){state.hands[i]=null;state.handLoad[i]=0;}commit();
  });
  if(src.dataset.copy!=null){
   const index=Number(src.dataset.copy);
   if(!freeLoads2274(state,id).includes(index))return audio.play('denied');
   state.handLoad[j]=index;state.hands[j]=id;state.reserved[j]=1;return commit();
  }
  quantity(id,loose16(state,id),n=>{
   state.reserved[j]=(held(j)===id?amount16(state,j):0)+n;state.hands[j]=id;commit();
  });
 }
 let popupGeom=null;
 function resolveInvPopupBtn(clientX,clientY){
  const direct=document.elementFromPoint(clientX,clientY)?.closest('.popup16 button');
  if(direct)return direct;
  const btns=[...popup.querySelectorAll('button')];
  if(!btns.length||!popupGeom)return null;
  if(clientX<popupGeom.minX||clientX>popupGeom.maxX)return null;
  const idx=Math.max(0,Math.min(btns.length-1,Math.floor((clientY-popupGeom.topY)/Math.max(16,popupGeom.rowH))));
  return btns[idx]||null;
 }
 function options(src,e){
  const list=[action('Examine',()=>mark(src),'','look'),...actions(src),action('Cancel',()=>mark(null),'cancel16','cancel')];
  popup.hidden=false;popup.className='popup16 fo2-icon-menu';popup.style.cssText='';
  popup.replaceChildren();
  const anchor=document.createElement('div');
  anchor.className='yard-anchor16';anchor.setAttribute('aria-hidden','true');
  anchor.innerHTML=window.FO2_ACT_ARROW_SVG16||'';
  popup.append(anchor);
  closePopup=()=>{popup.hidden=true;popup.replaceChildren();popup.className='popup16';popup.style.cssText='';popupGeom=null;root.classList.remove('hold-drag16');closePopup=null};
  list.forEach((act,idx)=>{const btn=button(act,popup);if(idx===0)btn.classList.add('hot16')});
  const b=root.getBoundingClientRect();
  const lx=e.clientX-b.x,ly=e.clientY-b.y;
  const colW=popup.offsetWidth||40,colH=popup.offsetHeight||(list.length*40);
  const flipped=lx>b.width-(colW+60);
  popup.classList.toggle('flipped',flipped);
  const left=Math.max(4,Math.min(b.width-colW-4,flipped?(lx-colW-38):(lx+38)));
  const top=Math.max(8,Math.min(b.height-colH-16,ly));
  popup.style.left=left+'px';popup.style.top=top+'px';
  anchor.style.top=Math.max(0,Math.min(Math.max(0,colH-30),ly-top))+'px';
  popupGeom={topY:b.y+top,rowH:colH/Math.max(1,list.length),minX:Math.min(e.clientX,b.x+left)-68,maxX:Math.max(e.clientX,b.x+left+colW)+68};
  root.classList.add('hold-drag16');
  audio.play('tick');
 }
 function endGesture(){
  if(!gesture)return;
  clearTimeout(gesture.timer);gesture.ghost?.remove();gesture.target?.classList.remove('over16');root.classList.remove('moving16','hold-drag16');
  if(root.hasPointerCapture(gesture.pointer))root.releasePointerCapture(gesture.pointer);
  gesture=null;
 }
 function at(e){return document.elementFromPoint(e.clientX,e.clientY)}
 root.onpointerdown=e=>{
  ignore=false;
  if(useTarget)return;
  if(e.button!==0||e.target.closest('.popup16'))return;
  if(closePopup){closePopup();ignore=true;return}
  const src=e.target.closest('[data-loot]');if(!src?.dataset.loot)return;
  endGesture();
  if(!command&&goods[src.dataset.loot]?.weapon)window.actorTakes?.prepare(playerSkin(),src.dataset.loot);
  gesture={src,pointer:e.pointerId,x:e.clientX,y:e.clientY};
  root.setPointerCapture(e.pointerId);
  // Authentic Fallout 2 (inventory.cc:678-682): Hold-Click Action Menu ONLY opens in Arrow (command) mode; Hand mode drags only!
  if(command){
    gesture.timer=setTimeout(()=>{
     if(!gesture||!modal.open||!root.isConnected||gesture.ghost)return;gesture.menu=true;ignore=true;root.setPointerCapture(e.pointerId);options(src,e);
    },240);
  }
 };
 root.onpointermove=e=>{
  if(useTarget||!gesture)return;
  const q=gesture;
  if(q.menu){
   const b=resolveInvPopupBtn(e.clientX,e.clientY);
   for(const opt of popup.querySelectorAll('button'))opt.classList.toggle('hot16',opt===b);return;
  }
  if(!q.ghost&&Math.hypot(e.clientX-q.x,e.clientY-q.y)>5){
   clearTimeout(q.timer);if(command)return;
   root.setPointerCapture(e.pointerId);ignore=true;
   q.ghost=document.createElement('div');q.ghost.className='ghost16';q.ghost.innerHTML=icon(q.src.dataset.loot);
   root.append(q.ghost);root.classList.add('moving16');audio.play('pickup');
  }
  if(!q.ghost)return;
  q.ghost.style.left=e.clientX+'px';q.ghost.style.top=e.clientY+'px';
  q.target?.classList.remove('over16');
  const hit=at(e),t=hit?.closest('[data-bin]');
  q.target=legal(q.src,t)?t:null;q.target?.classList.add('over16');
 };
 root.onpointerup=e=>{
  if(useTarget||!gesture||e.pointerId!==gesture.pointer)return;
  const q=gesture,b=q.menu?resolveInvPopupBtn(e.clientX,e.clientY):null;
  endGesture();
  if(q.menu){if(b)b.click();else if(closePopup)closePopup();}
  else if(q.ghost)move(q.src,at(e)?.closest('[data-bin]'));
  else if(command){ignore=true;audio.play('tick');mark(chosen===q.src?null:q.src)}
 };
 root.onpointercancel=endGesture;root.cancel18=endGesture;
 root.onlostpointercapture=e=>{if(gesture&&gesture.pointer===e.pointerId&&!root.hasPointerCapture(e.pointerId))endGesture()};
 root.oncontextmenu=e=>{
  e.preventDefault();endGesture();if(closePopup)return closePopup();
  command=!command;root.classList.toggle('command16',command);
  mark(null);audio.play('tick');const src=e.target.closest('[data-loot]');
  if(command&&src?.dataset.loot)details(src);
 };
 root.onpointerover=e=>{
  const src=e.target.closest('[data-loot]');
  if((useTarget||command)&&!gesture&&!closePopup&&!chosen&&src?.dataset.loot){hover=src;details(src)}
 };
 root.onpointerout=e=>{
  if(!gesture&&!closePopup&&!chosen&&hover&&!hover.contains(e.relatedTarget)){hover=null;stats()}
 };
 root.onclick=e=>{
  if(ignore||closePopup||e.target.closest('.commands16,.popup16,.bag-arrow'))return;
  const b=e.target.closest('[data-bin]');
  if(useTarget){
   if(b===portrait){angle=(angle+1)%6;paint();audio.play('tick');return}
   const itemId=b?.dataset?.loot;
   if(itemId){
    if(itemId==='caps'||b.dataset.bin==='armor'){
     audio.play('denied');
     update(itemId==='caps'?'You cannot use Money that way.':'Unequip armor to pack before using items.');
     return;
    }
    return exitPack(()=>window.approachItem2274?.(itemId,useTarget.id,{...useTarget,slot:copyOf(b)}));
   }
   return;
  }
  if(command){
   if(b===portrait){angle=(angle+1)%6;paint();audio.play('tick');return}
   if(b?.dataset.loot){audio.play('tick');mark(chosen===b?null:b)}
   else if(!e.target.closest('.inv-display'))mark(null);
   return;
  }
  if(b===portrait){angle=(angle+1)%6;paint();audio.play('tick')}
 };
 function exitPack(after){
  if(entry!==pack18||!modal.open)return;
  endGesture();
  if(closePopup)return closePopup();
  audio.play('ui');finishPack18(entry,after);
 }
 $('.inv-done').onclick=e=>{e.stopPropagation();if(closePopup)closePopup();exitPack()};
 let last=performance.now();
 entry.spin=ms=>{
  if(ms-last>=820&&!document.hidden&&!gesture&&!closePopup){last=ms;angle=(angle+1)%6;paint()}
 };
 entry.cancel=endGesture;
 root.dismissPopup16=()=>{if(closePopup){closePopup();return true}return false};
 onExit=exitPack;
 root.onkeydown=e=>{
  if(!modal.open||closePopup||e.repeat)return;
  const step={Home:-10000,End:10000,PageUp:-6,PageDown:6,ArrowUp:-1,ArrowDown:1}[e.key];
  if(step){e.preventDefault();scroll(step)}
  if(e.key.toLowerCase()==='i'){e.preventDefault();exitPack()}
 };
 if(!modal.open)modal.showModal();
 draw();root.tabIndex=-1;root.focus({preventScroll:true});
 if(selection&&command)mark(pack.querySelector('[data-loot="'+selection+'"]'));
}









































































































































































































































// === Build 37 Module 13 ===
// Combat damage to the tail lives on foe.tail. The separate loot record is
// the sole source of unclaimed items, even if the player searches again.
function searchableCorpse(s){
  const c=s.combat;
  return !s.ending&&s.hp>0&&c&&!c.active&&c.foe?.hp===0?c.foe:null;
}
function takeScorpionTail(s,corpse){
  if(!corpse||corpse!==searchableCorpse(s)||corpse.loot?.tail!==1)return false;
  corpse.loot.tail=0;
  s.bag.tail=(s.bag.tail??0)+1;
  return true;
}
function inspectLootItem(id,back,take){
  const item=goods[id];
  const details=item.weight===undefined?'':`
    <div class="loot-stats"><span>Weight ${stackWeight(id,1)} lb</span><span>Value $${item.value}</span></div>`;
  const choices=take?[['Take '+item.name.toLowerCase(),take,'gold']]:[];
  choices.push(['Back',back]);
  audio.play('tick');
  show('Inspect   /   '+item.kind,item.name,'',choices,`
    <div class="loot-detail inv-display">
      ${icon(id)}
      <div><p>${item.description}</p>${details}</div>
    </div>`,'loot-inspect',back);
}
'use strict';
function openLoot(){
 const f=searchableCorpse(state);
 if(f)loot22('enemy','Radscorpion',f.loot ||= {});
}
function openCacheLoot21(){
 inspectCache();
}
const people22=['keeper','cook','clerk','fitter','walker21'];
function person22(id){return id==='walker21'?walker19:targets[id]}
function name22(id){
  const ct=resolveStealTarget22(id);
  if(ct?.name)return ct.name;
  return id==='walker21'?(window.SERVANTS_NPCS?.walker?.name||'Roxy'):id==='keeper'?(window.SERVANTS_NPCS?.keeper?.name||'Gate Guard Vance'):(targets[id]?.name||id);
}
function resolveStealTarget22(ref){
  if(!ref)return null;
  if(typeof ref==='object'&&ref.isNpc)return ref;
  const s=String(ref);
  if(s.includes(':')){
    if(s.startsWith('zactor:'))return getNpcCombatant(s.slice(7),window.ACTIVE_ZONE_ID);
    const hit=state?.npcCombat?.[s];
    if(hit)return hit;
    const [z,aid]=s.split(':');
    return getNpcCombatant(aid,z);
  }
  return getNpcCombatant(s,window.ACTIVE_ZONE_ID);
}
function stealFacingMod22(actor){
  if(!actor||!player||hasPerk2274('pickpocket'))return {mod:0,label:''};
  const approach=toward(actor.x-player.x,actor.y-player.y);
  const delta=(approach-(actor.dir??2)+6)%6;
  return delta>=2&&delta<=4?{mod:-25,label:'In front (−25%)'}:{mod:0,label:'Out of view'};
}
function pocketRoll2274(actor,item,prior,rng=Math.random){
  const ally=!!actor&&allCompanions2274().some(cp=>cp===actor||cp.id===actor.id);
  if(ally)return {ally,transfer:true,caught:false,attempt:{ok:true,critical:true}};
  const size=window.SERVANTS_SIZES[item]??goods[item]?.size??1;
  const mod=-prior+(hasPerk2274('pickpocket')?0:stealFacingMod22(actor).mod-4*size)+
    (actor?.prone||actor?.ko||actor?.knockedDown?20:0);
  const attempt=percentRoll2274(Math.min(95,skillVal16('steal')+mod),skillCritical2274(),rng,state,'steal/move');
  const observer=actor?actor.skills?.steal??actor.steal??3*(actor.agility??5):30;
  const detection=attempt.critical?null:percentRoll2274(observer-mod,0,rng,state,'steal/notice');
  // Inventory's move result depends on being caught. An ordinary miss can go unnoticed.
  const caught=attempt.critical?!attempt.ok:detection.ok;
  return {mod,attempt,detection,caught,transfer:!caught,ally};
}
function pocketReward2274(count,caught,skill){
  return caught?0:Math.max(0,Math.min(300-skill,5*count*(count+1)));
}
function canPickPocket2274(t){
  return !!t&&!t.dead&&t.hp>0&&!t.hostile&&!t.isDog&&!t.isRat&&!t.isWild&&
    t.skin!=='Radscorpion'&&t.zoneId===window.ACTIVE_ZONE_ID&&withinReach(t);
}
function pick22(){
  if(inBattle()||!canManage())return;
  chooseFieldSkill('steal');
}
function approach22(ref){
  if(!canManage()||inBattle())return;
  const actor=resolveStealTarget22(ref);
  if(!actor||actor.dead||actor.hostile||actor.isDog||actor.isRat||actor.isWild||actor.skin==='Radscorpion')return warn('You cannot steal from that target.');
  if(actor.zoneId!==window.ACTIVE_ZONE_ID)return;
  if(actor.id==='walker21'&&(state.companion?.id==='kess'||window.frontierExit?.held?.('kess')))return warn('Manage companion gear through Combat Control.');
  if(withinReach(actor)){
    const view=toward(actor.x-player.x,actor.y-player.y);
    player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
    return pockets22(actor);
  }
  const grid=activeGrid();
  const spots=grid.map(cell=>({cell,d:dist(cell.x-actor.x,cell.y-actor.y)}))
    .filter(({cell,d})=>localRange(cell,actor)<=1&&(!hasHostile()||cell!==state.combat.foe.cell)&&!window.traceChannel(cell,actor,'interact'))
    .map(({cell,d})=>({cell,score:Math.abs(d-110)+Math.abs(cell.y-actor.y)*1.3+dist(player.x-cell.x,player.y-cell.y)*.3}));
  spots.sort((a,b)=>a.score-b.score);
  let match=spots.find(({cell})=>player.cell===cell||accessiblePath(player.cell,cell).length)?.cell;
  if(!match&&!actor.moved){
    const spec=SERVANTS_ZONES[actor.zoneId]?.zoneActors?.find(a=>a.id===actor.id);
    if(spec?.anchor){
      const ac=activeNearest(...spec.anchor);
      if(ac&&dist(ac.x-actor.x,ac.y-actor.y)<=210&&(player.cell===ac||accessiblePath(player.cell,ac).length))match=ac;
    }
  }
  if(!match)return warn('No clear approach to '+actor.name+'.');
  if(player.cell===match)return pockets22(actor);
  navigate(match,'steal:'+actor.key);
}
function pockets22(ref){
  if(inBattle()||!canManage())return;
  const actor=resolveStealTarget22(ref);
  if(!actor||actor.dead||actor.hostile||actor.isDog||actor.isRat||actor.isWild||actor.skin==='Radscorpion')return;
  if(actor.zoneId!==window.ACTIVE_ZONE_ID)return;
  if(actor.id==='walker21'&&(state.companion?.id==='kess'||window.frontierExit?.held?.('kess')))return;
  if(!canPickPocket2274(actor))return warn('Move closer to '+actor.name+'.');
  // Pockets and corpse share a single wallet. Equipped weapons & armor stay put (authentic Fallout 2).
  loot22('npc:'+actor.key,actor.name,actor.loot,true,actor);
}
// Authentic Fallout 2 adjacent corpse / container / ground-pile discovery for seamless Loot cycling.
function collectNearbyLootables2274(anchor,currentId,currentName,currentStock,currentWallet){
  const zId=window.ACTIVE_ZONE_ID||'processingGate';
  const list=[],seen=new Set();
  const radius=220;
  const near=(x,y)=>{
    if(!Number.isFinite(x)||!Number.isFinite(y))return false;
    return (anchor&&dist(x-anchor.x,y-anchor.y)<=radius)||(player&&dist(x-player.x,y-player.y)<=190);
  };
  const add=entry=>{
    if(!entry||seen.has(entry.id))return;
    seen.add(entry.id);
    list.push(entry);
  };
  // 1. Resolve anchor if omitted
  let ax=anchor?.x,ay=anchor?.y;
  if(!Number.isFinite(ax)||!Number.isFinite(ay)){
    if(currentId.startsWith('npc:')){
      const nt=state.npcCombat?.[currentId.slice(4)];
      if(nt){ax=nt.x;ay=nt.y;}
    }else if(currentId==='companion'&&state.companion){ax=state.companion.x;ay=state.companion.y;}
    else if(currentId==='enemy'&&state.combat?.foe){ax=state.combat.foe.x;ay=state.combat.foe.y;}
    else if(currentId==='cache'&&targets?.cache){ax=targets.cache.x;ay=targets.cache.y;}
    else if(currentId==='armory'){
      const p=window.SERVANTS_ZONES?.[zId]?.zoneProps?.correctionsArmory||fittings?.console;
      ax=p?.x??player.x;ay=p?.y??player.y;
    }else{ax=player.x;ay=player.y;}
    anchor={x:ax??player.x,y:ay??player.y};
  }
  // 2. Dead NPC corpses in current zone
  for(const nt of Object.values(state.npcCombat||{})){
    if(nt.zoneId!==zId||!nt.dead||nt.isRat||nt.isDog||nt.isWild)continue;
    if(!near(nt.x,nt.y)&&('npc:'+nt.key)!==currentId)continue;
    if(nt.id==='keeper'&&state.bag.annexCard)delete nt.loot.annexCard;
    if(nt.id==='fitter'&&state.story?.toolIssued)delete nt.loot.wrench;
    add({id:'npc:'+nt.key,name:nt.name,stock:nt.loot ||= {},wallet:nt,x:nt.x,y:nt.y});
  }
  // 3. Fallen party companion in current zone
  if(state.companion?.dead&&state.companion.zoneId===zId&&(near(state.companion.x,state.companion.y)||currentId==='companion')){
    ensureCompanionInventory2274(state.companion);
    add({id:'companion',name:state.companion.name,stock:state.companion.bag,wallet:state.companion,x:state.companion.x,y:state.companion.y});
  }
  // 4. Dead Radscorpion corpse in processingGate
  const foeCorpse=searchableCorpse(state);
  if(foeCorpse&&(near(foeCorpse.x,foeCorpse.y)||currentId==='enemy')){
    add({id:'enemy',name:'Radscorpion',stock:foeCorpse.loot ||= {},wallet:foeCorpse.loot,x:foeCorpse.x,y:foeCorpse.y});
  }
  // 5. Nearby unlocked containers
  if(zId==='processingGate'&&!state.story?.workStreet&&!state.room&&state.story?.lockerUnlocked&&state.cacheBag&&targets?.cache&&(near(targets.cache.x,targets.cache.y)||currentId==='cache')){
    add({id:'cache',name:"Connar's Locker",stock:state.cacheBag,wallet:state.cacheBag,x:targets.cache.x,y:targets.cache.y});
  }
  if(zId==='processingAnnex'&&state.story?.annexArmoryOpen&&state.annexStock){
    const cx=fittings?.console?.x??player.x,cy=fittings?.console?.y??player.y;
    if(near(cx,cy)||currentId==='armory')add({id:'armory',name:'Confiscated Security Locker',stock:state.annexStock,wallet:state.annexStock,x:cx,y:cy});
  }
  if(zId==='vcDowntown'&&state.story?.correctionsArmoryOpen&&state.correctionsStock){
    const cp=window.SERVANTS_ZONES?.vcDowntown?.zoneProps?.correctionsArmory;
    const cx=cp?.x??player.x,cy=cp?.y??player.y;
    if(near(cx,cy)||currentId==='armory')add({id:'armory',name:'Corrections High-Security Armory',stock:state.correctionsStock,wallet:state.correctionsStock,x:cx,y:cy});
  }
  // 6. Nearby ground drops grouped into a live Ground Pile
  const nearbyDrops=(state.drops||[]).filter(dr=>localDrop21(dr)&&near(dr.x,dr.y));
  if(nearbyDrops.length||currentId==='ground'){
    const gStock={};
    for(const dr of nearbyDrops)gStock[dr.id]=(gStock[dr.id]||0)+(dr.qty||1);
    const gx=nearbyDrops[0]?.x??anchor.x,gy=nearbyDrops[0]?.y??anchor.y;
    add({id:'ground',name:'Ground Pile',stock:gStock,wallet:gStock,x:gx,y:gy,groundDrops:nearbyDrops});
  }
  // Ensure the explicitly opened target is always present
  if(!seen.has(currentId))add({id:currentId,name:currentName,stock:currentStock,wallet:currentWallet,x:anchor.x,y:anchor.y});
  list.sort((a,b)=>(dist(a.x-anchor.x,a.y-anchor.y)-dist(b.x-anchor.x,b.y-anchor.y))||a.id.localeCompare(b.id));
  const index=Math.max(0,list.findIndex(e=>e.id===currentId));
  return {list,index,anchor};
}
window.collectNearbyLootables2274=collectNearbyLootables2274;

function loot22(id,name,stock,steal=false,wallet=stock,opts=null){
 const storage=opts?.storage;
 const takeOnly=storage&&!storage.deposit;
 const fitting=opts?.fitting||storage;
 const labelText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 if(!ready||state.ending||(!storage&&state.room&&id!=='armory'&&id!=='companion'&&id!=='ground'&&!id.startsWith('npc:'))||!stock)return;
 if(!storage&&inBattle()&&!opts?.cycleFree){
  if(steal)return warn('Cannot steal during combat.');
  if(!canManage())return;
  if(!spend(Rules.price('inventory')))return;
 }
 const nearby=!fitting&&!steal?collectNearbyLootables2274(opts?.anchor||null,id,name,stock,wallet):{list:[],index:0,anchor:null};
 const curEntry=nearby.list[nearby.index];
 const isGround=id==='ground';
 if(isGround&&curEntry?.stock)stock=curEntry.stock;
 const stealActor=steal&&(wallet?.isNpc?wallet:resolveStealTarget22(id.startsWith('npc:')?id.slice(4):id));
 const catalog={caps:{name:'Money',description:'Legal tender for the world of the wastes — Hub water-backed caps and NCR trade coin, priced at $1 per cap across Vault City and the northern roads while the NCR–Brotherhood War devalues Republic paper.'},...goods};
 const tokens=new Map();
 if(storage?.tokens)for(const key of Object.keys(wallet.tokens)){
   const id='@'+tokens.size;
   tokens.set(id,key);
   catalog[id]={name:storage.tokens[key]||key,description:'Quest item'};
 }
 const selection=(k,n)=>tokens.has(k)?{kind:'tokens',key:tokens.get(k),n}:{kind:k==='caps'?'caps':'bag',key:k,n};
 const eligible=(k,side)=>{
   if(storage&&side===1)return Object.hasOwn(catalog,k);
   if(!Object.hasOwn(catalog,k)||k==='key'||k==='tag')return false;
   if(isGround&&k==='caps')return false;
   if(side===0)return true;
   if(!steal)return true;
   // Stealing from target's pockets (side === 1): equipped weapon & armor stay unstealable
   if(goods[k]?.kind==='Armor')return false;
   if(goods[k]?.weapon&&!goods[k].weapon.throwOnly)return false;
   if(k==='annexCard'&&state.bag.annexCard)return false;
   return true;
 };
 const count=(side,k)=>tokens.has(k)?(side?wallet.tokens[tokens.get(k)]||0:0):k==='caps'?((side?wallet:state).caps||0):side?(stock[k]||0):loose16(state,k);
 let receipt=null;
 const list=side=>receipt?receipt[side]:side===0
   ?playerPackList2274(state).filter(k=>eligible(k,0)&&count(0,k)>0)
   :Object.keys(catalog).filter(k=>eligible(k,1)&&count(1,k)>0);
 let page=[0,0],focus=1,tries=0,moves=0,caught=false,qty=null,closed=false;
 const facingInfo=steal&&stealActor?stealFacingMod22(stealActor):{mod:0,label:''};
 const isLockerSound=!fitting&&!steal&&(id==='cache'||/locker|footlocker|armory|safe|cabinet/i.test(id+' '+name));
 hint('');startAudio();if(!fitting)audio.play(opts?.cycleFree?'tick':isLockerSound?'lockerOpen':'lootOpen');
 modal.className=takeOnly?'loot22 field-stock':'loot22';modal.setAttribute('aria-label',(steal?'Steal from ':'Search ')+name);
 const close=()=>{
  if(closed)return;
  closed=true;pane.onkeydown=null;pane.oncontextmenu=null;modal.classList.remove('command16');modal.removeAttribute('aria-label');
  if(isLockerSound)audio.play('lockerClose');
  hide();renderVitals();renderSlot();
  const xp=steal&&pocketReward2274(moves,caught,skillVal16('steal'));
  if(xp)awardXP21(xp,'a clean lift');
 };
 const cancel=()=>{if(qty){qty.remove();qty=null;base.inert=false;done.focus()}else close()};
 onExit=cancel;
 const cycleHtml=!steal&&nearby.list.length>1
   ?'<div class="lootCycle2274" role="group" aria-label="Cycle adjacent bodies and containers"><button type="button" class="cycPrev" title="Previous nearby body or container (← / [)" aria-label="Previous nearby body or container">◀</button><span class="cycCount">'+(nearby.index+1)+' / '+nearby.list.length+'</span><button type="button" class="cycNext" title="Next nearby body or container (→ / Tab / ])" aria-label="Next nearby body or container">▶</button></div>'
   :'';
 pane.innerHTML='<div class="lootBase"><canvas class="face" width="240" height="368"></canvas><canvas class="face right" width="240" height="368"></canvas>'+
 '<div class="notice" aria-live="polite"></div><div class="stamp"></div>'+cycleHtml+
 [0,1].map(s=>'<section tabindex="0" class="well '+(s?'right':'')+'" aria-label="'+(s?labelText(name):'Your pack')+'"></section>'+
 [-1,1].map(d=>'<button class="hw scroll '+(s?'right ':'')+(d>0?'down':'')+'" data-side="'+s+'" data-step="'+d+'" aria-label="'+(s?labelText(name):'Pack')+(d>0?' down':' up')+'"></button>').join('')).join('')+
 (steal?'<div class="lock" title="No bulk transfer while stealing"></div>':'<button class="hw take" aria-label="Take All" title="Take All"></button>')+
 '<button class="hw done" aria-label="Done" title="Done (Enter or Esc)"></button></div>';
 const base=pane.firstChild,panels=[...base.querySelectorAll('.well')],done=base.querySelector('.done'),take=base.querySelector('.take'),notice=base.querySelector('.notice');
 base.querySelector('.stamp').textContent=name;
 const cycleTarget=delta=>{
  if(closed||qty||receipt||steal||nearby.list.length<2)return;
  const next=nearby.list[(nearby.index+delta+nearby.list.length)%nearby.list.length];
  if(!next)return;
  closed=true;pane.onkeydown=null;pane.oncontextmenu=null;modal.classList.remove('command16');
  loot22(next.id,next.name,next.stock,false,next.wallet,{cycleFree:true,anchor:nearby.anchor});
 };
 if(base.querySelector('.cycPrev'))base.querySelector('.cycPrev').onclick=()=>cycleTarget(-1);
 if(base.querySelector('.cycNext'))base.querySelector('.cycNext').onclick=()=>cycleTarget(1);
 if(steal&&stealActor){
  const other=combatId2274(stealActor);
  const live=state.traps?.filter(t=>t.armed&&(t.carrier==='@player'||other&&t.carrier===other))||[];
  if(live.length){
   const box=document.createElement('div');
   box.className='livePocket';
   for(const tr of live){
    const take=tr.carrier===other;
    const b=document.createElement('button');b.type='button';
    b.textContent=(take?'Take ':'Plant ')+goods[tr.id].name+' · '+fuseSeconds2274(tr)+' s';
    b.onclick=()=>transfer(Number(take),tr.id,1,tr);
    box.append(b);
   }
   base.append(box);
  }
 }
 const faces=base.querySelectorAll('canvas');
 if(!window.castMotion?.inventory(faces[0].getContext('2d'),2,120,326,279,null))
  castFrame(faces[0].getContext('2d'),playerSkin(),2,0,120,326,279,state.appearance);
 faces[0].dataset.portraitState=state.hp<=0?'dead':'alive';
 const g=faces[1].getContext('2d');
 if(fitting){
  const img=fitting.image;
  if(img?.width){
   const scale=Math.min(212/img.width,324/img.height);
   const w=img.width*scale,h=img.height*scale;
   g.drawImage(img,(240-w)/2,(368-h)/2,w,h);
  }
 }
 else if(id==='enemy')renderNpcPortrait2274(faces[1],state.combat.foe,{mode:'full',dead:state.combat.foe.hp<=0});
 else if(id==='companion'&&state.companion)renderNpcPortrait2274(faces[1],state.companion,{mode:'full'});
 else if(id==='ground'){
  g.fillStyle='#1d1b15';g.fillRect(0,0,240,368);
  g.strokeStyle='#6e6246';g.lineWidth=3;g.strokeRect(24,84,192,196);
  g.fillStyle='#c9b683';g.font='bold 22px Panel,sans-serif';g.textAlign='center';
  g.fillText('GROUND PILE',120,174);
  g.font='16px Panel,sans-serif';g.fillStyle='#8fd86c';
  g.fillText('DROPPED GEAR',120,206);
 }
 else if(id==='armory')g.drawImage($('#plate'),625,110,165,160,12,42,216,210);
 else if(id==='cache')g.drawImage($('#plate'),555,210,130,175,10,18,220,296);
 else if(id.startsWith('npc:')){
  const nt=state.npcCombat?.[id.slice(4)]||stealActor;
  if(nt)renderNpcPortrait2274(faces[1],nt,{mode:'full',dir:3});
 }
 else {
  const ct=state.npcCombat?.[npcKey(window.ACTIVE_ZONE_ID,id)]||state.npcCombat?.[npcKey('processingGate',id)];
  const actor=id==='keeper'?window.SERVANTS_NPCS.keeper:person22(id);
  const target=ct?{...actor,...ct,skin:ct.skin||(id==='keeper'?(npc.skin||'Combat'):actor?.skin||'Peasant')}:{...(actor||{}),skin:id==='keeper'?(npc.skin||'Combat'):(actor?.skin||'Peasant')};
  renderNpcPortrait2274(faces[1],target,{mode:'full',dir:3});
 }
 function tell(text){
  notice.replaceChildren();
  const line=document.createElement('strong');
  line.textContent=steal?('Steal '+skillVal16('steal')+'%'+(facingInfo.label?' · '+facingInfo.label:'')):'Wt '+totalWeight21()+'/'+carryWeight21();
  notice.append(line,document.createElement('br'),text);
 }
 const start=()=>tell(takeOnly?'Click or drag from the right to take items.':steal?'Bulky items and repeated attempts draw attention. Arm a charge before planting it.':nearby.list.length>1?'Drag or click items. Use ◀ / ▶ or Tab to cycle nearby bodies & containers.':'Drag between columns or click an item.');
 let lootCmd=false;
 const toggleLootCmd=e=>{
  e.preventDefault();
  e.stopPropagation();
  if(qty||receipt)return;
  lootCmd=!lootCmd;
  modal.classList.toggle('command16',lootCmd);
  base.classList.toggle('command16',lootCmd);
  audio.play('tick');
  redraw();
  tell(lootCmd?'Command cursor — click to examine or hold on an item for actions. Right-click for Hand.':'Hand cursor — click or drag items to transfer.');
 };
 pane.oncontextmenu=toggleLootCmd;
 function redraw(){
  for(const s of [0,1]){
   const items=list(s),col=panels[s],max=Math.max(0,items.length-6);
   page[s]=limit(page[s],0,max);
   col.innerHTML=items.slice(page[s],page[s]+6).map(k=>{
    const n=count(s,k);
    const label=labelText(catalog[k].name);
    const pic=k==='caps'?'<span class="lootArt money24" aria-hidden="true"></span>':tokens.has(k)?'':icon(k);
    return '<button type="button" draggable="'+(!lootCmd&&(!takeOnly||s===1))+'" data-side="'+s+'" data-loot="'+k+'" aria-label="'+(s?'Take ':steal?'Plant ':takeOnly?'In pack ':'Store ')+label+' ×'+n+'">'+(pic||'<span class="stock-label">'+label+'</span>')+(n>1||storage?'<b>×'+n+'</b>':'')+'</button>';
   }).join('')||'<span class="empty">Empty</span>';
   for(const btn of base.querySelectorAll('.scroll[data-side="'+s+'"]')){
    const step=+btn.dataset.step;
    btn.disabled=step<0?page[s]===0:page[s]===max;
    btn.onclick=()=>scroll(s,step);
   }
  }
  if(take)take.disabled=!!receipt||!list(1).length;
  if(receipt)return;
  const items=[...base.querySelectorAll('[data-loot]')];
  for(const b of items){
   const s=+b.dataset.side,k=b.dataset.loot;
   b.onclick=()=>{
    if(b._didHold){b._didHold=false;return;}
    if(lootCmd){tell(catalog[k].name+' · '+catalog[k].description);audio.play('tick');return;}
    if(takeOnly&&!s)tell(catalog[k].name+' ×'+count(s,k));
    else request(s,k);
   };
   b.onpointerenter=b.onfocus=()=>{focus=s;tell(catalog[k].name+' · '+count(s,k)+' · '+stackWeight(k,count(s,k),s?null:state)+' lb')};
  }
  wireItemDrag(takeOnly?items.filter(b=>b.dataset.side==='1'):items,panels,(b,t)=>!lootCmd&&t!==panels[+b.dataset.side],b=>request(+b.dataset.side,b.dataset.loot));
  for(const b of items){
   const s=+b.dataset.side,k=b.dataset.loot;
   let holdTimer=null;
   b.addEventListener('pointerdown',e=>{
    if(e.button!==0||!lootCmd||qty||receipt)return;
    b._didHold=false;clearTimeout(holdTimer);
    const cx=e.clientX,cy=e.clientY;
    holdTimer=setTimeout(()=>{
     b._didHold=true;
     const acts=[{icon:'look',label:'Examine',fn:()=>{tell(catalog[k].name+' · '+catalog[k].description);audio.play('tick');}}];
     if(!s&&magazineCapacity18(goods[k]?.weapon)&&weaponState(k).rounds>0){
      acts.push({icon:'unload',label:'Unload',fn:()=>{if(unload18(k)){audio.play(weaponSfx2274(k).reload);redraw();}else audio.play('denied');}});
     }
     if(!s&&k!=='caps'&&k!=='key'&&k!=='tag'&&k!=='bondReceipt'&&(!state.room||activeGrid().length>0)){
      acts.push({icon:'drop',label:'Drop',fn:()=>{if(dropItem21(k,1,-1)){audio.play('drop');redraw();}else audio.play('denied');}});
     }
     acts.push({icon:'cancel',label:'Cancel',cls:'cancel16',fn:()=>{}});
     window.openItemHoldMenu2274?.(base,cx,cy,acts);
    },240);
   });
   const cancelHold=()=>clearTimeout(holdTimer);
   b.addEventListener('pointerup',cancelHold);
   b.addEventListener('pointerleave',cancelHold);
   b.addEventListener('pointercancel',cancelHold);
  }
 }
 function scroll(s,n){if(qty||receipt)return;focus=s;page[s]+=n;redraw()}
 function valid(s,k,n){
  return (!takeOnly||s===1)&&!modal.classList.contains('opening2274')&&!receipt&&!closed&&modal.open&&base.isConnected&&eligible(k,s)&&Number.isInteger(n)&&n>=1&&n<=count(s,k);
 }
 // Keep plain locker counts separate from magazine metadata. For a body,
 // import its final chamber once, only when an exchange actually commits.
 function planMove(side,items){
  const key=window.ACTIVE_ZONE_ID+'/'+id,meta=wallet===stock?state.containerLoads?.[key]:wallet;
  const other={bag:stock,caps:wallet.caps||0,weapons:{...meta?.weapons},extraLoads:{...meta?.extraLoads},
    carryMax:wallet.carryMax};
  const armed=wallet.dead&&wallet.weapon&&stock[wallet.weapon]&&magazineCapacity18(goods[wallet.weapon]?.weapon);
  if(armed&&!other.weapons[wallet.weapon]){
   const gun=wallet.weapon,mag=emptyLoad2274(gun);
   mag.rounds=wallet.rounds||0;mag.ammoType=wallet.fieldAmmo||mag.ammoType;
   if(wallet.attachment)mag.attachment=true;
   other.weapons[gun]=mag;
  }
  const rows={...items},cash=rows.caps||0;
  delete rows.caps;
  const pile=(curEntry?.groundDrops||[]).filter(d=>state.drops.includes(d));
  const groundMoves=[];
  if(isGround)for(const [k,n] of Object.entries(rows)){
   if(side){
    const loads=[];
    let left=n;
    for(const dr of pile){
     if(dr.id!==k)continue;
     const count=Math.min(left,dr.qty||1);
     if(goods[k].deviceCharges||magazineCapacity18(goods[k].weapon)){
      for(let i=0;i<count;i++)loads.push(dr.loads?.[i]||emptyLoad2274(k));
     }
     groundMoves.push({dr,count});left-=count;
     if(!left)break;
    }
    if(left)return null;
    if(loads.length)writeLoads2274(other,k,loads);
   }else{
    const loads=goods[k].deviceCharges||magazineCapacity18(goods[k].weapon)?freeLoads2274(state,k).slice(0,n).map(i=>readLoad2274(state,k,i)):[];
    groundMoves.push({id:k,qty:n,loads,zoneId:window.ACTIVE_ZONE_ID,x:Math.round(nearby.anchor?.x??player.x),
     y:Math.round((nearby.anchor?.y??player.y)+6),cellIdx:activeGrid().indexOf(player.cell)});
   }
  }
  const complete=planGoods2274(state,other,side?{}:rows,side?rows:{},side?0:cash,side?cash:0);
  if(!complete)return null;
  return ()=>{
   complete();
   if(cash)wallet.caps=other.caps;
   if(isGround){
    for(const step of groundMoves){
     if(side){
      const {dr,count}=step;
      dr.qty=(dr.qty||1)-count;dr.loads?.splice(0,count);
      if(!dr.qty)state.drops.splice(state.drops.indexOf(dr),1);
     }else{
      (state.drops??=[]).push(step);
      (curEntry.groundDrops??=[]).push(step);
     }
    }
    renderDrops21();
   }else{
    const holder=wallet===stock?((state.containerLoads??={})[key]??={}):wallet;
    holder.weapons=other.weapons;holder.extraLoads=other.extraLoads;
    if(armed){wallet.rounds=0;wallet.attachment=false;if(!stock[wallet.weapon])wallet.weapon=null;}
   }
   if(side&&rows.wrench)state.story.toolIssued=true;
   if(side&&rows.connarLedger)update('Inside the cover, fresh pencil. “Two ticks on the yard grate. Tell Sneed what the needle says.”');
   if(id==='cache')state.searched=list(1).length===0;
  };
 }
 function transfer(s,k,n,live=null){
  if(live){
   if(!steal||closed||qty||!modal.open||!base.isConnected||!live.armed||!state.traps.includes(live)||
     live.carrier!==(s?combatId2274(stealActor):'@player'))return;
  }else if(!valid(s,k,n))return;
  const commit=live?()=>attachFuse2274(live,s?player:stealActor):storage?null:planMove(s,{[k]:n});
  if(!storage&&!commit)return tell('Check the quantity and carry weight.');
  if(steal){
   if(!canPickPocket2274(stealActor))return tell('That pocket is out of reach.');
   const r=pocketRoll2274(stealActor,k,tries++);
   if(r.caught){
    caught=true;
    const aid=stealActor?.id||id;
    state.story.caughtBy??={};state.story.caughtBy[aid]=true;
    if(typeof modNpcReaction2274==='function')modNpcReaction2274(stealActor||aid,-35);
    stopSneak2274();audio.play('denied');close();
    const who=stealActor||(id==='keeper'?npc:person22(id));
    const isGuard=stealActor?.faction==='vcSecurity'||aid==='keeper';
    const fightsBack=isGuard||['enclave','bos','slaver','scavenger','stacksBell'].includes(stealActor?.faction)||!!stealActor?.weapon||!!stealActor?.brawler;
    spawnFloat16(who,isGuard?'Hands off!':fightsBack?'Hey! Thief!':'Thief! Guards!','bark');
    update(name+' caught you! Nothing changed hands.');
    if(window.mapperSession?.stolen?.(stealActor,fightsBack))return;
    if(isGuard){
      state.story.heat=Math.min(10,(state.story.heat||0)+2);
      startHostileEncounter(stealActor?.zoneId||window.ACTIVE_ZONE_ID,aid,'Hands where I can see them!');
    }else if(fightsBack){
      state.story.heat=Math.min(10,(state.story.heat||0)+1);
      startHostileEncounter(stealActor?.zoneId||window.ACTIVE_ZONE_ID,aid,'Nobody picks my pocket!');
    }else{
      if(!alertNearbyGuards(stealActor,'Halt, thief!'))return;
      state.story.heat=Math.min(10,(state.story.heat||0)+1);
      const side=localSide(stealActor);
      const repKey=['stacks','followers','ncr','bos'].includes(side)?side:'vaultCity';
      if(typeof addRep2274==='function')addRep2274(repKey,-1);
      if(side==='caravan'||aid==='caravanMira')addRep2274('caravan',-1);
    }
    return;
   }
   if(!r.ally)moves++;
  }
  if(storage){
    const apply=s?storage.take:storage.deposit;
    if(!apply(selection(k,n))){if(storage.error)tell(storage.error);return}
  }else commit();
  audio.play('pickup');
  const message=(steal?(s?'Stole ':'Planted '):(s?'Took ':'Stored '))+catalog[k].name+(n>1?' ×'+n:'')+'.';
  if(live){close();renderStatus16();update(message+' Live fuse · '+fuseSeconds2274(live)+' s.');return;}
  update(message);redraw();tell(message);
  if(steal&&stealActor&&s===1)window.Travellers?.witness('pocket');
  if(steal&&stealActor&&!window.mapperSession)window.notifyDistrictLife?.('pocket',{id:stealActor.id,item:k,taking:s===1});
 }
 function request(s,k){
  if(qty||!valid(s,k,1))return;
  if(steal&&s===0&&(goods[k]?.kind==='Armor'||k==='bondReceipt')){
   audio.play('denied');
   tell('You cannot plant '+catalog[k].name+' in '+name+'’s pocket.');
   return;
  }
  const max=count(s,k);
  if(max===1)return transfer(s,k,1);
  base.inert=true;qty=document.createElement('div');qty.className='amount';qty.setAttribute('role','group');
  qty.innerHTML=labelText(catalog[k].name)+' ×'+max+'<input type="number" aria-label="Quantity" min="1" max="'+max+'" value="1"><input aria-label="Adjust quantity" type="range" min="1" max="'+max+'" value="1"><button>All</button><button>Done</button><button>Cancel</button>';
  pane.append(qty);
  const [v,r]=qty.querySelectorAll('input'),[all,ok,no]=qty.querySelectorAll('button');
  v.oninput=()=>r.value=v.value;r.oninput=()=>v.value=r.value;
  all.onclick=()=>v.value=r.value=max;
  ok.onclick=()=>{const n=Number(v.value);if(!valid(s,k,n)){v.focus();v.reportValidity();return}cancel();transfer(s,k,n)};
  no.onclick=cancel;v.focus();v.select();
 }
 for(const [s,col] of panels.entries()){
  col.onwheel=e=>{e.preventDefault();scroll(s,Math.sign(e.deltaY))};
  col.onpointerenter=col.onfocus=()=>{focus=s};
 }
 if(take)take.onclick=()=>{
  if(closed||qty||receipt||!modal.open||!base.isConnected)return;
  const items=list(1),owner=state;
  if(!items.length)return;
  if(storage){
   if(modal.classList.contains('opening2274'))return;
   if(!storage.take(null)){if(storage.error)tell(storage.error);return}
   audio.play('pickup');
   close();
   return;
  }
  const amounts=items.map(k=>count(1,k));
  // Transfer every stack in this click, including rows beyond the viewport.
  const commit=planMove(1,Object.fromEntries(items.map((k,i)=>[k,amounts[i]])));
  if(!commit)return tell('That is too heavy to carry.');
  commit();
  const rest=list(0).filter(k=>!items.includes(k));
  receipt=[[...items,...rest],[]];
  base.inert=true;
  page=[0,0];
  redraw();
  audio.play('pickup');
  update('Took everything from '+name+'.');
  setTimeout(()=>{
   if(!closed&&state===owner&&modal.open&&base.isConnected)close();
  },250);
 };
 done.onclick=close;
 base.parentNode.onkeydown=function keys(e){
  if(!base.isConnected){pane.onkeydown=null;return}
  if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();(qty?qty.querySelectorAll('button')[1]:done).click();return}
  if(qty)return;
  if(!steal&&nearby.list.length>1&&(e.key==='Tab'||e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='['||e.key===']')){
   e.preventDefault();e.stopPropagation();
   const dir=(e.key==='ArrowLeft'||e.key==='['||(e.key==='Tab'&&e.shiftKey))?-1:1;
   cycleTarget(dir);
   return;
  }
  const n=({Home:-100,End:100,PageUp:-6,PageDown:6,ArrowUp:-1,ArrowDown:1})[e.key];
  if(n){e.preventDefault();scroll(focus,n);panels[focus].focus({preventScroll:true})}
 };
 redraw();start();
 const reveal=()=>{present20();done.focus({preventScroll:true})};
 const present=()=>fitting?presentStorage2274(fitting,reveal):reveal();
 if(motion20?.fixture&&motion20.contact&&fitting){
  // The hinge moves during the returning hand, before the pane covers it.
  releaseLid2274();
  if(fitting.lid(true))activeLid2274=fitting;
  motion20.present=reveal;
 }else if(motion20?.contact)motion20.present=present;
 else present();
}
async function fullscreen22(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{update('Fullscreen unavailable. Try F11 in a desktop browser.')}
}
document.addEventListener('fullscreenchange',()=>requestAnimationFrame(fit));
// Tile the metal between the outer knob and the instrument frame at any aspect ratio.
(()=>{
 const pic=new Image(),root=document.documentElement;
 pic.onload=()=>{
  const cut=(x,w,name)=>{
   const c=document.createElement('canvas');c.width=w;c.height=214;
   c.getContext('2d').drawImage(pic,x,938,w,214,0,0,w,214);
   root.style.setProperty(name,'url('+c.toDataURL()+')');
  };
  cut(0,116,'--knob22');cut(116,53,'--edge22');cut(78,34,'--rail22');
 };
 pic.src=getComputedStyle(root).getPropertyValue('--loot22').match(/data:image[^"')]+/)[0];
})();
// One local transaction for native mouse drag and finger/pen drag. Never
// accept a transfer that started outside this instance of the dialog.
function wireItemDrag(sources,targets,accept,drop){
  let source=null,touch=null,ghost=null,over=null;
  function highlight(target){
    if(over===target)return;
    over?.classList.remove('over');
    over=target;
    over?.classList.add('over');
  }
  function reset(){
    highlight(null);
    ghost?.remove();
    source=touch=ghost=null;
  }
  function finish(target){
    const origin=source;
    reset();
    if(origin&&target&&accept(origin,target))drop(origin,target);
  }
  function hit(e){
    const node=document.elementFromPoint(e.clientX,e.clientY);
    return targets.find(t=>t.contains(node)&&accept(source,t))||null;
  }
  for(const node of sources){
    node.ondragstart=e=>{
      if(touch||node.hidden||node.draggable===false)return e.preventDefault();
      source=node;
      audio.play('lift');
      e.dataTransfer.effectAllowed='move';
      e.dataTransfer.setData('application/x-lastdraw-item',node.dataset?.loot||'');
    };
    node.ondragend=reset;
    let suppressClick=false;
    const click=node.onclick;
    node.onclick=e=>{
      if(suppressClick&&e?.detail){suppressClick=false;return}
      click?.(e);
    };
    node.onpointerdown=e=>{
      suppressClick=false;
      if((e.pointerType==='mouse'&&!node.closest('.loot22'))||e.isPrimary===false||node.draggable===false||source)return;
      source=node;
      touch={id:e.pointerId,x:e.clientX,y:e.clientY};
      node.setPointerCapture(e.pointerId);
    };
    node.onpointermove=e=>{
      if(e.pointerId!==touch?.id||source!==node)return;
      if(!ghost){
        if(Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<7)return;
        ghost=node.querySelector('.lootArt').cloneNode(true);
        ghost.classList.add('inv-drag');
        node.closest('#window').append(ghost);
        audio.play('lift');
      }
      ghost.style.left=e.clientX+'px';
      ghost.style.top=e.clientY+'px';
      highlight(hit(e));
    };
    node.onpointerup=e=>{
      if(e.pointerId!==touch?.id||source!==node)return;
      if(!ghost)return reset();
      suppressClick=true;
      finish(hit(e));
    };
    node.onpointercancel=node.onlostpointercapture=e=>{
      if(e.pointerId===touch?.id&&source===node)reset();
    };
    node.oncontextmenu=e=>{if(touch)e.preventDefault()};
  }
  for(const target of targets){
    target.ondragover=e=>{
      if(!source||touch||!accept(source,target))return;
      e.preventDefault();
      highlight(target);
    };
    target.ondragleave=e=>{if(!target.contains(e.relatedTarget))highlight(null)};
    target.ondrop=e=>{
      if(!source||touch)return;
      e.preventDefault();
      finish(target);
    };
  }
}



// === Build 37 Module 14 ===
// The eight anchors are in a 400-unit square. The first creature frame is
// centered at native resolution, so the scan and callouts scale together.
const aimLocations = [
  ['tail',     154,  76],
  ['carapace', 153, 216],
  ['hindlegs',  82, 226],
  ['forelegs', 151, 291],
  ['brain',    208, 235],
  ['eyes',     230, 246],
  ['head',     247, 262],
  ['claw',     228, 309]
];

// Derive a phosphor contour scan from the same pose used in the yard.
// Work on a copy, leaving the shared game sprite and its alpha untouched.
function drawAimScan(canvas,frame){
  const g=canvas.getContext('2d'),n=canvas.width;
  g.drawImage(frame,Math.round((n-frame.width)/2),Math.round((n-frame.height)/2));
  try{
    const scan=g.getImageData(0,0,n,n),d=scan.data,v=new Uint8Array(n*n);
    for(let i=0;i<v.length;i++)v[i]=(d[4*i]+2*d[4*i+1]+d[4*i+2])>>2;
    for(let i=n;i<v.length-n;i++){
      const j=4*i;
      if(!d[j+3])continue;
      const rim=!(d[j-1]&&d[j+7]&&d[j-4*n+3]&&d[j+4*n+3]);
      const edge=Math.abs(v[i-1]-v[i+1])+Math.abs(v[i-n]-v[i+n]);
      const light=rim?213:Math.min(233,.59*v[i]+edge*1.52);
      d[j]=10+light*.67;d[j+1]=36+light;d[j+2]=19+light*.51;
    }
    g.putImageData(scan,0,0);
  }catch{
    g.save();
    g.globalCompositeOperation='source-atop';
    g.fillStyle='rgba(76, 232, 96, 0.56)';
    g.fillRect(0,0,n,n);
    g.restore();
  }
}

const humanAimLocations = [
  ['eyes',     200,  72, 'Eyes'],
  ['head',     200,  96, 'Head'],
  ['leftArm',  248, 178, 'Left Arm'],
  ['leftLeg',  222, 294, 'Left Leg'],
  ['torso',    200, 176, 'Torso'],
  ['groin',    200, 224, 'Groin'],
  ['rightArm', 152, 178, 'Right Arm'],
  ['rightLeg', 178, 294, 'Right Leg']
];

function drawHumanAimCanvas(t){
  const c=document.createElement('canvas');c.width=400;c.height=400;
  const g=c.getContext('2d');g.imageSmoothingQuality='high';
  castFrame(g,t.skin||'Peasant',2,0,200,356,286,Appearance.clean(t.appearance));
  return c;
}

function aimSites2274(target){
  const family=criticalFamily2274(target);
  if(family<5||family===18||family===19)return humanAimLocations;
  if(family===6)return aimLocations;
  // Use the silhouette's anatomy. The slot identifies a rules location only.
  const names={
    5:['Heads','Left foreleg','Right foreleg','Body','Right hindleg','Left hindleg','Eyes','Udder'],
    8:['Crown','Left fin','Right fin','Body','Right tendril','Left tendril','Eyes','Sac'],
    9:['Head','Left reach','Right reach','Body','Right legs','Left legs','Eyes','Belly'],
    10:['Dome','Left tool','Right tool','Chassis','Right drive','Left drive','Sensors','Power cell'],
    12:['Head','Left blade','Right blade','Thorax','Right legs','Left legs','Eyes','Abdomen'],
    13:['Head','Left claw','Right claw','Chest','Right leg','Left leg','Eyes','Belly'],
    14:['Bud','Left vine','Right vine','Stalk','Right roots','Left roots','Pollen sac','Bulb'],
    15:['Head','Left claw','Right claw','Body','Right leg','Left leg','Eyes','Tail'],
    16:['Crest','Left tendril','Right tendril','Body','Right leg','Left leg','Maw','Belly'],
    17:['Head','Left mandible','Right mandible','Thorax','Right legs','Left legs','Eyes','Abdomen']
  }[family]||['Head','Left foreleg','Right foreleg','Body','Right hindleg','Left hindleg','Eyes','Belly'];
  const at=[[244,132],[221,250],[256,262],[192,180],[134,271],[98,249],[258,127],[161,219]];
  return ['head','eyes','leftArm','leftLeg','torso','groin','rightArm','rightLeg'].map(key=>{
    const i=criticalSite2274[key];return [key,...at[i],names[i]];
  });
}
function showAim(mode,moveAP,select,explicitTarget=null,originCell=null){
  const target=explicitTarget||activeTarget()||state.combat.foe;
  const from=originCell||player;
  const isHuman=criticalFamily2274(target)<5;
  const locs=aimSites2274(target);
  const {ap}=state.combat,total=moveAP+mode.ap,short=total>ap;
  const options=locs.map(([id,,,customLabel],i)=>{
    const chance=aimChance(id,target,originCell),label=customLabel||(id[0].toUpperCase()+id.slice(1));
    const blocked=mode.weapon&&!mode.thrust&&window.traceWall(from,target);
    const rate=chance>0||blocked?chance+'%':'--';
    return `<button type="button" data-part="${id}" aria-label="${label} ${rate}"
      aria-keyshortcuts="${i+1}" ${(chance>0||blocked)&&!short?'':'disabled'}>
      <kbd>${i+1}</kbd><span>${label}</span><b>${rate}</b>
    </button>`;
  });
  const panel=`
    <div class="aim-screen" role="group" aria-label="Select a location">
      <div class="aim-bank">${options.slice(0,4).join('')}</div>
      <div class="aim-scan" aria-hidden="true">
        <canvas width="400" height="400"></canvas>
        <svg viewBox="0 0 400 400">
          <path class="aim-wire"/>
          <g class="aim-focus">
            <path d="M-8-17h-9v9M8-17h9v9M-8 17h-9v-9M8 17h9v-9"/>
            <circle r="3"/>
          </g>
        </svg>
      </div>
      <div class="aim-bank">${options.slice(4).join('')}</div>
    </div>
    <div class="aim-cost${short?' short':''}">
      <span>${moveAP?'Move '+moveAP+' + ':''}${mode.name} ${mode.ap}</span>
      <strong>${total} / ${ap} AP</strong>
    </div>`;
  show('Targeted attack · '+target.hp+' HP',target.name||'Radscorpion','',[],panel,'targeting');
  const cancel=$('.targeting .close'),scan=$('.aim-scan'),screen=$('.aim-screen');
  cancel.innerHTML='<i></i>Cancel';
  cancel.setAttribute('aria-label','Cancel');
  const buttons=[...screen.querySelectorAll('[data-part]')];
  const wire=$('.aim-wire'),focus=$('.aim-focus');
  drawAimScan(scan.querySelector('canvas'),!target.isDog&&window.sheetCast?.uses(target)?sheetCast.aim(target):target.isWild?roadFauna.aim(target):target.isRat?rats.aim():target.isDog?yardDog.aim():isHuman?drawHumanAimCanvas(target):art.creature[0]);

  let active=-1,committed=false;
  function highlight(i){
    if(i===active||i<0)return;
    buttons[active]?.classList.remove('lit');
    buttons[i].classList.add('lit');
    active=i;
    const [,x,y]=locs[i],left=i<4,sign=left?1:-1;
    const start=left?0:400,level=(i%4)*100+50;
    wire.setAttribute('d',`M${start} ${level}h${sign*25}L${x-sign*35} ${y}h${sign*18}`);
    focus.setAttribute('transform',`translate(${x} ${y})`);
  }
  buttons.forEach((b,i)=>{
    b.onpointerenter=b.onpointerdown=b.onfocus=()=>highlight(i);
    b.onclick=()=>{
      if(committed||b.disabled||!modal.open||!screen.isConnected)return;
      committed=true;
      hide();
      select(b.dataset.part);
    };
  });
  highlight(target.isRat||target.isDog||target.isWild?0:isHuman?4:1);
  // The picture is a safe preview surface on touch screens. Only a named
  // control or its shortcut commits an action and returns to the combat clock.
  scan.onpointermove=scan.onpointerdown=e=>{
    if(e.type==='pointerdown')e.preventDefault(); // Keep shortcut focus inside the controls.
    const r=scan.getBoundingClientRect();
    const x=400*(e.clientX-r.left)/r.width,y=400*(e.clientY-r.top)/r.height;
    let best=Infinity,nearest=0;
    for(const [i,[,px,py]] of locs.entries()){
      const dist=(px-x)**2+(py-y)**2;
      if(dist<best){best=dist;nearest=i}
    }
    highlight(nearest);
  };
  // These nodes are replaced by show() on each new dialog. Keep bindings off
  // window so the number keys revert to ordinary dialog choices on dismissal.
  $('.targeting .cap').onkeydown=$('.targeting .body').onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const digit=/^[1-8]$/.test(e.key),step={ArrowUp:-1,ArrowDown:1,ArrowLeft:4,ArrowRight:4}[e.key];
    if(!digit&&!step)return;
    e.preventDefault();e.stopPropagation();
    if(digit){if(!e.repeat)buttons[Number(e.key)-1]?.click();return}
    const n=buttons.length;
    const next=(active+n+step)%n;
    for(let i=0;i<n;i++){
      const b=buttons[(next+n+i*Math.sign(step))%n];
      if(!b.disabled){b.focus();break}
    }
  };
}



// === Build 37 Module 15 ===
// Character sheet calculations and transactional skill allocation.
// Source references and encounter-specific defaults are in docs/stats-v7.md.
const CharacterStats = (() => {
  const presets = Object.freeze([[1,35],[5,75],[6,80],[9,100],[12,115],[16,130]].map(Object.freeze));
  const levels = new Map(presets);
  const ranks = ['Very Bad','Bad','Poor','Fair','Average','Good','Very Good','Great','Excellent','Heroic'];
  const attributes = [
    ['strength', 'ST', 'Strength', 'Physical power. Raises carrying capacity and the upper end of unarmed damage.'],
    ['perception', 'PE', 'Perception', 'Attention to sights and sounds. Affects Sequence and several technical skills.'],
    ['endurance', 'EN', 'Endurance', 'Stamina and resilience. Sets natural resistances and healing rate.'],
    ['charisma', 'CH', 'Charisma', 'The impression you make on others. Governs Speech and Barter.'],
    ['intelligence', 'IN', 'Intelligence', 'Reasoning and learning. Sets the starting values of several skills and the training allowance.'],
    ['agility', 'AG', 'Agility', 'Coordination and speed. Affects movement, physical skills and available techniques.'],
    ['luck', 'LK', 'Luck', 'Your knack for catching a break. Sets base critical chance and Gambling.']
  ];
  // The same coefficients drive the calculation and the displayed formula.
  // Each row contains the flat bonus, multiplier and summed attribute codes.
  const training = [
    ['smallGuns', 'Small Guns', 5, 4, ['AG'], 'The basic ranged combat skill. Its starting rating depends on Agility.'],
    ['bigGuns', 'Big Guns', 0, 2, ['AG'], 'A separate rating for heavy equipment. Training here leaves other combat skills unchanged.'],
    ['energyWeapons', 'Energy Weapons', 0, 2, ['AG'], 'A specialist combat skill for prewar energy technology.'],
    ['unarmed', 'Unarmed', 30, 2, ['AG','ST'], 'Improves your chance to connect. Level, Strength, Agility and skill determine your available techniques.'],
    ['meleeWeapons', 'Melee Weapons', 20, 2, ['AG','ST'], 'A close combat specialty separate from the Unarmed skill.'],
    ['throwing', 'Throwing', 0, 4, ['AG'], 'Hand coordination when tossing an object at a distant spot.'],
    ['firstAid', 'First Aid', 0, 2, ['PE','IN'], 'Field care for minor wounds and bruising. Perception and Intelligence contribute equally.'],
    ['doctor', 'Doctor', 5, 1, ['PE','IN'], 'Medical expertise for serious injuries, crippled limbs, diagnostics, and Vault City clinics.'],
    ['sneak', 'Sneak', 5, 3, ['AG'], 'Moving quietly and keeping out of sight. Press X to enter Sneak and slip past guards or hostile creatures.'],
    ['lockpick', 'Lockpick', 10, 1, ['PE','AG'], 'A talent for stubborn locks, lockers, and security doors. Use Skilldex or hold-click on locked fixtures.'],
    ['steal', 'Steal', 0, 3, ['AG'], 'Sleight of hand. Lets you lift passes, keys, or gear from pockets — or plant timed traps.'],
    ['traps', 'Traps', 10, 1, ['PE','AG'], 'Awareness of concealed trip-mines and hazards, plus arming and disarming explosives cleanly.'],
    ['science', 'Science', 0, 4, ['IN'], 'Understanding terminals, Auto-Docs, Vault 8 mainframes, and pre-war technology.'],
    ['repair', 'Repair', 0, 3, ['IN'], 'Practical knowledge of broken machinery, water conduits, security relays, and weapons upkeep.'],
    ['speech', 'Speech', 0, 5, ['CH'], 'Persuading Citizens, guards, councilors, and cell organizers to back your case.'],
    ['barter', 'Barter', 0, 4, ['CH'], 'Judging fair value, securing trader discounts, and negotiating tough deals.'],
    ['gambling', 'Gambling', 0, 5, ['LK'], 'Your feel for games of chance — bone dice, spotting loaded weights, and Courtyard wagers.'],
    ['outdoorsman', 'Outdoorsman', 0, 2, ['EN','IN'], 'Reading wasteland trails, flanking perimeter patrols, and surviving Northern California routes.']
  ];
  const skillIds = new Set(training.map(row => row[0]));
  const limit = 300;
  const cost = value => value >= limit ? 0 : value <= 100 ? 1 : value <= 125 ? 2 :
    value <= 150 ? 3 : value <= 175 ? 4 : value <= 200 ? 5 : 6;
  const xpForLevel = level => 500 * level * (level - 1);
  function integer(name, n, min, max) {
    if (!Number.isInteger(n) || n < min || n > max) throw new RangeError('Invalid ' + name);
    return n;
  }
  function derived(state, p) {
    const effSt = typeof effectiveStat2274 === 'function' ? effectiveStat2274('strength', state) : (p.strength ?? 5);
    const effEn = typeof effectiveStat2274 === 'function' ? effectiveStat2274('endurance', state) : (p.endurance ?? 5);
    const effLk = typeof effectiveStat2274 === 'function' ? effectiveStat2274('luck', state) : (p.luck ?? 5);
    const ap = typeof effectiveMaxAP2274 === 'function' ? effectiveMaxAP2274(state) : (typeof Rules === 'undefined' ? 5 + Math.floor(p.agility / 2) : Rules.maxAP);
    const cw = typeof carryWeight21 === 'function' ? carryWeight21(state) : 25 + (hasTrait21('smallFrame', p) ? 15 : 25) * effSt;
    const seq = typeof playerSequence16 === 'function' ? playerSequence16() : 2 * p.perception;
    const heavyBonus = hasTrait21('heavyHanded', p) ? 4 : 0;
    const hthDmgPerk = typeof perkRank2274 === 'function' ? perkRank2274('bonusHthDmg', state) * 2 : 0;
    const baseMelee = Math.max(1, effSt - 5);
    const chemCrit = typeof chemMod2274 === 'function' ? chemMod2274('crit', state) : 0;
    const perkCrit = typeof perkRank2274 === 'function' ? perkRank2274('moreCriticals', state) * 5 : 0;
    const perkDodge = typeof hasPerk2274 === 'function' && hasPerk2274('dodger', state) ? 5 : 0;
    const perkAP = typeof perkRank2274 === 'function' ? perkRank2274('actionBoy', state) : 0;
    const perkSeq = typeof perkRank2274 === 'function' ? perkRank2274('earlierSequence', state) * 2 : 0;
    const perkTough = typeof perkRank2274 === 'function' ? perkRank2274('toughness', state) * 10 : 0;
    const perkSB = typeof perkRank2274 === 'function' ? perkRank2274('strongBack', state) * 50 : 0;
    const perkPack = typeof hasPerk2274 === 'function' && hasPerk2274('packRat', state) ? 50 : 0;
    const critVal = effLk + (hasTrait21('finesse', p) ? 10 : 0) + chemCrit + perkCrit;
    return [
      ['ac', 'Armor Class', state.ac + (state.combat?.guard || 0), 'Reduces the chance of being hit. Unspent AP add to armor class for the enemy turn.' + (perkDodge ? ' (+5 Dodger.)' : '') + (hasTrait21('kamikaze', p) ? ' (Kamikaze: 0 base AC from Agility.)' : '')],
      ['ap', 'Action Points', ap, 'The full allowance for each combat turn (5 + AG / 2' + (perkAP ? ' + ' + perkAP + ' Action Boy' : '') + (hasTrait21('bruiser', p) ? ' − 2 Bruiser' : '') + ', modified by Jet). Walking one hex costs one point.'],
      ['carryWeight', 'Carry Weight', cw, 'Carrying capacity in pounds' + (perkSB + perkPack ? ' (includes +' + (perkSB + perkPack) + ' lb from perks)' : '') + '. Exceeding it marks you Overloaded and prevents running.'],
      ['meleeDamage', 'Melee Damage', baseMelee + heavyBonus + hthDmgPerk, 'Added to close-combat damage rolls.' + (heavyBonus ? ' Includes +4 from Heavy Handed.' : '') + (hthDmgPerk ? ' Includes +' + hthDmgPerk + ' from Bonus HtH Damage.' : '')],
      ['damageResistance', 'Damage Res.', (state.dr??0)+'%', 'Normal hits lose '+(state.dt??0)+' damage first. Resistance absorbs a percentage of the rest.' + (perkTough ? ' Includes +' + perkTough + '% Toughness.' : '')],
      ['poisonResistance', 'Poison Res.', (typeof poisonResist2274 === 'function' ? poisonResist2274(state) : 5 * effEn) + '%', 'Natural resistance against radscorpion venom' + (hasTrait21('fastMetabolism', p) ? ' (0% base from Fast Metabolism)' : '') + '. Cure active poison with Doctor, Radscorpion Antidote, Dr. Lin, or Dr. Troy.'],
      ['radiationResistance', 'Radiation Res.', (typeof radResist2274 === 'function' ? radResist2274(state) : Math.min(95, 2 * effEn + (typeof chemMod2274 === 'function' ? chemMod2274('radRes', state) : 0))) + '%', 'Natural resistance to radiation exposure' + (hasTrait21('fastMetabolism', p) ? ' (0% base from Fast Metabolism)' : '') + ' (boosted by Rad-X & Rad Resistance). Vault City’s inner walls are clean, though the northern wastes are harsher.'],
      ['sequence', 'Sequence', seq, 'Initiative rating (2 × PE' + (hasTrait21('kamikaze', p) ? ' + 5 Kamikaze' : '') + (perkSeq ? ' + ' + perkSeq + ' Earlier Sequence' : '') + '). Determines who acts first during combat encounters.'],
      ['healingRate', 'Healing Rate', typeof healingRate2274 === 'function' ? healingRate2274(state) : Math.max(1, Math.floor(effEn / 3)), 'Hit points recovered per 3 hours rested via the Pip-Boy 2000 alarm clock (P / L).' + (hasTrait21('fastMetabolism', p) ? ' Includes +2 from Fast Metabolism.' : '')],
      ['criticalChance', 'Critical Chance', critVal + '%', 'Base chance of a critical hit' + (perkCrit ? ' (includes +' + perkCrit + '% More Criticals)' : '') + '. Aimed shots, skill margin, Finesse, and techniques can improve it.']
    ].map(([id,name,value,description]) => ({id,name,value:String(value),description}));
  }

  // Optional defaults fill missing profile fields. The existing encounter
  // always takes precedence. Opening and dismissing never write to state.
  function open(state, defaults = {}) {
    const original = state.profile;
    const snapshot = JSON.stringify(original);
    const p = {strength:8, agility:10, level:5, ...defaults, ...original};
    const special = attributes.map(([id,code,name,description]) => {
      const value = p[id] = integer(id, p[id] ?? 5, 1, 10);
      return {id,code,name,description,value,rank:ranks[value-1]};
    });
    const stats = Object.fromEntries(special.map(s => [s.code, s.value]));
    const tags = p.tags ?? ['repair','speech','outdoorsman'];
    if (!Array.isArray(tags) || tags.length < 3 || tags.length > 4 || new Set(tags).size !== tags.length ||
        !tags.every(id => skillIds.has(id))) throw new RangeError('Invalid tag skills');
    const startLevel = integer('level', p.level, 1, 99);
    if (p.xp != null) integer('experience', p.xp, 0, 2147483647);
    const startPoints = integer('skill points', p.skillPoints ?? 5 + 2 * p.intelligence, 0, 2147483647);
    const history = {...p.unarmedByLevel};
    const values = {}, undo = {};
    // Never write a difficulty, perk or equipment adjustment into a training
    // purchase. Prices use the current rating. Undo restores the exact cost.
    const delta=Object.fromEntries(special.map(({id,code,value})=>[code,
      typeof effectiveStat2274==='function'&&Number.isFinite(original?.[id])?effectiveStat2274(id,state)-value:0]));
    const meta = training.map(([id,name,bonus,multiplier,codes,description]) => {
      const base = bonus + multiplier * codes.reduce((sum,code) => sum + stats[code], 0);
      const tagged = tags.includes(id);
      const term = codes.length > 1 && multiplier > 1 ? '(' + codes.join(' + ') + ')' : codes.join(' + ');
      const formula = (bonus ? bonus + '% + ' : '') + (multiplier > 1 ? multiplier + ' × ' : '') + term;
      const initial = id === 'unarmed' ? p.unarmed ?? p.skills?.unarmed ?? levels.get(startLevel) : p.skills?.[id];
      values[id] = integer(id, initial ?? base + (tagged ? 20 : 0), 0, limit);
      undo[id] = [];
      const modifier=multiplier*codes.reduce((sum,code)=>sum+delta[code],0)+
        (typeof skillAdjustment2274==='function'?skillAdjustment2274(id,state):0);
      return {id,name,base,formula,description,tagged,modifier};
    });
    const byId = new Map(meta.map(row => [row.id,row]));
    history[startLevel] = values.unarmed;
    let level = startLevel, points = startPoints, closed = false;
    const locked = () => closed || !!state.combat?.active || !!state.ending || state.hp <= 0 || state.profile !== original;
    const dirty = () => level !== startLevel || points !== startPoints;
    const xp = () => level === startLevel && p.xp != null ? p.xp : xpForLevel(level);
    function row(skill) {
      const {id,tagged,modifier}=skill,permanent=values[id];
      const value=Math.min(limit,permanent+modifier),price=cost(value);
      const step=Math.min(limit-value,limit-permanent,tagged?2:1);
      return {...skill, value, permanent, cost:price, step, canAdd:!locked() && step > 0 && points >= price,
        canRemove:!locked() && undo[id].length > 0};
    }
    function change(id, delta) {
      if (locked() || !byId.has(id) || (delta !== 1 && delta !== -1)) return false;
      const skill = row(byId.get(id));
      if (delta === 1) {
        if (!skill.canAdd) return false;
        undo[id].push([skill.permanent,skill.cost]);
        values[id] += skill.step;
        points -= skill.cost;
      } else {
        if (!skill.canRemove) return false;
        const [previous,refund] = undo[id].pop();
        values[id] = previous;
        points += refund;
      }
      return true;
    }
    function preset(next) {
      if (locked() || !levels.has(next)) return false;
      if (next === level) return true;
      const rating = integer('Unarmed preset', history[next] ?? levels.get(next), 0, limit);
      // Changing presets must not buy high-level training at a lower price.
      while (undo.unarmed.length) change('unarmed', -1);
      level = next;
      values.unarmed = rating;
      return true;
    }
    function profile() {
      return {...p,level,xp:xp(),unarmed:values.unarmed,skills:{...values},skillPoints:points,
        tags:[...tags],unarmedByLevel:{...history,[level]:values.unarmed}};
    }
    function commit() {
      if (closed || state.profile !== original || JSON.stringify(original) !== snapshot) return false;
      if (dirty()) {
        if (locked()) return false;
        state.profile = profile();
        if (state.combat && (level !== startLevel || values.unarmed !== history[startLevel])) {
          state.combat.modes = [0,0];
        }
      }
      closed = true;
      return true;
    }
    return Object.freeze({
      get hp() { return state.hp; }, get maxHP() { return state.maxHP; },
      get points() { return points; }, get level() { return level; },
      get xp() { return xp() + (state.xpEarned || 0); }, get nextXP() { return xpForLevel(level + 1); },
      get profile() { return profile(); }, get locked() { return locked(); },
      get dirty() { return dirty(); }, get skills() { return meta.map(row); },
      get special() { return special.map(s => ({...s})); }, get derived() { return derived(state,p); },
      change,preset,commit
    });
  }
  return Object.freeze({open,presets,cost,xpForLevel});
})();



// === Build 37 Module 16 ===
function styleView(back,d,look){
  const fighting=d.locked;
  show('Character   /   Style',outfit(),'',[
    ['View outfits.',()=>wardrobe(()=>styleView(back,d,look),0,0,look.id)],['Return to character.',back,'gold']],
    `<div class="spec">
      <div class="spec-left">
        <div class="suits">
          <canvas width="448" height="336" aria-label="Armor animation"></canvas>
          <button class="prev" aria-label="Turn left" title="Turn left (←)" aria-keyshortcuts="ArrowLeft"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button>
          <button class="next" aria-label="Turn right" title="Turn right (→)" aria-keyshortcuts="ArrowRight"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg></button>
          <b id="bearing" aria-live="polite"></b>
          <button class="playback" hidden>Pause</button>
        </div>
        <div class="scale-title" id="appearance-title">Appearance</div>
        <div class="sizes" id="appearance" role="group" aria-labelledby="appearance-title"></div>
        <div class="sizes" id="motion" role="group" aria-label="Preview animation"></div>
      </div>
      <div class="spec-right">
        <div class="tube" id="attributes" aria-live="polite"></div>
        <label for="training">Character preset</label>
        <select id="training" ${fighting?'disabled':''}>
        ${CharacterStats.presets.map(([l,u])=>'<option value="'+l+'" '+(l===d.level?'selected':'')+'>Level '+l+' · Unarmed '+u+'%</option>').join('')}
        </select>
        <small>${fighting?'Preset locked during combat.':'A new preset resets pending Unarmed training. Select Done on the record to apply.'}</small>
        <div class="scale-title" id="scale-title">Yard scale</div>
        <div class="sizes" id="scale" role="group" aria-labelledby="scale-title"></div>
      </div>
    </div>`,'compare',back);
  function stats(){
    const p=d.profile;
    const names=id=>Unarmed.modes(id,p).filter(m=>!m.aimed).map(m=>m.name).join(' / ');
    $('#attributes').innerHTML=`<div>HP ${state.hp}/${state.maxHP} &nbsp; AC ${state.ac}</div>
      <div>ST ${p.strength} &nbsp; AG ${p.agility} &nbsp; LV ${p.level}</div>
      <div>Unarmed &nbsp; ${p.unarmed}%</div>
      <small>Item 1 · Empty hand</small>${names('punch')}
      <small>Item 2 · Empty hand</small>${names('kick')}`;
  }
  stats();
  $('#training').onchange=e=>{
    if(!d.preset(Number(e.target.value)))return;
    stats();audio.play('select');
  };
  const display=$('.suits canvas'),g=display.getContext('2d');
  g.imageSmoothingQuality='high';
  const clips={
    idle:['Idle',0],walk:['Walk',640],punch:['Punch',10*1000/15],
    kick:['Kick',1000],dodge:['Dodge',8*1000/16],hit1:['Front hit',6*1000/15],hit2:['Rear hit',6*1000/15]
  };
  const playback=$('.suits .playback');
  const headings=['NE','E','SE','SW','W','NW'];
  let row=2,action='idle',begin=0,frame=-1,pausedAt=null,sheet;
  function draw(ms){
    if(!modal.open||!display.isConnected)return;
    // Walk loops continuously. Separate each combat move with a neutral stance.
    const span=clips[action][1],hold=action==='walk'?0:320;
    const t=span?Math.max(0,(pausedAt??ms)-begin)%(span+hold):0;
    const i=span && t>=span?clipFrame('idle',0):clipFrame(action,span?t/span:0);
    // A direction may finish loading while its first frame is held.
    if(i!==frame||sheet!==playerSkin()){
      frame=i;sheet=playerSkin();
      g.clearRect(0,0,448,336);
      const held=maleMotion.held();
      if(!window.castMotion?.current()&&held&&(action==='idle'||action==='walk')){
        castFrame(g,sheet,row,i?maleMotion.walk(held,i-1):maleMotion.idle(held,0),224,300,198,look.id);
      }else drawSuit(g,row,i,224,300,227,look.id);
    }
    requestAnimationFrame(draw);
  }
  function turn(n){
    row=(row+n+headings.length)%headings.length;frame=-1;
    $('#bearing').textContent=headings[row];
    if(n)audio.play('tick');
  }
  $('.suits .prev').onclick=()=>turn(-1);
  $('.suits .next').onclick=()=>turn(1);
  $('.spec-left').onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    if(!e.repeat)turn(e.key==='ArrowLeft'?-1:1);
  };
  playback.onclick=()=>{
    const now=performance.now();
    if(pausedAt===null)pausedAt=now;
    else {begin+=now-pausedAt;pausedAt=null}
    playback.textContent=pausedAt===null?'Pause':'Play';
    audio.play('tick');
  };
  turn(0);requestAnimationFrame(draw);
  function buttons(id,opts,active,select){
    const area=$(id);
    for(const [value,label] of opts){
      const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed',active===value);
      b.onclick=()=>{
        select(value);audio.play('tick');
        for(const v of area.children)v.setAttribute('aria-pressed',v===b);
      };
      area.append(b);
    }
  }
  buttons('#appearance',femaleClaimant(state.profile)?[['','Vault 13']]:[['','Original'],...['A','B','C','D'].map(id=>[id,id])],look.id,id=>{
    look.id=id;frame=-1;
  });
  buttons('#motion',Object.keys(clips).map(id=>[id,clips[id][0]]),action,id=>{
    action=id;begin=performance.now();pausedAt=null;frame=-1;
    playback.hidden=!clips[id][1];playback.textContent='Pause';
    display.setAttribute('aria-label','Armor preview · '+clips[id][0]);
  });
  buttons('#scale',[[96,'Small'],[148,'Standard'],[214,'Large']],armorSize,v=>{window._userScaleOverride=v;setSize(v)});
}



// === Build 37 Module 17 ===
// The yard and STYLE both use the same draft. The only write to the character
// happens on Done. A fresh record starts with the courier's live vitals.
function character(back=null,pending=[]){
  const opened=state.profile;
  const d=CharacterStats.open(state),look={id:Appearance.clean(state.appearance)};
  // Perks take effect immediately. Reopen the sheet against the new
  // profile, keeping unconfirmed purchases undoable at the new rates.
  const purchases=pending.filter(id=>d.change(id,1));
  if(purchases.length!==pending.length)update('Your new ratings changed training costs. Check your unspent Skill Points.');
  const sexLabel=femaleClaimant(state.profile)?'Female':'Male';
  const charName=(state.profile?.name||'Thirteen').trim()||'Thirteen';
  const charAge=Number.isInteger(state.profile?.age)?state.profile.age:25;
  const count=n=>n.toLocaleString('en-US');
  const moves=()=>{
    const unarmed=d.skills.find(x=>x.id==='unarmed').value;
    const p={...d.profile,unarmed,skills:{...d.profile.skills,unarmed}};
    return ['punch','kick'].flatMap(id=>Unarmed.modes(id,p).filter(m=>!m.aimed));
  };
  const kills=Number(state.combat.foe.hp<=0)+Object.values(state.npcCombat||{}).filter(v=>v.dead&&v.skin==='Radscorpion').length;
  const ratKills=Object.values(state.npcCombat||{}).filter(v=>v.dead&&v.isRat).length;
  const humanKills=Object.values(state.npcCombat||{}).filter(v=>v.dead&&!v.isRat&&v.faction!=='creature').length;
  const sRep=state.story?.rep||{vaultCity:0,stacks:0,ncr:0,followers:0,bos:0};
  const kScore=state.story?.karma||0;
  const kTitle=typeof karmaTitle2274==='function'?karmaTitle2274(kScore):'Wanderer';
  const rTier=typeof repTier2274==='function'?repTier2274:()=>'Neutral';
  const journal=()=>{
    const counts=new Map();
    for(const id of (state.perks||[]))counts.set(id,(counts.get(id)||0)+1);
    const activePerkEntries=[...counts.entries()].map(([id,rk])=>{
      const pk=window.PERKS2274?.find(p=>p.id===id);
      const mx=pk?.maxRank||1;
      const label=(pk?.name||id)+(mx>1||rk>1?(' (Rank '+rk+'/'+mx+')'):'');
      return {entry:'perk:'+id,label};
    });
    const availPk=typeof availablePerks2274==='function'?availablePerks2274():0;
    const traitEntries=(state.traits||[]).map(id=>{
      const tr=TRAITS21.find(t=>t.id===id);
      return {entry:'trait:'+id,label:tr?.name||id};
    });
    const techEntries=moves().map((m,idx)=>({entry:'tech:'+idx,label:m.name+' · '+m.ap+' AP'}));
    const badgeEntries=(state.story?.karmaPerks||[]).map(id=>{
      const kb=window.KARMA_BADGES_2274?.find(b=>b.id===id);
      return {entry:'kbadge:'+id,label:kb?.name||id};
    });
    return [
      [
        ['Traits',...(traitEntries.length?traitEntries:[{text:'None'}])],
        ['Perks'+(availPk?' ('+availPk+' ready)':''),
          ...(availPk?[{openPerks:true,label:'+ '+availPk+' Perk'+(availPk>1?'s':'')+' Ready — Click to Choose'}]:[]),
          ...(activePerkEntries.length?activePerkEntries:[{text:'None yet'}])],
        ['Techniques',...techEntries]
      ],
      [['Karma',{text:kTitle+' ('+(kScore>=0?'+':'')+kScore+')'}],
       ...(badgeEntries.length?[['Reputations',...badgeEntries]]:[]),
       ['Vault City',{text:rTier(sRep.vaultCity)}],
       ['The Stacks',{text:rTier(sRep.stacks)}],
       ['NCR',{text:rTier(sRep.ncr)}],
       ['Followers',{text:rTier(sRep.followers)}],
       ['Brotherhood',{text:rTier(sRep.bos)}],
       ...((sRep.caravan||state.story?.caravanMet)?[['Caravans',{text:rTier(sRep.caravan)}]]:[])],
      [['Kills',{text:'Radscorpions   '+kills},{text:'Humans   '+humanKills},{text:'Rats   '+ratKills}]]
    ];
  };
  let tab=0,chosen=matchMedia("(max-width:660px)").matches?"courier":"speech",heading=2,training=false,lastSkill="speech";
  const digits=n=>String(n).padStart(2,'0').split('').map(x=>'<b>'+x+'</b>').join('');
  const button=(id,label,cls='',extra='')=>`<button data-entry="${id}" class="${cls}" ${extra}>${label}</button>`;
  const conditions=['Poisoned','Radiated','Eye Damage','Crippled Right Arm','Crippled Left Arm','Crippled Right Leg','Crippled Left Leg','Addicted'];
  const chemStatFor=code=>typeof chemMod2274==='function'?chemMod2274(code.toLowerCase()):0;
  const cripMap=typeof crippledMap2274==='function'?crippledMap2274(state):{eye:state.crippled==='eye',rightArm:state.crippled==='arm',leftArm:false,rightLeg:state.crippled==='leg',leftLeg:false};
  const radStage=typeof radiationStage2274==='function'?radiationStage2274(state):{rads:state.rads||0,name:'Clear',desc:'No signs of radiation.'};
  const addList=Object.keys(state.chems?.addicted||{}).map(k=>goods?.[k]?.name||k);
  const condDesc=i=>{
    if(i===0&&state.poison>0)return 'Active radscorpion venom (severity '+state.poison+'). Use Radscorpion Antidote or seek medical care.';
    if(i===1&&(radStage.warning||radStage.tier))return 'Radiated ('+radStage.rads+' rem — '+radStage.name+'): '+radStage.desc;
    if(i===2&&cripMap.eye)return 'Eye Damage: −25% accuracy and −12%/hex at range until treated with Doctor, Doctor’s Bag, or an Auto-Doc.';
    if(i===3&&cripMap.rightArm)return 'Crippled Right Arm: −20% accuracy and two-handed weapons locked'+(cripMap.leftArm?' (both arms crippled — weapons unusable!)':'')+' until treated with Doctor or an Auto-Doc.';
    if(i===4&&cripMap.leftArm)return 'Crippled Left Arm: −20% accuracy and two-handed weapons locked'+(cripMap.rightArm?' (both arms crippled — weapons unusable!)':'')+' until treated with Doctor or an Auto-Doc.';
    if(i===5&&cripMap.rightLeg)return 'Crippled Right Leg: running is disabled and combat movement costs '+(cripMap.leftLeg?8:4)+' AP/hex until treated with Doctor or an Auto-Doc.';
    if(i===6&&cripMap.leftLeg)return 'Crippled Left Leg: running is disabled and combat movement costs '+(cripMap.rightLeg?8:4)+' AP/hex until treated with Doctor or an Auto-Doc.';
    if(i===7&&addList.length)return 'Addicted to '+addList.join(', ')+'. Jet requires Jet Antidote. Clinics treat other addictions. See the Pip-Boy for withdrawal times.';
    return 'No signs of this condition.';
  };
  const perkStep=hasTrait21('skilled',d.profile)?4:3;
  const info=[
    ['courier',charName,27,'Tagged “Vault 13” from your jumpsuit and bonded under Vault City Emergency Labor Statute, Section 9. Three days remain until your second auction at Central Council.'],
    ['age','Age '+charAge,26,charAge+' years old. Bonded to Citizen Calloway’s estate until liquidation — Lot #09 on the Vault City docket.'],
    ['male',sexLabel,35,'Currently wearing '+outfit()+'. Change armor in Inventory (I).'],
    ['race','Human',34,'Vault 13 baseline human. Your blue weave draws scrutiny from Citizens and suspicion in The Stacks alike.'],
    ['hp','Hit Points',29,'Your remaining health ('+d.hp+'/'+d.maxHP+'). Recover hit points with Stimpaks, First Aid, Doctor, Auto-Docs, or resting via Pip-Boy.'],
    ['xp','Experience',25,'Level '+d.level+' ('+count(d.xp)+' XP; '+count(d.nextXP)+' XP for Level '+(d.level+1)+'). Earn XP from quests, skill checks, and combat to gain Skill Points and a Perk every '+perkStep+' levels.'],
    ['points','Skill Points',28,'Choose a skill, then use + or − to allocate earned Skill Points. Tagged skills improve twice as fast. You can hold up to 99 Skill Points from leveling.'],
    ['skills','Skills',28,'Select any of the 18 Fallout 2 skills to inspect its formula and spend Skill Points. Uncommitted changes can be reversed before pressing Done.'],
    ['perks','Perks',34,'Every '+perkStep+' levels you unlock a Perk. Choose before the next offer. Only one unused selection carries over.'],
    ['karma','Karma & Standing',30,'Current Karma: '+kTitle+' ('+(kScore>=0?'+':'')+kScore+'). View Vault City, Stacks, NCR, Followers, and Brotherhood standings under the Karma tab.'],
    ['kills','Kills',32,'Hostiles and wasteland creatures defeated during Act I.'],
    ...conditions.map((s,i)=>['condition'+i,s,29,condDesc(i)])
  ];
  function describe(){
    if(chosen.startsWith('perk:')){
      const id=chosen.slice(5);
      const pk=window.PERKS2274?.find(p=>p.id===id);
      if(pk){
        const rk=typeof perkRank2274==='function'?perkRank2274(id,state):1;
        const mx=pk.maxRank||1;
        return [pk.name,pk.artIdx??34,pk.desc,mx>1?('Rank '+rk+'/'+mx):'Active Perk',pk.effectShort||('Requires '+pk.reqText),pk.icon];
      }
    }
    if(chosen.startsWith('trait:')){
      const id=chosen.slice(6);
      const tr=TRAITS21.find(t=>t.id===id);
      if(tr)return [tr.name,tr.artIdx??34,tr.desc,'Permanent Trait','Selected during Character Creation.',tr.icon];
    }
    if(chosen.startsWith('kbadge:')){
      const id=chosen.slice(7);
      const kb=window.KARMA_BADGES_2274?.find(b=>b.id===id);
      if(kb)return [kb.name,kb.artIdx??30,kb.desc,'Reputation','Earned through your wasteland deeds.',kb.icon];
    }
    if(chosen.startsWith('tech:')){
      const m=moves()[Number(chosen.slice(5))];
      if(m)return [m.name,3,'Unarmed combat technique ('+m.minDamage+'–'+m.maxDamage+' dmg, '+m.ap+' AP'+(m.critical?', +'+m.critical+'% crit':'')+(m.penetrating?', Armor Piercing':'')+').',m.ap+' AP','Unlocked by Level, Strength, Agility, and Unarmed skill.','art/vaultboy/unarmed.webp'];
    }
    const i=d.skills.findIndex(s=>s.id===chosen),s=d.skills[i];
    if(s){
      const price=d.locked?'Training locked in combat':s.step?'+'+s.step+'%  /  '+s.cost+(s.cost===1?' point':' points'):'Maximum rating';
      return [s.name,i,s.description,'Base  '+s.formula,price+(s.tagged?'  ·  Tagged':'')];
    }
    const a=d.special.findIndex(s=>s.id===chosen),attr=d.special[a];
    if(attr){
      const eff=typeof effectiveStat2274==='function'?effectiveStat2274(attr.id,state):Math.max(1,Math.min(10,attr.value+chemStatFor(attr.code)));
      const diff=eff-attr.value;
      const note=diff?('Base '+attr.value+(diff>0?' + '+diff:' − '+Math.abs(diff))+' (Gear/Chems/Rads)'):'';
      return [attr.name,18+a,attr.description,eff+'  ·  '+attr.rank,note];
    }
    const j=d.derived.findIndex(s=>s.id===chosen),stat=d.derived[j];
    if(stat)return [stat.name,[31,35,25,3,31,29,31,26,29,33][j],stat.description,stat.value];
    const [,name,art,desc]=info.find(s=>s[0]===chosen)||info[0];
    return [name,art,desc,''];
  }
  function select(id){
    chosen=id;
    const [name,pic,desc,sub,note,iconUrl]=describe();
    const skills=d.skills,index=skills.findIndex(s=>s.id===chosen),skill=skills[index];
    const card=$('.cr-paper');
    const artHtml=iconUrl
      ? `<img class="cr-ink-img" src="${iconUrl}" alt="${name} Vault Boy">`
      : `<div class="cr-ink" aria-hidden="true" style="background-position:${20*(pic%6)}% ${20*Math.floor(pic/6)}%"></div>`;
    card.innerHTML=`<header><strong>${name}</strong><span>${sub}</span></header>
      <div class="cr-paper-body">${artHtml}<p>${desc}</p></div>
      <small>${note||''}</small>`;
    for(const el of pane.querySelectorAll('[data-entry]'))el.classList.toggle('reading',el.dataset.entry===chosen);
    const adjust=$('.cr-rocker');
    adjust.hidden=!skill;
    if(skill){
      lastSkill=chosen;
      adjust.style.top=Math.min(91,Math.max(9,100*(index+.5)/skills.length))+'%';
      for(const btn of adjust.children){
        const more=btn.dataset.change==='1';
        btn.disabled=!(more?skill.canAdd:skill.canRemove);
        btn.title=(more?'Increase ':'Undo increase to ')+name+(more?' (+)':' (−)');
        btn.setAttribute('aria-label',btn.title);
      }
    }
  }
  function drawTab(){
    for(const b of $('.cr-tabs').children)b.setAttribute('aria-pressed',Number(b.dataset.tab)===tab);
    $('.cr-notes').innerHTML=journal()[tab].map(([title,...items])=>
      '<div class="cr-line">'+title+'</div>'+items.map(it=>{
        if(it.openPerks)return '<button type="button" class="cr-note-btn cr-note-ready" data-open-perks="1">'+it.label+'</button>';
        if(it.entry)return '<button type="button" class="cr-note-btn'+(it.entry===chosen?' reading':'')+'" data-entry="'+it.entry+'">'+it.label+'</button>';
        return '<div class="cr-note-txt">'+(it.text??it)+'</div>';
      }).join('')).join('');
  }
  function adjust(delta){
    if(!d.change(chosen,delta))return;
    if(delta===1)purchases.push(chosen);
    else purchases.splice(purchases.lastIndexOf(chosen),1);
    audio.play('tick');
    const s=d.skills.find(s=>s.id===chosen);
    pane.querySelector('[data-entry="'+chosen+'"] output').textContent=s.value+'%';
    $('.cr-points .cr-count').innerHTML=digits(d.points);
    select(chosen);
    if(chosen==='unarmed')drawTab();
  }
  function record(){
    const spec=d.special.map(s=>{
      const eff=typeof effectiveStat2274==='function'?effectiveStat2274(s.id,state):Math.max(1,Math.min(10,s.value+chemStatFor(s.code)));
      return button(s.id,`<strong>${s.code}</strong><span class="cr-count">${digits(eff)}</span><span>${s.rank}</span>`,'','title="'+s.name+'"');
    }).join('');
    const status=button('hp','Hit Points <output>'+d.hp+'/'+d.maxHP+'</output>')+
      conditions.map((s,i)=>{const active=(i===0&&state.poison>0)||(i===1&&(radStage.warning||radStage.tier))||(i===2&&cripMap.eye)||(i===3&&cripMap.rightArm)||(i===4&&cripMap.leftArm)||(i===5&&cripMap.rightLeg)||(i===6&&cripMap.leftLeg)||(i===7&&addList.length>0);return button('condition'+i,s,active?'cr-cond active21':'dim')}).join('');
    const derived=d.derived.map(s=>button(s.id,s.name+'<output>'+s.value+'</output>')).join('');
    const skills=d.skills.map(s=>button(s.id,s.name+'<output>'+s.value+'%</output>',s.tagged?'tagged':'')).join('');
    const data=`<div class="cr-panel" role="group" aria-label="${charName} character record">
      <div class="cr-jump"><button class="ingot" data-page="0">Character</button><button class="ingot" data-page="1">Skills</button></div>
      <div class="cr-left">
        <div class="cr-name">${button('courier',charName,'ingot','title="Character Name"')}${button('age','Age '+charAge,'ingot')}${button('male',sexLabel,'ingot')}${button('race','Human','ingot','title="Vault 13 Human"')}</div>
        <div class="cr-spec">${spec}</div>
        <div class="cr-vitals cr-screen">${status}</div>
        <div class="cr-details cr-screen">${derived}</div>
        ${button('xp','<span>Level '+d.level+'</span><span>Exp. '+count(d.xp)+'</span><span>Next Level '+count(d.nextXP)+'</span>','cr-xp cr-screen')}
        <button class="cr-view" title="Click to rotate character preview" aria-label="Rotate character preview"><canvas width="170" height="274"></canvas></button>
        <div class="cr-tabs">${['Perks','Karma','Kills'].map((s,i)=>`<button class="ingot" data-tab="${i}">${s}</button>`).join('')}</div>
        <div class="cr-notes cr-screen"></div>
      </div>
      <div class="cr-right">
        ${button('skills','Skills','ingot cr-heading')}
        <div class="cr-skills cr-screen"><div class="cr-list">${skills}<div class="cr-rocker"><button data-change="1">+</button><button data-change="-1">−</button></div></div></div>
        ${button('points','Skill Points <span class="cr-count" aria-live="polite">'+digits(d.points)+'</span>','cr-points ingot')}
        <article class="cr-paper" aria-live="polite"></article>
        <div class="cr-footer">${['Perks','Traits','Done','Cancel'].map(t=>{
          const availPk=t==='Perks'&&typeof availablePerks2274==='function'?availablePerks2274():0;
          return `<button class="ingot${availPk?' perk-ready':''}" data-verb="${t}">${t}${availPk?' ('+availPk+')':''}</button>`;
        }).join('')}</div>
      </div>
    </div>`;
    show(charName,'Character','',[],data,'record',back);
    const panel=$('.cr-panel');
    function portrait(){
      const g=$('.cr-view canvas').getContext('2d');
      g.clearRect(0,0,170,274);g.imageSmoothingQuality='high';
      drawSuit(g,heading,0,85,248,224,look.id);
    }
    portrait();drawTab();select(chosen);
    function page(t){
      training=t;panel.classList.toggle("training",t);
      for(const b of panel.querySelectorAll("[data-page]"))b.setAttribute("aria-pressed",Number(b.dataset.page)===Number(t));
    }
    page(training);
    panel.onclick=e=>{
      const b=e.target.closest('button');if(!b||b.disabled)return;
      const a=b.dataset;
      if(a.page){audio.play("tick");page(a.page==="1");select(training?lastSkill:"courier");return}
      if(a.change)return adjust(Number(a.change));
      if(a.entry){audio.play('tick');select(a.entry);return}
      if(a.tab){audio.play('tick');tab=Number(a.tab);drawTab();select(b.textContent.toLowerCase());return}
      audio.play('ui');
      if(b.matches('.cr-view')){heading=(heading+1)%6;portrait();return}
      if(a.verb==='Perks'||a.openPerks)return openPerks2274(()=>state.profile===opened?record():character(back,purchases));
      if(a.verb==='Traits')return openTraits21(record);
      if(a.verb==='Cancel')return leave();
      if(a.verb==='Done'){
        if(!d.commit()){audio.play('denied');return}
        renderVitals();renderSlot();hide();
      }
    };
    panel.onkeydown=e=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return;
      if(['+','=','-'].includes(e.key)){
        e.preventDefault();adjust(e.key==='-'?-1:1);
      }else if(['ArrowUp','ArrowDown'].includes(e.key)&&e.target.closest('.cr-list')){
        e.preventDefault();
        const index=d.skills.findIndex(s=>s.id===chosen);
        const next=d.skills[(index+(e.key==='ArrowUp'?17:1))%18].id;
        panel.querySelector('[data-entry="'+next+'"]').focus();select(next);
      }
    };
    panel.querySelector('[data-entry="'+chosen+'"]')?.focus({preventScroll:true});
  }
  record();
}



// === Build 37 Module 18 ===
// Track the mouse in viewport pixels, separately from the scaled game world.
// Keep the operating system cursor for touch, keyboard play and modal dialogs.
const reticle=$('#reticle');
function clearSight(){field.classList.remove('pointing','target-hover','menu-hover','dragging27');if(reticle)reticle.dataset.tone='hostile';}



// === Build 37 Module 19 ===
function wardrobe(back,style=0,side=0,identity=state.appearance){
  const names=['Combat armor','Vault 13 suit','Leather jacket','Metal armor','Leather armor'];
  const reverse=style<=3;
  const caption=side?'Rear view':reverse?'Front view':'Front view only';
  show('Character   /   Outfit studies',names[style],'',[
    ...(reverse?[[side?'Show front.':'Show back.',()=>wardrobe(back,style,1-side,identity)]]:[]),
    ['Return to Style.',back,'gold']],
    '<div class="fitting"><div class="lookPlate"><div role="img" class="look" aria-label="'+names[style]+' · '+caption+'"></div><small>'+caption+'</small></div>'+
    '<div class="rack" role="group" aria-label="Outfits">'+names.map((name,i)=>'<button aria-pressed="'+(i===style)+'">'+name+'</button>').join('')+'</div></div>',
    'wardrobe',back);
  {
    const node=$('.look'),v=document.createElement('canvas');
    node.append(v);v.width=270;v.height=480;
    const skin=['Combat','Vault','Jacket','Metal','Leather'][style];
    if(femaleClaimant(state.profile)&&window.castMotion?.outfit)
      window.castMotion.outfit(v.getContext('2d'),side?5:2,135,429,401,skin);
    else castFrame(v.getContext('2d'),skin,side?5:2,0,135,429,401,identity);
  }
  [...$('.rack').children].forEach((button,i)=>button.onclick=()=>{
    audio.play('tick');wardrobe(back,i,i<=3?side:0,identity);$('.rack').children[i].focus({preventScroll:true});
  });
}

