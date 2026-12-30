import {plane} from './shell.mjs'
import * as W from './world.mjs'
import {illuminate,activeLight} from './lighting.mjs'
import {drawPiece,path,surface,tile} from './render.mjs'

function hexPath(g,c,scale) {
  g.beginPath()
  for (let i=0;i<6;i++) {
    const a=Math.PI*(.5+i/3)
    g.lineTo(c.x+48.5*scale*Math.cos(a), c.y+21.33*scale*Math.sin(a))
  }
  g.closePath()
}

export function diagnostic(g,scene,zoom=1,channel='move',start=scene.start,occupied) {
  g.save()
  g.lineWidth=1/zoom
  g.strokeStyle='#7ceaceaf'
  g.fillStyle='#519c8b32'
  if(channel==='move'){
    const costs=scene.map.spatial&&W.paths(start,{occupied}).cost
    for (const c of costs?costs.keys():scene.cells) {
      hexPath(g,c,.86)
      g.fill()
      g.stroke()
    }
    if(costs&&zoom>.47){
      g.save()
      g.textAlign='center'
      g.fillStyle='#e9fff4'
      g.shadowColor='#000'
      g.shadowBlur=3
      g.font='bold '+Math.min(19,12/zoom)+'px monospace'
      for(const [cell,n] of costs)g.fillText(n,cell.x,cell.y+5)
      g.restore()
    }
    g.strokeStyle='#ff927e'
    g.fillStyle='#d640285e'
    for (const c of [...scene.denied,...(costs?scene.allCells.filter(c=>!costs.has(c)):scene.islands)]) {
      hexPath(g,c,.45)
      g.stroke()
      g.fill()
    }
  }
  g.strokeStyle=channel==='move'?'#ff927e':'#ffdd8d'
  g.fillStyle=channel==='move'?'#d640285e':'#ffad3688'
  for (const {poly,flags} of scene.layers[channel]) {
    g.globalAlpha=.4+.6*Number(flags[channel])
    path(g,poly)
    g.fill()
    g.stroke()
  }
  if(scene.map.boundary){
    path(g,scene.map.boundary.map(([x,y])=>({x,y})))
    g.setLineDash([12/zoom,5/zoom])
    g.strokeStyle='#fcdca5';g.lineWidth=3/zoom;g.stroke()
  }
  g.restore()
}

