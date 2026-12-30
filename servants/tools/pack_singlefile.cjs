'use strict';
// One private standalone HTML with supplied sound effects. Keep it outside Git.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const artDir = path.join(root, 'art');
const engineDir = path.join(root, 'engine');
const dataDir = path.join(root, 'data');

const sharedPublic = '/home/User/LastDraw-Local/Servants_Of_The_Gate_Slice01.html';
const privateSfxDir = '/home/User/LastDraw-Local/private-sfx/sfx-20261217';
const sharedPrivate = '/home/User/LastDraw-Local/private-sfx/Servants_Of_The_Gate_Slice01_Private_SFX.html';

const mimeOf = f => {
  const lc = String(f).toLowerCase();
  if (lc.endsWith('.webp')) return 'image/webp';
  if (lc.endsWith('.png')) return 'image/png';
  if (lc.endsWith('.jpg') || lc.endsWith('.jpeg')) return 'image/jpeg';
  if (lc.endsWith('.mp4')) return 'video/mp4';
  if (lc.endsWith('.svg')) return 'image/svg+xml';
  return 'application/octet-stream';
};
const toDataUrl = filePath => 'data:' + mimeOf(filePath) + ';base64,' + fs.readFileSync(filePath).toString('base64');

function loadPrivateTalkingHeads(env = process.env) {
  const primary = loadCouncilHead(env);
  const extra = {};
  const rig = env.HALVORSEN_R06_DIR && path.resolve(env.HALVORSEN_R06_DIR);
  const base = rig && rig.endsWith(path.join(path.sep, 'halvorsen-base', 'fit', 'rig07', 'review')) && path.resolve(rig, '../../../..');
  for (const [id, variable, folder, version] of [
    ['bh-latch', 'LATCH_R08_DIR', null, 'r08'],
    ['v26-buzzer', 'BUZZER_R04_DIR', null, 'r04'],
    ['g-dottie', 'DOTTIE_R05_DIR', 'dottie-v2/r05', 'r05']
  ]) {
    const dir = env[variable] || (folder && base && path.join(base, folder));
    if (!dir || (!env[variable] && !fs.existsSync(path.join(dir, 'review/lines.json')))) continue;
    const pack = loadCouncilHead({HALVORSEN_R06_DIR:path.join(dir, 'review')}, path.join(dir, 'frame.webp'));
    const {frame, lit, idle, lines} = pack.halvorsen;
    assert(idle, variable + ' requires review/idle.mp4');
    extra[id] = {version, frame, lit, idle, ...(id==='v26-buzzer' ? {idleSound:true} : {}),
      lines:lines.map(({id,text,clipIdx}) => ({id,text,voice:pack.clips[clipIdx]}))};
  }
  return Object.keys(extra).length ? {...(primary || {mode:'regional'}), extra} : primary;
}

