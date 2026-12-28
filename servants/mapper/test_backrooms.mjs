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
