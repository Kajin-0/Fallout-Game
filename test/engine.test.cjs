'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { bundle, dist } = require('../tools/build.cjs');
const read = name => fs.readFileSync(path.join(dist, name), 'utf8');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const hasMusic = /<script\b[^>]*\bsrc\s*=\s*["']audio\/music\.js["']/i.test(read('index.html'));
const oldSheet = /(?:^|[/"'\\])(?:(?:base|advanced)-atlas\.png|atlas\.js)\b/i;

test('each unique pair of walkable cells has a shortest legal path', t => {
  // Exercise the actual production routing code in isolation from the DOM.
  const source = read('field.js');
  const section = (start, end) => {
    const a = source.indexOf(start), b = source.indexOf(end, a);
    assert.ok(a >= 0 && b > a, 'Missing field.js boundary for ' + start);
    return source.slice(a, b);
  };
  const map = section('const targets=', 'for(const [id,t]');
  const route = section('function findPath', 'function resetField');
  const { cells, findPath, inside } = vm.runInThisContext(
    '(() => {const matchMedia=()=>({matches:false});\n' + map + route +
    '\nreturn {cells,findPath,inside}})()', { filename: 'field-routing.js' });
  assert.equal(cells.length, 125, 'Update the map fixture if walkable bounds changed');
  let pairs = 0;
  for (const from of cells) {
    assert.ok(inside(from.x, from.y));
    assert.ok(from.near.length >= 1 && from.near.length <= 6);
    const queue = [from], distances = new Map([[from, 0]]);
    for (const p of queue) {
      for (const q of p.near) {
        if (distances.has(q)) continue;
        distances.set(q, distances.get(p) + 1);
        queue.push(q);
      }
    }
    assert.equal(distances.size, cells.length);
    assert.equal(findPath(from, from).length, 0);
    for (const to of cells) {
      if (to === from) continue;
      const steps = findPath(from, to);
      assert.equal(steps.length, distances.get(to));
      let p = from;
      for (const q of steps) {
        assert.ok(p.near.includes(q));
        assert.ok(q.near.includes(p));
        p = q;
      }
      assert.ok(p === to);
      pairs++;
    }
  }
  t.diagnostic(pairs + ' directed routes checked');
});

test('retired sprite sheets and importer are absent from the playable files', () => {
  const files = fs.readdirSync(dist, { recursive: true });
  assert.deepEqual(files.filter(file => oldSheet.test(file)), []);
  // Detect copies of the old images under different filenames.
  const retired = new Set([
    '6d48ac98ba01e64c8b2656a1c5fbd70d1fcca3f0a0889de79a4ee7c654a41353',
    '0881f179b1098448bc0323f84fec4fdaf7918afe059f623a51834a218cb53f69'
  ]);
  for (const file of files.filter(file => /\.(png|gif|webp)$/i.test(file))) {
    assert.ok(!retired.has(sha(fs.readFileSync(path.join(dist, file)))), 'Old sheet: ' + file);
  }
});

test('audio inputs match the selected edition', () => {
  const files = fs.readdirSync(dist, { recursive: true });
  const recordings = files.filter(file => /\.(mp3|flac|aac|m4a|oga|ogg|opus|wav)$/i.test(file));
  if (!hasMusic) {
    assert.ok(!fs.existsSync(path.join(dist, 'audio')), 'Remove the private audio folder');
    assert.deepEqual(recordings, []);
    return;
  }
  const config = { window: {} };
  vm.runInNewContext(read('audio/music.js'), config, { timeout: 1000 });
  assert.deepEqual(recordings.map(file => file.split(path.sep).join('/')), [config.window.LAST_DRAW_MUSIC]);
});

test('all classic scripts parse', () => {
  for (const filename of fs.readdirSync(dist, { recursive: true }).filter(name => name.endsWith('.js'))) {
    new vm.Script(read(filename), { filename });
  }
});

test('standalone build embeds the required assets and scripts with no external paths', t => {
  const html = bundle();
  const found = new Set();
  for (const match of html.matchAll(/data:(?:image|font)\/[\w.+-]+;base64,([a-zA-Z0-9+/=]+)/g)) {
    found.add(sha(Buffer.from(match[1], 'base64')));
  }
  for (const file of ['rear.png','station.png','T-51b.webp','Enclave.webp',
                      'walk.png','side.png','supplies.png','gear.png','metal.png','panel.ttf','crt.ttf']) {
    assert.ok(found.has(sha(fs.readFileSync(path.join(dist, 'art', file)))), 'Missing asset: ' + file);
  }
  const music = [...html.matchAll(/data:audio\/mpeg;base64,([a-zA-Z0-9+/=]+)/g)];
  assert.equal(music.length, hasMusic ? 1 : 0);
  if (hasMusic) {
    const track = read('audio/music.js').match(/['"](audio\/[\w.-]+\.mp3)['"]/)[1];
    assert.equal(sha(Buffer.from(music[0][1], 'base64')), sha(fs.readFileSync(path.join(dist, track))));
  } else {
    assert.ok(!html.includes('data:audio/'), 'The public edition contains embedded audio');
  }
  const slim = html.replace(/data:(?:image|font|audio)\/[\w.+-]+;base64,[a-zA-Z0-9+/=]+/g, 'data:,');
  assert.ok(!oldSheet.test(slim), 'Retired sprite path in bundle');
  assert.ok(!/['"](?:\.\/)?audio\//.test(slim), 'Unresolved audio path');
  for (const attr of slim.matchAll(/\s(?:src|href)\s*=\s*["']([^"']+)["']/ig)) {
    assert.match(attr[1], /^(?:data:|#)/);
  }
  for (const style of slim.matchAll(/<style>([\s\S]*?)<\/style>/gi)) {
    for (const url of style[1].matchAll(/url\(\s*['"]?([^)'"]+)/ig)) assert.match(url[1], /^(?:data:|#)/);
  }
  assert.ok(!/['"](?:\.\/)?art\//.test(slim), 'Remaining relative art path');
  const bodies = [...slim.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  const sources = [...read('index.html').matchAll(/<script\b/gi)];
  assert.equal(bodies.length, sources.length + 1, 'One extra script is the embedded sprite table');
  for (const [i, match] of bodies.entries()) new vm.Script(match[1], { filename: 'inline-' + i + '.js' });
  t.diagnostic(found.size + ' distinct assets embedded, ' + Buffer.byteLength(html) + ' bytes');
});
