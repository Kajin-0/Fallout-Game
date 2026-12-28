// The historical square and hex lattices share a projection. Never round
// between the two, or accumulate a half-cell error at a long facade.
export const A=[126,-32], B=[84,64], ridge=256
const rib=[[0,-21],[42,-10],[42,10],[0,21],[-42,10],[-42,-10]]
const cellKey=(i,j)=>i+','+j

export function markedPiece(o,reg) {
  const original=reg.get(o.proto)
  const lifted=o.door?.open
  const p=lifted&&original.opened?reg.get(original.opened):original
  const {x,y}=o,scale=o.scale??1
  const [ox,oy]=o.offset||[0,0]
  const roof=p.layer==='roof'
  const pivot=o.pivot||p.pivot
  let w=p.width*scale,h=p.height*scale
  let l=x+ox-w*pivot[0],t=y+oy-h*pivot[1]
  if(roof){w=210;h=96;l=x;t=y-ridge-32}
  const rect={x:l,y:t,w,h}
  const foot=o.foot||p.foot
  const solid=!lifted&&!roof&&(o.solid??p.defaultSolid??p.layer==='walls')
  const sight=!lifted&&!roof&&(o.sight??solid)
  let shapes=[]
  if(!roof&&(solid||sight||o.channels||p.channels||o.footprints)){
    const local=o.footprints?.map(f=>f.poly)||[foot.length?
      rib.map(([u,v])=>[u*foot[0]/42,v*foot[1]/21]):rib]
    shapes=local.map(poly=>poly.map(([u,v])=>({x:x+u*scale,y:y+v*scale})))
  }
  return {o,p,anchor:{x,y},rect,dx:0,dy:0,foot,pivot,slope:0,solid,sight,shapes,
    leaf:null,group:o.group||'ground',invisible:lifted&&!original.opened}
}

// The same graph serves walking, AP paths, inspection, NPCs and shots.
// Source pins are unpainted blockers. The player never walks on the unused
// black diamond beyond the authored floor. Empty ground remains paintable.
export function lattice(map,entries){
  const blocked=new Set(map.survey.pins.map(c=>cellKey(...c)))
  const floor=new Map()
  for(const key of Object.keys(map.terrain)){
    const [u,v]=key.split(',').map(Number)
    const r=112-u+2*v
    for(let j=0;j<2;j++){
      const row=r+j
      const col=4+Math.floor((3*u+2*v+j)/2)
      floor.set(cellKey(col,row),[col,row])
      const other=col-1+(row&1)
      if(u>0)floor.set(cellKey(other,row+1),[other,row+1])
    }
  }
  let free=true
  for(const e of entries)if(e.solid){
    const o=e.o
    const i=Math.floor((o.x-75)/84),j=o.y/32
    if(!e.p.survey||o.footprints||o.foot||o.scale||!Number.isInteger(j)||
        o.x!==75+84*i+42*(j&1))free=false
    else blocked.add(cellKey(i,j))
  }
  return {floor,blocked,free:free&&!map.boundary}
}

export function populate(map,mask,previous,hex,admits,edge,byHex,denied){
  const all=new Array(256*336)
  for(const [k,[i,j]] of mask.floor){
    if(i<0||j<0||i>=256||j>=336)continue
    const c=previous?.byHex.get(k)||hex(map,i,j)
    if(mask.blocked.has(k)||(!mask.free&&!admits(c))){denied.push(c);continue}
    all[i+256*j]=c
    byHex.set(k,c)
  }
  for(const c of byHex.values()){
    const i=c.col+256*c.row,k=i+(c.row&1)
    const near=[]
    for(const ix of [k-256,i+1,k+256,k+255,i-1,k-257]){
      const n=all[ix]
      if(n&&(mask.free||edge(c,n)))near.push(n)
    }
    c.near=near
  }
}
