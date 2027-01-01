// Settle demand, geography and road continuations before touching the survey.
import {geology} from '../../mapper/loc02/geography.mjs'
import {insist} from '../../mapper/location-brief.mjs'
import {streams} from './inputs.mjs'

const blackpit={
  title:'Blackpit',work:'ore',resource:'ore',profile:'rocky_valley',
  history:'A repair yard predates a failing cut. The western supply line has fallen out of use.',
  wards:[
    {id:'trade',name:'Repair junction',position:[0,0],pave:true,uses:['caravan','saloon','clinic','repair']},
    {id:'mine',name:'Headworks',position:[0,1],uses:['cut','scales','store']},
    {id:'homes',name:'Company row',position:[-1,0],uses:['sheriff','lodging','house']},
    {id:'abandoned-west',name:'Old west road',position:[-1,1],uses:['salvage','shed']}
  ],
  journeys:[
    {role:'public',stops:['caravan','saloon','clinic','sheriff']},
    {role:'ore',stops:['cut','scales','repair'],avoid:['homes']},
    {role:'workers',stops:['house','cut'],via:['abandoned-west']},
    {role:'salvage',stops:['salvage','repair'],avoid:['homes']}
  ]
}
export const towns=Object.freeze({mine:blackpit})
const keys=a=>a.join()
const face=(a,b)=>a[0]<b[0]?'E':a[0]>b[0]?'W':a[1]<b[1]?'S':'N'
export const opposite={E:'W',W:'E',S:'N',N:'S'}

export function pathTo(arcs,from,to,avoid=[]){
  const seen=new Map()
  insist(!avoid.includes(from)&&!avoid.includes(to),'Forbidden journey destination.')
  seen.set(from,[from])
  for(const [k,visited] of seen){
    if(k===to)return visited
    for(const a of arcs)if(a.from===k&&!seen.has(a.to)&&!avoid.includes(a.to))seen.set(a.to,[...visited,a.to])
  }
  throw Error('No public path from '+from+' to '+to)
}
export function connectivity(graph){
  const {wards,links,trips}=graph
  const arcs=links.flatMap(e=>[e,{...e,from:e.to,to:e.from,side:opposite[e.side]}])
  const places=new Set(wards.map(w=>w.id))
  insist(places.size===wards.length,'Duplicate district')
  const matrix={}
  for(const a of places)for(const b of places)matrix[[a,b]]=pathTo(arcs,a,b)
  const ports=new Set()
  for(const a of arcs){
    const port=a.from+'/'+a.side
    insist(places.has(a.from)&&places.has(a.to)&&!ports.has(port),'Conflicting or missing district mouth.')
    ports.add(port)
  }
  for(const t of trips){
    insist(t.stops.length>1&&t.wards.every(w=>places.has(w)),'Missing journey destination.')
    const walk=[t.wards[0]]
    for(const stop of t.wards.slice(1))walk.push(...pathTo(arcs,walk.at(-1),stop,t.avoid).slice(1))
    t.walk=walk
    for(let i=1;i<walk.length;i++){
      const k=walk[i-1],v=walk[i]
      const link=links.find(l=>l.from===k&&l.to===v||l.from===v&&l.to===k)
      if(!link.roles.includes(t.role))link.roles.push(t.role)
    }
  }
  return matrix
}

export function basin(spec,brief=towns[spec.recipe.split('/')[1]]){
  insist(brief&&spec.profile===brief.profile,'Unsupported basin or landform.')
  const rng=streams(spec.seed,'basin/'),land=streams(spec.seed,'terrain/')
  const geo=geology(brief.profile,land)
  const bounds=brief.bounds||[25,27,75,73]
  const [l,t,r,b]=bounds,width=r-l+1,height=b-t+1
  const region=(point,u,v)=>geo.sample(u+width*point[0],v+height*point[1])
  // Prospect both possible seams before fixing the location of the mine.
  const banks=[-1,1].map(sign=>{
    const samples=[]
    for(let u=l+3;u<r;u+=4)for(let v=t+3;v<b;v+=4)samples.push(region([0,sign],u,v))
    samples.sort((a,b)=>b.potential-a.potential)
    return {sign,score:samples.slice(0,12).reduce((s,g)=>s+g.potential-.12*g.drainage,0)/12}
  }).sort((a,b)=>b.score-a.score)
  const wards=brief.wards.map(w=>{
    const position=[w.position[0],w.position[1]*banks[0].sign]
    const road=rng.get('street/'+w.id)
    return {...w,position,offset:[position[0]*width,position[1]*height],
      center:[Math.floor((l+r)/2)-2+road%5,Math.floor((t+b)/2)-2+(road>>>8)%5]}
  })
  insist(new Set(wards.map(w=>keys(w.position))).size===wards.length,'Overlapping districts')
  const owner=new Map()
  for(const w of wards)for(const use of w.uses){
    insist(!owner.has(use),'Duplicate destination '+use)
    owner.set(use,w.id)
  }
  const trips=brief.journeys.map(j=>{
    const route=j.stops.map(p=>owner.get(p))
    if(j.via)route.splice(1,0,...j.via)
    return {...j,wards:route}
  })
  const links=[]
  for(const [n,a] of wards.entries())for(const c of wards.slice(n+1)){
    const [x,y]=a.position,[u,v]=c.position
    if(Math.abs(x-u)+Math.abs(y-v)!==1)continue
    const side=face(a.position,c.position)
    const s=rng.get('edge/'+a.id+'/'+c.id)
    const lateral=y===v,axis=lateral?1:0
    // Opposite mouths share a corridor and a width. The freight road bends
    // across the disused block only where both insets are unobstructed.
    const turn=!lateral&&a.id!=='trade'&&c.id!=='trade'&&brief.corner!==false?6+s%5:0
    const span=turn?23+(s>>>12)%7:15+(s>>>12)%7
    const offset=turn?0:2*((a.pave?a:c.pave?c:s%2?a:c).center[axis]-Math.floor(axis?(t+b)/2:(l+r)/2))
    links.push({from:a.id,to:c.id,side,roles:[],design:{turn,span,offset,inset:5+(s>>>9)%3}})
  }
  const graph={title:brief.title,history:brief.history,resource:brief.resource,work:brief.work,bounds,banks,wards,links,trips}
  const matrix=connectivity(graph)
  return {...graph,matrix,seeds:{...rng.seeds,...land.seeds}}
}
export function districtField(spec,w){
  const g=geology(spec.profile,streams(spec.seed,'terrain/'))
  return {...g,sample:(u,v)=>g.sample(u+w.offset[0],v+w.offset[1])}
}
