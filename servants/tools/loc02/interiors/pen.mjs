import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {noise} from '../../../mapper/environment/soil.mjs'
import {partition,sides} from '../../gen02/scan.mjs'
import {seat} from '../../gen02/modular/native.mjs'
import {leg} from '../../gen01/settlement/native.mjs'

const gate='sv-s125-87'
const eq=(a,b)=>String(a)===String(b)
const address=(sc,h)=>sc.byHex.get(String(h))
const name=n=>'FEN'+n
// The ARVILLAG course and GECKSETL gate agree on the 9000 / 87 / 9001
// register. Shorten complete two-seat bays. No sprite or turn substitutions.
export function* course(w,h,k){
  assert([w,h,k].every(Number.isInteger)&&w>=4&&h>=3&&k>=1&&k<=w-2,'Invalid fence span')
  const a=2*w,b=2*h,j=2*k+1
  for(const t of [0,b])for(let i=0;i<=a;i++){
    const id=t===0?(i===0?6000:i===a?8000:7000+i%2):
      i===0?1000:i===a?4000:i===j?0:i===j-1?9000:i===j+1?9001:3000+i%2
    yield [i,t-i%2,id?name(id):gate]
  }
  for(let r=1;r<b;r++){
    yield [0,r,r===1?null:name(2000+(1-r%2))]
    yield [a,r,r===b-1?null:name(5000+(1-r%2))]
  }
}
export function fencing(reg,batch){
  const src=batch.site('arvillag')
  const leaf=src.objects.find(o=>o.proto===gate&&o.door&&!o.door.open)
  const proto=new Map()
  const pins=new Set(src.survey.pins.map(String))
  const origin=src.objects.find(o=>reg.get(o.proto).label==='FEN6000')
  assert(leaf&&origin&&reg.get(gate)?.opened==='sv-s125-87-p3','Missing gate registration')
  for(const [i,j,label]of course(12,7,3)){
    const point={x:origin.x+63*i+42*j+21*(i&1),y:origin.y-16*i+32*j+16*(i&1)}
    if(!label){assert(pins.has(String(pair(W.hexAt(src,point)))),'Missing corner contact');continue}
    const item=src.objects.find(o=>o.x===point.x&&o.y===point.y&&
      (label===gate?o===leaf:reg.get(o.proto).label===label))
    assert(item&&(!item.door?item.solid&&!item.sight:true),'Fence course drift '+label)
    assert(!proto.has(label)||proto.get(label)===item.proto)
    proto.set(label,item.proto)
  }
  const other=batch.site('gecksetl')
  assert(other.objects.some(o=>o.proto===gate&&o.door&&[[-42,32,9000],[84,0,9001]].every(([x,y,n])=>
    other.objects.some(p=>p.x===o.x+x&&p.y===o.y+y&&p.proto===proto.get(name(n))))),'Unwitnessed jamb')
  return proto
}
export function installFence(m,parts,origin,w,h,k,id,token){
  const objects=[],pins=[]
  for(const [i,j,label] of course(w,h,k)){
    const point=seat(m,origin,i,j)
    if(!label){pins.push(pair(W.hexAt(m,point)));continue}
    const proto=parts.get(label)
    assert(proto,'Missing fence piece')
    if(label===gate){
      objects.push({id,proto,...point,label:'Stock gate',door:{open:false,...(token&&{locked:true})},
        ...(token&&{lock:{key:token,scripted:true,hint:'The receiver holds the yard key.'}})})
    }else objects.push({id:id+'-post-'+objects.length,proto,...point,solid:true,sight:false})
  }
  const a=objects.find(o=>o.id===id),mouth=pair(W.hexAt(m,a))
  const [u,v]=origin
  m.objects.push(...objects)
  m.survey.pins.push(...pins)
  return {id,origin,width:w,height:h,k,mouth,parts:objects.length,pins,
    bed:pin(m,[u+1,v+1]),loose:pin(m,[u+w-2,v+1]),destination:pair(W.hexAt(m,{x:a.x-42,y:a.y-32})),
    apron:pin(m,[u+k,v+h+1])}
}
export function fenceSites(frame,lot,planned=new Set()){
  const {m,nodes,bounds:[l,t,r,b],rng}=frame
  const stream=rng.get('fold/'+lot.id)
  const plots=[]
  const yard=lot.service||lot.yard
  // Prefer a small pen close to the yard. Its open side needs a two-square
  // apron. Exclude rights of way and fixtures before making a reservation.
  const avoid=new Set(m.objects.map(o=>W.address(m,o)))
  for(const [w,h]of [[6,5],[5,4],[4,3]]){
    for(let u=l+3;u<=r-w-2;u++)for(let v=t+3;v<=b-h-4;v++){
      let bad=false
      for(let x=u-1;x<=u+w+1&&!bad;x++)for(let y=v-1;y<=v+h+2;y++){
        const node=nodes.get([x,y].join())
        if(!node||node.keep||node.lot||node.edge<2||planned.has(node.k)||avoid.has(node.k)){bad=true;break}
      }
      if(bad)continue
      const k=1+Math.floor(noise(stream,u,v,13)*(w-2))
      const score=2*w-Math.hypot(yard[0]-u-k,yard[1]-v-h)+noise(stream,u,v,5)*2
      plots.push({origin:[u,v],w,h,k,score})
    }
  }
  return plots.sort((a,b)=>b.score-a.score)
}
export function allot(frame,reg,batch,lot,security,tokens){
  const {m,nodes}=frame
  const parts=fencing(reg,batch)
  const plots=fenceSites(frame,lot)
  const chosen=frame.stock?frame.stock.pick(lot,plots):plots[0]
  assert(chosen,'No clear stock-pen footprint with a service apron for '+lot.id)

  const {origin:[u,v],w,h,k}=chosen
  for(let i=u-1;i<=u+w+1;i++)for(let j=v-1;j<=v+h+2;j++)nodes.get([i,j].join()).keep=true
  const key=lot.id+'-key'
  const token=security!=='open'&&Object.hasOwn(tokens,key)?key:null
  return {...installFence(m,parts,[u,v],w,h,k,lot.id+'-gate',token),lot:lot.id,candidates:plots.length,
    lock:token,reason:'Clear pasture and loading apron beside '+lot.id}
}
export function provePen(sc,yard){
  const {id,mouth,bed,loose,destination,apron}=yard
  const o=sc.ids.get(id)?.o
  assert(o?.proto===gate&&o.door&&!o.door.open&&!address(sc,mouth),'Invalid gate')
  const {labels}=partition(sc)
  const outside=labels.get(sc.start),inside=labels.get(address(sc,bed))
  assert(inside!==undefined&&inside!==outside&&labels.get(address(sc,loose))===inside&&
    labels.get(address(sc,destination))===inside&&labels.get(address(sc,apron))===outside,'Fence bypass')
  const ends=sides(sc,labels,o)
  const inner=ends.get(inside),outer=ends.get(outside)
  assert(inner&&outer&&ends.size===2,'Sealed fence mouth')
  if(yard.lock)assert.throws(()=>W.changeDoor(sc,id,true),/Locked/)
  const map={...sc.map,objects:sc.map.objects.map(a=>a===o?{...o,door:{open:true}}:a)}
  const open=W.compilePlay(map,sc.reg)
  const trips=[]
  // Independent directed legs. Each uses native, single-hex occupancy.
  for(const [role,to,busy]of [['dog',bed,[loose]],['companion',loose,[bed]],['freight',destination,[loose,bed]]]){
    for(const [a,b] of [[apron,to],[to,apron]]){
      const p=leg(open,a,b,new Set(busy.map(h=>address(open,h))))
      assert.equal(p.filter(h=>eq(h,mouth)).length,1,'Skipped gate')
      trips.push({role,from:a,to:b,steps:p.length-1})
    }
  }
  assert(!W.route(address(open,apron),address(open,bed),{occupied:new Set([address(open,mouth)])}),'Occupied bypass')
  const proof={id,inner:pair(inner),outer:pair(outer),trips}
  if(yard.service){
    const reserved=new Set(sc.map.exits.flatMap(e=>e.cells||[]).map(h=>address(sc,h)))
    const supply=leg(sc,yard.service,apron,reserved)
    const back=leg(sc,apron,yard.service,reserved)
    const tub=sc.ids.get(yard.trough)?.o
    const from=address(sc,bed)
    assert(tub&&W.approach(sc,tub,from),'Trough inaccessible')
    proof.lane=[supply.length-1,back.length-1]
  }
  return proof
}
