import {effective} from './survey/furniture.mjs'
import {prepareSoil,soilBytes} from './survey/soil-print.mjs'
import {plane,materialY} from './shell.mjs'
import {textures} from './textures.mjs'
import {actorHeight,kitX,kitY} from './survey/grid.mjs'
import {foreground} from './survey/foreground.mjs'
import {finishes,composite} from './survey/finishes.mjs'
import {ground as surveyFloor,tops as surveyRoofs,citySurvey} from './survey/surfaces.mjs'
import {bankEdge} from './excavation.mjs'
import {residency,workingSet} from './resources.mjs'
import {preparedKit} from './frontier/prepared.mjs'
import {visiblePiece,address,roomAddress,surveyRoofKey, prototypes, project, unproject, diamond, clamp, ROOF, heightOfRoof, contains} from './world.mjs'

export function surface(w,h) {
  const el = document.createElement('canvas')
  el.width=w
  el.height=h
  return el
}

// Ease authored dirt variants into the local packed-earth substrate.
// Stone, asphalt, boards and steel retain their hard edges.
function earth(image,rgba) {
  const w=image.width, h=image.height
  const c=surface(w,h), g=c.getContext('2d')
  const ink=g.createImageData(w,h)
  ink.data.set(rgba)
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const dx=x/w*160, dy=y/h*72-24
    const u=(48*dx-64*dy)/6144, v=(24*dx+96*dy)/6144
    const edge=clamp(Math.min(u,1-u,v,1-v)*4.5,0,1)
    ink.data[4*(y*w+x)+3]*=edge*edge*(3-2*edge)
  }
  g.putImageData(ink,0,0)
  return c
}

