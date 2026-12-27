import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {compose} from './frontier/world.mjs'
import {lanes} from './frontier/streets.mjs'
const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json','utf8')))
const root=compose(X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg),reg)
for(const [at,ids] of [['modoc',['supper','barn','creek','acres','scales-m']],['wells',['yard','works','square']]]){
  let total=0
  const r={at}
  for(const id of ids){
    const map=structuredClone(X.page(root,id))
    const visit={regions:{},flags:{}}
    const f={map,visit,root,api:{state:{}}}
    assert(!lanes(r,f).length)
    for(const e of map.exits)visit.regions[e.to]={visits:1}
    const expected=map.exits.filter(e=>ids.includes(e.to))
    assert(expected.length)
    assert.deepEqual(lanes(r,f),expected)
    total+=expected.length
    for(const extra of [{trip:{}},{survey:{camp:[411,203]}},{at:'city'}])assert.deepEqual(lanes({...r,...extra},f),[])
    visit.flags['m-dark']=true
    assert(!lanes(r,f).length)
    delete visit.flags['m-dark']
    const exit=expected[0]
    exit.when={flags:{key:true}}
    assert(!lanes(r,f).includes(exit))
    visit.flags.key=true
    assert(lanes(r,f).includes(exit))
    visit.regions[exit.to].visits=0
    assert(!lanes(r,f).includes(exit))
  }
  console.log('PASS',at,total,'public crossings, patrols and shaft excluded. Prior stay, travel and gate rules checked.')
}
