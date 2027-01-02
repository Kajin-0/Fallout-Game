import {oreWeapons} from './content.mjs'
// Closed action, player at rest, current edge graph. Never serialize a live
// cell, script, canvas, pose, path or project. An invalid save never replaces
// a running game. A write only rotates a previously readable slot.
import {validReports} from './social.mjs'
import * as X from './project.mjs'
import * as W from './world.mjs'
import {integer,object,counts,validFlags,stages,supplies,suits,weapons,carryWeapons} from './content.mjs'

export const format='servants.journey',version=2,limit=2000000
export const journals=['one','two','three']
export const slots=['auto','quick',...journals]
const fields=s=>s.split(' ')
const playerKeys=fields('automap treatmentHistory combatDifficulty gameDifficulty party playerProne playerStun playerKO loseTurn koUntil killCounts playerBlind lastDamage sneakSuccess sneakDue sneakCheck effects exposure loadVersion handLoad attachment extraLoads loadQuarantine containerLoads clockTick events2274 eventSerial flares bag hands active reserved weapons armor hp maxHP profile baseStrength _lastArmorStrength ac dt dr rounds ammoType gunMode caps traits perks levelUps xpEarned karma appearance sneak crippled poison poisonSeconds antidoteSeconds rads radiationMinutes radFlush superBacklash firstAidUses doctorUses chems traps drops companion')
const actorKeys=fields('formerMember maxHP natural training partyDoses grudge accidents armor customArmor defaultSkin powerArmorTrained attackWho weaponPref burstPref runAway chemPref distance tactic skill skills apMax perception agility intelligence endurance strength ac dt dr guard flee escape shaken investigate lostSince proneSince band side team lastAttacker lastDamage lastTarget damageBy effects koUntil killRecorded loseTurn tail claws armedDynamite armedExplosiveId weapons extraLoads attachment x y dir dead hp hostile watch moved xpGiven prone ko stun slow blind arms crippled disarmed weapon fieldAmmo loot caps rounds _roundsFor death faceDown downDir reported witnessedCrime witnessedSides assaulted reportedSides escapedIncident quietAlarm aided withdrawn breaking')
// Old visits and stalls that haven't ticked yet have no restock cycle.
const restockKeys=['_baseCaps','_baseBag','_lastRestockMin']
const copy=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]))
const array=(v,n)=>Array.isArray(v)&&v.length<=n
const check=X.ensure
function matchKeys(o,fields){return object(o)&&Object.keys(o).every(k=>fields.includes(k))}
function serializable(data){
  const text=JSON.stringify(data)
  check(text.length<=limit,'Save exceeds the portable limit')
  return JSON.parse(text)
}
export const key=(a,b)=>'mapper-'+a+':'+b
// Only a visited passing party has residents to snapshot or validate.
// These bounded outdoor sectors are not part of the editor document.
function residentMaps(root,v){
  const ids=Object.keys(v?.regions||{}).filter(k=>k.startsWith('trail-range-'))
  return ids.length?[...root.maps,...ids.map(k=>X.page(root,k)).filter(m=>m?.range)]:root.maps
}
function actorDelta(t,map){
  const d=copy(t,actorKeys)
  // Keep suit-specific presentation within the existing portable death
  // record. No active combat timer or extra actor key crosses regions.
  if(t.dead&&!d.death&&['Ripped','Explode','Chunk','Chest','Chopped','Crispyfall',
      'Burnout','Meltdown','ElectricFall','ElectricAsh'].includes(t.terminalPose)){
    const clip=t.terminalPose
    d.death={terminalPose:clip}
    // Older readers expect a Vault corpse with a death record to have
    // a complete body strip. Only the resting cell crosses regions.
    if(t.skin==='Vault'){
      const native=['Ripped','Explode','Chunk','Chest'].includes(clip)
      const fallback=native?clip:t.faceDown?'Forward':'Back'
      const count=native?(clip==='Explode'||clip==='Chest'?19:22):t.faceDown?6:10
      Object.assign(d.death,{skin:t.skin,clip:fallback,heading:t.downDir??t.dir,first:0,count,duration:.095*count})
    }
  }
  // A paused ambient stride resumes on the nearest end of its legal edge.
  const cell=W.hexAt(map,t)
  d.x=cell.x;d.y=cell.y
  d.moved=true
  return d
}

