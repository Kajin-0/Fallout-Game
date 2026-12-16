'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = ['samplebank','sound'].map(file => fs.readFileSync(require.resolve('../dist/'+file+'.js'),'utf8')).join('\n');
const file = (name, value = .3) => ({name, size:1024, arrayBuffer:async () => value});

async function fixture(storage, globals = {}) {
  const document = {hidden:false};
  const {EffectBank,Soundscape} = vm.runInNewContext(code + '\n({EffectBank,Soundscape})',
    {document, Float32Array, ...globals});
  if (storage) EffectBank.prototype.storage = storage;
  const sound = new Soundscape(), played = [], synth = [];
  sound.ctx = {
    currentTime:1,
    async decodeAudioData(value) {
      if (value === null) throw new Error('Codec unavailable');
      return {sampleRate:44100, numberOfChannels:1, duration:0.05,
        getChannelData:() => Float32Array.of(0,value,0)};
    },
    createBuffer(channels,length,rate) {
      assert.equal(rate,44100);
      const data = Array.from({length:channels}, () => new Float32Array(length));
      return {getChannelData:i => data[i]};
    },
    createBufferSource() {
      return {
        connect(node) { assert.equal(node,sound.mix); },
        start(at) { played.push({at,buffer:this.buffer,peak:this.buffer.getChannelData(0)[1]}); }
      };
    }
  };
  sound.enabled = true;
  sound.last = {};
  sound.mix = {};
  sound._oneShot = id => synth.push(id);
  await sound.bank.ready;
  const load = (files,target) => sound.bank.load(files,target,sound.ctx);
  return {EffectBank,document,sound,bank:sound.bank,played,synth,load};
}

test('automatic assignment accepts documented event stems and readable aliases only', async () => {
  const {EffectBank} = await fixture();
  for (const [name, id] of Object.entries({
    'IB1P1XX1.wav':'ui', 'IB1LU1X1.wav':'buttonUp','toggle.WAV':'tick',
    'ipickup1.ogg':'pickup','iputdown.wav':'drop','HMXXXXAN.wav':'dodge',
    'hmxxxxao.wav':'recoil','Hmxxxxap.WAV':'brace','hmxxxxaq.ACM.wav':'punch',
    'HMXXXXAR.wav':'kick','hmxxxxzq.wav':'impact','HMXXXXZR.wav':'kickImpact',
    'iciboxx1.wav':'engage','icibcxx1.wav':'victory','icombat1.wav':'turn','icombat2.wav':'ready',
    'step-left.mp3':'step','right_boot.wav':'stepAlt','radscorpion walk.flac':'scuttle',
    'kick-impact.wav':'kickImpact','hit2.wav':'brace','front_Hit.wav':'recoil'
  })) assert.equal(EffectBank.match(name),id,name);
  for (const name of ['IB2LU1X1.wav','unknown.wav','hmxxxxaq-copy.wav','__proto__.wav','constructor.wav','.wav']) {
    assert.equal(EffectBank.match(name),undefined);
  }
  for (const id of Object.keys(EffectBank.events)) assert.equal(EffectBank.match(id+'.wav'),id);
});

test('partial imports preserve old clips on failure, only replace matched events and respect debounce and mute', async () => {
  const {load,sound,bank,document,played,synth} = await fixture();
  await load([file('HMXXXXAQ.wav',1),file('HMXXXXZQ.wav',.2),file('HMXXXXZR.wav',.4),file('bad.wav')]);
  assert.equal(bank.clips.size,3);
  assert.equal(bank.saved,false);
  await load([file('punch.wav',null),file('kick.wav',0),file('kick.wav',NaN),{...file('miss.wav'),size:3000000}]);
  assert.equal(bank.clips.size,3);
  sound.enabled = false;
  sound.play('punch');
  sound.enabled = true;
  document.hidden = true;
  sound.play('punch');
  document.hidden = false;
  sound.play('punch');
  sound.play('punch');
  sound.play('kick');
  sound.play('impact','kick');
  sound.ctx.currentTime += .22;
  sound.play('impact','punch');
  sound.play('critical','kick');
  assert.deepEqual(synth,['kick']);
  assert.deepEqual(played.map(p=>p.peak.toFixed(2)),['0.55','0.40','0.20','0.40']);
  assert.equal(played[1].buffer,played[3].buffer);
  await load([file('alt.wav',.1)],'punch');
  sound.play('punch');
  assert.equal(played.at(-1).peak.toFixed(2),'0.10');
  sound.ctx.createBufferSource = () => { throw new Error('No output'); };
  sound.ctx.currentTime += .2;
  sound.play('punch');
  assert.deepEqual(synth,['kick','punch']);
});

