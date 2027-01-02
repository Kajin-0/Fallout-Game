import assert from 'node:assert/strict'
import {matches} from '../../../mapper/ledger.mjs'

// Check the positive, data-defined credentials in the field briefs. An
// inventory definition isn't a source. Follow producers and their guards
// from the empty state, including a key issued by a conversation. This is
// a necessary condition. It doesn't model consumption, timing or walking.
export function rights(root){
  const doors=[],edges=[],sources=[]
  function add({apply,test}){
    if(apply&&(apply.issue||apply.tokens||apply.set))sources.push({apply,test})
  }
  for(const m of root.maps){
    for(const o of m.objects){
      if(o.door?.locked&&!o.lock?.unbreakable)doors.push(o)
      if(o.action)add(o.action)
    }
    for(const trigger of m.triggers||[])add({apply:trigger.apply,test:trigger.when})
    for(const e of m.exits)if(e.when)edges.push(e)
    for(const t of m.actors||[]){
      const dialogue=root.dialogues?.[t.dialogue]
      if(dialogue)for(const n of Object.values(dialogue.nodes))
        for(const c of n.choices||[])add(c)
    }
  }
  const empty=()=>({api:{state:{}},visit:{tokens:{},flags:{},rewards:{},journal:{}}})
  const live=empty(),pending=new Set(sources)
  for(let n=0;n<sources.length;n++){
    const before=pending.size
    for(const a of pending){
      if(!matches(live,a.test))continue
      const {issue,tokens,set}=a.apply
      if(issue)live.visit.tokens[issue]=1
      for(const [k,v] of Object.entries(tokens||{}))if(v>0)
        live.visit.tokens[k]=Math.max(v,live.visit.tokens[k]||0)
      Object.assign(live.visit.flags,set)
      pending.delete(a)
    }
    if(before===pending.size)break
  }
  for(const o of doors){
    const k=o.lock?.key
    assert(root.tokens[k]&&live.visit.tokens[k],'Unissued key for '+o.id)
  }
  for(const e of edges){
    assert(!matches(empty(),e.when),'Unguarded conditional exit '+e.id)
    assert(matches(live,e.when),'No usable credential for '+e.id)
  }
  return {locks:doors.length,conditional:edges.length,producers:sources.length,unresolved:pending.size}
}
