// Exercise the installed-script contracts without distributing any actor pages.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const engine=read('engine/modules.js')
const presenter=engine.slice(engine.indexOf('const launcherSockets='),engine.indexOf('function flash18('))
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
    registry:{Vault:{'rocketLauncher/Launch':strip}},data:{floors:{},impact:explosion},
    sheetCast:{sample:()=>({group:'Rocket',name:'Launch',cell:[0,12,18,103,105,-8,92],
      k:2,w:103,h:105,left:16,top:-184})},restoredCast:{active:()=>['SuperMutant/Rocket/Launch']}})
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
  return {world,fx,draw,loads,ctx}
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
        assert.deepEqual(draw(),[['impact',k,tx,Math.round(ty)]])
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
      assert.deepEqual(draw(),[['impact',0,391,226]])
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

test('direct companion fire and enemy replies use their actual participants, including recovery',async()=>{
  const {world:w,fx,draw}=bench()
  await w.fieldMotion.prepare()
  const shooter={dir:1,x:25,y:180,skin:'FieldCombat'},recipient={x:646,y:215}
  Object.assign(w,{cp:shooter,e:shooter,cpTarget:recipient,target:recipient,wId:'rocketLauncher',
    ammoType:null,isRanged:true,shotsUsed:1,recover:false,team:null,w:{},Rules:{npcAttack:()=>({hit:true})}})
  for(const prefix of ['const aim=wId===\'rocketLauncher\'&&!recover','const aim=wId===\'rocketLauncher\'?rocketAim(e,']){
    const from=engine.indexOf(prefix),end='if(aim)window.rocketFlights.release(aim,res);'
    assert.ok(from>=0)
    const volley=engine.slice(from,engine.indexOf(end,from)+end.length)
    vm.runInContext('{'+volley+'}',w)
    assert.deepEqual(draw(),[['launch',1,79,87]])
    fx.tick(flight)
    assert.deepEqual(draw(),[['impact',0,646,155]])
    fx.clear()
    if(prefix.includes('recover')){
      w.recover=true
      vm.runInContext('{'+volley+'}',w)
      assert.equal(fx.active,false)
    }
  }
})
