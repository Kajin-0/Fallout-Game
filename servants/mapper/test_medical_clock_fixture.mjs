// Execute production clock and item rules in a fresh realm per test.
// CE e97087b, critter.cc 327–401, item.cc 2598–2674, pipboy.cc 2177–2195.
// Item facts from the supplied base archive, PIDs 40, 48, 49, 109 and 144.
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
const core=read('engine/core.js'),modules=read('engine/modules.js')
function section(first,last,source=core){
  const i=source.indexOf(first),j=source.indexOf(last,i)
  assert(i>=0&&j>i,first)
  return source.slice(i,j)
}
const script=new vm.Script([
  read('data/items.js'),section('const goods = {','function newLoadout(',modules),
  'Object.assign(goods,window.SERVANTS_ITEMS);this.goods=goods',
  section('function stackWeight','function smallFramePenalty2274'),
  section('const weights16=','function amount16',modules),
  section('function order(s)','function handAction',modules),
  section('function medicalGain2274','function takeCache',modules),
  section('function allCompanions2274','function companionsPresentHere2274',modules),
  section('function baseStrength2274','function playerSequence16'),
  section('const RAD_STAGES_2274','window.queueSuperStimpak2274'),
  section('function poisonDelay2274','function toggleSneak16'),
  section('function advanceClock21','function restPipBoy21'),
  section('function chemCatalogIds2274','window.chemMod2274 =')
].join('\n'))
export function setup(state={}){
  const noop=()=>{},events=[]
  for (const [k,v] of Object.entries({hp:20,maxHP:120,poison:0,clockMin:600,bag:{},hands:[null,null],active:0,
    profile:{endurance:6},chems:{active:{},addicted:{}},traits:[]}))state[k]??=v
  const g={state,window:{},modal:{open:false},player:{},events,update:x=>events.push(x),audio:{play:noop},hide:noop,
    renderVitals:noop,renderSlot:noop,renderStatus16:noop,spawnFloat16:noop,syncSky21:noop,timePassage21:noop,
    hasTrait21:id=>state.traits.includes(id),inBattle:()=>false,deduct16:noop}
  script.runInNewContext(g)
  return g
}
