import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {sceneryBatch} from '../../../mapper/construction.mjs'
import {palette,noise} from '../../../mapper/environment/soil.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {accepts} from '../../../mapper/environment/edit.mjs'
import {equip,source,at,face,walk} from './square.mjs'
import {exchange} from './freight.mjs'

// A head ditch serves four short runs. Fit in one uninterrupted patch of
// soil. Fit and protect the walking strip before the stock rail and scatter.
export function plant({frame,reg,batch},pump){
  const {m,nodes,bounds:[l,t,r,b],rng}=frame
  const seed=rng.get('furrows')
  const obstruction=new Set(m.objects.map(o=>W.address(m,o)))
  const rows=[],width=9,height=11
  const clear=g=>g&&!g.keep&&!g.lot&&!g.lane&&!g.exclude&&!g.contaminated&&
    !g.pavement&&g.edge>=2&&!obstruction.has(g.k)
  const machine=W.hex(m,...pump.anchor)
  for(let i=l+2;i<r-width;i++)for(let j=t+2;j<b-height;j++){
    let good=true
    for(let u=i-1;u<=i+width&&good;u++)for(let v=j-1;v<=j+height;v++){
      if(!clear(nodes.get(String([u,v])))){good=false;break}
    }
    if(!good)continue
    const head=pin(m,[i,j])
    rows.push({i,j,head,cost:W.hexDistance(machine,W.hex(m,...head))+noise(seed,i,j,57)*5})
  }
  const choice=rows.sort((a,b)=>a.cost-b.cost).find(({i,j})=>{
    if(!frame.stock)return true
    const taken=new Set()
    for(let u=i-1;u<=i+width;u++)for(let v=j-1;v<=j+height;v++)
      taken.add(nodes.get(String([u,v])))
    return frame.stock.admits(taken)
  })
  assert(choice,'No serviced field on open ground')
  const {i,j,head}=choice
  const pick=palette(reg)
  for(let u=i-1;u<=i+width;u++)for(let v=j-1;v<=j+height;v++){
    const g=nodes.get(String([u,v]))
    g.keep=true
    if(u>=i+1&&u<i+width&&v>=j&&v<j+height){
      const a=v===j?0:v===j+height-1?4:1+Math.floor(noise(seed,u,v,43)*3)
      g.art='gar200'+a
      m.terrain[g.k]=pick(g.art)
    }
  }
  const items=[[3,3],[7,3],[3,8],[7,8]].map(([u,v],k)=>({
    stamp:batch.make('maize-block',rng.get('maize/'+k)),at:W.project(m,i+u,j+v),id:'plot-'+(k+1)
  }))
  const placed=sceneryBatch(m,reg,items),centres=[],taken=new Set()
  for(const [n,set] of placed.entries()){
    const stamp=items[n].stamp
    for(const o of set.objects){
      assert(accepts(m,reg,o,stamp.environment),'Missing furrow under '+o.id)
      const c=W.hexAt(m,o)
      assert(c.x===o.x&&c.y===o.y&&!taken.has(String(pair(c))),'Crowded rows')
      taken.add(String(pair(c)))
      Object.assign(o.prefab,{seed:stamp.seed,surface:'field'})
    }
    centres.push({id:items[n].id,seed:stamp.seed,n:set.objects.length})
  }
  const tail=pin(m,[i,j+height-1]),h=W.hex(m,...tail)
  const sample=placed[2].objects.slice().sort((a,b)=>W.hexDistance(a,h)-W.hexDistance(b,h))[0]
  sample.label='Seed corn'
  return {head,tail,centres,origin:[i,j],width,height,count:taken.size,working:sample.id,choice:rows.length}
}

