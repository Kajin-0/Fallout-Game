// Guards supporting the installed 24-case matrix. Isolated actors only.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {validTurn} from './saves.mjs'
const read=name=>readFileSync(new URL('../engine/'+name+'.js',import.meta.url),'utf8')
const core=read('core'),modules=read('modules')
function block(source,a,b){
  const start=source.indexOf('function '+a+'('),end=source.indexOf('function '+b+'(',start)
  assert(start>=0&&end>start)
  return source.slice(start,end)
}
const code=[
  block(core,'crippledMap2274','standCost2274'),
  block(core,'pushHandler2274','lookAtSurface'),
  block(core,'stableTurn2274','serializeGame21'),
  block(modules,'dispatchActor2274','startCombat'),
  block(modules,'localRange','soundRange2274'),
  block(modules,'toward','drawCast')
].join('\n')
function setup(){
  const hero={x:84,y:64},here={x:168,y:64},forward={x:252,y:64}
  const plus={x:210,y:96},minus={x:210,y:32}
  hero.near=[here]
  here.near=[hero,minus,forward,plus]
  const player={x:hero.x,y:hero.y,cell:hero}
  const id='@party/qa',t={id:'qa',zoneId:'yard',cell:here,x:here.x,y:here.y,hp:25,apMax:8}
  const c={active:true,turn:'player',ap:1,freeMoveAP:2,round:2,guard:0,foe:{hp:0},modes:[0,0],
    remaining:[id],actorOrder:['@player',id],acted:['@player'],damageBy:{}}
  const state={hp:27,maxHP:30,hands:[null,null],bag:{},combat:c,companion:t}
  const occupied=new Set(),mapper={stepOccupancy:()=>occupied}
  const g={state,player,ACTIVE_ZONE_ID:'yard',cells:[],goods:{},crew:[],followSteps:new Map(),ready:true,
    window:{SERVANTS_ZONES:{yard:{width:500,height:250,mapper}},traceChannel:()=>null,isPointOnExit2274:()=>false},
    modal:{open:false},motion20:null,gate18:null,canManage:()=>true,isInMeleeReach:()=>true,
    activeNearest:()=>here,freeGround:()=>true,inBattle:()=>c.active,allCompanions2274:()=>state.companion?[t]:[],
    companionsPresentHere2274:()=>g.allCompanions2274(),nextAction(){},audio:{play(){}},startAudio(){},
    syncCompanionMarker2274(){},renderScene16(){},spawnFloat16(){},update(){},npcKey:()=>t.id}
  vm.runInNewContext(code,g)
  return {g,state,c,id,t,occupied,forward,plus,minus}
}
test('Movement cost belongs to the pushed actor on either side of their turn',()=>{
  const {g,c,id,t}=setup()
  t.crippled='leg'
  c.remaining=[]
  c.acted.push(id)
  t.guard=3
  assert(!g.pushActor2274(t))
  t.guard=4
  assert(g.pushActor2274(t))
  assert.deepEqual([t.guard,c.ap,c.freeMoveAP,c.pushSpent],[0,1,2,undefined])
  assert(!g.pushActor2274(t))
  assert.equal(t.guard,0)
})
test('The paid step survives saving and is deducted once at dispatch',()=>{
  const {g,c,id,t,state}=setup()
  t.crippled={leftLeg:true,rightLeg:true}
  assert(g.pushActor2274(t))
  const saved=JSON.parse(JSON.stringify(g.turnRecord2274()))
  assert.equal(saved.pushSpent[id],8)
  const accepts=record=>[
    validTurn(record,state,null,'yard'),
    g.validDistrictSlot2274({v:21,zoneId:'yard',state:{...state,combat:record},player:g.player})
  ]
  assert.deepEqual(accepts(saved),[true,true])
  const {pushSpent,...legacy}=saved
  assert.deepEqual(accepts(legacy),[true,true])
  for(const invalid of [null,[],{[id]:9},{[id]:-1},{[id]:.5},{'@player':1},{'@party/missing':1}])
    assert.deepEqual(accepts({...saved,pushSpent:invalid}),[false,false])
  assert.deepEqual(accepts({...saved,remaining:[],acted:[...saved.acted,id]}),[false,false])
  g.dispatchActor2274()
  assert.equal(c.enemyAP,0)
  assert.equal(c.pushSpent[id],undefined)
  assert.equal(pushSpent[id],8)
})
test('Exit, reservation and blocked edge use facing order and recheck at release',()=>{
  const {g,c,id,t,forward,plus,minus,occupied}=setup()
  g.window.isPointOnExit2274=p=>p===forward
  occupied.add(plus)
  g.window.traceChannel=(a,b,ch)=>ch==='move'&&b===minus
  assert(g.canPush2274(t))
  assert(!g.pushActor2274(t))
  assert(!c.pushSpent)
  g.window.traceChannel=()=>null
  occupied.clear()
  assert(g.pushActor2274(t))
  assert.equal(t.cell,plus)
  assert.equal(c.pushSpent[id],1)
})
test('An actor routine can veto its own action without a fallback move',()=>{
  const {g,state,c,t}=setup()
  g.ACTIVE_ZONE_ID=t.zoneId='processingGate'
  state.companion=null
  state.npcCombat={[t.id]:t}
  c.active=false
  // The existing apron routine owns a short work lane and a lesson.
  const body={id:t.id,lo:100,hi:220,x:t.x,feet:t.y,lesson:{age:0}}
  g.crew.push(body)
  assert(g.canPush2274(t))
  const before=[t.x,t.y,body.x,c.ap]
  assert(!g.pushActor2274(t))
  assert.deepEqual([t.x,t.y,body.x,c.ap],before)
  delete body.lesson
  g.freeGround=()=>false
  assert(!g.pushActor2274(t))
  assert.deepEqual([t.x,t.y,body.x,c.ap],before)
})
