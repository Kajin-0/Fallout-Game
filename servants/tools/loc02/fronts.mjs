// Street easements and shopfronts in native floor coordinates. Preserve
// handed hardware. Choose a different parcel instead of flipping a building.
import {noise} from '../../mapper/environment/soil.mjs'
import {insist} from '../../mapper/location-brief.mjs'
import {lot,forms} from '../gen01/city/shell.mjs'

const shellBook={
  caravan:['exchange','hall'],saloon:['saloon','mess'],clinic:['chill','ledger'],repair:['dispatch','shop'],
  cut:['implement','salvage'],scales:['ledger','exchange'],store:['shop','bunks'],sheriff:['dispatch','hall'],
  house:['house','barracks'],lodging:['bunks','mess'],salvage:['salvage','shop'],shed:['implement','chill']
}

export function existing(id,rng){
  const kinds=shellBook[id]
  insist(kinds?.length,'No existing shell for '+id)
  const type=kinds[rng.get('form/'+id)%kinds.length]
  const {bounds:[l,t,r,b],side,offset}=forms[type]
  return {id,kind:'survey',type,width:r-l+2,height:b-t+2,side,
    opening:[offset[0],offset[1]+1],offset:[0,1]}
}

export function boundaryOf(rect){
  const [l,t,r,b]=rect,cells=[]
  for(let u=l;u<=r;u++)for(let v=t;v<=b;v++)cells.push([u,v].join())
  return cells
}
function options(frame,form,zone,rng){
  const {bounds:[l,t,r,b],nodes,w:{center:[x,y]},edges}=frame
  const {width,height,side,id}=form
  const west=zone%2===0,north=zone<2,left=side==='left'
  const angle=Object.values(edges).some(e=>e.design.turn&&e.side===(north?'N':'S'))
  const low=west?l+(left?6:3):x+5,high=west?x-5:r-(angle?5:3)
  const top=north?t+(angle?6:3):y+5,end=north?y-5:b-(left?3:6)
  const seed=rng.get('parcel/'+id)
  const options=[]
  for(let u=low;u+width-1<=high;u++)for(let v=top;v+height-1<=end;v++){
    const rect=[u,v,u+width-1,v+height-1]
    const wall=[u+form.opening[0],v+form.opening[1]]
    insist(left?wall[0]===u:wall[1]===rect[3],'Back-facing entrance '+id)
    const lane=left?[west?l+3:x,wall[1]]:[wall[0],north?y:b-3]
    const gap=left?wall[0]-lane[0]:lane[1]-wall[1]
    const local=left?west:!north
    // Service handoff beside the public approach, always outside the walls.
    const apron=left?[u-2,wall[1]]:[wall[0],rect[3]+2]
    const yard=left?[u-2,v+height-2]:[u+width-2,rect[3]+2]
    if(String(yard)===String(apron))left?yard[1]=v+1:yard[0]=u+1
    if(gap<(local?3:5)||gap>12)continue
    const samples=[...rectSamples(rect)].map(k=>nodes.get(k))
    const cut=samples.reduce((s,a)=>s+a.grade+.4*a.flood,0)/samples.length
    const ore=samples.reduce((s,a)=>s+a.potential,0)/samples.length
    const distance=Math.hypot(wall[0]-x,wall[1]-y)
    const bias=({caravan:2,saloon:2,clinic:1,sheriff:1,repair:.5,scales:1})[id]||0
    const roadTrade=['shop','saloon','clinic','hotel','trading-post'].includes(form.type)
    const setback=frame.layout?Math.abs(gap-(roadTrade?5:frame.layout==='loose'?9:7))*.17:0
    const rank=-setback+2*(id==='cut'?ore:0)-.85*cut-.11*gap-(local?.32:0)*bias+
      noise(seed,u,v,zone)*.62-.024*bias*distance+noise(seed,zone,7,19)*1.65
    const service=form.service===undefined?undefined:[u+form.service,form.secondFront?v+height+1:v-2]
    if(service&&service[1]<t+2)continue
    options.push({id,form,zone,rect,...(service&&{service}),origin:[u+form.offset[0],v+form.offset[1]],wall,apron,yard,lane,
      local,rank,cut,ore,gap,reason:(left?'west':'south')+' entrance on '+(local?'local lane':'main street')})
  }
  return options.sort((a,b)=>b.rank-a.rank)[0]
}
function* rectSamples([l,t,r,b]){
  for(let u=l;u<=r;u+=2)for(let v=t;v<=b;v+=2)yield u+','+v
}

export function allocate(frame,forms,rng,rank=0){
  const table=forms.map(f=>[0,1,2,3].map(zone=>options(frame,f,zone,rng)).filter(Boolean))
  const assignments=[]
  // At most four blocks. Search the complete matching. No rerolls.
  const fit=(plots,mask,score)=>{
    if(plots.length===table.length){
      assignments.push({plots,score})
      return
    }
    for(const p of table[plots.length])if(!(mask&(1<<p.zone)))fit(plots.concat(p),mask|(1<<p.zone),score+p.rank)
  }
  fit([],0,0)
  const best=assignments.sort((a,b)=>b.score-a.score)[rank]
  if(rank&&!best)return null
  insist(best,'No compatible frontage in '+frame.w.id+' for '+forms.map(f=>f.id+' '+f.width+'×'+f.height).join(', ')+'. Enlarge the lot or choose a smaller form.')
  const used=new Set()
  for(const p of best.plots){
    const keys=boundaryOf(p.rect)
    if(p.form.kind==='survey'){
      const d=lot(p.id,p.form.type,p.origin)
      insist(JSON.stringify(d.cells)===JSON.stringify(keys)&&String(d.threshold)===String(p.wall),'Foundation drift '+p.id)
    }
    for(const k of keys){
      const c=frame.nodes.get(k)
      insist(c&&!used.has(k)&&!c.exclude&&!c.contaminated,'Reserved foundation '+k)
      used.add(k)
      c.lot=p.id
    }
    for(const [u,v] of [p.lane,p.apron,p.yard,...(p.service?[p.service]:[])]){
      const c=frame.nodes.get([u,v].join())
      insist(c&&c.edge>=1&&!c.lot,'Trapped delivery face '+p.id)
      c.keep=true
    }
  }
  return best.plots
}
