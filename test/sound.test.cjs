'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../dist/sound.js'), 'utf8');
const cues = ['engage','turn','punch','kick','impact','critical','miss','scuttle',
              'claw','sting','dodge','brace','recoil','armorHit','death','victory','defeat'];

// Exercise the real sample renderer. Only the audio output device is a stub.
function fixture(random = Math.random) {
  const document = { hidden: false }, started = [];
  const math = Object.create(Math);
  math.random = random;
  const Soundscape = vm.runInNewContext(source + '\nSoundscape', { document, Math: math });
  const sound = new Soundscape();
  sound.enabled = true;
  sound.last = {};
  sound.mix = {};
  sound.ctx = {
    currentTime: 0,
    createBuffer(channels, count, sampleRate) {
      assert.equal(channels, 1);
      const pcm = new Float32Array(count);
      return { sampleRate, getChannelData: () => pcm };
    },
    createBufferSource() {
      return {
        playbackRate: {},
        connect(node) { assert.equal(node, sound.mix); },
        start() { started.push(this); }
      };
    }
  };
  return { sound, started, document };
}

test('combat cues render distinct, bounded transients and reuse their samples', t => {
  const { sound, started } = fixture();
  let bytes = 0;
  const energy = {};
  for (const [i, id] of cues.entries()) {
    sound.play(id);
    assert.equal(started.length, i + 1, id);
    const clip = started[i].buffer;
    const samples = clip.getChannelData(0), rate = clip.sampleRate;
    assert.ok(samples.length < .75 * rate, id);
    assert.ok(samples[0] === 0 && samples.at(-1) === 0, id + ' fades at both ends');
    assert.ok(samples.every(v => Number.isFinite(v) && Math.abs(v) < .7), id);
    let sum = 0, peak = 0, at = 0;
    for (let n = 0; n < samples.length; n++) {
      const a = Math.abs(samples[n]);
      if (a > peak) { peak = a; at = n; }
      sum += a * a;
    }
    energy[id] = sum / samples.length;
    assert.ok(peak > .06 && energy[id] > .0001, id + ' audible');
    bytes += samples.byteLength;
    // Anticipation peaks before contact, with negligible energy left at the hit.
    const contact = { punch: .145, kick: .210, claw: .125, sting: .165 }[id];
    if (contact) {
      assert.ok(at / rate > contact * .3 && at / rate < contact * .92, id);
      const tail = samples.subarray(Math.floor(contact * rate / 1.05));
      assert.ok(tail.reduce((s,v) => s+v*v, 0) < .01 * sum, id);
    }
    if (['impact', 'armorHit', 'critical'].includes(id)) assert.ok(at / rate < .018, id);
  }
  assert.equal(new Set(Object.values(energy)).size, cues.length);
  assert.ok(energy.critical > energy.impact && energy.impact > 3 * energy.miss);
  assert.ok(bytes < 512 * 1024);
  t.diagnostic(cues.length + ' cues, ' + bytes + ' bytes of PCM');
  sound.ctx.currentTime = 1;
  for (const [i, id] of cues.entries()) {
    sound.play(id);
    assert.equal(started.at(-1).buffer, started[i].buffer);
    assert.notEqual(started.at(-1), started[i]);
    assert.ok(Math.abs(started.at(-1).playbackRate.value - 1) < .05);
  }
});

test('combat foley respects mute, hidden tabs and per-cue debounce', () => {
  const { sound, started, document } = fixture();
  sound.enabled = false;
  sound.play('punch');
  sound.enabled = true;
  document.hidden = true;
  sound.play('punch');
  assert.equal(started.length, 0);
  document.hidden = false;
  sound.play('punch');
  sound.play('punch');
  assert.equal(started.length, 1);
  sound.ctx.currentTime += .145;
  sound.play('impact');
  sound.play('death');
  assert.equal(started.length, 3);
});

test('adjacent boot strikes alternate heel, plate and servo samples after debounce', () => {
  const { sound, started, document } = fixture();
  for (const t of [0, .01, .247, .248, .526, .805]) {
    sound.ctx.currentTime = t;
    sound.play('step');
  }
  const ids = ['step','stepAlt','step','stepAlt'];
  assert.equal(started.length, ids.length);
  ids.forEach((id, i) => assert.equal(started[i].buffer, sound.samples.get(id)));
  const [left, right] = started.map(src => src.buffer.getChannelData(0));
  assert.notDeepEqual(left, right);
  for (const samples of [left, right]) {
    // Both end before the next diagonal step, including pitch variation.
    assert.ok(samples.length / 22050 / .96 < .247);
    assert.ok(samples.subarray(Math.floor(.125 * 22050)).some(n => Math.abs(n) > .02));
  }
  document.hidden = true;
  sound.ctx.currentTime += 1;
  sound.play('step');
  document.hidden = false;
  sound.play('step');
  assert.equal(started[4].buffer, started[0].buffer);
});

test('a named foot contact sets the next automatic side after debounce', () => {
  const { sound, started } = fixture();
  for (const [at, side] of [[0,'R'],[.02,'L'],[.247],[.494,'L'],[.741],[.988,'R']]) {
    sound.ctx.currentTime = at;
    sound.play('step', side);
  }
  const ids = ['stepAlt','step','step','stepAlt','stepAlt'];
  assert.equal(started.length, ids.length);
  ids.forEach((id, i) => assert.equal(started[i].buffer, sound.samples.get(id)));
});

