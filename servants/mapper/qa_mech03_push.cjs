'use strict'
// Installed M01 regression only. Supply the normal iframe on a settled walk
// and an already active player turn. Test doubles occupy real neighbor cells
// for a synchronous check. Never use these temporary parties for review.
const assert=require('node:assert/strict')
async function matrix(frame){
  return frame.evaluate(()=>{
    const battle=inBattle(),p=player.cell,c=state.combat
    if(!canManage()||modal.open||allCompanions2274().length||battle&&!stableTurn2274())throw Error('Expected a settled solo turn')
    const available=h=>freeGround(h,null)&&!isPointOnExit2274(h)&&!traceChannel(p,h,'interact')&&!traceChannel(p,h,'sight')
    const outward=h=>h.near.find(n=>n.x===2*h.x-p.x&&n.y===2*h.y-p.y&&available(n)&&!traceChannel(h,n,'move'))
    const near=p.near.find(h=>available(h)&&outward(h))
    if(!near)throw Error('Need an open straight step')
    const remote=outward(near)
    const actor=(cell,id)=>({id,name:'Test '+id,skin:'Jacket',zoneId:ACTIVE_ZONE_ID,
      x:cell.x,y:cell.y,cell,dir:0,hp:21,maxHP:26,ac:7,dt:0,dr:0,apMax:8,weapon:null,bag:{}})
    const point=t=>[t.x,t.y]
    const cmd='qa-step',partyId='@party/'+cmd,key=npcKey(ACTIVE_ZONE_ID,cmd)
    const rows=[],old={companion:state.companion,party:state.party,combat:c}
    const initial=()=>[state.clockMin,state.clockTick,state.caps,state.combat.ap,state.combat.freeMoveAP,player.x,player.y,state.hp]
    if(state.npcCombat[key]||getNpcSource(cmd))throw Error('Reserved fixture ID in use')
    try{
      for(const scenario of ['companion','no-handler','inactive','remote','attacker','hit-by-party']){
        for(const blocked of [false,true]){
          const from=scenario==='remote'?remote:near
          const t=actor(from,cmd),npc=scenario==='no-handler'
          state.companion=npc?null:t
          state.party=blocked?from.near.filter(x=>x!==p&&freeGround(x,null)).map((x,i)=>actor(x,'qa-block-'+i)):[]
          if(npc)state.npcCombat[key]=Object.assign(t,{isNpc:true,key,loot:{}})
          if(scenario==='inactive')t.loseTurn=true
          const id=npc?key:partyId
          const damageBy=scenario==='attacker'?{'@player':id}:scenario==='hit-by-party'?{[id]:'@player'}:{}
          state.combat={...c,damageBy}
          if(battle)Object.assign(state.combat,{actorOrder:[...c.actorOrder,id],remaining:[...c.remaining,id]})
          const before=initial(),start=point(t),others=state.party.map(point)
          openYardMenu16((npc?'zactor:':'companion:')+cmd,340,300)
          const offered=!!yardMenuEl16.querySelector('[data-icon="push"]')
          closeYardMenu16()
          const pushed=pushActor2274(t)
          const allowed=scenario==='companion'||!battle&&['attacker','hit-by-party'].includes(scenario)
          const move=allowed&&!blocked
          const expected={offered:allowed,pushed:move,position:point(move?remote:from),charge:move&&battle?1:0}
          const observed={offered,pushed,position:point(t),charge:state.combat.pushSpent?.[id]??0}
          const intact=JSON.stringify(initial())===JSON.stringify(before)&&JSON.stringify(state.party.map(point))===JSON.stringify(others)
          const overlap=state.party.some(a=>a.cell===t.cell)||player.cell===t.cell
          const ok=intact&&!overlap&&JSON.stringify(expected)===JSON.stringify(observed)
          rows.push({battle,scenario,blocked,start,expected,observed,intact,overlap,ok})
          delete state.npcCombat[key]
        }
      }
    }finally{
      Object.assign(state,old)
      delete state.npcCombat[key]
      closeYardMenu16()
      syncCompanionMarker2274()
    }
    return rows
  })
}
function verify(rows){
  assert.equal(new Set(rows.map(r=>[r.scenario,r.battle,r.blocked].join('/'))).size,24)
  assert.equal(rows.length,24)
  assert.deepEqual(rows.filter(v=>!v.ok),[])
}
module.exports={matrix,verify}
