import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {compose} from './frontier/world.mjs'
import {settlements} from './frontier/districts/settlements.mjs'
import {newRoad} from './frontier/records.mjs'
import {watchCall,chartParty} from './frontier/explore.mjs'
import {chart,center,xy} from './frontier/country.mjs'
import {darkness,course} from './frontier/bearing.mjs'
import {docket} from './frontier/almanac.mjs'
import {apply,entry,matches} from './ledger.mjs'

const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
const old=compose(X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg),reg)
const root=settlements(structuredClone(old),reg)
const finds=Object.keys(root.routes.sites).filter(k=>root.routes.sites[k].map==='spur-'+k&&!old.routes.sites[k])
const cards=root.encounters.slice(old.encounters.length)
const seen=new Set(),titles=new Set(),paths=new Set()
assert.equal(finds.length,12)
assert.equal(cards.length,20)
assert.deepEqual(root.encounters.slice(0,old.encounters.length),old.encounters)
let locks=0,crossings=0,branches=0,skilled=0
function task(m,item,key){
  const scene=W.compile(m,reg),busy=W.occupancy(scene,m.actors)
  const posts=m.trailEnds?.map(t=>scene.at(W.hex(m,...t)))||[scene.start]
  const here=m.objects.find(o=>o.id===item),id=here.action.dialogue
  assert.equal(id,key)
  assert(!titles.has(m.title)&&!paths.has(here.examine))
  titles.add(m.title);paths.add(here.examine)
  for(const [i,c] of posts.entries()){
    assert(scene.cells.includes(c)&&!busy.has(c),id)
    assert(W.approach(scene,here,c,busy),id)
    if(m.trail){
      assert(W.route(c,posts[1-i],{occupied:busy})?.length,id)
      for(const a of m.actors){
        const gap=Math.hypot(a.x-c.x,(a.y-c.y)*1.32)/84
        assert(gap>a.reach||scene.trace(a,c,'sight'),id+' first shot')
      }
    }
    assert(m.objects.some(o=>o.action?.regional&&W.approach(scene,o,c,busy)),id+' exit')
    crossings++
  }
  const d=root.dialogues[key]
  const rewards=d.nodes.start.choices.filter(v=>v.apply)
  assert(rewards.length>=2&&rewards.some(k=>!k.when))
  for(const k of rewards){
    const state={xp:32,hp:14,maxHP:29,clockMin:640,bag:{},caps:31},visit={flags:{},standing:{},rewards:{},tokens:{},here:m.id}
    const api={state,time(n){state.clockMin+=n},item:k=>k,stat:()=>10,skill:()=>90,
      hurt(n){state.hp-=n},xp(n){state.xp+=n},warn(){},note(){}}
    const q={visit,api,root}
    assert.equal(entry(q,d),'start')
    assert(matches(q,k.when))
    if(k.when){
      assert(!matches({...q,api:{...api,stat:()=>1,skill:()=>5}},k.when))
      skilled++
    }
    assert(apply(q,k.apply))
    assert.equal(entry(q,d),k.next)
    assert.equal(state.clockMin,640+(k.apply.minutes||0))
    assert(visit.flags[key+'-'+k.next])
    if(!m.trail)assert.equal(m.objects.filter(o=>o.effectFlag&&W.visiblePiece(o,visit.flags)).length,1)
    const keep=JSON.stringify([state,visit])
    for(const again of rewards){
      assert(!apply(q,again.apply))
      assert.equal(JSON.stringify([state,visit]),keep)
      locks++
    }
    branches++
  }
}
for(const id of finds){
  const site=root.routes.sites[id]
  assert(site.find&&site.hidden)
  assert(course(root.routes,xy(root.routes.sites.city),xy(site),1234).minutes>1)
  task(X.page(root,site.map),'touch','turn-'+id)
}
for(const card of cards)task(X.page(root,card.map),'story-trace','stop-'+card.id)
console.log('PASS discoveries, encounter approaches, exclusive outcomes, skill options, replay blocks',
  {finds:finds.length,cards:cards.length,crossings,branches,skilled,locks})
// Force no particular card. Prove that all twenty can actually be drawn
// under normal conditions, at the correct time and surface. Vary the
// departure, path length and seed, then retire each sighted card.
const land=chart(root.routes),wanted=new Map(cards.map(c=>[c.id,c]))
let calls=0
for(let i=0;i<14000&&seen.size!==cards.length;i++){
  const pos=center((i*617+409)%land.cells.length),cell=land.at(pos)
  if(!cell?.rate||pos[0]<24||pos[1]<24||pos[0]>896||pos[1]>576)continue
  const state={clockMin:800,story:{act1Outcome:'reformist'}}
  const road=newRoad(227405+i)
  docket(road,state)
  const sv=chartParty(root.routes,road)
  sv.walked=420*(1+i%31)
  state.clockMin+=sv.walked
  road.trip={done:sv.walked}
  const call=()=>watchCall(root,structuredClone(road),state,pos,16)
  const c=call()
  calls++
  if(!c||!wanted.has(c.id))continue
  const card=wanted.get(c.id)
  assert(card.cross.includes(cell.id))
  if(card.period)assert.equal(card.period,darkness(state.clockMin)?'night':'sun')
  assert.deepEqual(call(),c)
  road.events['passed-'+c.id]=true
  assert.notEqual(call()?.id,c.id)
  seen.add(c.id)
}
assert.deepEqual(seen,new Set(wanted.keys()))
console.log('PASS eligible on the actual walking watch, deterministic and retired',seen.size,'from',calls,'watch positions')
