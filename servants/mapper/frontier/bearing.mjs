import {encounterBand} from './detection.mjs'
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

// A chart and each discovered set of passes have immutable prices. Compile
// those once, including both shoulder checks at each diagonal. An editor
// change gives the chart a new identity and discards the old search state.
const trees=new WeakMap()
function walks(table){
  const n=table.cells.length
  const rate=new Float64Array(n),mask=new Uint8Array(n)
  for(let i=0;i<n;i++)if(point(center(i)))rate[i]=cost(table.cells[i])
  for(let i=0;i<n;i++)if(rate[i]){
    for(let k=0;k<8;k++){
      const j=i+directions[k]
      if(!rate[j])continue
      if(k>=4&&(!rate[i+(j%cols-i%cols)]||!rate[i+(j>i?cols:-cols)]))continue
      mask[i]|=1<<k
    }
  }
  // One reusable work area. Keep only the last three predecessor lists
  // for the current sight, the active march and the previous F6 slot.
  const work={rate,mask,price:new Float64Array(n),node:[],value:[],recent:[]}
  trees.set(table,work)
  return work
}
function surveyFrom(table,origin){
  const {rate,mask,price,node,value,recent}=trees.get(table)||walks(table)
  const hit=recent.find(t=>t.origin===origin)
  if(hit)return hit
  const prior=recent.length===3?recent.shift().prior:new Int32Array(price.length)
  prior.fill(-1)
  price.fill(Infinity)
  // Preserve the direction order and tie handling of saved paths exactly.
  // Parallel arrays avoid allocating a pair object at every crossing.
  let size=0
  function push(i,v){
    let j=size++
    while(j){
      const p=(j-1)>>1
      if(value[p]<=v)break
      node[j]=node[p];value[j]=value[p];j=p
    }
    node[j]=i;value[j]=v
  }
  function pop(){
    size--
    if(!size)return
    const last=value[size]
    let j=0
    for(;;){
      let k=j*2+1
      if(k>=size)break
      if(k+1<size&&value[k+1]<value[k])k++
      if(last<=value[k])break
      node[j]=node[k];value[j]=value[k];j=k
    }
    node[j]=node[size];value[j]=last
  }
  price[origin]=0;push(origin,0)
  while(size){
    const i=node[0],v=value[0]
    pop()
    if(price[i]!==v)continue
    for(let k=0;k<8;k++){
      if(!(mask[i]&(1<<k)))continue
      const j=i+directions[k]
      const next=v+(rate[i]+rate[j])*(k>=4?Math.SQRT2:1)
      if(next>=price[j])continue
      price[j]=next;prior[j]=i;push(j,next)
    }
  }
  const tree={origin,prior}
  recent.push(tree)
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
export function course(routes,a,b,minute,known=0,pathfinder=0){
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
      const duration=d*cost(cell)*(1-pathfinder/4)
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
  return Math.max(2,Math.round(c.risk*1.65)+(encounterBand(minute)==='night'?6:0)+(c.area?.risk||0)-(c.road?3:0))
}
// Historic tickets use the same distance fraction as the F04 marker, even
// over bends. A free walk stores only the endpoints and departure basis.
export const beforeMineRoad=1644288597
export const fourTowns=2818600538
const legs=new WeakMap(),earlyGrades=new WeakMap()
function walkGround(routes,walk){
  const old=walk.pricedOn
  if(old===undefined)return routes
  ensure((old===beforeMineRoad||old===fourTowns)&&routes.sites.hills?.map==='bh-gate','Unknown departure chart')
  // A path in progress keeps the exact original terrain costs. Disabling
  // later landings restores just the old set of graded edges. No base
  // terrain is removed, and the next new bearing uses the current chart.
  if(!earlyGrades.has(routes))earlyGrades.set(routes,new Map())
  const versions=earlyGrades.get(routes)
  if(!versions.has(old)){
    const sites={...routes.sites}
    for(const k of ['den','klamath','reno','depot','vault','navarro',...(old===beforeMineRoad?['hills']:[])])
      if(sites[k])sites[k]={...sites[k],map:null}
    versions.set(old,{...routes,sites})
  }
  return versions.get(old)
}
export function journey(routes,t){
  const cached=legs.get(t)
  if(cached?.routes===routes&&cached.key===basis(t))return cached.value
  let value
  if(t.walk){
    const {origin,goal}=t.walk
    value=course(walkGround(routes,t.walk),origin,goal,t.began,t.walk.cuts,t.walk.pathfinder)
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
function basis(t){return [t.from,t.to,t.began,t.minutes,t.walk?.origin,t.walk?.goal,t.walk?.cuts,t.walk?.pathfinder,t.walk?.pricedOn].join('/')}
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
