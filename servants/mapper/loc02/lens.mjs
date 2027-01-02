// Builder-only lenses. The F5 renderer never imports or evaluates a plan.
import * as W from '../world.mjs'
import {path} from '../render.mjs'
import {diagnostic} from '../viewport.mjs'
import {emission} from '../lighting.mjs'
import {landings,routes} from './preview.mjs'

export const lenses={
  view:['Play art','Click a visible piece for its record.'],
  routes:['Routes','Gold streets · White arrivals · Amber operators · Blue beds'],
  density:['Density','Darker red = more non-roof pieces per 4 × 4 floor squares.'],
  light:['Light','Night · 64-ray source fans, including switched fixtures. Check the actual glow in F5.'],
  collision:['Collision','Green reachable now · Red solid or behind a closed door.'],
  suitability:['Suitability','Chosen sites · Earthwork cost runs from low green to high orange.'],
  delta:['Changes','Mint added · Gold changed · Red removed. Pins mark record anchors.']
}
const tile=(map,[x,y,r,b])=>[[x,y],[r+1,y],[r+1,b+1],[x,b+1]].map(k=>W.project(map,...k))
const circle=(g,z,p,r,color)=>{
  g.beginPath()
  g.arc(p.x,p.y,r/z,0,Math.PI*2)
  g.fillStyle=color
  g.fill()
}
const here=(map,o)=>o?.cell?W.hex(map,...o.cell):o
export function spot(view,canvas,p,z=.95){
  Object.assign(view.cam,{zoom:z,x:canvas.clientWidth/2-p.x*z,y:canvas.clientHeight/2-p.y*z+36})
}