export async function loadKit(options={}) {
  const root = new URL('kit/',import.meta.url)
  const [response,supplement,index] = await Promise.all([
    fetch(new URL('catalog.json',root)),
    options.survey&&fetch(new URL('survey/pieces.json',root)),
    options.survey&&fetch(new URL('survey/index.json',root))])
  if (!response.ok) throw Error('Kit missing. Run the local Map.zip importer first.')
  const catalog = await response.json()
  const original=options.survey&&(options.original||new URL(location.href).searchParams.has('original'))
  // Keep the previously installed brush when viewing the unmodified kit.
  if(original)for(const p of catalog.pieces)if(p.reviewBase){
    Object.assign(p,p.reviewBase)
    if(p.frameFit)Object.assign(p.frameFit,{image:p.art,paint:p.rgbaSHA256})
  }
  if(options.survey) {
    if(!supplement.ok)throw Error('This installation needs the local map import.')
    catalog.pieces=catalog.pieces.concat(finishes(catalog,await supplement.json(),original))
  }
  // Districts copy resident entries into another Map (even across frames).
  // Store one compositor on those entries, not on the collection.
  const familyPaint=Object.values(catalog.registeredPaint||{}).some(r=>r.members)
  // A small editor session omits the historical catalog. It still needs
  // the moving strips to verify a declared replacement family.
  const reference=options.survey?await index.json():familyPaint?
    await fetch(new URL('survey/index.json',root)).then(r=>r.json()).catch(()=>null):null
  const visibility=reference?foreground(reference.foreground):null
  const table=!original&&catalog.registeredPaint
  const texture=textures(root,table,catalog.pieces,reference)
  const doors=new Map()
  async function leaf(name){
    const data=reference?.leaves?.[name]||reference?.fixtures?.[name]
    if(!data)return
    if(!doors.has(name)){
      const image=new Image()
      image.src='data:image/png;base64,'+data.png
      doors.set(name,image.decode().then(async()=>{
        const kind=reference.leaves?.[name]?'leaves':'fixtures'
        const ink=table?await texture(kind,name,image,[data.x,data.y],data.count):image
        return {image:ink,density:ink.width/image.width,...data}
      }))
    }
    return doors.get(name)
  }
  const reg = prototypes(catalog,original)
  preparedKit(reg,root,catalog.charterHash)
  // Keep unmodified image references by pixel identity. They share
  // storage with the active set. Charge their full decoded size here even
  // when Chromium has retired the pixels but kept the compressed resource.
  const sources=workingSet(options.stream?(options.sourceBudget??112*1048576):0)
  const sheets=new Map()
  async function slice(p){
    const [file,x,y]=p.sheet
    let ready=sheets.get(file)
    if(!ready){
      const texture=new Image()
      texture.src=new URL('survey/banks/'+file,root)
      ready=texture.decode().then(()=>{
        const page=surface(texture.width,texture.height)
        const g=page.getContext('2d',{willReadFrequently:true})
        g.drawImage(texture,0,0)
        return page
      })
      sheets.set(file,ready)
      if(sheets.size>12)sheets.delete(sheets.keys().next().value)
      ready.catch(()=>sheets.delete(file))
    }
    const img=await ready,[w,h]=p.pixels
    const crop=surface(w,h)
    crop.getContext('2d',{willReadFrequently:true}).drawImage(img,x,y,w,h,0,0,w,h)
    return crop
  }
  // A single sheet can supply several slices requested concurrently.
  const pending=new Map()
  function obtain(p){
    const key=p.coat?'coat/'+p.id:p.rgbaSHA256?p.pixels.join('x')+'/'+p.rgbaSHA256:p.art
    if(!pending.has(key))pending.set(key,decode(p,key).finally(()=>pending.delete(key)))
    return pending.get(key)
  }
  async function decode(p,key){
    let image=sources.read(key)
    if(!image){
      if(p.coat){
        const {base,paint,align}=p.coat
        const [ink,layer]=await Promise.all([obtain(base),obtain(paint)])
        image=composite(surface(...p.pixels),ink,layer,align)
        if(p.layer==='terrain'&&/^edg[1-7s]\d{3}$/.test(p.tags[2]))
          prepareSoil(image,surface(...p.pixels),layer,align)
      }else if(p.sheet)image=await slice(p)
      else{
        image=new Image()
        image.src=new URL(p.art,root)
        await image.decode()
      }
      sources.write(key,image,4*image.width*image.height+soilBytes(image))
    }
    return image
  }
  // The historical mask owns holes, frame edges and the click silhouette.
  // A fitted socket still uses the independent catalog painting.
  async function coat(p,display){
    const r=p.measured?.contour||p.frameFit
    if(!r?.inkHash||p.calibration?.original||r.control)return null
    const frame=await obtain({art:r.ink,rgbaSHA256:r.inkHash,pixels:r.size})
    const [w,h]=r.size
    if(frame.width!==w||frame.height!==h)throw Error('Stale contour for '+p.id)
    const density=display.width/p.pixels[0]
    const image=composite(surface(3*w*density,3*h*density),frame,display,r.align)
    let mask,alpha
    function prepare(){
      mask=surface(w,h)
      const ctx=mask.getContext('2d')
      ctx.drawImage(frame,0,0)
      alpha=ctx.getImageData(0,0,w,h).data
      ctx.globalCompositeOperation='source-in'
      ctx.fillStyle='#160e0b'
      ctx.fillRect(0,0,w,h)
    }
    return {image,bytes:4*image.width*image.height+8*w*h,
      alpha(x,y){
        if(!alpha)prepare()
        return alpha[(Math.floor(y*h)*w+Math.floor(x*w))*4+3]
      },
      get mask(){
        if(!mask)prepare()
        return mask
      }}
  }
  const cache=residency(reg,async p=>{
    // Reviewed city paint has the same logical frame and silhouette. Leave
    // the source image, picking mask, animated leaves and other towns alone.
    const print=!original&&reference?.vaultPrints?.[p.id]
    const color=print?.original?(p.coat&&obtain(p.coat.base)):print&&slice(print)
    const [image,city]=await Promise.all([obtain(p),color||null])
    const name=p.survey&&p.tags[2]
    const travel=name&&p.tags.includes('turn-0')?await leaf(name==='locker1'?'green-locker':name):
      !p.survey&&reference?.fixtures?.[p.id]?await leaf(p.id):null
    // The registered blast face has no matching return. Door leaves
    // and fence posts likewise need the alpha of the rest of the set.
    const sourceFrame=p.coat&&/^(va1000|va500[01]|fence[0-9]+|vcdoor0[1-6])$/.test(name)
      ? await obtain(p.coat.base) : null
    let strip=p.loop?await obtain(p.loop):null
    if(strip){
      const [w,h]=p.coat?.base.pixels||p.pixels
      if(strip.width!==w*p.loop.count||strip.height!==h)throw Error('Wrong fixture strip for '+p.id)
      if(table)strip=await texture('cycle',p.id,strip,p.loop.art,p.loop.count)
    }
    const w = image.width, h = image.height
    if (w !== p.pixels[0] || h !== p.pixels[1]) throw Error('Wrong dimensions for ' + p.id)
    // Keep only the alpha byte for precise picking. Generate a black ink
    // mask on demand for selection or shadows. Terrain never needs one.
    const needBlend=p.id!=='loam'&&p.tags.includes('dirt')
    const solid=p.layer!=='terrain'
    const base=w*h*4
    let ink,blend,alpha
    function read(){
      const canvas=surface(w,h),g=canvas.getContext('2d')
      g.drawImage(image,0,0)
      const rgba=g.getImageData(0,0,w,h).data
      if(solid){
        alpha=new Uint8Array(w*h)
        for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3]
      }
      if(needBlend)blend=earth(image,rgba)
      canvas.width=0
    }
    if(needBlend||solid&&!options.stream)read()
    // Charge the whole potential mask surface against the budget even
    // when unallocated. Browser backing stores are implementation-specific.
    const display=table&&!p.survey?await texture('frame',p.id,image,p.orientation??null,1,p.rgbaSHA256):image
    const registered=p.calibration||p.measured?.contour?await coat(p,display).catch(error=>{
      console.warn('Using catalog fallback for '+p.id,error.message)
      return null
    }):null
    const printBytes=soilBytes(image)+(registered?.bytes||0)+(city?city.width*city.height*4:0)+(display===image?0:display.width*display.height*4)
    return {image:display,registered,city,blend,strip,visibility,travel,sourceFrame,bytes:printBytes+(sourceFrame?sourceFrame.width*sourceFrame.height*4:0)+(strip?strip.width*strip.height*4:0)+base+(blend?base:0)+(solid?base+w*h:0),
      alpha(x,y){
        if(solid&&!alpha)read()
        return alpha?alpha[Math.floor(y*h)*w+Math.floor(x*w)]:255
      },
      get mask(){
        if(!ink){
          ink=surface(w,h)
          const g=ink.getContext('2d')
          g.drawImage(image,0,0)
          g.globalCompositeOperation='source-in'
          g.fillStyle='#160e0b'
          g.fillRect(0,0,w,h)
        }
        return ink
      }}
  },options.survey?{lanes:24,...options}:options)
  if(options.survey){
    // Keep all cuts from a source page together. A busy street can touch
    // hundreds of cuts, well beyond the number of sheets kept decoded.
    const prepare=cache.prepare
    cache.prepare=ids=>{
      if(ids.length<48)return prepare(ids)
      const banks=new Map()
      for(const key of ids){
        const name=reg.get(key)?.sheet?.[0]||''
        if(!banks.has(name))banks.set(name,[])
        banks.get(name).push(key)
      }
      return prepare([...banks.values()].flat())
    }
  }
  if(!options.lazy)await cache.prepare([...reg.keys()])
  return {reg,catalog,...cache,stats:()=>({...cache.stats(),sources:sources.stats()})}
}

export function path(g,points) {
  g.beginPath()
  for (const p of points) g.lineTo(p.x,p.y)
  g.closePath()
}

export function tile(g, image, p) {
  // Just over half a pixel of overlap on each edge covers bilinear seams.
  g.drawImage(image,p.x-1.25,p.y-25,162.5,74)
}

