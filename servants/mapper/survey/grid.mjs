// The historical square and hex lattices share a projection. Never round
// between the two, or accumulate a half-cell error at a long facade.
import {stops} from './furniture.mjs'
export const A=[126,-32], B=[84,64], ridge=256
// The kit's two pixels per source pixel become 84/32 horizontally
// and 32/12 vertically. Registered frames already carry those dimensions.
export const kitX=A[0]/96,kitY=B[1]/48
export const actorHeight=Math.round(148*kitY)
const ring=[[0,0],[-84,0],[84,0],[-42,-32],[42,-32],[-42,32],[42,32]]
// Adjacent MultiHex lobes must also touch along a grazed shot line.
const outline=[[0,-2],[42,-1],[42,1],[0,2],[-42,1],[-42,-1]]
const large=ring.map(([x,y])=>outline.map(([u,v])=>[x+u,y+v*32/3]))
const rib=[[0,-21],[42,-10],[42,10],[0,21],[-42,10],[-42,-10]]
const cellKey=(i,j)=>i+','+j

export function markedPiece(o,reg,nativeRoof=0) {
  const original=reg.get(o.proto)
  const lifted=o.door?.open
  const p=lifted&&original.opened?reg.get(original.opened):original
  const {x,y}=o,scale=o.scale??1
  const [ox,oy]=o.offset||[0,0]
  const roof=p.layer==='roof'
  const pivot=o.pivot||p.pivot
  // Recovered assemblies on a native yard. Scale the picture about the
  // transferred pin. Movement still occupies one actual gameplay hex.
  const sx=nativeRoof?1/kitX:1,sy=nativeRoof?1/kitY:1
  let w=p.width*scale*sx,h=p.height*scale*sy
  let l=x+ox-w*pivot[0],t=y+oy-h*pivot[1]
  if(roof){w=210*sx;h=96*sy;l=x;t=y-(nativeRoof||ridge)-32*sy}
  const rect={x:l,y:t,w,h}
  const foot=o.foot||p.foot
  const solid=!lifted&&!roof&&(o.solid??p.defaultSolid??p.layer==='walls')
  const sight=!lifted&&!roof&&(o.sight??solid)
  let shapes=[]
  if(!roof&&(solid||sight||o.channels||p.channels||o.footprints)){
    if(o.multiHex&&!o.footprints){
      shapes=large.map(poly=>poly.map(([u,v])=>({x:x+u,y:y+v})))
    }else{
      const local=o.footprints?.map(f=>f.poly)||[foot.length?
        rib.map(([u,v])=>[u*foot[0]/42,v*foot[1]/21]):rib]
      shapes=local.map(poly=>poly.map(([u,v])=>({x:x+u*scale,y:y+v*scale})))
    }
  }
  return {o,p,anchor:{x,y},rect,dx:0,dy:0,foot,pivot,slope:0,solid,sight,shapes,
    leaf:null,group:o.group||'ground',invisible:lifted&&!original.opened}
}

// The same graph serves walking, AP paths, inspection, NPCs and shots.
// Source pins are unpainted blockers. The player never walks on the unused
// black diamond beyond the authored floor. Empty ground remains paintable.
export function lattice(map,entries,existingFloor){
  const blocked=new Set(map.survey.pins.map(c=>cellKey(...c)))
  const floor=existingFloor||new Map()
  if(!existingFloor)for(const key of Object.keys(map.terrain)){
    const [u,v]=key.split(',').map(Number)
    const b=map.streetBounds
    if(b&&(u<b[0]||v<b[1]||u>b[2]||v>b[3]))continue
    const r=112-u+2*v
    for(let j=0;j<2;j++){
      const row=r+j
      const col=4+Math.floor((3*u+2*v+j)/2)
      floor.set(cellKey(col,row),[col,row])
      const other=col-1+(row&1)
      if(u>0)floor.set(cellKey(other,row+1),[other,row+1])
    }
  }
  // Standard one-hex panels cannot intersect an edge between two
  // other cells. Only run polygon tests near hand-placed shapes.
  const special=new Set()
  for(const e of entries)if(e.flags.move){
    const o=e.o
    if(o.fitting)for(const h of stops(o))blocked.add(cellKey(...h))
    const i=Math.floor((o.x-75)/84),j=o.y/32
    if(e.solid&&e.p.survey&&!o.footprints&&!o.foot&&!o.scale&&Number.isInteger(j)&&
        o.x===75+84*i+42*(j&1)){
      if(o.multiHex){
        for(const [dx,dy] of ring)blocked.add(cellKey(Math.floor((o.x+dx-75)/84),j+dy/32))
      }else blocked.add(cellKey(i,j))
      continue
    }
    for(const poly of e.shapes){
      const xs=poly.map(p=>(p.x-75)/84),ys=poly.map(p=>p.y/32)
      const left=Math.floor(Math.min(...xs))-2,right=Math.ceil(Math.max(...xs))+1
      const top=Math.floor(Math.min(...ys))-1,bottom=Math.ceil(Math.max(...ys))+1
      for(let row=top;row<=bottom;row++)
        for(let col=left;col<=right;col++)special.add(col+row*256)
    }
  }
  return {floor,blocked,special}
}

export function populate(map,mask,previous,hex,admits,edge,byHex,denied,door){
  const all=new Array(256*336)
  for(const [k,[i,j]] of mask.floor){
    if(i<0||j<0||i>=256||j>=336)continue
    const c=previous?.byHex.get(k)||hex(map,i,j)
    if(mask.blocked.has(k)||((map.boundary||mask.special.has(i+256*j))&&!admits(c))){denied.push(c);continue}
    all[i+256*j]=c
    byHex.set(k,c)
  }
  for(const c of byHex.values()){
    // Only a single standard survey cell changed occupancy. Every
    // other edge outside its immediate ring still has the same ends.
    if(door&&(Math.abs(c.y-door.y)>32||Math.abs(c.x-door.x)>84))continue
    const i=c.col+256*c.row,k=i+(c.row&1)
    const near=[]
    for(const ix of [k-256,i+1,k+256,k+255,i-1,k-257]){
      const n=all[ix]
      if(n&&(!mask.special.has(i)||edge(c,n)))near.push(n)
    }
    c.near=near
  }
}

// The current zone can filter its lattice again after permits or an open
// door. Index that exact list, not the larger set of floor positions.
// Outside the proven neighbourhood the caller keeps its ordinary search.
export function nearestSurvey(){
  let source,bins
  const bucket=(i,j)=>j*512+i
  return function nearest(grid,x,y,dist){
    const cells=this.cells
    if(!cells||cells.length!==grid.length||cells[0]!==grid[0]||
      cells.at(-1)!==grid.at(-1)||!Number.isFinite(x+y))return
    if(cells!==source){
      source=cells
      bins=new Map()
      for(let n=0;n<cells.length;n++){
        const c=cells[n],k=bucket(Math.floor(c.x/168),Math.floor(c.y/84))
        if(!bins.has(k))bins.set(k,[])
        bins.get(k).push(n)
      }
    }
    const a=Math.floor(x/168),b=Math.floor(y/84)
    // A cell outside these nine bins is at least 168 along X or
    // 84 along Y. Keep the engine's exact metric and first-on-tie rule.
    let limit=Math.min(dist(168,0),dist(0,84)),found
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
      const indices=bins.get(bucket(i,j))
      if(indices)for(const n of indices){
        const c=cells[n],v=dist(c.x-x,c.y-y)
        if(v<limit||v===limit&&n<found){found=n;limit=v}
      }
    }
    if(found!==undefined&&grid[found]===cells[found])return grid[found]
  }
}
