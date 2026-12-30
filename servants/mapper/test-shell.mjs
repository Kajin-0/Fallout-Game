// node test-shell.mjs /path/to/kit
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import {edition} from './survey/edition.mjs'
import {structure,materialY} from './shell.mjs'

const read=name=>JSON.parse(readFileSync(join(process.argv[2],name+'.json')))
const kit=read('catalog'),reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const root=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b)
let doors=0,stations=0,walls=0,raised=0
for(const m of root.maps){
  const plan=structure(m,reg,true)
  if(plan.rise===256)raised++
  const hardware=new Map()
  for(const o of m.objects){
    const e=W.describePlacement(o,reg,m)
    if(e.union){
      const k=o.prefab.instance
      if(!hardware.has(k))hardware.set(k,[])
      hardware.get(k).push(e)
      near(e.rect.x+e.socket[0]*e.rect.w,e.union[0])
      near(e.rect.y+e.socket[1]*e.rect.h,e.union[1])
      near(e.rect.x+e.pivot[0]*e.rect.w,e.anchor.x)
      near(e.rect.y+e.pivot[1]*e.rect.h,e.anchor.y)
    }
    if(e.course){
      for(const t of [0,.5,1]){
        const x=o.x+t*e.dx,y=o.y+t*e.dy
        near(materialY(e,x,y),y)
        near(materialY(e,x,y-256),y-194)
      }
      walls++
    }
    if(o.door){
      const states=[true,false].map(open=>W.describePlacement({...o,door:{...o.door,open}},reg,m))
      if(!m.survey&&!e.p.survey){
        assert.deepEqual(states[0].rect,states[1].rect)
        assert.equal(states[0].shapes.length,2)
        assert.equal(states[1].shapes.length,1)
        if(e.course&&states[1].leaf)near(states[1].leaf.course.k,e.course.k)
      }
      doors++
    }
  }
  for(const [a,b] of hardware.values()){
    assert.deepEqual(a.union,b.union)
    stations++
  }
}
assert.equal(stations,12)
const orchard=root.maps.find(m=>m.id==='diversion')
const fresh=()=>JSON.parse(JSON.stringify(orchard))
const copy=fresh(),plan=structure(copy,reg)
assert.equal(plan.rise,256)
assert.deepEqual(copy,orchard)
const wall=copy.objects.find(o=>W.describePlacement(o,reg,copy).course)
wall.scale=.8
assert.equal(structure(copy,reg,true).rise,194)
assert(structure(copy,reg).warnings.some(w=>w.id===wall.id))
const edited=fresh()
edited.objects.find(o=>o.proto==='bend-pipe').x+=1
assert(structure(edited,reg).warnings.some(w=>w.code==='PUMP_UNION'))
assert(!edited.objects.some(o=>W.describePlacement(o,reg,edited).union))
console.log({doors,stations,walls,raised})

// The processing apron uses a calibrated seat. Its visible top crosses the
// old low-cover threshold, but the shot and sight channels must stay open.
const apron=root.maps.find(m=>m.id==='processing-apron')
const chair=W.compilePlay(apron,reg).ids.get('ld-end-seat')
assert.equal(chair.registration,'measured ink')
assert(chair.rect.h>94*chair.artY)
assert.equal(chair.flags.move,true)
assert.equal(chair.flags.sight,false)
assert.equal(chair.flags.shot,false)
assert.equal(chair.flags.cover,.24)
