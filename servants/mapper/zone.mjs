import {verticalItem,samePanel,approach as faceOf} from './vertical.mjs'
import {oreWeapons} from './content.mjs'
// The adapter provides the game's ordinary zone, grid, combatants and markers.
// It never simulates walking, attack timing or damage in the editor.
import {transfer} from './transfer.mjs'
import {sections,localPath} from './borders.mjs'
import {actorHeight,nearestSurvey} from './survey/grid.mjs'
import {cameraFence} from './survey/camera.mjs'
import {curtains} from './steam.mjs'
import * as W from './world.mjs'
import {effective,workSide} from './survey/furniture.mjs'
import {activeLight,illuminate,nightCover,targetLight} from './lighting.mjs'
import {diagnostic} from './viewport.mjs'
import {channels} from './spatial.mjs'
import {artwork,orderDrawables,roofAt,depth} from './render.mjs'

export function destination(e) {
  const {o,p,dx,dy}=e
  // A directional action needs the same intrinsic face for path selection
  // and the final reach check. Leave legacy all-side fittings alone.
  if(p.survey&&o.action&&o.fitting&&effective(o).faces.length<6)
    return {x:o.x,y:o.y,id:o.id,fitting:o.fitting}
  // A supported survey fitting can present its working face toward one
  // of the two near hexes. The usual reach and obstruction tests still
  // apply. Do not offset artwork, firing geometry or passage controls.
  if(p.survey&&!o.door&&!o.action&&(o.workingEdge===1||o.workingEdge===-1))
    return {x:o.x+32*o.workingEdge,y:o.y+25,id:o.id}
  if(!o.door||p.survey)return {x:o.x,y:o.y,id:o.id}
  const k=(p.opening[0]+p.opening[1])/2
  return {x:o.x+dx*k,y:o.y+dy*k,id:o.id}
}
// An ordinary, inspectable burial site may be dug. A marker reused
// for a different purpose and an authored action keep their own meaning.
// Requiring both the catalog class and the object noun excludes incidental
// matches in descriptions, such as a door near a grave or a bank of gravel.
export function burialSite({o,p}){
  return !!(o.examine&&!o.action&&!o.container&&!o.door&&!o.lock&&!o.trap&&
    p.tags?.includes('grave')&&p.tags.includes('cemetery')&&
    /\b(?:grave|graves|burial site|tomb)\b/i.test(o.label||p.label||''))
}
function props(scene){
  const items=Object.create(null)
  for(const e of scene.groundObjects) {
    const {o,p,rect:r}=e
    if(!o.container&&!o.door&&!o.action&&!o.examine)continue
    const goal=destination(e)
    const dest=W.approach(scene,goal)
    const name=o.label||p.label
    const doorNote=p.survey&&o.door&&(o.door.open?'The door stands open.':o.door.locked?'The door is locked.':'The door is shut.')
    const v=o.door?(o.door.open?'Close ':'Open '):o.action?.verb||'Inspect '
    const w=o.door&&p.survey?Math.max(40,Math.min(r.w*.82,94)):o.door?Math.max(42,Math.abs(e.dx)*(p.opening[1]-p.opening[0])*.84):r.w*.85
    const h=o.door?130:r.h*.74
    items['part-'+o.id]={
      name,label:o.fitting&&o.action&&!scene.map.survey?.source?v.trimEnd()+' '+name:v+name,examine:o.examine||doorNote||'A clasp holds the lid shut.',
      x:o.door?goal.x:r.x+r.w/2,y:o.door?goal.y-74:r.y+r.h/2,
      hit:[w,h],anchor:dest?[dest.x,dest.y]:[goal.x,goal.y],
      accessible:!!dest,subject:o.id,goal,look:!o.door&&!o.action&&!o.container,grave:burialSite(e)
    }
  }
  for(const e of scene.map.exits||[]){
    if(e.vertical){
      // One physical control, multiple directed destinations.
      if(e.vertical.method==='lift'&&scene.map.exits.find(a=>samePanel(a,e))!==e)continue
      items['way-'+e.id]=verticalItem(scene,e)
      continue
    }
    const goal=W.hex(scene.map,...e.cell)
    items['way-'+e.id]={name:e.label,label:'Travel · '+e.label,examine:e.examine||e.label,exit:e,
      x:goal.x,y:goal.y-5,hit:[78,53],anchor:[goal.x,goal.y],goal,subject:e.id}
  }
  return items
}

