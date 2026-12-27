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
