import assert from 'node:assert/strict'
import {field} from './field.mjs'
import {special,targetSkills} from './content.mjs'
import {clerk} from './charter_driver.mjs'
import {preflight} from './ledger.mjs'
import {talents} from './frontier/charter/talents.mjs'
import {work,workId} from './frontier/charter/handwork.mjs'
import {destination} from './zone.mjs'
import * as X from './project.mjs'
import * as W from './world.mjs'

// Drive the real field dispatch at both sides of each threshold. Browser
// tests cover the cursor and actual reach animation separately.
export function auditHands(root,reg){
  assert.equal(talents.length,70)
  assert.equal(work.length,90)
  assert.deepEqual(new Set(talents.map(t=>t[1])),new Set(special))
  const rows=[...work,...talents]
  const terms=new Set(),plots=new Set(),scenes=new Map()
  let low=0
  for(const [key,gate,level,title,hint,full,short,result,minutes,reward] of rows){
    const skill=targetSkills.includes(gate)
    const [map,id]=key.split('/'),m=X.page(root,map)
    if(!scenes.has(map))scenes.set(map,W.compile(X.unlocked(m),reg))
    const scene=scenes.get(map),spot=scene.ids.get(id),name='part-'+id
    assert.equal(spot.o.label,title)
    assert(W.approach(scene,destination(spot)),key)
    assert.equal(short==null,gate==='intelligence')
    for(const term of [hint,full,short,result].filter(Boolean)){
      assert(!terms.has(term),'Repeated text '+term)
      terms.add(term)
    }
    assert(!plots.has(key));plots.add(key)
    for(const iq of gate==='intelligence'?[6]:[1,6]){
      const x=clerk(root,{hp:41,maxHP:55,stats:{intelligence:iq},skills:{}})
      x.at(m.site,map)
      const {session,s,v}=x
      const o=structuredClone(spot.o),item={subject:id,examine:o.examine}
      let near=false,menu,said=''
      session.zone={zoneProps:{[name]:item},mapper:{scene:{ids:new Map([[id,{o}]])},closeTo:()=>near}}
      session.area={}
      Object.assign(session.api,{show:(where,what,text,options)=>{menu={what,text,options}},warn:text=>said=text,hide:()=>menu=null})
      const f=field(session),scores=skill?s.skills:s.stats,tryIt=()=>skill?f.useSkill(gate,name):f.use(name,item)
      const start=s.clockMin,points=s.xpEarned
      scores[gate]=level-1
      if(skill){
        f.use(name,item)
        assert.equal(said,hint,key)
        tryIt();assert.equal(said,'No clear reach.')
        near=true
        f.useSkill(gate==='traps'?'science':'traps',name)
        assert.match(said,/won’t help/)
      }
      tryIt()
      assert(!menu,key)
      assert.equal(said,hint,key)
      assert.equal(s.clockMin,start)
      scores[gate]=level
      tryIt()
      assert.equal(menu.what,title)
      assert.equal(menu.options.length,2,key)
      assert(menu.options[0][0].startsWith(iq===1?short:full))
      menu.options[1][1]()
      assert(!v.rewards[workId(key)])
      tryIt()
      menu.options[0][1]()
      assert.equal(menu.text,result)
      assert.equal(item.examine,result)
      assert.equal(s.clockMin,start+minutes,key)
      assert.equal(s.hp,41+(reward?.heal||0))
      assert.deepEqual(s.bag,reward?.bag||{})
      assert.equal(s.xpEarned,points+4)
      assert.equal(v.rewards[workId(key)],true)
      assert.equal(Object.keys(v.tokens).length,0)
      assert.equal(spot.o.examine,hint,'Changed source')
      const d=root.dialogues[workId(key)]
      assert.equal(preflight(session,d.nodes.start.choices[0].apply),'Already settled.')
      Object.assign(o,structuredClone(spot.o))
      session.entered()
      assert.equal(o.examine,result)
      f.use(name,item)
      assert.equal(menu.options.length,1)
      assert.equal(menu.text,result)
      assert.equal(s.clockMin,start+minutes)
      if(iq===1)low++
    }
  }
  assert(low>=100)
  console.log('PASS',plots.size,'field checks across',scenes.size,'maps,',low,'IN 1 replies, failures, refusal, approach, rewards and returns')
}
