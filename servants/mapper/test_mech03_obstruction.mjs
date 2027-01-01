// Controlled hex edges only. These probes never enter a saved campaign.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import * as W from './world.mjs'
import {formations} from './tactics.mjs'

const read=name=>readFileSync(new URL('../engine/'+name+'.js',import.meta.url),'utf8')
const modules=read('modules'),core=read('core')
function section(from,to,text=modules){
  const start=text.indexOf(from),end=text.indexOf(to,start+1)
  assert(start>=0&&end>start,from)
  return text.slice(start,end)
}
const engine=new vm.Script([
  section('window.fo2CanSee2274 =','function sneakRadius2274',core),
  section('function toward(','const shiftShadows'),
  section('function localRange(','function groundPaths('),
  section('function passengerClear(','function passengerInterrupted('),
  section('function roundHex2274(','function spray2274('),
  section('function shotLanes2274(','function landStrays2274('),
  section('function districtLaneUnsafe2274(','function selectCompanionTarget2274(')
].join('\n'))

const piece=(id,layer,props={})=>({id,layer,width:96,pixels:[192,350],foot:[],
  pivot:[.5,1],tags:[],...props})
const wall={axis:'u',span:2}
const reg=W.prototypes({id:'turnout',version:1,pieces:[
  piece('loam','terrain'),piece('partition','walls',wall),
  piece('mesh','walls',{...wall,tags:['fence']}),
  piece('frame','walls',{...wall,opening:[.2,.8]})
]})
const door=open=>({proto:'frame',door:{open,locked:false}})
// The diagonal from (789,512) to (831,544) only touches the corner at
// (810,528). The actor case extends it one hex, with an occupied middle.
const cases=[
  ['wall',{proto:'partition'},false,false,false],
  ['open door',door(true),true,true,true],
  ['closed door',door(false),false,false,false],
  ['fence',{proto:'mesh'},true,true,false],
  ['corner',{proto:'partition',x:810,y:528,footprints:[{poly:[[0,0],[38,0],[38,-21],[0,-21]]}]},false,false,false],
  ['ally',null,true,true,false]
]
const cell=(scene,x,y)=>{const c=scene.at({x,y});assert.equal(c.x,x);assert.equal(c.y,y);return c}
const actor=(cell,props)=>({cell,x:cell.x,y:cell.y,hp:30,zoneId:'edge',...props})
function check(scene,role,a,b,ally,sight,shot,move){
  const shooter=actor(a,{weapon:'pistol',hostile:role==='enemy'})
  const middle=ally&&actor(cell(scene,831,544),{hostile:shooter.hostile})
  const player=role==='player'?shooter:actor(cell(scene,705,512))
  const party=role==='follower'?[shooter]:[]
  if(ally&&role!=='enemy')party.push(middle)
  const people=ally?[middle]:[]
  const w={player,ACTIVE_ZONE_ID:'edge',state:{npcCombat:ally&&role==='enemy'?{middle}:{}},
    goods:{pistol:{weapon:{capacity:12,range:25}}},rocketPeople:()=>people,
    companionsPresentHere2274:()=>party,followSteps:new WeakMap(),foeAlive:()=>false,
    yardDog:{here:()=>null},traceChannel:scene.trace}
  w.window=w
  engine.runInNewContext(w)
  shooter.dir=w.toward(b.x-a.x,b.y-a.y)
  // Physical sight and shot channels. A friendly body can intercept a
  // projectile without acting as an opaque wall (CE combat.cc).
  assert.equal(w.fo2CanSee2274(shooter,b),sight,'facing sight')
  const lane=w.shotLanes2274(shooter,b,'pistol',{shots:1})
  assert.equal(!lane.wall(shooter,b),shot,'shot')
  const path=w.rayCells2274(shooter,b,w.localRange(shooter,b))
  const hits=w.rayActors2274(shooter,path,people,lane.wall)
  assert.equal(hits.length,Number(ally),'interception')
  if(role==='follower')assert.equal(w.districtLaneUnsafe2274(shooter,b),ally,'party safety')
  if(role==='enemy'){
    const team=formations({zone:{mapper:scene},api:{player,present:()=>people,partner:()=>null}})
    assert.equal(!!team.unsafe(shooter,b),!sight||ally,'ranged safety')
  }
  // Probe a step onto an empty destination separately from attacking a
  // target there. Test both the compiled link and live occupancy.
  const step=middle?middle.cell:b
  assert.equal(!scene.trace(a,step,'move'),move||ally,'terrain')
  assert.equal(a.near.includes(step),move||ally,'hex edge')
  assert.equal(w.passengerClear(shooter,step),move,'passage')
  if(role==='enemy'){
    const dog=actor(a,{isDog:true,dir:shooter.dir})
    assert.equal(w.fo2CanSee2274(dog,b),sight,'dog sight')
    assert.equal(w.passengerClear(dog,step),move,'dog step')
    assert.equal(w.localRange(dog,b)===1&&!scene.trace(dog,b,'interact'),move,'bite')
  }
}
for(const [name,object,sight,shot,move] of cases){
  const objects=object?[{id:'screen',x:735,y:560,...object}]:[]
  const scene=W.compile({...W.blank(reg),spatial:1,objects},reg)
  const a=cell(scene,789,512),b=object?cell(scene,831,544):cell(scene,873,576)
  for(const role of ['player','follower','enemy'])for(const reverse of [false,true]){
    test([name,role,reverse?'reverse':'forward'].join(' / '),()=>{
      check(scene,role,reverse?b:a,reverse?a:b,!object,sight,shot,move)
    })
  }
}
