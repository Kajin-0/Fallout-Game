import {prototypes, project, unproject, diamond, clamp, ROOF, contains} from './world.mjs'

export function surface(w,h) {
  const el = document.createElement('canvas')
  el.width=w
  el.height=h
  return el
}

export async function loadKit() {
  const root = new URL('kit/',import.meta.url)
  const response = await fetch(new URL('catalog.json',root))
  if (!response.ok) throw Error('Kit missing. Run the local Map.zip importer first.')
  const catalog = await response.json()
  const reg = prototypes(catalog)
  const art = new Map()
  await Promise.all(catalog.pieces.map(async p => {
    const image = new Image()
    image.src = new URL(p.art,root)
    await image.decode()
    const w = image.width, h = image.height
    if (w !== p.pixels[0] || h !== p.pixels[1]) throw Error('Wrong dimensions for ' + p.id)
    const mask = surface(w,h), g=mask.getContext('2d')
    g.drawImage(image,0,0)
    const rgba=g.getImageData(0,0,w,h).data
    g.globalCompositeOperation='source-in'
    g.fillStyle='#160e0b'
    g.fillRect(0,0,w,h)
    art.set(p.id,{image,mask,alpha:(x,y)=>rgba[(Math.floor(y*h)*w+Math.floor(x*w))*4+3]})
  }))
  return {reg,art,catalog}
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

function shadow(g, e, mask) {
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
  if (p.layer!=='props' || p.id==='mat') return
  const rx=p.foot[0] || r.w*.32, ry=p.foot[1] || rx*.38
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
  g.drawImage(mask,r.x-a.x,r.y-a.y,r.w,r.h)
  g.restore()
}

export function floor(scene, art) {
  const {map}=scene
  const bg=surface(map.width,map.height), g=bg.getContext('2d')
  g.fillStyle='#46392d'
  g.fillRect(0,0,map.width,map.height)
  g.imageSmoothingQuality='high'
  for (const [address,id] of Object.entries(map.terrain)) {
    tile(g,art.get(id).image,project(map,...address.split(',').map(Number)))
  }
  for (const e of scene.groundObjects) shadow(g,e,art.get(e.p.id).mask)
  const edge=g.createRadialGradient(map.width*.51,map.height*.51,260,map.width*.51,map.height*.51,Math.max(310,map.width*.59))
  edge.addColorStop(0,'#f8c7770c')
  edge.addColorStop(.68,'#4f271300')
  edge.addColorStop(1,'#27191969')
  g.fillStyle=edge
  g.fillRect(0,0,bg.width,bg.height)
  return bg
}

export function depth(e,actor) {
  if (e.p.id==='mat') return -1
  if (!e.dx || !actor) return e.anchor.y
  return e.o.y + e.dy*clamp((actor.x-e.o.x)/e.dx,0,1)
}

function strip(e) {
  const {x,y}=e.o
  return [{x:x-1,y:y-21},{x:x+e.dx+1,y:y+e.dy-21},
    {x:x+e.dx+1,y:y+e.dy+6},{x:x-1,y:y+6}]
}

export function drawPiece(g,e,art,cut=0,opacity=1) {
  const {x,y,w,h}=e.rect
  const img=art.get(e.p.id).image
  g.save()
  g.globalAlpha=opacity
  if (e.p.layer==='walls') {
    if (cut>0 && e.o.cutaway) {
      if (cut < 1) {
        g.globalAlpha=opacity*(1-cut)
        g.drawImage(img,x-1,y-1,w+2,h+2)
      }
      g.globalAlpha=opacity
      path(g,strip(e))
      g.clip()
    }
    g.drawImage(img,x-1,y-1,w+2,h+2)
  } else if (e.p.layer==='roof') {
    tile(g,img,{x,y:y+24})
  } else g.drawImage(img,x,y,w,h)
  g.restore()
}

export function pick(scene,art,point,open) {
  const list=open ? scene.groundObjects : [...scene.groundObjects,...scene.roofs]
  for (let i=list.length-1;i>=0;i--) {
    const e=list[i], r=e.rect
    const u=(point.x-r.x)/r.w, v=(point.y-r.y)/r.h
    if (u<0 || v<0 || u>=1 || v>=1) continue
    if (open && e.o.cutaway && e.dx && !contains(strip(e),point)) continue
    if (art.get(e.p.id).alpha(u,v)>42) return e
  }
  return null
}

export function roofAt(scene,actor) {
  const open=new Set()
  const [a,b]=unproject(scene.map,actor)
  for (const e of scene.roofs) {
    const [u,v]=unproject(scene.map,e.o)
    if (a>=u-.08 && a<=u+1.08 && b>=v-.08 && b<=v+1.08) open.add(e.group)
  }
  return open
}

export function roofSurfaces(scene,art) {
  const groups=new Map()
  for (const e of scene.roofs) {
    if (!groups.has(e.group)) groups.set(e.group,[])
    groups.get(e.group).push(e)
  }
  const covers=new Map()
  for (const [id,entries] of groups) {
    const top=surface(scene.map.width,scene.map.height), g=top.getContext('2d')
    const anchors=new Set(entries.map(e=>e.o.x+','+e.o.y))
    for (const e of entries) drawPiece(g,e,art)
    for (const {o} of entries) {
      const corners=diamond(scene.map,...unproject(scene.map,o),ROOF)
      const ns=[[0,-1],[1,0],[0,1],[-1,0]]
      ns.forEach(([i,j],k)=>{
        const d=project({origin:[o.x,o.y]},i,j)
        if (anchors.has(d.x+','+d.y)) return
        const a=corners[k], b=corners[(k+1)%4]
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
    covers.set(id,top)
  }
  return covers
}

// Play adds these callbacks to the same feet-sorted queue as unit(player).
// The editor calls the same functions without an actor or an animation clock.
export function artwork(scene,art) {
  const base=floor(scene,art), roofs=roofSurfaces(scene,art)
  const reveal = new Map()
  function enqueue(list,g,actor,dt=0,cutaway=false) {
    const open=actor ? roofAt(scene,actor) : null
    for (const id of roofs.keys()) {
      const goal=(open ? open.has(id) : cutaway) ? 1 : 0
      const value=reveal.get(id) ?? goal
      reveal.set(id,actor ? value + clamp(goal-value,-dt*4.5,dt*4.5) : goal)
    }
    for (const e of scene.groundObjects) {
      const y=depth(e,actor)
      const cut=actor ? reveal.get(e.group)||0 : Number(cutaway)
      const r=e.rect
      const cover=actor && actor.y<y && actor.y>r.y && actor.x>r.x-12 && actor.x<r.x+r.w+12
      const opacity=cover && actor.y-r.y>12 && !(cut && e.o.cutaway) ? .52 : 1
      list.push({y,draw:()=>drawPiece(g,e,art,cut,opacity)})
    }
    for (const [id,canvas] of roofs) {
      const opacity=1-reveal.get(id)
      if (opacity>0) list.push({y:Infinity,draw:()=>{
        g.save()
        g.globalAlpha=opacity
        g.drawImage(canvas,0,0)
        g.restore()
      }})
    }
  }
  function draw(g,cutaway,underlay) {
    g.drawImage(base,0,0)
    underlay?.(g)
    const list=[]
    enqueue(list,g,null,0,cutaway)
    for (const item of list.sort((a,b)=>a.y-b.y)) item.draw()
  }
  return {base,enqueue,draw,reveal}
}
