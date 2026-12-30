// node test-livestock.mjs /private/stage/kit
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import {edition} from './survey/edition.mjs'
import {herd,graze,fieldStock} from './frontier/districts/livestock.mjs'
import {courtPlan} from './frontier/districts/buildings.mjs'
import {streetMap} from './frontier/districts/work-street.mjs'

const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog'),reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const root=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
const stock=root.maps.flatMap(m=>m.actors.filter(a=>a.skin==='Brahmin'))
assert.equal(stock.length,5)
for(const m of root.maps.filter(m=>m.actors.some(a=>stock.includes(a)))){
  const s=W.compilePlay(m,reg)
  assert.deepEqual(fieldStock(m),m)
  for(const a of m.actors.filter(a=>stock.includes(a))){
    assert(s.cells.includes(s.at(a))&&s.at(a).near.length===6)
    assert(!m.objects.some(o=>o.proto==='team-ox'&&o.x===a.x&&o.y===a.y))
    assert(a.examine&&a.ai==='idle'&&!a.xp)
  }
}
assert(root.maps.find(m=>m.id==='pens').objects.some(o=>o.id==='dam'&&o.action))
const map=courtPlan(streetMap(root.maps.find(m=>m.id==='outer-court')))
const s=W.compilePlay({...map,objects:map.objects.filter(o=>o.id!=='bull')},reg)
const herdActors=herd(map),all=herdActors.map(a=>({...a,hp:30}))
const home=new Set([s.at(all[0])])
for(const c of home)for(const n of c.near)home.add(n)
assert.equal(home.size,204)
const door=s.ids.get('survey-133364')
assert(!door.o.door.open)
const open=W.changeDoor(s,door.o.id,true,all)
assert(all.every(t=>open.cells.includes(open.at(t))))
assert.equal(new Set(all.map(a=>a.id)).size,5)
const face=(x,y)=>(Math.round(Math.atan2(y*2.31,x)*3/Math.PI)+7)%6
const tick=(i,dt,player=open.start,steps=[],held=false)=>graze(open,herdActors[i],all[i],dt,held,()=>all,player,steps,face)
const pos=t=>[t.x,t.y]
const gap=(a,b)=>Math.hypot((a.x-b.x)/84,(a.y-b.y)*Math.sqrt(.75)/32)
const times=all.map(()=>0)
for(let n=0;n<18000;n++){
  for(const [i,t] of all.entries()){
    const before={...t}
    tick(i,1/30)
    if(!t.movingPose&&before.movingPose)times[i]++
    if(t.movingPose){
      assert(gap(t,before)<=.029)
      assert(!open.trace(before,t,'move'))
      assert(home.has(open.at(t))&&open.at(t).near.length===6)
      assert(gap(t,door.o)>2.5)
      assert(all.every(u=>t===u||gap(u,t)>2.35))
    }
    if(n===58&&t.grazing.next){
      const p=pos(t)
      tick(i,.05,t.grazing.next)
      assert.deepEqual(pos(t),p)
      all[i]=JSON.parse(JSON.stringify(t,(k,v)=>k==='cell'?undefined:v))
    }
  }
}
assert(times.every(n=>n>12),times.join())
for(const [i,exception] of ['dead','moved','prone','hostile','ko'].entries())all[i][exception]=true
const before=all.map(pos)
for(let n=0;n<100;n++)all.forEach((_,i)=>tick(i,.1))
assert.deepEqual(all.map(pos),before)
console.log('PASS C04, 600 seconds, arrivals',times,'blocked stride, persistence, incapacitation and five field posts')
