import assert from 'node:assert/strict'
import {inspect,screens} from './crosschecks.mjs'
import * as W from './world.mjs'
import {crossesOpening} from './spatial.mjs'

const {scenes}=inspect(process.argv[2])
const perTown={stone:9,leaf:8,screen:4,low:4}
const cells=new Set(),samples={},collect=[]
// Pick battle lines at occupied hex scale on actual ground, not the
// centre point of a wall. Each sample uses a different physical fixture.
for(const {region,id,scene:s} of scenes()){
  const quota=samples[region]??={stone:[],leaf:[],screen:[],low:[]}
  const busy=W.occupancy(s,s.map.actors)
  if(id==='minutes'){
    // A roof cutaway alone can create a false view. The person at the
    // card table must really see the works, without gaining a second door.
    const tank=s.map.objects.find(o=>o.id==='stack-0')
    const chairs=s.cells.filter(c=>!busy.has(c)&&s.roofCells.get(W.address(s.map,c))==='union-roof1')
    const reachable=W.paths(s.start,{occupied:busy}).cost
    const view=chairs.filter(c=>reachable.has(c)&&
      !s.trace(c,tank,'sight',tank.id)&&!s.trace(tank,c,'sight',tank.id))
    assert(view.length>=2,'No view from the card room')
    const glass=view.filter(c=>s.trace(c,tank,'move',tank.id)?.id==='union-right-2')
    assert(glass.some(c=>s.trace(c,tank,'cover',tank.id)?.id==='union-right-2'))
    console.log('PASS card room through glazed return, no passage',glass.length,'of',chairs.length)
  }
  const site=new Set()
  for(const e of s.groundObjects){
    const w=e.p.layer==='walls',d=e.o.door
    const kind=d?.open?'leaf':w&&e.flags.shot&&e.flags.sight?'stone':
      e.flags.cover&&!e.flags.shot&&!e.flags.sight?w?'screen':'low':null
    if(!kind||site.has(kind)||quota[kind].length>=perTown[kind])continue
    const x=e.o.x+(e.dx||0)/2,y=e.o.y+(e.dy||0)/2
    const around=s.cells.filter(c=>!busy.has(c)&&Math.hypot(c.x-x,(c.y-y)*1.45)<245)
    pairs:for(const a of around)for(const b of around){
      if(a===b||Math.hypot(a.x-b.x,(a.y-b.y)*1.45)<115)continue
      const name=id+':'+[a,b].map(c=>c.col+','+c.row).sort().join('-')
      if(cells.has(name))continue
      if(kind==='leaf'){
        if(!crossesOpening(e,a,b)||s.trace(a,b,'move')||s.trace(a,b,'shot'))continue
      }else if(kind==='stone'){
        if(s.trace(a,b,'shot')?.id!==e.o.id||s.trace(b,a,'shot')?.id!==e.o.id)continue
      }else if(s.trace(a,b,'cover')?.id!==e.o.id||s.trace(a,b,'shot')||s.trace(a,b,'sight'))continue
      cells.add(name)
      site.add(kind)
      const pair={id,kind,feature:e.o.id,proto:e.p.id}
      quota[kind].push(pair)
      collect.push({s,a,b,pair})
      break pairs
    }
  }
}

for(const [region,counts] of Object.entries(samples)){
  for(const [kind,n] of Object.entries(perTown))assert.equal(counts[kind].length,n,region+' '+kind)
}
let reads=0,refused=0
for(const {s,a,b,pair} of collect){
  const {kind,feature}=pair
  const verify=(sc,closed=false)=>{
    for(const [from,to] of [[a,b],[b,a]]){
      for(const k of ['shot','move','sight','damage','cover']){
        const oracle=screens(sc.layers[k],from,to),hit=sc.trace(from,to,k)
        assert.equal(!!hit,!!oracle.length,pair.id+'/'+feature+' '+k)
        if(hit){
          assert(oracle.some(f=>f.id===hit.id)&&hit.t>=0&&hit.t<=1)
          const f=hit.t-1e-5
          if(f>0)assert.equal(screens(oracle,from,{
            x:from.x+f*(to.x-from.x),y:from.y+f*(to.y-from.y)
          }).length,0,'A nearer obstruction was missed')
          if(k==='cover'){
            const levels=new Map()
            for(const f of oracle)levels.set(f.id,Math.max(f.flags.cover,levels.get(f.id)||0))
            const t=[...levels.values()].reduce((x,y)=>x*(1-y),1)
            assert(Math.abs(hit.opacity-(1-t))<1e-6)
          }
        }
        reads++
      }
      if(kind==='stone'||closed){
        assert.equal(sc.trace(from,to,'shot')?.id,feature)
        // A desk before the wall can stop feet sooner than a bullet.
        for(const k of ['move','damage']){
          assert(sc.trace(from,to,k))
          assert(screens(sc.layers[k],from,to).some(f=>f.id===feature),feature+' '+k)
        }
        refused++
      }else{
        assert(!sc.trace(from,to,'shot'))
        if(kind!=='leaf'){
          const c=sc.trace(from,to,'cover')
          assert(c.opacity>0&&c.opacity<1)
        }
      }
    }
  }
  verify(s)
  if(kind==='leaf'){
    const shut=W.changeDoor(s,feature,false)
    verify(shut,true)
    verify(W.changeDoor(shut,feature,true))
  }
}
assert.equal(cells.size,100)
console.log('PASS reciprocal shot, physical layers, partial cover and live door states',{
  perTown,towns:Object.keys(samples),streets:new Set(collect.map(x=>x.pair.id)).size,lines:cells.size,reads,refused})
