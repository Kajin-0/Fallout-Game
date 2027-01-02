// Exercise the installed-script contracts without distributing any actor pages.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const engine=read('engine/modules.js')
const presenter=engine.slice(engine.indexOf('function forceDistance2274('),engine.indexOf('function failureRoll2274('))+
  engine.slice(engine.indexOf('const launcherSockets='),engine.indexOf('function flash18('))
const contact=engine.slice(engine.indexOf('  if(a.wind&&!a.contact&&a.t>=a.wind){'),
  engine.indexOf('  if(a.mode?.burst&&a.contact&&!a.result.fumble'))
const flight=.26*.68
const rows=fn=>Array.from({length:6},(_,i)=>fn(i))
const mark=[13,16,5,6,-2,3,80]
const strip={src:'launch',size:[128,128],flight:rows(i=>[[i,8,6,4,0,0,80]]),
  frames:[[],rows(i=>[mark,null,null,[i+3,-10]])]}
const explosion={src:'impact',size:[128,128],frames:Array.from({length:8},(_,i)=>[i,1,8,4,0,0,80])}
function bench(){
  const calls=[],loads=[]
  const ctx={save(){},restore(){},scale(){},translate(){},rotate(){},fillRect(){},moveTo(){},lineTo(){},
    arc(){},beginPath(){},fill(){},drawImage(im,key,y,w,h,x1,y1){calls.push([im.src,key,x1,y1])}}
  const world=vm.createContext({state:{combat:{}},armorSize:148,player:{x:800,y:400},reduced:false,
    ACTIVE_ZONE_ID:'road',heading:i=>i,flashPoint18:a=>[a.x,a.y],
    targetAimPoint:t=>[t.x,t.y-60],makeImpact:a=>{a.contact=true;a.result=a.pending},
    loadImage:async(name,src)=>{loads.push(src);return {src,naturalWidth:128,naturalHeight:128}},
    registry:{Vault:{'rocketLauncher/Launch':strip}},data:{endings:{},floors:{},impact:explosion},
    sheetCast:{sample:()=>({group:'Rocket',name:'Launch',cell:[0,12,18,103,105,-8,92],
      k:2,w:103,h:105,left:16,top:-184})},restoredCast:{active:()=>['SuperMutant/Rocket/Launch']}})
  const sounds=[],labels=[],noop=()=>{},mag={rounds:1}
  Object.assign(world,{Appearance:{clean:()=>""},HEX_DX:84,HEX_DY:32,goods:{rocketLauncher:{weapon:{aoe:3,min:35,max:100,range:40}}},
    activeNearest:(x,y)=>({x,y,near:[]}),getZoneHumanCombatants:()=>[],companionPresentHere:()=>null,allCompanions2274:()=>[world.state.companion].filter(Boolean),
    yardDog:{here:()=>null},foeAlive:()=>false,weaponState:()=>mag,weaponSfx2274:()=>({fire:'launch'}),
    audio:{play:k=>sounds.push(k)},traceChannel:()=>null,mapperSession:{sides:{legal:()=>true}},
    renderSlot:noop,renderVitals:noop,update:noop,engageTarget:noop,witnessImpact:noop,
    spawnFloat16:(t,text)=>labels.push(text),roadImpact:{flash:noop,settle:noop},syncNpcVisual:noop,
    toward:(x,y)=>(Math.round(Math.atan2(y*2.31,x)*3/Math.PI)+7)%6,freeGround:()=>true,
    hasTrait21:()=>false,combatSettings2274:()=>({damage:100}),noteWound2274:noop,landStrays2274:noop,recordKill2274:noop,playerKillConsequences:noop,localRange:(a,b)=>Math.hypot((b.x-a.x)/84,(b.y-a.y)/64),
    applyAmmoAndTraitsDamage21:()=>55,playerSkin:()=>'Vault'})
  world.state.hp=200
  world.state.combat.active=true
  world.window=world
  vm.runInContext(read('tools/fidelity/player.js')+'\nwindow.actorTakes=registeredTakes(registry)',world)
  vm.runInContext(read('tools/coverage/field.js')+'\nwindow.fieldMotion=fieldClips(data)',world)
  vm.runInContext(presenter+'\nwindow.step=function(a){const c=state.combat;'+contact+'}',world)
  const fx=world.rocketFlights
  const draw=()=>{
    const list=[]
    fx.enqueue(list,ctx)
    calls.length=0
    for(const item of list)item.draw()
    return calls.slice()
  }
  return {world,fx,draw,loads,ctx,sounds,labels,mag}
}

