import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {defaults,stops} from '../../../mapper/survey/furniture.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {bearing} from '../../../mapper/loc02/working.mjs'
import {leg} from '../../gen01/settlement/native.mjs'
import {standing} from '../../loc01/fixtures.mjs'
import {anchor,axis,bores,excavate,point,station} from './cut.mjs'
import {timber} from './bracing.mjs'
import {flight} from './flight.mjs'

const equipment={
  cart:['klaratcv',0,'CART1',[[84,0]],'Ore trolley','A tally scratched into the bed ends halfway through a load.'],
  case:['klaratcv',1,'BOXES1',[[-42,-32],[42,32]],'Supply cases','Canvas gloves, wick and six spare fuses.'],
  drum:['klaratcv',0,'BARREL6',[],'Water barrel','Water for the shift. Chalk marks record the last refill.'],
  panel:['depolva',2,'SCOMP1',[],'Service terminal','A disconnected console. Two rows of contacts have been bridged.'],
  gauge:['vctyvlt',2,'COMP2',[[-42,-32],[42,32]],'Meter station','The intact dial still holds at six.']
}
const cell=(sc,h)=>sc.byHex.get(point(h))
const address=c=>point(pair(c))
const next=(m,o,[x,y])=>pair(W.hexAt(m,{x:o.x+x,y:o.y+y}))
const rank=(m,c,p)=>{
  const q=W.unproject(m,c)
  return Math.hypot(q[0]-p[0],q[1]-p[1])
}

// An asset and all its stops travel as one item. A crate does not acquire
// unrelated stops from a donor's wall, elevation pin or adjacent stock.
function machine(g,scene,batch,room,kind,job){
  const {m,reg,keep,proof}=g
  const [site,z,label,body,noun,note]=equipment[kind]
  const source=batch.site(site,z)
  const pins=new Set(source.survey.pins.map(point))
  const donor=source.objects.find(o=>o.solid&&reg.get(o.proto)?.label===label&&
    body.every(offset=>pins.has(point(next(source,o,offset)))))
  assert(donor,'Missing bearing for '+label)
  const id='post-'+room.id
  const flags=job||{note}
  const front=axis(room.center,[.4,-.65])
  const choices=scene.cells.filter(c=>rank(m,c,front)<2.45&&c.near.length===6)
  choices.sort((a,b)=>rank(m,a,front)-rank(m,b,front))
  const available=q=>q&&!keep.has(address(q))&&q.near.length>=4
  for(const c of choices){
    const {x,y}=c
    const o={id,proto:donor.proto,x,y,solid:true,sight:donor.sight,fitting:defaults(donor.proto,body),
      label:noun,examine:note,action:{verb:'Inspect ',apply:flags}}
    const block=[c,...stops(o).map(h=>cell(scene,h))]
    if(!block.every(available))continue
    const side=q=>available(q)&&!block.includes(q)
    const face=c.near.find(q=>side(q)&&q.y>y&&q.near.length>=5)
    if(!face)continue
    const peer=face.near.find(q=>side(q)&&q.y>=y&&q.near.length>=5)
    if(!peer)continue
    for(const c of [...block,face,peer,...face.near])keep.add(address(c))
    m.objects.push(o)
    proof.visits.push({id,job:room.purpose,kind,source:source.id,station:pair(c),face:pair(face),peer:pair(peer)})
    return
  }
  assert.fail('No working side at '+id)
}

export function installations(g,batch,jobs){
  const {m,reg,rooms,proof,keep}=g
  const bare=W.compilePlay(m,reg)
  for(const [id,[kind,act]]of Object.entries(jobs))machine(g,bare,batch,rooms[id],kind,act)
  const scene=W.compilePlay(m,reg)
  const lamps=[],reserved=new Set(keep)
  // Keep both the drop and the peer out of the pool of candidate mounts.
  for(const o of m.objects)if(o.solid&&o.id.endsWith('-fixture'))
    for(const c of scene.cells)if(W.hexDistance(c,o)<3)reserved.add(address(c))
  for(const room of Object.values(rooms)){
    const light=standing(m,reg,scene.cells,reserved,'beacon-'+room.id,proof.seeds['level/'+m.elevation+'/survey'],
      'FLAMP7',c=>rank(m,c,room.center)<3.8&&c.near.length>=4)
    const c=scene.at(light)
    reserved.add(address(c))
    lamps.push({id:light.id,hex:pair(c)})
  }
  proof.lamps=lamps
}

export function inspectLevel(g){
  const {m,reg,proof}=g
  let scene=W.compilePlay(structuredClone(m),reg)
  if(proof.bank){
    assert(!scene.cells.includes(cell(scene,proof.bank.work)),'Bypassed lift door')
    scene=W.changeDoor(scene,proof.bank.gate,true)
  }
  assert.equal(scene.islands.length,0,'Stranded gallery')
  const rows=proof.visits
  const ports=Object.values(proof.pads)
  const fixed=new Set()
  for(const o of m.objects.filter(o=>o.solid)){
    for(const p of [pair(W.hexAt(m,o)),...(o.fitting?stops(o):[])]){
      assert(!cell(scene,p)&&!fixed.has(point(p)),'Unexpected collision on '+m.id+' at '+p)
      fixed.add(point(p))
    }
  }
  const routes=[]
  for(const v of rows){
    const {approach,channels}=bearing(scene,v.id)
    assert(approach.map(point).includes(point(v.face))&&cell(scene,v.face).near.includes(cell(scene,v.peer)),
      'Blocked work side on '+v.id)
    v.channels=channels
    const busy=new Set([cell(scene,v.peer)])
    for(const a of ports){
      const p=leg(scene,a.landing,v.face,busy),r=leg(scene,v.face,a.work,busy)
      routes.push({from:a.id,job:v.id,out:p.length-1,back:r.length-1})
    }
  }
  const bypass=[]
  for(const a of ports)for(const b of ports)if(a!==b){
    const avoid=new Set([cell(scene,a.partner),...ports.filter(c=>c!==a&&c!==b)
      .flatMap(c=>[c.landing,c.work,c.partner]).map(h=>cell(scene,h))])
    const path=leg(scene,a.landing,b.work,avoid)
    bypass.push({from:a.id,to:b.id,steps:path.length-1})
  }
  Object.assign(proof,{paths:routes,bypass,walk:scene.cells.length,solids:fixed.size})
}

export function workings(seed){
  return (lib,base,batch)=>{
    const {reg}=lib.ctx
    const plan=bores(base.m,base.main,seed)
    const a=excavate(reg,batch,plan,1,'drift','Haul level','rock')
    const b=excavate(reg,batch,plan,2,'seam','Lower seam','rock')
    a.proof.bores=plan
    flight('engine-road',base,station(a,base.main.anchor,'up','engine-road'))
    for(const id of ['haul','air']){
      const h=anchor(a,id)
      flight(id,station(a,h,'down',id),station(b,h,'up',id))
    }
    for(const g of [a,b]){
      timber(g,batch)
      const jobs={blind:['cart',{set:{[g.m.id+'-sample']:true},
        note:g===a?'The old load is empty. Try the deeper seam.':'The dark seam runs through the cut. You mark the load.'}],
        bend:[g===a?'drum':'case'],west:[g===a?'case':'drum']}
      if(g.rooms.spur)jobs.spur=['case']
      installations(g,batch,jobs)
      inspectLevel(g)
    }
    return [a,b]
  }
}
