// Newly booked roughs only. Legacy tickets, wildlife, workers and two-sided
// fights keep their authored seats. A map key freezes the incoming side and
// effective PE even if stats change in the field or the scene is evicted.
import {hash,mix} from './author.mjs'
import {sections,fieldEdges} from '../borders.mjs'
import {compilePlay,neighbors} from '../world.mjs'

const roles={
  shake:'surrounding',pincer:'surrounding',wreckers:'surrounding',
  stakes:'straight_line',cordon:'double_line',patrol:'double_line',
  rush:'wedge',gang:'cone',larder:'cone',scrap:'huddle',claim:'huddle',overlook:'straight_line'
}
// Costume-only variants use their original role. Other companies have
// their own formation and allegiance, even on the same family of card.
const costumes=new Set(['reserve','flank','hedge','ridge','yard','bends'])
const role=c=>(!c.company||costumes.has(c.company))&&roles[c.family]
export function reserveApproach(ticket,s){
  const kind=role(ticket)
  if(kind){
    const pe=Math.max(1,Math.min(10,Math.trunc(s.profile?.perception??5)))
    ticket.approach=kind==='surrounding'?pe+(s.perks?.includes('cautiousNature')?3:0):0
  }
}
export function approach(card,c){
  if(!card||c.approach===undefined)return card
  const n=c.approach,kind=role(c)
  if(!kind||!Number.isInteger(n)||(kind==='surrounding'?n<1||n>13:n!==0))return
  // Six repeatable approaches per ambush. The roll is independent of
  // notice, terrain and the order of loading the outdoor map cache.
  const turn=n?'t'+hash('flank/'+c.stamp)%6:''
  return {...card,map:card.map+'-z'+(c.east?'e':'w')+n+turn}
}
export const suffix=/-z([ew])(1[0-3]|[0-9])(?:t([0-5]))?$/
export function separation(a,b){
  const y=a.row-b.row,x=a.col-b.col-Math.floor(a.row/2)+Math.floor(b.row/2)
  return Math.max(Math.abs(x),Math.abs(y),Math.abs(x+y))
}
const face=(a,b)=>(Math.round(Math.atan2((b.y-a.y)*2.31,b.x-a.x)*3/Math.PI)+7)%6
// Follow the six CE rays on the editor's odd-row grid. Walking off the
// board is a failed attempt, never a clamp onto an exit or across water.
export function candidates(m,kind,home,player,pe,rng,spacing=2){
  const die=n=>Math.floor(rng()*n)
  const step=(p,d,n)=>{
    for(let j=0;j<n;j++)p=neighbors(m,p)[(d+6)%6]
    return p
  }
  let ray=kind==='surrounding'?die(6):face(home,player)
  const center=[home,home]
  let i=0
  return (distance=0)=>{
    if(kind==='surrounding'){
      const n=Math.max(0,distance||pe+die(5)-2)
      const origin=step(player,ray,n)
      ray=(ray+1)%6
      const scatter=die(Math.floor(n/2)+1)
      return step(origin,ray+die(6),scatter)
    }
    if(!i++)return home
    if(kind==='huddle')return center[0]=step(center[0],++ray,spacing)
    // Both line entries run the same alternating two-step in CE.
    const k=i%2,side=k?-1:1
    const line=kind==='straight_line'||kind==='double_line'
    const d=ray+side+(kind==='cone'?3:0)
    const p=step(center[k],d,spacing)
    return center[k]=line?step(p,d+side,spacing):p
  }
}

export function deploy(m,reg,id,tag){
  const kind=roles[m?.range],pe=Number(tag[2]),east=tag[1]==='e'
  if(!kind||(kind==='surrounding')!==(pe>0)||(pe>0)!==!!tag[3]||m.actors.some(a=>a.ai!=='hostile'||a.opposed))return
  m.id=id
  for(const e of m.exits||[])if(e.to?.startsWith('trail-range-'))e.to+=tag[0]
  if(!m.actors.length)return m // linked cave floor
  const scene=compilePlay(m,reg),at=p=>scene.byHex.get(p.join(','))
  const player=m.perimeter?scene.start:at(m.trailEnds[+east])
  const gates=new Set([...(m.perimeter||[]),...(m.exits||[]).flatMap(e=>e.grid||[])].map(at))
  // On unsurveyed fields the trail strip is computed from the original
  // homes. Keep its entire footprint and one-cell reservation ring free.
  if(!m.perimeter)for(const e of sections(scene,fieldEdges({m01:1},m))){
    for(const q of e.tiles)gates.add(q)
  }
  const ends=m.trailEnds.map(at)
  const keep=new Set([...(m.landings||[]).map(at),...ends,player])
  const occupied=new Set()
  function flood(){
    const open=new Set([player])
    for(const p of open)for(const q of p.near)if(!occupied.has(q)&&!gates.has(q))open.add(q)
    return open
  }
  const room=flood()
  const anchor=scene.at(m.actors[0])
  const rng=mix(hash('formation/'+m.id.slice(0,tag.index+3)) + Number(tag[3]||0))
  const next=candidates(m,kind,anchor,player,pe,rng)
  const homes=[]
  function feasible(p){
    if(!room.has(p)||p.near.length<2||occupied.has(p)||keep.has(p)||
       separation(p,player)<2||!m.perimeter&&(p.near.some(q=>gates.has(q))||ends.some(e=>separation(p,e)<3)))return false
    occupied.add(p)
    const open=flood()
    const ok=[...occupied].every(v=>v.near.some(q=>open.has(q)))&&
      (m.perimeter?m.perimeter.some(t=>at(t)?.near.some(q=>open.has(q))):ends.every(e=>open.has(e)))&&
      [...keep].every(t=>!room.has(t)||open.has(t))
    if(!ok)occupied.delete(p)
    return ok
  }
  let repairs=0
  for(const actor of m.actors){
    let seat
    for(let tries=0;tries<26;tries++){
      const q=next()
      if(kind!=='surrounding'&&separation(q,anchor)>25)break
      const p=scene.byHex.get(q.col+','+q.row)
      if(feasible(p)){seat=p;break}
    }
    if(!seat){
      // Some tiny chips of coast have no second open flank. Stay in the
      // reachable component and preserve the booked cast and escape lane.
      repairs++
      const old=scene.at(actor)
      seat=[...room].sort((a,b)=>separation(a,old)-separation(b,old)).find(feasible)
    }
    if(!seat)throw Error('No formation seat on '+id)
    homes.push(seat)
  }
  m.actors=m.actors.map((a,i)=>({...a,id:id.slice(6)+'-'+i,x:homes[i].x,y:homes[i].y,dir:face(homes[i],player)}))
  m.formation={kind,repairs}
  return m
}
