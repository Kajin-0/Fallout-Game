'use strict';
// Negative release tests use immutable Git history. No previous artwork is bundled.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const {checkAssets, checkInputs, checkPayload} = require('./check_release.cjs');
const root = path.resolve(__dirname,'..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'retired-'));
try {
  checkAssets(root);
  for (const dir of ['art/nested','engine','data']) fs.mkdirSync(path.join(tmp,dir),{recursive:true});
  fs.writeFileSync(path.join(tmp,'index.html'),'');
  const alias = path.join(tmp,'art/nested/decoy.bin');
  for (const file of ['shift-Resident','shift-faces','ui_bundled-image-7']) {
    const original = execFileSync('git',['show','4f373849c7fc43d87f29ad740011a732adca5384:servants/art/'+file+'.webp'],{cwd:root});
    const encoded = 'data:application/octet-stream;base64,'+original.toString('base64');
    fs.writeFileSync(alias, original);
    assert.throws(()=>checkInputs(tmp), /Retired Vault artwork/);
    fs.writeFileSync(alias,'');
    fs.writeFileSync(path.join(tmp,'engine/cache.js'), 'const cached="'+encoded+'";');
    assert.throws(()=>checkInputs(tmp), /Retired Vault artwork/);
    assert.throws(()=>checkPayload('<img src="'+encoded+'">'), /Retired Vault artwork/);
    fs.writeFileSync(path.join(tmp,'engine/cache.js'),'');
    checkInputs(tmp);
    console.log('Rejected file alias, cached data and packed alias:',file);
  }
  for (const page of process.argv.slice(2)) {
    const data = fs.readFileSync(page);
    checkPayload(data, page);
    for (const file of ['shift-Vault','shift-faces']) {
      assert(data.includes(fs.readFileSync(path.join(root,'art',file+'.webp')).toString('base64')),file);
    }
  }
  console.log('PASS retirement and current pack bindings',process.argv.length-2);
} finally {
  fs.rmSync(tmp,{recursive:true,force:true});
}
