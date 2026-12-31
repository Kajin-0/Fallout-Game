import assert from 'node:assert/strict'
import {inspect,screens} from './crosschecks.mjs'
import * as W from './world.mjs'
import {mix} from './frontier/author.mjs'

const {scenes}=inspect(process.argv[2])
const next=mix(227405),regions={}
let steps=0,gate=0,detours=0,occupied=0,blocked=0
for(const {region,id,scene:s} of scenes()){
  const {map:m,cells,start}=s
  const draw=()=>cells[Math.floor(next()*cells.length)]
  assert(start,id)
  const entries=[start,...m.exits.map(e=>s.at(W.hex(m,...e.cell)))]
  for(const c of entries){
    assert(c&&cells.includes(c)&&!screens(s.solids,c,c).length,id+' landing')
    gate++
  }
  const cases=new Set(),used=new Set()
  const pos=c=>c.col+','+c.row
  // Retain all 510 trials. Exercise the surviving Courtyard twice as heavily.
  const trials=id==="outer-court"?20:10
  for(let i=0;i<350&&cases.size<trials;i++){
    const from=entries[cases.size]||draw(),to=draw()
    const key=[pos(from),pos(to)].sort().join(';')
    if(cases.has(key)||used.has(to)||Math.hypot(from.x-to.x,from.y-to.y)<375)continue
    const hits=screens(s.solids,from,to)
    if(!hits.length&&i<200)continue
    const p=W.route(from,to),q=W.route(to,from)
    assert(p?.length&&p.at(-1)===to&&p.length===q.length&&q.at(-1)===from,id+' '+key)
    for(const [a,b] of [[from,to],[to,from]])assert.equal(!!s.trace(a,b,'move'),!!hits.length,id+' '+key)
    if(hits.length)detours++
    const mid=p[Math.floor(p.length/2)]
    const reservation=W.occupancy(s,[{...mid,nextCell:p[Math.floor(p.length/2)-1]}])
    const held=W.occupancy(s,[{...p.at(-2),nextCell:to}])
    assert.equal(W.route(from,to,{occupied:held}),null,id+' occupied destination')
    const around=W.route(from,to,{occupied:reservation})
    if(around){
      assert(around.length>=p.length&&!around.some(c=>reservation.has(c)))
      occupied++
    }else blocked++
    for(const [a,path] of [[from,p],[to,q],[from,around||[]]]){
      let prev=a
      for(const c of path){
        assert(W.neighbors(m,prev).some(x=>x.x===c.x&&x.y===c.y))
        assert(!screens(s.solids,prev,c).length,id+' wall cut '+pos(prev)+' to '+pos(c))
        assert(!s.trace(prev,c,'move'))
        steps++
        prev=c
      }
    }
    cases.add(key);used.add(to)
  }
  assert.equal(cases.size,trials,id)
  regions[region]=(regions[region]||0)+cases.size
}
assert(detours>=475&&occupied>100&&occupied+blocked===510,JSON.stringify({detours,occupied,blocked}))
console.log('PASS routes on 50 streets, reverse travel and reserved pairs',{regions,steps,gate,detours,occupied,blocked})