function crossing(ctx,m,e){
  const {x,y}=W.hex(m,...e.cell)
  ctx.save()
  ctx.translate(x,y);ctx.scale(1,.47)
  ctx.lineWidth=3;ctx.strokeStyle='#f7d997cf';ctx.fillStyle='#2d352ac0'
  ctx.beginPath()
  for(let i=0;i<6;i++)ctx.lineTo(38*Math.sin(i*Math.PI/3),38*Math.cos(i*Math.PI/3))
  ctx.closePath();ctx.fill();ctx.stroke()
  ctx.strokeStyle='#ffe3a8';ctx.lineWidth=5;ctx.lineJoin='round'
  const angle=e.bearing??(x<m.width*.25?Math.PI:y<m.height*.25?-Math.PI/2:y>m.height*.75?Math.PI/2:0)
  ctx.rotate(angle)
  for(const start of [-11,2]){
    ctx.beginPath();ctx.moveTo(start,-14);ctx.lineTo(start+13,0);ctx.lineTo(start,14);ctx.stroke()
  }
  ctx.restore()
}

// A small authored record maps to the same combatant shape as district NPCs.
export function actorSource(a){
  const st=a.stats||{},skill=a.skills||{}
  return {id:a.id,name:a.name,role:a.role,x:a.x,y:a.y,skin:a.skin||'Peasant',appearance:a.appearance||'',
    scale:a.scale||.96,dir:a.dir??2,examine:a.examine||a.name,fieldSpec:{
      hp:a.hp??(15+3*(st.endurance??5)),ac:a.ac??(st.agility??6),dt:a.dt||0,dr:a.dr||0,
      perception:st.perception,agility:st.agility,endurance:st.endurance,apMax:5+Math.floor((st.agility??6)/2),
      profile:a.profile,runAway:a.runAway,load:a.load,fieldAmmo:a.fieldAmmo,minToHit:a.minToHit,
      minHP:a.minHP,calledFrequency:a.calledFrequency,preference:a.preference,reckless:a.reckless,
      stats:{...st},skills:{...skill},weapon:a.weapon||null,skill:skill[oreWeapons.includes(a.weapon)?'bigGuns':a.weapon==='spear'?'meleeWeapons':a.weapon?'smallGuns':'unarmed']??55,flee:a.ai==='flee',brawler:a.ai==='guard',
      hostile:a.ai==='hostile'||a.hostile||false,loot:{...a.bag},caps:a.caps||0,xp:a.xp??0,faction:a.faction||'neutral'
    }}
}

// A follower may finish a stride in a single-file doorway even though
// there is room to stand beside it. Test the floor graph, not a roof or
// a painted jamb. Cache only the topology, never the people or orders.
export function passingPlace(scene,edges=[]){
  const exits=new Set((scene.map.exits||[]).map(e=>scene.at(W.hex(scene.map,...e.cell))))
  for(const e of edges)for(const c of e.tiles)exits.add(c)
  const cuts=new Map()
  const mustClear=c=>{
    if(exits.has(c))return true
    if(!cuts.has(c)){
      const [first,...rest]=c.near
      // Usually the neighbors already form a ring. Only explore beyond
      // it where a wall or a turn could really disconnect them.
      const other=rest.filter(n=>!first.near.includes(n))
      let separates=false
      if(other.length){
        const near=W.paths(first,{blocked:c,limit:3}).prev
        if(other.some(n=>!near.has(n))){
          const all=W.paths(first,{blocked:c}).prev
          separates=other.some(n=>!all.has(n))
        }
      }
      cuts.set(c,separates)
    }
    return cuts.get(c)
  }
  return (cp,leader,gap,clear,range,actors)=>{
    const from=scene.at(cp)
    if(!from||!mustClear(from))return
    const held=W.occupancy(scene,actors())
    // Stay on the leader's side and within stopping distance. Otherwise
    // the next ordinary follow tick would pull us right back into the gap.
    let pocket,best=Infinity
    for(const c of from.near){
      const distance=range(c,leader)
      if(distance<=.62||distance>gap+.18||held.has(c)||mustClear(c)||!clear(c,cp)||
         scene.trace(cp,c,'move')||scene.trace(c,leader,'move'))continue
      const delta=Math.abs(distance-gap)
      if(delta<best){pocket=c;best=delta}
    }
    return pocket
  }
}

