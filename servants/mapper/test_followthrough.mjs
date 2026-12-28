import assert from 'node:assert/strict'
import {results,supply,verifyShifts} from './frontier/charter/later.mjs'
import {entry,apply} from './ledger.mjs'
import {clerk} from './charter_driver.mjs'
import {page} from './project.mjs'
import {validFlags} from './content.mjs'
import {terms} from './frontier/charter/terms.mjs'
import {tradingHours} from './rotations.mjs'

export function auditShifts(root){
  const all=[...results,...supply]
  assert.equal(new Set(all.map(t=>t.id)).size,40)
  for(const t of all){
    const {id,seller,hours,room,delta,item}=t
    const m=room?page(root,room):root.maps.find(a=>a.actors.some(t=>t.id===seller))
    const here=m.id,stage='later-'+id,due='due-'+id
    const x=clerk(root,{merchants:{},caps:400,maxHP:90})
    const {api,session,s,v,f}=x
    const a=m.actors.find(t=>t.id===seller),d=root.dialogues[t.id]
    let stock,before,after
    x.at(m.site||'wells',here)
    // Test a late customer as well as ordinary road days.
    if(hours%3===0)api.time(113000)
    if(!seller){
      const choice=d.nodes.start.choices[0]
      assert(apply(session,choice.apply))
      assert.equal(entry(session,d),'done')
      assert(m.objects.find(o=>o.effectFlag===stage))
    }else{
      assert(a.shop.bag[item]>0)
      const term=terms.find(b=>b.id===seller)
      assert(term)
      for(let j=0;j<24&&tradingHours(a,s.clockMin,session);j++)api.time(60)
      stock=s.merchants['stall-'+seller]=structuredClone(a.shop)
      api.actor=()=>({id:seller})
      api.present=()=>[api.actor()]
      api.karma=()=>{}
      v.seen[seller]=2
      const option=session.sideLine(a,null,'deal',false).choices.find(k=>k.label.startsWith(term.work))
      assert(option.exchange(),seller)
      before=stock.bag[item]||0
      after=Math.max(0,before+delta)
    }
    const now=s.clockMin
    assert.equal(Number(f[due]),now+hours*60)
    assert(!f[stage])
    api.time(hours*60-1)
    session.shift()
    assert(!f[stage])
    assert.throws(()=>verifyShifts({...v,flags:{...f,[stage]:true}},s.clockMin))
    x.at('den',here==='den'?'brand':'den')
    api.time(1)
    session.shift()
    assert(!f[stage])
    if(seller){
      v.deaths[seller]=true
      x.at(m.site||'wells',here)
      assert(!f[stage]&&(stock.bag[item]||0)===before)
      delete v.deaths[seller]
    }
    x.at(m.site||'wells',here)
    assert(f[stage])
    assert(validFlags(f))
    verifyShifts(structuredClone(v),s.clockMin)
    assert.throws(()=>verifyShifts({...v,flags:{...f,[due]:'bad'}},s.clockMin))
    assert.throws(()=>verifyShifts({...v,rewards:{}},s.clockMin))
    assert(!Object.keys(v.tokens).length)
    if(seller){
      assert.equal(stock.bag[item]||0,after)
      assert.equal(f[stage],before+delta<0?'dry':true)
      api.time(1440)
      x.at(m.site||'wells',here)
      assert.equal(stock.bag[item]||0,after)
    }else{
      assert.equal(entry(session,d),'later')
      assert.equal(d.nodes.later.text,t.text)
    }
  }
  console.log('PASS 20 room changes and 20 stall consequences, last minute, off map, deaths, late days, repetition, missing labor and premature records.')
}
