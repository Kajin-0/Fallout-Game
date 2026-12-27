import {chart,between,center,cols,point,tile,distance,trace,track,xy} from './country.mjs'
import {trails} from './saddles.mjs'
import {ensure} from '../project.mjs'

const directions=[-cols,1,cols,-1,-cols-1,-cols+1,cols+1,cols-1]
const cost=c=>c.road?Math.min(c.rate,c.road.rate):c.rate
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&point(p)
export function obstacle(routes,p){
  if(!valid(p))return 'Beyond the survey stakes.'
  const cell=chart(routes).at(p)
  return !cell.rate?(cell.id==='water'?'Deep water. Try the shore.':'Sheer rock. Look for a saddle.'):''
}

// One shortest-path tree per departure cell. Moving the pointer or using
// arrow keys mustn't launch a new path search across the entire plate.
const trees=new WeakMap()
function surveyFrom(table,origin){
  const old=trees.get(table)
  if(old?.origin===origin)return old
  const cells=table.cells,n=cells.length
  const prior=new Int32Array(n).fill(-1),price=new Float64Array(n).fill(Infinity)
  const heap=[]
  function push(i,v){
    let j=heap.length
    while(j){
      const p=(j-1)>>1
      if(heap[p].v<=v)break
      heap[j]=heap[p];j=p
    }
    heap[j]={i,v}
  }
  function pop(){
    const best=heap[0],last=heap.pop()
    if(heap.length){
      let j=0
      for(;;){
        let k=j*2+1
        if(k>=heap.length)break
        if(heap[k+1]?.v<heap[k].v)k++
        if(last.v<=heap[k].v)break
        heap[j]=heap[k];j=k
      }
      heap[j]=last
    }
    return best
  }
  price[origin]=0;push(origin,0)
  while(heap.length){
    const {i,v}=pop()
    if(price[i]!==v)continue
    for(let k=0;k<8;k++){
      const j=i+directions[k],p=cells[j]
      if(!p.rate||!point(center(j)))continue
      if(k>=4&&(!cells[i+(j%cols-i%cols)].rate||!cells[i+(j>i?cols:-cols)].rate))continue
      const next=v+(cost(cells[i])+cost(p))*(k>=4?Math.SQRT2:1)
      if(next>=price[j])continue
      price[j]=next;prior[j]=i;push(j,next)
    }
  }
  const tree={origin,prior}
  trees.set(table,tree)
  return tree
}
function price(cells,a,b){
  let sum=0
  return trace(cells,a,b,(i,u,v)=>{sum+=(v-u)*cost(cells[i])})?distance(a,b)*sum:Infinity
}
function navigate(table,a,b){
  const direct=price(table.cells,a,b)
  if(Number.isFinite(direct)&&distance(a,b)<48)return [a,b]
  const start=tile(a),end=tile(b),{prior}=surveyFrom(table,start)
  if(end!==start&&prior[end]===-1)return null
  const reverse=[b]
  for(let i=end;i!==start;i=prior[i])reverse.push(center(i))
  const chain=[a,center(start),...reverse.reverse()]
  const sums=[0]
  for(let i=1;i<chain.length;i++)sums.push(sums[i-1]+price(table.cells,chain[i-1],chain[i]))
  if(direct<=sums.at(-1)*1.04)return [a,b]
  // Remove bends only when a clear chord stays within the price of the
  // ground it crosses. This preserves the value of following a winding road.
  const path=[a]
  for(let i=0;i<chain.length-1;){
    let j=Math.min(i+14,chain.length-1)
    while(j>i+1&&price(table.cells,chain[i],chain[j])>(sums[j]-sums[i])*1.03)j--
    if(distance(chain[i],chain[j])>1e-8)path.push(chain[j])
    i=j
  }
  return path
}
export function darkness(minute){const n=minute%1440;return n<360||n>=1140}
// Price each cell width. Split at dawn and dusk even in a single long tick.
// Fractions add before the single upward rounding at the destination.
function traverse(work,t){
  while(work>1e-8){
    const h=t%1440,swap=h<360?360:h<1140?1140:1800
    const rate=darkness(t)?1.2:1
    const effort=Math.min(work,(swap-h)/rate)
    if(effort===work)return t+work*rate
    t+=swap-h
    work-=effort
  }
  return t
}
export function course(routes,a,b,minute,known=0){
  if(obstacle(routes,a)||obstacle(routes,b)||distance(a,b)<1e-6)return null
  const grid=trails(chart(routes),known)
  const points=navigate(grid,a,b)
  if(!points)return null
  let elapsed=minute,length=0,weighted=0,road=0
  const pieces=[],via=new Set()
  for(let i=1;i<points.length;i++){
    const from=points[i-1],to=points[i],size=distance(from,to)
    const safe=trace(grid.cells,from,to,(id,u,v)=>{
      const cell=grid.cells[id],d=size*(v-u)
      if(d<1e-8)return
      const duration=d*cost(cell)
      const end=traverse(duration,elapsed)
      const danger=exposure(cell,elapsed)
      weighted+=danger*(end-elapsed)
      if(cell.road)road+=d
      if(cell.saddle)via.add(cell.saddle)
      pieces.push({p:between(from,to,u),q:between(from,to,v),begin:elapsed-minute,end:end-minute})
      elapsed=end
    })
    ensure(safe,'The route crosses a barrier.')
    length+=size
  }
  if(!pieces.length)return null
  const minutes=Math.ceil(elapsed-minute-1e-8)
  return {points,pieces,length,minutes,road,via:[...via],risk:Math.round(weighted/(elapsed-minute))}
}
export function exposure(c,minute){
  return Math.max(2,c.risk+(darkness(minute)?6:0)+(c.area?.risk||0)-(c.road?3:0))
}
// Historic tickets use the same distance fraction as the F04 marker, even
// over bends. A free walk stores only the endpoints and departure basis.
const legs=new WeakMap()
export function journey(routes,t){
  const cached=legs.get(t)
  if(cached?.routes===routes&&cached.key===basis(t))return cached.value
  let value
  if(t.walk){
    const {origin,goal}=t.walk
    value=course(routes,origin,goal,t.began,t.walk.cuts)
    ensure(value&&value.minutes===t.minutes,'The terrain or journey time has changed.')
  }else{
    const l=routes.links.find(e=>e.a===t.from&&e.b===t.to||e.a===t.to&&e.b===t.from)
    ensure(l,'The road is missing.')
    const points=track(routes,l)
    if(l.b===t.from)points.reverse()
    const lengths=points.slice(1).map((p,i)=>distance(points[i],p))
    const length=lengths.reduce((a,b)=>a+b,0)
    ensure(length>0,'Empty road')
    let end=0
    const pieces=lengths.map((n,i)=>{
      const begin=end
      end+=n*t.minutes/length
      return {p:points[i],q:points[i+1],begin,end}
    }).filter(x=>x.end>x.begin)
    value={points,pieces,minutes:t.minutes,length}
  }
  legs.set(t,{routes,key:basis(t),value})
  return value
}
function basis(t){return [t.from,t.to,t.began,t.minutes,t.walk?.origin,t.walk?.goal,t.walk?.cuts].join('/')}
export function locate(path,done){
  const {pieces,points,minutes}=path
  if(done<=0)return points[0]
  if(done>=minutes)return points.at(-1)
  let lo=0,hi=pieces.length-1
  while(lo<hi){
    const mid=(lo+hi)>>1
    if(pieces[mid].end<done)lo=mid+1
    else hi=mid
  }
  const {begin,end,p,q}=pieces[lo]
  return between(p,q,Math.min(1,(done-begin)/(end-begin)))
}
export function position(routes,r){
  return r.trip?locate(journey(routes,r.trip),r.trip.done):r.survey?.camp||xy(routes.sites[r.at])
}
export function bearing(p,q){
  const angle=Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI+90
  return (angle+360)%360
}
export function station(p){
  return String(Math.floor(p[0])).padStart(3,'0')+' E  ·  '+String(Math.floor(600-p[1])).padStart(3,'0')+' N'
}
