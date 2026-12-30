// A floor is the plane of the feet. Every gameplay query uses these native pixels.
// Index by area, never by the size of a painted sprite or by the camera zoom.
export const channels = ['move','sight','shot','cover','sound','light','interact','damage']
const opacity = new Set(['light','sound','cover'])
const EPS=1e-7
const check=(b,msg)=>{if(!b)throw Error(msg)}
const point=p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=32768)
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
const between=(a,b,c,d)=>Math.max(a,b)>=Math.min(c,d)&&Math.max(c,d)>=Math.min(a,b)

export function polygon(vertices,label='polygon') {
  check(Array.isArray(vertices)&&vertices.length>=3&&vertices.length<=32&&vertices.every(point),'Bad vertices on '+label)
  const pts=vertices.map(([x,y])=>({x,y}))
  let sign=0
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length]
    check(p.x!==q.x||p.y!==q.y,'Zero edge on '+label)
    for(const r of pts){
      const c=cross(p,q,r)
      if(Math.abs(c)<=EPS)continue
      sign ||= Math.sign(c)
      check(c*sign>0,'Split concave or crossed footprint on '+label+' into convex parts')
    }
  }
  check(sign,'Zero area on '+label)
  return pts
}
export function contains(poly,p) {
  let pos=false, neg=false
  for (let i=0;i<poly.length;i++) {
    const d=cross(poly[i],poly[(i+1)%poly.length],p)
    if (d>EPS) pos=true
    if (d< -EPS) neg=true
    if (pos && neg) return false
  }
  return true
}

// Convex clipping, including starting inside, grazing a corner and collinear edges.
// The returned fraction belongs to the segment, so reversing it finds the other face.
export function hit(poly,a,b) {
  let lo=0,hi=1
  const sign=Math.sign(cross(poly[0],poly[1],poly[2])) ||
    Math.sign(poly.reduce((s,p,i)=>s+p.x*poly[(i+1)%poly.length].y-p.y*poly[(i+1)%poly.length].x,0))
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length]
    const u=sign*cross(p,q,a),v=sign*cross(p,q,b)
    if(u < -EPS && v < -EPS)return null
    if(u < -EPS)lo=Math.max(lo,u/(u-v))
    else if(v < -EPS)hi=Math.min(hi,u/(u-v))
    if(lo>hi+EPS)return null
  }
  return lo
}

function validateFlags(fields,id) {
  if(fields===undefined)return
  check(fields && typeof fields==='object'&&!Array.isArray(fields),'Invalid channels on '+id)
  for(const [k,v] of Object.entries(fields)){
    check(channels.includes(k) && (typeof v==='boolean'||opacity.has(k)&&Number.isFinite(v)&&v>=0&&v<=1),
      'Invalid '+k+' on '+id)
  }
}
export function checkObject(o,p,reg) {
  validateFlags(o.channels,o.id)
  if(o.scale!==undefined)check(p.layer==='props'&&Number.isFinite(o.scale)&&o.scale>=.25&&o.scale<=3,'Invalid scale on '+o.id)
  if(o.depth!==undefined)check(Number.isFinite(o.depth)&&Math.abs(o.depth)<=256,'Invalid depth on '+o.id)
  if(o.behind!==undefined)check(Array.isArray(o.behind)&&o.behind.length<=16&&o.behind.every(s=>typeof s==='string'&&s!==o.id),'Invalid ordering on '+o.id)
  if(o.footprints!==undefined){
    check(p.layer!=='roof'&&Array.isArray(o.footprints)&&o.footprints.length>0&&o.footprints.length<=12,'Invalid footprints on '+o.id)
    for(const f of o.footprints){polygon(f.poly,o.id);validateFlags(f.channels,o.id)}
  }
  if(o.door!==undefined){
    const d=o.door
    check(p.layer==='walls'&&p.opening&&d&&typeof d.open==='boolean'&&!o.footprints,'Choose a wall with a clear doorway on '+o.id)
    check(typeof (d.locked??false)==='boolean'&&!(d.open&&d.locked),'Invalid door latch on '+o.id)
    if(d.leaf)check(reg.get(d.leaf)?.layer==='walls'&&reg.get(d.leaf).axis===p.axis&&!reg.get(d.leaf).opening,'Door needs a closed leaf with the same axis on '+o.id)
  }
}

