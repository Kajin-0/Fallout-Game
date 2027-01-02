import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {defaults,stops} from '../../../mapper/survey/furniture.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {noise,palette} from '../../../mapper/environment/soil.mjs'
import {leg} from '../../gen01/settlement/native.mjs'

// The motor's repeated contact row occurs in two NCR maps and on the
// tanker. Adjacent wall stops differ. The isolated rope well uses its
// five surrounding stops in GECKSETL. The offsets are native world units.
const fixtures={
  engine:{art:'PUMPNEC',proto:'sv-s914-904',sites:['ncr1','ncr3','sftanker'],
    offsets:[[-210,-32],[-168,0],[-84,0],[84,0],[126,-32]],pivot:[-84,0]},
  well:{art:'WELL2',proto:'sv-s460-450',sites:['gecksetl'],
    offsets:[[-126,-32],[-168,0],[-126,32],[-42,-32],[-42,32]],pivot:[-126,32]}
}
function registered(batch,reg,f){
  assert(reg.get(f.proto)?.label===f.art,'Unsupported utility')
  return f.sites.map(site=>{
    const m=batch.site(site),pins=new Set(m.survey.pins.map(String))
    const source=m.objects.find(o=>o.proto===f.proto&&o.solid&&o.sight&&!o.lamp&&
      f.offsets.every(([x,y])=>pins.has(String(pair(W.hexAt(m,{x:o.x+x,y:o.y+y}))))))
    assert(source,'Missing contact row '+f.art+' '+site)
    return {site,part:source.id}
  })
}
const block=(u,v)=>[-1,0,1].flatMap(i=>[-1,0,1].map(j=>[u+i,v+j]))
export function utility(frame,reg,batch,lot,type,era){
  const {m,nodes,rng}=frame,f=fixtures[type]
  const source=registered(batch,reg,f)
  const seed=rng.get('history/'+type)
  const [x,y]=lot.lane
  const other=frame.poleFaces.flatMap(g=>[g.exterior,...g.joins.map(e=>e.mouth)])
  const protectedPoints=other.concat(Object.values(frame.edges).flatMap(e=>[...e.grid,...e.seats,e.landing]),
    m.objects.filter(o=>o.id.startsWith('utility-')).map(o=>pair(W.hexAt(m,o)))).map(h=>W.hex(m,...h))
  const queue=[]
  // Depend only on reserved easements and future doors. A restored utility
  // must not slide to a different foundation when a new tenant checks in.
  for(const g of nodes.values()){
    const {u,v}=g
    if(g.edge<4||g.keep||g.pavement||g.lot||g.contaminated||g.exclude)continue
    const squares=block(u,v)
    if(squares.some(t=>{
      const a=nodes.get(String(t))
      return !a||a.lot||a.lane||a.pavement||a.keep||a.contaminated||a.exclude
    }))continue
    const anchor=pin(m,[u,v]),c=W.hex(m,...anchor)
    if(protectedPoints.some(h=>W.hexDistance(h,c)<7))continue
    const near=type==='well'?lot.origin:lot.rect.slice(2)
    const score=Math.hypot(u-x,v-y)+.56*Math.hypot(u-near[0],v-near[1])+noise(seed,u,v,6)
    queue.push({c,anchor,squares,score})
  }
  const chosen=queue.sort((a,b)=>a.score-b.score).find(({squares,c})=>{
    if(!frame.stock)return true
    const taken=new Set(squares.map(p=>nodes.get(String(p))))
    if(type==='engine'&&era.order)taken.add(nodes.get(W.address(m,{x:c.x+126,y:c.y+96})))
    return frame.stock.admits(taken)
  })
  assert(chosen,'No serviced foundation near '+lot.id)
  const {c,anchor,squares}=chosen,id='works-'+type
  const active=type==='well'?era.order>=2:era.power
  const present=type==='engine'||active
  const pad=palette(reg)
  for(const k of squares){
    const g=nodes.get(String(k))
    g.keep=true
    if(present){
      const worn=era.order>0&&noise(seed,...k,14)<.48
      m.terrain[k]=pad('cmt'+(worn?5+(g.u+g.v)%3:1+(g.u&1)+2*(g.v&1))+'000')
    }
  }
  if(!present)return null
  const label=type==='well'?'Community well':'Transfer pump'
  const note=type==='well'?'The bucket comes up full. A clear, cold mouthful.':
    active?'The old motor rattles against its mounts.':'The drive belt is gone. The motor is cold.'
  const o={id,x:c.x,y:c.y,proto:f.proto,solid:true,sight:true,label,
    fitting:defaults(f.proto,structuredClone(f.offsets),[...f.pivot]),
    action:{verb:type==='well'?'Drink':'Check',apply:{note}}}
  // GECKSETL 93640 has a zero-neighbor hex in the centre of its rim.
  // Sign that hole as part of the local fitting in a new draft only.
  if(type==='well'){
    const hole=W.hexAt(m,{x:o.x-84,y:o.y})
    const ring=new Set([anchor,...stops(o)].map(String))
    assert(W.neighbors(m,hole).every(h=>ring.has(String(pair(h)))),'Open rim')
    o.fitting.base.stops.push([-84,0])
    o.fitting.base.faces=[[42,32],[84,0]]
  }else o.fitting.base.faces=[[42,32],[-42,32]]
  m.objects.push(o)
  if(type==='engine'&&era.order){
    // A cracked tyre remains outside the motor housing after the power
    // fails. Keep the telltale even when the connection is restored.
    const a=batch.site('city2').objects.find(t=>t.proto==='sv-s249-101'&&t.solid&&!t.sight)
    assert(a)
    m.objects.push({id:id+'-tyre',proto:a.proto,x:c.x+126,y:c.y+96,solid:true,sight:false})
  }
  return {type,id,anchor,active,source,pad:squares,choices:queue.length,parcel:lot.id}
}

export function utilities(frame,reg,batch,plan,era){
  const selection=[]
  for(const [type,id]of [['engine','caravan'],['well','house']]){
    const lot=plan.find(p=>p.id===id)
    if(!lot)continue
    const record=utility(frame,reg,batch,lot,type,era)
    if(record)selection.push(record)
  }
  return selection
}

export function verifyWorks(sc,d){
  const checks=[]
  const at=h=>sc.byHex.get(String(h))
  const avoid=new Set(sc.map.exits.flatMap(e=>e.cells||[]).map(at))
  for(const f of d.utility){
    const o=sc.ids.get(f.id)?.o,side=o&&W.approach(sc,o,sc.start,avoid)
    assert(o&&side&&[f.anchor,...stops(o)].every(h=>!at(h)),'Lost utility or contact '+f.id)
    const face=pair(side),go=leg(sc,sc.map.spawn,face,avoid)
    const workers=[]
    if(f.type==='well'){
      for(const u of d.units)for(const v of u.visits){
        const bed=sc.ids.get(v.id)
        if(!bed.p.label.startsWith('BED'))continue
        const porch=u.links[0].exterior
        const approach=leg(sc,porch,face,avoid)
        assert(sc.roofCells.get(W.address(sc.map,at(v.work)))===u.id,'Exposed bed')
        workers.push({id:v.id,room:v.role,lot:u.lot,entrance:porch,steps:approach.length-1})
      }
      assert(workers.length,'Missing viable sleeping area')
    }
    checks.push({id:f.id,face,steps:go.length-1,back:leg(sc,face,sc.map.spawn,avoid).length-1,workers})
  }
  return checks
}
