import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as X from './project.mjs'
import * as W from './world.mjs'
import {compose} from './frontier/world.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket,sync} from './frontier/almanac.mjs'
import {quote} from './frontier/roads.mjs'
import {deal} from './frontier/deck.mjs'
import {mix} from './frontier/author.mjs'
import {darkness,position} from './frontier/bearing.mjs'
import {center,chart,point,xy} from './frontier/country.mjs'
import * as E from './frontier/explore.mjs'
import {apply,entry} from './ledger.mjs'

const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json','utf8')))
const dry=X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg)
const root=compose(dry,reg),routes=root.routes
const index=chart(routes),coords=index.cells.map((c,i)=>c.rate&&point(center(i))&&center(i)).filter(Boolean)
const pavement=root.encounters.filter(c=>!c.cross),cross=root.encounters.filter(c=>c.cross)
assert.equal(pavement.length,21)
assert.equal(cross.length,15)
assert.deepEqual(cross.filter(c=>c.weight===1).map(c=>c.id),['ice','roll','switchback'])
const byDay={},atNight={},seen=new Set()
function weigh(key,sums){sums[key]=(sums[key]||0)+1}
const rng=mix(227401)
let drawn=0,night=0,day=0,inRegion=0,old=0
for(let j=0;j<12000;j++){
  const p=coords[Math.floor(rng()*coords.length)]
  const time=Math.floor(rng()*1440)
  const state={clockMin:time,story:{act1Outcome:'reformist'}}
  const r=newRoad(Math.floor(rng()*4294967296))
  docket(r,state)
  const sv=E.chartParty(routes,r)
  sv.walked=420*(1+j%7)
  state.clockMin+=sv.walked
  r.trip={done:sv.walked}
  const c=E.watchCall(root,r,state,p,20)
  const dark=darkness(state.clockMin)
  if(dark)night++;else day++
  if(!c)continue
  drawn++
  assert.deepEqual(c,E.watchCall(root,structuredClone(r),state,p,20))
  const card=cross.find(z=>z.id===c.id)
  if(!card){old++;continue}
  weigh(c.id,dark?atNight:byDay)
  assert(card.cross.includes(index.at(p).id))
  if(card.period)assert.equal(dark,card.period==='night')
  seen.add(c.id)
  if(index.at(p).area)inRegion++
  r.events['passed-'+c.id]=true
  assert.notEqual(E.watchCall(root,r,state,p,20)?.id,c.id)
}
assert.deepEqual(seen,new Set(cross.map(c=>c.id)))
assert(inRegion&&old&&day&&night)
for(const {id} of cross.filter(c=>c.weight===1)){
  const count=(byDay[id]||0)+(atNight[id]||0)
  assert(count>0&&count/12000<.005,id)
}
console.log('PASS 12000 geographically priced watches. Conditional draws and retirement',
  {drawn,original:old,day,night,byDay,atNight})
for(let i=0;i<960;i++){
  const s={clockMin:50*i,story:{act1Outcome:i%2?'gate':'scandal'}}
  const r=newRoad(i);docket(r,s)
  const t={...quote(routes,r,s,['gecko','modoc','wells'][i%3],i%2?'foot':'freight'),id:i}
  assert.deepEqual(deal(root.encounters,t,r,s),deal(pavement,t,r,s))
}
console.log('PASS 960 booked journeys exactly match the previous deck')
const sites=Object.entries(routes.sites).filter(([,p])=>p.map&&p.find)
const quiet={routes,encounters:[]}
const tick=(f,n)=>{f.state.clockMin+=n;sync(f.road,f.state.clockMin)}
let tested=0
for(const [id,p] of sites){
  const m=X.page(root,p.map),sc=W.compile(m,reg)
  const actions=m.objects.filter(o=>o.action)
  assert(sc.start&&!sc.islands.length&&actions.some(o=>o.action.regional),id)
  for(const a of actions)assert(W.approach(sc,a),a.id)
  const record={state:{clockMin:4598,story:{act1Outcome:'scandal'}},road:newRoad(42)}
  const {state:s,road:r}=record
  docket(r,s)
  assert(!r.known[id])
  const t=E.launchWalk(routes,r,s,xy(p))
  while(t.done<t.minutes)E.advance(quiet,r,s,t.minutes,n=>tick(record,n),20,{},true)
  // A blind click exactly on a landing can still enter it once seen.
  assert.equal(t.to,id)
  E.checkSurvey(record,root)
  assert.equal(E.arrive(routes,r,s.clockMin),id)
  assert.equal(r.visits[id],1)
  assert.deepEqual(position(routes,r),xy(p))
  for(const o of actions){
    const d=root.dialogues[o.action.dialogue]
    for(const c of d?.nodes.start.choices||[]){
      if(!c.apply?.once)continue
      const items={mutatedFruit:3},f={root,visit:{flags:{},standing:{},rewards:{},tokens:{}},
        api:{state:{clockMin:0,caps:60,hp:26,maxHP:50,bag:items,hands:[]},time(n){this.state.clockMin+=n},
          item:k=>k,skill:()=>68,stat:()=>8,xp(n){this.state.xp=n},note(){},warn(){}}}
      assert(apply(f,c.apply))
      assert.notEqual(entry(f,d),'start')
      const snap=JSON.stringify([f.visit,f.api.state])
      assert.equal(apply(f,c.apply),false)
      assert.equal(JSON.stringify([f.visit,f.api.state]),snap)
      tested++
    }
  }
}
assert.equal(sites.length,6)
assert(tested>=7)
console.log('PASS six exact blind landings, signs, object approaches and one-shot transactions',tested)

// The auction gives no Broken Hills marker. Discover the freight stop on foot.
{
  const record={state:{clockMin:4598,story:{act1Outcome:'gate'}},road:newRoad(42)}
  const {state:s,road:r}=record
  docket(r,s)
  assert.deepEqual(Object.keys(r.known).sort(),['city','gecko','modoc'])
  assert(!root.dialogues['bh-latch'])
  const t=E.launchWalk(routes,r,s,xy(routes.sites.hills))
  while(t.done<t.minutes)E.advance(quiet,r,s,t.minutes,n=>tick(record,n),20,{},true)
  assert.equal(r.known.hills,true)
  E.checkSurvey(record,root)
  assert.equal(E.arrive(routes,r,s.clockMin),'hills')
  console.log('PASS Broken Hills discovered on foot without a scout encounter')
}
