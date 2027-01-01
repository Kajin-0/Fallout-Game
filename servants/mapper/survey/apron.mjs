import {roadCover} from '../road-grids.mjs'
import {hexAt,address} from '../world.mjs'

// Paint and pointer geometry only. Keep the registered crossing cells and route unchanged.
// Unit vectors of the eight world-grid images in native 32 x 12 space.
const rays=[[-1,0],[1,0],[0,1],[0,-1],[-4,1],[4,-1],[4,3],[-4,-3]]
const key=(x,y)=>x+1024*y
function cell(tile){
  const x=199-tile%200,y=Math.floor(tile/200),h=x>>1
  return key(4+Math.floor((3*h+y)/2)+(x&1),112+y-h)
}
function hull(points){
  function side(rows){
    const stack=[]
    for(const p of rows){
      while(stack.length>1){
        const a=stack.at(-2),b=stack.at(-1)
        if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break
        stack.pop()
      }
      stack.push(p)
    }
    stack.pop()
    return stack
  }
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  return side(points).concat(side(points.reverse()))
}

// A single union, including overlaps at turns. Draw only the outward
// continuation of a live footprint. Never join disconnected exit runs.
export function strips(band,tiles){
  const active=new Map(tiles.map(t=>[key(t.col,t.row),t])),out=[],ends=[]
  for(const [at,i,dx,dy] of band.marks){
    const t=active.get(cell(at))
    if(!t)continue
    const [u,v]=rays[i],pts=[]
    if(i<4)ends.push([i,t])
    for(const [x,y] of band.outlines[i]){
      const a=t.x+(dx+x)*84/32,b=t.y+(dy+y)*32/12
      pts.push([a,b],[a+u*24000,b+v*24000*64/63])
    }
    out.push(hull(pts))
  }
  // Where the registered edges actually turn, carry their shared
  // outside corner to the margin too. Do not close gaps between runs.
  for(const [i,a] of ends)if(i<2)for(const [j,b] of ends){
    if(j<2||Math.abs(a.x-b.x)>42||Math.abs(a.y-b.y)>32)continue
    const u=rays[i][0],v=rays[j][1],x=a.x,y=b.y
    out.push(hull([[x,y],[x+24000*u,y],[x+24000*u,y+24000*v],[x,y+24000*v]]))
  }
  return out
}

// Cancel shared cell edges in thirds of a world unit. Trace only the
// remaining boundaries and holes, avoiding overdraw and hairline cracks.
export function land(cells){
  const inside=new Set(cells.map(t=>key(t.col,t.row)))
  const rim=new Map(),paths=[]
  for(const t of cells){
    const {x,y,col,row}=t,l=col-1+(row&1),v=y*3
    const k=(a,b)=>a+65536*b
    const a=k(x,v-64),b=k(x+42,v-32),c=k(x+42,v+32)
    const d=k(x,v+64),e=k(x-42,v+32),f=k(x-42,v-32)
    if(!inside.has(key(l+1,row-1)))rim.set(a,b)
    if(!inside.has(key(col+1,row)))rim.set(b,c)
    if(!inside.has(key(l+1,row+1)))rim.set(c,d)
    if(!inside.has(key(l,row+1)))rim.set(d,e)
    if(!inside.has(key(col-1,row)))rim.set(e,f)
    if(!inside.has(key(l,row-1)))rim.set(f,a)
  }
  for(const start of rim.keys()){
    let p=start
    const line=[]
    do{
      line.push([p&65535,Math.floor(p/65536)/3])
      const q=rim.get(p)
      rim.delete(p)
      p=q
    }while(p!==start&&p!==undefined)
    if(p!==start)throw Error('Open survey surface')
    paths.push(line)
  }
  return paths
}
function shape(lines){
  const path=new Path2D()
  for(const line of lines){
    path.moveTo(...line[0])
    for(let i=1;i<line.length;i++)path.lineTo(...line[i])
    path.closePath()
  }
  return path
}
// Occupancy partitions the survey lattice but doesn't change its floor.
// In particular a single tree can deny seven cells. It only hides the
// stipple where its own art has ink. Never use a path test as a stencil.
export function surface(s){
  const sea=new Set((s.map.survey.water||[]).map(([x,y])=>key(x,y)))
  return s.allCells.concat(s.denied).filter(t=>!sea.has(key(t.col,t.row)))
}

// The terrain renderer paints a continuous plate for a compact outdoor
// map. A survey instead has a sparse list of 80 x 36 floor diamonds.
// Coalesce runs on the original tile axes. One nonzero clip has no seams
// across a row and cannot paint an unallocated square or open sea.
const openWater=/^(SHORE0[89]|SHORE10|SEAS\d+)$/i

function dryFloor(reg,id){
  const name=reg.get(id)?.label
  return id!==undefined&&name!=='BLD2043'&&!openWater.test(name)
}

