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

export function streets(root,map){
  require(!root.m01&&!root.charter&&!root.edition&&!root.routes&&!map.indoor&&!map.district&&
    !map.highland&&!map.trail&&!map.perimeter&&map.survey&&!map.survey.source&&map.spatial===1&&
    map.elevation===0&&map.roadGrids===1,'detached outdoor survey required')
  const used=new Set([String(map.spawn)])
  return map.exits.map(link=>{
    const {id,cell,side,cells:grid,label}=link
    const other=root.maps.find(m=>m.id===link.to)
    const back=other?.exits?.find(e=>e.id===link.target)
    require(other?.id!==map.id&&other?.roadGrids===1&&back?.to===map.id&&back.target===id&&
      back.side===(side==='N'?'S':'N')&&!link.step&&link.arrival&&back.arrival,'unpaired link '+id)
    require(JSON.stringify(grid)===JSON.stringify(opening(map,cell,side)),'incomplete opening '+id)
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
  for(const e of specs){
    const tiles=new Set(e.perimeter.map(free)),seen=new Set([free(e.cell)])
    for(const c of seen)for(const q of c.near)if(tiles.has(q))seen.add(q)
    require(seen.size===tiles.size,'disconnected strip')
    const arrival=root.maps.find(m=>m.id===e.link.to).exits.find(l=>l.id===e.link.target).arrival
    require(!all.has(free(arrival)),'landing on crossing')
  }
}
