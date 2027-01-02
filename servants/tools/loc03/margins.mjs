import * as W from '../../mapper/world.mjs'
import {smooth,noise} from '../../mapper/environment/soil.mjs'
import {pin} from '../../mapper/loc02/ground.mjs'
import {insist} from '../../mapper/location-brief.mjs'

// Small freestanding contacts. Keep native movement and sight flags.
// Do not use an art label alone as proof of either.
const banks={
  hedge:['BUSH1','BUSH3','MARYJ01','MARYJ02'],
  copse:['TREE5','TREE6','TREE7','TREE8','TREE9'],
  scree:['DROCK2','DROCK3','DROCK8','ROCK09','ROCK10'],
  scrap:['NJUNK5','NJUNK6','TIRS000'],
  goods:['BOXES2','BOXES3','BOXES4','BARREL3','BARREL4','TRASHCN']
}
function contacts(batch,reg){
  const pieces=new Map()
  for(const site of ['modmain','reddown','klamall'])for(const o of batch.site(site).objects){
    const p=reg.get(o.proto)
    if(o.solid&&!o.sight&&!o.action&&!o.lamp&&p.defaultSolid&&p.layer==='props')
      pieces.set(p.label,o)
  }
  return Object.fromEntries(Object.entries(banks).map(([k,list])=>{
    const items=list.map(id=>pieces.get(id)).filter(Boolean)
    insist(items.length>=2,'Missing native contacts for '+k)
    return [k,items]
  }))
}
const key=c=>c.col+','+c.row
// Each new solid replaces a cell whose remaining ring is connected.
// A pair or a line can form, but cannot sever an existing passage.
export function ring(c,held){
  const left=c.near.filter(n=>!held.has(n))
  if(left.length<4)return false
  const join=new Set(left.slice(0,1))
  for(const p of join)for(const n of left)if(p.near.includes(n))join.add(n)
  return join.size===left.length
}
export function margins(frame,reg,batch,spec,options){
  const {m,nodes,plots,profile,rng}=frame
  const sc=W.compilePlay(m,reg),art=contacts(batch,reg)
  const seed=rng.get('property',spec.dressing||0)
  const taller=[],filled=new Set(),busy=new Set(m.objects.map(o=>key(W.hexAt(m,o))))
  const protect=[m.spawn,...options.keep,...options.work,...plots.flatMap(p=>[p.apron,p.yard,p.service]
    .filter(Boolean).map(x=>pin(m,x)))].map(h=>W.hex(m,...h))
  const tally={groups:0,pieces:0,uses:{},edges:0,eligible:0}
  const farm=profile.family==='farmland',urban=profile.family==='urban'
  const dry=profile.family==='rocky'||profile.family==='desert'
  const rate=(urban?.017:dry?.05:.038)*(spec.layout==='loose'?.52:1)
  const cells=new Map()
  for(const c of sc.cells){
    const g=nodes.get(W.address(m,c))
    if(!g||g.keep||g.path<=1||g.pavement||g.lot||g.edge<1||g.exclude||g.contaminated||
        c.near.length!==6||busy.has(key(c))||sc.roofCells.has(W.roomAddress(m,c)))continue
    if(protect.some(p=>W.hexDistance(c,p)<4))continue
    const edge=plots.find(p=>{
      const [l,t,r,b]=p.rect
      return g.v<=b&&g.v>=t-2&&g.u>=l-2&&g.u<=r+2
    })
    // Ditches and property returns run with the floor, copses follow the soil.
    const field=smooth(seed,g.u,g.v,6,29)
    const weight=edge?1.45:field<.24?.09:.48+field+Math.min(.3,g.rock*.3)
    const n=noise(seed,c.col,c.row,12)
    cells.set(c,{g,edge,priority:n/weight})
  }
  tally.eligible=cells.size
  function put(c,kind){
    if(!cells.has(c)||filled.has(c)||!ring(c,filled))return
    const {g,edge}=cells.get(c)
    if(kind==='copse'){
      if(edge||g.path<4||taller.some(v=>W.hexDistance(v,c)<4))kind='hedge'
      else taller.push(c)
    }
    const list=art[kind],source=list[Math.floor(noise(seed,c.col,c.row,5)*list.length)]
    const {proto,solid,sight}=source
    m.objects.push({id:'margin-'+c.col+'-'+c.row,x:c.x,y:c.y,proto,solid,sight})
    filled.add(c)
    tally.uses[kind]=(tally.uses[kind]||0)+1
    tally.pieces++
    if(edge)tally.edges++
    return true
  }
  for(const [c,{priority,g,edge}] of [...cells].sort((a,b)=>a[1].priority-b[1].priority)){
    if(priority>=rate)break
    if(c.near.some(n=>filled.has(n)))continue
    const value=noise(seed,c.col,c.row,19)
    const stock=edge&&spec.conditions?.occupancy!=='abandoned'&&spec.conditions?.scarcity!=='empty'
    const kind=stock&&value<.45?'goods':urban?(value<.3?'goods':'scrap'):edge&&!farm&&value<.72?'scrap':
      dry&&value<.67?'scree':value>(farm?.58:.82)?'copse':'hedge'
    if(!put(c,kind))continue
    tally.groups++
    // Short broken property lines. Either axis may terminate at an apron.
    const chance=noise(seed,c.col,c.row,28)
    if(chance<(edge?.84:.49)){
      const run=chance<.18?3:1
      const side=edge&&(g.u<edge.rect[0]||g.u>edge.rect[2])
      let tail=c
      for(let i=0;i<run;i++){
        const n=tail.near.find(v=>{
          const p=cells.get(v)?.g
          return p&&!filled.has(v)&&(side?p.u===g.u:p.v===g.v)
        })
        if(!n||!put(n,kind==='copse'?'hedge':kind))break
        tail=n
      }
    }
  }
  return tally
}