// A corrected silhouette must not promote a seat to a sight or shot blocker.
// Use the original brush units for this legacy threshold. Authored channels
// still win, including overrides on individual collision polygons.
function lowCover(e){
  const {o,p}=e
  if(p.measured?.catalogCover&&e.registration==='measured ink')
    return (p.height||p.width*p.pixels[1]/p.pixels[0])*(o.scale??1)<94
  return (e.brushHeight??e.rect.h)<94*(e.artY??1)
}

export function profile(e,physical) {
  const {p,o,solid,sight}=e
  let flags={move:solid,sight,shot:sight,interact:solid,damage:sight,cover:0,
    sound:sight?.55:0,light:sight?1:0}
  if(physical){
    const tags=p.tags||[]
    if(tags.includes('fence')) Object.assign(flags,{sight:false,shot:false,damage:false,light:.08,sound:.04,cover:.12})
    else if(tags.includes('window')||tags.includes('glass'))
      Object.assign(flags,{sight:false,shot:false,damage:true,light:.28,sound:.32,cover:.32})
    else if(!p.survey && solid && p.layer==='props' && lowCover(e))
      Object.assign(flags,{sight:false,shot:false,damage:false,cover:.24,sound:.08,light:.20})
    if(o.sight!=null)flags.sight=o.sight
  }
  const values={...flags,...p.channels,...o.channels}
  if(o.solid!==undefined&&o.channels?.move===undefined)values.move=o.solid
  if(o.sight!==undefined&&o.channels?.sight===undefined)values.sight=o.sight
  return values
}

function bounds(poly) {
  const xs=poly.map(p=>p.x),ys=poly.map(p=>p.y)
  return {l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...ys),b:Math.max(...ys)}
}
const bin=n=>Math.floor(n/144)
// Broad phase for both line queries and rectangle picking. Keep stable insertion order.
export function index(list,getBounds=f=>f) {
  const buckets=new Map()
  for(const item of list){
    const {l,r,t,b}=getBounds(item)
    for(let y=bin(t);y<=bin(b);y++)for(let x=bin(l);x<=bin(r);x++){
      const k=y*65536+x
      if(!buckets.has(k))buckets.set(k,[])
      buckets.get(k).push(item)
    }
  }
  return (x,y,u=x,v=y)=>{
    const l=bin(Math.min(x,u)),r=bin(Math.max(x,u)),t=bin(Math.min(y,v)),b=bin(Math.max(y,v))
    if(l===r&&t===b)return buckets.get(t*65536+l)||[]
    const batch=new Set()
    for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){
      const chunk=buckets.get(j*65536+i)
      if(chunk)for(const item of chunk)batch.add(item)
    }
    return batch
  }
}

export function layers(entries,map) {
  const all=[], masks=Object.fromEntries(channels.map(k=>[k,[]]))
  for(const e of entries){
    const flags=profile(e,map.spatial===1)
    e.flags=flags
    for(let i=0;i<e.shapes.length;i++){
      const poly=e.shapes[i]
      const local=e.o.footprints?.[i]?.channels
      const values=local?{...flags,...local}:flags
      const f={id:e.o.id,name:e.o.label||e.p.label||e.o.id,poly,...bounds(poly),flags:values,rank:all.length}
      if(!channels.some(k=>values[k]))continue
      for(const k of channels)if(values[k])masks[k].push(f)
      all.push(f)
    }
  }
  // Invisible ray stops are distinct from movement-only scenery pins.
  for(const [i,j] of map.survey?.opaque||[]){
    const x=75+84*i+42*(j&1),y=j*32
    const poly=[[0,-21],[42,-10],[42,10],[0,21],[-42,10],[-42,-10]].map(([u,v])=>({x:x+u,y:y+v}))
    const flags={sight:true,shot:true,damage:true,light:1,interact:true,sound:.55}
    const f={id:'occlusion-'+i+'-'+j,name:'Barrier',poly,...bounds(poly),flags,rank:all.length}
    for(const key of Object.keys(flags))masks[key].push(f)
    all.push(f)
  }
  const near=index(all)
  for(const k of channels)Object.defineProperties(masks[k],{near:{value:near},channel:{value:k}})
  return masks
}

