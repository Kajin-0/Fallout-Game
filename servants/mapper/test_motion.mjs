// Load the committed index as data. All counts derive from the actual art.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shelves,canonical,describePages} from './motion.mjs'
const frames=readFileSync(new URL('../engine/frames.js',import.meta.url),'utf8')
const table=id=>JSON.parse(frames.split('const '+id+'=')[1].split(';')[0])
const human=table('humanSheets'),run=table('runSheets'),poses=table('humanFrames'),runs=table('runCells')
assert.throws(()=>describePages([],['art/run/Vault-spear-0.webp']),/Unexpected run page/)
for(const [skin,book] of Object.entries(runs)){
  assert.deepEqual(Object.keys(book),['free'])
  assert.equal(book.free.length,24)
  for(const sequence of book.free){
    assert.equal(sequence.length,6)
    for(const [index] of sequence)assert(run[index].startsWith('art/run/'+skin+'-free-'))
  }
}
const read=path=>readFileSync(new URL('../'+path,import.meta.url))
let duplicates=0,saved=0
for(const src of [...human,...run]){
  const actual=canonical(src)
  if(actual!==src){
    const data=read(src)
    assert(data.equals(read(actual)),'Mismatched baked alias '+src)
    saved+=data.length;duplicates++
  }
}
assert.equal(duplicates,16)
console.log('PASS Byte-identical sidearm pages',JSON.stringify({duplicates,saved}))
const pages={human:[],run:[]},goods={}
const family=id=>({laserRifle:'huntingRifle',combatShotgun:'huntingRifle',pistol223:'pistol',
  plasmaPistol:'pistol',throwingSpear:'spear',sharpenedSpear:'spear'})[id]||id
let seen=[]
const loader=async(_name,src)=>{
  seen.push(src)
  return {src,naturalWidth:4096,naturalHeight:4096}
}
const banks=shelves({human,run,pages,loader,goods,family,districts:[],limit:1024})
await banks.initial()
const initial=seen.length
assert(initial<[...human,...run].length*.6)
assert(!seen.some(s=>/-smg10-|-spear-|-huntingRifle-/.test(s)))
let cells=0,looks=0,combinations=0
function checkCell(list,urls,rect){
  const page=rect[0]
  assert.equal(list[page]?.src,canonical(urls[page]),'Expected '+urls[page])
  cells++
}
for(const skin of Object.keys(poses)){
  goods[skin]={skin}
  for(const id of ['pistol','plasmaPistol','pistol223','smg10','huntingRifle','combatShotgun','laserRifle','spear','sharpenedSpear','throwingSpear',null]){
    const state={armor:skin,hands:[id,null]}
    const a=banks.ensure(state),b=banks.ensure(state)
    const edge=seen.length
    await Promise.all([a,b]);await banks.ensure(state,[],true)
    assert.equal(seen.length,edge)
    for(const [name,all] of Object.entries(poses[skin]))if(name.startsWith((family(id)||'body')+'/')){
      for(const dirs of all)for(const rect of dirs)checkCell(pages.human,human,rect)
    }
    for(const dirs of runs[skin].free)for(const rect of dirs)checkCell(pages.run,run,rect)
    combinations++
  }
  looks++
}
assert(banks.stats().evicted>25)
assert.equal(banks.stats().extraRGBA,0)
console.log('PASS Coverage and forced eviction',JSON.stringify({looks,combinations,cells,initial,evicted:banks.stats().evicted}))
await banks.ensure({hands:[null,null],companion:{skin:'Metal',weapon:'smg10'}},[{skin:'Jacket',weapon:'huntingRifle'}],true)
assert(banks.stats().requested.some(v=>v.includes('Metal-smg10-')))
assert(!banks.stats().requested.some(v=>v.includes('run/Metal-smg10-')))
assert(banks.stats().requested.some(v=>v.includes('Jacket-huntingRifle-')))
await banks.ensure({companion:{skin:'Jacket',defaultSkin:'Metal',bag:{smg10:1}},bag:{Combat:1,laserRifle:1}},[],true,true)
for(const skin of ['Metal','Jacket','Combat'])for(const gun of ['smg10','huntingRifle'])
  assert(banks.stats().requested.some(v=>v.includes('human/'+skin+'-'+gun+'-')))
const mixed={hands:['laserRifle','spear'],armor:'Combat',bag:{Metal:1,smg10:1}}
await banks.ensure(mixed,[],true,true)
const counts=banks.stats()
for(const skin of ['Combat','Metal','Vault']){
  for(const id of ['huntingRifle','smg10','spear']){
    assert(counts.requested.some(v=>v.includes('human/'+skin+'-'+id+'-')))
  }
}
assert.equal(counts.pending,0)
console.log('PASS Regional residents, companion, both hands, changing suit and returning to the jumpsuit.')
