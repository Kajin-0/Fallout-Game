// Estimate a signed soil grammar from the surrounding *fixed* prints.
// Mutable tiles do not vote, even on reapplication. Keep only frequencies
// and directional pairs. There are no donor windows or reference coordinates.
import {dirt} from './plan.mjs'

const directions=[[1,0],[0,1],[-1,0],[0,-1]]
const state=a=>/^edg500[0-7]$/.test(a)?'flat':a
const rim=a=>a.replace(/\d+$/,'')
const chip=a=>/^edg400[4-8]$/.test(a)
const near=(t,[i,j])=>[t.u+i,t.v+j].join()

export function joins(tiles){
  const fixed=[...tiles.values()].filter(t=>!t.paint&&dirt(t.a))
  const names=[...new Set(fixed.map(t=>state(t.a)))].sort()
  if(fixed.length<48||names.length<5||!names.includes('flat'))return
  const n=names.length,id=new Map(names.map((a,i)=>[a,i]))
  const freq=new Float64Array(n),edges=directions.map(()=>new Float64Array(n*n))
  const get=t=>t&&!t.paint?id.get(state(t.a)):undefined
  let count=0,weathered=0
  const borders=directions.map(()=>new Map())
  for(const t of fixed){
    const i=get(t)
    freq[i]++
    if(chip(t.a))weathered++
    for(const [d,dir] of directions.entries()){
      const to=tiles.get(near(t,dir)),j=get(to)
      if(to&&!to.paint&&j==null){
        const k=rim(to.a),h=borders[d]
        if(!h.has(k))h.set(k,new Float64Array(n))
        h.get(k)[i]++
      }
      if(j==null)continue
      edges[d][i*n+j]++
      count++
    }
  }
  if(count<128)return
  const families=names.map(x=>x==='flat'?5:'01234567s'.indexOf(x[3]))
  const totals=[new Float64Array(81),new Float64Array(81)]
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)for(let d=0;d<2;d++)
    totals[d][families[i]*9+families[j]]+=edges[d][i*n+j]
  // A uniform rough centre lacks the bevel to meet a flat print.
  // Keep the mixed prints eligible in each of the four signed directions.
  const rough=names.map(x=>/^edg(2003|3000|400[0-3])$/.test(x))
  const plain=id.get('flat')
  for(const edge of edges)for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    // Shrink thin evidence towards independence. Four neighbouring
    // constraints share the same support, so temper their log likelihood.
    const expected=freq[i]*freq[j]/fixed.length
    const w=(edge[i*n+j]+.04*expected+.035)/(expected*1.04+.035)
    const seam=i===plain&&rough[j]||j===plain&&rough[i]
    edge[i*n+j]=Math.log(w)*.92-(seam?4:0)-(i===j&&i!==plain?2:0)
  }
  for(const h of borders)for(const row of h.values()){
    const total=row.reduce((a,b)=>a+b)
    for(let i=0;i<n;i++){
      const expected=freq[i]/fixed.length
      row[i]=Math.log((row[i]+8*expected)/((total+8)*expected))
    }
  }
  return {id,names,freq,edges,families,totals,borders,chipped:weathered/fixed.length}
}