function shadow(g, e, data) {
  if(e.o.castsShadow===false)return
  const {anchor:a,rect:r,p} = e
  if (p.layer==='walls') {
    g.fillStyle='rgba(29,14,5,.23)'
    for (const poly of e.shapes) {
      const [v,w]=poly
      path(g,[v,w,{x:w.x+41,y:w.y-29},{x:v.x+41,y:v.y-29}])
      g.fill()
    }
    return
  }
  if (p.layer!=='props' || p.id==='mat' || p.flat || p.bakedShadow || e.support) return
  const rx=e.foot[0] || r.w*.32, ry=e.foot[1] || rx*.38
  g.save()
  g.translate(a.x,a.y)
  g.scale(rx*1.6,ry*1.6)
  const shade=g.createRadialGradient(0,0,0,0,0,1)
  shade.addColorStop(0,'#170c06c7')
  shade.addColorStop(1,'#170c0600')
  g.fillStyle=shade
  g.fillRect(-1,-1,2,2)
  g.restore()
  if (r.h < 32) return
  g.save()
  g.translate(a.x,a.y)
  g.transform(1,0,-.46,.22,0,0)
  g.globalAlpha=.29
  g.drawImage((e.source&&data.registered||data).mask,r.x-a.x,r.y-a.y,r.w,r.h)
  g.restore()
}

// Four open edges give just fifteen shared masks. Only maps with authored
// loose ground use them. Adjacent samples in one band meet at full strength.
// Each floor pass borrows a single scratch tile, never a second full floor.
const shoulders=new Map()
function margin(mask){
  if(shoulders.has(mask))return shoulders.get(mask)
  const w=160,h=72,canvas=surface(w,h),g=canvas.getContext('2d')
  const ink=g.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(48*x-64*(y-24))/6144,v=(24*x+96*(y-24))/6144
    const d=Math.min(mask&1?u:1,mask&2?1-u:1,mask&4?v:1,mask&8?1-v:1)
    // A shallow broken margin keeps the dry riverbed from reading as
    // a concrete gutter. The irregularity is fixed in map coordinates.
    const ripple=Math.sin(9*u+6*v)*.08+Math.cos(13*v-11*u)*.06+Math.sin(x-y*2)*.025
    const t=clamp((d-.02+ripple)*2,0,1)
    ink.data[(x+y*w)*4+3]=255*t*t*(3-2*t)
  }
  g.putImageData(ink,0,0)
  shoulders.set(mask,canvas)
  return canvas
}

function bank(brush,map,u,v,band,image){
  const side=(x,y)=>map.banks[map.terrain[x+','+y]]?.[0]!==band
  const mask=side(u-1,v)|side(u+1,v)<<1|side(u,v-1)<<2|side(u,v+1)<<3
  if(!mask)return image
  brush.globalCompositeOperation='copy'
  brush.drawImage(image,0,0,160,72)
  brush.globalCompositeOperation='destination-in'
  brush.drawImage(margin(mask),0,0)
  return brush.canvas
}

// Identical command stream for an immediate editor draw and for preparing
// the next region in small batches during a real walk towards an exit.
export function floor(scene,art,rows=floorPass(scene,art)){
  let next
  do{next=rows.next()}while(!next.done)
  return next.value
}
// These two native maps borrow reviewed survey cuts at native scale.
// Keep the historic door strips and projection confined to survey maps.
const printWard=map=>!map.survey&&['processingGate'].includes(map.district)

export function* floorPass(scene, art, edgeMask, onGround) {
  if(scene.map.survey)return surveyFloor(scene,art)
  const {map}=scene
  const prints=printWard(map)
  const bg=surface(map.width,map.height), g=bg.getContext('2d')
  g.fillStyle='#46392d'
  g.fillRect(0,0,map.width,map.height)
  g.imageSmoothingQuality='high'
  let batch=0
  const brush=map.banks?surface(160,72).getContext('2d'):null
  for (const [address,id] of Object.entries(map.terrain)) {
    const [u,v]=address.split(',').map(Number)
    const a=art.get(id), p=project(map,u,v),soil=map.banks?.[id]
    if(a.blend||soil)tile(g,art.get('loam').image,p)
    if(soil){
      g.globalAlpha=soil[1]
      tile(g,bank(brush,map,u,v,soil[0],a.image),p)
      g.globalAlpha=1
    }else tile(g,prints&&a.city || a.blend || a.image,p)
    if(++batch%32===0)yield
  }
  // Subterranean maps expose only the excavated floor. Keep a small,
  // shaded lip beyond its boundary so a bank of rubble can overhang it.
  if(map.indoor&&map.boundary){
    if(edgeMask)g.drawImage(edgeMask,0,0)
    else bankEdge(g,map)
  }
  onGround?.()
  // Shallow contact shade along each real sill, including both jambs.
  g.save()
  g.lineWidth=7
  g.shadowBlur=18
  g.shadowColor='#100902ef'
  g.strokeStyle='#21191243'
  for (const e of scene.groundObjects) if (e.dx) {
    for (const [a,b] of e.shapes) {
      g.beginPath()
      g.moveTo(a.x,a.y+6)
      g.lineTo(b.x,b.y+6)
      g.stroke()
      if(++batch%8===0)yield
    }
  }
  g.restore()
  for (const e of scene.groundObjects) {
    shadow(g,e,art.get(e.p.id))
    if(++batch%8===0)yield
  }
  const edge=g.createRadialGradient(map.width*.51,map.height*.51,260,map.width*.51,map.height*.51,Math.max(310,map.width*.59))
  edge.addColorStop(0,'#f8c7770c')
  edge.addColorStop(.68,'#4f271300')
  edge.addColorStop(1,'#27191969')
  g.fillStyle=edge
  g.fillRect(0,0,bg.width,bg.height)
  return bg
}

export function depth(e,actor) {
  if (e.p.id==='mat' || e.p.flat) return -1
  if (e.support) return depth(e.support,actor)+.01
  const offset=e.o.depth||0
  if (!actor) return e.anchor.y+offset
  const end=e.o.fitting?effective(e.o).bearing:e.o.contactEnd
  if(end){
    // Static sorting retains the original pin. A walker crosses the
    // projected return continuously, including between two footfalls.
    const [dx,dy]=end
    return e.o.y+dy*clamp((actor.x-e.o.x)/dx,0,1)+offset
  }
  if(e.dx)return e.o.y + e.dy*clamp((actor.x-e.o.x)/e.dx,0,1)+offset
  if(e.o.footprints||e.physical&&e.o.slope!=null){
    // Use the occupied span at the viewer's x instead of an arbitrary bbox center.
    const ends=[]
    for(const poly of e.shapes)for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length]
      if(a.x!==b.x&&(a.x-actor.x)*(b.x-actor.x)<=0)ends.push(a.y+(b.y-a.y)*(actor.x-a.x)/(b.x-a.x))
    }
    if(ends.length)return (Math.min(...ends)+Math.max(...ends))/2+offset
  }
  return e.anchor.y+offset
}