for(const [dir,label] of ['NE','E','SE','SW','W','NW'].entries()){
  test(label+' actual contact gate and frozen six-heading missile for 109 and player',async()=>{
    const {world:w,fx,draw}=bench()
    await w.fieldMotion.prepare()
    for(const mine of [false,true]){
      const attacker={x:217,y:441,skin:'SuperMutant',dir}
      w.player.dir=dir
      const a={kind:mine?'pistol':'npcShoot',attacker,weapon:'rocketLauncher',mode:{weapon:'rocketLauncher'},
        target:{x:200,y:490},pending:{hit:true},wind:mine?.355:.32,t:.31,x:744,y:330}
      w.step(a);assert.deepEqual(draw(),[])
      a.t=a.wind;w.step(a);w.step(a)
      const [dx,dy]=[[50.5,-150.5],[52.5,-126.5],[4,-113.5],[-49.5,-124],[-52.5,-145.5],[-5.5,-159]][dir]
      const x=mine?a.x:217+dx,y=mine?a.y:441+dy
      assert.deepEqual(draw(),[['launch',dir,x,y]])
      a.target.x+=70;attacker.x-=80;w.state.combat.action=null
      fx.tick(flight/2)
      const tx=mine?200:800,ty=mine?430:400-148*.56
      assert.deepEqual(draw(),[['launch',dir,(x+tx)/2,(y+ty)/2]])
      fx.tick(flight/2)
      for(let k=0;k<8;k++){
        assert.deepEqual(draw(),[['impact',k,tx,mine?474:384]])
        fx.tick(.048)
      }
      assert.deepEqual(draw(),[])
    }
  })
}
test('native signed pins, NPC vs NPC, companion socket and unsupported skin fallback',async()=>{
  const {world:w,fx,draw}=bench()
  await w.fieldMotion.prepare()
  for(const skin of ['FieldJacket','FieldMetal','FieldLeather','FieldCombat','MutantLeather','Vault','Unknown']){
    for(let dir=0;dir<6;dir++){
      const t={skin,x:90,y:230,dir},a=w.rocketAim(t,{x:391,y:286})
      assert.ok(Math.abs(a.sx-90)<120&&a.sy<230)
      if(skin==='FieldCombat'&&dir===1)assert.deepEqual([a.sx,a.sy],[144,137])
      if(skin==='Vault')assert.ok(a.sx>90)
      w.step({attacker:t,mark:{x:391,y:286},kind:'npcShoot',weapon:'rocketLauncher',pending:{hit:true},wind:.32,t:.36})
      assert.equal(draw()[0][1],dir)
      fx.tick(flight)
      assert.deepEqual(draw(),[['impact',0,391,270]])
      fx.tick(1)
    }
  }
})
test('wall collision wins over aim, whiffs do not detonate, cancellations and failed rolls stay dark',async()=>{
  const {world:w,fx,draw}=bench()
  await w.fieldMotion.prepare()
  const aim=w.rocketAim({dir:1,x:0,y:48},w.player)
  for(const roll of [undefined,{fumble:'jam'},{fumble:'drop'},{fumble:'slip'},{blocked:true}]){
    fx.release(aim,roll)
    assert.deepEqual(draw(),[])
  }
  const wall={x:145,y:130}
  fx.release(aim,{blocked:true},wall)
  wall.x+=50
  fx.tick(flight+.112)
  assert.deepEqual(draw(),[['impact',2,145,53]])
  fx.tick(1)
  fx.release(aim,{hit:false})
  assert.equal(draw().length,1)
  fx.tick(flight)
  assert.equal(fx.active,false)
})
test('cold and warm loads, repeated paints, skipped intervals, reduced mode, scene and queue bounds',async()=>{
  const {world:w,fx,draw,loads}=bench()
  const aim=w.rocketAim({dir:2,x:30,y:160},w.player)
  fx.release(aim,{hit:true})
  assert.deepEqual(draw(),[]) // no image yet, geometric fallback
  await Promise.all([w.fieldMotion.prepare(),w.actorTakes.readyRocket(),w.fieldMotion.prepare()])
  assert.deepEqual(loads.sort(),['impact','launch'])
  const first=draw()
  fx.tick(0);assert.deepEqual(draw(),first)
  for(let i=0;i<20;i++)fx.release({...aim,tx:10+i*200},{hit:true})
  assert.equal(draw().length,16)
  w.reduced=true;fx.tick(.05)
  assert.equal(draw().length,16)
  fx.tick(.16);assert.deepEqual(draw(),[])
  w.reduced=false;w.ACTIVE_ZONE_ID='new'
  assert.deepEqual(draw(),[])
  fx.release(aim,{hit:true});w.state={};fx.tick(.01)
  assert.equal(fx.active,false)
  fx.release(aim,{hit:true});fx.tick(.8);assert.equal(fx.active,false)
})
test('grenade strip keeps independent .52 second clock, laser bypasses rocket release',async()=>{
  const {world:w,fx,ctx}=bench()
  await w.fieldMotion.prepare()
  const b={x:45,y:23,t:0,span:.52}
  w.fieldMotion.area(b)
  for(let k=0;k<8;k++){
    b.t=(k+.1)*.52/8
    assert.equal(w.fieldMotion.areaPlate(ctx,b),k)
  }
  b.t=.52;assert.equal(w.fieldMotion.areaPlate(ctx,b),-1)
  w.step({kind:'pistol',mode:{weapon:'laserRifle'},t:.5,wind:.33,pending:{hit:true}})
  assert.equal(fx.active,false)
})

