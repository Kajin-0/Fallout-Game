import assert from 'node:assert/strict'
import {apply,entry,matches,preflight} from './ledger.mjs'
import {clerk} from './charter_driver.mjs'
import * as W from './world.mjs'
import * as X from './project.mjs'

export function auditBackRooms(root,reg){
  // The club's legacy bishop-house also ends in "-house".
  const ids='mouthpiece turnbacks mute seconds sand afterimage sleepers copperplate dropper lens composing hotplate mangle dowry baffle'
  const rooms=ids.split(' ').map(id=>X.page(root,id))
  assert(rooms.every(m=>m&&m.site==='reno'&&m.indoor))
  assert.equal(rooms.length,15)
  let terms=0
  const layouts=new Set()
  for(const room of rooms){
    const id=room.id+'-house',d=root.dialogues[id],actor=room.actors.find(a=>a.id===id)
    const scene=W.compile(room,reg)
    assert(!scene.islands.length)
    assert.equal(actor.dialogue,id)
    const back=X.landing(root,room.exits[0])
    assert(back&&back.dest.to===room.id&&back.map.site==='reno')
    const costs=W.paths(scene.at(actor)).cost
    assert(costs.has(scene.byHex.get(room.exits[0].cell.join(','))))
    layouts.add(room.objects.map(o=>o.x+','+o.y).join('/'))
    let ordinary=0
    for(const choice of d.nodes.start.choices.filter(a=>a.apply)){
      const gate=choice.when||{}
      if(!choice.when)ordinary++
      const x=clerk(root,{maxHP:60,hp:57,skills:gate.skills,stats:gate.stats,bag:{...gate.bag}})
      x.at('reno',room.id)
      const {session,s}=x
      assert(matches(session,choice.when))
      const cash=s.caps,now=s.clockMin
      assert(apply(session,choice.apply))
      assert.equal(s.caps,cash+(choice.apply.caps||0))
      assert.equal(s.clockMin,now+(choice.apply.minutes||0))
      assert(s.hp<=60&&s.hp>0)
      x.at('reno',back.map.id)
      x.at('reno',room.id)
      const later=entry(session,d)
      assert.equal(later,'later-'+choice.next)
      assert(d.nodes[later].text&&d.nodes[later].text!==d.nodes[choice.next].text)
      assert(d.nodes.start.choices.every(a=>!a.apply||preflight(session,a.apply)))
      terms++
    }
    assert(ordinary,room.id)
  }
  assert.equal(layouts.size,rooms.length)
  console.log('PASS',rooms.length,'service rooms, connected return,',terms,'one-time terms and later recognition')
}

import {keepsakes} from './frontier/charter/keepsakes.mjs'
export function auditShelves(root){
  const texts=new Set(),visited=clerk(root)
  const {session,v}=visited
  for(const [where,id,name,line,verb,answer] of keepsakes){
    visited.at('vault',where)
    const obj=session.map.objects.find(o=>o.id===id)
    const fd=root.dialogues[obj.action.dialogue]
    assert.equal(obj.label,name)
    assert.equal(obj.examine,line)
    const first=fd.nodes[entry(session,fd)]
    assert.equal(first.choices[0].label,verb)
    const read=first.choices[0].apply
    assert.deepEqual(Object.keys(read),['once'])
    assert(apply(session,read))
    const later=fd.nodes[entry(session,fd)]
    assert.equal(later.text,answer)
    assert(preflight(session,read))
    texts.add(later.text)
  }
  assert.equal(texts.size,30)
  assert.deepEqual(v.tokens,{})
  assert(!v.flags['map-read']&&!v.flags['blank-notice']&&!v.flags['v26-cosign'])
  console.log('PASS',texts.size,'separate details from the descent, no payment, item, authentication or repeat')
}

export function auditShops(root,reg){
  const behind={depot:'kennels armature buttons bands oxygen',navarro:'highline shoes float-test weather salt-galley'}
  let serviced=0
  for(const [base,ids] of Object.entries(behind))for(const id of ids.split(' ')){
    const m=X.page(root,id)
    const scene=W.compile(m,reg)
    assert(!scene.islands.length&&scene.cells.length>100)
    assert(m.site===base&&m.exits.length===1)
    const exit=X.landing(root,m.exits[0])
    assert(exit.map.site===base&&!exit.dest.when&&exit.dest.to===id)
    const g=m.objects.find(o=>o.id==='main')
    const visible=m.objects.find(o=>o.id==='shown')
    const d=root.dialogues[g.action.dialogue]
    for(const c of d.nodes.start.choices.filter(o=>o.apply)){
      const gate=c.when||{}
      const x=clerk(root,{maxHP:65,skills:gate.skills,stats:gate.stats,bag:{...gate.bag}})
      x.at(base,id)
      assert(!W.visiblePiece(visible,x.f)&&matches(x.session,c.when))
      assert(apply(x.session,c.apply))
      assert(W.visiblePiece(visible,x.f))
      x.at(base,exit.map.id)
      x.at(base,id)
      assert.equal(entry(x.session,d),c.next)
      assert(d.nodes.start.choices.every(a=>!a.apply||preflight(x.session,a.apply)))
      assert.deepEqual(x.k,{})
      serviced++
    }
  }
  assert.equal(serviced,20)
  console.log('PASS ten service laterals, twenty operations, visible changes and return state, no new way through')
}