function strip(e) {
  const {x,y}=e.o
  return [{x:x-1,y:y-21},{x:x+e.dx+1,y:y+e.dy-21},
    {x:x+e.dx+1,y:y+e.dy+6},{x:x-1,y:y+6}]
}

// Survey slices are immutable. A single office view can resample the
// same slice hundreds of times per frame. Keep the original fractional
// placement inside a transparent stamp. Only integer camera translations
// can reuse it. Never capture cutaways, people, door travel or a mask.
const surveyStamps=workingSet(32*1024*1024)
const sources=new WeakMap()
let serial=0
function canStamp(g){
  if(g.canvas?.id!=='scene'||!g.imageSmoothingEnabled)return false
  const m=g.getTransform()
  return m.a===1&&m.d===1&&!m.b&&!m.c&&Number.isInteger(m.e)&&Number.isInteger(m.f)
}
// Cache the lookup key only. Never pin an evicted raster or retain a
// previous art mode. Integer camera motion does not affect the phase.
const stampKeys=new WeakMap()
function stamp(g,img,x,y,w,h,limit=512*1024){
  const left=Math.floor(x),upper=Math.floor(y),dx=x-left,dy=y-upper
  const width=Math.ceil(w+dx),height=Math.ceil(h+dy)
  if(!(width>0&&height>0)||width*height>limit)return g.drawImage(img,x,y,w,h)
  if(!sources.has(img))sources.set(img,++serial)
  const quality=g.imageSmoothingQuality
  let last=stampKeys.get(img)
  if(!last||last.dx!==dx||last.dy!==dy||last.w!==w||last.h!==h||last.quality!==quality){
    last={dx,dy,w,h,quality,key:[sources.get(img),dx,dy,w,h,quality].join('/')}
    stampKeys.set(img,last)
  }
  const key=last.key
  let tile=surveyStamps.read(key)
  if(!tile){
    tile=surface(width,height)
    const local=tile.getContext('2d')
    if(!local)return g.drawImage(img,x,y,w,h)
    local.imageSmoothingQuality=g.imageSmoothingQuality
    local.drawImage(img,dx,dy,w,h)
    // Bound both pixel storage and the number of small backing surfaces.
    surveyStamps.write(key,tile,Math.max(65536,width*height*4))
  }
  g.drawImage(tile,left,upper)
}

export function drawPiece(g,e,art,cut=0,opacity=1,phase=0,mask=null,classic=false,fixtureStep=null,cache=false) {
  const {x,y,w,h}=e.course?.rect||e.rect
  const asset=art.get(e.p.id), img=e.source&&asset?.registered?.image||classic&&(asset?.city||asset?.sourceFrame)||asset?.image
  if(!img||e.invisible)return
  if(e.p.survey){
    // Unmasked survey stamps do not modify the scene context. Avoid
    // pushing the whole clip stack for every static wall on every tick.
    const alpha=opacity*(e.o.cutaway?1-cut:1)
    if(cache&&!alpha)return
    const keep=cache&&alpha===g.globalAlpha
    if(!keep){
      g.save()
      g.globalAlpha=alpha
    }
    const strip=phase&&asset.strip
    function paint(target,l,t,width,height){
      if(!strip||e.p.loop.overlay)target.drawImage(img,l,t,width,height)
      if(strip){
        const step=strip.width/e.p.loop.count
        target.drawImage(strip,phase*step,0,step,strip.height,l,t,width,height)
      }
    }
    const local=mask&&asset.visibility?.(e,img,paint,mask)
    if(local)g.drawImage(local,x,y,w,h)
    else if(cache&&!e.p.loop&&!e.o.door)stamp(g,img,x,y,w,h)
    else paint(g,x,y,w,h)
    if(!keep)g.restore()
    return
  }
  g.save()
  g.globalAlpha=opacity
  if (e.p.layer==='walls') {
    if (cut>0 && e.o.cutaway) {
      if (cut < 1) {
        g.globalAlpha=opacity*(1-cut)
        g.save();plane(g,e)
        g.drawImage(img,x-1,y-1,w+2,h+2);g.restore()
      }
      g.globalAlpha=opacity
      path(g,strip(e))
      g.clip()
    }
    const moving=nativeLeaf(e,asset)
    // A partition stays up under the common roof. Its closed leaf
    // must remain visible while either room is occupied.
    if(!moving&&e.leaf)drawPiece(g,e.leaf,art,0,e.o.door.partition?opacity:opacity*(1-cut),0,mask)
    plane(g,e)
    if(moving){
      const step=fixtureStep??(e.o.door.open?asset.travel.count-1:0)
      // Seat the closed 32px face just inside both jambs. All keys keep
      // the same hinge, including the narrow return on the open edge.
      const scale=e.rect.w*(e.p.opening[1]-e.p.opening[0]+.026)/32
      const x=e.rect.x+e.rect.w*(e.p.opening[0]+e.p.opening[1])/2
      // This strip swings behind the frame. Its upper free corner can
      // project above the sloping top during travel. Keep the portion
      // behind the header occluded even with the roof fully cut away.
      const head=e.o.y-(e.p.height-Math.abs(e.dy))+3
      g.save()
      g.beginPath()
      g.moveTo(e.o.x,head)
      g.lineTo(e.o.x+e.dx,head+e.dy)
      g.lineTo(e.o.x+e.dx,e.o.y+e.p.height)
      g.lineTo(e.o.x,e.o.y+e.p.height)
      g.closePath()
      g.clip()
      drawStrip(g,asset.travel,step,x-7*scale,e.anchor.y+scale,scale,scale)
      g.restore()
    }
    const local=mask&&asset.visibility?.(e,img,(ctx,...bounds)=>ctx.drawImage(img,...bounds),mask)
    g.drawImage(local||img,x-1,y-1,w+2,h+2)
  } else if (e.p.layer==='roof') {
    if(w===210)g.drawImage(img,x,y,w,h)
    else tile(g,img,{x,y:y+24})
  } else {
    if(e.o.cutaway)g.globalAlpha=opacity*(1-cut)
    if(fixtureStep>0&&e.o.container&&asset.travel){
      const [ox,oy]=e.o.offset||[0,0]
      const scale=2*(e.o.scale??1)
      drawStrip(g,asset.travel,fixtureStep,e.anchor.x+ox,e.anchor.y+oy,scale*e.artX,scale*e.artY)
      g.restore()
      return
    }
    const local=mask&&asset.visibility?.(e,img,(ctx,...bounds)=>ctx.drawImage(img,...bounds),mask)
    g.drawImage(local||img,x,y,w,h)
  }
  g.restore()
}

