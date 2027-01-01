// The installed chart has two trades for trail advice. Neither trade
// grants a perk or changes a notice that has already been reserved.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {matches,apply} from './ledger.mjs'
import {consequences} from './frontier/stops.mjs'
import {book,quote} from './frontier/roads.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {registerTraffic} from './frontier/range.mjs'

const kit=name=>JSON.parse(readFileSync(process.argv[2]+'/'+name+'.json'))
const root=kit('charter-'+kit('catalog').charterHash),routes=root.routes
registerTraffic(routes)
const deals=Object.values(root.dialogues).flatMap(d=>Object.values(d.nodes))
  .flatMap(n=>n.choices||[]).filter(o=>o.apply?.set?.['trail-advice']&&o.apply.bag?.meatJerky===-1)
assert.equal(deals.length,2)
for(const {when,apply:exchange} of deals){
  const r=newRoad(227408),state={story:{act1Outcome:'scandal'},bag:{},caps:100,clockMin:510,hands:[null,null],perks:[]}
  docket(r,state)
  const app={active:{road:r},checkpoint(){}}
  const visit={flags:{},standing:{},tokens:{},rewards:{}}
  const api={state,item:k=>k,warn(){},note(){}}
  const session={visit,api,root,applied:e=>consequences(app,session,e)}
  const rate=()=>quote(routes,r,state,'gecko').risk
  const before=rate()
  assert(!matches(session,when))
  assert(!apply(session,exchange))
  assert.equal(rate(),before)
  state.bag.meatJerky=2
  assert(matches(session,when))
  assert(apply(session,exchange))
  assert.equal(rate(),before-15)
  assert(!apply(session,exchange))
  assert.equal(state.bag.meatJerky,1)
  const t=book(routes,r,state,'gecko','foot')
  assert.equal(t.risk,before-15)
  assert(!r.events.scout)
  assert.deepEqual(state.perks,[])
  assert.equal(state.caps,100)
  console.log('PASS',exchange.once,before,t.risk,'one ration, one discount, no perk or repeat')
}