export function viewport(canvas, art) {
  const g=canvas.getContext('2d')
  const outlines=new WeakMap()
  const cam={zoom:1,x:0,y:0}
  const box=()=>({x:canvas.clientWidth/2,y:canvas.clientHeight/2})
  let minimum=.1
  function fit(map) {
    minimum=map.survey?.025:.1
    if(map.survey&&map.objects.length){
      // Frame the occupied district, including exits. The blank supports
      // in a full diamond should not leave the town a speck in the middle.
      let l=map.width,r=0,t=map.height,b=0
      const include=p=>{
        l=Math.min(l,p.x);t=Math.min(t,p.y)
        r=Math.max(r,p.x);b=Math.max(b,p.y)
      }
      for(const o of map.objects)include(o)
      for(const e of map.exits||[])include(W.hex(map,...e.cell))
      include(W.hex(map,...map.spawn))
      cam.zoom=W.clamp(Math.min((canvas.clientWidth-48)/(r-l+440),(canvas.clientHeight-56)/(b-t+540)),minimum,1)
      cam.x=box().x-(l+r)*cam.zoom/2
      cam.y=box().y-(t+b-220)*cam.zoom/2
      return
    }
    cam.zoom=Math.min((canvas.clientWidth-40)/map.width,(canvas.clientHeight-70)/map.height)
    cam.x=box().x-map.width*cam.zoom/2
    cam.y=box().y-map.height*cam.zoom/2
  }
  function zoom(n,p=box()) {
    Object.assign(cam,W.zoomAt(cam,p,W.clamp(n,minimum,4)))
  }
  function local(e) {
    const b=canvas.getBoundingClientRect()
    return {x:e.clientX-b.left,y:e.clientY-b.top}
  }
  function outline(e) {
    const {x,y,w,h}=e.course?.rect||e.rect
    const asset=art.get(e.p.id),key=e.source&&asset?.registered||asset
    if(!key)return
    if (!outlines.has(key)) {
      const {mask}=key
      const image=surface(mask.width,mask.height), brush=image.getContext('2d')
      brush.drawImage(mask,0,0)
      brush.globalCompositeOperation='source-in'
      brush.fillStyle='#a4ffe4'
      brush.fillRect(0,0,image.width,image.height)
      outlines.set(key,image)
    }
    const img=outlines.get(key)
    const d=1.9/cam.zoom
    g.save();plane(g,e)
    for (const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]]) g.drawImage(img,x+d*a,y+d*b,w,h)
    g.restore()
    drawPiece(g,e,art)
  }
  function marker(e,z,tune=false) {
    const r=e.rect
    g.save()
    g.strokeStyle=e.solid?'#ffb681':'#b3ffe4'
    g.fillStyle=e.solid?'#ed955735':'#62cfb333'
    g.lineWidth=1.45/z
    for (const poly of e.shapes) {path(g,poly);g.fill();g.stroke()}
    if (e.p.layer==='roof') {
      g.strokeRect(e.o.x-2/z,e.o.y-2/z,4/z,4/z)
    }
    if (tune) {
      g.setLineDash([5/z,4/z])
      g.strokeStyle='#acefe4'
      g.strokeRect(r.x,r.y,r.w,r.h)
      g.setLineDash([])
    }
    const a=e.anchor
    g.fillStyle='#13292a'
    g.strokeStyle='#a4ffe4'
    g.beginPath()
    g.arc(a.x,a.y,4/z,0,2*Math.PI)
    g.fill()
    g.stroke()
    for (const k of [-1,1]) {
      g.beginPath()
      g.moveTo(a.x+5*k/z,a.y)
      g.lineTo(a.x+10*k/z,a.y)
      g.moveTo(a.x,a.y+5*k/z)
      g.lineTo(a.x,a.y+10*k/z)
      g.stroke()
    }
    g.restore()
  }

  function drawTrace(start,{cell,route,obstacle},z) {
    if (!start) return
    g.save()
    g.strokeStyle=route.length?'#93ffda':'#ff9364'
    g.lineWidth=3/z
    g.lineJoin='round'
    g.beginPath()
    for (const step of route) g.lineTo(step.x,step.y+5/z)
    g.stroke()
    hexPath(g,cell,.96)
    g.stroke()
    g.setLineDash([6/z,5/z])
    g.strokeStyle=obstacle?'#ff7e62':'#fff3a2'
    g.lineWidth=2/z
    g.beginPath()
    g.moveTo(start.x,start.y)
    g.lineTo(cell.x,cell.y)
    g.stroke()
    g.restore()
  }

  function render({scene,visual,grid,cut,debug,selected,selection,ghosts=[],stroke,hoverTile,spawn,marquee,tune,trace,overlay,previewHour}) {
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
        if(art.has(id)){
          if(map.survey)g.drawImage(art.get(id).image,at.x,at.y-32,210,96)
          else tile(g,art.get(id).image,at)
        }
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
    if(Number.isFinite(previewHour)&&activeLight(scene))illuminate(g,scene,visual.reveal,previewHour*60)
    if (debug) diagnostic(g,scene,z,typeof debug==='string'?debug:'move')
    g.lineWidth=1.6/z
    if (trace) drawTrace(scene.start,trace,z)
    if (!ghosts.length) for (const id of selection) {
      const e=scene.ids.get(id)
      if (!e || (cut && (e.p.layer==='roof'||e.o.onRoof||(!e.dx&&e.o.cutaway)))) continue
      if (!(cut && e.o.cutaway && e.dx)) outline(e)
      marker(e,z,tune)
    }
    if (marquee) {
      const {a,b}=marquee
      g.strokeStyle='#a4ffe4'
      g.fillStyle='#75dcc426'
      g.fillRect(a.x,a.y,b.x-a.x,b.y-a.y)
      g.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y)
    }
    if (hoverTile || selected?.includes(',')) {
      const cell=hoverTile?.cell || selected
      path(g,W.diamond(map,...cell.split(',').map(Number)))
      g.strokeStyle='#a4ffe4'
      g.fillStyle='#8edbc229'
      g.fill()
      g.stroke()
    }
    for (const e of ghosts) {
      drawPiece(g,e,art,0,.77)
      marker(e,z,tune)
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
    overlay?.(g,z)
    g.restore()
  }
  return {cam,fit,zoom,local,render}
}