// Model a stabled animal, not a single-hex watch dog. Reject a pen which
// cannot fit its body and an independent path from the gate to the trough.
export function fold(sc,d){
  const [pen]=d.yard.pens
  const {m,reg}={m:sc.map,reg:sc.reg}
  const tr=sc.ids.get(pen.trough).o
  const inside=new Set(W.paths(at(sc,pen.bed)).cost.keys())
  const a=m.actors.find(o=>o.id===pen.id+'-dog')
  const leaf=m.objects.find(o=>o.id===pen.id)
  assert(a&&leaf?.door&&!leaf.lock,'No public pasture')
  const options=[]
  for(const c of inside){
    const shape=[c,...c.near]
    if(shape.length!==7||shape.includes(at(sc,pen.destination)))continue
    if(W.hexDistance(leaf,c)<4||W.hexDistance(c,tr)<3)continue
    const stand=W.approach(sc,tr,at(sc,pen.destination),new Set(shape))
    if(!stand)continue
    options.push({c,stand,score:W.hexDistance(c,leaf)+W.hexDistance(c,tr)})
  }
  options.sort((a,b)=>b.score-a.score)
  assert(options.length,'No safe stall beside the trough')
  const {c,stand}=options[0]
  const beast={id:pen.id+'-cow',name:'Milk cow',skin:'Brahmin',role:'Cattle',scale:.94,ai:'idle',
    multiHex:true,examine:'Both heads are watching the water level.',dir:3,x:c.x,y:c.y}
  m.actors[m.actors.indexOf(a)]=beast
  const occupied=W.occupancy(sc,[beast])
  assert.equal(occupied.size,7)
  const open=W.compilePlay({...m,objects:m.objects.map(o=>o===leaf?{...o,door:{open:true}}:o)},reg)
  const busy=W.occupancy(open,[beast])
  const face=pair(stand)
  assert(!W.route(sc.start,stand)&&!inside.has(sc.start),'Broken rail')
  const walks=[]
  for(const [from,to]of [[pen.apron,face],[face,pen.apron]]){
    const p=W.route(at(open,from),at(open,to),{occupied:busy})
    assert(p&&p.includes(at(open,pen.mouth)),'Lost keeper access')
    walks.push(p.length)
  }
  return {id:beast.id,cell:pair(c),trough:tr.id,face,ring:occupied.size,walks,options:options.length}
}

export const ashford={
  title:'Ashford',profile:'terraces',bounds:[20,23,80,77],
  history:'A dry season put the head ditch on a ration. Corn husks go to the milk cow.',
  resource:'water',work:'grain',
  wards:[{id:'farm',name:'Mill field',position:[0,0],uses:['weir','barn','granary']}],
  purpose:{weir:'home',barn:'shack',granary:'warehouse'},pens:['barn'],
  journeys:[{role:'supply',stops:['weir','barn','granary']}],
  conditions:{maintenance:'patched',technology:'salvaged',security:'open',wealth:'poor'},
  staff:[
    ['weir','Ditch tender','yard',null,'Morgan','M'],
    ['barn','Stock keeper','yard',null,'Cathryn','F'],
    ['granary','Seed keeper','dispatch',null,'Horace','M']
  ],
  square(options){
    const utility=equip(options,'weir','engine')
    return {utility,field:plant(options,utility)}
  },
  walk:'Try the dry harvest, start the pump, walk the rows, fill the trough and deliver seed to storage.',
  setup({root,ward,manifest}){
    const {m,d,sc}=ward('farm')
    const cow=fold(sc,d)
    manifest.labor.wards[0].animals=[cow.id]
    const {o,p}=source(sc,d)
    const {field}=d.yard.works
    const crop=sc.ids.get(field.working).o
    const to=W.approach(sc,crop,at(sc,field.tail))
    assert(to,'Cannot tend maize from the field aisle')
    const store=face(sc,d,'granary','dispatch')
    root.tokens.harvest='Sack of seed corn'
    o.label='Irrigation pump'
    exchange(o,{id:'pump',verb:'Open the head ditch',flags:{irrigated:true},
      note:'Water rattles through the pipe. Follow the rows to the seed corn.'})
    exchange(crop,{id:'pick',verb:'Bag seed',outgoing:'harvest',when:{irrigated:true},
      fail:'The ears are dry. Take your water turn at the pump first.',
      note:'The white husks need another week. You pick enough for one sack.'})
    exchange(m.objects.find(o=>o.id===cow.trough),{id:'drink',verb:'Fill trough',
      when:{irrigated:true},fail:'No pressure at the trough.',flags:{watered:true},
      note:'Both heads lower to the tub. The pasture has water again.'})
    exchange(store.o,{id:'store',verb:'Store seed',incoming:'harvest',flags:{stored:true},
      fail:'Bring a sack of seed corn.',note:'The grain goes into a dry bin for next spring.'})
    const stops=[m.spawn,p.face,field.head,field.tail,pair(to),d.yard.pens[0].apron,store.u.links[0].exterior]
    return {field,pump:p,harvest:pair(to),store:store.visit.id,cow,
      walks:stops.slice(1).map((a,i)=>walk(sc,stops[i],a))}
  }
}
