// Run the actual combat tick and registration selectors with synthetic cells.
// No distribution of private game images or a staged map is required.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {selectPose} from './sheets.mjs'

const src=readFileSync(new URL('../engine/modules.js',import.meta.url),'utf8')
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)))
const code=[
  cut('function toward(dx,dy)','const shiftShadows'),
  cut('function impactReactions()', '// FX02. The action'),
  cut('function rocketCell(', 'function rocketEnd('),
  cut('function forceDistance2274(', 'function failureRoll2274('),
  cut('function rocketPush(', 'function rocketDeath('),
  cut('function battleTick(', '// === Build 37 Module 9')
].join('\n')
const names=['NE','E','SE','SW','W','NW']
const dirs=[[42,-32],[84,0],[42,32],[-42,32],[-84,0],[-42,-32]]
const cells=(d,n=10)=>Array.from({length:n+1},(_,i)=>({x:i*dirs[d][0],y:i*dirs[d][1],near:[]}))
function setup(d=1){
  const grid=cells(d)
  grid.forEach((p,i)=>{if(i<grid.length-1)p.near.push(grid[i+1])})
  const noop=()=>{},player={...grid[0],dir:d,cell:grid[0]},start=grid[1]
  const npc={...start,cell:start,skin:'Combat',dir:(d+3)%6,isNpc:true,hp:75}
  const action={kind:'wait',t:0,span:.2},c={action,foe:{hp:20},active:true,turn:'player',ap:4,bursts:[]}
  const body=Object.fromEntries(Object.entries({Back:10,Forward:6,RiseBack:17,RiseChest:11})
    .map(([name,n])=>['body/'+name,Array(n)]))
  let sync=0,control=0
  const w=vm.createContext({player,state:{combat:c,hp:100},humanFrames:{Vault:body,Combat:body},
    heading:i=>i,playerSkin:()=>'Vault',HEX_DX:84,HEX_DY:32,ACTIVE_ZONE_ID:'trial',
    reduced:false,partyVolley:null,rocketFlights:{tick:noop},rocketImpacts:new WeakMap(),rocketTick:noop,
    renderSlot:()=>control++,syncNpcVisual:()=>sync++,unarmed:()=>false,isSpearWeapon2274:()=>false,
    nextAction:(kind,span,extra)=>{c.action={kind,t:0,span,...extra}},adultRow31:()=>d,positionFoe:noop,
    traceChannel:()=>false,freeGround:()=>true,spawnFloat16:noop,
    activeNearest:(x,y)=>grid.reduce((p,q)=>Math.hypot(p.x-x,p.y-y)<Math.hypot(q.x-x,q.y-y)?p:q)})
  w.window=w
  vm.runInContext(code,w)
  return {w,m:w.impactMotion,player,npc,grid,action,c,control:()=>control,sync:()=>sync}
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
for(const [d,name] of names.entries()){
  test(name+' relative facing, first paint, path, automatic rise and control',()=>{
    for(const hz of [60,30,7])for(const hero of [true,false]){
      const {w,m,player,npc,grid,action,c,control,sync}=setup(d)
      const victim=hero?Object.assign(player,{...grid[1],cell:grid[1]}):npc
      const travel=(d%3===1?.8:.4)*3
      w.rocketPush(victim,grid[0],33,action)
      m.commit()
      assert.equal(victim.cell,grid[1])
      assert.equal(m.human(victim).pose,hero?'body/Forward:0':'body/Back:0')
      near(m.sample(victim).travel,travel)
      const end=travel+(hero?1.1:1.7)
      let i=0
      while(c.action&&i/hz<end+1){
        const last=victim.x
        w.battleTick(1/hz)
        i++
        if(i/hz<end-1e-6)assert.equal(c.action,action)
        assert.ok(Math.abs(last)<=Math.abs(victim.x)+1e-6)
        if(i/hz>=travel+1e-6)assert.equal(victim.cell,grid[4])
      }
      assert.ok(!m.busy()&&!c.action)
      assert.equal(i,Math.ceil(end*hz-1e-6))
      assert.equal(control(),1)
      assert.equal(c.ap,4)
      assert.equal(victim.prone,undefined)
      assert.equal(victim.x,grid[4].x)
      assert.equal(victim.y,grid[4].y)
      if(!hero)assert.ok(sync()>1)
    }
  })
}
test('simultaneous victims overlap, an earlier recovery does not release control',()=>{
  const {m,npc,player,action,w,c,grid}=setup()
  const ally=w.state.companion={...npc,dir:1,isNpc:false}
  m.begin(action,npc,player,grid[7])
  m.begin(action,ally,player,grid[2])
  m.commit()
  w.battleTick(.7)
  assert.equal(m.sample(ally).phase,'down')
  assert.equal(m.sample(npc).phase,'fall')
  w.battleTick(1.2)
  assert.equal(m.active(ally),false)
  assert.equal(m.sample(npc).phase,'down')
  w.battleTick(2.9)
  assert.equal(m.human(npc).pose,'body/RiseBack:0')
  assert.ok(c.action)
  w.battleTick(1.7)
  assert.equal(c.action,null)
})
test('doors, occupied hexes, reserved paths and exits stop before the obstacle',()=>{
  for(const stop of [2,4])for(const type of ['door','occupied','reserved','exit']){
    const {m,w,grid,npc,action,player}=setup()
    const hit=p=>p===grid[stop],reserved=new Set()
    if(type==='exit')w.isPointOnExit2274=hit
    if(type==='reserved')reserved.add(grid[stop])
    if(type==='door')w.traceChannel=(_,p,channel)=>channel==='move'&&hit(p)
    if(type==='occupied')w.freeGround=p=>!hit(p)
    w.rocketPush(npc,player,67,action,reserved)
    m.commit()
    near(m.sample(npc).travel,(stop-2)*.8)
    m.tick(15)
    assert.equal(npc.cell,grid[stop-1])
    assert.equal(reserved.has(grid[stop+1]),false)
    if(stop>2)assert.ok(reserved.has(grid[2]))
  }
})
test('normal flinch, multi-hex, immune, reduced and unsupported actors have no long upright glide',()=>{
  for(const flag of ['normal','multiHex','noKnockback','reduced','unsupported']){
    const {m,w,player,grid,npc,action}=setup()
    if(flag==='unsupported')npc.skin='Unknown'
    else if(flag==='reduced')w.reduced=true
    else npc[flag]=true
    w.rocketPush(npc,player,flag==='normal'?9:31,action)
    m.commit()
    assert.ok(!m.busy())
    assert.equal(npc.cell,['unsupported','reduced'].includes(flag)?grid[4]:grid[1])
  }
})
test('a second hit on a prone actor retains its side, real knockdown ends without auto stand',()=>{
  const {m,w,npc,action,player,grid,c}=setup()
  w.rocketPush(npc,player,13,action)
  npc.prone=true
  m.commit()
  assert.equal(npc.faceDown,false)
  w.battleTick(.8)
  assert.equal(m.sample(npc).key,8)
  w.battleTick(.2)
  assert.ok(npc.prone&&!c.action)
  assert.equal(m.recover(npc),false)
  near(m.riseTime(npc,0),1.7)
  m.begin(action,npc,grid[5],grid[1])
  m.commit()
  assert.equal(m.human(npc).pose,'body/Supine:0')
})
test('KO stays down through timer, wakes using its own recovery without extra AP',()=>{
  const {m,npc,action,player,c}=setup()
  npc.ko=2
  m.begin(action,npc,player,null)
  m.commit()
  m.tick(1)
  assert.ok(!m.busy()&&npc.ko===2)
  npc.ko=0
  assert.equal(m.recover(npc),true)
  assert.equal(m.sample(npc).name,'RiseBack')
  near(c.action.span,1.7)
  m.tick(1.7)
  assert.equal(c.ap,4)
})
test('no restart, pause, overshoot, interruption, terminal priority and scene reset',()=>{
  for(const stop of ['overshoot','new action','death','load','terminal','zone','reduced']){
    const {m,npc,action,grid,player,c,w}=setup()
    m.begin(action,npc,player,grid[5])
    m.commit()
    m.tick(.2)
    m.begin(action,npc,player,grid[2])
    m.tick(0)
    near(m.sample(npc).age,.2)
    if(stop==='load')w.state.combat={...c}
    if(stop==='zone')w.ACTIVE_ZONE_ID='other'
    if(stop==='death')npc.dead=true
    if(stop==='terminal')npc.terminalPose='Explode'
    if(stop==='new action')c.action={}
    if(stop==='reduced')w.reduced=true
    m.tick(stop==='overshoot'?20:.03)
    assert.ok(!m.busy())
    if(['load','zone','death','terminal'].includes(stop))assert.notEqual(npc.cell,grid[5])
    else assert.equal(npc.cell,grid[5])
  }
})
test('sheet fallback ends on the floor for lethal hits and releases shooter to idle',()=>{
  const {w,m,action,npc,player}=setup()
  npc.skin='SuperMutant'
  w.sheetCast={fallCounts:()=>({fall:10,rise:15})}
  npc.dead=true
  m.begin(action,npc,player,null,true)
  m.commit()
  assert.equal(m.sample(npc).end,1)
  m.tick(1)
  assert.ok(npc.dead&&!m.busy())
  const fired={attacker:player,kind:'npcShoot',weapon:'rocketLauncher',waitedForImpact:true}
  assert.equal(selectPose(player,fired,{Body:{clips:{}},Rocket:{clips:{}}},0,false)[1],'Idle')
})
