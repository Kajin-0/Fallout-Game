'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../dist/sound.js'), 'utf8');
const cues = ['engage','turn','punch','kick','impact','critical','miss','scuttle',
              'claw','sting','armorHit','death','victory','defeat'];

// Exercise the real sample renderer. Only the audio output device is a stub.
function fixture() {
  const document = { hidden: false }, started = [];
  const Soundscape = vm.runInNewContext(source + '\nSoundscape', { document });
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
