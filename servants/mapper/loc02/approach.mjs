import {axes,clamp,gap} from './geography.mjs'
import {noise} from '../environment/soil.mjs'
import {insist} from '../location-brief.mjs'

export const xy=t=>[t.u,t.v]
const inBox=(x,y,[l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b
function box(nodes,l,t,w,h){
  const data=[]
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
    const v=nodes.get([l+i,t+j].join())
    if(v)data.push({i,j,v})
  }
  return data
}
const mean=(a,f)=>a.reduce((acc,c)=>acc+f(c),0)/a.length
function order(rank){
  return (a,b)=>rank(b)-rank(a)||a.v-b.v||a.u-b.u
}

// A retained surface changes the price of crossing the cell. It cannot
// acquire a site script, inventory, hidden actor or extra solid by implication.
const fabric={
  terrace:['furrow',4,10,6,'bench'],pasture:['green',2,7,6,'water'],
  gardens:['furrow',5,6,5,'water'],fallow:['furrow',3,8,5,'edge'],
  strips:['furrow',5,5,11,'bench'],apron:['slab',2,12,6,'ore'],slabs:['slab',4,7,7,'level'],
  siding:['rail',2,21,5,'axis'],breaker:['wreck',4,8,6,'edge'],
  green:['green',3,8,10,'axis'],rows:['slab',5,5,8,'axis'],plaza:['plaza',1,15,13,'center'],
  alley:['rail',3,6,16,'axis'],blast:['wreck',4,8,7,'rim'],ruins:['wreck',3,10,5,'axis'],
  fall:['wreck',3,6,6,'ore'],sunken:['plaza',2,11,8,'water'],
  spill:['toxic',1,10,7,'water'],ponds:['toxic',3,8,6,'ore'],
  sumps:['toxic',4,5,5,'rim'],drain:['toxic',2,13,4,'water']
}
export function prepareGround(nodes,bounds,profile,rng,exclude=[]){
  const [l,t,r,b]=bounds,seed=rng.get('foundations')
  const cells=[...nodes.values()].filter(g=>g.edge>=0)
  const cx=(l+r)*.5,cy=(t+b)*.5
  const pads=[]
  for(const g of cells)g.exclude=exclude.some(rect=>inBox(g.u-l,g.v-t,rect))
  if(fabric[profile.pad]){
    const [kind,count,width,height,key]=fabric[profile.pad]
    const rank=o=>{
      const x=o.u-cx,y=o.v-cy
      return ({
        axis:1-Math.min(Math.abs(x),Math.abs(y))/16,
        center:1-Math.hypot(x,y)/16,water:o.drainage,ore:o.potential,level:1-o.slope*4,
        edge:1-o.edge/16,rim:1-Math.abs(Math.hypot(x,y)-10)/10,
        bench:o.loam-o.slope*3
      })[key]+noise(seed,o.u,o.v,1)*.31
    }
    const anchors=cells.filter(g=>g.edge>=3).sort(order(rank))
    for(const a of anchors){
      if(pads.length>=count)break
      const u=a.u-Math.floor(width/2),v=a.v-Math.floor(height/2)
      // Reserve two walk tiles and a shoulder on either side of both approaches.
      if(u<l+2||u+width>r-1||v<t+4||v+height>b-3)continue
      const halo=box(nodes,u-1,v-1,width+2,height+2)
      if(halo.some(c=>c.v.pad||c.v.exclude))continue
      const pad={id:'base-'+a.u+'-'+a.v,kind,u,v,width,height,reason:key}
      pads.push(pad)
      const carve=kind==='wreck'&&noise(seed,u,v,24)>.5
      for(const {i,j,v:g} of box(nodes,u,v,width,height)){
        if(kind==='wreck'&&(carve?i+j<4:width-i+j<4))continue
        g.pad=pad.id;g.substrate=kind
        g.print=[i,j,width,height]
        g.old=kind==='slab'||kind==='rail'||kind==='wreck'||kind==='plaza'
        g.contaminated=kind==='toxic'
      }
    }
    insist(pads.length,'No room for '+profile.pad+' foundations. Reduce the exclusion.')
  }
  for(const c of cells){
    const radius=c.contaminated?0:Math.min(10,...pads.filter(p=>p.kind==='toxic').map(p=>
      Math.hypot(Math.max(p.u-c.u,0,c.u-p.u-p.width+1),Math.max(p.v-c.v,0,c.v-p.v-p.height+1))))
    c.taint=clamp(1-radius/4)
    c.flood=c.drainage>.84&&c.slope>.085
    c.grade=clamp(c.slope*2.7+c.rock*.27)
    c.cost=1+.85*c.exposure+2.7*c.grade+1.7*c.drainage+3.5*c.taint+
      (c.substrate==='furrow'?4:c.old?-.62:0)
    c.reason=c.exclude?'author exclusion':c.contaminated?'contaminated':c.taint>.49?'leach margin':
      c.edge<2?'approach margin':c.flood?'runoff':c.grade>.70?'grade':
      c.substrate==='furrow'?'cultivation':null
    c.fit=c.reason?0:clamp(.68-.64*c.grade-.31*c.drainage+.24*c.potential+(c.old?.23:0))
  }
  const resources=cells.filter(g=>!g.exclude&&!g.contaminated&&g.edge>=3).sort(order(c=>c.potential))
  const deposits=[]
  for(const c of resources){
    if(deposits.every(q=>gap(c,q)>9))deposits.push(c)
    if(deposits.length===3)break
  }
  insist(deposits.length,'No accessible resource ground remains.')
  return {pads,deposits,cells}
}

class MinQueue{
  data=[]
  push(record){
    const a=this.data
    let n=a.length
    while(n>0){
      const i=(n-1)>>1
      if(a[i].score<=record.score)break
      a[n]=a[i];n=i
    }
    a[n]=record
  }
  pop(){
    const a=this.data,first=a[0],end=a.pop()
    if(a.length){
      let i=0,j=1
      while(j<a.length){
        if(j+1<a.length&&a[j+1].score<a[j].score)j++
        if(a[j].score>=end.score)break
        a[i]=a[j];i=j;j=2*i+1
      }
      a[i]=end
    }
    return first
  }
}
const steps=[...axes,[1,1],[-1,1],[-1,-1],[1,-1]]
// Entering direction is part of the state. A smoother graded route can beat
// a shorter zigzag, while reservations remain absolute on both diagonals.
export function corridor(nodes,from,to,{pass,weight,bend=3}){
  if(!from||!to||!pass(from)||!pass(to))return
  const best=new Map(),queue=new MinQueue()
  const phase=(t,d)=>t.k+':'+d
  queue.push({t:from,cost:0,dir:-1,score:0})
  while(queue.data.length){
    const cur=queue.pop()
    if(best.get(phase(cur.t,cur.dir))<cur.cost)continue
    if(cur.t===to){
      const path=[]
      for(let q=cur;q;q=q.prev)path.push(q.t)
      return {path:path.reverse(),cost:cur.cost}
    }
    const {u,v}=cur.t
    for(const [dir,[x,y]] of steps.entries()){
      const t=nodes.get((u+x)+','+(v+y))
      if(!t||!pass(t))continue
      if(x&&y&&(!pass(nodes.get((u+x)+','+v))||!pass(nodes.get(u+','+(v+y)))))continue
      const step=weight(t)
      insist(Number.isFinite(step)&&step>=.5,'Invalid travel cost.')
      const cost=cur.cost+step*(x&&y?Math.SQRT2:1)+(cur.dir>=0&&cur.dir!==dir?bend:0)
      const code=phase(t,dir)
      if(cost>=(best.get(code)??Infinity))continue
      best.set(code,cost)
      queue.push({t,dir,prev:cur,cost,score:cost+.5*gap(t,to)})
    }
  }
}
const describe=leg=>({path:leg.path.map(xy),cost:+leg.cost.toFixed(3)})
export function approaches(nodes,bounds,profile,rng,prepared,options={}){
  const {cells}=prepared,[l,t,r,b]=bounds
  const seed=rng.get('road')
  const pass=g=>g&&g.edge>=1&&!g.exclude&&!g.contaminated
  const attach=(y,salt)=>{
    const shift=Math.round((r-l)*(.23+.54*noise(seed,salt,0)))
    return nodes.get([l+shift,y].join())
  }
  const start=options.start||attach(b-2,1),end=options.end||attach(t+2,2)
  const weight=c=>options.flat?1:c.cost
  const main=corridor(nodes,start,end,{pass,weight})
  insist(main,'No public approach. Reopen a pass or move the crossing.')
  for(const c of main.path)c.main=true
  for(const c of cells){
    c.road=Math.min(...main.path.map(h=>gap(c,h)))
    if(c.road<1.9){c.reason='public way';c.fit=0}
  }
  const rank=c=>c.fit+.18*c.potential-.045*Math.abs(9-c.road)
  const lots=[]
  let rejected
  for(const c of cells){
    if(c.edge<4||c.road>13)continue
    const trial=box(nodes,c.u-2,c.v-2,5,5).map(e=>e.v)
    const fail=trial.find(g=>g.reason)
    if(fail){
      if(!rejected||rank(c)>rejected.score)rejected={center:xy(c),at:xy(fail),reason:fail.reason,score:rank(c)}
    }else{
      const face=trial.filter(o=>o.u===c.u+2||o.v===c.v+2||o.u===c.u-2||o.v===c.v-2)
        .sort(order(o=>-o.road))[0]
      lots.push({c,trial,face,score:mean(trial,rank)})
    }
  }
  lots.sort((a,b)=>b.score-a.score)
  insist(lots.length&&rejected,'No suitable five-square frontage. Reduce grades or exclusions.')
  const winner=lots[0],site=winner.c
  for(const c of winner.trial)c.site=true
  const face=winner.face
  const junction=main.path.slice(3,-3).sort(order(o=>-gap(o,face)))[0]
  const branch=corridor(nodes,junction,face,{pass:c=>pass(c)&&(!c.site||c===face),
    weight:c=>weight(c)+(c.main?5:0),bend:1.9})
  insist(branch,'No safe service corridor. Check loading face or reserve more frontage.')
  for(const c of branch.path)c.branch=true
  for(const c of cells){
    c.path=Math.min(c.road,...branch.path.map(h=>gap(c,h)))
    if(c.path<1&&!c.main){c.fit=0;c.reason='delivery'}
    c.keep=c.exclude||c.path<1.45||c.site||c.contaminated
  }
  return {public:describe(main),service:describe(branch),
    lot:{center:xy(site),face:xy(face),size:[5,5],score:+winner.score.toFixed(4),choices:lots.length,
      reason:'Clear 5 by 5. Best combined grade, drainage, resource, prior surface and approach.'},rejected}
}
