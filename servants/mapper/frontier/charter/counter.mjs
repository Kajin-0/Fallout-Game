// Charter responses use the same field ledger, reach, camera, combat,
// barter and modal controls as a static Mapper conversation. Only the
// locally compiled responders below can add a choice. Imported projects
// supply plain text, predicates and normal field effects, never functions.
import {DAY,span,calendar} from '../almanac.mjs'
import {opt,leave} from '../lines.mjs'
export {DAY,span}
export const say=(text,...options)=>({text,choices:options.flat().filter(Boolean)})
export const close=(text,verb='Leave.')=>say(text,leave(verb))
export const back=(label='Go back.',key='start')=>({label,next:key})
export const choose=(label,set,next,extra={})=>opt(label,{...(set&&{set}),...extra},next)
export const once=(name,label,set,next,extra)=>choose(label,set,next,{...extra,once:name})
export const done=(key,ending,extra)=>({quest:{id:key,state:'done',ending},...extra})
export const exit=leave
export const goods=(s,...ids)=>ids.find(k=>s.bag?.[k]>0)
export const dinner=s=>goods(s,'meatJerky','iguanaOnAStick','boxOfNoodles','mutatedFruit','cheezyPoofs')
export const gift=key=>({bag:{[key]:-1}})
export const threeDays=3*DAY
// Early combat records were keyed by zone:id. A living second
// placement never cancels a casualty and old records can lack an id.
export function alive(s,who){
  const people=s.npcCombat||{}
  if(s.companion?.id===who&&s.companion.dead)return false
  for(const place in people){
    const n=people[place]
    if(n?.dead&&(n.id===who||!n.id&&place.endsWith(':'+who)))return false
  }
  return true
}
export const medic=({t,s,r})=>t.chemDilemma==='delivered'&&alive(s,'followersMedic')&&
  r.sweeps?.outer?.state!=='lost'&&!t.inner_ward_lost
export function view(session,road){
  const {visit:v,api,root}=session,s=api.state,f=v.flags
  const d=v.deaths,k=v.tokens,r=road,e=r.events,t=s.story||{}
  const cp=s.companion
  const here=cp&&!cp.dead&&!cp.downed&&(!cp.waitingZone||cp.waitingZone==='mapper-'+v.here)?cp.id:null
  const low=api.stat('intelligence')<=3
  const skill=(name,n)=>api.skill(name)>=n
  const stat=(name,n)=>api.stat(name)>=n
  const was=id=>!!v.regions[id]?.visits
  const clock=calendar(r,s.clockMin)
  const left=clock?span(clock.left):''
  const dead=id=>!!d[id]||!!(cp?.id===id&&cp.dead)
  return {session,root,v,api,s,f,t,d,k,r,e,dead,clock,left,skill,stat,low,here,was}
}
export function earn(place,minutes,details={}){
  return {quest:{id:place,state:'open'},once:'work-'+place,minutes,set:{['work-'+place]:true,...details}}
}
export const text=(...lines)=>lines.filter(Boolean).join('\n\n')
export function job(root,id,title,summary,rows,endings){
  root.quests[id]={title,summary,goals:rows.map(([text,done,when])=>({text,done,...when&&{when}})),endings}
}
export function pocket(root,table){
  for(const [id,title] of Object.entries(table)){
    if(Object.hasOwn(root.tokens,id))throw Error('Repeated item '+id)
    root.tokens[id]=title
  }
}
export function show(session,r,scenes,id,key,source){
  const scene=Object.hasOwn(scenes,id)&&scenes[id]
  if(!scene)return
  const body=scene(view(session,r),key,source,id)
  if(!body)return
  return {...body,choices:body.choices.filter(Boolean)}
}
