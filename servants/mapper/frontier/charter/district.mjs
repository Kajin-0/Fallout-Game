// Installed only by the Charter bridge in the Servants window. Stock
// control and barter still belong to the district game.
import {cistern} from './clockstrip.mjs'
import {barred,record,roomFor,fire} from './march.mjs'
import {settleLoans} from '../../handback.mjs'
const oldHands=new Set(['bex','kess','jora'])

export function installWagon(tell){
  const gate=window.frontierExit
  const held=id=>!!(state?.story?.train?.reserve?.[id]||id==='bex'&&state?.story?.trixYard)
  gate.held=held
  gate.charter=true
  // News has to meet the runner back in the tunnel. Never wake another
  // map or create a second Trix if the fight happened in the Den.
  gate.news=id=>{
    const t=state?.story
    if(!t?.trixBetrayed||held('bex')||state.companion?.id==='bex')return
    if(id!=='maintenanceTunnels'||window.ACTIVE_ZONE_ID!==id)return
    t.bexCisternAlly=false
    const target=getNpcCombatant('tunnelRunner',id)
    if(!target||target.dead)return
    target.hostile=true
    target.watch=true
  }
  gate.ghost=heard=>cistern(tell,heard)
  const show=()=>fire({
    state,show:tell,hide,warn,note:update,canRest:()=>!inBattle()&&!hasEngagedHostile(),
    regroup:()=>{
      placeCompanionNearPlayer(state.companion,true)
      window.refreshZoneMarkers()
      syncCompanionMarker2274()
      renderScene16()
      window.mapperBanks?.ensure(state,[],true,true).catch(e=>warn(e.message))
    }
  },window.ACTIVE_ZONE_ID)
  gate.wagon=show
  const original=recruitCompanion2274
  const dismiss=dismissCompanion2274
  window.dismissCompanion2274=()=>{
    const cp=state.companion
    if(!cp||!oldHands.has(cp.id))return dismiss()
    if(cp.dead||cp.downed||cp.hp<=0||cp.waitingZone&&cp.waitingZone!==window.ACTIVE_ZONE_ID){
      warn('Meet your companion at their post before dismissing them.')
      return
    }
    settleLoans(cp)
    dismiss()
    if(!state.companion){
      const {cell,attackPose,nextCell,...back}=cp
      for(const k of ['customWeapon','customArmor','armor','waitingZone'])back[k]=null
      back.weapon=back.bag[cp.defaultWeapon]?cp.defaultWeapon:null
      back.skin=cp.defaultSkin
      back.playerGiven={}
      const {ac,dt,dr}=COMPANION_ROSTER_2274[cp.id]
      Object.assign(back,{ac,dt,dr,hitT:0,movingPose:0})
      ;(state.story.homePost??={})[cp.id]=JSON.parse(JSON.stringify(back))
    }
  }
  window.recruitCompanion2274=id=>{
    if(held(id)||!roomFor(state,id)||barred(state,id)){
      warn(held(id)?'They’re already riding with the wagon.':!roomFor(state,id)?'No room left on the wagon.':'They refuse to travel with you.')
      return false
    }
    if(state.companion?.waitingZone||state.companion?.dead||state.companion?.downed){
      warn('Check on the companion you left on watch first.')
      return false
    }
    if(!original(id))return false
    const t=state.story
    if(t.homePost?.[id]){
      state.companion=t.homePost[id]
      delete t.homePost[id]
      placeCompanionNearPlayer(state.companion,true)
      syncCompanionMarker2274()
    }
    record(t,id)
    return true
  }
}
