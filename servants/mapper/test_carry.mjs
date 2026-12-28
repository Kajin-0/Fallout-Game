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

import {encounters,markVisit} from './frontier/charter/secondhand.mjs'
import {apply} from './ledger.mjs'
import {validFlags} from './content.mjs'
export function auditReturns(root){
  assert.equal(new Set(encounters.map(row=>row.id)).size,30)
  const locations=new Set()
  let count=0
  for(const row of encounters){
    const m=root.maps.find(m=>m.id===row.map),a=m.actors.find(k=>k.id===row.id)
    locations.add(m.site)
    const x=clerk(root,{maxHP:60,bag:{meatJerky:2,mutatedFruit:3}})
    x.at(m.site,m.id)
    const d=root.dialogues[a.dialogue],s=x.session
    const key=entry(s,d)
    const line=d.charter&&s.charterLine(a.dialogue,key,a)||response(s,d,key)
    const get=()=>s.sideLine(a,line,null,false)?.choices.find(c=>c.next==='errand')
    const {v,f}=x
    const place=v.regions[m.id]={visits:1}
    f[row.need]=row.equals??true
    markVisit(x)
    assert(!get())
    v.seen[a.id]=92
    assert(!get())
    // Unloading/reloading in place is not a new visit.
    f[row.stamp]=JSON.parse(JSON.stringify(f))[row.stamp]
    markVisit(x)
    assert(!get())
    ++place.visits
    assert(get(),row.id)
    v.deaths[row.id]=true
    assert(!get())
    delete v.deaths[row.id]
    if(row.equals){
      f[row.need]='dace'
      assert(!get())
      f[row.need]=row.equals
    }
    const dialog=s.sideLine(a,null,'errand',false)
    assert.equal(dialog.text,row.scene)
    assert(!dialog.choices[1].apply)
    const effect=dialog.choices[0].apply
    assert(apply(s,effect))
    assert(!get())
    assert.equal(s.sideLine(a,null,'errand-paid',false).text,row.answer)
    assert.throws(()=>apply(s,effect),/settled/)
    assert(v.rewards[row.flag]&&f[row.flag]&&validFlags(f))
    count++
  }
  console.log('PASS returns ·',count,'local responses in',locations.size,'regions, no first visit, reload, death or second award')
}

import {terms} from './frontier/charter/terms.mjs'
import {tradingHours} from './rotations.mjs'
export function auditDeals(root){
  assert.equal(new Set(terms.map(t=>t.id)).size,30)
  let bribes=0,tries=0
  for(const t of terms){
    const m=root.maps.find(q=>q.actors.some(a=>a.id===t.id))
    assert(m,t.id)
    const a=m.actors.find(a=>a.id===t.id)
    assert(a.shop.bag[t.item],t.id)
    if(t.bribe)bribes++
    for(const how of ['offer','ask',t.bribe?'tip':'labor']){
      const x=clerk(root,{merchants:{},stats:{intelligence:how==='offer'?7:1},skills:{barter:1,speech:1}})
      const {s,v,session,api}=x
      const live={dead:false}
      api.actor=()=>live
      let conscience=0
      api.karma=n=>conscience+=n
      const shop=s.merchants['stall-'+a.id]=structuredClone(a.shop)
      x.at(m.site||'wells',m.id)
      for(let i=0;i<24&&tradingHours(a,s.clockMin,session);i++)api.time(60)
      const line=root.dialogues[a.dialogue],start=entry(session,line)
      const base=line.charter&&session.charterLine(a.dialogue,start,a)||response(session,line,start)
      const first=shut=>session.sideLine(a,base,null,shut)?.choices.some(c=>c.next==='deal')
      const counter=()=>session.sideLine(a,null,'deal',false)
      assert(!first())
      v.seen[a.id]=1
      assert(!first(true))
      session.opinion=()=>-2
      assert(!first())
      session.opinion=()=>0
      assert(first(),a.id+' · '+base.choices.map(c=>c.label))
      assert.equal(counter().choices.length,3)
      s.skills.barter=how==='offer'?100:2
      const choices=counter().choices
      const ch=choices[how==='ask'?1:0]
      if(how==='offer'){
        assert.equal(choices.length,4)
        assert(ch.label.includes(t.offer))
      }
      const cost=how==='ask'?t.ask:t.net+(how==='tip'?t.bribe:0)
      assert(ch.label.includes('$'+cost),ch.label)
      s.caps=cost-1
      const amount=shop.bag[t.item],till=shop.caps,stamp=s.clockMin
      assert.throws(ch.exchange,/need/)
      s.caps++
      shop.bag[t.item]=0
      assert(!ch.exchange())
      shop.bag[t.item]=amount
      v.deaths[a.id]=true
      assert(!first()&&!ch.exchange())
      delete v.deaths[a.id]
      live.hostile=true
      assert(!ch.exchange())
      live.hostile=false
      assert(ch.exchange())
      assert.equal(s.caps,0)
      assert.equal(shop.caps,till+cost)
      assert.equal(v.flags[t.key],how)
      assert.equal(s.bag[t.item],1)
      assert.equal(shop.bag[t.item]||0,amount-1)
      assert.equal(s.clockMin-stamp,how==='labor'?t.minutes:1)
      assert.equal(conscience,how==='tip'?-1:0)
      assert(session.sideLine(a,null,ch.next,false).text.includes(t.receipt))
      assert(!first()&&!counter()&&!ch.exchange())
      tries++
    }
  }
  console.log('PASS',terms.length,'second conversations,',bribes,'bribes,',tries,'distinct paid deals and checks for refusal, prior charges and stock')
}
