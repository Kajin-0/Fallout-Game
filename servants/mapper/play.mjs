import * as W from './world.mjs'
import {artwork} from './render.mjs'

function zoneFor(scene,visual) {
  const {map,cells,sight}=scene
  const graph=new Map(cells.map(c=>[c.col+','+c.row,c]))
  const cellAt=(x,y)=>{
    const {col,row}=W.hexAt(map,{x,y})
    if (W.blocker(scene.solids,{x,y})) return null
    return graph.get(col+','+row) || null
  }
  const zoneProps=Object.create(null)
  for (const e of scene.groundObjects.filter(e=>e.o.container)) {
    const {o,p,rect}=e
    const dist=c=>Math.hypot(c.x-o.x,(c.y-o.y)*1.45)
    const obstacles=scene.solids.filter(s=>s.id!==o.id)
    const dest=cells.filter(c=>dist(c)<138 && !W.blocker(obstacles,c,o))
      .sort((a,b)=>dist(a)-dist(b))[0]
    zoneProps['part-'+o.id]={
      name:o.label||p.label,label:'Inspect '+(o.label||p.label),
      examine:'A clasp holds the lid shut.',
      x:rect.x+rect.w/2,y:rect.y+rect.h/2,hit:[rect.w*.85,rect.h*.74],
      anchor:dest?[dest.x,dest.y]:[o.x,o.y],
      accessible:!!dest
    }
  }
  return {
    id:'mapper-'+map.id,title:map.title.replace(/[&<>]/g,''),width:map.width,height:map.height,actorSize:148,
    start:[scene.start.x,scene.start.y], gridYStart:map.hexY,
    zoneActors:[],zoneProps,buildings:[],exits:[],walls:[],
    blockedPolys:sight.map(a=>a.poly.map(p=>[p.x,p.y])),
    solidPolys:sight.map((_,i)=>i),
    mapper:{cells,cellAt,enqueue:visual.enqueue,scene,reveal:visual.reveal}
  }
}

export async function mount(host,doc,kit,back) {
  const scene=W.compile(doc,kit.reg)
  const visual=artwork(scene,kit.art)
  const zone=zoneFor(scene,visual)
  const frame=document.createElement('iframe')
  frame.title='Servants playtest'
  const loaded=new Promise((ok,fail)=>{
    frame.onload=ok
    frame.onerror=()=>fail(Error('Cannot load the local game entry point'))
  })
  frame.src='../playtest.html?motionLab=1'
  host.replaceChildren(frame)
  // Only the ground cache feeds #plate. Walls, scenery and the roof go
  // through the live engine every frame, including the feet-sorted player.
  const plate=new Promise(resolve=>visual.base.toBlob(resolve))
  await loaded
  if (!frame.isConnected) return
  await frame.contentWindow.startMapperPlay(zone,await plate,back)
  if (frame.isConnected) frame.contentWindow.focus()
}