export function pick(scene,art,point,open,locked) {
  // A point lies in one insertion-ordered bin. Roof tiles always win
  // over floor objects unless the user is looking through the roof.
  const list=scene.pickIndex?.(point.x,point.y) || [...scene.groundObjects,...scene.roofs]
  for (let i=list.length-1;i>=0;i--) {
    const e=list[i], r=e.course?.rect||e.rect
    if ((open&&(e.p.layer==='roof'||e.o.onRoof||(!e.dx&&e.o.cutaway)))||locked?.has(e.p.layer)) continue
    const u=(point.x-r.x)/r.w, v=(materialY(e,point.x,point.y)-r.y)/r.h
    if (u<0 || v<0 || u>=1 || v>=1) continue
    if (open && e.o.cutaway && e.dx && !contains(strip(e),point)) continue
    const data=art.get(e.p.id)
    if ((e.source&&data?.registered||data)?.alpha(u,v)>42) return e
    if (e.leaf){
      const a=e.leaf.rect
      if(point.x>=a.x&&point.y>=a.y&&point.x<=a.x+a.w&&point.y<=a.y+a.h)return e
    }
  }
  return null
}

export function roofAt(scene,actor,altitude=0) {
  const open=new Set()
  if(scene.map.spatial){
    const room=scene.roofCells.get(roomAddress(scene.map,actor,altitude))
    if(room&&(!scene.entrance||scene.entrance(room,actor)))open.add(room)
    return open
  }
  const [a,b]=unproject(scene.map,actor,altitude)
  for (const e of scene.roofs) {
    const [u,v]=unproject(scene.map,e.o)
    if (a>=u-.08 && a<=u+1.08 && b>=v-.08 && b<=v+1.08) open.add(e.group)
  }
  return open
}

// The projection of an eave can cross the shoulder or waist without
// covering either boot. This set only softens the small patch over the
// player. Occupancy, routes and interior visibility still use roofAt(feet).
export function overhead(scene,actor) {
  if(!scene.map.spatial)return roofAt(scene,actor,heightOfRoof(scene.map)-26)
  const result=new Set()
  const side=13*kitX, height=actorHeight
  if(scene.roofCells.size)for(const x of [actor.x,actor.x-side,actor.x+side]){
    const point={x,y:actor.y}
    for(let h=4;h<=height;h+=18){
      const roof=scene.roofCells.get(address(scene.map,point,heightOfRoof(scene.map)-h))
      if(roof)result.add(roof)
    }
  }
  return result
}

// A few masonry faces are lower than the sheet-metal standard. The visible
// eaves bridge that difference without stretching a door or moving its sill.
export function fascia(scene) {
  const bands=new Map()
  if(scene.map.spatial)for(const e of scene.groundObjects){
    if(!e.dx||!e.o.cutaway)continue
    const gap=Math.ceil(heightOfRoof(scene.map)-(e.rect.h-Math.abs(e.dy)))
    if(gap>2&&gap<=(e.course?44:36))bands.set(e.group,Math.max(bands.get(e.group)||0,gap+3))
  }
  return bands
}

export function roofSurfaces(scene,art) {
  if(scene.map.survey)return surveyRoofs(scene,art)
  const groups=new Map()
  for (const e of scene.roofs) {
    if (!groups.has(e.group)) groups.set(e.group,[])
    groups.get(e.group).push(e)
  }
  if(!scene.hidden?.has('props')&&!scene.hidden?.has('roof'))for(const e of scene.fittings||[]){
    if(!groups.has(e.group))groups.set(e.group,[])
    groups.get(e.group).push(e)
  }
  const covers=new Map(),bands=fascia(scene)
  for (const [id,entries] of groups) {
    const x=Math.floor(Math.min(...entries.map(e=>e.rect.x)))-5
    const y=Math.floor(Math.min(...entries.map(e=>e.rect.y)))-5
    const w=Math.ceil(Math.max(...entries.map(e=>e.rect.x+e.rect.w)))-x+5
    const drop=bands.get(id)||0
    const h=Math.ceil(Math.max(...entries.map(e=>e.rect.y+e.rect.h)))-y+5+drop
    const top=surface(w,h), g=top.getContext('2d')
    g.translate(-x,-y)
    const slabs=entries.filter(e=>!e.o.onRoof)
    const anchors=new Set(slabs.map(e=>e.o.x+','+e.o.y))
    for (const e of slabs) drawPiece(g,e,art)
    for (const {o} of slabs) {
      // The cut and drip edge are already painted into recovered roof tiles.
      if(o.nativePrint)continue
      const corners=diamond(scene.map,...unproject(scene.map,o),ROOF)
      const ns=[[0,-1],[1,0],[0,1],[-1,0]]
      ns.forEach(([i,j],k)=>{
        const d=project({origin:[o.x,o.y]},i,j)
        if (anchors.has(d.x+','+d.y)) return
        const a=corners[k], b=corners[(k+1)%4]
        if(drop&&k>=2){
          const l={x:b.x-.7,y:b.y},r={x:a.x+.7,y:a.y}
          path(g,[l,r,{x:r.x,y:r.y+drop},{x:l.x,y:l.y+drop}])
          g.fillStyle=k===2?'#524339':'#3f342e'
          g.fill()
          for(const [off,color] of [[drop-2,'#1c1916'],[drop-6,'#947d69'],[6,'#302724']]){
            g.beginPath()
            g.moveTo(l.x,l.y+off);g.lineTo(r.x,r.y+off)
            g.strokeStyle=color;g.lineWidth=2;g.stroke()
          }
        }
        g.beginPath()
        g.moveTo(a.x,a.y)
        g.lineTo(b.x,b.y)
        g.lineWidth=6
        g.strokeStyle='#3b2b22'
        g.stroke()
        g.strokeStyle='#c5ac89'
        g.lineWidth=1.5
        g.stroke()
      })
    }
    for(const e of entries)if(e.o.onRoof){
      const raised={...e,anchor:{x:e.anchor.x,y:e.anchor.y-heightOfRoof(scene.map)}}
      shadow(g,raised,art.get(e.p.id))
      drawPiece(g,e,art)
    }
    covers.set(id,{top,x,y})
  }
  return covers
}

