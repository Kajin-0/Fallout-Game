// The adapter provides the game's ordinary zone, grid, combatants and markers.
// It never simulates walking, attack timing or damage in the editor.
import * as W from './world.mjs'
import {diagnostic} from './viewport.mjs'
import {channels} from './spatial.mjs'
import {artwork,orderDrawables,roofAt,depth} from './render.mjs'

export function destination(e) {
  const {o,p,dx,dy}=e
  if(!o.door)return {x:o.x,y:o.y,id:o.id}
  const k=(p.opening[0]+p.opening[1])/2
  return {x:o.x+dx*k,y:o.y+dy*k,id:o.id}
}
function props(scene){
  const items=Object.create(null)
  for(const e of scene.groundObjects) {
    const {o,p,rect:r}=e
    if(!o.container&&!o.door&&!o.action&&!o.examine)continue
    const goal=destination(e)
    const dest=W.approach(scene,goal)
    const name=o.label||p.label
    const v=o.door?(o.door.open?'Close ':'Open '):o.action?.verb||'Inspect '
    const w=o.door?Math.max(42,Math.abs(e.dx)*(p.opening[1]-p.opening[0])*.84):r.w*.85
    const h=o.door?130:r.h*.74
    items['part-'+o.id]={
      name,label:v+name,examine:o.examine||'A clasp holds the lid shut.',
      x:o.door?goal.x:r.x+r.w/2,y:o.door?goal.y-74:r.y+r.h/2,
      hit:[w,h],anchor:dest?[dest.x,dest.y]:[goal.x,goal.y],
      accessible:!!dest,subject:o.id,goal,look:!o.door&&!o.action&&!o.container
    }
  }
  return items
}

// A small authored record maps to the same combatant shape as district NPCs.
export function actorSource(a){
  const st=a.stats||{},skill=a.skills||{}
  return {id:a.id,name:a.name,x:a.x,y:a.y,skin:a.skin||'Peasant',appearance:a.appearance||'',
    scale:a.scale||.96,dir:a.dir??2,examine:a.examine||a.name,fieldSpec:{
      hp:a.hp??(15+3*(st.endurance??5)),ac:a.ac??(st.agility??6),dt:a.dt||0,dr:a.dr||0,
      perception:st.perception,agility:st.agility,endurance:st.endurance,apMax:5+Math.floor((st.agility??6)/2),
      weapon:a.weapon||null,skill:skill[a.weapon?'smallGuns':'unarmed']??55,flee:a.ai==='flee',brawler:a.ai==='guard',
      hostile:a.hostile||false,loot:{...a.bag},caps:a.caps||0,xp:a.xp??0,faction:a.faction||'neutral'
    }}
}

export function zoneFor(scene,visual,art) {
  const {map}=scene
  const zone={
    id:'mapper-'+map.id,title:map.title.replace(/[&<>]/g,''),width:map.width,height:map.height,actorSize:148,
    start:[scene.start.x,scene.start.y],gridYStart:map.hexY,
    zoneActors:map.spatial?(map.actors||[]).map(actorSource):[],buildings:[],exits:[],walls:[],
    mapper:{}
  }
  const m=zone.mapper
  function refresh(){
    m.cells=map.spatial?scene.allCells:scene.cells
    m.scene=scene
    m.reveal=visual.reveal
    m.enqueue=visual.enqueue
    m.trace=scene.trace
    m.cellAt=(x,y)=>{
      if(W.blocker(scene.solids,{x,y}))return null
      const c=scene.at({x,y})
      return map.spatial||scene.cells.includes(c)?c:null
    }
    zone.zoneProps=props(scene)
    zone.blockedPolys=scene.sight.map(a=>a.poly.map(p=>[p.x,p.y]))
    zone.solidPolys=scene.sight.map((_,i)=>i)
  }
  refresh()
  if(map.spatial){
    m.sort=orderDrawables
    m.cycleDebug=()=>{
      const options=['',...channels]
      m.display=options[(options.indexOf(m.display||'')+1)%options.length]
      return m.display
    }
    m.overlay=(ctx,actor)=>{
      if(m.display)diagnostic(ctx,scene,1,m.display,actor.cell,W.occupancy(scene,m.actors()))
    }
    m.animating=()=>[...m.reveal.values()].some(v=>v>0&&v<1)
    m.actors=()=>[]
    m.path=(a,b,blocked)=>W.route(a,b,{blocked,occupied:W.occupancy(scene,m.actors())})||[]
    m.approach=(item,start)=>W.approach(scene,item.goal,start,W.occupancy(scene,m.actors()))
    m.closeTo=(item,p)=>Math.hypot(p.x-item.goal.x,(p.y-item.goal.y)*1.45)<138&&
      !scene.trace(p,item.goal,'interact',item.subject)
    m.hidden=(t)=>{
      if(!t||t.goal&&scene.ids.get(t.subject)?.o.door)return false
      const group=scene.roofCells.get(W.address(map,t.goal||t))
      return !!group&&(m.reveal.get(group)??0)<.18
    }
    m.covered=(a)=>{
      for(const e of scene.view(a.x,a.y-100,a.x,a.y)){
        const r=e.rect
        if(e.p.flat || e.o.cutaway&&m.reveal.get(e.group)>.85)continue
        if(a.x>=r.x&&a.x<=r.x+r.w&&a.y>=r.y&&a.y-94<=r.y+r.h&&a.y<depth(e,a))return true
      }
      return false
    }
    m.changeDoor=(id,open,actors)=>{
      scene=W.changeDoor(scene,id,open,actors)
      // No static terrain change. Keep the same plate, cutaway state and sprites.
      visual=artwork(scene,art,visual)
      refresh()
    }
    m.roomAt=actor=>[...roofAt(scene,actor)][0]
  }
  return zone
}