test('persist and restore before sound starts, then clear both local and cached copies', async () => {
  let records = [];
  const storage = async rows => {
    if (rows) records = structuredClone(rows);
    return structuredClone(records);
  };
  const first = await fixture(storage);
  await first.load([file('step.wav'),file('IB1P1XX1.wav'),file('IB1LU1X1.wav')]);
  assert.equal(first.bank.saved,true);
  const {sound,bank,played,synth} = await fixture(storage);
  assert.equal(bank.clips.size,3);
  sound.play('step','L');
  sound.ctx.currentTime += .2;
  sound.play('step','R');
  sound.play('ui');
  assert.equal(played.length,4);
  assert.equal(played[0].buffer,played[1].buffer);
  assert.ok(Math.abs(played[3].at-played[2].at-.065)<1e-6);
  await bank.reset();
  assert.equal(bank.buffers.size,0);
  assert.equal(records.length,0);
  sound.ctx.currentTime += .2;
  sound.play('step','R');
  assert.deepEqual(synth,['stepAlt']);
});

test('blocked and opaque origins keep local clips live and restore the synthesizer on reset', async () => {
  for (const indexedDB of [
    {open(){throw new Error('Access denied');}},
    {open(){const request = {}; queueMicrotask(()=>request.onblocked()); return request;}}
  ]) {
    const {sound,bank,load,played,synth} = await fixture(null,{indexedDB});
    await load([file('noise.wav')],'brace');
    assert.equal(bank.saved,false);
    assert.equal(bank.busy,false);
    sound.play('brace');
    assert.equal(played.length,1);
    await bank.reset();
    sound.ctx.currentTime += .2;
    sound.play('brace');
    assert.deepEqual(synth,['brace']);
  }
});

test('effects menu supports multiple files, manual assignment, a clean preview and confirm-before-reset', async () => {
  const dom = {};
  function show(_,title,copy,choices,html) {
    dom['.choices'] = {children:choices.map(([,fn])=>({onclick:fn,lastElementChild:{}}))};
    if (!html) return;
    dom['#fx-files'] = {click(){}};
    dom['#fx-status'] = {};
    dom['#fx-event'] = {value:'',isConnected:true,
      options:[...html.matchAll(/<option value="(.*?)">/g)].map(([,value])=>({value}))};
  }
  const {sound,bank,played,synth} = await fixture(null,{$:q=>dom[q],show});
  const buttons = () => dom['.choices'].children;
  const click = i => buttons()[i].onclick();
  const settled = () => new Promise(resolve => setImmediate(resolve));
  let closed = false;
  sound.openEffects(() => { closed=true; });
  const input = dom['#fx-files'], select = dom['#fx-event'];
  click(0);
  assert.equal(input.multiple,true);
  input.files = [file('HMXXXXAQ.wav'),file('kickImpact.wav')];
  input.onchange();
  await settled();
  assert.equal(bank.clips.size,2);
  assert.match(dom['#fx-status'].textContent,/2 assigned/);
  select.value='brace';
  select.onchange();
  click(0);
  assert.equal(input.multiple,false);
  input.files = [file('unknown.wav')];
  input.onchange();
  await settled();
  assert.equal(bank.clips.size,3);
  assert.ok(select.options.find(o=>o.value==='brace').textContent.includes('✓'));
  click(1);
  assert.equal(played.length,1);
  assert.deepEqual(synth,[]);
  click(2);
  click(1);
  assert.ok(bank.clips.size);
  click(2);
  click(0);
  await settled();
  assert.equal(bank.clips.size,0);
  click(3);
  assert.ok(closed);
});