// Engine and editor both draw with the world transform already set.
// A rotated/skewed caller can still use the uncropped path.
export function visible(scene,g,frame) {
  const m=g.getTransform?.()
  if(!scene.view||!m||m.b||m.c||m.a<=0||m.d<=0)return scene.groundObjects
  const {x,y,b,r}=frame||{x:(-m.e-4)/m.a,y:(-m.f-4)/m.d,b:(g.canvas.height-m.f+4)/m.d,r:(g.canvas.width-m.e+4)/m.a}
  if(x<=0&&y<=0&&r>=scene.map.width&&b>=scene.map.height)return scene.groundObjects
  const inside=e=>{
    const a=e.bounds
    return a.r>=x&&a.l<=r&&a.b>=y&&a.t<=b&&!scene.hidden?.has(e.p.layer)
  }
  if(scene.groundObjects.length<250||(r-x)*(b-y)>.46*scene.map.width*scene.map.height)
    return scene.groundObjects.filter(inside)
  return Array.from(scene.view(x,y,r,b)).filter(inside).sort((a,b)=>a.rank-b.rank)
}

// Reversing a moving leaf starts on its current frame. The saved Boolean
// and physical endpoint belong to changeDoor, never to the render clock.
export function leafStep({now,start,goal,leaf},time){
  const n=Math.max(0,Math.floor((time-now)*leaf.rate/1000))
  return start+Math.sign(goal-start)*Math.min(n,Math.abs(goal-start))
}
function drawLeaf(g,e,leaf,step){
  const [ox,oy]=e.o.offset||[0,0],sx=2*kitX*(e.o.scale??1),sy=2*kitY*(e.o.scale??1)
  drawStrip(g,leaf,step,e.o.x+ox,e.o.y+oy,sx,sy)
}
function nativeLeaf(e,asset){
  return e.p.id==='frame'&&e.o.door?.leaf==='staff-door-u'&&asset.travel
}
function drawStrip(g,leaf,step,px,py,sx,sy){
  const {image,count,x,y,density=1}=leaf,w=image.width/count,h=image.height
  g.drawImage(image,step*w,0,w,h,px+x*sx,py+y*sy,w*sx/density,h*sy/density)
}

// The original unit course also survives inside prefixed street lots.
// Translated survey shells use <group>-cap-<square>. Require the native
// roof record on a detached pad, never a campaign or authored roof name.
function moduleRoofs(scene,roofs){
  const {map}=scene,groups=new Set()
  if(!map.survey||map.survey.source||map.district)return groups
  for(const id of roofs.keys())if(/(^|-)unit$/.test(id))groups.add(id)
  if(map.landscapeInput)for(const {group,o,p} of scene.roofs){
    if(p.survey&&o.id.startsWith(group+'-cap-')&&roofs.has(group))groups.add(group)
  }
  return groups
}

// Only the moving view needs the committed tile. Editor picks, constraints
// and the route graph still use the authored floor coordinates.
function playRoofs(scene,actor,modules){
  const open=roofAt(scene,actor)
  if(!modules.size||!actor.cell)return open
  for(const id of open)if(modules.has(id))open.delete(id)
  const key=surveyRoofKey(actor.cell,scene.map.origin)
  const id=scene.roofCells.get(key)
  if(modules.has(id))open.add(id)
  return open
}

