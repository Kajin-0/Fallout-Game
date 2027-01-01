import {roadCover} from '../../../mapper/road-grids.mjs'
import {applyFitting,editedFrame} from './furniture.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as X from '../../../mapper/project.mjs'
import * as W from '../../../mapper/world.mjs'
import {matches} from '../../../mapper/ledger.mjs'
import {smooth} from '../../../mapper/environment/soil.mjs'
import {briefs,draw} from '../settlement/place.mjs'
import {leg} from '../settlement/native.mjs'
import {hash,transaction,preserve} from '../stop.mjs'
import {freeze,district,frame,paint,qualify} from './ward.mjs'

export const supply=JSON.parse(readFileSync(new URL('supply.json',import.meta.url)))
export function graph(place,seed){
  assert(Object.hasOwn(supply,place),'Unknown brief')
  const industry=supply[place],b=briefs[place],get=k=>draw(place,seed,freeze.schema+'/basin/'+k)
  assert.equal(b.resource,industry.grade)
  const banks=[-1,1].map(sign=>{
    const wet=smooth(get('aquifer'),45,49+sign*21,13,3)
    const rise=smooth(get('gradient'),45,49+sign*21,14,7)
    const grade=b.resource==='stone'?rise-.2*wet:b.resource==='loam'?wet-.4*rise:1-rise-.3*wet
    return {sign,wet,rise,grade}
  }).sort((a,b)=>b.grade-a.grade)
  // Negotiate both banks before allocation. A bend belongs to the shared
  // corridor, not to either district's lot stream.
  const roads={}
  for(const {sign,wet,rise} of banks){
    const paved=b.terrain==='road',turn=!paved&&wet<rise
    const span=paved?15:19+2*Math.floor(6*rise)
    roads[sign]={span,turn:turn?Math.floor(span*.42):0,offset:paved||turn?0:2*Math.round(4*(wet-rise)),
      inset:4+Math.floor(3*wet)}
  }
  const wards=[district(place,seed,'center',undefined,roads)]
  const links=[]
  for(const [i,id] of ['source','works'].entries()){
    const bank=banks[i],{sign,rise,wet}=bank
    const p=industry[id],older=Boolean(get('charter')&1)
    // The productive site stretches upstream. An older yard has consumed
    // part of its original easement. Keep the trunk clear at both ends.
    const rule={...p,bank,flow:i?'finish':'extract',offset:sign*(i?1:2),
      turn:rise>wet?-1:1,setback:i?Number(!older):1+Number(rise>.55),
      stagger:(older?-sign:sign)*(i?2:4)}
    wards.push(district(place,seed,id,rule,{[-sign]:roads[sign]}))
    links.push({to:id,sign,load:i?b.trade:p.exports,return:i?p.exports:industry.need,
      bond:i?0:industry.bond,minutes:1+Math.round(rise*3)})
  }
  return {schema:freeze.schema,place,seed,history:b.history,title:b.title,wards,links}
}
// Only a fresh, unmodified reservation graph can be used as a baseline.
const reservations=new WeakMap()
export function scaffold(ctx,g){
  assert.deepEqual(g,graph(g.place,g.seed),'Unrecognized program')
  const frames=g.wards.map(r=>frame(ctx,r))
  const root=X.create('gen01-'+g.place,g.title,frames[0].fixed)
  root.maps=frames.map(f=>f.fixed)
  for(const m of root.maps)m.roadGrids=1
  for(const [i,l] of g.links.entries()){
    const a=frames[0].edges[l.sign],b=frames[i+1].edges[-l.sign]
    const [out,back]=X.link(root,{map:'center',id:'to-'+l.to,cell:a.cell},
      {map:l.to,id:'to-center',cell:b.cell},{minutes:l.minutes})
    Object.assign(out,{cells:a.grid,side:a.side,frontage:a.design})
    Object.assign(back,{cells:b.grid,side:b.side,frontage:b.design})
    out.arrival=b.landing
    back.arrival=a.landing
    if(l.bond){
      out.when={caps:l.bond}
      out.denied='Freight bond requires $'+l.bond+' on hand.'
    }
  }
  const f={root,frames}
  reservations.set(f,hash([g,f]))
  return f
}
export function passage(root,from,id,caps,occupied=[]){
  const src=X.page(root,from),e=src.exits.find(e=>e.id===id)
  assert(e,'Unknown crossing')
  if(!matches({visit:{},api:{state:{caps}}},e.when))return {ok:false,reason:'bond'}
  const dest=X.landing(root,e)
  assert(dest?.dest?.to===from&&dest.dest.target===id,'Missing return')
  if(occupied.some(h=>String(h)===String(dest.cell)))return {ok:false,reason:'occupied'}
  return {ok:true,to:dest.map.id,at:dest.cell,via:dest.dest.id}
}
export function network(ctx,root,frames){
  const result=X.audit(root,ctx.reg)
  assert.deepEqual(result.errors,[])
  const matrix={},trials=[]
  for(const [i,m] of root.maps.entries()){
    const f=frames[i],sc=W.compilePlay(m,ctx.reg)
    assert.deepEqual(m.exits,f.fixed.exits,'Crossing drift')
    const busy=new Set(f.party.map(h=>sc.byHex.get(String(h))))
    assert.equal(busy.size,2*m.exits.length)
    const points=[m.spawn,f.service,...m.exits.flatMap(e=>[e.cell,X.landing(root,X.landing(root,e).dest).cell])]
    const lengths=points.map(a=>points.map(b=>leg(sc,a,b,busy).length-1))
    matrix[m.id]={points,lengths}
    // Certify the same directed apron the player uses. Leave the project
    // and collision lattice unchanged. No extra exit records on the backing.
    const used=new Set()
    for(const e of m.exits){
      const live=new Set(e.cells.map(String))
      const cover=roadCover(m,e.side,e.frontage,t=>!!m.terrain[W.address(m,t)])
      for(const t of cover.values()){
        const k=String([t.col,t.row])
        assert(!used.has(k),'Overlapping exit aprons')
        assert(!sc.byHex.has(k)||live.has(k),'Exit apron enters the walk field')
        used.add(k)
      }
      assert(cover.size>live.size,'Unbacked district exit')
      const trip=passage(root,m.id,e.id,root.hero.caps)
      assert(trip.ok)
      const back=passage(root,trip.to,trip.via,root.hero.caps)
      assert(back.ok&&back.to===m.id)
      const poor=passage(root,m.id,e.id,0)
      assert.equal(poor.ok,!e.when)
      const occupied=passage(root,m.id,e.id,root.hero.caps,[trip.at])
      assert.equal(occupied.reason,'occupied')
      const dst=root.maps.findIndex(x=>x.id===trip.to)
      const pad=Object.values(frames[dst].edges).find(p=>String(p.landing)===String(trip.at))
      assert(pad&&String(pad.cell)!==String(trip.at))
      assert(passage(root,m.id,e.id,root.hero.caps,pad.seats).ok)
      trials.push({from:m.id,id:e.id,trip,back,poor,occupied})
    }
  }
  return {matrix,trials,warnings:result.warnings}
}
export function test(ctx,f,root){
  assert.deepEqual({...root,maps:[]},{...f.root,maps:[]},'Project drift')
  assert.equal(root.maps.length,f.frames.length)
  const reports=root.maps.map((m,i)=>{
    const frame=editedFrame(ctx,f.frames[i],m),fixed=frame.fixed,strip=x=>({...x,terrain:null,objects:null,landscape:null,landscapeInput:null})
    assert.deepEqual(strip(m),strip(fixed),'District drift')
    return qualify(ctx,frame,m)
  })
  return {reports,...network(ctx,root,f.frames)}
}
function reopen(ctx,doc){
  const data=X.encode(doc,ctx.reg),root=X.decode(data,ctx.reg)
  assert.equal(hash(X.encode(root,ctx.reg)),hash(data))
  return {data,root}
}
export function generate(ctx,g,f=scaffold(ctx,g),prior=false){
  assert.equal(reservations.get(f),hash([g,f]),'Scaffold drift')
  const batches=f.frames.map((frame,i)=>paint(ctx,g.wards[i],frame,prior))
  const {data,root}=reopen(ctx,{...f.root,maps:batches.map(b=>b.map)})
  const verification=test(ctx,f,root)
  const receipt={g,sites:f.frames.map(({fixed,...site},i)=>{
    const {map,...batch}=batches[i]
    return {...batch,...site}
  }),...verification}
  return {root,data,receipt}
}
export function revise(ctx,g,previous,id,seed){
  return transaction(previous,doc=>{
    const f=scaffold(ctx,g)
    test(ctx,f,doc)
    const i=doc.maps.findIndex(m=>m.id===id)
    assert(i>=0,'Unknown district')
    const m=doc.maps[i]
    assert.equal(m.landscape?.context,'exposure-v1')
    const streams=district(g.place,seed,id,g.wards[i].program).streams
    const {map}=paint(ctx,{...g.wards[i],streams},{fixed:m})
    preserve(m,map)
    doc.maps[i]=map
    const {root}=reopen(ctx,doc)
    return {root,report:test(ctx,f,root)}
  })
}

// Returns a new document only after a full structural and travel audit.
// Undo and redo exchange the two immutable roots, including their ledger.
export function editFurniture(ctx,g,previous,ward,request,cached){
  return transaction(previous,doc=>{
    const f=cached??scaffold(ctx,g),i=doc.maps.findIndex(m=>m.id===ward)
    assert.equal(reservations.get(f),hash([g,f]),'Scaffold drift')
    assert(i>=0,'Unknown district')
    const m=doc.maps[i],frame=editedFrame(ctx,f.frames[i],m)
    assert.deepEqual(m.objects.slice(0,frame.fixed.objects.length),frame.fixed.objects,'Assembly drift')
    applyFitting(m,ctx.reg,structuredClone(frame.units),request)
    const {root}=reopen(ctx,doc)
    return {root,undo:previous,report:test(ctx,f,root)}
  })
}
