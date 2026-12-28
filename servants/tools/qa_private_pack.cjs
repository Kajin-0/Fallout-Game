'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const { privateOutput, serializePrivateTalkingHeads } = require('./pack_singlefile.cjs');

const dest = path.resolve('private.html');
assert.equal(privateOutput(['old.html', 'private.html'], {}), dest);
assert.equal(privateOutput(['--private-only', 'private.html'], {}), dest);
assert.equal(privateOutput(['private.html'], { GATE_PRIVATE_ONLY: '1' }), dest);
assert.equal(privateOutput([], {}), privateOutput(['--private-only'], {}));
assert.throws(() => privateOutput(['old.html'], {}), /legacy/);
assert.throws(() => privateOutput(['old.html', './old.html'], {}), /public destination/);
assert.throws(() => privateOutput(['--private-only', 'one', 'two'], {}), /one output/);

const text = 'An inscription reads </script> & <OPEN>';
const src = serializePrivateTalkingHeads({
  mode: 'r06', clips: ['clip'],
  halvorsen: { frame: 'frame', lit: 'lit', lines: [{ id: 'test', text, clipIdx: 0 }] }
});
assert(!src.includes('</script>'));
const window = {};
vm.runInNewContext(src, { window });
assert.equal(window.SERVANTS_TALKING_HEADS.halvorsen.lines[0].text, text);
console.log('PASS private destinations and inline dialogue round trip');

const {loadPrivateTalkingHeads} = require('./pack_singlefile.cjs');
const regional = loadPrivateTalkingHeads();
assert.equal(!!regional?.extra?.['bh-latch'],!!process.env.LATCH_R08_DIR,'Latch is reserved for explicit private previews');
if (regional?.extra) {
  const fs = require('node:fs');
  const packed = {};
  const script = serializePrivateTalkingHeads(regional);
  assert(!script.includes('</script>'));
  vm.runInNewContext(script, {window:packed});
  const heads = packed.SERVANTS_TALKING_HEADS;
  if (regional.halvorsen) assert(heads.halvorsen);
  for (const [id, key, folder, count] of [
    ['bh-latch','LATCH_R08_DIR','latch/r08',7],
    ['v26-buzzer','BUZZER_R04_DIR','buzzer/r04',11],
    ['g-dottie','DOTTIE_R05_DIR','dottie-v2/r05',5]
  ]) {
    if (!regional.extra[id]) continue;
    const dir = process.env[key] || path.resolve(process.env.HALVORSEN_R06_DIR,'../../../..',folder);
    const h = heads[id];
    if (id === 'g-dottie') assert.equal(h.version,'r05');
    assert.equal(!!h.idleSound,id==='v26-buzzer');
    if (id==='v26-buzzer') assert.equal(h.version,'r04');
    assert.equal(h.lines.length,count);
    for (const [name,url] of [['idle',h.idle],...h.lines.map(l=>[l.id,l.voice])]) {
      assert.equal(url,'data:video/mp4;base64,'+fs.readFileSync(path.join(dir,'review',name+'.mp4'),'base64'),name);
    }
    console.log('PASS packed voice and idle bytes',id,count);
  }
}
