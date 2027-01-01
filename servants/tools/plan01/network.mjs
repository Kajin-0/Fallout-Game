import assert from 'node:assert/strict'
import {hash} from '../gen01/stop.mjs'

export const version='plan01/network-1'
// Envelope guides and required edges. Roles absent from the edge list
// cannot receive a doorway. The public entrance always faces the street.
const common=['intake','stock','mess','sleep']
const intake=['street','intake'],supply=['intake','stock'],meal=['intake','mess'],privateDoor=['mess','sleep']
export const briefs={
  A:[147,[13,12,3,3],common,[intake,supply,meal,['intake','sleep']]],
  B:[147,[16,12,9,5],common,[intake,supply,meal,privateDoor]],
  C:[147,[17,11,8,5],common,[intake,supply,meal,privateDoor,['street','stock']]],
  D:[147,[14,13,7,5],common,[intake,supply,meal,privateDoor,['intake','court'],['court','mess']]],
  home:[62,[9,8,5,2],['common','sleep'],[['street','common'],['common','sleep']]],
  shop:[60,[10,6,0,0],['trade','stock'],[['street','trade'],['trade','stock'],['street','stock']]],
  workshop:[107,[13,9,5,2],['repair','parts','office'],[['street','repair'],['repair','parts'],['repair','office']]]
}
export const role=(d,x,y)=>d.rows[y]?.[x]??'street'
export const inside=r=>!['street','court'].includes(r)
const span=(n,m)=>Array.from({length:Math.max(0,m-n+1)},(_,i)=>i+n)
const choose=(a,n)=>a[n%a.length]
function envelopes(id,lot){
  const [area,guide]=briefs[id],out=[]
  for(const w of span(guide[0]-3,Math.min(guide[0]+4,lot[0])))
    for(const h of span(guide[1]-2,Math.min(guide[1]+3,lot[1])))
      for(const v of span(0,h-(id==='B'?6:4))){
        const diff=w*h-area,u=v?diff/v:0
        if(!Number.isInteger(u)||u<0||diff<0||!v!==!diff||v&&!u||w-u<4)continue
        if(id==='shop'&&v||id!=='shop'&&(!v||v<2||u<2))continue
        if(id==='C'&&(w-u<8||h-v<6||v<3||u<3))continue
        if(id==='D'&&(w-u<7||h-v<7||u<4||v<4))continue
        if(id==='A'&&(w<10||h<10||h-v<7))continue
        if(id==='B'&&(w-u<4||u<7||v<3))continue
        if(id==='workshop'&&(h-v<5||w<10))continue
        out.push([w,h,u,v])
      }
  const distance=a=>a.reduce((sum,n,i)=>sum+Math.abs(n-guide[i]),0)
  return out.sort((a,b)=>distance(a)-distance(b))
}
// Partition a mask by extending service and sleeping wings from a public
// spine. Shifts of the split axes change the contacts that can take a jamb.
export function draw(brief,seed,attempt=0,lot=[23,17]){
  assert(Object.hasOwn(briefs,brief)&&[seed,attempt,...lot].every(v=>Number.isSafeInteger(v)&&v>=0)&&lot.length===2)
  const [area,,roles,links]=briefs[brief]
  const sizes=envelopes(brief,lot)
  assert(sizes.length,'Lot too small')
  const n=seed-271501+attempt
  const [w,h,u,v]=choose(sizes,Math.abs(seed-271501+Math.floor(attempt/4))%6)
  const options=(id,a,b)=>{
    assert(b>=a,'Insufficient span '+id)
    return choose(span(a,b),parseInt(hash([version,brief,seed,id,attempt]).slice(0,8),16))
  }
  const left=w-u,top=h-v
  let plan
  if(brief==='C'){
    const l=options('recess',4,left-4),cut=options('store',3,top-3)
    plan=(x,y)=>x<l?y<cut?1:0:x>=l+u?3:y<top?2:-1
  }else if(brief==='D'){
    const l=options('court-x',4,left-3),t=options('court-y',3,top-4)
    const stock=options('front',l+1,l+u-1)
    plan=(x,y)=>y<t?2:y>=t+v?x<stock?0:1:x<l?0:x>=l+u?3:-2
  }else{
    let place
    if(brief==='A'){
      const a=options('column',5,Math.min(w-4,left-1))
      const b=options('stock',3,top-4),c=options('private',b+3,Math.min(top-1,h-3))
      place=(x,y)=>x<a?y<b?1:0:y<c?3:2
    }else if(brief==='B'){
      const b=options('stock',3,top-3),a=options('private',left+3,w-3)
      place=(x,y)=>x<left?y<b?1:0:x<a?2:3
    }else if(brief==='workshop'){
      const a=options('bench',4,Math.min(w-4,left-1)),b=options('store',3,Math.min(h-3,top-1))
      place=(x,y)=>x<a?0:y<b?1:2
    }else if(brief==='shop'||n%2){
      const b=options('rear',3,Math.min(h-3,brief==='shop'?h-3:top-1))
      place=(x,y)=>y<b?1:0
    }else{
      const a=options('wing',3,w-3)
      place=x=>x<a?0:1
    }
    plan=(x,y)=>x>=left&&y>=top?-1:place(x,y)
  }
  const rows=span(0,h-1).map(y=>span(0,w-1).map(x=>{
    const k=plan(x,y)
    return k<0?k===-1?'street':'court':roles[k]
  }))
  const bays=roles.map(role=>{
    const cells=rows.flatMap((row,y)=>row.flatMap((r,x)=>r===role?[[x,y]]:[]))
    const xs=cells.map(p=>p[0]),ys=cells.map(p=>p[1]),a=Math.min(...xs),b=Math.min(...ys)
    const min=role==='repair'?28:role===roles[0]?18:12
    assert(cells.length>=min&&cells.length<=area*.7,'Unusable '+role+' area')
    return {role,a,b,w:Math.max(...xs)-a+1,d:Math.max(...ys)-b+1,area:cells.length}
  })
  const d={version,brief,seed,attempt,lot,width:w,height:h,area,bays,rows,links,
    ref:'Plan '+brief+' '+seed,court:brief==='D'}
  const {edges,nodes}=boundary(d)
  const bare=k=>['EW','NS'].includes(nodes.get(k))
  d.gates=links.map(([from,to],i)=>{
    const id=!i?'entry':from==='street'?'service':'pass-'+i
    const candidates=edges.filter(e=>e.roles.includes(from)&&e.roles.includes(to)&&bare(e.a)&&bare(e.b)&&
      (i?from!=='street'||e.axis==='H'&&e.y===0:e.axis==='H'&&e.y===h))
    assert(candidates.length,'No jamb span '+from+' / '+to)
    const {x,y,axis}=candidates[options(id,0,candidates.length-1)]
    return {id,from,to,x,y,axis}
  })
  return d
}
export function boundary(d){
  const edges=[],nodes=new Map()
  function edge(x,y,axis,a,b){
    if(a===b||!inside(a)&&!inside(b))return
    const h=axis==='H',p=String([x,y]),q=String([x+Number(h),y+Number(!h)])
    edges.push({x,y,axis,a:p,b:q,roles:[a,b]})
    for(const [key,c] of [[p,h?'E':'S'],[q,h?'W':'N']])
      nodes.set(key,[...(nodes.get(key)||''),c].sort().join(''))
  }
  for(let y=0;y<=d.height;y++)for(let x=0;x<=d.width;x++){
    const b=role(d,x,y)
    edge(x,y,'H',role(d,x,y-1),b)
    edge(x,y,'V',role(d,x-1,y),b)
  }
  return {edges,nodes}
}