export function snapshot(s,now=Date.now()){
  const {api,root,visit:v,map}=s
  const {state:p,player}=api
  check(!s.busy&&(api.canSave?.()??api.free()),'Wait for an idle player turn before saving.')
  s.seenDeaths()
  const visit=structuredClone(v),area=visit.regions[map.id]
  visit.minute=p.clockMin
  for(const o of map.objects)if(o.door)area.doors[o.id]={open:o.door.open,locked:!!o.door.locked}
  const hero=copy(p,playerKeys),shops={}
  if(p.combat?.active&&!s.options?.shared)hero.fight=api.saveTurn()
  if(p.party)hero.party=p.party.filter(Boolean).map(t=>({...t,cell:undefined,attackPose:null,movingPose:0,hitT:0}))
  if(p.companion)hero.companion={...p.companion,cell:undefined,attackPose:null,movingPose:0,hitT:0}
  for(const m of residentMaps(root,v)){
    const saved=visit.regions[m.id]
    if(!saved)continue
    for(const a of m.actors||[]){
      const t=p.npcCombat[key(m.id,a.id)]
      if(t&&!v.away[a.id])saved.actors[a.id]=actorDelta(t,m)
      else if(v.away[a.id])delete saved.actors[a.id]
      const shop=p.merchants['stall-'+a.id]
      if(a.shop&&shop)shops[a.id]=copy(shop,['bag','caps','weapons','extraLoads',...restockKeys])
    }
  }
  return serializable({format,version,project:root.id,revision:root.revision,updated:now,visit,shops,hero,
    at:{cell:[player.cell.col,player.cell.row],dir:player.dir,row:player.row}})
}

export function hydrate(s,save){
  const {api,visit}=s
  const hero=structuredClone(save.hero)
  // A save from before timed effects cannot inherit a queue from the
  // playthrough it replaces.
  if(hero)Object.assign(api.state,{automap:undefined,exposure:undefined,effects:undefined,timedDefeat:false,treatmentHistory:undefined,party:[],sneakSuccess:false,sneakDue:undefined,sneakCheck:undefined,playerProne:false,playerStun:0,koUntil:0,killCounts:{},playerKO:false,weapons:{},extraLoads:{},handLoad:[0,0],attachment:false,loadVersion:0,loadQuarantine:[],containerLoads:{},clockTick:0,events2274:[],eventSerial:0,flares:[],poisonSeconds:0,antidoteSeconds:[],radiationMinutes:0,radFlush:[],superBacklash:[]},hero,{clockMin:visit.minute})
  if(hero)globalThis.resumeSneak2274?.(api.state)
  if(hero)globalThis.restorePartyStats2274?.(api.state)
  if(hero)globalThis.refreshTreatments2274?.(api.state)
  for(const a of s.root.maps.flatMap(m=>m.actors||[])){
    const shop=save.shops[a.id]
    if(a.shop&&shop)api.state.merchants['stall-'+a.id]={...structuredClone(shop),barter:a.shop.barter??30,name:a.name}
  }
  s.restoreResidents=z=>{
    const id=z.mapper.scene.map.id
    for(const [k,d] of Object.entries(visit.regions[id]?.actors||{})){
      if(visit.away[k]||api.state.npcCombat[key(id,k)])continue
      const t=api.actor(k,z.id)
      if(t)Object.assign(t,structuredClone(d),t.dead||d.dead?{fallT:10,fallDone:true}:{})
    }
  }
}

