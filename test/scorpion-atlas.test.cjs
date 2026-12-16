'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const data = require('../rig/scorpion-v9.json');
const read = file => fs.readFileSync(require.resolve('../'+file));
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

test('scorpion atlas matches the supplied walk and has six transparent eight-frame rows', () => {
  const bytes = read('dist/art/scorpion-walk.webp');
  assert.equal(hash(read('references/actors/v9/radscorpion_walk.webp')), data.source);
  assert.equal(hash(bytes), data.sha256);
  assert.deepEqual(data.headings, ['ne','e','se','sw','w','nw']);
  assert.deepEqual(data.cell, [320,256]);
  assert.deepEqual(data.pivot, [160,216]);
  assert.equal(bytes.toString('ascii',8,16), 'WEBPVP8X');
  assert.equal(bytes[20]&16, 16);
  assert.equal(bytes.readUIntLE(24,3)+1, data.cell[0]*8);
  assert.equal(bytes.readUIntLE(27,3)+1, data.cell[1]*6);
});

test('all 48 exposures preserve source size, clear the cell edge and register within half a pixel', () => {
  assert.equal(data.frames.length, 48);
  data.frames.forEach(({row,col,source,rect,area,center}, i) => {
    assert.equal(row, Math.floor(i/8));
    assert.equal(col, i%8);
    const [l,t,r,b] = source, [x,y,w,h] = rect;
    assert.ok(l>=0 && t>=0 && r<2048 && b<1259);
    assert.ok(Math.abs((l+r)/2-(col+.5)*256)<48);
    assert.ok(Math.abs((t+b)/2-(row+.5)*210)<48);
    assert.deepEqual([w,h], [r-l+1,b-t+1]);
    assert.ok(x>=1 && y>=1 && x+w<data.cell[0] && y+h<data.cell[1]);
    assert.ok(area>10000 && area<15000);
    assert.ok(Math.abs(center[0]-160)<=.5 && Math.abs(center[1]-162)<=.5);
  });
});
