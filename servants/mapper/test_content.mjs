import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {initialState} from './session.mjs'
import {matches,entry,apply,openGoals} from './ledger.mjs'
import * as W from './world.mjs'
import * as X from './project.mjs'
const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json','utf8')))
const r=X.create('test','Work',W.blank(reg)),m=X.page(r)
const pass=label=>console.log('PASS',label)
const job={id:'light',state:'done',ending:'on'}
m.actors=[{name:'Mechanic',id:'mechanic',dialogue:'shed',ai:'merchant',skin:'Leather',
  x:663,y:480,stats:{strength:7},skills:{repair:52},shop:{caps:50,barter:20,bag:{ammo:4}}}]
r.tokens={lamp:'Spare bulb'}
r.quests={light:{title:'Light',summary:'Replace the bulb.',goals:[{text:'Find the bulb.',done:{tokens:{lamp:1}}}],endings:{on:'Light.'}}}
r.dialogues={shed:{opening:[{node:'seen',when:{tokens:{lamp:1}}}],nodes:{
  start:{text:'Hello.',choices:[{label:'Buy.',trade:true}]},
  seen:{text:'Fits.',choices:[{label:'Replace.',apply:{quest:job,xp:12}}]}}}}
const session={root:r,visit:initialState(r),api:{
  item:id=>id,skill:id=>id==='repair'?40:0,stat:id=>id==='strength'?5:0,state:{caps:8,bag:{ammo:4},hands:[null,null],xp:0},
  warn:msg=>messages.push(msg),note:msg=>messages.push(msg),xp:n=>{session.api.state.xp+=n}
}}
const {visit:v,api:{state}}=session,messages=[]
assert.equal(X.decode(X.encode(r,reg),reg).maps[0].actors[0].stats.strength,7)
for(const tone of ['good','neutral','bad']){
  const project=structuredClone(r)
  project.dialogues.shed.nodes.start.choices[0].tone=tone
  assert.equal(X.decode(X.encode(project,reg),reg).dialogues.shed.nodes.start.choices[0].tone,tone)
}
assert(matches(session,{quests:{light:'new'},not:{dead:'mechanic'},skills:{repair:40},flags:{},stats:{strength:4}}))
assert(!matches(session,{skills:{repair:41}}))
assert.equal(entry(session,r.dialogues.shed),'start')
assert(apply(session,{tokens:{lamp:1},once:'drawer'}))
assert(!apply(session,{tokens:{lamp:1},once:'drawer'}))
assert.equal(entry(session,r.dialogues.shed),'seen')
assert(openGoals(session,'light')[0].done)
pass('Job and item routing independent of discovery order')
const proof=()=>JSON.stringify([v,state])
for(const e of [{caps:-10},{tokens:{lamp:-2}},{bag:{shot:-1}},{bag:{ammo:-5}}]){
  const before=proof()
  assert(!apply(session,{quest:job,xp:12,once:'buy',set:{paid:true},...e}))
  assert.equal(proof(),before)
}
assert(apply(session,{quest:{id:'light',state:'open'},bag:{ammo:-2}}))
assert(!apply(session,{quest:{id:'light',state:'open'},bag:{ammo:-2}}))
const deal={caps:-5,tokens:{lamp:-1},quest:job,xp:12,standing:{yard:2},set:{paid:true}}
assert(apply(session,deal));assert(!apply(session,deal))
assert.equal(state.caps,3);assert.equal(state.xp,12);assert.equal(state.bag.ammo,2)
assert(matches(session,{any:[{dead:'mechanic'},{endings:{light:'on'}}],flags:{paid:true},standing:{yard:2}}))
assert(!apply(session,{quest:{id:'light',state:'failed'}}))
pass('Atomic transactions, sufficient stock, exclusive outcomes and one-time rewards')
for(const corrupt of [
  x=>x.maps[0].actors[0].stats.strength=11,
  x=>x.maps[0].actors[0].dialogue='missing',
  x=>x.maps[0].actors[0].shop.bag.ammo=-1,
  x=>x.quests.light.goals[0].done={dead:'missing'},
  x=>x.dialogues.shed.nodes.start.text='<script>',
  x=>x.dialogues.shed.nodes.start.choices[0].tone='secret roll',
  x=>x.dialogues.shed.nodes.start.choices=[{label:'Gone',next:'missing'}],
  x=>x.dialogues.shed.nodes.start.choices=[{label:'Repeat',apply:{caps:1}}],
  x=>x.dialogues.shed.nodes.start.choices=[{label:'Flag',apply:{code:'invalid'}}],
  x=>x.maps[0].triggers=[{id:'test',cell:[1,2],when:{invalid:true}}],
  x=>x.maps[0].objects=[{id:'lever',proto:'switchboard',x:200,y:250,action:{target:'missing'}}],
  x=>x.maps[0].objects=[{id:'box',proto:'toolchest',x:200,y:250,action:{skill:'sneak'}}],
  x=>x.maps[0].objects=[{id:'box',proto:'toolchest',x:200,y:250,container:true,action:{skill:'repair'}}],
  x=>x.maps[0].objects=[{id:'box',proto:'toolchest',x:200,y:250,trap:{damage:4}}]
]){
  const copy=structuredClone(r);corrupt(copy);assert.throws(()=>X.validate(copy,reg))
}
pass('Bad references, markup, arbitrary verbs, unbounded reward, invalid numbers and unknown tests rejected')