// Version one stored a footprint coordinate in world pixels and no patrol
// counters. It is a journey format only. Old mapper documents keep their IDs.
export function upgrade(save,root){
  check(save?.format===format&&save.project===root.id,'This file belongs to a different game or is a map.')
  check(save.revision===root.revision,'Project revision changed. Keep this file with its matching project.')
  if(save.version===1){
    const m=X.page(root,save.visit?.here)
    check(m&&Number.isFinite(save.at?.x)&&Number.isFinite(save.at?.y),'Missing old player anchor')
    const c=W.hexAt(m,save.at)
    save.at={cell:[c.col,c.row],dir:save.at.dir,row:save.at.row}
    save.version=2
    save.shops??={}
    save.visit.dismissed??={}
    save.visit.walked??=0
    for(const a of Object.values(save.visit.regions))a.paths??={}
  }
  check(save.version===version,'Unsupported save version')
  return save
}
// Optional for legacy saves. Check pending effects before the engine
// can subtract elapsed time or apply a queued dose to a live actor.
export function validFuses(s){
  if(!Array.isArray(s.events2274??[])||!Array.isArray(s.traps??[]))return false
  const outstanding=new Map((s.events2274||[]).filter(e=>e?.kind==='fuse').map(e=>[e.id,e]))
  const seen=new Set()
  for(const t of s.traps||[]){
    if(!object(t))return false
    if(!t.armed||t.id==='mine')continue
    const plastic=t.id==='plasticExplosives'
    if(!plastic&&t.id!=='dynamite'||!integer(t.fuseId,1,s.eventSerial)||seen.has(t.fuseId)||
      t.min!==(plastic?40:30)||t.max!==(plastic?80:50)||!t.playerPlanted||
      typeof t.zoneId!=='string'||!Number.isFinite(t.x)||!Number.isFinite(t.y))return false
    if(t.carrier!=null&&t.carrier!=='@player'&&!(typeof t.carrier==='string'&&t.carrier.startsWith(t.zoneId+':')&&t.carrier.length<200))return false
    seen.add(t.fuseId)
    if(t.remote===true&&!t.carrier)continue
    const e=outstanding.get(t.fuseId)
    if(t.remote||e?.owner!=='@charge'||e.data?.item!==t.id)return false
    outstanding.delete(t.fuseId)
  }
  return outstanding.size===0
}
// Phase events carry identifiers only. Never accept stat vectors from a
// save or apply a missing owner's appointment to the player.
const changes=new Set(['jet','buffout','mentats','psycho','radX','mutatedFruit'])
const timed=new Set([...changes,'beer','whiskey','gammaGulpBeer','roentgenRum','rotGut','healingPowder'])
const dependency=new Set(['jet','buffout','mentats','psycho','radAway','soda','alcohol'])
function validEffects(s){
  const ex=s.exposure,queue=s.events2274||[]
  const radiation=queue.filter(e=>e.kind==='radiation')
  if(ex!=null){
    if(!object(ex)||!integer(ex.tier,0,6)||ex.dirty!=null&&typeof ex.dirty!=='boolean'||
      !integer(ex.pending??0,0,6)||ex.pending&&ex.pending<=ex.tier||
      Boolean(ex.onset)!==Boolean(ex.pending)||Boolean(ex.recovery)!==Boolean(ex.tier))return false
    if(radiation.length!==Number(!!ex.tier)+Number(!!ex.pending))return false
    for(const {id,owner,data} of radiation){
      if(owner!=='@player'||!integer(data.tier,1,6))return false
      if(data.recover===true?ex.recovery!==id||data.tier!==ex.tier:
          data.recover!=null||ex.onset!==id||ex.pending!==data.tier)return false
    }
  }else if(radiation.length)return false
  const sheets=new Map([['@player',s.chems]])
  if(!Array.isArray(s.party??[]))return false
  for(const t of [s.companion,...s.party||[],...Object.values(s.story?.homePost||{}),...Object.values(s.story?.train?.reserve||{})])
    if(t?.id)sheets.set('@party/'+t.id,t.effects?.medication)
  for(const [key,t] of Object.entries(s.npcCombat||{})){
    if(t?.effects?.medication)sheets.set(t.formerMember?'@party/'+t.id:key,t.effects.medication)
  }
  const pending=new Map()
  for(const e of queue){
    const {owner,kind,data:d}=e
    if(kind!=='chem'&&kind!=='withdrawal')continue
    if(owner!=='@player'&&!/^@party\/[\w-]{1,100}$|^[\w-]{1,100}:[\w-]{1,100}$/.test(owner))return false
    if(kind==='chem'&&d.partyDose&&owner.startsWith('@party/')&&timed.has(d.partyDose))continue
    if(![1,2].includes(d.phase))return false
    if(kind==='chem'){
      if(!timed.has(d.item)||!integer(d.serial,1,e.id)||d.phase===1&&!changes.has(d.item))return false
    }else if(!dependency.has(d.item)||d.phase===2&&d.item==='jet')return false
    if(!sheets.has(owner))continue // A retired resident may be on an unloaded field.
    const k=kind==='chem'?owner+'/'+d.serial+'/'+d.phase:owner+'/'+d.item
    if(pending.has(k))return false
    pending.set(k,e)
  }
  const ids=new Set()
  for(const [owner,ch] of sheets){
    if(ch==null)continue
    if(!object(ch)||!array(ch.doses||[],4096)||
      !values(ch.active??{},[...timed,'soda','radAway'],v=>integer(v,0,11000000))||
      !values(ch.legacyUntil??{},[...timed],v=>integer(v,0,11000000))||
      !values(ch.addicted??{},[...dependency,...timed],v=>typeof v==='boolean')||
      !values(ch.withdrawal??{},[...dependency],v=>['active','waiting'].includes(v)))return false
    for(const d of ch.doses||[]){
      if(!object(d)||!timed.has(d.id)||!integer(d.serial,1,s.eventSerial)||ids.has(d.serial)||
        !integer(d.phase,0,Number(changes.has(d.id)))||!integer(d.until,1,7e9)||!(ch.active?.[d.id]>=Math.ceil(d.until/600)))return false
      ids.add(d.serial)
      const k=owner+'/'+d.serial+'/',end=pending.get(k+2)
      if(!end||end.data.item!==d.id||end.due!==d.until)return false
      pending.delete(k+2)
      if(changes.has(d.id)&&d.phase===0){
        const mid=pending.get(k+1)
        if(!mid||mid.data.item!==d.id||mid.id!==d.serial||mid.due>=end.due)return false
        pending.delete(k+1)
      }
    }
    for(const [id,stage] of Object.entries(ch.withdrawal||{})){
      if(!ch.addicted?.[id])return false
      if(id==='jet'&&stage==='active')continue
      const k=owner+'/'+id
      if(pending.get(k)?.data.phase!==(stage==='waiting'?1:2))return false
      pending.delete(k)
    }
  }
  return pending.size===0
}
export function validTreatmentTimers(s){
  const list=(v,fn)=>v===undefined||(array(v,4096)&&v.every(fn))
  const deadline=v=>integer(v,0,11000000)
  const ids=new Set()
  const validHistory=object(s.treatmentHistory??{})&&Object.entries(s.treatmentHistory??{}).every(([id,ts])=>
    ['repair','doctor','firstAid'].includes(id)&&array(ts,3)&&ts.every((t,i)=>integer(t,0,7e9)&&(!i||ts[i-1]<=t)))
  return validHistory&&validFuses(s)&&(s.sneakSuccess==null||typeof s.sneakSuccess==='boolean')&&
    (s.sneakDue==null||integer(s.sneakDue,0,7e9))&&
    (s.sneakCheck==null||object(s.sneakCheck)&&integer(s.sneakCheck.roll,1,100)&&integer(s.sneakCheck.skill,-500,300))&&
    integer(s.combatDifficulty??1,0,2)&&integer(s.gameDifficulty??1,0,2)&&integer(s.clockTick??0,0,599)&&integer(s.eventSerial??0,0,1e9)&&
    list(s.events2274,(e,i,a)=>object(e)&&integer(e.id,1,s.eventSerial)&&!ids.has(e.id)&&ids.add(e.id)&&
      integer(e.due,0,7e9)&&(!i||a[i-1].due<e.due||a[i-1].due===e.due&&a[i-1].id<e.id)&&
      ['fuse','recover','chem','withdrawal','radiation'].includes(e.kind)&&typeof e.owner==='string'&&object(e.data))&&
    integer(s.poisonSeconds??0,0,500)&&integer(s.radiationMinutes??0,0,59)&&
    list(s.antidoteSeconds,(v,i,a)=>integer(v,1,120)&&(!i||v>=a[i-1]))&&
    validEffects(s)&&
    list(s.radFlush,d=>object(d)&&deadline(d.at)&&(d.tick==null||integer(d.tick,d.at*600,d.at*600+599))&&[25,40,50,75].includes(d.amount))&&
    list(s.superBacklash,d=>object(d)&&typeof d.targetKey==='string'&&[3,6].includes(d.dmg)&&
      (d.seconds===undefined?deadline(d.atMin):integer(d.seconds,1,120)))&&
    list(s.chems?.radXDoses,d=>object(d)&&deadline(d.half)&&deadline(d.end)&&d.end>d.half)
}
// Only stable actor identities cross the save boundary. A caller cannot
// turn a combat record into a free move by omitting the target or order.
export function validTurn(c,s,field,zone){
  if(!c?.active||c.turnVersion!==1||c.turn!=='player'||c.action||c.queue||c.reaction||c.pendingLoot||
    c.activeEnemy||c.opening||c.bursts?.length||c.blasts?.length||!integer(c.ap,1,999)||!integer(c.round,1,1000000)||
    !integer(c.guard,0,10000)||!integer(c.freeMoveAP,0,999)||!object(c.foe)||!array(c.modes,2)||
    c.modes.length!==2||!c.modes.every(x=>integer(x,0,100)))return false
  const map=field?.visit?.here,local=field?.visit?.regions?.[map]?.actors||{}
  const party=[s.companion,...(s.party||[])].filter(Boolean)
  const ids=new Set(['@player','@foe',...party.map(t=>'@party/'+t.id)])
  if(map)for(const id of Object.keys(local))ids.add(key(map,id))
  else for(const [id,a] of Object.entries(s.npcCombat||{}))if(!zone||a.zoneId===zone)ids.add(id)
  if(c.targetId!=null&&!ids.has(c.targetId))return false
  for(const k of ['actorOrder','remaining','acted','openingPair','victims']){
    if(!array(c[k],1024)||!c[k].every(id=>ids.has(id))||new Set(c[k]).size!==c[k].length)return false
  }
  if(c.pushSpent!==undefined&&(!object(c.pushSpent)||!Object.entries(c.pushSpent).every(([id,n])=>
    c.remaining.includes(id)&&party.some(t=>'@party/'+t.id===id&&integer(n,1,t.apMax??8)))))return false
  return c.remaining.every(id=>c.actorOrder.includes(id)&&!c.acted.includes(id))&&
    Object.entries(c.damageBy||{}).every(([target,source])=>ids.has(target)&&ids.has(source))
}
export function validAutomap(areas) {
  if(areas===undefined)return true;
  const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  return record(areas)&&Object.entries(areas).every(([k,a])=>
    /^[a-zA-Z0-9_-]+@-?\d{1,2}$/.test(k)&&record(a?.rows)&&Array.isArray(a.rooms)&&
    a.rooms.every(id=>typeof id==='string'&&id.length<=160)&&
    Object.entries(a.rows).every(([y,line])=>/^\d{1,4}$/.test(y)&&typeof line==='string'&&
      line.length<=1024&&/^[01]*1$/.test(line)));
}
const deviceCapacity={geigerCounter:200,motionSensor:150}
export function validDevice(k,m){
  return Object.hasOwn(deviceCapacity,k)&&integer(m?.charges,0,deviceCapacity[k])&&
    (m.nextDrain==null||k==='geigerCounter'&&Number.isSafeInteger(m.nextDrain)&&m.nextDrain>0)
}
export function validCopies(s,items){
  const ok=(k,m)=>{
    if(Object.hasOwn(deviceCapacity,k))return validDevice(k,m)
    const w=items?.[k]?.weapon
    return integer(m?.rounds,0,items?(w?.chargeCapacity||w?.capacity||0):10000)&&
      (!m.rounds||(items?w?.ammo.includes(m.ammoType):supplies.includes(m.ammoType)))&&
      integer(m.gunMode??0,0,10)&&typeof (m.attachment??false)==='boolean'
  }
  const bag=s.bag||s.loot||{}
  for(const k of Object.keys(deviceCapacity)){
    if(s.weapons?.[k]===undefined&&s.extraLoads?.[k]===undefined)continue
    if(!bag[k]||!validDevice(k,s.weapons?.[k]))return false
  }
  if(s.loadVersion!=null&&!integer(s.loadVersion,0,1))return false
  if(s.extraLoads&&(!object(s.extraLoads)||!Object.entries(s.extraLoads).every(([k,a])=>
    array(a,Math.min(10000,(bag[k]||0)-1))&&a.every(v=>ok(k,v)))))return false
  if(s.handLoad&&(!array(s.handLoad,2)||s.handLoad.length!==2||
      !s.handLoad.every((v,i)=>integer(v,0,Math.max(0,(bag[s.hands?.[i]]||1)-1)))))return false
  const [left,right]=s.hands||[]
  if(left&&left===right&&(!s.handLoad||s.handLoad[0]===s.handLoad[1]))return false
  if(s.hands&&!s.hands.every(k=>!k||(bag[k]||0)>=Number(s.armor===k)+s.hands.reduce((sum,h,i)=>sum+(h===k?(s.reserved?.[i]||1):0),0)))return false
  return (s.drops||[]).every(d=>!d?.loads||array(d.loads,d.qty)&&d.loads.every(m=>ok(d.id,m)))
}
// A v21 Buffout dose could add up to 15 temporary HP. Never extend
// the exception past the original deadline, even if another dose overlaps.
export function validSavedHealth(s, minute=s.clockMin) {
  const ch=s.chems, end=ch?.legacyUntil?.buffout ?? ch?.active?.buffout
  const extra=ch?.tempHP?.buffout
  if (extra!=null && !(extra===15 && Number.isInteger(minute) && Number.isInteger(end) &&
      end>minute && end<=minute+360 && ch.active?.buffout>=end)) return false
  return Number.isInteger(s.hp) && s.hp>0 && Number.isInteger(s.maxHP) && s.maxHP>0 &&
    s.hp<=s.maxHP+(extra||0)
}
function validateGear(hero,root,minute){
  check(validAutomap(hero.automap),'Invalid local survey')
  check(validCopies(hero),'Invalid item copy')
  check(validTreatmentTimers(hero),'Invalid treatment timers')
  check(matchKeys(hero,[...playerKeys,'fight'])&&validSavedHealth(hero,minute)&&integer(hero.maxHP,1,999)&&
    integer(hero.caps,0,1000000)&&counts(hero.bag,supplies),'Invalid health or inventory')
  check(integer(hero.active,0,1)&&array(hero.hands,2)&&hero.hands.length===2&&hero.hands.every(id=>id===null||hero.bag[id]>0)&&
    array(hero.reserved,2)&&hero.reserved.length===2&&hero.reserved.every(n=>integer(n))&&
    (hero.armor===null||suits.includes(hero.armor)&&hero.bag[hero.armor]>0),'Hands or armor disagree with stock')
  check(integer(hero.rounds,0,12)&&['ammo','ammoAP'].includes(hero.ammoType)&&integer(hero.gunMode,0,10),'Invalid pistol')
  for(const [id,w] of Object.entries(hero.weapons||{})){
    if(validDevice(id,w))continue
    // No magazine is expected on an unloaded ordinary melee item.
    const melee=carryWeapons.includes(id)&&['brassKnuckles','spikedKnuckles','knife','combatKnife',
      'throwingKnife','sledgehammer','superSledge'].includes(id)
    check(supplies.includes(id)&&integer(w?.rounds,0,120)&&
      (melee?w.rounds===0&&w.ammoType==null:supplies.includes(w.ammoType)),'Invalid magazine')
  }
  check(object(hero.profile)&&integer(hero.profile.level,1,99)&&array(hero.traits,24)&&array(hero.perks,128)&&
    integer(hero.baseStrength,1,10)&&['','A','B','C','D'].includes(hero.appearance)&&integer(hero.poison,0,9999)&&
    integer(hero.rads??0,0,10000000),'Invalid character')
  for(const k of ['ac','dt','dr','levelUps','xpEarned','doctorUses','firstAidUses'])check(integer(hero[k],0,1000000),'Invalid '+k)
  check(object(hero.chems?.active)&&object(hero.chems?.addicted),'Invalid treatments')
  for(const k of ['drops','traps']){
    check(array(hero[k],2000),'Invalid ground records')
    for(const d of hero[k]){
      const m=root.maps.find(m=>'mapper-'+m.id===d?.zoneId)
      check(m&&pointIn(m,d)&&(k==='drops'?supplies.includes(d.id)&&integer(d.qty,1):
        ['mine','dynamite','plasticExplosives'].includes(d.id)&&typeof d.armed==='boolean'),'Invalid '+k)
    }
  }
}
const pointIn=(m,p)=>Number.isFinite(p?.x)&&Number.isFinite(p.y)&&p.x>=0&&p.y>=0&&p.x<=m.width&&p.y<=m.height
const values=(d,items,test)=>object(d)&&Object.entries(d).every(([id,v])=>items.includes(id)&&test(v,id))
function checkedRegion(region,map,tokens,save,stock){
  const id=map.id,props=new Map(map.objects.map(o=>[o.id,o]))
  const names=(map.actors||[]).map(a=>a.id)
  check(integer(region?.visits,1)&&object(region.actors)&&object(region.containers)&&object(region.doors),'Invalid region '+id)
  check(validReports(region.reports,map,save.visit.minute),'Invalid witness account on '+id)
  check(region.lastActive===undefined||integer(region.lastActive,0,save.visit.minute),'Invalid shift clock on '+id)
  const truth=v=>v===true
  check(values(region.discovered??{},map.objects.filter(o=>o.trap).map(o=>o.id),truth)&&
    values(region.serviced??{},map.objects.filter(o=>o.action).map(o=>o.id),truth)&&
    values(region.jammed??{},map.objects.filter(o=>o.lock).map(o=>o.id),v=>integer(v,1,11000000)),'Invalid device history')
  check(values(region.disarmed,map.objects.filter(o=>o.trap).map(o=>o.id),truth)&&
    values(region.unlocked,map.objects.filter(o=>o.lock).map(o=>o.id),truth)&&
    values(region.fired,(map.triggers||[]).map(t=>t.id),truth)&&validFlags(region.flags)&&
    values(region.memory,names,W.validId)&&values(region.paths,names,(r,k)=>{
      const count=map.actors.find(a=>a.id===k).patrol?.length||1
      return integer(r?.index,0,count-1)&&integer(r.seed,0,4294967295)
    }),'Missing or invalid instance on '+id)
  check(values(region.fixtures||{},map.objects.filter(o=>o.action?.change).map(o=>o.id),truth),'Invalid fixture change on '+id)
  for(const [k,d] of Object.entries(region.doors))check(props.get(k)?.door&&typeof d?.open==='boolean'&&
    typeof d.locked==='boolean'&&!(d.open&&d.locked),'Invalid saved door '+k)
  for(const [k,c] of Object.entries(region.containers))check(props.get(k)?.container&&counts(c?.bag,stock)&&counts(c.tokens,tokens)&&
    integer(c.caps)&&typeof c.opened==='boolean','Invalid saved storage '+k)
  for(const [k,d] of Object.entries(region.actors)){
    const a=map.actors?.find(a=>a.id===k)
    check(a&&matchKeys(d,actorKeys)&&pointIn(map,d)&&integer(d.hp,0,999)&&integer(d.dir,0,5)&&
      typeof d.dead==='boolean'&&d.dead===(d.hp===0)&&typeof d.hostile==='boolean'&&counts(d.loot,stock)&&integer(d.caps)&&
      (!d.weapon||weapons.includes(d.weapon)||
        a.skin==='SuperMutant'&&d.weapon===a.weapon&&oreWeapons.includes(d.weapon))&&(!d.fieldAmmo||stock.includes(d.fieldAmmo))&&(!d.dead||save.visit.deaths[k]),'Invalid saved person '+k)
  }
}
export function validateSave(save,root,reg,{campaign=false,stock=supplies}={}){
  X.safeTree(save)
  check(save.format===format&&save.version===version&&save.project===root.id&&save.revision===root.revision&&
    Number.isSafeInteger(save.updated)&&save.updated>=0,'Incompatible journey')
  const {visit:v,hero,at}=save,all=residentMaps(root,v).flatMap(m=>m.actors||[]),keys=all.map(a=>a.id),tokens=Object.keys(root.tokens||{})
  const here=X.page(root,v?.here)
  check(v?.format==='servants.visit'&&v.version===1&&v.project===root.id&&v.revision===root.revision&&
    here&&here.id===v.here&&v.regions?.[v.here]&&integer(v.minute,0,10000000)&&Number.isFinite(v.walked)&&v.walked>=0&&v.walked<5.1,'Missing current visit or time')
  check(validFlags(v.flags)&&counts(v.tokens,tokens)&&validFlags(v.rewards)&&Object.values(v.rewards).every(t=>t===true)&&
    validFlags(v.standing)&&Object.values(v.standing).every(n=>integer(n,-100,100)),'Invalid counters')
  check(values(v.seen,keys,n=>integer(n,1))&&values(v.deaths,keys,x=>x===true)&&values(v.away,keys,x=>x===true)&&
    values(v.dismissed,keys,x=>object(x)&&integer(x.hp,1,999)&&counts(x.loot,stock)&&integer(x.caps)&&
      (!x.weapon||weapons.includes(x.weapon))&&integer(x.rounds??0,0,10000)&&(!x.fieldAmmo||stock.includes(x.fieldAmmo))),'Invalid residents')
  check(values(v.journal,Object.keys(root.quests||{}),(j,k)=>stages.includes(j?.state)&&
    (!j.ending||j.state!=='open'&&Object.hasOwn(root.quests[k].endings||{},j.ending))&&integer(j.since,0,v.minute)&&
    integer(j.updated,j.since,v.minute)),'Invalid job log')
  check(values(save.shops,all.filter(a=>a.shop).map(a=>a.id),s=>
    integer(s?.caps,0,1000000)&&counts(s.bag,stock)&&
    (!restockKeys.some(k=>Object.hasOwn(s,k))||
      integer(s._baseCaps,0,1000000)&&counts(s._baseBag,stock)&&integer(s._lastRestockMin,0,v.minute))),'Invalid shop')
  check(X.coord(at?.cell)&&[-1,1].includes(at.dir)&&integer(at.row,-1,1),'Invalid player facing or address')
  // The campaign carries one fully validated Servants inventory across
  // both map families. Its regional delta must never contain another one.
  if(campaign)check(!Object.hasOwn(save,'hero'),'Unexpected regional inventory')
  else {
    validateGear(hero,root,v.minute)
    if(hero.fight)check(validTurn(hero.fight,hero,save),'Invalid or orphaned combat turn')
  }
  if(!campaign&&hero.party){
    const party=[hero.companion,...hero.party].filter(Boolean)
    check(array(hero.party,24)&&new Set(party.map(t=>t.id)).size===party.length&&party.every(c=>
      v.away[c.id]&&keys.includes(c.id)&&integer(c.hp,0,999)&&counts(c.bag,stock)&&validCopies(c)),'Invalid party')
  }
  if(!campaign&&hero.companion){
    const c=hero.companion
    check(v.away[c.id]&&keys.includes(c.id)&&integer(c.hp,0,999)&&counts(c.bag,stock)&&
      root.maps.some(m=>c.zoneId==='mapper-'+m.id&&pointIn(m,c)),'Invalid companion')
  }
  for(const [id,area] of Object.entries(v.regions)){
    const map=X.page(root,id)
    check(map&&map.id===id,'Unknown level '+id)
    checkedRegion(area,map,tokens,save,stock)
    if(reg){
      const stage=W.arrivalMap(map,v.flags)
      const changed={...stage,objects:stage.objects.map(o=>W.restoredObject(o,area))}
      const {admits}=W.survey(changed,reg)
      const taken=new Set()
      function reserve(c,reason){
        const name=c.col+','+c.row
        check(admits(c)&&!taken.has(name),reason)
        taken.add(name)
      }
      if(here.id===map.id)reserve(W.hex(map,...at.cell),'Player in solid ground')
      for(const [key,t] of Object.entries(area.actors)){
        if(t.dead)continue
        const c=W.hexAt(map,t),reason='Invalid or occupied saved position for '+key
        check(c.x===t.x&&c.y===t.y,reason)
        reserve(c,reason)
      }
    }
  }
  return save
}

