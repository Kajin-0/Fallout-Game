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

function checkAssets(root) {
  const read = name => fs.readFileSync(path.join(root, name));
  const zones = read('data/zones.js').toString();
  const frames = read('engine/frames.js').toString();
  for (const plate of ['processing_gate', 'processing_annex', 'outer_courtyard', 'stacks_tenements', 'maintenance_tunnels', 'downtown', 'council_plaza', 'council_chamber']) {
    const file = 'art/vc_' + plate + '.webp';
    assert(zones.includes("'" + file + "'") && fs.existsSync(path.join(root, file)), 'Missing Act I plate ' + file);
  }
  for (const roof of ['barracks', 'fieldpost', 'corrections']) {
    const file = 'art/roof_' + roof + '.webp';
    assert(zones.includes("'" + file + "'") && fs.existsSync(path.join(root, file)), 'Missing roof overlay ' + file);
  }
  const hero = read('art/shift-Vault.webp');
  const resident = read('art/shift-Resident.webp');
  assert(!hero.equals(resident), 'Player and resident use identical legacy sprites');
  // The pre-R9 hero was later retained as a resident. Reject that exact asset
  // even when the resident sheet itself gets replaced in a future art pass.
  const legacy = '30b9f8194ee1151beff2599fe325a86fdc687ceb90cbea4c8f813b22da3474ce';
  assert(createHash('sha256').update(hero).digest('hex') !== legacy, 'Legacy player sheet');
  const registry = JSON.parse(frames.match(/const lastDrawFrames\s*=\s*(\{[\s\S]*?\});/)[1]);
  for (const skin of ['Vault', 'Resident']) {
    const name = 'shift-' + skin + '.webp';
    assert(registry[name] === 'art/' + name, 'Incorrect sprite binding for ' + skin);
  }
  for (const family of ['free', 'pistol', 'pistol223', 'plasmaPistol', 'smg10', 'huntingRifle', 'spear']) {
    const file = 'art/run/Vault-' + family + '-0.webp';
    assert(frames.includes('"' + file + '"') && fs.existsSync(path.join(root, file)), 'Missing run bank ' + file);
  }
}
module.exports = { checkBase, checkAssets };
