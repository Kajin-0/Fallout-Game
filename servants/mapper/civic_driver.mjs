import {response} from './frontier/modoc/response.mjs'
// Deterministic scenario-level assertions. Use the same condition and
// transaction code as a pointer interaction. Click, collision and rendering
// assertions belong to the separate browser fixtures.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {apply,entry,matches} from './ledger.mjs'
import {compose} from './frontier/world.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket,sync,checkCalendar} from './frontier/almanac.mjs'
import {settlementFacts,settle} from './frontier/accrual.mjs'
export function load(){
  const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json','utf8')))
  const root=compose(X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg),reg)
  const audit=X.audit(root,reg)
  assert.deepEqual(audit.errors,[])
  return {root,reg,audit}
}
export function fixture(root,opts={}){
  const r=newRoad(227404)
  const v={minute:4740,here:opts.here||'meter',deaths:{},flags:{},journal:{},standing:{},tokens:{cylinder:1},rewards:{},seen:{}}
  const s={clockMin:v.minute,story:{act1Outcome:'reformist',...opts.story},xp:0,hp:50,hands:[null,null],
    bag:{...opts.bag},caps:opts.caps??17,companion:opts.companion}
  docket(r,s)
  const people=new Map()
  for(const m of root.maps)for(const a of m.actors||[])people.set(a.id,structuredClone(a))
  for(const id of opts.dead||[]){
    assert(people.has(id),id)
    v.deaths[id]=true;people.get(id).dead=true
  }
  const news=[],alerts=[]
  const api={state:s,note:v=>news.push(v),warn:v=>news.push(v),actor:id=>people.get(id),refresh(){},sync(){},
    xp:n=>s.xp+=n,hurt:n=>s.hp=Math.max(1,s.hp-n),item:k=>k,time:n=>{s.clockMin+=n;v.minute+=n;sync(r,s.clockMin)},
    skill:k=>opts.skills?.[k]??opts.skill??30,stat:k=>opts.stats?.[k]??opts.stat??5}
  const app={active:{road:r},checkpoint(){}}
  const session={api,root,visit:v,alarm:id=>alerts.push(id),applied:e=>settle(app,session,e)}
  function move(id){
    v.here=id
    session.map=X.page(root,id)
    assert(session.map,id)
    settlementFacts(app,session)
  }
  move(v.here)
  const current=(id,key)=>{
    const d=root.dialogues[id]
    assert(d,id)
    const line=response(session,d,key||entry(session,d))
    return {...line,choices:line.choices.filter(c=>matches(session,c.when))}
  }
  const choose=(id,target,key)=>{
    const line=current(id,key)
    const choices=line.choices.filter(c=>c.label.includes(target))
    assert.equal(choices.length,1,[id,key,target,line.text,line.choices.map(c=>c.label).join(' / ')].join(' · '))
    const c=choices[0]
    if(!matches(session,c.test))return c.fail
    assert(apply(session,c.apply),id+' '+target+' '+news.at(-1))
    checkCalendar(r,s)
    return c.next
  }
  function select(id,...labels){
    let key
    for(const t of labels)key=choose(id,t,key)
    return key
  }
  const offered=(id,t,key)=>current(id,key).choices.some(c=>c.label.includes(t))
  return {session,r,v,s,api,move,select,offered,choose,news,alerts,current,people}
}