function distance(f,a,b) {
  if(!between(a.x,b.x,f.l,f.r)||!between(a.y,b.y,f.t,f.b))return null
  return a===b?(contains(f.poly,a)?0:null):hit(f.poly,a,b)
}

export function blocker(areas,a,b=a,ignore) {
  const list=areas.near?areas.near(a.x,a.y,b.x,b.y):areas
  for(const f of list){
    if(areas.channel&&!f.flags[areas.channel] || ignore===f.id)continue
    if(distance(f,a,b)!==null)return f.id
  }
  return null
}

// Opacity compounds once per physical object, even across multiple parts.
export function ray(scene,channel,a,b,ignore) {
  const layer=scene.layers[channel]
  if(!channels.includes(channel))throw Error('No query channel '+channel)
  if([a,b].some(p=>p.elevation!=null&&p.elevation!==(scene.map.elevation||0)))
    return {id:null,name:'Another level',x:a.x,y:a.y,t:0,opacity:1}
  let first,t=Infinity
  const seen=opacity.has(channel)?new Map():null
  for(const f of layer.near(a.x,a.y,b.x,b.y)){
    const weight=f.flags[channel]
    if(!weight||ignore===f.id)continue
    const d=distance(f,a,b)
    if(d===null)continue
    if(seen)seen.set(f.id,Math.max(+weight,seen.get(f.id)||0))
    if(d<t || d===t&&f.rank<first.rank){first=f;t=d}
  }
  if(!first)return null
  let transmission=0
  if(seen){transmission=1;for(const v of seen.values())transmission*=1-v}
  return {id:first.id,name:first.name,t,x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),opacity:1-transmission}
}

// Grazing a closed plate along its thickness does not prove that a walker
// can cross it. Test the centre line and the clear interval of the actual jambs.
export function crossesOpening({o,p,dx,dy},a,b){
  if(!p.opening)return false
  const side=v=>dx*(v.y-o.y)-dy*(v.x-o.x)
  const start=side(a),end=side(b)
  if(start*end>=0)return false
  const t=start/(start-end)
  const u=((a.x+t*(b.x-a.x)-o.x)*dx+(a.y+t*(b.y-a.y)-o.y)*dy)/(dx*dx+dy*dy)
  return u>p.opening[0]&&u<p.opening[1]
}

export function paths(start,{goal,blocked,occupied,limit=Infinity}={}) {
  const prev=new Map(),cost=new Map()
  if(!start)return {prev,cost}
  const todo=[start]
  prev.set(start,null);cost.set(start,0)
  for(let i=0;i<todo.length;i++){
    const at=todo[i]
    if(at===goal)break
    const n=cost.get(at)+1
    if(n>limit)continue
    const distance=c=>(c.x-goal.x)**2+(c.y-goal.y)**2
    const neighbors=goal?at.near.slice().sort((a,b)=>distance(a)-distance(b)):at.near
    for(const c of neighbors){
      if(c===blocked||prev.has(c)||occupied?.has(c))continue
      prev.set(c,at);cost.set(c,n);todo.push(c)
    }
  }
  return {prev,cost}
}
export function route(start,goal,options) {
  if(!start||!goal)return null
  const {prev}=paths(start,{...options,goal})
  if(!prev.has(goal))return null
  const steps=[]
  for(let c=goal;c!==start;c=prev.get(c))steps.push(c)
  return steps.reverse()
}
