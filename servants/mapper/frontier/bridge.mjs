// Executed in the Servants frame only. The classic engine owns its global
// state and rules. The parent may request a snapshot, never a live grid.
import {installWagon} from './charter/district.mjs'
import {blocksOnFoot} from './clearance.mjs'
import {settleLoans} from '../handback.mjs'
export async function connect(hooks,tell){
  const start=performance.now()
  while(typeof ready==='undefined'||!ready){
    if(performance.now()-start>75000)throw Error('The game did not finish loading.')
    await new Promise(requestAnimationFrame)
  }
  if(hooks.pilot)await (await import('./booths.mjs')).install(hooks.pilot())
  const items=Object.fromEntries(Object.entries(goods).map(([id,item])=>[id,{weapon:item.weapon}]))
  const rules={items,districts:Object.fromEntries(Object.entries(SERVANTS_ZONES).map(([id,z])=>
    [id,{width:z.width,height:z.height,title:z.title,start:z.start}])),
    gear:Object.keys(goods).filter(k=>goods[k].skin&&goods[k].kind==='Armor')}
  function free(){
    return !!(ready&&state.hp>0&&!state.ending&&!gate18&&!motion20&&!inBattle()&&
      !modal.open&&!player.moving&&!window.mapperSession?.busy)
  }
  function serialize(){
    const raw=serializeGame21('Northern Frontier',false)
    return JSON.parse(JSON.stringify({v:raw.v,player:raw.player,zoneId:raw.zoneId,state:raw.state}))
  }
  async function restore(raw,field,returning=false){
    await Promise.all([window.mapperBanks?.ensure(raw.state,[],true,true),
      window.castMotion?.resumeClaimant?.(raw.state)])
    // Slot -1 is private to this isolated frame and cannot be selected in
    // the district interface. Run the actual v21 upgrade and restore code.
    // A live field turn is reattached only after its own occupants and
    // doors are restored. Never run it against the staging district.
    if(field&&raw.state.combat?.active)raw={...raw,state:{...raw.state,combat:{...raw.state.combat,active:false}}}
    const key=SAVE_PREFIX21+'-1'
    localStorage.setItem(key,JSON.stringify(raw))
    let release
    try{
      if(returning)release=window.leaveMapperField()
      if(!loadSlot21(-1))throw Error('The district save could not be restored.')
      // District staging must not move a field party onto its own grid.
      if(!field)window.frontierExit?.news?.(window.ACTIVE_ZONE_ID)
      if(field){
        state.companion=structuredClone(raw.state.companion??null)
        state.party=structuredClone(raw.state.party??[])
        restorePartyStats2274(state)
      }
    }finally{localStorage.removeItem(key);release?.()}
  }
  if(hooks.evacuated)for(const {map,group} of Object.values(blocksOnFoot)){
    const ward=map==='stacksTenements'?'outerCourtyard':map
    const z=SERVANTS_ZONES[ward]
    if(ward!==map)z.selectRoster?.(true)
    for(const a of z?.zoneActors||[]){
      if(!group.includes(a.id))continue
      const previous=a.hiddenWhen
      a.hiddenWhen=()=>previous?.call(a)||!!(hooks.evacuated(map,a.id)&&!state?.npcCombat?.[ward+':'+a.id]?.dead)
    }
  }
  window.frontierExit=hooks.preview?null:{gateClosed:hooks.gateClosed,paused:hooks.paused,offer:hooks.offer,border:hooks.border,road:hooks.road,
    prepareRoad:hooks.prepareRoad,standing:hooks.standing}
  const passTime=advanceClock21
  window.openFieldRecords2274=()=>{hide();hooks.menu()}
  window.advanceClock21=(minutes,options)=>{
    const damage=passTime(minutes,options)
    hooks.clock(state.clockMin)
    return damage
  }
  function startStreet(){
    const z=SERVANTS_ZONES.outerCourtyard
    if(hooks.preview)return
    if(!z.workStart){
      if(window.campaignDistrict)throw Error('Missing M01 opening')
      return
    }
    state.story.workStreet=true
    state.story.courtBuildings=true
    state.story.courtyardSeed??=Math.max(1,Math.floor(Math.random()*0x7fffffff))
    // Transfer the single guard record created during character creation.
    const old=state.npcCombat?.['processingGate:keeper']
    if(old){
      delete state.npcCombat[old.key]
      old.key='outerCourtyard:keeper';old.zoneId=z.id
      const post=z.zoneActors.find(a=>a.id==='keeper')
      Object.assign(old,{x:post.x,y:post.y,cell:null})
      state.npcCombat[old.key]=old
    }
    if(!window.travelToZone(z.id,z.workStart,true)||window.ACTIVE_ZONE_ID!==z.id||
        window.campaignDistrict&&(!z.mapper?.workStreet||!z.mapper.buildings))
      throw Error('Cannot enter the M01 work street')
    player.dir=-1;player.row=1
    renderScene16()
  }
  const create=applyCharacter2274
  window.applyCharacter2274=draft=>{
    create(draft)
    // Legacy intake builds omit the field. Never infer it from clothing.
    state.profile.sex??=draft.sex??'male'
    startStreet()
    hooks.started()
  }
  window.openSaveLoad21=()=>{if(!modal.classList.contains('bootlock2274'))hide();hooks.menu()}
  const reset=restart
  window.restart=options=>{
    reset(options)
    if(options?.keepCharacter!==false&&ready){startStreet();hooks.started()}
  }
  const dismiss=dismissCompanion2274
  window.dismissCompanion2274=member=>{
    const former=member||state.companion
    if(former&&hooks.homePost?.(former.id)){
      if(former.downed||former.hp<=0)return warn('Get your companion back on their feet first.')
      settleLoans(former)
    }
    dismiss(former)
    if(former&&!allCompanions2274().includes(former))hooks.dismissed(former)
  }
  if(hooks.charter&&!hooks.preview)installWagon(tell)
  const travel=window.travelToZone
  window.travelToZone=(id,...args)=>{
    const result=travel(id,...args)
    if(result&&!id.startsWith('mapper-')){
      window.frontierExit?.news?.(id)
      hooks.crossed(id)
    }
    return result
  }
  return {
    rules,serialize,restore,free,hide,show:tell,note:update,warn,
    canSave:()=>stableTurn2274(),
    resumeTurn:s=>resumeTurn2274(s.combat,[s.companion,...(s.party||[])].filter(Boolean)),
    spot:amount=>awardXP21(amount,'spotting a roadside encounter'),
    sound:cue=>audio.play(cue),skill:skillVal16,stat:effectiveStat2274,
    get state(){return state},get player(){return player},get location(){return window.ACTIVE_ZONE_ID},
    get block(){
      if(ACTIVE_ZONE_ID==='outerCourtyard')return SERVANTS_ZONES.outerCourtyard.mapper?.siteAt?.(player.cell)
    },
    get ready(){return ready},get modal(){return modal.open},
    get boot(){return modal.open&&modal.classList.contains('bootlock2274')},
    time:n=>{advanceClock21(n);tickChems2274()},
    refresh:()=>{renderVitals();renderSlot();renderScene16()},
    sync:syncNpcVisual,markers:()=>{window.refreshZoneMarkers();renderScene16(0)},
    actor:(id,zone)=>getNpcCombatant(id,zone),
    battle:inBattle,engaged:hasEngagedHostile,
    street:id=>{
      if(!free()||hasEngagedHostile())return
      if(selectedSkill()||window.selectedFieldItem2274?.())return warn('Cancel the selected skill or item first.')
      // Issue exactly the command a click on a local exit would. Path,
      // last-step access, elapsed time and interruptions belong to the field.
      window.triggerZonePropClick('way-'+id)
    },
    preload:(map,bitmaps,valid)=>window.mapperLanding(map,bitmaps,valid),
    prepareDistrict:(id,bitmaps)=>window.prepareDistrictCast(id,bitmaps),
    launch:(zone,blob,session)=>window.startMapperPlay(zone,blob,hooks.menu,session)
  }
}
