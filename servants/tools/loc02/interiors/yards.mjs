import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {noise} from '../../../mapper/environment/soil.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {allot} from './pen.mjs'

const stock={
  parts:['denbus2','sv-s42-221'],water:['denres1','sv-s399-397'],goods:['desrt11','sv-s41-220'],
  fuel:['geckjunk','sv-s561-551'],case:['coast11','sv-s403-401'],wash:['denres1','sv-s272-326'],
  caddy:['depolv1','sv-i156-367'],scraps:['city2','sv-s259-314-g'],paper:['denbus1','sv-s256-311-g'],
  spillage:['argarden','sv-s258-313-g'],scrap:['city2','sv-s162-273']
}
export function cargo(batch,kind,c,id){
  const [donor,proto]=stock[kind]
  const src=batch.site(donor).objects.find(o=>o.proto===proto&&!o.lamp&&!o.action)
  assert(src&&typeof src.solid==='boolean'&&typeof src.sight==='boolean','Missing cargo '+kind)
  return {id,x:c.x,y:c.y,proto,solid:src.solid,sight:src.sight}
}

// Separate fixed pads from the condition-dependent pieces that use them.
// The six controls may change goods, signs or fixtures but cannot move
// door mouths, service routes, intended town topology or the gate.
export function yards(frame,reg,batch,checks,spec,brief,tokens,plan){
  const {m,nodes,plots,rng}=frame
  const c=spec.conditions
  const pens=[]
  for(const p of plots)if(brief.pens?.includes(p.id))pens.push(allot(frame,reg,batch,p,c.security,tokens))
  for(const y of pens){
    const [u,v]=y.origin
    const trough=pin(m,[u+1,v])
    const gate=checks.find(o=>o.id===y.lot)
    const service=gate.service||gate.exterior
    const basin=cargo(batch,'wash',W.hex(m,...trough),y.id+'-water')
    Object.assign(basin,{label:'Salvaged wash tub',examine:c.scarcity==='empty'?'The trough is dry.':'Water stains ring the rim.'})
    m.objects.push(basin)
    Object.assign(y,{service,trough:basin.id})
  }
  const sc=W.compilePlay(m,reg)
  const reserved=[m.spawn,...checks.flatMap(a=>[a.exterior,a.service]),
    ...Object.values(frame.edges).flatMap(p=>[p.cell,p.landing,...p.grid,...p.seats]),
    ...plots.flatMap(a=>[pin(m,a.apron),pin(m,a.yard)]),...pens.map(a=>a.apron)]
    .filter(Boolean).map(h=>W.hex(m,...h))
  const allocated=[],records=[],skipped=[]
  const free=sc.cells.filter(h=>{
    const g=nodes.get(W.address(m,h))
    return g&&g.edge>=3&&!g.keep&&!g.pavement&&!g.lot&&h.near.length>=5&&
      reserved.every(q=>W.hexDistance(q,h)>=3)
  })
  const near=(h,to)=>W.hexDistance(h,to)
  for(const p of plots){
    const policy=plan?.find(v=>v.id===p.id)?.conditions||spec.conditions
    const delivery=brief.orders?.find(o=>o.op==='parcel'&&o.map===m.id&&o.lot===p.id)
    const c=delivery?{...policy,scarcity:delivery.supply}:policy
    const point=h=>W.hex(m,...pin(m,h))
    const indoor=p.form.type
    const target=point(p.service||p.yard)
    const seed=rng.get('loading/'+p.id)
    const technical=['garage','workshop','mine-head'].includes(indoor)
    const housing=['shack','home','tenement'].includes(indoor)
    const supply=housing?'wash':technical?'parts':indoor==='saloon'?'water':'goods'
    const pad=free.filter(h=>near(h,target)<=13)
    const seen=new Map()
    function offer(slot,kind,enabled,why){
      const reuse=slot<3?seen.get('load'):seen.get('waste')
      const weight=h=>near(h,reuse||target)+noise(seed,h.col,h.row,37+slot)*2.9
      const h=pad.filter(h=>allocated.every(a=>near(a,h)>=(slot===4?1:2))&&(!reuse||near(h,reuse)<=4))
        .sort((a,b)=>weight(a)-weight(b))[0]
      if(!h){if(enabled)skipped.push({lot:p.id,kind,why:'insufficient clear service side'});return}
      const key=W.address(m,h),id=p.id+'-yard-'+slot
      const item={id,lot:p.id,kind,hex:pair(h),square:key,why,active:enabled}
      if(enabled){
        const o=cargo(batch,kind,h,id)
        m.objects.push(o);item.art=reg.get(o.proto).label
      }
      records.push(item);allocated.push(h)
      if(!reuse)seen.set(slot<3?'load':'waste',h)
      const g=nodes.get(key)
      for(let du=-1;du<=1;du++)for(let dv=-1;dv<=1;dv++){
        const other=nodes.get([g.u+du,g.v+dv].join())
        if(other)other.keep=true
      }
    }
    const working=c.occupancy!=='abandoned'
    offer(0,supply,working&&c.scarcity!=='empty','stock for '+indoor)
    offer(1,technical?'fuel':'case',c.occupancy==='occupied'&&c.scarcity==='plentiful','second consignment')
    offer(2,'caddy',c.security==='fortified'&&!housing,'watched supplies')
    offer(3,technical?'scrap':'paper',c.maintenance==='derelict'||!working,'uncollected refuse')
    offer(4,technical?'scraps':'spillage',c.maintenance!=='kept'||!working,'loading scatter')
  }
  return {pens,records,skipped}
}
