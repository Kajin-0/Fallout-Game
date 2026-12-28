import assert from 'node:assert/strict'
import {entry} from './ledger.mjs'
import {response} from './frontier/modoc/response.mjs'
import {clerk} from './charter_driver.mjs'
import {consignments} from './frontier/charter/cargo.mjs'

export function auditTrade(root){
  // Move actual shop stocks, not a duplicate purse attached to a quest.
  assert.equal(new Set(consignments.map(b=>b.key)).size,12)
  for(const bill of consignments){
    const {item,cost,price,key,from,to}=bill
    const {s,v,at,api,session}=clerk(root,{merchants:{}})
    const accounts=s.merchants
    let living={}
    api.actor=()=>living
    const arrive=id=>{
      const map=root.maps.find(m=>m.actors.some(a=>a.id===id)),a=map.actors.find(a=>a.id===id)
      at(map.site,map.id)
      const d=root.dialogues[a.dialogue],node=entry(session,d)
      const first=d.charter&&session.charterLine(a.dialogue,node,a)||response(session,d,node)
      const shop=accounts['stall-'+id]??=structuredClone(a.shop)
      assert(!session.sideLine(a,first,null,'Closed'))
      const offer=()=>session.sideLine(a,first,null,false)
      const quote=()=>session.sideLine(a,null,'haul',false)
      return {a,shop,offer,quote,map}
    }
    const here=arrive(from)
    assert(here.offer().choices.some(c=>c.next==='haul'),key)
    const quote=here.quote()
    const take=quote.choices.find(c=>c.exchange).exchange
    const q=here.shop.bag[item]
    s.caps=cost-1
    assert.throws(take,/need/)
    assert.equal(here.shop.bag[item],q)
    s.caps=cost
    living.hostile=true
    assert(!take())
    living={}
    assert(take())
    assert(!take())
    assert.equal(s.bag[item],1)
    assert.equal(s.caps,0)
    assert.equal(v.flags[key],'carried')
    assert.equal(here.shop.bag[item]||0,q-1)
    assert(!here.quote().choices.some(c=>c.exchange))
    const there=arrive(to)
    assert.notEqual(there.map.site,here.map.site)
    assert(there.offer().choices.some(c=>c.next==='haul'))
    const deliver=there.quote().choices[0].exchange
    assert(!take())
    delete s.bag[item]
    assert.throws(deliver,/Missing/)
    s.bag[item]=1
    s.hands[0]=item
    assert.throws(deliver,/Put away/)
    s.hands[0]=null
    assert(there.shop.caps>=price)
    const cash=there.shop.caps
    there.shop.caps=price-1
    assert.throws(deliver,/till/)
    there.shop.caps=cash
    v.deaths[to]=true
    assert(!deliver())
    delete v.deaths[to]
    assert(deliver())
    assert(!deliver())
    assert.equal(v.flags[key],'paid')
    assert(v.flags['unload-'+key])
    assert.equal(s.caps,price)
    assert(!s.bag[item])
    assert.equal(there.shop.bag[item],(there.a.shop.bag[item]||0)+1)
    assert.equal(s.caps+here.shop.caps+there.shop.caps,cost+here.a.shop.caps+there.a.shop.caps)
    assert(!arrive(from).offer())
  }
  console.log('PASS trade · 12 shipping lanes, 24 shop counter transfers, refusals and conservation')
}
