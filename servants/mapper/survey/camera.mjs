// Scroll markers constrain the view centre only. A door, a road exit and
// the player's feet may all be beyond the last legal camera position.
const width=256, stride=32, half=42
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))

export function cameraFence(map){
  const pins=map.survey?.scroll
  if(!pins?.length)return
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
    for(let j=top;j<=bottom;j++){
      let a=left,b=right
      while(a<b&&field[j*width+a]!==1)a++
      while(b>a&&field[j*width+b]!==1)b--
      if(b>a+1)add(j,a+1,b-1)
    }
  }
  if(!rows.length)return
  return function limitView(x,y){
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
}
