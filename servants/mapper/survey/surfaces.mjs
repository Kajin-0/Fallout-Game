// Only visible floor blocks need full resolution. Keep the floor in the
// ground layer, before actors, route markers, interaction masks and roofs.
import {soilPrint} from './soil-print.mjs'
import {ridge} from './grid.mjs'

export function citySurvey(map){
  return ['vctyctyd','vctydwtn','vctycocl','vctyvlt'].includes(map.survey?.source)
}

function paintFor(map,art){
  const city=citySurvey(map)
  const soil=map.landscape?.soilEdges===1&&!map.survey?.source&&!map.district&&!map.indoor
  return id=>{
    const cut=art.get(id)
    return soil?soilPrint(cut?.image):city&&cut?.city||cut?.image
  }
}

function canvas(w,h) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c
}
const sx=84/32, sy=32/12
// Original source tiles have complementary integer edges. The kit's
// antialiased diamonds use the Mapper's half-pixel bleed on shared seams.
function lay(g,img,x,y,source){
  if(source)g.drawImage(img,x,y,80,36)
  else g.drawImage(img,x-.625,y-.5,81.25,37)
}
// A hand-painted floor can use a kit cut with a chipped corner. Back the
// diamond with its own material before applying the unmodified top. Never
// close a deliberate hole in a source tile or a roof.
const floorCuts=new WeakMap()
function backedFloor(image){
  let cut=floorCuts.get(image)
  if(cut)return cut
  cut=canvas(image.width,image.height)
  const g=cut.getContext('2d')
  g.drawImage(image,0,0)
  g.globalCompositeOperation='destination-over'
  g.scale(cut.width/80,cut.height/36)
  g.beginPath()
  g.moveTo(0,12);g.lineTo(48,0);g.lineTo(80,24);g.lineTo(32,36)
  g.closePath();g.clip()
  g.drawImage(image,-12,-5.4,104,46.8)
  floorCuts.set(image,cut)
  return cut
}
const viewOf=g=>{
  const m=g.getTransform()
  return {x:-m.e/m.a,y:-m.f/m.d,r:(g.canvas.width-m.e)/m.a,b:(g.canvas.height-m.f)/m.d}
}