test('incoming contact increases in weight and preserves distinct pitches at either jitter limit', t => {
  // Highest possible low pitch and lowest possible high pitch.
  let jitter = 0;
  const { sound, started } = fixture(() => jitter);
  const power = ['dodge','brace','recoil'].map(id => {
    for (const action of ['claw','sting']) {
      jitter = action === 'claw' ? 1 : 0;
      sound.ctx.currentTime += 1;
      sound.play(id, action);
    }
    const [lo, hi] = started.slice(-2);
    assert.equal(lo.buffer, sound.samples.get(id));
    assert.equal(hi.buffer, lo.buffer);
    assert.ok(lo.playbackRate.value < 1 && hi.playbackRate.value > 1);
    const pcm = lo.buffer.getChannelData(0);
    return pcm.reduce((sum,v) => sum + v*v, 0) / pcm.length;
  });
  assert.ok(power[1] > 2 * power[0] && power[2] > 2 * power[1]);
  t.diagnostic('dodge / brace / recoil RMS in dBFS ' + power.map(v => (10*Math.log10(v)).toFixed(1)).join(' / '));
  for (const id of ['miss','critical']) {
    jitter = 0;
    sound.play(id, 'punch');
    sound.ctx.currentTime += 1;
    jitter = 1;
    sound.play(id, 'kick');
    assert.ok(started.at(-1).playbackRate.value < started.at(-2).playbackRate.value);
  }
});

test('contact selects one sound per outcome and keeps the stronger critical cue', () => {
  const { sound, started } = fixture();
  for (const [event, action, sample] of [
    ['impact','punch','impact'], ['impact','kick','kickImpact'],
    ['critical','kick','critical'], ['miss','kick','miss'], ['armorHit','claw','armorHit']
  ]) {
    const n = started.length;
    sound.ctx.currentTime += 1;
    sound.play(event, action);
    assert.equal(started.length, n + 1);
    assert.equal(started[n].buffer, sound.samples.get(sample));
  }
  const power = started.map(s => {
    const pcm = s.buffer.getChannelData(0);
    return pcm.reduce((a,v) => a + v*v, 0) / pcm.length;
  });
  assert.ok(power[2] > power[1] && power[1] > power[0] && power[0] > power[3]);
});

test('the panel latch, spring return, item transfers and turn handoffs are distinct', () => {
  const { sound, started } = fixture();
  const ids = ['ui','tick','lift','drop','turn','ready'];
  const energies = ids.map((id,i) => {
    sound.play(id);
    const src = started[i];
    if (!['lift','drop'].includes(id)) assert.equal(src.playbackRate.value, 1);
    const pcm = src.buffer.getChannelData(0);
    return pcm.reduce((a,v) => a+v*v,0);
  });
  assert.equal(new Set(energies).size, ids.length);
  assert.ok(energies[3] > energies[2]);
  const button = started[0].buffer;
  const max = (lo, hi) => Math.max(...button.getChannelData(0)
    .subarray(Math.round(lo * button.sampleRate), Math.round(hi * button.sampleRate)).map(Math.abs));
  assert.ok(max(0,.01) > .12 && max(.057,.071) > .08);
  assert.ok(max(.039,.056) < .03);
});

test('all cached cues fit 512 KiB and have finite, silent endpoints', t => {
  const { sound } = fixture();
  let bytes = 0;
  for (const id of Object.keys(sound.constructor.cues)) {
    sound._oneShot(id, 1);
    const pcm = sound.samples.get(id).getChannelData(0);
    assert.ok(pcm.every(x => Number.isFinite(x) && Math.abs(x) < .7), id);
    assert.equal(pcm[0], 0, id);
    assert.equal(pcm.at(-1), 0, id);
    bytes += pcm.byteLength;
  }
  assert.ok(bytes <= 512 * 1024);
  t.diagnostic(sound.samples.size + ' cues, ' + bytes + ' bytes of mono PCM');
});

test('armored encounter leaves headroom through the effects bus', t => {
  const events = [
    [0,'ui'],[.4,'step','R'],[.65,'step','L'],[.91,'step','R'],[1.17,'step','L'],[1.57,'engage'],
    [2.14,'punch'],[2.285,'impact','punch'],[2.82,'punch'],[2.965,'miss','punch'],
    [3.6,'kick'],[3.81,'impact','kick'],[4.55,'kick'],[4.76,'miss','kick'],
    [5.41,'turn'],[5.74,'scuttle'],[5.93,'scuttle'],[6.12,'claw'],[6.245,'dodge','claw'],
    [6.65,'sting'],[6.815,'brace','sting'],[7.3,'claw'],[7.425,'recoil','claw'],
    [7.83,'sting'],[7.995,'recoil','sting'],[8.36,'ready'],[8.78,'kick'],[8.99,'critical'],
    [9.53,'death'],[10.28,'victory']
  ];
  const { sound, started } = fixture(() => .5);
  const rate = 22050, mix = new Float32Array(rate * 11);
  for (const [at,id,action] of events) {
    sound.ctx.currentTime = at;
    sound.play(id, action);
    const src = started.at(-1), pcm = src.buffer.getChannelData(0);
    const step = src.playbackRate.value;
    const dry = Math.round(at*rate), wet = Math.round((at+.132)*rate);
    // Linear resampling and a one-pole approximation of the dark room reflection.
    let low = 0;
    for (let n = 0; n*step < pcm.length-1; n++) {
      const x = n*step, i = Math.floor(x);
      const sample = .75 * (pcm[i] + (pcm[i+1]-pcm[i]) * (x-i));
      low += (sample-low) * .4;
      mix[dry+n] += sample;
      mix[wet+n] += low * .155;
    }
  }
  assert.equal(started.length, events.length);
  const peak = mix.reduce((max,v) => Math.max(max,Math.abs(v)),0);
  assert.ok(peak > .3 && peak < .7);
  t.diagnostic('11-second encounter peak without music ' + (20*Math.log10(peak)).toFixed(1) + ' dBFS');
});
