'use strict';
// Offline pages and older loaders evaluate data/items.js by itself. Compile
// only the selected rows there. Never include pending art or private bytes.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const root = path.resolve(__dirname, '..');
const hash = b => createHash('sha256').update(b).digest('hex');
const load = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
const registry = () => load('data/item-art.json');
const begin = '// BEGIN ITEM VIEWS\n', end = '// END ITEM VIEWS';
const families = ['free','knife','stick','hammer','spear','pistol','smg10','huntingRifle','heavy','minigun','rocketLauncher'];
const groundFile = (world,name) => path.resolve(path.dirname(world),path.basename(name));
function entries(db) {
  assert.equal(db.schema, 1);
  const items = new Map();
  for (const [pid, row] of Object.entries(db.byPid)) {
    assert(/^[1-9]\d*$/.test(pid) && row.fo2.length === 3, 'Invalid PID ' + pid);
    if (row.held != null) {
      assert.equal(row.held, row.fo2[2], 'Animation drift ' + pid);
      const expected = ({241:'pistol',118:'huntingRifle'})[pid] ?? families[row.held];
      assert(expected && expected === row.vaultFamily && !row.fieldAlias, 'Held family drift ' + pid);
    }
    if (row.id === null) {
      assert(row.catalog && !row.inventory && row.selection === 'pending', 'Invalid pending entry ' + pid);
      continue;
    }
    assert(!items.has(row.id), 'Duplicate ' + row.id);
    items.set(row.id, row);
  }
  for (const [id, row] of Object.entries(db.custom)) {
    assert(row.id === id && !items.has(id) && !row.fo2, 'Invalid local ID ' + id);
    items.set(id, row);
  }
  for (const [id, v] of items) {
    assert(/^\w+$/.test(id) && v.inventory && v.world && v.sha256, 'Missing presentation ' + id);
    assert(['catalogActive','retained','approved','reviewProxy','shared'].includes(v.selection), id);
    assert((v.hud === null || v.hud === 'inventory') &&
      (v.world === 'inventoryProxy' || (/^art\/items\/[\w-]+\.webp$/.test(v.world) && Number.isInteger(v.worldWidth) && v.worldWidth > 0 && /^[0-9a-f]{64}$/.test(v.worldSha256))), id);
    if (v.aliasOf) {
      const target = items.get(v.aliasOf);
      assert(target && !target.aliasOf && target.inventory === v.inventory &&
        target.sha256 === v.sha256, 'Broken alias ' + id);
    }
    if (v.selection === 'approved' || v.selection === 'catalogActive')
      assert.equal(v.sha256, v.catalogSha256, 'Altered approved source ' + id);
  }
  return items;
}

