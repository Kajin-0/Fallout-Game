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
const track = 'audio/gold-slouch.mp3';
const trackDigest = 'ca652a48472c6dba64b2ac7739bb843c32028faceebe6106049da7eb70016bef';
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
  assert.equal(pairs, 15500);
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

test('the soundtrack loader selects the supplied MP3 unchanged', () => {
  const config = { window: {} };
  vm.runInNewContext(read('audio/music.js'), config, { timeout: 1000 });
  assert.equal(config.window.LAST_DRAW_MUSIC, track);
  assert.equal(sha(fs.readFileSync(path.join(dist, track))), trackDigest);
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
  const assets = fs.readdirSync(dist, { recursive: true }).filter(file => /\.(png|webp|ttf|woff2|jpe?g|svg|gif)$/i.test(file));
  assert.ok(assets.length, 'No runtime images or fonts found');
  const expected = new Set();
  for (const file of assets) {
    const digest = sha(fs.readFileSync(path.join(dist, file)));
    assert.ok(found.has(digest), 'Missing asset: ' + file);
    expected.add(digest);
  }
  assert.equal(found.size, expected.size, 'Unexpected artwork in bundle');
  const music = [...html.matchAll(/data:audio\/mpeg;base64,([a-zA-Z0-9+/=]+)/g)];
  assert.equal(music.length, 1);
  assert.equal(sha(Buffer.from(music[0][1], 'base64')), trackDigest);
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
  t.diagnostic(found.size + ' distinct runtime images/fonts plus one exact MP3, ' + Buffer.byteLength(html) + ' bytes');
});

test('offline textures resolve to short CSS values with byte-exact image data', () => {
  const html = bundle();
  const script = html.match(/<script>(const lastDrawFrames=[\s\S]*?)<\/script>/)[1];
  const properties = new Map(), assets = new Map();
  const context = {
    atob, Blob, URL: { createObjectURL(blob) {
      const url = 'blob:offline/' + assets.size;
      assets.set(url, blob);
      return url;
    }},
    document: { documentElement: { style: { setProperty: (k, v) => properties.set(k, v) }}}
  };
  vm.runInNewContext(script, context);
  const keys = new Set([...html.matchAll(/var\((--bundled-image-\d+)\)/g)].map(m => m[1]));
  const expected = new Map(['gear.png','metal.png','supplies.png','tail.png','armor.webp','skill-art.webp','looks.webp'].map(name =>
    [sha(fs.readFileSync(path.join(dist, 'art', name))), 'image/'+path.extname(name).slice(1)]));
  assert.equal(keys.size, expected.size);
  return Promise.all([...keys].map(async key => {
    const value = properties.get(key);
    assert.ok(value.length < 120);
    const texture = assets.get(value.match(/^url\("([^"]+)"\)$/)[1]);
    const hash = sha(Buffer.from(await texture.arrayBuffer()));
    assert.equal(texture.type, expected.get(hash));
    assert.ok(expected.delete(hash));
  }));
});

test('the HUD contains a text-only character button, with portrait and training in separate windows',()=>{
  const html=read('index.html');
  const button=html.match(/<button id="suit"[^>]*>([\s\S]*?)<\/button>/)[1];
  assert.equal(button.trim(),'<span>CHAR</span>');
  assert.doesNotMatch(html+read('field.js')+read('hud.js'),/paintFace|id="face"/);
  assert.ok(html.indexOf('src="stats.js"') < html.indexOf('src="record.js"'));
  const art=fs.readFileSync(path.join(dist,'art','skill-art.webp'));
  assert.equal(art.toString('ascii',12,16),'VP8L');
  const dimensions=art.readUInt32LE(21);
  assert.equal(1+(dimensions&16383),6*256);
  assert.equal(1+((dimensions>>>14)&16383),6*256);
  const prompts=require('../references/cards/prompts.json');
  assert.deepEqual(prompts.map(m=>m.key),['field','trade','special']);
});