function loadCouncilHead(env, frameOverride) {
  const r06Dir = env.HALVORSEN_R06_DIR;
  if (r06Dir) {
    const base = path.resolve(r06Dir);
    const framePath = frameOverride || path.join(base, 'frame.webp');
    const litPath = path.join(base, 'lit.png');
    const manifestPath = path.join(base, 'lines.json');
    assert(fs.existsSync(framePath), 'Missing HALVORSEN_R06_DIR asset: ' + framePath);
    assert(fs.existsSync(litPath), 'Missing HALVORSEN_R06_DIR asset: ' + litPath);
    assert(fs.existsSync(manifestPath), 'Missing HALVORSEN_R06_DIR manifest: ' + manifestPath);
    const rawManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert(Array.isArray(rawManifest) && rawManifest.length > 0,
      'HALVORSEN_R06_DIR lines.json must be a non-empty array');
    const clips = [];
    const clipIndex = new Map();
    const seenIds = new Set();
    const lines = [];
    for (const [i, item] of rawManifest.entries()) {
      assert(item && typeof item === 'object', `lines.json[${i}] must be an object`);
      assert(typeof item.id === 'string' && item.id.trim(), `lines.json[${i}].id must be a non-empty string`);
      assert(!seenIds.has(item.id), `Duplicate lines.json id: ${item.id}`);
      seenIds.add(item.id);
      assert(typeof item.text === 'string' && item.text.trim(), `lines.json[${i}].text must be a non-empty string`);
      assert(typeof item.file === 'string' && item.file.trim(), `lines.json[${i}].file must be a non-empty string`);
      const fp = path.resolve(base, item.file);
      assert(fp.startsWith(base + path.sep), `HALVORSEN_R06_DIR file escapes rig dir: ${item.file}`);
      assert(fs.existsSync(fp), 'Missing HALVORSEN_R06_DIR clip: ' + fp);
      const buf = fs.readFileSync(fp);
      const digest = crypto.createHash('sha256').update(buf).digest('hex');
      let clipIdx = clipIndex.get(digest);
      if (clipIdx === undefined) {
        clipIdx = clips.length;
        clipIndex.set(digest, clipIdx);
        clips.push('data:' + mimeOf(fp) + ';base64,' + buf.toString('base64'));
      }
      lines.push({ id: item.id, text: item.text, clipIdx });
    }
    const idlePath = path.join(base, 'idle.mp4');
    const barkPath = path.join(base, 'bark.mp4');
    let barkClipIdx;
    if (fs.existsSync(barkPath)) {
      const barkBuf = fs.readFileSync(barkPath);
      const barkDigest = crypto.createHash('sha256').update(barkBuf).digest('hex');
      barkClipIdx = clipIndex.get(barkDigest);
      if (barkClipIdx === undefined) {
        barkClipIdx = clips.length;
        clipIndex.set(barkDigest, barkClipIdx);
        clips.push('data:' + mimeOf(barkPath) + ';base64,' + barkBuf.toString('base64'));
      }
    }
    return {
      mode: 'r06',
      clips,
      halvorsen: {
        version: 'r06',
        ...(fs.existsSync(idlePath) ? {idle: toDataUrl(idlePath)} : {}),
        frame: toDataUrl(framePath),
        lit: toDataUrl(litPath),
        ...(barkClipIdx !== undefined ? { barkClipIdx } : {}),
        lines
      }
    };
  }
  const r05Dir = env.HALVORSEN_R05_DIR;
  if (r05Dir) {
    const files = { frame: 'frame.webp', lit: 'lit.png', voice: 'voice.mp4' };
    const halvorsen = {};
    for (const [k, name] of Object.entries(files)) {
      const fp = path.join(r05Dir, name);
      assert(fs.existsSync(fp), 'Missing HALVORSEN_R05_DIR asset: ' + fp);
      halvorsen[k] = toDataUrl(fp);
    }
    return { mode: 'r05', halvorsen };
  }
  return null;
}

// Inline script parsing ends at a literal closing tag, even inside a JS string.
const inlineText = value => JSON.stringify(value).replace(/</g, '\\u003c');

function serializePrivateTalkingHeads(payload) {
  const primary = serializeCouncilHead(payload?.mode === 'regional' ? null : payload);
  if (!payload?.extra) return primary;
  return primary + '\nObject.assign(window.SERVANTS_TALKING_HEADS ||= {},' + inlineText(payload.extra) + ');';
}

function serializeCouncilHead(payload) {
  if (!payload) return '';
  if (payload.mode === 'r06') {
    const h = payload.halvorsen;
    const linesSrc = h.lines.map(e =>
      `{id:${inlineText(e.id)},text:${inlineText(e.text)},voice:_c[${e.clipIdx}]}`
    ).join(',');
    const barkProp = h.barkClipIdx !== undefined ? `,bark:_c[${h.barkClipIdx}]` : '';
    return 'window.SERVANTS_TALKING_HEADS = (() => {\n' +
      'const _c = ' + JSON.stringify(payload.clips) + ';\n' +
      'return {halvorsen:{version:"r06",frame:' + JSON.stringify(h.frame) +
      ',lit:' + JSON.stringify(h.lit) + (h.idle ? ',idle:' + JSON.stringify(h.idle) : '') + barkProp + ',lines:[' + linesSrc + ']}};\n' +
      '})();';
  }
  return 'window.SERVANTS_TALKING_HEADS = ' + inlineText({ halvorsen: payload.halvorsen }) + ';';
}

function privateOutput(argv, env = process.env) {
  const explicit = env.GATE_PRIVATE_ONLY === '1' || argv.includes('--private-only');
  const args = argv.filter(a => a !== '--private-only');
  assert(!args.some(a => !a || a.startsWith('-')), 'Invalid private output argument');
  // Older jobs pass [public, private]. Never put private data in their first path.
  if (explicit) assert(args.length <= 1, 'Use --private-only with one output path');
  else assert(args.length === 0 || args.length === 2,
    'One legacy path was public. Use --private-only with a private destination');
  const dest = path.resolve((explicit ? args[0] : args[1]) || sharedPrivate);
  assert(dest !== sharedPublic && (explicit || !args.length || dest !== path.resolve(args[0])),
    'Refusing to put private audio at a public destination');
  return dest;
}

module.exports = { loadPrivateTalkingHeads, serializePrivateTalkingHeads, privateOutput };