export function lens(proposal){
  const {map,manifest,scene,evidence,origin,overlay}=proposal
  const d=manifest?.districts?.find(r=>r.map===map.id)
  switch(overlay){
    case 'routes':return manifest.flights?landings(map,manifest):routes(map,d)
    case 'collision':return (g,z)=>diagnostic(g,scene,z)
    case 'density':{
      const bins=new Map()
      for(const e of scene.groundObjects){
        const [u,v]=W.tileAt(map,e.o).map(v=>Math.floor(v/4)*4)
        const bin=bins.get(u+','+v)||{quad:tile(map,[u,v,u+3,v+3]),n:0}
        bins.set(u+','+v,bin)
        bin.n++
      }
      return (g,z)=>{
        for(const {quad,n} of bins.values()){
          path(g,quad)
          g.fillStyle='rgba(245,82,42,'+Math.min(.92,.12+.18*Math.log2(n))+')'
          g.fill()
          if(z>.09){
            const a=quad[0],b=quad[2]
            g.font='bold '+12/z+'px sans-serif'
            g.fillStyle='#fff9df';g.textAlign='center'
            g.fillText(n,(a.x+b.x)/2,(a.y+b.y)/2)
          }
        }
      }
    }
    case 'light':{
      const fans=map.objects.filter(o=>o.lamp).map(o=>emission(scene,scene.ids.get(o.id)))
      return (g,z)=>{
        for(const f of fans){
          path(g,f.skirt)
          g.strokeStyle='#ffce75';g.lineWidth=1.2/z;g.stroke()
          g.fillStyle='#ffc44730';g.fill()
          circle(g,z,f,3,'#fffdcc')
        }
      }
    }
    case 'suitability':return (g,z)=>{
      for(const p of d?.front||[]){
        const vertices=tile(map,p.rect),[a,,b]=vertices
        path(g,vertices)
        g.fillStyle='hsla('+Math.max(15,165-p.cut*265)+',80%,47%,.48)'
        g.fill()
        g.lineWidth=1/z;g.strokeStyle='#eaffee';g.stroke()
        g.font='bold '+12/z+'px sans-serif'
        g.textAlign='center'
        const x=(a.x+b.x)/2,y=(a.y+b.y)/2
        g.strokeStyle='#102226';g.lineWidth=3/z;g.fillStyle='#fff'
        for(const [i,s]of [p.id,'cut '+p.cut.toFixed(2)].entries()){
          g.strokeText(s,x,y+i*14/z);g.fillText(s,x,y+i*14/z)
        }
      }
    }
    case 'delta':{
      const prior=origin.maps.find(m=>m.id===map.id),pins=[]
      const objects=m=>new Map(m?.objects.concat(m.actors||[],m.exits||[]).map(o=>[o.id,o]))
      const left=objects(prior),right=objects(map)
      for(const [where,k,id,how]of evidence.changes.keys){
        if(where!==map.id)continue
        const color={added:'#5bffcf',removed:'#ff6f69',modified:'#ffd575'}[how]
        if(k==='terrain')pins.push({color,quad:W.diamond(map,...id.split(',').map(Number))})
        if(!['actors','objects','exits'].includes(k))continue
        const a=here(map,left.get(id)),b=here(map,right.get(id))
        if(a&&b&&(a.x!==b.x||a.y!==b.y))pins.push({color:'#ff6f69',p:a})
        if(b||a)pins.push({color,p:b||a})
      }
      return (g,z)=>{
        for(const {color,quad,p}of pins){
          if(quad){path(g,quad);g.fillStyle=color+'55';g.fill()}
          else circle(g,z,p,2,color)
        }
      }
    }
  }
}
export function highlight(g,z,{x,y,error}){
  const ink=error?'#ff624c':'#ffef81'
  for(const [width,color]of [[5,'#122025'],[2,ink]]){
    g.strokeStyle=color;g.lineWidth=width/z;g.beginPath();g.arc(x,y,17/z,0,Math.PI*2);g.stroke()
  }
  circle(g,z,{x,y},3,ink)
}
export function explain({manifest,scene,map,evidence},id){
  const d=manifest?.districts?.find(d=>d.map===map.id),entry=scene.ids.get(id)
  const obj=entry?.o||map.actors.find(a=>a.id===id)||map.exits.find(e=>e.id===id)
  if(!obj)throw Error('Unknown record on this floor.')
  const p=here(map,obj)
  const summary=[id+' · '+(entry?.p?.label||obj.name||obj.label||'record')]
  const unit=d?.units?.find(u=>id.startsWith(u.lot+'-'))
  const leaf=unit?.links.find(v=>v.id===id)
  const job=manifest.labor?.wards.find(w=>w.id===map.id)?.jobs.find(j=>j.id===id)
  const site=d?.front.find(v=>v.id===unit?.lot||v.id===id||id.startsWith(v.id+'-'))
  const loading=d?.yard?.records.find(r=>r.id===id)
  const post=d?.lamps.find(r=>r.id===id)
  const lamp=unit?.interior?.lamps.find(r=>r.id===id)
  const face=unit?.fittings.find(v=>v.id===id)
  const flight=manifest.flights?.find(r=>r.map===map.id&&r.id===id)
  if(job)summary.push(job.title+' · '+job.post+' · assigned bed '+job.bed.id)
  if(leaf)summary.push(leaf.from+' → '+leaf.to+' · '+leaf.access+' · clear sides '+leaf.a+' / '+leaf.b)
  if(face)summary.push('Working face '+face.face)
  if(post)summary.push('Street course '+post.support+' · '+post.sample)
  const tool=d?.yard?.works?.utility
  if(tool?.id===id)summary.push(tool.type+' · '+tool.choices+' foundations · '+tool.source.map(s=>s.site).join(', '))
  if(loading)summary.push(loading.why+' · reserved beside delivery pad')
  if(lamp)summary.push(lamp.model+' in '+lamp.role+' · checked against reserved work and door cells')
  if(obj.lamp)summary.push('Radius '+obj.lamp.radius+' · strength '+obj.lamp.strength)
  if(obj.cells)summary.push(obj.cells.length+' trigger cells → '+obj.to+' · arrival '+obj.arrival)
  if(flight)summary.push('Use '+flight.work+' → '+flight.to+' · companion pad '+flight.peer)
  if(site)summary.push(site.id+' · '+site.reason+' · cut '+site.cut.toFixed(2)+' · setback '+site.gap)
  if(evidence?.manual.keys.some(([where,,k])=>map.id===where&&k===id))summary.push('Hand edit retained. Generated rationale refers to its original slot.')
  if(summary.length===1)summary.push('No specific placement reason recorded.')
  return {map:map.id,id,x:p.x,y:p.y,summary}
}
