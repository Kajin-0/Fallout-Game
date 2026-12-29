// Scroll markers constrain the view centre only. A door, a road exit and
// the player's feet may all be beyond the last legal camera position.
const width=256, stride=32, half=42
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))

export function cameraFence(map,ground){
  if(!map.survey)return
  const pins=map.survey.scroll||[]
  if(!pins.length&&!ground?.length)return
  const field=new Uint8Array(width*336)
  let left=width,right=0,top=336,bottom=0
  for(const [i,j] of pins){
    left=Math.min(left,i);right=Math.max(right,i)
    top=Math.min(top,j);bottom=Math.max(bottom,j)
    field[j*width+i]=1
  }
  // Flood the exterior, keeping slanted runs, cut-outs and disconnected
  // chambers. One rectangular clamp would include distant empty corners.
  const queue=[]
  function flood(i,j){
    if(i<left||i>right||j<top||j>bottom)return
    const k=j*width+i
    if(!field[k]){field[k]=2;queue.push(k)}
  }
  for(let i=left;i<=right;i++){flood(i,top);flood(i,bottom)}
  for(let j=top;j<=bottom;j++){flood(left,j);flood(right,j)}
  for(const k of queue){
    const i=k%width,j=k>>8,u=i+(j&1)
    flood(i-1,j);flood(i+1,j)
    flood(u-1,j-1);flood(u,j-1);flood(u-1,j+1);flood(u,j+1)
  }
  if(!pins.length){
    // Some lower decks have no camera markers. Clip those views to the
    // actual floor instead of the unused 200 by 200 source allocation.
    field.fill(2)
    for(const c of ground){
      top=Math.min(top,c.row);bottom=Math.max(bottom,c.row)
      left=Math.min(left,c.col);right=Math.max(right,c.col)
      field[c.col+width*c.row]=0
    }
  }
  const rows=[]
  function add(j,a,b){
    const x=75+half*(j&1)
    rows.push({l:x+84*a-half,r:x+84*b+half,t:j*stride-16,b:j*stride+16})
  }
  for(let j=top;j<=bottom;j++){
    for(let i=left;i<=right;i++){
      if(field[j*width+i])continue
      const a=i
      while(i<right&&!field[j*width+i+1])i++
      add(j,a,i)
    }
  }
  // Some source runs have a break. Limit each scanline by the surviving
  // side markers rather than silently falling back to the whole diamond.
  if(!rows.length){
    for(let j=top+1;j<bottom;j++){
      let a=left,b=right
      while(a<b&&field[j*width+a]!==1)a++
      while(b>a&&field[j*width+b]!==1)b--
      for(let i=a+1;i<b;i++){
        if(field[j*width+i]===1)continue
        const first=i
        while(i<b-1&&field[j*width+i+1]!==1)i++
        add(j,first,i)
      }
    }
  }
  if(!rows.length)return
  function closest(x,y){
    let best=Infinity,cx,cy
    for(const row of rows){
      const dy=clamp(y,row.t,row.b)-y
      if(dy*dy>=best)continue
      const u=clamp(x,row.l,row.r)
      const d=(u-x)**2+dy*dy
      if(d<best){best=d;cx=u;cy=y+dy}
      if(!d)break
    }
    return {x:cx,y:cy}
  }
  // Some source landings and later road connections lie beyond a stop.
  // Only extend the view along those approaches when needed to keep
  // them selectable. Do not unlock the whole rectangular map.
  const landings=[map.spawn,...(map.exits||[]).map(e=>e.cell)].filter(Boolean)
    .map(([i,j])=>({x:75+84*i+half*(j&1),y:j*stride}))
  for(const p of landings)p.edge=closest(p.x,p.y)
  let margins=[]
  function limitView(x,y,w,h,actor){
    const q=closest(x,y)
    if(!(w>0&&h>0)||q.x===x&&q.y===y)return q
    const dx=Math.max(1,w/2-112),dy=Math.max(1,h/2-116)
    // Score against the visible rectangle. A closer landing in pixels
    // can still push a neighbouring exit below a short window.
    const distance=(u,v)=>Math.max(Math.abs(u-x)/dx,Math.abs(v-y)/dy)
    let best=distance(q.x,q.y)
    function approach(p,edge,reach=false){
      const u=p.x-edge.x,v=p.y-edge.y
      // An interaction may originate up to 138 px from its target. Keep
      // the whole use radius and a 24 px pointer margin around the player
      // even at small window sizes. Static travel pins keep their old bounds.
      if(Math.abs(u)<=dx-(reach?50:0)&&Math.abs(v)<=dy-(reach?56:0))return
      const t=clamp(((x-edge.x)*u+(y-edge.y)*v)/(u*u+v*v),0,1)
      const px=edge.x+t*u,py=edge.y+t*v
      const d=distance(px,py)
      if(d<best){q.x=px;q.y=py;best=d}
    }
    for(const p of landings)approach(p,p.edge)
    if(best>0)for(const p of margins)approach(p,p.edge)
    // Home also works for an older save or a developer jump outside
    // the envelope. This never adds the actor to the saved boundary.
    if(actor&&actor.x>=0&&actor.x<=map.width&&actor.y>=0&&actor.y<=map.height)
      approach(actor,closest(actor.x,actor.y),true)
    return q
  }
  // Keep every painted tile selectable even where a road bends past
  // the old single travel pin. Retain the surveyed fence everywhere else.
  // Door changes replace the list. Never add markers to map data.
  limitView.setCrossings=exits=>{
    margins=[]
    for(const e of exits)for(const {x,y} of e.tiles){
      const edge=closest(x,y)
      if(x!==edge.x||y!==edge.y)margins.push({x,y,edge})
    }
  }
  return limitView
}
