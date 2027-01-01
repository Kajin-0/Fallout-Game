// Public route/guard checks plus opt-in tests using a private survey kit.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {mkdtempSync,rmSync,readFileSync,existsSync,writeFileSync} from 'node:fs'

const tool=fileURLToPath(new URL('./locations.mjs',import.meta.url))
function call(args,env=process.env,expected=0){
  const p=spawnSync(process.execPath,[tool,...args],{encoding:'utf8',env})
  assert.equal(p.status,expected,(p.stderr||p.stdout||"").slice(0,500))
  return expected?p.stderr:JSON.parse(p.stdout)
}
const blank={...process.env,KIT:'',P10_MANIFEST:''}
test('every menu points to a generator and has a matching guide',()=>{
  const menu=call(['list'],blank)
  const doc=readFileSync(new URL('../../docs/locations/AUTHORING.md',import.meta.url),'utf8')
  for(const {family,script,choices} of menu){
    assert(existsSync(join(dirname(tool),script)))
    assert(doc.includes(family+'/'))
    assert(choices.length)
  }
  for(const match of doc.matchAll(/\]\(([^)]+)\)/g)){
    const path=match[1].split('#')[0]
    if(path&&!path.includes('://'))assert(existsSync(new URL('../../docs/locations/'+path,import.meta.url)),path)
  }
})
test('bad recipe, traversal, invalid seeds and missing input fail before generation',()=>{
  for(const id of ['city/../mine','building/__proto__','terrain/dune','native/..'])
    assert.match(call(['build',id,'24','out'],blank,1),/Unknown recipe/)
  for(const seed of ['-1','0.5','0xff','4294967296','01'])
    assert.match(call(['build','terrain/road',seed,'out'],blank,1),/decimal seed/)
  assert.match(call(['doctor'],blank,1),/KIT/)
})
test('private build, replay, edit audit and refusal to overwrite',{skip:!process.env.KIT},t=>{
  const dir=mkdtempSync(join(tmpdir(),'location-test-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const args=['build','terrain/road','227404']
  const create=leaf=>call([...args,join(dir,leaf)])
  const a=create('a'),b=create('b')
  assert.equal(a.status,'draft')
  assert.deepEqual(a.projects,b.projects)
  assert.equal(a.projects.length,1)
  assert.match(call([...args,a.output],process.env,1),/Output exists/)
  assert.match(call([...args,join(dirname(tool),'private-test')],process.env,1),/outside Git/)
  const f=join(a.output,a.projects[0].file)
  const result=call(['check',f])
  assert.equal(result.sha256,a.projects[0].sha256)
  assert.deepEqual(result.errors,[])
  const broken=JSON.parse(readFileSync(f))
  broken.maps[0].terrain={}
  const invalid=join(dir,'broken.json')
  writeFileSync(invalid,JSON.stringify(broken))
  assert.equal(spawnSync(process.execPath,[tool,'check',invalid]).status,1)
})


test('private example matrix including one native assembly',{skip:process.env.LOCATION_MATRIX!=='1'},async t=>{
  const root=mkdtempSync(join(tmpdir(),'location-matrix-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  call(['doctor'])
  for(const {family,choices,exampleSeed} of call(['list'])){
    for(const choice of choices){
      const id=family+'/'+(choice==='KEY'?'inn':choice)
      await t.test(id,()=>{
        const seed=exampleSeed===null?[]:[String(exampleSeed)]
        const run=call(['build',id,...seed,join(root,family+'-'+choice)])
        assert.equal(run.status,'draft')
        assert.equal(run.projects.length,family==='highway'?4:1)
        for(const p of run.projects){
          assert.equal(p.maps,family==='plan'&&['ladder','stairs'].includes(choice)?2:({city:3,cellar:2})[family]??1)
          if(p.warnings)t.diagnostic(id+' '+p.file+' warnings '+p.warnings)
        }
      })
    }
  }
})

import {capabilities,specification} from '../mapper/location-spec.mjs'
test('detached requests are closed, versioned and backed by CLI choices',()=>{
  assert.deepEqual(call(['capabilities'],blank),capabilities)
  const menu=call(['list'],blank)
  assert.equal(new Set(capabilities.map(c=>c.recipe)).size,capabilities.length)
  for(const {recipe,seed,library} of capabilities){
    const [family,key]=recipe.split('/')
    const item=menu.find(c=>c.family===family)
    assert(item.choices.includes(key))
    assert.equal(item.needsLibrary,library)
    const spec={version:1,recipe,seed}
    assert.deepEqual(specification(spec),spec)
    for(const bad of [null,[],{},1,{...spec,version:2},{...spec,path:'input'},{...spec,seed:'0'},
      {...spec,recipe:'city/mine'},{...spec,recipe:'plan/../A'},{...spec,seed:1.1},{...spec,seed:2**32}])
      assert.throws(()=>specification(bad))
  }
})
