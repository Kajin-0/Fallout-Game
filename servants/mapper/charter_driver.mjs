// Isolated field fixtures. They exercise the same line tables and apply()
// accounting as the game. Never imported by an engine, launch or save.
import assert from 'node:assert/strict'
import {geography} from './frontier/roads.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket,sync,checkCalendar} from './frontier/almanac.mjs'
import {apply} from './ledger.mjs'
import {validFlags} from './content.mjs'
import {bind} from './frontier/charter/story.mjs'
import {view} from './frontier/charter/counter.mjs'
export function clerk(root=null,extra={}){
  if(!root){
    const routes=geography()
    for(const loc of Object.values(routes.sites))loc.map=loc.title
    root={routes,charter:1,tokens:{},quests:{},maps:[]}
  }
  const r=newRoad(124),state={clockMin:5148,hp:55,bag:{},hands:[null,null],caps:250,
    xpEarned:0,story:{act1Outcome:'reformist'},...extra}
  docket(r,state)
  const v={flags:{},rewards:{},seen:{},standing:{},minute:state.clockMin,journal:{},tokens:{},deaths:{},regions:{}}
  const messages=[]
  const advances=[]
  const api={state,note:s=>messages.push(s),item:k=>k,refresh(){},warn:x=>{throw Error(x)},
    stat:n=>state.stats?.[n]??5,skill:k=>state.skills?.[k]??33,actor:id=>null,
    xp:n=>state.xpEarned+=n,hurt:n=>state.hp-=n,
    time:n=>{advances.push(n);v.minute=state.clockMin+=n;sync(r,state.clockMin)}}
  const session={api,root,visit:v,map:null,applied(){},alarm(){}}
  bind(session,r)
  const ctx=view(session,r)
  const at=(site,area)=>{
    r.at=site
    session.map=root.maps.find(m=>m.id===area)||{site,id:area}
    v.here=area
    session.entered()
  }
  const line=(id,node='start')=>{
    const l=session.charterLine(id,node,{id})
    assert(l&&l.text&&l.choices.length,id+' · '+node)
    return l
  }
  const click=(id,...actions)=>{
    let node='start'
    for(const tag of actions){
      const options=line(id,node).choices
      const c=options.find(a=>a.label.toLowerCase().includes(tag.toLowerCase()))
      assert(c,id+'.'+node+' missing '+tag+' / '+options.map(o=>o.label).join(' | '))
      const e=c.apply
      if(e?.quest&&!root.quests[e.quest.id])root.quests[e.quest.id]={title:e.quest.id}
      assert(apply(session,e))
      assert(validFlags(v.flags),'Invalid flags in '+id+'.'+node+' '+JSON.stringify(v.flags))
      checkCalendar(r,state)
      node=c.next
    }
    if(node)return line(id,node)
  }
  return {...ctx,messages,advances,at,click,line}
}