// Play adds these callbacks to the same feet-sorted queue as unit(player).
// The editor calls the same functions without an actor or an animation clock.
export function artwork(scene,art,previous) {
  const base=previous?.base||floor(scene,art), roofs=previous?.roofs||roofSurfaces(scene,art)
  const reveal=previous?.reveal||new Map(), behind=previous?.behind||new Map()
  // Only the local patch over a walker needs to be composited again.
  const modules=moduleRoofs(scene,roofs)
  const egg=modules.size&&scene.roofs?.length
    ? art.get(scene.roofs[0].p.id)?.visibility?.egg : null
  let patch,nextFrame=Infinity
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  function drawRoof(g,{top,x,y,w=top.width,h=top.height},actor,fade,mask) {
    // The egg moves with the sprite even when the view has not yet
    // crossed a roof boundary. Only the roof layer is punched here.
    if(actor&&mask){
      const l=actor.x+mask.dx,t=actor.y+mask.dy
      if(l>=x+w||t>=y+h||l+mask.w<=x||t+mask.h<=y)return g.drawImage(top,x,y,w,h)
    }
    // Preserve the full raster and the live cutaway. The exterior
    // survey view used to resample each large canopy on every step.
    if(actor&&!mask&&!fade&&scene.map.roadGrids===1&&canStamp(g))
      return stamp(g,top,x,y,w,h,2*1024*1024)
    if (!actor || (!mask&&!fade)) return g.drawImage(top,x,y,w,h)
    const radius=scene.map.survey?192:144, span=radius*2
    patch ??= surface(span,span)
    const left=Math.round(actor.x)-radius, upper=Math.round(actor.y)-radius*23/16
    g.save()
    g.beginPath()
    g.rect(0,0,scene.map.width,scene.map.height)
    g.rect(left,upper,span,span)
    g.clip('evenodd')
    g.drawImage(top,x,y,w,h)
    g.restore()
    const temp=patch.getContext('2d')
    temp.clearRect(0,0,span,span)
    temp.drawImage(top,x-left,y-upper,w,h)
    temp.save()
    temp.globalCompositeOperation='destination-out'
    if(mask){
      temp.drawImage(mask.mask,actor.x+mask.dx-left,actor.y+mask.dy-upper,mask.w,mask.h)
    }else{
      const soft=temp.createRadialGradient(radius,radius,radius*61/144,radius,radius,radius-1)
      soft.addColorStop(0,'black')
      soft.addColorStop(1,'transparent')
      temp.globalAlpha=fade
      temp.fillStyle=soft
      temp.fillRect(0,0,span,span)
    }
    temp.restore()
    g.drawImage(patch,left,upper)
  }
  // A map may exchange two pieces on the same switch. When an author
  // hasn't picked a state, show the original and suppress its replacement.
  const counterparts=new Set(scene.groundObjects.filter(e=>e.o.effectUnless).map(e=>e.o.effectUnless))
  const classic=citySurvey(scene.map), prints=classic||printWard(scene.map)
  const slides=previous?.slides||new Map()
  // A box is held only for the live interaction. No open bit in a saved
  // map and no dependence on whether its inventory has been looted.
  const held=previous?.held||new Set()
  function container(id,open){
    const e=scene.ids.get(id)
    if(!e||held.has(id)===open)return
    if(e.p.survey){
      const town=scene.map.id==='citizens'&&scene.map.survey?.source==='vctydwtn'
      const council=scene.map.id==='plaza'&&scene.map.survey?.source==='vctycocl'
      const yard=scene.map.id==='outer-court'&&scene.map.survey?.source==='vctyctyd'
      const allowed=council?['locker1','locker3']:['locker1','locker4','footlkr3']
      if(!(town||yard||council)||scene.map.elevation!==0||!allowed.includes(e.p.tags[2]))return
    }else if(!e.o.container||e.p.id!=='green-locker')return
    const leaf=art.get(e.p.id)?.travel
    if(!leaf)return
    const now=performance.now(),last=slides.get(id),end=leaf.count-1
    const start=last?leafStep(last,now):open?0:end,goal=open?end:0
    if(open)held.add(id)
    else held.delete(id)
    if(!still?.matches)slides.set(id,{now,start,goal,leaf})
    nextFrame=now
    return {duration:still?.matches?0:1000*Math.abs(goal-start)/leaf.rate,interval:1000/leaf.rate}
  }
  function slide(e){
    const leaf=art.get(e.p.id)?.travel
    if(!leaf||still?.matches||(!classic&&!nativeLeaf(e,art.get(e.p.id))))return
    const now=performance.now(),last=slides.get(e.o.id),end=leaf.count-1
    const start=last?leafStep(last,now):e.o.door.open?0:end
    slides.set(e.o.id,{now,start,goal:e.o.door.open?end:0,leaf})
    nextFrame=now
  }
  const ward=!scene.map.survey&&[
    'processingGate','processingAnnex','vcSpittoon','vcMaintenance',
    'vcCouncilChamber','maintenanceTunnels','vcOverflowCistern','vcPerimeterRidge'
  ].includes(scene.map.district)
  // New fittings on a surveyed street have kit depth, not FRM side flags.
  // Use the same localized egg at the survey's scale once actually in front.
  const civic=citySurvey(scene.map)
  // The play scene and its spatial index are rebuilt together. Cache only
  // membership for an identical camera. Doors, actors, flags, depth and
  // roof fading are evaluated on every redraw, including while stationary.
  let lastView
  function inFrame(g,frame){
    if(!scene.view||scene.hidden)return visible(scene,g,frame)
    const m=g.getTransform?.()
    if(!m||m.b||m.c||m.a<=0||m.d<=0)return visible(scene,g,frame)
    const {x,y,b,r}=frame||{x:(-m.e-4)/m.a,y:(-m.f-4)/m.d,b:(g.canvas.height-m.f+4)/m.d,r:(g.canvas.width-m.e+4)/m.a}
    if(lastView&&lastView.x===x&&lastView.y===y&&lastView.r===r&&lastView.b===b)return lastView.entries
    const entries=visible(scene,g,{x,y,b,r})
    lastView={x,y,b,r,entries}
    return entries
  }
  function enqueue(list,g,actor,dt=0,cutaway=false,frame=null,flags=null) {
    const open=actor ? playRoofs(scene,actor,modules) : null
    // A walker on the far side can project under the roof without entering.
    // Fade only the overhead plane in that case, leaving the walls in place.
    const covered=actor ? overhead(scene,actor) : null
    for (const id of roofs.keys()) {
      const shade=covered?.has(id) ? .98 : 0
      const previous=behind.get(id) ?? shade
      behind.set(id,actor ? previous + clamp(shade-previous,-dt*6,dt*6) : 0)
      const goal=(open ? open.has(id) : cutaway) ? 1 : 0
      const value=reveal.get(id) ?? goal
      reveal.set(id,actor ? value + clamp(goal-value,-dt*4.5,dt*4.5) : goal)
    }
    const cache=actor&&scene.map.survey&&canStamp(g)
    const pending=actor?inFrame(g,frame):visible(scene,g,frame)
    // CE tests the committed tile but moves the egg with the animation.
    const tile=modules.size&&actor?.cell?actor.cell:actor
    const local=actor?{actor,tile,source:scene.map.survey?.source,native:!scene.map.survey,compact:!ward&&!scene.map.survey}:null
    const fitting=civic&&local?{...local,actorSide:true}:null
    const time=(scene.map.survey||slides.size)&&actor&&!still?.matches?performance.now():null
    nextFrame=Infinity
    if(art.inView)art.inView(pending.map(e=>e.p.id))
    for (const e of pending) {
      if(flags?!visiblePiece(e.o,flags):e.o.coveredBy||e.o.effectFlag&&counterparts.has(e.o.effectFlag))continue
      // The observer affects the side test, never a static sort key.
      // Surveys keep their own orientation and sort rules.
      const side=depth(e,actor)
      // A bearing describes the walker crossing a long fitting. Use
      // its midpoint against other scenery, including in the editor.
      const bearing=modules.size&&e.o.fitting&&effective(e.o).bearing
      const y=bearing?depth(e,{x:e.o.x+bearing[0]/2}):!scene.map.survey&&!ward&&e.dx?depth(e):side
      const keepWall=e.p.layer==='walls'&&(ward||modules.has(e.group))||
        e.o.wallMount&&modules.has(e.group)
      const cut=actor ? (keepWall?0:reveal.get(e.group)||0) : Number(cutaway)
      const r=(e.support||e).rect
      const cover=actor && actor.y<(e.support?e.support.anchor.y:side) && actor.y>r.y && actor.x>r.x-12 && actor.x<r.x+r.w+12
      // A sloping wall can occupy both sides of the feet Y sort key.
      // Use its own projected side test across the whole adjoining course.
      const localized=ward||!scene.map.survey&&art.get(e.p.id)?.visibility
      const mask=e.p.flat?null:e.p.survey?local:cover?(localized?local:fitting):null
      const opacity=e.o.frontRoom&&open?.has(e.o.frontRoom)&&actor.y<e.o.y ? .25 :
        e.o.wireFront&&actor&&actor.y<e.o.y&&actor.y>e.o.y-485&&Math.abs(actor.x-e.o.x)<470 ? .38 :
        !localized && !civic && !e.p.survey && cover && actor.y-r.y>12 && !(cut && e.o.cutaway)
        ? (covered.has((e.support||e).group) ? .22 : .49) : 1
      const lamp=e.p.loop
      let phase=0
      if(lamp&&time!==null&&!(lamp.outage&&flags?.[lamp.outage])){
        const key=Math.floor(time*lamp.rate/1000)
        phase=key%lamp.count
        nextFrame=Math.min(nextFrame,(key+1)*1000/lamp.rate)
      }
      let fixtureStep=null
      if(held.size&&held.has(e.o.id))fixtureStep=art.get(e.p.id).travel.count-1
      const slide=time!==null&&slides.size&&slides.get(e.o.id)
      if(slide){
        const step=leafStep(slide,time)
        if(step===slide.goal)slides.delete(e.o.id)
        else{
          const {leaf}=slide
          nextFrame=Math.min(nextFrame,slide.now+(Math.abs(step-slide.start)+1)*1000/leaf.rate)
          if(e.p.survey){
            list.push({y,entry:e,draw:()=>drawLeaf(g,e,leaf,step)})
            continue
          }
          fixtureStep=step
        }
      }
      if(e.p.survey&&fixtureStep!=null){
        const leaf=art.get(e.p.id).travel
        list.push({y,entry:e,draw:()=>drawLeaf(g,e,leaf,fixtureStep)})
      }else list.push({y,entry:e,draw:()=>drawPiece(g,e,art,cut,opacity,phase,mask,prints,fixtureStep,cache)})
    }
    for (const [id,roof] of roofs) {
      if(frame&&(roof.x+(roof.w??roof.top.width)<frame.x||roof.y+(roof.h??roof.top.height)<frame.y||roof.x>frame.r||roof.y>frame.b))continue
      const opacity=1-reveal.get(id)
      if (opacity>0) list.push({y:Infinity,draw:()=>{
        g.save()
        g.globalAlpha=opacity
        drawRoof(g,roof,actor,behind.get(id),modules.has(id)&&egg)
        g.restore()
      }})
    }
  }
  function draw(g,cutaway,underlay,flags=null) {
    if(base.surveyFloor)base.surveyFloor(g)
    else g.drawImage(base,0,0)
    underlay?.(g)
    const list=[]
    enqueue(list,g,null,0,cutaway,null,flags)
    orderDrawables(list)
    for (const item of list) item.draw()
  }
  return {base,enqueue,draw,reveal,roofs,behind,slides,slide,held,container,advanceDue:()=>nextFrame<Infinity&&performance.now()>=nextFrame}
}