function compile(source, db) {
  const rows = [];
  for (const [id, v] of entries(db)) {
    const {inventory, css, cell, held, hud, world, worldWidth} = v;
    const row = {hud, world, worldWidth, held, family:v.vaultFamily};
    if (css) Object.assign(row, {css, cell});
    else row.inventory = inventory;
    rows.push('  ' + id + ': Object.freeze(' + JSON.stringify(row) + ')');
  }
  const a = source.indexOf(begin), b = source.indexOf(end);
  assert(a >= 0 && b > a, 'Missing registry markers');
  return source.slice(0, a + begin.length) +
    'window.SERVANTS_ITEM_VIEWS = Object.freeze({\n' + rows.join(',\n') + '\n});\n' + source.slice(b);
}
function verified(pathname, sha) {
  const data = fs.readFileSync(pathname);
  assert(hash(data) === sha, 'Unexpected art bytes ' + pathname);
  return data;
}
function atomic(file, data) {
  fs.mkdirSync(path.dirname(file), {recursive:true});
  const tmp = file + '.stage-' + process.pid;
  fs.writeFileSync(tmp, data, {flag:'wx'});
  fs.renameSync(tmp, file);
}
function check({base=root, db=registry(), write=false, stage=false, world, installed=false}={}) {
  const read = name => fs.readFileSync(path.join(base, name), 'utf8');
  const items = entries(db);
  // Independent review lock. Regenerating the JS alone must never authorize
  // a swap, a proxy becoming permanent or a different actor family.
  assert.equal(hash(JSON.stringify(db)), load('tools/item-art-lock.json').registry, 'Unreviewed registry');
  const catalog = load('../references/items/pending/catalog.json').items;
  assert.equal(catalog.length, Object.values(db.byPid).filter(row => row.catalog).length);
  for (const {pid, file, sha256, activeArt} of catalog) {
    const row = db.byPid[pid];
    assert.equal(row.catalog, 'references/items/pending/' + file);
    assert.equal(row.catalogSha256, sha256);
    if (activeArt) assert.equal(activeArt, 'servants/' + row.inventory);
    verified(path.join(root, '..', row.catalog), sha256);
  }
  const css = read('engine/hud.css'), frames = read('engine/frames.js');
  const modules = read('engine/modules.js'), core = read('engine/core.js');
  const dialogs = read('data/dialogs.js');
  assert(core.includes('window.servantsWorldIcon(dr.id, icon)') && !core.includes('icon(dr.id)'), 'Drop bypass');
  assert(modules.includes('window.servantsLegacyIcon(id)') &&
    modules.includes("$('#slotart').innerHTML=attack?'':icon(id)") &&
    modules.includes("window.SERVANTS_ITEM_VIEWS[id]?.hud"), 'Slot bypass');
  assert(dialogs.includes("'--item-' + k") && dialogs.includes('var(--item-\'+id+\')') &&
    dialogs.includes('center/contain no-repeat!important'), 'Icon override mismatch');
  const source = read('data/items.js'), expected = compile(source, db);
  if (!write) assert(source === expected, 'Stale data/items.js. Review registry and regenerate.');
  const ctx = {window:{}};
  vm.runInNewContext(expected + '\n' +
    modules.slice(modules.indexOf('const goods = {'), modules.indexOf('function newLoadout(')) +
    'this.items = Object.assign(goods,window.SERVANTS_ITEMS)', ctx);
  const goods = ctx.items;
  assert.deepEqual([...items.keys()].sort(), [...Object.keys(goods),'caps'].sort(), 'Unregistered goods');
  const paths = new Set();
  for (const [id, v] of items) {
    const item = goods[id], view = ctx.window.SERVANTS_ITEM_VIEWS[id];
    assert.equal(item?.weapon?.animationCode ?? null, v.held, 'Held mismatch ' + id);
    assert.equal(item && item.equippable !== false ? 'inventory' : null, v.hud, 'Slot mismatch ' + id);
    if (v.css) {
      assert(!item?.art && view.css === v.css && item?.cell === v.cell, 'Stale sheet/cell ' + id);
      assert(css.includes('var(--' + v.variable + ')'), 'Missing CSS binding ' + id);
      if (v.inventory.startsWith('engine/hud.css#')) {
        const matches = css.split('--' + v.variable + ':url("data:image/webp;base64,');
        assert(matches.length === 2 && hash(Buffer.from(matches[1].split('"')[0], 'base64')) === v.sha256, 'Invalid inline art ' + id);
        continue;
      }
      const definition = frames.split('\n').filter(line => line.includes('setProperty("--' + v.variable + '"'));
      assert(definition.length === 1 && definition[0].includes("'" + v.inventory + "'"), 'Stale CSS image ' + id);
    } else assert.equal(item.art, v.inventory, 'Wrong item ' + id);
    assert(/^art\/[\w./-]+$/.test(v.inventory) && !v.inventory.includes('..'), id);
    const file = path.join(base, v.inventory);
    if (v.selection === 'approved' && stage) {
      assert(base === root && v.inventory.startsWith('art/items/approved/'));
      const input = verified(path.join(root, '..', v.catalog), v.sha256);
      if (!fs.existsSync(file) || hash(fs.readFileSync(file)) !== v.sha256) atomic(file, input);
    }
    verified(file, v.sha256);
    paths.add(v.inventory);
    if (v.world !== 'inventoryProxy') {
      if (installed || world) verified(installed ? path.join(base,v.world) : groundFile(world,v.world), v.worldSha256);
      paths.add(v.world);
    }
  }
  if (installed) {
    const dir = path.resolve(base, '..');
    const media = JSON.parse(fs.readFileSync(path.join(dir,'dependencies/media.json')));
    const aliases = JSON.parse(fs.readFileSync(path.join(dir,'ART-ALIASES.json')));
    for (const asset of paths) {
      const key = 'servants/' + asset;
      assert(!aliases[key], 'Unexpected item redirect ' + key);
      const bytes = fs.readFileSync(path.join(base,asset));
      assert.deepEqual(media[key], [hash(bytes),bytes.length], 'Packaged media mismatch ' + key);
    }
    for (const key of [...Object.keys(media), ...Object.keys(aliases)]) {
      if (key.startsWith('servants/art/items/'))
        assert(paths.has(key.slice(9)), 'Unexpected packaged item ' + key);
    }
  }
  if (write && expected !== source) atomic(path.join(root,'data/items.js'),expected);
  return {items:items.size, paths:paths.size, world:installed || !!world};
}
function inline(source, toDataUrl, world) {
  assert(world, 'Set GATE_CLUB_WORLD to the verified private CLUB.FRM conversion');
  const db = registry();
  const allowed = new Map(), ground = new Set();
  for (const v of entries(db).values()) {
    if (!v.css) allowed.set(v.inventory,v.sha256);
    if (v.world !== 'inventoryProxy') { allowed.set(v.world,v.worldSha256); ground.add(v.world); }
  }
  const used = new Set();
  const result = source.replace(/"(art\/[^"]+)"/g, (_, asset) => {
    assert(allowed.has(asset), 'Unregistered package path ' + asset);
    const file = !ground.has(asset) ? path.join(root,asset) : groundFile(world,asset);
    const url = toDataUrl(file);
    assert(hash(Buffer.from(url.split(',')[1], 'base64')) === allowed.get(asset), 'Package mismatch ' + asset);
    used.add(asset);
    return JSON.stringify(url);
  });
  assert.equal(used.size, allowed.size, 'Missing packaged art');
  assert(!result.includes('art/items/'), 'External packaged item');
  return result;
}
// The large import and its original manifest are private. Check them on
// the acquisition host without making the package depend on a raw upload.
function auditIncoming(repo) {
  const db = registry();
  const expected = new Map([...entries(db)].filter(([,v])=>v.inputSha256));
  const folder = '_incoming_items_20261225';
  const manifest = JSON.parse(fs.readFileSync(path.join(repo,folder,'manifest.json'),'utf8'));
  const count = expected.size;
  for (const item of manifest.items) {
    const id = item.servantsItemKey, row = expected.get(id);
    assert(row && item.fallout2.pid && db.byPid[item.fallout2.pid]?.id === id, 'Unexpected import '+id);
    assert.equal(item.outputArt,row.inventory);
    assert.equal(item.outputPath,'servants/'+row.inventory);
    assert.equal(item.outputSha256,row.sha256);
    assert.equal(item.incomingSha256,row.inputSha256);
    const name = path.basename(item.incomingFile);
    assert(name.endsWith('.png') && item.incomingFile === 'servants/art/items/incoming_20261225/'+name);
    for (const parent of ['servants/art/items/incoming_20261225','references/items/incoming_20261225',
      folder+'/Items',folder+'/extracted/Items']) verified(path.join(repo,parent,name),row.inputSha256);
    verified(path.join(repo,item.outputPath),row.sha256);
    expected.delete(id);
  }
  assert.equal(expected.size,0,'Incomplete incoming manifest');
  return count;
}
// Validate actual staged selectors. The optional review bank takes priority
// over castMotion. The fallback name may itself be an unhandled item key.
function verifyHeld(probes, db=registry()) {
  const weapons = new Map([...entries(db)].filter(([,v]) => v.held != null));
  for (const {id, hand, skin, code, pose, field} of probes) {
    assert(weapons.has(id) && id === hand && skin === 'Vault', 'Unexpected held sample ' + id);
    const row = weapons.get(id);
    assert.equal(code, row.held, 'Held animation code ' + id);
    const family = pose === 0 ? 'free' : String(pose).replace(/^(original\/|vm\/|@)/,'').split('/')[0];
    assert.equal(family,row.vaultFamily,'Active generic model ' + id);
    assert.equal(field,row.vaultFamily,'Secondary selector ' + id);
    weapons.delete(id);
  }
  assert.equal(weapons.size,0,'Missing held probes ' + [...weapons.keys()].join(', '));
}
module.exports = {check, registry, compile, entries, inline, verifyHeld};
if (require.main === module) {
  const arg = process.argv.slice(2);
  const at = arg.indexOf('--installed');
  const options = at >= 0 ? {installed:true, base:path.resolve(arg[at+1])} :
    {write:arg.includes('--write'), stage:arg.includes('--stage'), world:process.env.GATE_CLUB_WORLD};
  if (arg.includes('--incoming')) {
    console.log('Incoming originals verified',auditIncoming(arg[arg.indexOf('--incoming')+1]));
  }
  if (arg.includes('--held')) {
    verifyHeld(JSON.parse(fs.readFileSync(arg[arg.indexOf('--held')+1], 'utf8')));
  }
  if (arg.includes('--portable')) {
    assert(options.world, 'Supply GATE_CLUB_WORLD for private packaging');
    check({stage:true, world:options.world});
    const files = new Map();
    for (const row of entries(registry()).values()) {
      if (row.inventory.startsWith('art/items/')) files.set(row.inventory, {
        file:path.join(root, row.inventory), sha256:row.sha256
      });
      if (row.world !== 'inventoryProxy') files.set(row.world, {
        file:groundFile(options.world,row.world), sha256:row.worldSha256
      });
    }
    console.log(JSON.stringify(Object.fromEntries(files)));
  } else console.log('Item art',check(options));
}