test('direct companion fire and attacks on the companion share the arrival gate',async()=>{
  const {world:w,fx,draw}=bench()
  await w.fieldMotion.prepare()
  const shooter={dir:1,x:25,y:180,skin:'FieldCombat'},recipient={x:646,y:215,hp:90}
  Object.assign(w,{cp:shooter,e:shooter,cpTarget:recipient,target:recipient,wId:'rocketLauncher',
    choice:{part:"body"},partyVolley:null,ammoType:null,burst:false,isRanged:true,shotsUsed:1,cpBurst:false,recover:false,team:null,w:{ammo:[]},c:w.state.combat,
    Rules:{npcAttack:()=>({hit:true,damage:50})}})
  const next=engine.slice(engine.indexOf('function nextAction('),engine.indexOf('function endTurn('))
  vm.runInContext(next,w)
  for(const [start,end] of [['const res=Rules.npcAttack(cp,','if(!res.hit||res.damage<target.hp'],
    ['const cpShots=cpBurst?','landStrays2274(shot,e,res)']]){
    const from=engine.indexOf(start)
    assert.ok(from>0&&engine.indexOf(end,from)>from)
    const volley=engine.slice(from,engine.indexOf(end,from))
    w.state.companion=start.includes('cp,')?shooter:recipient
    recipient.hp=90
    vm.runInContext('(function(){'+volley+'})()',w)
    assert.deepEqual(draw(),[['launch',1,79,87]])
    fx.tick(flight)
    assert.deepEqual(draw(),[['impact',0,646,199]])
    w.rocketTick(w.c,.17)
    assert.equal(recipient.hp,90)
    w.rocketTick(w.c,.01)
    assert.equal(recipient.hp,40)
    fx.clear()
  }
})