if (require.main === module) {
const outPrivate = privateOutput(process.argv.slice(2));
assert(fs.existsSync(path.join(privateSfxDir, 'Weapons.zip')),
  'Missing private Weapons.zip. No standalone was written');
const release = require('./check_release.cjs');
if (outPrivate === sharedPrivate) release.checkBase(root);
release.checkAssets(root);

// 1. Inline all art/* references in frames.js, zones.js, and shell.fragment.html
// Exact duplicates such as the canonical sidearm aliases share one source.
const fullPages = [], same = new Map();
let framesJs = fs.readFileSync(path.join(engineDir, 'frames.js'), 'utf8');
framesJs = framesJs.replace(/"art\/(human|run)\/([^"]+)"/g, (_, folder, name) => {
  const data=fs.readFileSync(path.join(artDir,folder,name));
  const key=crypto.createHash('sha256').update(data).digest('hex');
  if(!same.has(key)){
    same.set(key,fullPages.length);
    fullPages.push('data:image/webp;base64,'+data.toString('base64'));
  }
  return 'gateNativePages['+same.get(key)+']';
});
framesJs = framesJs.replace(/"art\/([^"]+)"/g, (_, name) => JSON.stringify(toDataUrl(path.join(artDir, name))));
framesJs = framesJs.replace(/'url\("' \+ new URL\('art\/([^']+)', document\.baseURI\)\.href \+ '"\)'/g,
  (_, name) => JSON.stringify('url("' + toDataUrl(path.join(artDir, name)) + '")'));

let zonesJs = fs.readFileSync(path.join(dataDir, 'zones.js'), 'utf8');
// The initial plate and annex already appear in the shell and frame registry.
zonesJs = zonesJs.replace(/'art\/([^']+)'/g, (_, name) => {
  if (name === 'vc_processing_gate.webp') return "document.getElementById('plate').getAttribute('src')";
  if (name === 'vc_processing_annex.webp') return "lastDrawFrames['cistern.webp']";
  return JSON.stringify(toDataUrl(path.join(artDir, name)));
});

let shell = fs.readFileSync(path.join(engineDir, 'shell.fragment.html'), 'utf8');
shell = shell.replace('src="art/vc_processing_gate.webp"', 'src="' + toDataUrl(path.join(artDir, 'vc_processing_gate.webp')) + '"');

const css = fs.readFileSync(path.join(engineDir, 'hud.css'), 'utf8');
const musicJs = fs.readFileSync(path.join(engineDir, 'music.js'), 'utf8');
const maleJs = fs.readFileSync(path.join(engineDir, 'male.js'), 'utf8');
const identityData = fs.readFileSync(path.join(engineDir, 'identity-data.js'), 'utf8')
  .replace(/"art\/([^"]+)"/g, (_, name) => JSON.stringify(toDataUrl(path.join(artDir, name))));
