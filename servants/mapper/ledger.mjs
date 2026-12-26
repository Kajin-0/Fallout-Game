// Predicates and transactions are shared between the running game and the
// headless tests. No randomness or code from a project is evaluated here.
import {contains,hexAt} from './world.mjs'

const enough=(needs,value)=>Object.entries(needs).every(([k,n])=>value(k)>=n)
const equal=(needs,value)=>Object.entries(needs).every(([k,n])=>value(k)===n)
export function matches(session,condition){
  if(!condition)return true
  const {visit:v,api}=session,s=api.state
  return Object.entries(condition).every(([k,n])=>{
    switch(k){
      case 'not':return !matches(session,n)
      case 'all':return n.every(r=>matches(session,r))
      case 'any':return n.some(r=>matches(session,r))
      case 'flags':return equal(n,key=>v.flags[key])
      case 'tokens':return enough(n,key=>v.tokens[key]||0)
      case 'quests':return equal(n,key=>v.journal[key]?.state||'new')
      case 'endings':return equal(n,key=>v.journal[key]?.ending)
      case 'seen':return !!v.seen[n]
      case 'dead':return !!v.deaths[n]
      case 'claimed':return !!v.rewards[n]
      case 'bag':return enough(n,key=>s.bag[key]||0)
      case 'skills':return enough(n,api.skill)
      case 'stats':return enough(n,api.stat)
      case 'standing':return enough(n,key=>v.standing[key]||0)
      case 'caps':return s.caps>=n
      case 'minute':return v.minute>=n
      case 'map':return v.here===n
      case 'sneaking':return n===!!s.sneak
      case 'companion':return n===!!(s.companion&&!s.companion.dead)
      default:return false
    }
  })
}
export function entry(session,d){
  return d.opening?.find(r=>matches(session,r.when))?.node||'start'
}
export function openGoals(session,id){
  const q=session.root.quests[id]
  return q.goals.filter(g=>matches(session,g.when)).map(g=>({text:g.text,done:matches(session,g.done)}))
}
export function jobText(session,id){
  const q=session.root.quests[id],j=session.visit.journal[id]
  return (q.endings?.[j.ending]||q.summary)+'\n'+openGoals(session,id).map(g=>(g.done?'✓  ':'·  ')+g.text).join('\n')
}
const entries=o=>Object.entries(o||{})
// A changed surface is built on arrival, never underneath a resident,
// loose equipment or a follower who stayed when the party moved on.
export function groundConflict({visit:v,api,root},changes){
  for(const m of root?.maps||[])for(const row of m.variations||[]){
    const k=row.flag
    if(!Object.hasOwn(changes,k)||!!v.flags[k]===!!changes[k])continue
    if(m.id===v.here)return 'Finish the work from the other side.'
    if(!changes[k]||!row.extend)continue
    const o=m.objects.find(o=>o.id===row.extend)
    const poly=row.poly.map(([x,y])=>({x:o.x+x*(o.scale??1),y:o.y+y*(o.scale??1)}))
    const s=api.state,zone='mapper-'+m.id
    const points=(m.actors||[]).map(a=>s.npcCombat?.[zone+':'+a.id]||v.regions?.[m.id]?.actors?.[a.id]||a)
    for(const t of [s.companion,...(s.drops||[]),...(s.traps||[])])
      if(t?.zoneId===zone||t?.waitingZone===zone)points.push(t)
    if(points.some(t=>contains(poly,t)||contains(poly,hexAt(m,t))))return 'Clear the work site at '+m.title+'.'
  }
  return ''
}
export function preflight({visit:v,api,root},e){
  if(!e)return ''
  if(e.set){
    const reason=groundConflict({visit:v,api,root},e.set)
    if(reason)return reason
  }
  if(e.round&&!api.readyRound?.())return 'Ready a loaded weapon first.'
  if(e.once&&v.rewards[e.once])return 'Already settled.'
  if(e.quest){
    const j=v.journal[e.quest.id]
    if(j&&(j.state!=='open'||e.quest.state==='open'))return 'That job is already '+j.state+'.'
  }
  if(api.state.caps+(e.caps||0)<0)return 'You need $'+(-e.caps)+'.'
  for(const [k,n] of entries(e.tokens))if((v.tokens[k]||0)+n<0)return 'Missing '+root.tokens[k]+'.'
  for(const [k,n] of entries(e.bag)){
    if((api.state.bag[k]||0)+n<0)return 'Missing '+api.item(k)+'.'
    if(n<0&&(api.state.armor===k||api.state.hands.includes(k)))return 'Put away the '+api.item(k)+' first.'
  }
  return ''
}
// A failed transaction changes nothing, including claims and journal history.
export function apply(session,e){
  if(!e)return true
  const {visit:v,api,root}=session,s=api.state
  const error=preflight(session,e)
  if(error){api.warn(error);return false}
  if(e.round)api.spendRound()
  if(e.once)v.rewards[e.once]=true
  if(e.set)Object.assign(v.flags,e.set)
  const events=[]
  if(e.quest){
    const {id,state,ending}=e.quest
    v.journal[id]={state,since:v.journal[id]?.since??v.minute,updated:v.minute}
    if(ending)v.journal[id].ending=ending
    events.push(({open:'New job',done:'Completed',failed:'Failed'})[state]+' · '+root.quests[id].title)
  }
  for(const [key,n] of entries(e.standing)){
    v.standing[key]=Math.min(100,Math.max(-100,(v.standing[key]||0)+n))
    events.push(key+' '+(n>=0?'+':'')+n)
  }
  // Distinct routes can establish the same evidence. Taking a second
  // impression can advance the case, never multiply the document.
  if(e.issue&&!v.tokens[e.issue]){
    v.tokens[e.issue]=1
    events.push('+1 '+root.tokens[e.issue])
  }
  for(const [target,changes,label] of [[s.bag,e.bag,api.item],[v.tokens,e.tokens,k=>root.tokens[k]]]){
    for(const [k,n] of entries(changes)){
      target[k]=(target[k]||0)+n
      if(!target[k])delete target[k]
      events.push((n>0?'+':'')+n+' '+label(k))
    }
  }
  if(e.caps){s.caps+=e.caps;events.push((e.caps>0?'+':'−')+'$'+Math.abs(e.caps))}
  if(e.minutes)api.time(e.minutes)
  if(e.heal)s.hp=Math.min(s.maxHP,s.hp+e.heal)
  if(e.harm)api.hurt(e.harm)
  if(e.xp)api.xp(e.xp)
  if(events.length)api.note(events.join('  ·  '))
  if(e.note)api.note(e.note)
  if(e.alarm)session.alarm(e.alarm)
  session.applied?.(e)
  return true
}
