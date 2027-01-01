// Detached, street-level surveys only. Keep a single canonical road mouth,
// two courses deep along the native B axis. Each pair of lateral steps
// completes one A tile. The address at the middle remains the link hint.
import * as W from './world.mjs'

const require=(ok,why)=>{if(!ok)throw Error('Street grid: '+why)}
export function opening(m,cell,side){
  require(side==='N'||side==='S','unsupported bearing')
  const {x,y}=W.hex(m,...cell),s=side==='S'?1:-1,grid=[]
  for(let i=-5;i<5;i++){
    const r=Math.floor(i/2)
    for(const j of [0,s]){
      const c=W.hexAt(m,{x:x+84*i-42*r+j*42,y:y+(j-r)*32})
      grid.push([c.col,c.row])
    }
  }
  return grid
}

const reverse={N:'S',S:'N',W:'E',E:'W'}
export function streets(root,map){
  require(!root.m01&&!root.charter&&!root.edition&&!root.routes&&!map.indoor&&!map.district&&
    !map.highland&&!map.trail&&!map.perimeter&&map.survey&&!map.survey.source&&map.spatial===1&&
    map.elevation===0&&map.roadGrids===1,'detached outdoor survey required')
  const used=new Set([String(map.spawn)])
  // Vertical fixtures are object interactions certified by validateFloors.
  // Never send their work hexes to the apron painter or walking trigger.
  return map.exits.filter(link=>link.vertical===undefined).map(link=>{
    const {id,cell,side,cells:grid,label}=link
    const other=root.maps.find(m=>m.id===link.to)
    const back=other?.exits?.find(e=>e.id===link.target)
    require(other?.id!==map.id&&other?.roadGrids===1&&back?.to===map.id&&back.target===id&&
      Object.hasOwn(reverse,side)&&back.side===reverse[side]&&!link.step&&link.arrival&&back.arrival,'unpaired link '+id)
    if(map.streetBounds){
      require(link.frontage,'missing frontage')
      const a=frontage(map,side,link.frontage)
      require(String(a.cell)===String(cell)&&String(back.arrival)===String(a.landing),'bad approach '+id)
      require(JSON.stringify(grid)===JSON.stringify(a.grid),'incomplete opening '+id)
    }else require(!link.frontage&&JSON.stringify(grid)===JSON.stringify(opening(map,cell,side)),'incomplete opening '+id)
    for(const h of grid){
      require(!used.has(String(h)),'duplicate or spawn '+h)
      used.add(String(h))
    }
    return {id,link,cell,label,side,kind:'town',perimeter:grid,street:true}
  })
}

export function certifyStreets(root,map,reg){
  const specs=streets(root,map)
  const sc=W.compilePlay(map,reg),ground=new Set(sc.cells)
  const free=h=>{
    const c=sc.byHex.get(String(h))
    require(ground.has(c)&&!sc.roofCells.has(W.roomAddress(map,c)),'obstructed '+h)
    return c
  }
  const all=new Set(specs.flatMap(e=>e.perimeter.map(free)))
  for(const e of map.exits.filter(e=>e.vertical)){
    const back=root.maps.find(m=>m.id===e.to)?.exits.find(p=>p.id===e.target)
    require(back?.vertical&&[e.cell,back.arrival,back.vertical.party].every(h=>
      !all.has(sc.byHex.get(String(h)))),'vertical work or arrival on crossing')
  }
  for(const e of specs){
    const tiles=new Set(e.perimeter.map(free)),seen=new Set([free(e.cell)])
    for(const c of seen)for(const q of c.near)if(tiles.has(q))seen.add(q)
    require(seen.size===tiles.size,'disconnected strip')
    if(map.streetBounds)for(const c of tiles)
      require(W.neighbors(map,c).some(p=>!sc.byHex.has([p.col,p.row].join())),'interior strip')
    const arrival=root.maps.find(m=>m.id===e.link.to).exits.find(l=>l.id===e.link.target).arrival
    require(!all.has(free(arrival)),'landing on crossing')
  }
}

// Native half-steps. A square owns columns -1,0 and courses 0,1.
// Walk support ends here even when more ground is painted for the camera.
export function frontage(m,side,design){
  const [u,v,right,bottom]=m.streetBounds
  const {span,turn,offset,inset}=design
  const end=2*(right-u),last=2*(bottom-v)+1,s=side==='S'?1:-1
  require(Object.hasOwn(reverse,side)&&[span,turn,offset,inset].every(Number.isInteger)&&
    span>=11&&span<=38&&turn>=0&&turn<=span/2&&inset>=3&&inset<=10,'invalid approach')
  const p=W.project(m,u,v),x=p.x+84,y=p.y-5
  function at(i,j){
    const n=Math.floor(i/2)
    require(i>=-1&&i<=end&&j>=0&&j<=last,'missing support')
    const c=W.hexAt(m,{x:x+84*i-42*n+42*j,y:y+32*(j-n)})
    return [c.col,c.row]
  }
  // Along A the last playable half-columns have opposite phase.
  // Lateral mouths use straight courses along B. Turns are supported
  // on the N/S run and keep the established R02 end-column convention.
  if(side==='W'||side==='E'){
    require(!turn,'lateral corner')
    const d=side==='W'?-1:1,lip=d<0?-1:end
    const mid=Math.floor(last/2)+offset,first=mid-Math.floor(span/2)
    const inside=lip-d*inset
    return {side,design,grid:Array.from({length:span},(_,i)=>at(lip,first+i)),
      cell:at(lip,mid),landing:at(inside,mid),seats:[at(inside,mid-2),at(inside,mid+2)]}
  }
  const lip=s>0?last:0,mid=turn?end-Math.floor((span-turn)/2):Math.floor(end/2)+offset
  const first=turn?end+1-(span-turn):mid-Math.floor(span/2)
  const grid=Array.from({length:span},(_,i)=>i<span-turn?at(first+i,lip):at(end,lip-s*(i-span+turn+1)))
  return {side,design,grid,cell:at(mid,lip),landing:at(mid,lip-s*inset),
    seats:[-1,1].map(d=>at(mid+2*d,lip-s*inset))}
}

// Carry each open half-column through its own contiguous backing. The
// outside of an L needs both offsets together. A + j*B/2 remains on a
// native center, unlike a screen-space extrusion of the bounding box.
export function roadCover(map,side,design,dry){
  const {grid}=frontage(map,side,design)
  const across=grid.length-design.turn,sign=side==='N'?-1:1
  const cells=new Map()
  function add(t){
    cells.set(t.col+1024*t.row,t)
    // Retain the first straddling hex too. The exact floor clip trims it.
    return dry(t)
  }
  if(side==='W'||side==='E'){
    const d=side==='E'?1:-1
    for(const h of grid){
      let p=W.hex(map,...h)
      for(let j=0;add(p);j++)p=W.hexAt(map,{x:p.x+d*(j%2?42:84),y:p.y-d*(j%2?32:0)})
    }
    return cells
  }
  function outward(t){
    let p=t
    while(add(p)){
      p=W.hexAt(map,{x:p.x+42*sign,y:p.y+32*sign})
    }
  }
  for(let i=0;i<grid.length;i++){
    const t=W.hex(map,...grid[i])
    if(i<across)outward(t)
    else add(t)
    if(design.turn&&i>=across-1){
      let p=t
      for(let j=0;dry(p);j++){
        p=W.hexAt(map,{x:p.x+(j%2?42:84),y:p.y-(j%2?32:0)})
        if(i===across-1)outward(p)
        else add(p)
      }
    }
  }
  return cells
}