const identityJs = fs.readFileSync(path.join(engineDir, 'identity.js'), 'utf8');
// The generated actor table and its portrait loader use different quote styles.
function cityScript(name) {
  const script = fs.readFileSync(path.join(engineDir, name), 'utf8');
  return script.replace(/(['"])art\/(city\/[^'"]+)\1/g,
    (_, quote, file) => JSON.stringify(toDataUrl(path.join(artDir, file))));
}
const cityData = cityScript('city-data.js');
const cityJs = cityScript('city.js');
const ratData = fs.readFileSync(path.join(engineDir,'rat-data.js'),'utf8');
const ratJs = fs.readFileSync(path.join(engineDir,'rat.js'),'utf8')
  .replace("'art/rat.webp'",JSON.stringify(toDataUrl(path.join(artDir,'rat.webp'))));
assert(ratJs.includes('data:image/webp;base64,'), 'Rat atlas missing');
const dogData = fs.readFileSync(path.join(engineDir, 'dog-data.js'), 'utf8');
const dogJs = fs.readFileSync(path.join(engineDir, 'dog.js'), 'utf8')
  .replace("'art/dog.webp'", JSON.stringify(toDataUrl(path.join(artDir, 'dog.webp'))));
assert(dogJs.includes('data:image/webp;base64,'), 'Dog atlas missing');
assert(cityData.includes('data:image/webp;base64,') && cityJs.includes('data:image/webp;base64,'),
  'City atlas or portraits missing');
const audioStart = fs.readFileSync(path.join(engineDir, 'audio_start.js'), 'utf8');
// Character inspection, technique and perk views store their own icon
// paths outside the world frame registry. Preserve those exact sprites.
function withSheetIcons(name) {
  return fs.readFileSync(path.join(engineDir, name), 'utf8')
    .replace(/art\/vaultboy\/[\w-]+\.webp/g, file => toDataUrl(path.join(root, file)));
}
const modulesJs = withSheetIcons('modules.js');
const scrollJs = fs.readFileSync(path.join(engineDir, 'world_scroll.js'), 'utf8');
const itemsJs = fs.readFileSync(path.join(dataDir, 'items.js'), 'utf8')
  .replace(/'art\/([^']+)'/g, (_, name) => JSON.stringify(toDataUrl(path.join(artDir, name))));
const npcsJs = fs.readFileSync(path.join(dataDir, 'npcs.js'), 'utf8');
const dialogsJs = ['life.js', 'awning.js', 'baths.js', 'signals.js', 'works.js', 'custody.js', 'probate.js', 'beacon.js', 'tally.js', 'laundry.js', 'squares.js', 'handling.js', 'counterweight.js', 'fieldwork.js', 'tab.js', 'sounding.js', 'service.js', 'fence.js', 'claims.js', 'neighbors.js', 'crossroads.js', 'parley.js', 'habits.js', 'travellers.js', 'details.js', 'sights.js', 'leads.js', 'visits.js', 'asides.js', 'vacancy.js', 'kinship.js', 'accounts.js', 'marks.js', 'handovers.js', 'lessons.js', 'rounds.js', 'hearsay.js', 'salvage.js', 'clothing.js', 'afterwork.js', 'dialogs.js']
  .map(name=>fs.readFileSync(path.join(dataDir,name),'utf8')).join('\n');
const coreJs = withSheetIcons('core.js');

// Never refer to the staging directory in a pack.
function playPages(){
  const os=require('node:os'), {execFileSync}=require('node:child_process');
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'gate-cells-'));
  try{
    const file=path.join(temp,'world.js');
    execFileSync(process.env.GATE_PYTHON||'python3',[path.join(__dirname,'combat_pages.py'),file],{stdio:'inherit'});
    return fs.readFileSync(file);
  }finally{fs.rmSync(temp,{recursive:true,force:true})}
}
// Verify the unencoded banks first. The finished HTML still goes through
// checkPayload, and the transport verifies every WebP before emitting it.
const {encodePages} = require('./page_transport.cjs');
function packBank(data, defineDecoder) {
  release.checkPayload(data);
  return encodePages(data, defineDecoder);
}
const worldPages = packBank(playPages(), false);
const nativePages = packBank(Buffer.from('const gateNativePages='+JSON.stringify(fullPages)+';'), true);
fullPages.length=0;

// The complete file now exceeds V8's maximum string length. Encode each
// interpolation independently, keeping script boundaries in index.html order.
function htmlBytes(parts, ...values) {
  const blocks = [];
  for (const [i, part] of parts.entries()) {
    blocks.push(Buffer.from(part));
    if (i < values.length) blocks.push(Buffer.isBuffer(values[i])?values[i]:Buffer.from(values[i]));
  }
  return Buffer.concat(blocks);
}
const buildHtml = (extraScript, score=musicJs, runtime=coreJs) => htmlBytes`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Servants of the Gate — Act I: Vault City (2274)</title>
<script>${audioStart}</script>
<style>
${css}
</style>
</head>
<body>
${shell}
<script>
${nativePages}
${framesJs}
</script>
<script>
${worldPages}
</script>
<script>
${score}
</script>
<script>
${modulesJs}
</script>
<script>
${maleJs}
</script>
<script>
${identityData}
</script>
<script>
${identityJs}
</script>
<script>
${cityData}
</script>
<script>
${cityJs}
</script>
<script>
${dogData}
</script>
<script>
${dogJs}
</script>
<script>
${ratData}
${ratJs}
</script>
<script>
${scrollJs}
</script>
<script>
${itemsJs}
</script>
<script>
${zonesJs}
</script>
<script>
${npcsJs}
</script>
<script>
${dialogsJs}
</script>
${extraScript ? '<script>\n' + extraScript + '\n</script>\n' : ''}<script>
${runtime}
</script>
</body>
</html>
`;

