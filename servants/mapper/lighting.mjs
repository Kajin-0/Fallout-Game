// One reduced-resolution mask per live scene, in floor pixels. Only scattered
// light is low frequency. Actors, plates and roofs retain their original detail.
import {visiblePiece,roomAddress,clamp,contains,diamond,ROOF,unproject,axes} from './world.mjs'
import {surface,fascia} from './render.mjs'

export const hues={honey:'255,173,71',cool:'96,210,222',soft:'255,226,162',red:'255,65,35'}
const cache=new WeakMap()
export function grade(minute,interior){
  if(interior)return {dark:.37,warm:0,lamps:.91}
  const t=(minute%1440+1440)%1440
  const twilight=clamp(Math.max((480-t)/145,(t-1030)/180),0,1)
  return {dark:.57*twilight,warm:Math.sin(twilight*Math.PI)*.18,lamps:twilight}
}
export function activeLight(scene){
  return scene.map.spatial&&(scene.map.lighting??scene.entries.some(e=>e.o.lamp))
}
// A searchlight has one fan on the ground. The same clipped triangles
// are used for the mask and for ranged fire from either side of a watch.
const beams=new WeakMap()
export function emission(scene,e){
  const {o,rect:r,anchor}=e,l=o.lamp
  const [u,v]=l.source||[.5,.3]
  const bulbX=r.x+u*r.w,y=r.y+v*r.h
  // Registered street arms throw an independent pool onto the carriageway.
  // Existing room lights, beams and cave markers retain their old origin.
  const x=l.throw?anchor.x+l.throw[0]:bulbX
  const position={x,y:anchor.y+(l.throw?.[1]??0)}
  const room=o.onRoof||o.cutaway?null:scene.roofCells.get(roomAddress(scene.map,anchor))
  const reach=l.radius
  // Directional ground spill shares the measured light layer. A ray stops
  // short of solid scenery and is attenuated by glass, wire and low cover.
  const skirt=[]
  const [angle,width]=l.beam||[180,360]
  if(l.beam)skirt.push(position)
  for(let i=0;i<(l.beam?65:64);i++){
    const a=(angle+width*(i/64-.5))*Math.PI/180,dx=reach*Math.cos(a),dy=.64*reach*Math.sin(a)
    const wall=scene.trace(position,{x:x+dx,y:position.y+dy},'light',o.id)
    const f=wall?1-wall.opacity*(1-wall.t):1
    skirt.push({x:x+dx*f,y:position.y+dy*f})
  }
  return {o,l,x,y,bulbX,ground:position.y,skirt,room,outer:o.onRoof||o.cutaway?o.group:null}
}
function emitter(scene,e){
  const lamp=emission(scene,e),clip=new Path2D()
  // Source sits above the projected ground origin. Only the visible fan
  // starts at the glass. Wall clipping and exposure use floor coordinates.
  if(lamp.l.beam)clip.moveTo(lamp.x,lamp.y)
  for(const p of lamp.skirt.slice(lamp.l.beam?1:0))clip.lineTo(p.x,p.y)
  clip.closePath()
  return {...lamp,clip}
}
const live=(map,l,f)=>!(l.enable&&!f[l.enable]||map.outage&&f[map.outage]&&!l.backup||l.outage&&f[l.outage])
export function nightCover(scene,target,ambient){
  if(!ambient?.flags[scene.map.watch]||grade(ambient.minute,false).dark<.35||!Number.isFinite(target.x+target.y))return 0
  if(!beams.has(scene))beams.set(scene,scene.entries.filter(e=>e.o.lamp?.beam).map(e=>emission(scene,e)))
  for(const {o,l,skirt} of beams.get(scene)){
    if(!visiblePiece(o,ambient.flags)||!live(scene.map,l,ambient.flags))continue
    for(let i=1;i<skirt.length-1;i++)if(contains([skirt[0],skirt[i],skirt[i+1]],target))return 0
  }
  return 12
}
// Sample the authored ground pool and clipped beams, independently of
// camera cutaways and render timing. Light at the shooter's feet does not
// change the target's exposure. Survey pins share the visual mask's data.
export function targetLight(scene,target,{minute,flags={}}){
  const sky=grade(Math.floor(minute/4)*4,scene.map.indoor)
  let darkness=sky.dark
  if(!darkness)return 65536
  for(const {o,l,x,ground,skirt,room} of mask(scene).lights){
    if(!visiblePiece(o,flags)||!live(scene.map,l,flags))continue
    if(room&&scene.roofCells.get(roomAddress(scene.map,target))!==room)continue
    const reach=Math.hypot(x-target.x,(ground-target.y)/.64)/l.radius
    if(reach>1||!contains(skirt,target))continue
    const falloff=reach<=.38?1-.48*reach/.38:.52*(1-reach)/.62
    darkness*=1-Math.min(1,l.strength*sky.lamps*falloff)
    if(l.beam)darkness*=.62
  }
  return Math.round(65536*(1-darkness))
}
function glow(g,x,y,w,h,color,power){
  if(power<.002)return
  g.save()
  g.translate(x,y);g.scale(w,h)
  const falloff=g.createRadialGradient(0,0,0,0,0,1)
  falloff.addColorStop(0,'rgba('+color+','+Math.min(1,power)+')')
  falloff.addColorStop(.38,'rgba('+color+','+power*.52+')')
  falloff.addColorStop(1,'rgba('+color+',0)')
  g.fillStyle=falloff
  g.fillRect(-1,-1,2,2)
  g.restore()
}
// Roof art is projected above its footprint. A searchlight behind a house
// can reach a walkable tile whose screen position falls on a closed roof.
// Mask the beam in the image while preserving the ground rays used for fire.
function covers(scene){
  const [U,V]=axes(scene.map)
  const drops=fascia(scene),groups=new Map()
  for(const e of scene.roofs){
    if(!groups.has(e.group))groups.set(e.group,[])
    groups.get(e.group).push(e)
  }
  return Array.from(groups,([id,panels])=>{
    const outer=new Path2D(),inner=new Path2D()
    outer.rect(0,0,scene.map.width,scene.map.height)
    const anchors=new Set(panels.map(e=>e.o.x+','+e.o.y))
    const add=points=>{
      for(const path of [outer,inner]){
        path.moveTo(points[0].x,points[0].y)
        for(const p of points.slice(1))path.lineTo(p.x,p.y)
        path.closePath()
      }
    }
    const drop=drops.get(id)
    for(const {o} of panels){
      const corners=diamond(scene.map,...unproject(scene.map,o),ROOF)
      add(corners)
      if(!drop)continue
      for(const [k,[i,j]] of [[2,V],[3,[-U[0],-U[1]]]]){
        if(anchors.has((o.x+i)+','+(o.y+j)))continue
        const a=corners[k],b=corners[(k+1)%4]
        add([a,b,{x:b.x,y:b.y+drop},{x:a.x,y:a.y+drop}])
      }
    }
    return {id,outer,inner}
  })
}
// A cave light marker has no visible frame, housing or luminous bulb.
// Keep the normal ray and occlusion tests, anchored at the actual hex.
function floorLight(scene,[tile,distance,power]){
  const k=199-tile%200,u=k>>1,v=Math.floor(tile/200)
  const x=411+126*u+84*(k&1)+42*v,y=3584+32*(v-u)
  const lamp={radius:distance*84,strength:Math.min(1,power/65536),color:'soft',pool:true}
  return emitter(scene,{o:{lamp},anchor:{x,y},rect:{x,y,w:0,h:0}})
}
function mask(scene){
  let m=cache.get(scene)
  if(!m){
    const {width:w,height:h}=scene.map
    // Large surveyed scenes only use this mask for low-frequency light.
    const divisor=scene.map.highland||scene.map.ruin?6:3
    const image=surface(Math.ceil(w/divisor),Math.ceil(h/divisor))
    const g=image.getContext('2d')
    g.scale(image.width/w,image.height/h)
    m={g,image,lights:scene.entries.filter(e=>e.o.lamp).map(e=>emitter(scene,e))}
    if(scene.map.highland)for(const pin of scene.map.survey.lightPins||[])m.lights.push(floorLight(scene,pin))
    m.covers=m.lights.some(e=>e.l.beam)?covers(scene):[]
    cache.set(scene,m)
  }
  return m
}
function draw(scene,m,sky,lights,cuts){
  const {width,height}=scene.map,{g}=m
  g.clearRect(0,0,width,height)
  g.fillStyle='rgba(8,17,40,'+sky.dark+')'
  g.fillRect(0,0,width,height)
  if(sky.warm>.001){
    g.fillStyle='rgba(235,112,44,'+sky.warm+')'
    g.fillRect(0,0,width,height)
  }
  for(let i=0;i<lights.length;i++){
    const {l,x,y,bulbX,ground,clip}=m.lights[i]
    const strength=lights[i]*sky.lamps*l.strength
    if(strength<.01)continue
    const r=l.radius,c=hues[l.color],bulb=l.beam?100:r
    // Carve out the sky grade over the illuminated floor and the fixture.
    // The raised source has a smaller halo than its pool at ground level.
    g.save()
    g.clip(clip)
    const shine=()=>{
      g.globalCompositeOperation='destination-out'
      if(l.beam){g.fillStyle='rgba(0,0,0,.38)';g.fill(clip)}
      glow(g,x,ground,r,.64*r,'0,0,0',strength)
      g.globalCompositeOperation='source-over'
      glow(g,x,ground,r,.64*r,c,strength*(l.beam?.25:.235))
      if(l.beam){g.fillStyle='rgba('+c+',.048)';g.fill(clip)}
    }
    if(l.beam&&cuts.length){
      // Only the handful of lamp or cutaway changes rebuild the mask.
      g.save()
      for(const [j,cut] of cuts.entries())if(cut<1)g.clip(m.covers[j].outer,'evenodd')
      shine()
      g.restore()
      for(const [j,cut] of cuts.entries())if(cut>0&&cut<1){
        g.save()
        g.clip(m.covers[j].inner,'evenodd')
        g.globalAlpha=cut
        shine()
        g.restore()
      }
    }else shine()
    g.restore()
    g.globalCompositeOperation='destination-out'
    if(l.pool)continue
    glow(g,bulbX,y,bulb*.33,bulb*.33,'0,0,0',strength*.94)
    g.globalCompositeOperation='source-over'
    glow(g,bulbX,y,bulb*.45,bulb*.45,c,strength*.42)
    glow(g,bulbX,y,13,12,'255,244,205',strength*.87)
  }
}
// F5 moves an integer-sized actor canvas inside the world. Replaying the
// entire scaled map on that canvas can force a resample on every flush,
// even with a clip. Retain only its visible backing pixels at 1:1. Keep
// the original filter, source extent and world phase, including at edges.
// One reusable buffer per destination, never a reference to a retired map.
const windows=new WeakMap()
function composite(ctx,m,map,frame){
  if(frame&&ctx.getTransform&&ctx.canvas.width*ctx.canvas.height<=4096*2048){
    const {a,b,c,d,e,f}=ctx.getTransform()
    const {width,height}=ctx.canvas
    if(a===1&&d===1&&!b&&!c&&Number.isInteger(e)&&Number.isInteger(f)&&width&&height){
      let view=windows.get(ctx)
      if(!view||view.image.width!==width||view.image.height!==height){
        const image=surface(width,height)
        view={image,g:image.getContext('2d')}
        windows.set(ctx,view)
      }
      if(view.paint!==m.paint||view.x!==e||view.y!==f){
        const g=view.g
        g.clearRect(0,0,width,height)
        g.drawImage(m.image,e,f,map.width,map.height)
        view.paint=m.paint
        view.x=e
        view.y=f
      }
      ctx.drawImage(view.image,-e,-f)
      return
    }
  }
  // Editor zoom, transforms with fractional origins and large full maps.
  ctx.drawImage(m.image,0,0,map.width,map.height)
}
export function illuminate(ctx,scene,reveal,minute,flags={},frame){
  const {map}=scene
  const sky=grade(Math.floor(minute/4)*4,map.indoor)
  if(!sky.dark)return
  const m=mask(scene)
  const power=m.lights.map(({o,l,room,outer})=>{
    if(!visiblePiece(o,flags)||!live(map,l,flags))return 0
    const t=room?reveal.get(room)||0:outer?1-(reveal.get(outer)||0):1
    return Math.round(t*5)/5
  })
  const cuts=m.covers.map(o=>Math.round((reveal.get(o.id)||0)*5)/5)
  const key=sky.dark+'/'+power.join(',')+'/'+cuts.join(',')
  if(key!==m.key){
    draw(scene,m,sky,power,cuts)
    m.key=key
    // A new compiled scene (door, barrier, moved fixture, edit or
    // transfer) needs a different token even at identical power and time.
    m.paint={}
  }
  ctx.save()
  if(frame){ctx.beginPath();ctx.rect(frame.x,frame.y,frame.r-frame.x,frame.b-frame.y);ctx.clip()}
  ctx.imageSmoothingEnabled=true
  composite(ctx,m,map,frame)
  ctx.restore()
}
