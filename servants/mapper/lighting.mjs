// One reduced-resolution mask per live scene, in floor pixels. Only scattered
// light is low frequency. Actors, plates and roofs retain their original detail.
import {address,clamp} from './world.mjs'
import {surface} from './render.mjs'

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
function emitter(scene,e){
  const {o,rect:r,anchor}=e,l=o.lamp
  const [u,v]=l.source||[.5,.3]
  const x=r.x+u*r.w,y=r.y+v*r.h
  const position={x,y:anchor.y}
  const room=o.onRoof||o.cutaway?null:scene.roofCells.get(address(scene.map,anchor))
  const reach=l.radius
  // Directional ground spill shares the measured light layer. A ray stops
  // short of solid scenery and is attenuated by glass, wire and low cover.
  const skirt=[]
  for(let i=0;i<64;i++){
    const a=i*Math.PI/32,dx=reach*Math.cos(a),dy=.64*reach*Math.sin(a)
    const wall=scene.trace(position,{x:x+dx,y:position.y+dy},'light',o.id)
    const f=wall?1-wall.opacity*(1-wall.t):1
    skirt.push([x+dx*f,position.y+dy*f])
  }
  const clip=new Path2D()
  for(const [px,py] of skirt)clip.lineTo(px,py)
  clip.closePath()
  return {l,x,y,ground:position.y,clip,room,outer:o.onRoof||o.cutaway?o.group:null}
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
function mask(scene){
  let m=cache.get(scene)
  if(!m){
    const {width:w,height:h}=scene.map
    const image=surface(Math.ceil(w/3),Math.ceil(h/3))
    const g=image.getContext('2d')
    g.scale(image.width/w,image.height/h)
    m={g,image,lights:scene.entries.filter(e=>e.o.lamp).map(e=>emitter(scene,e))}
    cache.set(scene,m)
  }
  return m
}
function draw(scene,m,sky,lights){
  const {width,height}=scene.map,{g}=m
  g.clearRect(0,0,width,height)
  g.fillStyle='rgba(8,17,40,'+sky.dark+')'
  g.fillRect(0,0,width,height)
  if(sky.warm>.001){
    g.fillStyle='rgba(235,112,44,'+sky.warm+')'
    g.fillRect(0,0,width,height)
  }
  for(let i=0;i<lights.length;i++){
    const {l,x,y,ground,clip}=m.lights[i]
    const strength=lights[i]*sky.lamps*l.strength
    if(strength<.01)continue
    const r=l.radius,c=hues[l.color]
    // Carve out the sky grade over the illuminated floor and the fixture.
    // The raised source has a smaller halo than its pool at ground level.
    g.save()
    g.clip(clip)
    g.globalCompositeOperation='destination-out'
    glow(g,x,ground,r,.64*r,'0,0,0',strength)
    g.globalCompositeOperation='source-over'
    glow(g,x,ground,r,.64*r,c,strength*.235)
    g.restore()
    g.globalCompositeOperation='destination-out'
    glow(g,x,y,r*.33,r*.33,'0,0,0',strength*.94)
    g.globalCompositeOperation='source-over'
    glow(g,x,y,r*.45,r*.45,c,strength*.42)
    glow(g,x,y,13,12,'255,244,205',strength*.87)
  }
}
export function illuminate(ctx,scene,reveal,minute,flags={},frame){
  const {map}=scene
  const sky=grade(Math.floor(minute/4)*4,map.indoor)
  if(!sky.dark)return
  const m=mask(scene)
  const power=m.lights.map(({l,room,outer})=>{
    if((map.outage&&flags[map.outage]&&!l.backup)||(l.outage&&flags[l.outage]))return 0
    const t=room?reveal.get(room)||0:outer?1-(reveal.get(outer)||0):1
    return Math.round(t*5)/5
  })
  const key=sky.dark+'/'+power.join(',')
  if(key!==m.key){draw(scene,m,sky,power);m.key=key}
  ctx.save()
  if(frame){ctx.beginPath();ctx.rect(frame.x,frame.y,frame.r-frame.x,frame.b-frame.y);ctx.clip()}
  ctx.imageSmoothingEnabled=true
  ctx.drawImage(m.image,0,0,map.width,map.height)
  ctx.restore()
}
