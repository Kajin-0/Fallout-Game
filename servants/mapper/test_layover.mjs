import assert from 'node:assert/strict'
import {load,fixture} from './civic_driver.mjs'
import {countHands,roadFacts,consequences} from './frontier/stops.mjs'
import {quote,book,inspect} from './frontier/roads.mjs'
import {preflight,matches} from './ledger.mjs'
import * as W from './world.mjs'

const {root,reg}=load()
const {routes}=root
const hands=['lead','pair','third'].map(n=>'trail-wheel-'+n)
for(const fate of ['pick','run','cancel','bound','left'])for(let dead=0;dead<8;dead++){
  const f=fixture(root,{here:'trail-wheel',dead:hands.filter((id,i)=>dead&(1<<i)),skill:9})
  const {r,v,s,api,session}=f
  v.flags['stop-wheel']=fate
  const gone=fate==='left'||fate==='bound'
  api.actor(hands[2]).hp=8
  countHands(r,session,s.clockMin)
  hands.forEach((id,i)=>assert.equal(r.events['hand-'+i],dead&(1<<i)?'dead':gone?fate:'free'))
  assert.equal(!!r.events['aid-city'],!gone&&(dead&3)!==3)
  f.move('works')
  roadFacts({active:{road:r}},session)
  const helper=api.actor('dw-patch'),arrived=!gone&&!(dead&4)
  assert.equal(matches(session,helper.when),arrived)
  if(!arrived)continue
  assert.equal(helper.hp,8)
  helper.hp=5;roadFacts({active:{road:r}},session)
  assert.equal(helper.hp,5)
  assert(!f.offered('controls','Patch','ask'))
  f.select('pump-hand','hand with the seal')
  v.tokens.seal=1
  Object.assign(v.flags,{town:true,split:true})
  assert.equal(f.select('controls','Fit the graphite','Give the filter'),'stuck')
  assert.equal(s.caps,17)
  v.deaths['dw-patch']=true
  assert(!f.offered('controls','Patch','ask'))
  delete v.deaths['dw-patch']
  assert.equal(f.select('controls','Fit the graphite','Patch'),'on')
  assert(v.flags['dark-ward']&&v.flags['settled'])
  assert.equal(v.journal.taste.ending,'filter')
  assert.equal(s.caps,1)
  assert(!v.tokens.seal&&!f.offered('controls','Fit the graphite'))
}
console.log('PASS Three individual worker fates across 40 dispositions. A living volunteer carries damage, never waives the pump bill or spares the ward.')
for(const path of ['driver','Send the case']){
  const f=fixture(root,{here:'trail-axle',bag:{jacket:1},caps:6})
  const {s,v,session}=f
  const pick=root.dialogues['choice-axle'].nodes.start.choices[0]
  s.armor='jacket'
  assert.match(preflight(session,pick.apply),/Put away/)
  s.armor=null
  f.move('siding');assert(!f.offered('r-relief',path))
  f.move('trail-axle');f.select('choice-axle','Wrap the filter crate')
  assert(!s.bag.jacket)
  consequences({active:{road:f.r},checkpoint(){}},session,pick.apply)
  assert(f.r.events['relief-pledge']&&!f.r.events.artie)
  f.move('siding')
  const m=session.map,g=W.compile(m,reg)
  assert(W.approach(g,m.objects.find(o=>o.id==='wraps'),g.start,W.occupancy(g,m.actors)))
  f.select('r-relief',path)
  f.move('platform');f.move('siding')
  assert(!f.offered('r-relief',path))
  assert.equal(s.caps,path==='driver'?0:6)
  assert.equal(s.bag.antidote||0,path==='driver'?1:0)
  assert.equal(!!v.flags['aid-redding'],path!=='driver')
}
console.log('PASS Jacket stays on wearer until put away. Redding siding charges the driver rate or sends the single crate to camp.')
{
  const f=fixture(root,{here:'trail-survey'})
  f.select('choice-survey','two miles')
  f.move('platform');f.select('r-post','boundary crew')
  assert(f.v.flags['aid-redding']&&!f.offered('r-post','boundary crew'))
  const {r,s}=f
  r.at='city'
  const ordinary=quote(routes,r,s,'gecko')
  const help=quote(routes,r,s,'gecko','foot',{crews:7,gecko:4})
  const angry=quote(routes,r,s,'gecko','foot',{gecko:-16,crews:-6})
  assert(help.risk<ordinary.risk&&ordinary.risk<angry.risk)
  assert.equal(quote(routes,r,s,'gecko','foot',{modoc:55}).risk,ordinary.risk)
  const slip=book(routes,r,s,'gecko','foot',()=>[],{crews:7,gecko:4})
  assert.equal(slip.risk,help.risk)
  assert.equal(help.minutes,angry.minutes)
  inspect(r,{state:s},routes)
  r.events.fitterHp=27
  assert.throws(()=>inspect(r,{state:s},routes),/crew/)
  console.log('PASS Local goodwill affects quoted risk and paid legs without changing time. Distant scores have no effect.',help.risk,ordinary.risk,angry.risk)
}
