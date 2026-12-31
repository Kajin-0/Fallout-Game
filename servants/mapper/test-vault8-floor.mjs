// node test-vault8-floor.mjs <installed kit>. No art or map extracts written.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {compile,hex,prototypes,paths,approach} from './world.mjs'
import {edition} from './survey/edition.mjs'
import {fitCourtyard,validCourtyard,searchCourtyard} from './frontier/districts/courtyard.mjs'
import {staffPosts} from './frontier/districts/duty.mjs'
const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog'),reg=prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const floor=edition(read('charter-'+kit.charterHash),reg,read('survey/bound')).maps.find(m=>m.id==='medbay')
const id='part-survey-167692',key='medbay/0/survey-167692'
assert(validCourtyard({[key]:{bag:{soda:1},caps:0}},{soda:{}}))
assert(!validCourtyard({'medbay/1/survey-167692':{bag:{},caps:0}},{}))
for(const opened of [[],['survey-152936'],['survey-152936','survey-146860']]){
  const s=compile({...floor,objects:floor.objects.map(o=>o.door?
    {...o,door:{...o.door,open:opened.includes(o.id)}}:o)},reg)
  const z={id:'vcVault8',zoneProps:{},zoneActors:[]}
  staffPosts(z,{m:floor,s})
  assert.equal(new Set(z.zoneActors.map(a=>a.id)).size,3)
  for(const a of z.zoneActors){
    const tree=paths(s.at(a))
    for(const [x,y] of a.duty.points){
      const c=s.at({x,y})
      assert.equal(c.x,x);assert.equal(c.y,y);assert(tree.cost.has(c),a.id)
    }
  }
  const start=s.at(hex(floor,110,183)),tree=paths(start)
  const reach=k=>!!approach(s,s.ids.get(k).o,start,new Set(),tree)
  for(const t of ['at-vault8-exit-door','at-service-lift','at-vault8-auto-doc'])assert(reach(t),t)
  assert.equal(reach('at-vault8-med-locker'),opened.length>0)
  for(const t of ['at-intake','at-vault8-computer'])assert.equal(reach(t),opened.length===2,t)
  const m={scene:s,actors:()=>[],trace:s.trace}
  fitCourtyard(z,m)
  const locker=z.zoneProps[id]
  assert.equal(locker.courtyard,key)
  assert.equal(Object.keys(z.zoneProps).length,1)
  assert.equal(m.closeTo(locker,{cell:start}),false)
  const face=m.approach(locker,start)
  assert(face&&tree.cost.has(face)&&m.closeTo(locker,{cell:face}))
  const usable=s.allCells.filter(cell=>m.closeTo(locker,{cell}))
  assert.equal(usable.length,2)
  for(const c of usable)assert(c.x<locker.goal.x&&c.y>=locker.goal.y)
  if(!opened.length){
    // Use the actual stock callbacks, with independent sight, absence
    // and interrupted reach fixtures. The installed test clicks both panes.
    const witness={id:'v8Sterile',hp:26,x:face.x-84,y:face.y}
    let store
    const player={x:face.x,y:face.y,cell:face}
    Object.assign(globalThis,{window:{ACTIVE_ZONE_ID:z.id},player,goods:{soda:{}},
      inBattle:()=>false,loose16:()=>1,totalWeight21:()=>0,carryWeight21:()=>10,
      loot22:(...args)=>{store=args.at(-1).storage}})
    z.mapper=m;m.fixtureImage=()=>null;m.hidden=()=>false
    for(const seen of ['gone','wall','watching']){
      globalThis.state={story:{},bag:{},caps:0}
      m.actors=()=>seen==='gone'?[]:[witness]
      m.trace=(a,b,k,id)=>k==='sight'?seen==='wall':s.trace(a,b,k,id)
      searchCourtyard(z,m,{...locker,id})
      assert(!state.story.courtyardTheft)
      player.cell=start
      assert.equal(store.take(),false)
      player.cell=face
      assert.equal(store.take(),true)
      assert.equal(state.bag.soda,1)
      const heat=seen==='watching'?2:0
      assert.equal(state.story.heat||0,heat)
      assert(store.deposit({key:'soda',kind:'bag',n:1}))
      assert(store.take())
      assert.equal(state.story.heat||0,heat)
      assert.equal(state.bag.soda,1)
    }
  }
  m.actors=()=>usable
  assert.equal(m.approach(locker,start),undefined)
  m.trace=()=>({id:'another wall'})
  assert(!m.closeTo(locker,{cell:face}))
}
console.log('Level One check passed with both doors shut, reception open and records open')
