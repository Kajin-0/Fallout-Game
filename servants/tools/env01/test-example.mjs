import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {existsSync,readFileSync,mkdtempSync,unlinkSync,rmdirSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {recipe,draft} from './example.mjs'
import {closeout,historical} from './qualification/seeds.mjs'

for(const seed of ['','-1','1.5','0x1','4294967296','NaN','01'])assert.throws(()=>recipe('road',seed),/unsigned/)
for(const name of ['town','__proto__','constructor'])assert.throws(()=>recipe(name,1),/Choose/)
assert.equal(recipe('rock','4294967295').seed,0xffffffff)
assert.equal(recipe('bank','0').seed,0)
assert.equal(new Set([...closeout,...historical,227404]).size,15)
assert.deepEqual(closeout,[674019609,4095788384,2639498466,4119768174,1653361018,1701753665,3581668210])
console.log('PASS seed and profile checks')
const kit=process.argv[2]
if(kit){
  const dir=mkdtempSync(join(tmpdir(),'env01-example-'))
  const out=join(dir,'example.json')
  const invoke=seed=>spawnSync(process.execPath,[fileURLToPath(new URL('example.mjs',import.meta.url)),kit,'road',seed,out],{encoding:'utf8'})
  try{
    const saved=invoke(227404)
    assert.equal(saved.status,0,saved.stderr)
    const text=readFileSync(out,'utf8')
    assert.equal(statSync(out).mode&0o077,0)
    assert.match(invoke(24).stderr,/EEXIST/)
    assert.equal(readFileSync(out,'utf8'),text)
    for(const profile of ['road','wood','rock','yard','bank']){
      const d=draft(kit,profile,227404)
      if(profile==='road'){
        assert.equal(d.text===text,true)
        assert.deepEqual(d.summary,JSON.parse(saved.stdout))
      }
      assert(d.summary.routeHexes>0&&d.summary.members>0&&d.summary.changedFloors>0)
      console.log('PASS',JSON.stringify(d.summary))
    }
  }finally{
    if(existsSync(out))unlinkSync(out)
    rmdirSync(dir)
  }
}
