'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const zlib = require('node:zlib');
const read = name => fs.readFileSync(require.resolve('../dist/' + name));

// Read just the alpha channel of our non-interlaced RGBA8 PNGs. PNG filters
// reconstruct each channel independently, so RGB filters can be skipped.
function atlas(name) {
  const png = read('art/' + name + '.png');
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
  assert.deepEqual([...png.subarray(24, 29)], [8, 6, 0, 0, 0]);
  const chunks = [];
  for (let p = 8, n; p < png.length; p += 12 + n) {
    n = png.readUInt32BE(p);
    if (png.toString('ascii', p + 4, p + 8) === 'IDAT') chunks.push(png.subarray(p + 8, p + 8 + n));
  }
  const src = zlib.inflateSync(Buffer.concat(chunks)), stride = width * 4;
  const data = new Uint8ClampedArray(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = src[y * (stride + 1)];
    assert.ok(filter <= 4);
    for (let x = 3; x < stride; x += 4) {
      const i = y * stride + x;
      const l = x > 3 ? data[i-4] : 0, u = y ? data[i-stride] : 0;
      const ul = y && x > 3 ? data[i-stride-4] : 0;
      const p = l+u-ul, a = Math.abs(p-l), b = Math.abs(p-u), c = Math.abs(p-ul);
      const paeth = a <= b && a <= c ? l : b <= c ? u : ul;
      const delta = filter === 4 ? paeth : filter === 3 ? (l+u)>>1 : filter === 2 ? u : filter === 1 ? l : 0;
      data[i] = (src[i+y+1] + delta) & 255;
    }
  }
  return {width, height, data};
}
function surface() {
  return {
    getContext() { return this; },
    getImageData() { return this.source; },
    putImageData() {},
    drawImage(source, left, top, w, h) {
      if (!w) this.source = source;
      else {
        this.origin = [left, top, w, h];
        const image = source.source;
        let l = w, r = 0;
        for (let y = Math.floor(.13*(h-1)); y < .22*(h-1); y++) {
          for (let x=0;x<w;x++) if (image.data[((top+y)*image.width+left+x)*4+3] >= 171) {
            l = Math.min(x,l); r = Math.max(x,r);
          }
        }
        this.span = r-l;
      }
    }
  };
}

test('armor scale stays fixed across foot lifts and both diagonal walk cycles', t => {
  const art = {};
  const sandbox = vm.createContext({ art, stand: () => null, document: {createElement: surface} });
  vm.runInContext(read('motion.js').toString(),sandbox);
  sandbox.registerMotion([null, null, ...['walk','side','alternate','strike','scorpion'].map(atlas)]);
  for (const [name, count] of Object.entries({diagonal:8, rear:9, lateral:8, strike:8, creature:12})) {
    const seq = art[name];
    assert.equal(seq.length,count);
    for (const frame of seq) assert.ok(frame.origin[2]>90 && frame.origin[3]>(name==='creature'?150:300), name);
    if (name==='strike'||name==='creature') continue;
    const spans = seq.map(f=> f.span * f.scale);
    const min=Math.min(...spans), max=Math.max(...spans);
    t.diagnostic(name+' shoulder width / world height '+(min*100).toFixed(1)+'–'+(max*100).toFixed(1)+'%');
    assert.ok(max-min < .04);
    assert.ok(name==='lateral' ? min>.29 && max<.35 : min>.44 && max<.50);
    assert.equal(new Set(seq.map(f=>f.head)).size, 1);
    for (const f of seq) assert.ok(f.pivotX>0 && f.pivotX<f.width);
  }
});
