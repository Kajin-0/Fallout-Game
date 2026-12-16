'use strict';
// Bundle local styles, scripts, art, fonts and an optional private soundtrack.
// Keep the HTML load order. Fail instead of silently shipping a remote dependency.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const types = {
  png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  svg: 'image/svg+xml', gif: 'image/gif', ttf: 'font/ttf', woff2: 'font/woff2',
  mp3: 'audio/mpeg'
};

function resolveLocal(ref, dir = dist) {
  const file = path.resolve(dir, ref);
  if (!file.startsWith(dist + path.sep) || /^(?:[a-z]+:|\/)/i.test(ref)) {
    throw new Error('Expected a local path under dist/: ' + ref);
  }
  return file;
}
const read = name => fs.readFileSync(resolveLocal(name), 'utf8');
function embed(file) {
  const type = types[path.extname(file).slice(1).toLowerCase()];
  if (!type) throw new Error('Unsupported asset: ' + file);
  return 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64');
}
function attr(tag, name) {
  const m = tag.match(new RegExp('\\s' + name + '\\s*=\\s*["\']([^"\']+)["\']', 'i'));
  return m && m[1];
}
// Only the private edition includes this script. Never scan for audio to embed.
function inlineMusic(source) {
  const ref = source.match(/^\s*window\.LAST_DRAW_MUSIC\s*=\s*(['"])(audio\/[\w.-]+\.mp3)\1\s*;?\s*$/);
  if (!ref) throw new Error('Expected a single local MP3 assignment in audio/music.js');
  return 'window.LAST_DRAW_MUSIC=' + JSON.stringify(embed(resolveLocal(ref[2]))) + ';';
}
function bundle() {
  const textures = new Map();
  let html = read('index.html');
  html = html.replace(/<link\b[^>]*>/gi, tag => {
    if (attr(tag, 'rel') !== 'stylesheet') return tag;
    const href = attr(tag, 'href');
    const dir = path.dirname(resolveLocal(href));
    const css = read(href).replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (all, _, ref) => {
      if (/^(?:data:|#)/i.test(ref)) return all;
      const file = resolveLocal(ref.trim(), dir);
      if (types[path.extname(file).slice(1)]?.startsWith('font/')) return 'url(' + embed(file) + ')';
      // Repeated background images share a single embedded texture.
      if (!textures.has(file)) textures.set(file, '--bundled-image-' + textures.size);
      return 'var(' + textures.get(file) + ')';
    });
    if (/@import\b/i.test(css)) throw new Error('Load stylesheets with link tags: ' + href);
    return '<style>\n' + css + '\n</style>';
  });
  if (textures.size) {
    const definitions = Array.from(textures, ([file, key]) => key + ':url(' + embed(file) + ')').join(';');
    html = html.replace('</head>', () => '<style>:root{' + definitions + '}</style>\n</head>');
  }
  html = html.replace(/<img\b[^>]*>/gi, tag => {
    const ref = attr(tag, 'src');
    if (!ref || ref.startsWith('data:')) return tag;
    return tag.replace(ref, () => embed(resolveLocal(ref)));
  });

  // Collect the filenames passed to the game's dynamic sheet loader.
  const scripts = new Map();
  const scriptTag = /<script\b[^>]*\bsrc\s*=\s*["'][^"']+["'][^>]*>\s*<\/script>/gi;
  for (const match of html.matchAll(scriptTag)) {
    const file = attr(match[0], 'src');
    scripts.set(file, read(file));
  }
  const frames = {};
  const js = [...scripts.values()].join('\n');
  for (const name of fs.readdirSync(path.join(dist, 'art')).sort()) {
    if (types[path.extname(name).slice(1)]?.startsWith('image/') && js.includes(name)) {
      frames[name] = embed(resolveLocal('art/' + name));
    }
  }
  let loaderCount = 0;
  html = html.replace(scriptTag, tag => {
    const file = attr(tag, 'src');
    let code = scripts.get(file).replace(/(['"])art\/\1\s*\+\s*name\b/g, () => {
      ++loaderCount;
      return 'lastDrawFrames[name]';
    });
    if (file === 'audio/music.js') code = inlineMusic(code);
    new vm.Script(code, { filename: file });
    return '<script>\n' + code.replace(/<\/script/gi, '<\\/script') + '\n</script>';
  });
  if (!loaderCount || !Object.keys(frames).length) throw new Error('Check the dynamic sprite loader in field.js');
  html = html.replace('</head>', () => '<script>const lastDrawFrames=' + JSON.stringify(frames) + ';</script>\n</head>');
  if (/<script\b[^>]*\ssrc\s*=|(?:src|href)=["'](?!data:|#)|url\(\s*["']?art\//i.test(html)) {
    throw new Error('An external asset remains in the offline game');
  }
  const notices = fs.readdirSync(path.join(dist, 'art')).sort()
    .filter(name => /^LICENSE.*\.txt$/.test(name))
    .map(name => '<!--\n' + read('art/' + name).replaceAll('--', '—') + '\n-->');
  return html.replace('</body>', () => notices.join('\n') + '\n</body>');
}

if (require.main === module) {
  const out = path.join(root, 'release', 'Last_Draw_v3.html');
  const html = bundle();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out + '.tmp', html);
  fs.renameSync(out + '.tmp', out);
  console.log(path.relative(root, out), Buffer.byteLength(html), 'bytes');
  console.log('SHA-256', crypto.createHash('sha256').update(html).digest('hex'));
}
module.exports = { bundle, dist };
