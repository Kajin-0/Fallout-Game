// Catalog references in the document, including floors that only reappear
// after moving a building and door leaves that are currently open.
import * as X from './project.mjs'
import * as W from './world.mjs'
const {ensure}=X
const entries=o=>Object.entries(o||{})
const text=JSON.stringify
export function visitMaterials(root,reg,visit,{map,library=true}={}){
  function part(o,where){
    const p=reg.get(o.proto)
    if(o.door&&p.opening)visit(W.leafId(o,p),where,'leaf',id=>o.door.leaf=id)
    for(const k of ['material','under'])if(o.foundation)
      visit(o.foundation[k],where,k,id=>o.foundation[k]=id)
    visit(o.proto,where,'object',id=>o.proto=id)
  }
  for(const m of X.documents(root)){
    if(map&&m.id!==map)continue
    for(const [key,id] of entries(m.terrain))visit(id,{map:m.id,id:key},'tile',to=>m.terrain[key]=to)
    for(const v of m.variations||[])for(const [key,id] of entries(v.tiles))
      visit(id,{map:m.id,id:key,flag:v.flag},'tile',to=>v.tiles[key]=to)
    for(const o of m.objects)part(o,{map:m.id,id:o.id,obj:o})
  }
  if(!map&&library)for(const a of root.assemblies||[]){
    for(const o of a.objects)part(o,{assembly:a.id,id:o.id,obj:o})
    for(const row of a.floor||[])visit(row[2],{assembly:a.id,id:row.slice(0,2).join(',')},'tile',to=>row[2]=to)
  }
}
export function index(root,reg){
  const rows=[],tiles=new Map(),name=new Map(X.documents(root).map(m=>[m.id,m.title]))
  function push(kind,title,id,info={},details=''){
    const row={kind,id,title,...info,count:1}
    row.terms=[kind,id,title,name.get(row.map),row.map,row.assembly,row.asset,details].join(' ').toLowerCase()
    rows.push(row)
    return row
  }
  for(const m of X.documents(root)){
    const map=m.id
    push('maps',m.title,map,{map},m.site)
    for(const a of m.actors||[])push('people',a.name,a.id,{map,dialogue:a.dialogue},text(a))
    for(const e of m.exits||[])push('exits',e.label,e.id,{map,to:e.to},[e.to,e.target,name.get(e.to)].join(' '))
    for(const t of m.triggers||[])push('triggers',t.id,t.id,{map},text(t))
  }
  for(const k of ['quests','dialogues','tokens']){
    for(const [id,r] of entries(root[k]))push(k,r.title||id,id,{},text(r))
  }
  for(const a of root.assemblies||[])push('prefabs',a.name,a.id,{assembly:a.id})
  visitMaterials(root,reg,(asset,w,slot)=>{
    const p=reg.get(asset)
    const key=[w.map,w.assembly,asset,slot,w.flag].join('/')
    const group=['tile','material','under'].includes(slot)
    if(group&&tiles.has(key)){tiles.get(key).count++;return}
    const o=w.obj
    const label=o?.label&&slot==='object'?o.label:p.label
    const row=push(w.assembly?'prefabs':p.layer,label,w.id,{map:w.map,asset,slot,assembly:w.assembly,
      dialogue:o?.action?.dialogue},[slot,w.flag,p.family,p.material,p.label,...(p.tags||[]),o&&text(o)].join(' '))
    if(group)tiles.set(key,row)
  })
  return rows
}
export function search(rows,q,kind='',map=''){
  const words=q.toLowerCase().trim(),tokens=words.split(/\s+/)
  // A friend's roster or a line of dialogue can mention a person long
  // before their own entry. Frame the exact name before its references.
  const direct=[],other=[]
  for(const r of rows){
    if((kind&&r.kind!==kind)||(map&&r.map!==map)||!tokens.every(t=>r.terms.includes(t)))continue
    if(words&&[r.id,r.title,r.asset].some(t=>typeof t==='string'&&t.toLowerCase()===words))direct.push(r)
    else other.push(r)
  }
  return direct.concat(other)
}
export function compatible(p,q){
  if(!p||!q||q.id===p.id||q.legacyIssue||p.layer!==q.layer)return false
  if(p.axis!==q.axis||p.span!==q.span||text(p.opening)!==text(q.opening))return false
  return true
}
export function replaceIn(root,reg,spec){
  const {from,to}=spec
  ensure(compatible(reg.get(from),reg.get(to)),'Use a different piece on the same layer with matching joints and opening.')
  const changes=[]
  visitMaterials(root,reg,(asset,w,slot,apply)=>{
    if(asset!==from)return
    apply(to)
    changes.push({map:w.map,assembly:w.assembly,id:w.id,slot})
  },spec)
  ensure(changes.length,'No uses in this scope.')
  return changes
}
export function examineSwap(root,base,spec){
  const copy=structuredClone(root),reg=X.registry(base,root)
  const changes=replaceIn(copy,reg,spec)
  const a=X.audit(root,base),b=X.audit(copy,base)
  const diff=k=>b[k].filter(s=>!a[k].includes(s))
  const impact=b.maps.flatMap((m,i)=>{
    const delta=m.unlocked-a.maps[i].unlocked
    return delta?[{map:m.id,delta}]:[]
  })
  return {changes,impact,errors:diff('errors'),warnings:diff('warnings')}
}