export function groundRuns({map,reg}){
  if(!map.survey){
    if(map.indoor&&map.boundary)return [map.boundary]
    return [[[0,0],[map.width,0],[map.width,map.height],[0,map.height]]]
  }
  const rows=new Map(),dry=new Map()
  for(const [at,id] of Object.entries(map.terrain)){
    if(!dry.has(id))dry.set(id,dryFloor(reg,id))
    if(!dry.get(id))continue
    const [u,v]=at.split(',').map(Number)
    if(!rows.has(v))rows.set(v,[])
    rows.get(v).push(u)
  }
  const [x,y]=map.origin,point=(u,v)=>[x+126*u+84*v,y-32*u+64*v]
  const result=[]
  for(const [v,row] of rows){
    row.sort((a,b)=>a-b)
    for(let i=0;i<row.length;i++){
      const a=row[i]
      while(row[i+1]===row[i]+1)i++
      const b=row[i]+1
      result.push([point(a,v),point(b,v),point(b,v+1),point(a,v+1)])
    }
  }
  return result
}

export function footprint({x,y}){
  return [[x,y-64/3],[x+42,y-32/3],[x+42,y+32/3],[x,y+64/3],[x-42,y+32/3],[x-42,y-32/3]]
}

// Trace the outside of each live mouth in narrow lanes. Keep the inner
// edge and the ends of the original hexes, including diagonal frontages.
// A following destination or a new room stops a lane. No convex hull
// across an entire street, since that would close an unmarked opening.
export function streetStrips(s,ex,others,roomAt){
  const {side,tiles}=ex,polys=tiles.map(footprint)
  if(!side)return polys
  const vertical=side==='W'||side==='E',sign=side==='W'||side==='N'?-1:1
  const along=t=>vertical?t.y:t.x,out=t=>sign*(vertical?t.x:t.y)
  const point=(u,v)=>vertical?[sign*v,u]:[u,sign*v]
  const start=vertical?s.map.hexY:75
  const step=vertical?32/3:42,half=vertical?2:1
  const extent=sign<0?0:vertical?s.map.width:s.map.height
  const lanes=new Map()
  for(const t of tiles){
    const i=Math.round((along(t)-start)/step)
    for(let k=i-half;k<i+half;k++)lanes.set(k,Math.min(lanes.get(k)??Infinity,out(t)))
  }
  const other=others.filter(e=>e!==ex).flatMap(e=>e.tiles)
  for(const [i,from] of lanes){
    const a=start+i*step,b=a+step,mid=(a+b)/2
    let end=extent
    for(const t of other){
      if(out(t)<=from||Math.abs(along(t)-mid)>=step*half)continue
      end=Math.min(end,out(t)-(vertical?42:64/3))
    }
    if(roomAt&&s.roofCells.size){
      const stride=vertical?21:8
      for(let v=from+stride;v<end;v+=stride){
        const [x,y]=point(mid,v)
        if(roomAt(x,y)){end=v;break}
      }
    }
    if(end>from)polys.push(hull([point(a,from),point(b,from),point(a,end),point(b,end)]))
  }
  return polys
}

