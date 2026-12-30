// node test-places.mjs /path/to/installed/kit
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {footprint,room,instance} from './construction.mjs'
import {fittingNotes} from './fitting-check.mjs'
import {beforeRepairs} from './survey/neighbourhoods.mjs'
import {relocateField} from './survey/addresses.mjs'
import {edition} from './survey/edition.mjs'
import {structure} from './shell.mjs'
import {recommended} from './piece-use.mjs'
import {families,terrainFor} from './frontier/range.mjs'
import {companies} from './frontier/companies.mjs'
import {rails} from './survey/perimeters.mjs'
const read=name=>JSON.parse(readFileSync(join(process.argv[2],name+'.json')))
const catalog=read('catalog'),reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(read('survey/pieces'))})

for(const shape of ['square','ell','tee','court']){
  const {tiles,edges}=footprint(7,5,shape)
  const size={square:35,ell:31,tee:27,court:29}[shape]
  assert.equal(tiles.size,size)
  const shell=room(reg,{shape,width:7,depth:5,style:'boards'})
  assert.equal(shell.floor.length,size)
  const outline=shell.objects.filter(o=>reg.get(o.proto).layer==='walls')
  assert.equal(outline.reduce((s,o)=>s+reg.get(o.proto).span,0),shape==='court'?28:24)
  assert.equal(outline.filter(o=>o.door).length,1)
  // Every half-open interval has exactly one cell of support on
  // the inside and none on the far side, including the two returns.
  const trace=new Set()
  for(const {side,start,length,offset} of edges){
    const u=side==='front'||side==='back'
    for(let i=start;i<start+length;i++){
      const has=k=>tiles.has((u?[i,k]:[k,i]).join())
      assert.notEqual(has(offset),has(offset-1))
      trace.add([u,i,offset].join())
    }
  }
  assert.equal(trace.size,shape==='court'?28:24)
  const m=W.blank(reg,2450,1700)
  instance(m,reg,shell,W.project(m,1,4))
  assert.deepEqual(W.decode(W.encode(m,reg),reg),m)
  assert.equal(W.compile(m,reg).roofCells.size,size)
  assert.deepEqual(structure(m,reg).warnings,[])
}
assert.throws(()=>room(reg,{shape:'court',width:4}),/recess/)
assert.throws(()=>room(reg,{shape:'ell',items:[['stool',3,3]]}),/furnishing/)
assert.throws(()=>room(reg,{shape:'ell',openings:[{side:'front',at:1}]}),/fit/)
assert.throws(()=>room(reg,{shape:'ell',openings:[{side:'front',offset:3}]}),/support/)
const draft=W.blank(reg,1800,1200)
draft.objects=[{id:'bad',proto:'overflow-sluice',x:720,y:710},
  {id:'near',proto:'wire-corral',x:240,y:650},{id:'far',proto:'wire-corral',x:384,y:614}]