export function locate(root,message){
  const [key,details]=message.split(' · ')
  const id=details?key:message.split(' ').at(-1)
  const m=X.page(root,id)
  if(!m)return
  const tip=details?.split(' ').at(-1)
  const local=(kind,list)=>list?.find(t=>t.id===tip)&&{kind,id:tip,map:id}
  const room=m.objects.find(o=>o.group===tip)
  return local('objects',m.objects)||local('people',m.actors)||local('exits',m.exits)||
    (room?{map:id,kind:'objects',id:room.id}:{map:id,kind:'maps',id,point:W.hex(m,...m.spawn)})
}
export function comparison(before,after){
  const changes=[]
  function fields(a,b,skip=[]){
    return [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!skip.includes(k)&&text(a[k])!==text(b[k]))
  }
  function diff(kind,p,q,map){
    const obj=a=>Array.isArray(a)?Object.fromEntries(a.map(o=>[o.id,o])):a||{}
    const a=obj(p),b=obj(q)
    for(const id of fields(a,b)){
      const change=!Object.hasOwn(a,id)?'added':!Object.hasOwn(b,id)?'removed':'changed'
      const attrs=change==='changed'&&X.record(a[id])&&X.record(b[id])?fields(a[id],b[id]):[]
      const trim=o=>attrs.length?Object.fromEntries(attrs.map(k=>[k,o[k]])):o
      changes.push({map,kind,id,change,attrs,before:trim(a[id]),after:trim(b[id])})
    }
  }
  const current=X.documents(after),old=X.documents(before)
  for(const m of current){
    const prev=old.find(a=>a.id===m.id)
    if(!prev){changes.push({map:m.id,kind:'maps',id:m.id,change:'added'});continue}
    const parts=['objects','actors','exits','triggers','terrain']
    const attrs=fields(prev,m,parts)
    if(attrs.length)changes.push({map:m.id,kind:'maps',id:m.id,change:'changed',attrs})
    for(const k of parts)diff(k==='actors'?'people':k,prev[k],m[k],m.id)
  }
  for(const m of old)if(!current.some(x=>x.id===m.id))changes.push({map:m.id,kind:'maps',id:m.id,change:'removed'})
  if(X.isProject(after)){
    const books=['quests','dialogues','tokens','assemblies','prototypes','encounters']
    for(const k of books)diff(k,before[k],after[k])
    for(const k of fields(before,after,['maps',...books]))changes.push({kind:'project',id:k,change:'changed',before:before[k],after:after[k]})
  }
  return changes
}
