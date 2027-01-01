// Reports require an identification. An alarm can direct a search.
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'
import {neighbors} from './social.mjs'
import {fieldSides} from './crossfire.mjs'

const src=readFileSync(new URL('../engine/modules.js',import.meta.url),'utf8')
const body=(a,b)=>src.slice(src.indexOf('function '+a+'('),src.indexOf('function '+b+'('))
const guards=new vm.Script(body('seesIncident','freeGround')+body('alertNearbyGuards','witnessImpact'))
for(const kind of ['visible','hidden','heard','ko','downed','blind']){
  const sound=kind!=='hidden',seen=kind==='visible'
  const blocked=()=>['hidden','heard'].includes(kind)
  const distance=()=>sound?2:9
  const actor=id=>({id,key:'local:'+id,hp:20,isNpc:true,side:'shop',faction:'vcSecurity',x:42,y:80,zoneId:'local'})
  const victim=actor('merchant'),watch=Object.assign(actor('observer'),{
    ko:kind==='ko'?1:0,downed:kind==='downed',blind:kind==='blind'
  })
  const group=[victim,watch],player={x:0,y:0}
  test('P17.04 district theft '+kind,()=>{
    const g={player,localRange:distance,window:{traceChannel:blocked,unseenActor:()=>false,fo2Heard2274:()=>sound},
      inBattle:()=>true,getZoneHumanCombatants:()=>group,toward(){},syncNpcVisual(){},spawnFloat16(){}}
    guards.runInNewContext(g)
    assert.equal(g.alertNearbyGuards(victim),Number(seen))
    assert.equal(!!watch.hostile,seen)
    assert.equal(!!watch.lastSeen,['heard','blind'].includes(kind))
    delete watch.hostile
  })
  test('P17.04 field theft and road witness '+kind,()=>{
    let karma=0
    const api={player,actor:id=>group.find(t=>t.id===id),present:()=>group,state:{clockMin:500},distance,
      karma:n=>karma+=n,sync(){},partner:()=>null}
    const visit={standing:{}},area={}
    const s={visit,area,api,root:{},map:{actors:group,watchIds:[watch.id]},zone:{mapper:{trace:blocked,scene:{at:t=>t}}}}
    const n=neighbors(s)
    assert(n.stolen(victim,false));assert(n.stolen(victim,false))
    assert.equal(karma,-1);assert.equal(visit.standing.vcSecurity,-1)
    assert.equal(!!area.reports.observer?.account,seen)
    assert.equal(!!area.reports.observer?.alarm,['heard','blind'].includes(kind))
    assert.equal(area.reports.merchant.account.kind,'pocket')
    fieldSides(s).witness([victim],player)
    assert.equal(!!watch.hostile,seen)
    assert.equal(karma,-1);assert.equal(visit.standing.vcSecurity,-1)
  })
}
