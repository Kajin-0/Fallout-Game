import * as W from '../../mapper/world.mjs'
import {emission} from '../../mapper/lighting.mjs'
import {posts,validateThrow} from '../../mapper/loc02/poles.mjs'
import {insist} from '../../mapper/location-brief.mjs'
import {pair} from '../../mapper/environment/plan.mjs'
import {noise} from '../../mapper/environment/soil.mjs'

export function poles(m,reg,f,checks){
  if(!f.w.pave)return []
  const sc=W.compilePlay(m,reg)
  const {nodes,rng,w:{center:[x,y]}}=f
  const seed=rng.get('utilities')
  const doors=checks.flatMap(c=>[c.exterior,...c.joins.map(j=>j.mouth)]).map(h=>W.hex(m,...h))
  const avoid=new Set(f.lines.flatMap(l=>l.path.map(String)))
  const edge=Object.values(f.edges).flatMap(e=>[e.landing,...e.seats,...e.grid]).map(h=>W.hex(m,...h))
  const curbs=sc.cells.filter(c=>nodes.get(W.address(m,c))?.pavement?.startsWith('curb'))
  const records=[]
  const find=(model,sign,station)=>{
    const candidates=[]
    for(const c of curbs){
      const g=nodes.get(W.address(m,c))
      const along=Math.abs(g.v-y)<=2?g.u-x:g.v-y
      if(model.curb&&g.pavement!==model.curb||sign&&Math.sign(along)!==sign||g.edge<4||
        Math.abs(along)<6||avoid.has(g.k)||g.lot)continue
      if(doors.some(d=>W.hexDistance(c,d)<5)||edge.some(p=>W.hexDistance(c,p)<3))continue
      if(records.some(r=>W.hexDistance(W.hex(m,...r.pole),c)<12))continue
      const [dx,dy]=model.offset||[0,0]
      const p=W.hexAt(m,{x:c.x+dx,y:c.y+dy})
      if(model.offset&&(!nodes.get(W.address(m,p))?.pavement?.startsWith('road')||
        !sc.byHex.has(String(pair(p)))||W.hexDistance(p,c)!==2||sc.trace(c,p,'light')))continue
      const cost=Math.abs(Math.abs(along)-station)+noise(seed,c.col,c.row,21)*2
      candidates.push({c,p,g,cost})
    }
    return candidates.sort((a,b)=>a.cost-b.cost)[0]
  }
  for(const [i,model] of posts.entries()){
    const active=!!model.offset,sign=[1,1,-1,-1][i]
    const t=find(model,sign,8+seed%4)||find(model,0,15)
    insist(t||!active,'No free powered curb for '+model.art)
    if(!t)continue
    const {c,p,g}=t
    const piece=reg.get(model.proto)
    insist(piece?.label===model.art&&piece.defaultSolid&&piece.survey,'Unexpected lamp support.')
    const o={id:'utility-'+model.art.toLowerCase(),proto:model.proto,x:c.x,y:c.y,solid:true,sight:false}
    // A matching curb alone never supplies power. Require the measured
    // marker offset, a clear ray and the road underneath it as well.
    if(active)o.lamp={radius:560,strength:.85,color:'soft',source:[...model.source],throw:[...model.offset]}
    g.keep=true
    m.objects.push(o)
    records.push({id:o.id,art:model.art,pole:pair(c),marker:active?pair(p):null,
      sample:model.sample||'broken',support:g.pavement})
  }
  return records
}
export function verifyPower(sc,records){
  for(const {id,pole,marker,art} of records){
    const e=sc.ids.get(id)
    insist(e?.p.label===art&&!sc.byHex.has(String(pole)),'Streetlight contact lost '+id)
    if(!marker){
      insist(!e.o.lamp,'Broken pole acquired light.')
      continue
    }
    const p=sc.byHex.get(String(marker))
    insist(p&&validateThrow(e.o)&&W.hexDistance(p,e.o)===2&&!sc.trace(e.o,p,'light',id),'No clear marker at '+id)
    const l=emission(sc,e)
    insist(l.ground===p.y&&l.x===p.x&&!l.room&&l.skirt.length===64,'Pool drift '+id)
  }
}