// One plan per assembled scene, shared by its exits. A door refresh or
// different set of visible gates builds a fresh plan. Panning and changing
// zoom only change the transform and the phase of the two-pixel texture.
export function floorClip(s){
  let path
  return ()=>{
    if(!path){
      path=shape(groundRuns(s))
      s=null // The retained floor stencil must not keep a departed town alive.
    }
    return path
  }
}
// Keep only the active scene on a given canvas. Use the same integer
// origin and the same Path2D clips as the direct pass. Bound the cache in
// backing pixels and skip unseen exits before touching a floor stencil.
const views=new WeakMap()
export function carpet(clip,build,sceneKey=clip){
  let band,left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  function stamp(g,tm,x,y,pattern){
    g.save()
    g.setTransform(tm.a,tm.b,tm.c,tm.d,x,y)
    if(clip)g.clip(clip())
    g.clip(band)
    g.setTransform(1,0,0,1,x%2,y%2)
    g.fillStyle=pattern
    g.fillRect(-2,-2,g.canvas.width+4,g.canvas.height+4)
    g.restore()
  }
  return (ctx,tm,pattern,world)=>{
    if(!band){
      const lines=build()
      for(const line of lines)for(const [x,y] of line){
        left=Math.min(x,left);top=Math.min(y,top)
        right=Math.max(x,right);bottom=Math.max(y,bottom)
      }
      band=shape(lines)
    }
    const x=Math.round(tm.e),y=Math.round(tm.f)
    const {a,b,c,d}=tm,{width,height}=ctx.canvas
    if(b||c||a<=0||d<=0||!ctx.canvas.ownerDocument)
      return stamp(ctx,tm,x,y,pattern)
    const L=Math.floor(left*a)-1,R=Math.ceil(right*a)+1,T=Math.floor(top*d)-1,U=Math.ceil(bottom*d)+1
    const l=Math.max(-x,L),r=Math.min(width-x,R),t=Math.max(-y,T),u=Math.min(height-y,U)
    if(l>=r||t>=u)return
    const budget=3072*1024
    const size=(r-l)*(u-t)
    if(size>budget)return stamp(ctx,tm,x,y,pattern)
    let view=views.get(ctx)
    if(!view||view.sceneKey!==sceneKey||view.a!==a||view.d!==d){
      view={sceneKey,a,d,tiles:new Map(),pixels:0}
      views.set(ctx,view)
    }
    let tile=view.tiles.get(band)
    if(!tile||tile.world!==world||l<tile.l||t<tile.t||r>tile.r||u>tile.u){
      // Keep a small guard band for scrolling. Stamps share the original
      // integer pixel lattice, so a pan needs only an integer translation.
      const inset=Math.max(0,Math.min(128,Math.floor((Math.sqrt((r-l-u+t)**2+4*budget)-(r-l+u-t))/4)))
      const x0=Math.max(L,l-inset),x1=Math.min(R,r+inset)
      const y0=Math.max(T,t-inset),y1=Math.min(U,u+inset)
      const pixels=(x1-x0)*(y1-y0)
      if(tile)view.pixels-=tile.size
      if(view.pixels+pixels>budget){
        view.tiles.clear()
        view.pixels=0
      }
      const cv=tile?.cv||ctx.canvas.ownerDocument.createElement('canvas')
      if(cv.width!==x1-x0)cv.width=x1-x0
      if(cv.height!==y1-y0)cv.height=y1-y0
      const g=cv.getContext('2d')
      if(tile)g.clearRect?.(0,0,cv.width,cv.height)
      stamp(g,tm,-x0,-y0,pattern)
      tile={cv,l:x0,t:y0,r:x1,u:y1,size:pixels,world}
      view.tiles.set(band,tile)
      view.pixels+=pixels
    }
    if(tile.size>size*1.2){
      ctx.drawImage(tile.cv,l-tile.l,t-tile.t,r-l,u-t,x+l,y+t,r-l,u-t)
      return
    }
    ctx.drawImage(tile.cv,x+tile.l,y+tile.t)
  }
}
// A solid object can also suppress a source marker itself. Restore its
// *paint only* when the original marks form an unbroken axial course
// bracketed by live crossings. Never propagate from an isolated marker,
// over a missing source mark, or past the last live cell.
export function course(s,tiles){
  const {marks}=s.map.survey.band
  const live=new Map(tiles.map(t=>[key(t.col,t.row),t]))
  const blocked=new Map(s.denied.map(t=>[key(t.col,t.row),t]))
  const runs=new Map(),out=new Set(tiles)
  for(const [at,i,dx,dy] of marks){
    if(i>=4)continue
    const id=cell(at),t=live.get(id)||blocked.get(id)
    if(!t)continue
    const x=t.x+dx*84/32,y=t.y+dy*32/12
    const k=i+':'+(i<2?x:y)
    if(!runs.has(k))runs.set(k,[])
    runs.get(k).push({t,at:i<2?y:x,step:i<2?64:84,active:live.has(id)})
  }
  for(const run of runs.values()){
    run.sort((a,b)=>a.at-b.at)
    let last
    const pending=[]
    for(const p of run){
      if(last&&p.at-last.at>p.step){last=null;pending.length=0}
      if(p.active){
        for(const t of pending)out.add(t)
        pending.length=0
      }else if(last)pending.push(p.t)
      else continue
      last=p
    }
  }
  return [...out]
}

// A few old charter mouths were authored on a sea tile. Preserve their
// clickable footprint exactly. Do not fan them out onto open water.
export function street(s,e,edges,clip,roomAt,tileAt){
  const offshore=s.map.survey&&e.tiles.some(t=>openWater.test(s.reg.get(s.map.terrain[tileAt(t)])?.label))
  if(e.street&&s.map.streetBounds&&!offshore){
    const {map,reg}=s
    const dry=p=>dryFloor(reg,map.terrain[address(map,p)])
    const cells=roadCover(map,e.side,e.link.frontage,dry)
    const paint=carpet(clip,()=>land([...cells.values()]))
    // Only a pointer can use the extension. A path, landing, AP charge
    // and permission check still refer to the registered lip exclusively.
    paint.hit=p=>{
      const t=hexAt(map,p)
      return cells.has(key(t.col,t.row))&&dry(p)
    }
    return paint
  }
  if(e.street||!e.side||offshore){
    const local=()=>e.tiles.map(footprint)
    return carpet(null,local,clip)
  }
  return carpet(clip,()=>streetStrips(s,e,edges,roomAt))
}

export function apron(s,tiles,clip=floorClip(s)){
  return carpet(clip,()=>strips(s.map.survey.band,course(s,tiles)))
}