for(const code of ['WATER_DROP','REPEAT_END'])assert(fittingNotes(draft,reg).some(n=>n.code===code))
const repaired=rails(draft,reg)
assert.deepEqual(repaired.objects.slice(1).map(o=>o.proto),Array(3).fill('round-rail'))
assert.equal(rails(repaired,reg),repaired)
assert.equal(draft.objects.length,3)
for(const k of ['timber','rails','wire-corral','overflow-sluice'])assert(!recommended(k))
const stock=read('charter-'+catalog.charterHash)
const root=edition(stock,reg,read('survey/bound'))
const m=X.page(root,'diversion'),get=id=>m.objects.find(o=>o.id===id)
assert.equal(get('house-porch').proto,'board-door')
assert.equal(get('wheel').action.apply.once,'diversion-wheel')
assert.equal(get('wheel-result').effectFlag,'diversion-wheel')
assert.equal(get('split').label,'Irrigation split')
const roof=m.objects.filter(o=>reg.get(o.proto).layer==='roof')
assert.equal(new Set(roof.map(o=>W.address(m,o))).size,roof.length,'overlaid roofs')
assert.equal(roof.filter(o=>o.group===get('house-porch').group).length,24)
const groups=m.objects.filter(o=>o.bundle==='turnout-main')
assert.equal(groups.length,5)
const pipeCodes=map=>fittingNotes(map,reg).map(n=>n.code).filter(c=>c?.startsWith('PIPE_'))
assert.deepEqual(pipeCodes(m),[])
for(const [id,code] of [['ld-union-east','PIPE_JOINT'],['water-unit','PIPE_SUPPLY'],['channel-5','PIPE_RECEIVER']]){
  const moved=structuredClone(m)
  moved.objects.find(o=>o.id===id).x+=42
  assert.deepEqual(pipeCodes(moved),[code])
}
assert.deepEqual(pipeCodes({...m,objects:m.objects.filter(o=>o.id!=='wheel')}),['PIPE_VALVE'])
const player=W.compilePlay(X.unlocked(m),reg)
const open=W.paths(player.start)
for(const id of ['wheel','split','both','house-spade']){
  const o=get(id)
  assert(player.cells.some(c=>open.cost.has(c)&&Math.hypot(c.x-o.x,(c.y-o.y)*1.5)<130),id)
}
function checkCorners(map){
  // Both legacy returns have the same 1.5-course socket. Catch a mix
  // of aliases as well as duplicates of a single prototype.
  const ends=map.objects.filter(o=>o.proto==='rail'||o.proto==='wire-corral')
  const pins=new Set(ends.map(o=>[o.x,o.y].join()))
  for(const p of ends)assert(!pins.has([p.x+144,p.y-36].join()),map.id+'/'+p.id)
}
for(const group of families)for(const card of group.variants){
  for(const t of [card,...(companies(card)||[])])checkCorners(terrainFor(t.map,reg))
}
let sockets=0
for(const map of root.maps){
  if(map.survey)continue
  assert(!map.objects.some(o=>o.proto==='shirt-pole'),map.id)
  checkCorners(map)
  for(const p of map.objects)assert(!['rails','timber'].includes(p.proto),map.id+'/'+p.id)
  assert(!map.objects.some(o=>o.proto==='overflow-sluice'),map.id)
  const old=X.page(stock,map.id)
  if(!old)continue
  for(const t of old.objects.filter(o=>o.proto==='timber'&&o.door)){
    const now=map.objects.find(o=>o.id===t.id)
    assert.equal(now.proto,'board-door',map.id)
    assert.deepEqual(now.door,t.door)
    sockets++
  }
}
assert.equal(sockets,14)
console.log('PASS contours, returns, negative examples, turnout, '+sockets+' frame and door keys')


// Check all displaced ground cells against both graphs. The reader
// validates the whole record against the earlier edition first.
let displacements=0
for(const map of root.maps){
  const prior=beforeRepairs(map)
  if(prior===map)continue
  assert(!map.district)
  const old=W.compile(prior,reg),scene=W.compile(map,reg)
  for(const c of old.cells){
    if(scene.at(c))continue
    const body={dead:true,x:c.x,y:c.y}
    const region={actors:{body},doors:{}}
    const f={visit:{here:map.id,regions:{[map.id]:region}},at:{cell:[c.col,c.row]}}
    assert.equal(relocateField(f,map,reg,prior),1,map.id)
    const to=scene.byHex.get(String(f.at.cell))
    assert(to&&W.paths(c,{limit:6}).cost.has(old.at(to)),map.id)
    assert(!map.exits.some(e=>String(e.cell)===String(f.at.cell)))
    assert.equal(relocateField(f,map,reg,prior),0)
    assert.deepEqual(body,{dead:true,x:c.x,y:c.y})
    displacements++
  }
}
assert(displacements>0)
console.log('PASS previous addresses:',displacements)