export function finish(tiles,map,pick,random,cut){
  const model=joins(tiles)
  if(!model)return
  const {id,names,freq,edges,families,totals}=model,n=names.length
  const flat=id.get('flat')
  const nodes=new Map()
  for(const t of tiles.values())if(dirt(t.a)){
    const i=t.paint?undefined:id.get(state(t.a))
    nodes.set(t.k,{t,i})
  }
  const active=[...nodes.values()].filter(x=>x.t.paint)
  const boundary=new Set()
  for(const node of active){
    node.links=directions.map(d=>nodes.get(near(node.t,d)))
    for(const to of node.links)if(to&&!to.t.paint)boundary.add(to.t)
    node.limits=directions.map((d,i)=>{
      const t=tiles.get(near(node.t,d))
      return t&&!dirt(t.a)?model.borders[i].get(rim(t.a)):null
    }).filter(Boolean)
  }
  if(!active.length||!boundary.size)return
  const scores=new Float64Array(n),log=freq.map(Math.log)
  const counts=new Float64Array(162),target=new Float64Array(162)
  function bin(d,i,j){
    const a=families[i],b=families[j]
    return (d%2)*81+(d<2?a*9+b:b*9+a)
  }
  const number=[0,0]
  for(const {links} of active)for(const [d,to] of links.entries())
    if(to&&(d<2||!to.t.paint))number[d%2]++
  // Estimate texture from signed joins in the margins. Tilt the tendency
  // toward packed ground using the profile threshold and cultivated edges.
  const beds=[...tiles.values()].filter(t=>t.a.startsWith('gar2')&&t.core).length
  const clearing=Math.min(1,beds/active.length)
  // Chipped islands have a different join pattern from mottled soil.
  // Use odds at the perimeter with a weak background prior.
  const weather=[...boundary].filter(t=>chip(t.a)).length
  const amount=Math.log((weather+1)/(model.chipped*boundary.size+1))
  const shift=5*(cut-.55)+clearing*.75
  const wash=Math.max(0,shift)
  const weight=(a,b)=>{
    if(a===5&&b===5)return 2*shift
    if(a===4&&b===4)return amount*.5+Math.max(0,cut-.55)*8
    if(a===6||b===6)return 1.5*wash+clearing*.5
    if((a===2||a===3||a===4)&&(b===2||b===3||b===4))return -3*shift
    return 0
  }
  for(let d=0;d<2;d++){
    let sum=0
    for(let k=0;k<81;k++)
      sum+=target[d*81+k]=totals[d][k]*Math.exp(weight(Math.floor(k/9),k%9))
    for(let k=0;k<81;k++)target[d*81+k]*=number[d]/(sum||1)
  }
  const scale=target.map(m=>Math.pow(m+1,.4))
  // Paired edges are correlated. Penalise excess runs in whole-patch
  // counts while still allowing isolated joins at a complicated border.
  for(let step=0;step<20;step++){
    for(const node of active)node.order=random(0x100000)
    active.sort((a,b)=>a.order-b.order)
    for(const node of active){
      const {t,links}=node
      let total=0,hi=-Infinity
      const field=t.zone==='wear'?-2.5:t.route<1?1.25:t.road<2?-.6:0
      if(node.i!=null)for(let d=0;d<4;d++){
        const j=links[d]?.i
        if(j!=null)counts[bin(d,node.i,j)]--
      }
      for(let i=0;i<n;i++){
        let z=log[i]
        if(i===flat)z+=field
        for(const side of node.limits)z+=side[i]
        for(let d=0;d<4;d++){
          const j=links[d]?.i
          if(j==null)continue
          const b=bin(d,i,j),m=target[b]
          const err=(counts[b]+.5-m)/scale[b]
          z+=edges[d][i*n+j]-(step?2.6:0)*Math.max(-2,Math.min(2,err))
        }
        scores[i]=z
        hi=Math.max(hi,z)
      }
      const temp=Math.max(.15,1-step/18)
      for(let i=0;i<n;i++)total+=(scores[i]=Math.exp((scores[i]-hi)/temp))
      let r=random(0x1000000)*total/0x1000000,i=0
      while(i<n-1&&(r-=scores[i])>=0)i++
      node.i=i
      for(let d=0;d<4;d++){
        const j=links[d]?.i
        if(j!=null)counts[bin(d,i,j)]++
      }
    }
  }
  const prints=Array.from({length:8},(_,i)=>'edg500'+i)
  for(const node of active){
    const {t,i,links}=node
    let a=names[i]
    if(i===flat){
      const list=prints.filter(x=>!links.some(peer=>peer?.t.a===x&&(!peer.t.paint||peer.done)))
      a=list[random(list.length)]
    }
    map.terrain[t.k]=pick(a)
    t.a=a
    node.done=true
  }
}
