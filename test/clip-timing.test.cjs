'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const tool = require.resolve('../tools/clip-timing.cjs');
const {inspect} = require(tool);

// Two synthetic sequences, two 3 × 2 frames each. Other views share data.
function fixture() {
  const b = Buffer.alloc(62 + 72);
  b.writeUInt32BE(4);
  b.writeUInt16BE(15,4);
  b.writeUInt16BE(1,6);
  b.writeUInt16BE(2,8);
  b.writeInt16BE(-123,10);
  b.writeInt16BE(321,24);
  b.writeUInt32BE(72,58);
  for (let i = 3; i < 6; i++) b.writeUInt32BE(36,34+4*i);
  for (let i = 0; i < 4; i++) {
    const p = 62+18*i;
    b.writeUInt16BE(3,p);
    b.writeUInt16BE(2,p+2);
    b.writeUInt32BE(6,p+4);
    b.writeInt16BE(i-2,p+8);
    b.writeInt16BE(1-i,p+10);
    b.fill(0xab,p+12,p+18);
  }
  return b;
}
function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'clip-timing-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  return path.join(dir,'clip with spaces.frm');
}

test('reads only headers once per unique sequence and preserves signed shifts of shared views', t => {
  const file = temp(t);
  fs.writeFileSync(file,fixture());
  const read = t.mock.method(fs,'readSync');
  const m = inspect(file);
  assert.deepEqual(read.mock.calls.map(c => c.arguments.slice(3)), [[62,0],[12,62],[12,80],[12,98],[12,116]]);
  assert.deepEqual([m.version,m.fpsRaw,m.fpsEffective,m.ticksPerFrameMs,m.actionFrameRaw,m.framesPerDirection,m.payloadBytes],
    [4,15,15,66,1,2,72]);
  assert.deepEqual(m.directions.map(d => d.heading), ['NE','E','SE','SW','W','NW']);
  assert.deepEqual(m.directions[0], {heading:'NE',baseX:-123,baseY:0,offset:0,sharedWith:null,dx:[-2,-1],dy:[1,0]});
  assert.equal(m.directions[1].baseY,321);
  assert.equal(m.directions[1].sharedWith,'NE');
  assert.equal(m.directions[5].sharedWith,'SW');
  assert.deepEqual(m.directions[5].dy,[-1,-2]);
});

test('CLI reports zero-rate fallback, unmodified marker and shared directions as JSON', t => {
  const file = temp(t), data = fixture().subarray(0,98);
  data.writeUInt16BE(0,4);
  data.writeUInt16BE(65535,6);
  data.fill(0,34,58);
  data.writeUInt32BE(36,58);
  fs.writeFileSync(file,data);
  const result = spawnSync(process.execPath,[tool,file],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  const m = JSON.parse(result.stdout);
  assert.deepEqual([m.fpsRaw,m.fpsEffective,m.ticksPerFrameMs,m.actionFrameRaw],[0,10,100,65535]);
  assert.equal(m.directions[5].sharedWith,'NE');
  assert.deepEqual(fs.readFileSync(file),data);
});

test('uses measured file length even when the declared length spans a different number of views', t => {
  const file = temp(t);
  for (const declared of [0,36,432]) {
    const data = fixture();
    data.writeUInt32BE(declared,58);
    fs.writeFileSync(file,data);
    const m = inspect(file);
    assert.equal(m.declaredBytes,declared);
    assert.equal(m.payloadBytes,72);
    assert.deepEqual(m.directions[3].dx,[0,1]);
    fs.writeFileSync(file,data.subarray(0,-1));
    assert.throws(() => inspect(file),/boundary/);
  }
});

test('rejects bad version, length, offset, dimensions, truncated records and overlapping payloads', t => {
  const file = temp(t);
  for (const [at,value,width] of [[0,3,4],[8,0,2],[58,0xffffffff,4],[38,36,4],[34,72,4],[46,9,4],
    [46,35,4],[46,37,4],[62,0,2],[66,7,4],[8,65535,2]]) {
    const data = fixture();
    data.writeUIntBE(value,at,width);
    fs.writeFileSync(file,data);
    assert.throws(() => inspect(file), Error, String(at));
  }
  fs.writeFileSync(file,fixture().subarray(0,61));
  assert.throws(() => inspect(file),/Truncated/);
  const result = spawnSync(process.execPath,[tool,file],{encoding:'utf8'});
  assert.equal(result.status,1);
  assert.equal(result.stdout,'');
  assert.match(result.stderr,/Truncated/);
});