export function decodeSave(text,root,reg){
  check(typeof text==='string'&&text.length>0&&text.length<=limit,'Empty or oversized save')
  const record=JSON.parse(text,(k,v)=>{
    if(typeof v==='string')check(v.length<=1200&&!/[<>\u0000]/.test(v),'Invalid text in save')
    return v
  })
  return validateSave(upgrade(X.safeTree(record),root),root,reg)
}

export function repository(root,reg,store,group='local'){
  const prefix='servants.field.'+group+'.'+root.id+'.r'+root.revision+'.'
  return slotStore(store,prefix,raw=>decodeSave(raw,root,reg))
}
export function slotStore(store,prefix,unpack,protect){
  const key=id=>prefix+id
  const raw=k=>store.getItem(key(k))
  const seen=new Map()
  function read(id){
    const value=raw(id)
    seen.set(id,value)
    if(value===null)return {}
    try{return {record:unpack(value)}}catch(e){return {error:e.message}}
  }
  function write(id,record){
    check(slots.includes(id),'Unknown slot')
    const value=JSON.stringify(record)
    // Every public write first passes the same decoder as a file import.
    unpack(value)
    const previous=raw(id)
    check(!seen.has(id)||seen.get(id)===previous,'This slot changed in another window. Reopen the save list.')
    if(previous!==null&&previous!==value){
      // A legacy campaign may share this prefix. Leave both its active
      // entry and its last recovery copy intact, even during autosave.
      protect?.(previous)
      let bak='prior.'+id
      try{unpack(previous)}catch{bak='damaged.'+id+'.'+Date.now()}
      if(protect&&raw(bak)!==null)protect(raw(bak))
      store.setItem(key(bak),previous)
    }
    store.setItem(key(id),value)
    seen.set(id,value)
  }
  function remove(id){
    check(journals.includes(id),'Only manual journals can be deleted.')
    // Compare with the bytes presented for confirmation. Do not read()
    // here, as that would accept a replacement from another window.
    const value=seen.get(id)
    check(value!=null&&raw(id)===value,'This slot changed. Reopen the save list.')
    unpack(value)
    store.removeItem(key(id))
    check(raw(id)===null,'Could not verify deletion. Reopen the save list.')
    seen.set(id,null)
  }
  return {read,write,remove,unpack,prefix,latest(report){
    const valid=[],errors=[]
    for(const id of slots){
      let slot=read(id)
      if(slot.error){report?.(slot.error);errors.push(id);slot=read('prior.'+id)}
      if(slot.record)valid.push(slot.record)
    }
    valid.sort((a,b)=>b.updated-a.updated)
    return {record:valid[0],errors}
  }}
}