// One already-composited floor per live viewport. Retaining it on
// the drawing context avoids a full screen allocation per visited block.
const views=new WeakMap()
export function ground(scene,art){
  const {map}=scene
  const paint=paintFor(map,art)
  const canvasStub=canvas(1,1)
  const [x0,y0]=map.origin, w=384,h=288
  const index=new Map(),cache=new Map()
  const scale=Object.values(map.terrain).some(id=>paint(id)?.width>80)?2:1
  for(const [uv,id] of Object.entries(map.terrain)){
    const [u,v]=uv.split(',').map(Number)
    const x=48*u+32*v,y=24*v-12*u-12
    for(let i=Math.floor((x-1)/w);i<=Math.floor((x+80)/w);i++)
      for(let j=Math.floor((y-1)/h);j<=Math.floor((y+36)/h);j++){
        const name=i+','+j
        if(!index.has(name))index.set(name,[])
        index.get(name).push([x-i*w,y-j*h,id])
      }
  }
  function patch(key,entries){
    let plate=cache.get(key)
    cache.delete(key)
    if(!plate){
      plate=canvas((w+2)*scale,(h+2)*scale)
      const g=plate.getContext('2d')
      g.scale(scale,scale)
      g.imageSmoothingEnabled=false
      g.fillStyle='#100f0c';g.fillRect(0,0,w+2,h+2)
      for(const [x,y,id] of entries){
        const tile=paint(id)
        if(!tile)continue
        const source=scene.reg.get(id).survey
        lay(g,source?tile:backedFloor(tile),x+1,y+1,source)
      }
    }
    if(cache.size>=(scale>1?16:32))cache.delete(cache.keys().next().value)
    cache.set(key,plate)
    return plate
  }
  let overview
  function small(){
    if(!overview){
      overview=canvas(Math.ceil(map.width/sx/4),Math.ceil(map.height/sy/4))
      const g=overview.getContext('2d')
      for(const [uv,id] of Object.entries(map.terrain)){
        const [u,v]=uv.split(',').map(Number)
        const img=paint(id)
        if(img)g.drawImage(img,Math.floor((x0/sx+48*u+32*v)/4)-.4,Math.floor((y0/sy+24*v-12*u-12)/4)-.4,20.8,9.8)
      }
    }
    return overview
  }
  canvasStub.surveyFloor=g=>{
    const q=viewOf(g)
    g.save()
    g.fillStyle='#100f0c'
    g.fillRect(q.x,q.y,q.r-q.x,q.b-q.y)
    if(g.getTransform().a<.21){
      const img=small()
      g.drawImage(img,0,0,img.width*4*sx,img.height*4*sy)
    }else{
      const dx=w*sx,dy=h*sy
      for(let i=Math.floor((q.x-x0)/dx);i<=Math.floor((q.r-x0)/dx);i++)
        for(let j=Math.floor((q.y-y0)/dy);j<=Math.floor((q.b-y0)/dy);j++){
          const key=i+','+j,entries=index.get(key)
          if(entries)g.drawImage(patch(key,entries),scale,scale,w*scale,h*scale,x0+i*dx-.25,y0+j*dy-.25,dx+.5,dy+.5)
        }
    }
    g.restore()
  }
  // The play surface uses an integer translation, unlike editor zoom.
  // Flatten the static terrain once there. Actors, lighting, roofs,
  // exit markers and effects remain live in their own draw order.
  canvasStub.underlay=g=>{
    const {width:w,height:h}=g.canvas, m=g.getTransform()
    const x=m.e,y=m.f
    if(m.a!==1||m.d!==1||m.c||m.b||!Number.isInteger(x)||!Number.isInteger(y)||
       w*h>2560*1152)return canvasStub.surveyFloor(g)
    let view=views.get(g)
    if(!view||view.img.width!==w||view.img.height!==h){
      view={img:canvas(w,h)}
      views.set(g,view)
    }
    if(view.x!==x||view.y!==y||view.stub!==canvasStub){
      const local=view.img.getContext('2d')
      local.setTransform(1,0,0,1,x,y)
      local.imageSmoothingQuality=g.imageSmoothingQuality
      canvasStub.surveyFloor(local)
      Object.assign(view,{x,y,stub:canvasStub})
    }
    g.drawImage(view.img,-x,-y)
  }
  return canvasStub
}

export function tops(scene,art){
  const paint=paintFor(scene.map,art)
  const groups=new Map()
  for(const e of scene.roofs){
    let part=groups.get(e.group)
    if(!part){
      part={x:Infinity,y:Infinity,r:-Infinity,b:-Infinity,tiles:[]}
      groups.set(e.group,part)
    }
    const {x,y}=e.o
    part.x=Math.min(part.x,x)
    part.y=Math.min(part.y,y-ridge-32)
    part.r=Math.max(part.r,x+210)
    part.b=Math.max(part.b,y-ridge+64)
    part.tiles.push(e)
  }
  for(const part of groups.values()){
    const {x,y,r,b,tiles}=part
    const scale=tiles.some(e=>e.p.coat||!e.p.survey||paint(e.p.id)?.width>80)&&(r-x)*(b-y)<9e6?2:1
    const top=part.top=canvas(scale*Math.round((r-x)/sx),scale*Math.round((b-y)/sy))
    const g=top.getContext('2d')
    g.scale(scale,scale)
    g.imageSmoothingEnabled=false
    for(const e of tiles){
      const img=paint(e.p.id)
      if(img)lay(g,img,Math.round((e.o.x-x)/sx),Math.round((e.o.y-ridge-32-y)/sy),e.p.survey)
    }
    part.w=r-x;part.h=b-y
    delete part.tiles
  }
  return groups
}
