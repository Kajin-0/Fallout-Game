'use strict';
// Release checks run before the packer writes either standalone HTML.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function checkBase(root) {
  // Detached source archives have no branch history. Keep offline rebuilds usable.
  const repo = path.dirname(root);
  if (!fs.existsSync(path.join(repo, '.git'))) return;
  const git = (...args) => spawnSync('git', args, { cwd: repo, encoding: 'utf8' });
  for (const ref of ['refs/heads/main', 'refs/remotes/origin/main']) {
    const found = git('show-ref', '--verify', '--quiet', ref);
    if (found.status === 1) continue;
    if (found.status !== 0) throw found.error || new Error(found.stderr || 'Cannot inspect ' + ref);
    const base = git('merge-base', '--is-ancestor', ref, 'HEAD');
    if (base.status !== 0) {
      throw new Error('The checkout does not include ' + ref +
        '. Integrate main before replacing the shared builds. For a local preview, specify both output paths.');
    }
  }
}

// Check bytes independently of file names and MIME types. The header and length
// only locate candidates. SHA-256 makes the rejection decision.
const retired = [
  [741706, '30b9f8194ee1151beff2599fe325a86fdc687ceb90cbea4c8f813b22da3474ce'],
  [207072, '4f0c4952bbd9425a80fcc62d5f67566f86540050bf973f406d80fac8c2c8dbfc'],
  [243566, 'd6c885d9037220b1cfab1affc933d49d87a9e7304686f364b4bf481cece4521d']
];
function checkPayload(data, source = 'standalone') {
  for (const [length, digest] of retired) {
    const header = Buffer.from('RIFF....WEBP');
    header.writeUInt32LE(length - 8, 4);
    const reject = bytes => assert(createHash('sha256').update(bytes).digest('hex') !== digest,
      'Retired Vault artwork in ' + source + ' (' + digest + ')');
    if (Buffer.isBuffer(data)) {
      for (let i = data.indexOf(header); i >= 0; i = data.indexOf(header, i + 1))
        reject(data.subarray(i, i + length));
    }
    const prefix = header.toString('base64');
    for (let i = data.indexOf(prefix); i >= 0; i = data.indexOf(prefix, i + 1)) {
      const payload = data.slice(i, i + Math.ceil(length * 4 / 3));
      reject(Buffer.from(payload.toString(), 'base64'));
    }
  }
  assert(!data.includes('shift-Resident') && !data.includes('residentSkin') &&
    !data.includes('ui_bundled-image-7.webp'), 'Retired sprite binding in ' + source);
}
function checkInputs(root) {
  const seen = new Set();
  function scan(file) {
    if (fs.statSync(file).isDirectory()) {
      const real = fs.realpathSync(file);
      if (seen.has(real)) return;
      seen.add(real);
      for (const name of fs.readdirSync(file)) scan(path.join(file, name));
    } else checkPayload(fs.readFileSync(file), path.relative(root, file));
  }
  for (const name of ['art', 'engine', 'data', 'index.html']) scan(path.join(root, name));
}

function checkAssets(root) {
  require('./item_art.cjs').check({base:root, stage:true, world:process.env.GATE_CLUB_WORLD});
  const read = name => fs.readFileSync(path.join(root, name));
  const zones = read('data/zones.js').toString();
  const frames = read('engine/frames.js').toString();
  for (const plate of ['processing_gate', 'processing_annex', 'outer_courtyard', 'stacks_tenements', 'maintenance_tunnels', 'downtown', 'council_plaza', 'council_chamber']) {
    const file = 'art/vc_' + plate + '.webp';
    assert(zones.includes("'" + file + "'") && fs.existsSync(path.join(root, file)), 'Missing Act I plate ' + file);
  }
  for (const prop of ['brahmin0','redding_freight','hitch_shadow','spittoon_entry','courtyard_bounty_board','courtyard_autodoc']) {
    const file = 'art/' + prop + '.webp';
    assert(zones.includes("'" + file + "'") && read(file).length, 'Missing courtyard scenery ' + file);
  }
  for (const roof of ['barracks', 'fieldpost', 'corrections']) {
    const file = 'art/roof_' + roof + '.webp';
    assert(zones.includes("'" + file + "'") && fs.existsSync(path.join(root, file)), 'Missing roof overlay ' + file);
  }
  for (const uiPlate of ['ui_barter_plate', 'ui_skilldex_plate', 'ui_skilldex_btn']) {
    const file = 'art/' + uiPlate + '.webp';
    assert(frames.includes("'" + file + "'") && read(file).length, 'Missing UI plate ' + file);
  }
  checkInputs(root);
  const registry = JSON.parse(frames.match(/const lastDrawFrames\s*=\s*(\{[\s\S]*?\});/)[1]);
  for (const file of ['shift-Vault.webp', 'shift-faces.webp']) {
    assert(registry[file] === 'art/' + file && read(registry[file]).length, 'Missing ' + file);
  }
  assert(!Object.keys(registry).includes('shift-Resident.webp'));
  for (const family of ['free', 'pistol', 'pistol223', 'plasmaPistol', 'smg10', 'huntingRifle', 'spear']) {
    const file = 'art/run/Vault-' + family + '-0.webp';
    assert(frames.includes('"' + file + '"') && fs.existsSync(path.join(root, file)), 'Missing run bank ' + file);
  }
}
module.exports = { checkBase, checkAssets, checkPayload, checkInputs };
