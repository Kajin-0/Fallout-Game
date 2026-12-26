import * as W from './world.mjs'
import {drawPiece,path,surface,tile} from './render.mjs'

function hexPath(g,c,scale) {
  g.beginPath()
  for (let i=0;i<6;i++) {
    const a=Math.PI*(.5+i/3)
    g.lineTo(c.x+48.5*scale*Math.cos(a), c.y+21.33*scale*Math.sin(a))
  }
  g.closePath()
}

export function diagnostic(g,scene,zoom=1) {
  g.save()
  g.lineWidth=1/zoom
  g.strokeStyle='#7ceaceaf'
  g.fillStyle='#519c8b32'
  for (const c of scene.cells) {
    hexPath(g,c,.86)
    g.fill()
    g.stroke()
  }
  g.strokeStyle='#ff927e'
  g.fillStyle='#d640285e'
  for (const {poly} of scene.solids) {
    path(g,poly)
    g.fill()
    g.stroke()
  }
  for (const c of [...scene.denied,...scene.islands]) {
    hexPath(g,c,.45)
    g.stroke()
    g.fill()
  }
  g.restore()
}

export function viewport(canvas, art) {
  const g=canvas.getContext('2d')
  const outlines=new Map()
  const cam={zoom:1,x:0,y:0}
  const box=()=>({x:canvas.clientWidth/2,y:canvas.clientHeight/2})
  function fit(map) {
    cam.zoom=Math.min((canvas.clientWidth-40)/map.width,(canvas.clientHeight-70)/map.height)
    cam.x=box().x-map.width*cam.zoom/2
    cam.y=box().y-map.height*cam.zoom/2
  }
  function zoom(n,p=box()) {
    Object.assign(cam,W.zoomAt(cam,p,W.clamp(n,.10,4)))
  }
  function local(e) {
    const b=canvas.getBoundingClientRect()
    return {x:e.clientX-b.left,y:e.clientY-b.top}
  }
  function outline(e) {
    const {x,y,w,h}=e.rect
    if (!outlines.has(e.p.id)) {
      const {mask}=art.get(e.p.id)
      const image=surface(mask.width,mask.height), brush=image.getContext('2d')
      brush.drawImage(mask,0,0)
      brush.globalCompositeOperation='source-in'
      brush.fillStyle='#a4ffe4'
      brush.fillRect(0,0,image.width,image.height)
      outlines.set(e.p.id,image)
    }
    const img=outlines.get(e.p.id)
    const d=1.9/cam.zoom
    for (const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]]) g.drawImage(img,x+d*a,y+d*b,w,h)
    drawPiece(g,e,art)
  }
  function render({scene,visual,grid,cut,debug,selected,ghost,stroke,hoverTile,spawn}) {
    const {map}=scene, {zoom:z}=cam
    const ratio=window.devicePixelRatio||1
    const w=Math.round(canvas.clientWidth*ratio), h=Math.round(canvas.clientHeight*ratio)
    if (canvas.width!==w || canvas.height!==h) {canvas.width=w;canvas.height=h}
    g.resetTransform()
    g.clearRect(0,0,w,h)
    g.setTransform(z*ratio,0,0,z*ratio,cam.x*ratio,cam.y*ratio)
    g.save()
    g.shadowColor='#0009'
    g.shadowBlur=25
    g.fillStyle='#201e1b'
    g.fillRect(0,0,map.width,map.height)
    g.restore()
    g.save()
    g.beginPath()
    g.rect(0,0,map.width,map.height)
    g.clip()
    visual.draw(g,cut,()=>{
      function brush(cell,id) {
        const at=W.project(map,...cell.split(',').map(Number))
        tile(g,art.get(id).image,at)
      }
      if (stroke) for (const [cell,id] of stroke) brush(cell,id)
      if (hoverTile) brush(hoverTile.cell,hoverTile.id)
      if (grid) {
        g.strokeStyle='#eee4c15e'
        g.lineWidth=.7/z
        for (const cell of Object.keys(map.terrain)) {
          path(g,W.diamond(map,...cell.split(',').map(Number)))
          g.stroke()
        }
      }
    })
    if (debug) diagnostic(g,scene,z)
    g.lineWidth=1.6/z
    const active=scene.ids.get(selected)
    if (active && !ghost && !(cut && active.p.layer==='roof')) {
      outline(active)
      g.beginPath()
      g.arc(active.anchor.x,active.anchor.y,4/z,0,2*Math.PI)
      g.fillStyle='#112c2d'
      g.fill()
      g.strokeStyle='#a4ffe4'
      g.stroke()
    }
    if (hoverTile || selected?.includes(',')) {
      const cell=hoverTile?.cell || selected
      path(g,W.diamond(map,...cell.split(',').map(Number)))
      g.strokeStyle='#a4ffe4'
      g.fillStyle='#8edbc229'
      g.fill()
      g.stroke()
    }
    if (ghost) {
      const e=ghost
      drawPiece(g,e,art,0,.77)
      g.strokeStyle='#b3ffe4'
      g.fillStyle='#62cfb333'
      for (const poly of e.shapes) {path(g,poly);g.fill();g.stroke()}
      if (e.p.layer==='roof') {
        path(g,W.diamond(map,...W.unproject(map,e.o),W.ROOF))
        g.stroke()
      }
    }
    const start=spawn||W.hex(map,...map.spawn)
    g.lineWidth=2/z
    const valid=spawn ? start.row>=0 && start.col>=0 && start.x<=map.width-42 && start.y<=map.height-36 && !W.blocker(scene.solids,start) : scene.start
    g.strokeStyle=valid ? '#ffda8d' : '#ff8c76'
    g.fillStyle='#392b16bd'
    hexPath(g,start,.91)
    g.fill()
    g.stroke()
    g.fillStyle=g.strokeStyle
    path(g,[{x:start.x-7,y:start.y-8},{x:start.x+11,y:start.y},{x:start.x-7,y:start.y+8}])
    g.fill()
    g.restore()
  }
  return {cam,fit,zoom,local,render}
}