// Keep stable feet order unless an authored overlap explicitly constrains it.
// Emit prerequisites before their target, preserving the actors in the queue.
export function orderDrawables(list){
  list.sort((a,b)=>a.y-b.y)
  if(!list.some(d=>d.actor||d.entry?.o.behind?.length))return
  const prior=new Map(),emitted=new Set(),visiting=new Set()
  for(const d of list)for(const id of d.entry?.o.behind||[]){
    if(!prior.has(id))prior.set(id,[])
    prior.get(id).push(d)
  }
  // Each walker cuts a different section through an angled wall. Stable Y
  // order alone draws someone through the uphill end of a long panel. Only
  // constrain overlapping sprites. Explicit links win impossible overlaps.
  const actors=list.filter(d=>d.actor)
  if(actors.length){
    const other=new Map(list.filter(d=>d.entry).map(d=>[d.entry.o.id,d]))
    function depends(a,b,seen=new Set()){
      if(a===b)return true
      if(seen.has(a))return false
      seen.add(a)
      for(const d of prior.get(a)||[])if(depends(d,b,seen))return true
      return false
    }
    function link(before,after){
      if(!before||!after||depends(before,after))return
      if(!prior.has(after))prior.set(after,[])
      prior.get(after).push(before)
    }
    for(const [id,d] of other){
      const explicit=prior.get(id)
      if(explicit)prior.set(d,explicit)
    }
    for(const d of other.values()){
      const e=d.entry
      if(e.support)link(other.get(e.support.o.id),d)
      if(e.p.flat)continue
      const r=e.rect
      for(const a of actors){
        if(a.actor.x<r.x-49||a.actor.x>r.x+r.w+49||a.y<r.y-16||a.y>r.y+r.h+165)continue
        if(a.y<depth(e,a.actor))link(a,d)
        else link(d,a)
      }
    }
  }
  if(!prior.size)return
  let n=0
  function add(d){
    if(emitted.has(d))return
    if(visiting.has(d))throw Error('Cyclic draw constraints at '+d.entry.o.id)
    visiting.add(d)
    for(const a of prior.get(d)||prior.get(d.entry?.o.id)||[])add(a)
    visiting.delete(d)
    emitted.add(d)
    list[n++]=d
  }
  for(const d of list.slice())add(d)
}
