import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {slotStore,validTurn,validCopies,validSavedHealth} from './saves.mjs'
import {fromDistrict} from './frontier/records.mjs'
const core=readFileSync(new URL('../engine/core.js',import.meta.url),'utf8')
function controls(){
  const foe={cell:{},id:'enemy',hp:25},npc={key:'mapper-road:patrol',zoneId:'mapper-road',hp:20}
  const combat={active:true,ap:2,turn:'player',round:3,guard:0,freeMoveAP:1,foe,target:npc,modes:[0,1],
    actorOrder:['@player',npc.key],remaining:[npc.key],acted:['@player'],damageBy:{[npc.key]:'@player'}}
  const state={combat,hp:34,maxHP:50,npcCombat:{[npc.key]:npc},hands:['smg10','smg10'],handLoad:[0,1],bag:{smg10:2}}
  const g={state,ready:true,player:{},modal:{open:false},window:{SERVANTS_ZONES:{yard:{width:300,height:250}}},
    gate18:null,motion20:null,followSteps:new Map(),allCompanions2274:()=>[],cells:[foe.cell],goods:{smg10:{}}}
  vm.runInNewContext(core.slice(core.indexOf('function stableTurn2274('),core.indexOf('function serializeGame21(')),g)
  const field={visit:{here:'road',regions:{road:{actors:{patrol:npc}}}}}
  return {g,combat,state,field}
}
test('P05 stable player turns only, independently of travel',()=>{
  const {g,combat,state}=controls()
  assert(g.stableTurn2274())
  for(const [target,key,value] of [[combat,'action',{kind:'pistol'}],[combat,'reaction',{}],[combat,'queue',{}],
    [combat,'turn','enemy'],[combat,'activeEnemy',{}],[combat,'pendingLoot',{}],[combat,'blasts',[{}]],
    [combat,'bursts',[{}]],[combat,'ap',0],[g,'gate18',{}],[g,'motion20',{}],[g.player,'moving',true],
    [g.modal,'open',true],[state,'ending',true],[combat.target,'nextCell',{}],[combat.target,'attackPose',1]]){
    const v=target[key];target[key]=value;assert.equal(g.stableTurn2274(),false,key);target[key]=v
  }
  assert(g.stableTurn2274())
  assert.throws(()=>fromDistrict({v:21,state,player:g.player},{},23),/fight/)
})
test('P05 turn identity, map, modes, remaining AP and corruption checks',()=>{
  const {g,state,field}=controls(),saved=JSON.parse(JSON.stringify(g.turnRecord2274()))
  assert(validTurn(saved,state,field));assert(validCopies(state))
  assert.deepEqual([saved.ap,saved.freeMoveAP,saved.round,saved.targetId],[2,1,3,'mapper-road:patrol'])
  for(const d of [{ap:0},{round:-1},{remaining:['@player']},{actorOrder:['@player','@player']},
    {turn:'enemy'},{targetId:'missing'},{turnVersion:2},{action:{}},{damageBy:{missing:'@player'}},{queue:{}}])
    assert(!validTurn({...saved,...d},state,field))
  assert(!validTurn(saved,state,null,'yard'))
  const data={v:21,state:{...state,combat:saved},zoneId:'yard',player:{x:220,y:55}}
  assert(g.validDistrictSlot2274(data))
  for(const d of [{ap:0},{round:0},{modes:[]},{remaining:['@player']},{actorOrder:['@player','@player']},
    {damageBy:{missing:'@player'}},{bursts:[{}]},{activeEnemy:{}}])
    assert(!g.validDistrictSlot2274({...data,state:{...data.state,combat:{...saved,...d}}}))
  data.player.x=-1;assert(!g.validDistrictSlot2274(data))
  data.player.x=220;data.state.party=[{id:'ally'},{id:'ally'}];assert(!g.validDistrictSlot2274(data))
})
test('P05 interrupted, oversized, orphan and truncated writes preserve the readable generation',()=>{
  const {g,state,field}=controls(),mem=new Map()
  const decode=text=>{
    if(text.length>2000)throw Error('too large')
    const s=JSON.parse(text)
    if(!validTurn(s.combat,state,field))throw Error('invalid')
    return s
  }
  let fail=false
  const slots=slotStore({getItem:k=>mem.get(k)??null,setItem:(k,v)=>{
    if(fail&&k==='quick')throw Error('quota')
    mem.set(k,v)
  }},'',decode)
  const good={updated:1,combat:g.turnRecord2274()}
  slots.write('quick',good)
  const before=mem.get('quick')
  for(const d of [{combat:{}},{trash:'X'.repeat(2000)},{combat:{...good.combat,targetId:'orphan'}}]){
    assert.throws(()=>slots.write('quick',{...good,...d}))
    assert.equal(mem.get('quick'),before)
  }
  fail=true;assert.throws(()=>slots.write('quick',{...good,updated:2}),/quota/)
  assert.equal(mem.get('quick'),before)
  mem.set('quick',before.slice(0,-20))
  assert.deepEqual(slots.latest().record,JSON.parse(before))
})

test('P05/P14 previous v21 Buffout slots honor only the remaining temporary HP until the original deadline',()=>{
  const {g,state}=controls()
  const old={...state,hp:44,maxHP:29,clockMin:510,chems:{active:{buffout:870},tempHP:{buffout:15}}}
  for(const valid of [g.validSavedHealth2274,validSavedHealth]){
    assert(valid(old))
    assert(valid({...old,clockMin:869,clockTick:599}))
    assert(valid({...old,clockMin:undefined},510))
    for(const mod of [{hp:45},{hp:0},{hp:40.5},{clockMin:870},{clockMin:509},{chems:{}},
      {chems:{...old.chems,tempHP:{buffout:16}}},{chems:{...old.chems,legacyUntil:{buffout:510}}}])
      assert(!valid({...old,...mod}))
    assert(valid({...old,hp:29,chems:{}}))
  }
})