{
  const bakerSrc = fs.readFileSync('/home/User/LastDraw-Local/private-sfx/bake-private-sfx.cjs', 'utf8');
  const mMap = bakerSrc.match(/const MAP = (\{[\s\S]*?\n\});/);
  const mEx = bakerSrc.match(/const EXTRAS32 = (\{[\s\S]*?\n\});/);
  const MAP = Object.assign(new Function('return ' + mMap[1])(), {
    // Authentic Fallout 2 metal locker container cues (game_sound.cc / proto_instance.cc 'B' series)
    locked: ['Interface.zip', 'ILCNTNRB.wav'],
    unlock: ['Interface.zip', 'INCNTNRB.wav'],
    lockerOpen: ['Interface.zip', 'IOCNTNRB.wav'],
    lockerClose: ['Interface.zip', 'ICCNTNRB.wav']
  });
  const EXTRAS32 = new Function('return ' + mEx[1])();

  function readZipMap(zipFile) {
    const buf = fs.readFileSync(zipFile);
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    const total = view.getUint16(eocd + 10, true);
    let ptr = view.getUint32(eocd + 16, true);
    const out = new Map();
    for (let k = 0; k < total && ptr + 46 <= buf.length; k++) {
      const method = view.getUint16(ptr + 10, true), compSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true), extraLen = view.getUint16(ptr + 30, true), commentLen = view.getUint16(ptr + 32, true);
      const lfhOff = view.getUint32(ptr + 42, true);
      const name = buf.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8');
      ptr += 46 + nameLen + extraLen + commentLen;
      if (name.endsWith('/')) continue;
      const ln = view.getUint16(lfhOff + 26, true), le = view.getUint16(lfhOff + 28, true);
      const raw = buf.subarray(lfhOff + 30 + ln + le, lfhOff + 30 + ln + le + compSize);
      out.set(name.split('/').pop(), method === 8 ? zlib.inflateRawSync(raw) : raw);
    }
    return out;
  }

  const cache = {}, baked = {}, bakedExtras = {};
  for (const [id, [z, w]] of Object.entries(MAP)) {
    cache[z] ??= readZipMap(path.join(privateSfxDir, z));
    baked[id] = 'data:audio/wav;base64,' + cache[z].get(w).toString('base64');
  }
  for (const [eid, [z, w]] of Object.entries(EXTRAS32)) {
    cache[z] ??= readZipMap(path.join(privateSfxDir, z));
    bakedExtras[eid] = 'data:audio/wav;base64,' + cache[z].get(w).toString('base64');
  }

  // Optional locally supplied music belongs only in the private release.
  const musicFile = process.env.GATE_PRIVATE_MUSIC || path.resolve(privateSfxDir, '../../private-music/All-Clear-Signal.mp3');
  let privateScore = musicJs, privateCore = coreJs;
  if (process.env.GATE_PRIVATE_MUSIC || fs.existsSync(musicFile)) {
    const mp3 = fs.readFileSync(musicFile);
    assert.strictEqual(crypto.createHash('sha256').update(mp3).digest('hex'),
      'ad1fac1aefae8190422d07248f2502e4778bce99c600005a07a8d71fdbdd166c', 'Unexpected private All-Clear Signal recording');
    privateScore = 'window.LAST_DRAW_MUSIC="data:audio/mpeg;base64,' + mp3.toString('base64') + '";';
    for (const phrase of ['Playing · Gold Slouch (Redding)',"fallback: 'Gold Slouch (Redding)'",
      'Default Gold Slouch score restored.', 'Restore Gold Slouch.', 'built-in Gold Slouch (Redding)']) {
      assert(privateCore.includes(phrase), 'Default music label changed: '+phrase);
      privateCore = privateCore.replace(phrase, phrase.replace('Gold Slouch','All-Clear Signal').replace('Redding','Vault City'));
    }
  }
  const talkingHeadsScript = serializePrivateTalkingHeads(loadPrivateTalkingHeads());
  const cursorsManifestPath = path.join(artDir, 'cursors-private', 'manifest.js');
  const cursorsScript = fs.existsSync(cursorsManifestPath) ? fs.readFileSync(cursorsManifestPath, 'utf8') : '';
  const privHtml = buildHtml(
    'window.LAST_DRAW_BAKED_SFX = ' + JSON.stringify(baked) + ';\n' +
    'window.LAST_DRAW_BAKED_EXTRAS32 = ' + JSON.stringify(bakedExtras) + ';' +
    (talkingHeadsScript ? '\n' + talkingHeadsScript : '') +
    (cursorsScript ? '\n' + cursorsScript : ''),
    privateScore, privateCore
  );
  assert(!privHtml.includes('art/vaultboy/'), 'External character sheet icon in single file');
  fs.mkdirSync(path.dirname(outPrivate), { recursive: true });
  release.checkPayload(privHtml);
  fs.writeFileSync(outPrivate, privHtml);
  const privSha = crypto.createHash('sha256').update(privHtml).digest('hex');
  fs.writeFileSync(outPrivate + '.sha256', privSha + '  ' + path.basename(outPrivate) + '\n');
  console.log('Private SFX standalone HTML:', outPrivate, (Buffer.byteLength(privHtml) / 1048576).toFixed(2) + ' MB', privSha);
}
}
