// Decorative only. Keep the registered crossing cells and route unchanged.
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
// Extend the paint over the floor beyond invisible movement fences.
// Do not create crossings or paint over sea, missing floor or scenery.
// The converter records technical pins separately from drawn solids.
export function surface(s){
  const {pins,water=[]}=s.map.survey
  const backdrop=new Set(pins.map(([x,y])=>key(x,y)))
  for(const [x,y] of water)backdrop.delete(key(x,y))
  return s.allCells.concat(s.denied.filter(t=>backdrop.has(key(t.col,t.row))))
}
export function apron(s,tiles){
  let ground,band
  return (ctx,tm,pattern)=>{
    ground??=shape(land(surface(s)))
    band??=shape(strips(s.map.survey.band,tiles))
    ctx.save()
    const x=Math.round(tm.e),y=Math.round(tm.f)
    ctx.setTransform(tm.a,tm.b,tm.c,tm.d,x,y)
    ctx.clip(ground)
    ctx.clip(band)
    ctx.setTransform(1,0,0,1,x%2,y%2)
    ctx.fillStyle=pattern
    ctx.fillRect(-2,-2,ctx.canvas.width+4,ctx.canvas.height+4)
    ctx.restore()
  }
}
