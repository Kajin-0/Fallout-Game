import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {validFuses,validTreatmentTimers} from './saves.mjs'
import {field} from './field.mjs'
import {burialSite} from './zone.mjs'
import {neighbors} from './social.mjs'
const read=k=>readFileSync(new URL('../engine/'+k+'.js',import.meta.url),'utf8')
const [c,m]=['core','modules'].map(read)
function cut(s,a,b){
  const i=s.indexOf('function '+a+'('),j=s.indexOf('function '+b+'(',i+1)
  assert(i>=0&&j>i,a)
  return s.slice(i,j)
}
const script=new vm.Script([
  cut(c,'die16','baseStrength2274'),cut(c,'percentRoll2274','skillCritical2274'),
  cut(c,'gameTicks2274','advanceTicks2274'),cut(c,'crippledMap2274','moveStepCost2274'),
  cut(c,'migrateTreatments2274','patient2274'),cut(m,'stealFacingMod22','pick22'),
  cut(m,'fuseDelay2274','manageFuse2274'),cut(m,'checkTrapTrigger2274','drawTraps2274')
].join('\n'))
function run(){
  const actors={},hits=[],player={x:0,y:0},state={clockMin:600,hp:40,traps:[],perks:[],party:[],steal:80}
  const g=vm.createContext({state,actors,hits,player,ACTIVE_ZONE_ID:'here',SERVANTS_SIZES:{caps:0,tool:1,rifle:4},goods:{},
    hasPerk2274:k=>state.perks.includes(k),allCompanions2274:()=>state.party,skillVal16:()=>state.steal,skillCritical2274:()=>5,
    toward:()=>0,withinReach:t=>!t.blocked,combatId2274:t=>t===player?'@player':t.key,combatActor2274:k=>k==='@player'?player:actors[k],
    detonateTrapAt2274:t=>{hits.push([t.fuseId,t.zoneId,t.carrier,t.x,t.y,!!t.remote]);t.armed=false;return true},
    inBattle:()=>false,localRange:(a,b)=>a.x===b.x?0:1,update(){},warn(){},advanceClock21:n=>state.clockMin+=n,
    isMechanicalTarget2274:t=>t.robot,skillRoll16:(_skill,_mod,rng,t,o)=>({ok:rng()*100<(30+o.tool)})})
  g.window=g
  script.runInContext(g)
  return g
}
const tape=(...values)=>()=>{assert(values.length,'unexpected draw');return (values.shift()-.5)/100}
test('P12.01 transfer, ordinary unnoticed miss, detection, both critical branches and eligibility',()=>{
  const g=run(),t={id:'A',hp:10,zoneId:'here',dir:3,skills:{steal:25}}
  const roll=(...r)=>g.pocketRoll2274(t,'rifle',2,tape(...r))
  let a=roll(37,69)
  assert.deepEqual([a.mod,a.attempt.chance,a.detection.chance,a.attempt.ok,a.transfer],[-43,37,68,true,true])
  a=roll(38,69)
  assert(!a.attempt.ok&&a.transfer)
  assert(roll(1,68).caught)
  t.dir=0;t.prone=true
  assert.equal(roll(50,90).mod,2)
  g.state.perks.push('pickpocket');t.dir=3
  a=roll(95,40);assert.equal(a.mod,18);assert.equal(a.attempt.chance,95)
  g.state.clockMin=1440
  assert(roll(1,1).transfer)
  g.state.steal=0
  assert(roll(99,1).caught)
  g.state.party=[t];assert(roll().ally&&roll().transfer)
  assert(g.canPickPocket2274(t))
  for(const k of ['dead','hostile','blocked','isRat','isDog','isWild'])assert(!g.canPickPocket2274({...t,[k]:true}))
})
test('P12.02 clean session progression, ceiling, detected and empty',()=>{
  const g=run(),xp=g.pocketReward2274
  assert.deepEqual([0,1,2,3].map(i=>xp(i,false,115)),[0,10,30,60])
  assert.equal(xp(3,false,278),22);assert.equal(xp(3,true,120),0);assert.equal(xp(1,false,300),0)
})
function harness(objects,rolls=[]){
  const state={clockMin:620,bag:{regular:1,enhanced:1,electronic:1},hp:40,profile:{strength:10},xp:0}
  const area={disarmed:{},unlocked:{},containers:{}},visit={tokens:{},flags:{},rewards:{},deaths:{},standing:{},journal:{}}
  const ids=new Map(objects.map(o=>[o.id,{o,x:42,y:32}]))
  const zone={zoneProps:Object.fromEntries(objects.map(o=>[o.id,{subject:o.id}])),mapper:{scene:{ids},closeTo:()=>!state.far}}
  const messages=[],draws=[]
  const api={state,note:v=>messages.push(v),warn:v=>messages.push(v),time:n=>state.clockMin+=n,battle:()=>false,
    skillRoll:(id,mod,rng,where,opts={})=>{
      assert(rolls.length,'unexpected skill roll')
      draws.push([id,mod,where.x,opts.tool])
      const r=rolls.shift();return {ok:r>0,critical:r===-1}
    },skill:()=>30,hasPerk:()=>false,hurt:n=>state.hp-=n,xp:n=>state.xp+=n,door:(id,v)=>ids.get(id).o.door.open=v,
    storage(){},show:(h,n,t,opts)=>api.options=opts,hide(){},item:id=>id}
  const session={root:{tokens:{},dialogues:{},quests:{}},map:{actors:[]},api,zone,area,visit}
  return {state,area,api,visit,draws,messages,...field(session)}
}
test('P12.03 and .08 matching key, script-only lock, electronic class, selected kit, jam and midnight',()=>{
  const gate={id:'gate',label:'gate',door:{locked:true,open:false},lock:{key:'permit'}},
    box={id:'box',label:'box',lock:{level:45},container:true},electric={id:'circuit',label:'reader',lock:{level:40,electronic:true},container:true}
  const g=harness([gate,box,electric],[0,-1,1,1])
  g.visit.tokens.wrong=1
  g.use('gate',{subject:'gate'});g.useSkill('bash','gate');g.useSkill('lockpick','gate')
  assert(gate.door.locked)
  g.visit.tokens.permit=1;g.use('gate',{subject:'gate'})
  assert(!gate.door.locked&&gate.door.open)
  const basic={id:'regular',lockBonus:20},better={id:'enhanced',lockBonus:40}
  g.useSkill('lockpick','circuit',basic);assert(!g.area.unlocked.circuit)
  g.state.far=true;g.useSkill('lockpick','box',basic)
  g.state.far=false;g.state.bag.regular=0;g.useSkill('lockpick','box',basic);assert.equal(g.draws.length,0)
  g.state.bag.regular=1;g.useSkill('lockpick','box',basic);assert(!g.area.jammed)
  g.useSkill('lockpick','box',basic);assert.equal(g.area.jammed.box,1440)
  g.state.clockMin=1439;g.useSkill('lockpick','box',better);assert.equal(g.draws.length,2)
  g.state.clockMin=1440;g.useSkill('lockpick','box',better);g.useSkill('lockpick','box',basic)
  g.useSkill('lockpick','circuit',{id:'electronic',elecLockBonus:55})
  assert(g.area.unlocked.box&&g.area.unlocked.circuit)
  assert.deepEqual(g.draws.map(x=>x[3]),[20,20,40,55]);assert.equal(g.state.xp,50)
  assert.equal(g.state.bag.enhanced,1)
})
test('P12.04 hidden trap, missed search, known catch, ordinary failure, disarm and activation once',()=>{
  const o={id:'chest',label:'chest',trap:{level:25,damage:6},container:true}
  const g=harness([o],[0,1,0,1])
  g.useSkill('traps','chest');assert(!g.area.discovered.chest&&g.state.hp===40)
  g.use('chest',{subject:'chest'});assert(g.area.discovered.chest&&g.api.options)
  g.useSkill('traps','chest');assert(!g.area.disarmed.chest)
  g.useSkill('traps','chest');assert(g.area.disarmed.chest)
  g.use('chest',{subject:'chest'});assert.equal(g.state.xp,25)
  const h=harness([o],[0])
  h.use('chest',{subject:'chest'});h.use('chest',{subject:'chest'})
  assert.equal(h.state.hp,34);assert(h.area.disarmed.chest)
  const k=harness([o],[1,-1])
  k.useSkill('traps','chest');assert.equal(k.state.hp,34)
  const w=run()
  w.state.traps=[{id:'mine',x:0,y:0,zoneId:'here',armed:true,playerPlanted:true,triggerPlayer:true}]
  w.state.perks.push('lightStep');vm.runInContext('Math.random=()=>.49',w)
  w.spawnFloat16=()=>{}
  assert(!w.checkTrapTrigger2274(w.player));assert(w.checkTrapTrigger2274({hp:10,x:0,y:0}))
})
test('P12.05 machine, dead console, authored alternative, robot and organic target',()=>{
  const device={id:'unit',label:'pump',action:{skill:'repair',apply:{set:{running:true}}}}
  const g=harness([device,{id:'terminal',label:'unpowered',action:{dead:true,skill:'science'}},
    {id:'story',label:'credential',action:{skill:'science',test:{skill:{science:60}},apply:{set:{script:true}}}}],[0,1])
  g.useSkill('science','terminal');g.useSkill('science','story')
  assert.equal(g.draws.length,0);assert(!g.visit.flags.script)
  g.useSkill('repair','unit');g.useSkill('repair','unit');g.useSkill('repair','unit')
  assert.equal(g.state.clockMin,622);assert(g.visit.flags.running);assert.equal(g.draws.length,2)
  const w=run(),r={robot:true,hp:10,maxHP:20,crippled:{leftLeg:true},slow:true}
  w.repairPatient2274({...r,robot:false},40,tape())
  w.repairPatient2274({...r,dead:true},40,tape())
  w.repairPatient2274({...r,blocked:true},40,tape())
  assert.equal(w.state.clockMin,600)
  w.repairPatient2274(r,40,tape(45,50,100))
  assert.equal(r.hp,20);assert(!r.slow);assert.equal(w.state.clockMin,660)
  w.repairPatient2274(r,40,tape());assert.equal(w.state.clockMin,660)
})
test('P12.06 fuse duration, removal, ownership, off-map expiry and save authority',()=>{
  const w=run(),s=w.state
  for(const n of [0,5,15,181,200])assert.throws(()=>w.fuseDelay2274(n,{ok:true}))
  for(let n=10;n<=180;n+=10){
    assert.equal(w.fuseDelay2274(n,{ok:true}),10*n);assert.equal(w.fuseDelay2274(n,{ok:false}),5*n)
    assert.equal(w.fuseDelay2274(n,{ok:false,critical:true}),0)
  }
  for(const n of [200,400]){
    const tr={zoneId:'here',id:'dynamite',armed:true,playerPlanted:true,min:30,max:50,x:0,y:0,
      carrier:'@player',fuseId:w.schedule2274('fuse','@charge',n,{item:'dynamite'})}
    s.traps.push(tr)
  }
  const t=w.actors['here:A']={key:'here:A',hp:6,x:42,y:84,zoneId:'here'}
  assert(w.attachFuse2274(s.traps[0],t));assert(w.attachFuse2274(s.traps[1],null))
  assert(validTreatmentTimers(structuredClone(s)))
  assert(!validFuses({...s,traps:[s.traps[0],s.traps[0]]}))
  assert(!validFuses({...s,events2274:[]}))
  assert(!w.checkTrapTrigger2274(t))
  w.ACTIVE_ZONE_ID='away';Object.assign(t,{dead:true,hp:0,x:168})
  const a=s.events2274.shift();w.fireFuse2274(a,s);assert(validFuses(s));assert.equal(w.hits.length,0)
  w.ACTIVE_ZONE_ID='here';w.syncFuses2274();w.syncFuses2274()
  const b=s.events2274.shift();w.fireFuse2274(b,s);w.fireFuse2274(b,s)
  assert.deepEqual(w.hits,[[1,'here',null,168,84,true],[2,'here',null,0,0,false]])
})
test('P12.07 only a visible ally identifies a caught theft, noise raises an anonymous alarm',()=>{
  const list=['target','guard','sleeping','friend','outsider'].map((id,x)=>({id,x,y:0,faction:x===4?'other':'local',isNpc:true,hp:10,ko:x===2}))
  const api={player:{x:2},state:{clockMin:605},actor:id=>list.find(w=>w.id===id),distance:()=>2,karma(){}}
  const session={api,map:{watchIds:['guard'],actors:list},root:{},visit:{standing:{}},area:{},zone:{mapper:{
    trace:w=>w.id==='guard',scene:{at:t=>t}}}}
  assert(neighbors(session).stolen(list[0],false))
  const r=session.area.reports
  assert.equal(r.target.account.kind,'pocket');assert(r.guard.alarm&&!r.guard.account)
  assert.equal(r.friend.account.id,'target');assert(!r.sleeping&&!r.outsider)
  assert.equal(session.visit.standing.local,-1)
})
test('P12.08 excavation follows the current object class, independent of name fragments and map IDs',()=>{
  const p={label:'Unmarked grave',tags:['grave','cemetery']}
  const o={id:'ordinary',examine:'Loose soil.'}
  assert(burialSite({o,p}))
  assert(burialSite({o:{...o,id:'elsewhere',label:'Shallow grave'},p}))
  for(const label of ['Wet gravel','Cold hearth','Earth strap','Bronze plaque','Graveyard gate'])
    assert(!burialSite({o:{...o,label},p}))
  assert(!burialSite({o:{...o,label:'Shallow grave'},p:{tags:['soil']}}))
  assert(!burialSite({o:{id:'decoration'},p}))
  for(const k of ['action','container','door','lock','trap'])assert(!burialSite({o:{...o,[k]:{}},p}))
})
test('P12.03 ordinary jams expire independently while scripted failures persist',()=>{
  const dialogs=readFileSync(new URL('../data/dialogs.js',import.meta.url),'utf8')
  const record={jammed:{}},g=vm.createContext({state:{clockMin:1439},st:()=>record})
  vm.runInContext(cut(dialogs,'jam','burn'),g)
  g.jam('script');g.jamLock('east')
  assert(g.lockJammed('east'))
  g.state.clockMin=1440;g.jamLock('west')
  assert(!g.lockJammed('east'));assert(g.lockJammed('west'))
  assert(g.isJammed('script'));assert(!('eastReset' in record))
  g.state.clockMin=2880
  assert(!g.lockJammed('west'));assert(g.isJammed('script'))
  record.jammed.legacy=true
  assert(g.lockJammed('legacy'));assert.equal(record.legacyReset,4320)
})