const cell=(q,r)=>({x:84*q+42*r,y:32*r,near:[]})
const ring=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]]
test('37 hex footprint, complete outer ring excluded, closed doors, duplicate primaries and backwash',()=>{
  const {world:w}=bench()
  const o=cell(0,0),direct={...o},source=cell(2,0)
  assert.match(read('data/items.js'),/rocketLauncher: weapon\(.*aoe:3/)
  let n=0
  for(let r=-4;r<=4;r++)for(let q=-4;q<=4;q++){
    const t=cell(q,r)
    const expected=(Math.abs(r)+Math.abs(q)+Math.abs(q+r))/2
    assert.equal(w.rocketHex(o,t),expected)
    const victims=w.rocketVictims(o,direct,source,[direct,direct,t,t])
    assert.equal(victims.length,expected<=3?2:1)
    if(victims.includes(t))n++
    w.traceChannel=(a,b,k)=>b===t&&k==='damage'
    assert.deepEqual(Array.from(w.rocketVictims(o,direct,source,[direct,t])),[direct])
    w.traceChannel=()=>null
  }
  assert.equal(n,37)
  const close=ring.map(pair=>cell(...pair))
  const all=w.rocketVictims(o,direct,source,[cell(3,0),...close,source,direct])
  assert.equal(all.length,8)
  for(const t of [...close,direct,source])assert.ok(all.includes(t))
})
for(const hz of [60,30,15,4]){
  test(hz+' Hz, no early HP, floats, sound, deaths or push, even without rendering',()=>{
    const {world:w,fx,sounds,labels,mag}=bench()
    const c=w.state.combat,dt=1/hz
    const o=cell(0,0),edge=cell(3,0),outside=cell(4,0)
    const near={...cell(-2,0),isNpc:true,hp:14}
    const t={...o,isNpc:true,hp:200},survivor={...edge,hp:150},safe={...outside,hp:40}
    edge.near=[outside]
    Object.assign(w.player,cell(-6,0))
    w.activeNearest=(x,y)=>[edge,outside,o].find(p=>p.x===x&&p.y===y)||{x,y,near:[]}
    w.getZoneHumanCombatants=()=>[near,near,survivor,safe,t]
    let xp=0
    w.playerKillConsequences=()=>{xp++}
    w.reduced=hz===15
    const a={kind:'pistol',mode:{weapon:'rocketLauncher',shots:1},pending:{hit:true,damage:70},
      wind:.355,t:.36,target:t,span:.9,x:20,y:30}
    c.action=a
    w.step(a);w.step(a)
    assert.equal(mag.rounds,0)
    assert.deepEqual(sounds,['launch'])
    fx.clear()
    for(let tick=0;tick<Math.ceil(flight*hz);tick++){
      assert.deepEqual([t.hp,near.hp,survivor.hp,safe.hp],[200,14,150,40])
      assert.equal(labels.length,0)
      assert.equal(a.arrived,undefined)
      assert.equal(xp,0)
      w.rocketTick(c,0)
      w.rocketTick(c,dt)
    }
    assert.equal(a.arrived,true)
    w.rocketTick(c,1)
    assert.deepEqual([t.hp,near.hp,survivor.hp,safe.hp],[130,0,95,40])
    assert.equal(sounds.filter(x=>x==='explosion').length,1)
    assert.equal(xp,1)
    assert.equal(near.dead,true)
    assert.equal(survivor.x,outside.x)
    assert.equal(labels.filter(x=>x==='KNOCKBACK!').length,1)
  })
}
test('clean miss flies beyond intended hex, walls stop splash on incoming side, zone change cancels',()=>{
  const {world:w,fx}=bench()
  const cells=Array.from({length:12},(_,q)=>cell(q,0))
  w.activeNearest=(x,y)=>cells[Math.round(x/84)]
  const [src,,,target,,other]=cells
  const miss=w.rocketEnd(src,target,{hit:false},null,[target,other])
  assert.equal(miss.cell,other)
  assert.equal(miss.accidental,other)
  const wall={x:140,y:0}
  w.traceChannel=(a,b)=>b.x>=140?wall:null
  const blocked=w.rocketEnd(src,target,{hit:false},wall,[])
  assert.equal(blocked.cell,cells[1])
  assert.equal(w.rocketVictims(blocked.cell,null,src,[target]).length,0)
  w.traceChannel=()=>null
  target.hp=80
  w.rocketFire({},src,target,{hit:true,damage:60},'rocketAP')
  w.ACTIVE_ZONE_ID='indoors';fx.tick(.4);w.rocketTick(w.state.combat,.4)
  assert.equal(target.hp,80)
  assert.equal(fx.active,false)
})

test('both shooter routes respect the loaded round and typed explosive armor on secondary hits',()=>{
  const {world:w}=bench()
  const core=read('engine/core.js'),ammo=read('data/items.js')
  // Read the actual runtime record independently of constructor layout.
  const items=vm.runInNewContext(ammo+'\nwindow.SERVANTS_ITEMS',{window:{}})
  const mods={}
  for(const id of ['rocketExplosive','rocketAP']){
    mods[id]={drMod:items[id].modifiers.drMod}
  }
  assert.deepEqual([mods.rocketExplosive.drMod,mods.rocketAP.drMod],[-25,-50])
  w.AMMO21=mods
  vm.runInContext(core.slice(core.indexOf('function defenseForType2274('),core.indexOf('function formatClock21(')),w)
  vm.runInContext(engine.slice(engine.indexOf('  function normalDamage('),engine.indexOf('  function counter('))+
    ';window.Rules={normalDamage};Math.random=()=>0',w)
  const armored={isNpc:true,dt:30,dr:90,resist:{explosive:[5,60]}}
  for(const source of [w.player,{isNpc:true}]){
    const mode={id:'pistol',energy:'explode'}
    for(const [ammoType,expected] of [['rocketExplosive',20],['rocketAP',27]]){
      assert.equal(w.rocketDamage(source,armored,ammoType,{...mode,ammoType}),expected)
    }
  }
})
test('ordinary lethal, threshold and trait, immunity to repeated ticks, no displaced corpse',()=>{
  for(const [damage,trait,expected] of [[44,false,0],[45,false,1],[25,true,1]]){
    const {world:w,labels}=bench()
    const t={...cell(1,1),hp:20,isNpc:true},c=w.state.combat
    let clips=0,awards=0
    w.fieldMotion.fragment=()=>clips++
    w.playerKillConsequences=()=>awards++
    w.hasTrait21=()=>trait
    w.rocketFire({x:0,y:0},w.player,t,{hit:true,damage})
    w.rocketTick(c,.17)
    assert.equal(t.hp,20)
    w.rocketTick(c,.01)
    w.rocketTick(c,.8)
    assert.equal(clips,expected)
    assert.equal(t.dead,true)
    assert.equal(awards,1)
    assert.ok(!labels.includes('KNOCKBACK!'))
  }
})
test('six outward pushes stop at walls, occupants or exits',()=>{
  const {world:w}=bench()
  for(const [q,r] of ring)for(const gate of ['move','occupied','exit']){
    const a=cell(q,r),b=cell(2*q,2*r),d=cell(3*q,3*r)
    a.near=[b];b.near=[a,d]
    const t={x:a.x,y:a.y,cell:a}
    w.traceChannel=(_,p,k)=>p===d&&k===gate
    w.freeGround=p=>p!==d||gate!=='occupied'
    w.isPointOnExit2274=p=>p===d&&gate==='exit'
    w.rocketPush(t,cell(0,0),90,{arrived:true,t:.45,span:.88})
    assert.equal(t.cell,b)
  }
})
