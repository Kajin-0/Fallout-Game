// Costs and dice belong to the shared engine. A plan recommends at most
// one legal action. No precomputed shot survives movement or a casualty.
export const profiles={
  scavenger:{range:1,breakAt:.55,loss:.23,cover:1,leash:6},
  brawler:{range:1,breakAt:.20,loss:.10,leash:10},
  pack:{range:1,breakAt:.18,loss:.17,flank:4,leash:9},
  predator:{range:1,breakAt:0,loss:0,leash:6},
  pike:{range:2,breakAt:.32,loss:.18,leash:7},
  skirmisher:{range:5,breakAt:.37,loss:.20,cover:.6,leash:10},
  marksman:{range:10,breakAt:.25,loss:.12,cover:1,leash:9},
  shotgun:{range:3,breakAt:.28,loss:.13,leash:8},
  burst:{range:4,breakAt:.28,loss:.14,flank:2,leash:8},
  protector:{range:4,breakAt:.16,loss:0,protect:1,leash:6},
  veteran:{range:7,breakAt:.12,loss:.05,cover:1.4,focus:1,leash:8},
  civilian:{breakAt:1,loss:0,leash:12}
}
export const style=a=>profiles[a.profile]||profiles[a.skin==='Radscorpion'?'predator':a.skin==='Rat'||a.skin==='Dog'?'pack':'brawler']
export function decide(ctx){
  const {a,weapon:w,ap,attacks,all,visible,spec,distance,cover,legal,free,blocked,edge}=ctx
  const home=spec(a),p=style(home)
  // A territorial predator must be able to close across its own detection
  // radius, including the diagonal step around the lip of a crossing.
  const leash=a.isWild?Math.max(p.leash,(home.reach||0)+1):p.leash
  const mates=all.filter(t=>t!==a&&spec(t)?.side===home.side)
  const lost=mates.filter(t=>t.dead&&distance(t,a)<=7&&!blocked(a,t,'sight')).length
  const explicit=a.runAway!=null||a.minHP!=null
  const min=explicit&&globalThis.minimumHealth2274?globalThis.minimumHealth2274(a):a.minHP
  const flee=(min!=null?a.hp<min:a.hp/a.maxHP<=p.breakAt+Math.min(2,lost)*p.loss)||home.charge||a.breaking
  if(!visible.length)return flee?{withdraw:true}:undefined
  const charge=p.protect&&mates.find(t=>spec(t).charge&&!t.dead)
  const score=t=>distance(a,t)+(charge?distance(charge,t)*2:0)+(p.focus?(t.weapon?-4:0)+
    (t.hp!=null&&t.hp<t.maxHP*.5?-3:0):0)
  const ranked=[...visible].sort((t,u)=>score(t)-score(u))
  const move=globalThis.moveStepCost2274?.(a)??(a.slow?4:1)
  const shot=ranked.find(t=>legal(a,t))
  const target=shot||ranked[0],gap=distance(a,target)
  const burst=!!(w?.burstOnly||w?.burst&&gap<=(w.burstRange??w.range)&&ap>=(w.burstAp??6))
  const cost=w?(burst&&!w.burstOnly?w.burstAp??6:w.ap??(w.capacity?5:4)):3
  const range=w?.capacity?p.range:w?Math.min(w.range,2):1
  if(flee&&edge(a))return {withdraw:true}
  // A shotgun advances before firing when it can still pay for the shot.
  // A ranged guard backs out of point blank, a spear keeps its reach.
  const close=shot&&range>1&&gap<range*.62
  const approach=shot&&w?.capacity&&gap>range+1&&['shotgun','burst'].includes(home.profile)
  const attack=!flee&&shot&&ap>=cost&&attacks<(a.isRat?1:2)?{target:shot,cost,...(burst?{burst}: {})}:undefined
  if(attack&&(!close&&!approach||ap<cost+move))return attack
  if(ap<move||attacks&&(!w?.capacity||!p.cover&&!close)&&!flee)return attack
  if(!a.cell||!flee&&!shot&&distance(a,home)>=leash)return attack
  const limit=Math.min(3,Math.floor((ap-(attack?cost:0))/move))
  // Search a small connected neighborhood. No teleport, traffic through
  // a unit, diagonal cut across a closed edge, or use of another AP pool.
  const nodes=[{at:a.cell,n:0}],seen=new Set([a.cell])
  for(const {at,n,first} of nodes){
    if(n>=limit||nodes.length>=32)continue
    for(const q of at.near||[]){
      if(seen.has(q)||blocked(at,q,'move')||!free(q))continue
      seen.add(q);nodes.push({at:q,n:n+1,first:first||q})
      if(nodes.length>=32)break
    }
  }
  function value(q,n){
    const d=distance(q,target)
    if(flee)return Math.min(...visible.map(t=>distance(q,t)))*4+(blocked(target,q,'shot')?3:0)+(edge(q)?7:0)-n*.55
    if(distance(q,home)>leash)return -Infinity
    const clear=legal(q,target)
    let rank=clear&&ap-n*move>=cost?34:0
    if(attack&&!clear)return -Infinity
    rank-=clear&&w?.capacity?Math.abs(d-range)*2.5:d*3
    if(p.cover&&w?.capacity)rank+=Math.min(20,cover(target,q))*p.cover*(attacks?1.4:.55)
    if(charge)rank-=distance(q,charge)*2
    if(p.flank)for(const buddy of mates){
      if(!buddy.dead&&distance(buddy,q)<1.7)rank-=p.flank
    }
    return rank-n*.65
  }
  let best=value(a,0),step
  for(const {at,n,first} of nodes.slice(1)){
    const score=value(at,n)
    if(score>best+.01){best=score;step=first}
  }
  if(step)return {step,cost:move,breaking:!!flee}
  if(flee)return {withdraw:true}
  return attack
}