export function zoneFor(scene,visual,art) {
  const {map}=scene
  const zone={
    id:'mapper-'+map.id,title:map.title.replace(/[&<>]/g,''),width:map.width,height:map.height,actorSize:actorHeight,
    start:[scene.start.x,scene.start.y],gridYStart:map.hexY,
    indoor:!!map.indoor,zoneActors:map.spatial?(map.actors||[]).map(actorSource):[],buildings:[],exits:[],walls:[],
    mapper:{}
  }
  const m=zone.mapper
  m.transfer=transfer
  if(map.survey){
    m.nearest=nearestSurvey()
    m.limitView=cameraFence(map,scene.allCells)
  }
  const mist=m.mist=map.steam?.length?curtains(map.steam):null
  function refresh(){
    m.cells=map.spatial?scene.allCells:scene.cells
    m.scene=scene
    // Standalone projects can also opt into a single step tile. Its
    // destination is still an order, never an automatic position check.
    const steps=(map.exits||[]).filter(e=>e.step&&!map.borders?.some(q=>q.link===e))
      .map(link=>({link,cell:link.cell,id:link.id,label:link.label,kind:'town'}))
    if(map.borders?.length||steps.length){
      zone.exits=sections(scene,[...map.borders||[],...steps])
      m.limitView?.setCrossings(zone.exits)
      m.localPath=(a,b,blocked)=>localPath(scene,m.actors(),zone.exits,a,b,blocked)
    }
    if(map.roadGrids!==undefined&&!map.exits.every(link=>link.vertical||zone.exits.some(e=>e.link===link&&e.street)))
      throw Error('Missing street grid')
    if(map.spatial)m.passingPlace=passingPlace(scene,zone.exits)
    m.reveal=visual.reveal
    m.container=visual.container
    m.fixtureImage=id=>{
      const e=scene.ids.get(id),data=art.get(e?.p.id)
      return (e?.source&&data?.registered||data)?.image
    }
    m.lighting=activeLight(scene)
    if(m.lighting)m.targetLight=t=>m.ambient?targetLight(scene,t,m.ambient()):undefined
    if(map.watch)m.nightCover=target=>nightCover(scene,target,m.ambient?.())
    if(visual.base?.underlay)m.underlay=visual.base.underlay
    m.enqueue=(list,ctx,hero,dt,frame)=>{
      m.frame=frame
      visual.enqueue(list,ctx,hero,dt,false,frame,m.ambient?.().flags||null)
      mist?.draw(list,ctx)
      if(map.roadGrids===undefined)for(const exit of map.exits||[])if(!exit.vertical&&!zone.exits.some(e=>e.link===exit))list.push({y:-.1,draw:()=>crossing(ctx,map,exit)})
    }
    m.trace=mist?((a,b,k,o)=>mist.trace(a,b,k,scene.trace(a,b,k,o))):scene.trace
    m.cellAt=(x,y)=>{
      if(W.blocker(scene.solids,{x,y}))return null
      const c=scene.at({x,y})
      return map.spatial||scene.cells.includes(c)?c:null
    }
    zone.zoneProps=props(scene)
    for(const edge of zone.exits)if(edge.link){
      const tile=scene.at(edge)
      Object.assign(zone.zoneProps['way-'+edge.id],{x:tile.x,y:tile.y,goal:tile,anchor:[tile.x,tile.y],
        // Keep keyboard travel. A pointer-sized button stole the midpoint
        // from the green area and reported USE rather than the road label.
        hit:map.streetBounds&&edge.street?[0,0]:[84,128/3],border:edge})
    }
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
      if(m.lighting&&m.ambient){
        const {minute,flags}=m.ambient()
        illuminate(ctx,scene,m.reveal,minute,flags,m.frame)
      }
      if(m.display)diagnostic(ctx,scene,1,m.display,actor.cell,W.occupancy(scene,m.actors()))
    }
    m.animating=()=>visual.advanceDue?.()||mist?.live||[...m.reveal.values()].some(v=>v>0&&v<1)||[...visual.behind.values()].some(v=>v>0&&v<.98)
    m.actors=()=>[]
    // Include reserved worker and follower steps before accepting a Push.
    m.stepOccupancy=()=>W.occupancy(scene,m.actors().map(a=>m.workday?.moving(a)||a))
    m.path=(a,b,blocked)=>W.route(a,b,{blocked,occupied:W.occupancy(scene,m.actors())})||[]
    m.talk=(actor,start)=>W.approach(scene,actor,start,W.occupancy(scene,m.actors()),null,true)
    m.approach=(item,start)=>item.exit?.vertical?faceOf(scene,item.exit,W.occupancy(scene,m.actors())):item.exit?scene.at(item.goal):W.approach(scene,item.goal,start,W.occupancy(scene,m.actors()))
    m.closeTo=(item,p)=>item.exit?.vertical?p.cell===faceOf(scene,item.exit):item.exit?p.cell===scene.at(item.goal):
      workSide(item.goal,p)&&Math.hypot(p.x-item.goal.x,(p.y-item.goal.y)*1.45)<138&&
      !scene.trace(p,item.goal,'interact',item.subject)
    m.hidden=(t)=>{
      if(!t||t.goal&&scene.ids.get(t.subject)?.o.door)return false
      const group=scene.roofCells.get(W.roomAddress(map,t.goal||t))
      // Use the same floor boundary as roofAt. An eave above the
      // pavement must not cull a walking resident or their marker.
      if(group&&!t.goal&&scene.entrance&&!scene.entrance(group,t))return false
      return !!group&&(m.reveal.get(group)??0)<.18
    }
    const coverHeight=map.survey?125:94
    m.covered=(a)=>{
      for(const e of scene.view(a.x,a.y-coverHeight-6,a.x,a.y)){
        const r=e.rect
        if((e.o.effectFlag||e.o.effectUnless||e.o.coveredBy)&&!W.visiblePiece(e.o,m.ambient?.().flags))continue
        if(e.p.flat || e.o.cutaway&&m.reveal.get(e.group)>.85)continue
        if(a.x>=r.x&&a.x<=r.x+r.w&&a.y>=r.y&&a.y-coverHeight<=r.y+r.h&&a.y<depth(e,a))return true
      }
      return false
    }
    m.setBarrier=(piece,on)=>{
      const objects=scene.map.objects.filter(o=>o.id!==piece.id)
      if(on)objects.push(piece)
      scene=W.compile({...scene.map,objects},scene.reg,scene)
      visual=artwork(scene,art,visual)
      refresh()
    }
    m.changeFixture=(id,actors)=>{
      scene=W.changeFixture(scene,id,actors)
      visual=artwork(scene,art,visual)
      refresh()
    }
    m.changeDoor=(id,open,actors)=>{
      scene=W.changeDoor(scene,id,open,actors)
      // No static terrain change. Keep the same plate, cutaway state and sprites.
      visual=artwork(scene,art,visual)
      visual.slide(scene.ids.get(id))
      refresh()
    }
    m.roomAt=actor=>[...roofAt(scene,actor)][0]
  }
  return zone
}
