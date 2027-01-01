import {formerDistrict,relocateTenants} from './districts/tenants.mjs'
import {beforeStreets,beforeRepairs} from '../survey/neighbourhoods.mjs'
import {relocateField} from '../survey/addresses.mjs'
import {broker,company} from './charter/march.mjs'
import {earlier} from '../survey/edition.mjs'
import {transpose,oldRules} from '../survey/transpose.mjs'
import {printedHistory} from './charter/signatures.mjs'
import {verifyCourse} from './charter/proof.mjs'
import {reconcileHandoff} from './continuity.mjs'
import {checkSurvey,adoptSurvey} from './explore.mjs'
import {upgradeStops} from './shoulders.mjs'
import {inspectStops} from './stops.mjs'
import {inspect} from './roads.mjs'
import {validCourtyard} from './districts/courtyard.mjs'
import {residentKey} from './districts/turnout.mjs'
// A campaign owns one Servants state and two independent spatial cursors.
// It never merges inventories. A visit owns the mapper actors, doors and
// trades. The original 21 serializer still owns district NPCs and stock.
import {ensure as check,safeTree,page} from '../project.mjs'
import {integer,object,counts} from '../content.mjs'
import {validateSave,decodeSave,snapshot,slotStore,validTreatmentTimers,validCopies,validDevice,validTurn,validSavedHealth,validAutomap} from '../saves.mjs'

export const format='servants.frontier',version=1,limit=2400000
export const stageNames={city:'Vault City',field:'Frontier',route:'On the road'}
export const origins=['voluntary','raided','slaver','outsideBorn','expelled','dontRemember']
export const outcomes=['reformist','charter','citizenExam','mainframe','scandal','ncr','forged','gate','bell','chiefServant','outlaw','indentured']
const copy=x=>JSON.parse(JSON.stringify(x))
const retain=(src,keep)=>Object.fromEntries(Object.entries(src||{}).filter(([k,v])=>keep(k,v)))
const spatial=({zoneId,player})=>({zoneId,player})
export function newRoad(seed){
  return {version:1,verges:1,seed:seed>>>0,at:'city',known:{city:true},events:{},history:[],visits:{city:1}}
}
export function fromDistrict(raw,root,seed){
  check(raw?.v===21&&raw.state&&raw.player,'Expected a district save')
  const s=copy(raw.state)
  if(s.profile)s.profile.sex??=s.sex??'male'
  check(!s.combat?.active,'Finish the fight in the original game before importing.')
  return {format,version,...(root.charter===1?{charter:1}:{}),project:root.id,revision:root.revision,location:'city',
    updated:Date.now(),city:copy(spatial(raw)),state:s,road:newRoad(seed),field:null}
}
export function legacy(record){
  return {v:21,currentCast:true,label:'Northern Frontier',...copy(record.city),state:copy(record.state)}
}
export function readCampaign(raw){
  check(typeof raw==='string'&&raw.length>0&&raw.length<=limit,'Empty or oversized campaign')
  const v=JSON.parse(raw,(k,x)=>{
    check(!/[<>\u0000]/.test(k)&&k.length<=160,'Unsafe field name')
    if(typeof x==='string'&&k!=='thumb')check(x.length<=4096&&!/[<>\u0000]/.test(x),'Invalid text in campaign')
    return x
  })
  safeTree(v)
  return v
}
const within=(v,p)=>v&&Number.isFinite(p?.x)&&Number.isFinite(p.y)&&p.x>=0&&p.y>=0&&p.x<=v.width&&p.y<=v.height
// The v21 restorer copies ordered lists and the sheet does arithmetic on
// numeric skills. Reject malformed shapes while the previous slot is still
// available. Early local journeys have only a partial character sheet.
function checkDossier(s){
  const p=s.profile
  for(const [key,list] of Object.entries({traits:s.traits,perks:s.perks,history:s.history,tags:p.tags})){
    check(list==null||Array.isArray(list)&&list.every(v=>typeof v==='string'),'Invalid '+key+' list')
  }
  for(const [key,list] of Object.entries({reserved:s.reserved,modes:s.combat.modes})){
    check(list==null||Array.isArray(list)&&list.length===2&&list.every(v=>integer(v)),'Invalid '+key+' pair')
  }
  for(const key of ['strength','perception','endurance','charisma','intelligence','agility','luck']){
    check(p[key]==null||integer(p[key],0,99),'Invalid character attribute '+key)
  }
  check([p.xp,p.skillPoints,s.xpEarned,s.levelUps].every(v=>v==null||Number.isSafeInteger(v)&&v>=0),'Invalid experience record')
  check(p.skills==null||object(p.skills)&&Object.values(p.skills).every(Number.isFinite),'Invalid skill values')
}
function validateState(s,rules,root,location){
  const {items,districts,gear}=rules
  const slots=Object.keys(items)
  const place=id=>districts[id]||id?.startsWith('mapper-')&&page(root,id.slice(7))
  const bag=x=>counts(x,slots)
  check(s&&object(s.profile)&&integer(s.profile.level,1,99)&&validSavedHealth(s)&&integer(s.maxHP,1,999),
    'Missing character or invalid health')
  check(object(s.combat?.foe)&&!s.ending,'Missing combat record or game over.')
  const party=[s.companion,...(s.party||[])].filter(Boolean)
  check((!s.party||Array.isArray(s.party))&&party.length<=24&&new Set(party.map(c=>c.id)).size===party.length&&
    party.every(c=>typeof c.id==='string'&&c.id.length&&(!c.waitingZone||c.zoneId===c.waitingZone)&&
      (!c.zoneId||within(place(c.zoneId),c))&&integer(c.hp,0,9999)&&bag(c.bag||{})),'Invalid or duplicate follower')
  checkDossier(s)
  check(validAutomap(s.automap),'Invalid local survey')
  check(!s.profile.sex||['male','female','M','F'].includes(s.profile.sex),'Invalid intake record')
  check(s.profile.name==null||typeof s.profile.name==='string'&&s.profile.name.length<=64,'Invalid character name')
  check(integer(s.clockMin,0,10000000)&&integer(s.caps,0,1000000)&&bag(s.bag),'Invalid clock, money or inventory')
  check(['','A','B','C','D'].includes(s.appearance??'')&&[0,1].includes(s.active)&&
    Array.isArray(s.hands)&&s.hands.length===2&&s.hands.every(id=>id===null||s.bag[id]>0)&&
    validCopies(s,items)&&(!s.armor||gear.includes(s.armor)&&s.bag[s.armor]>0),'Invalid equipment')
  check(integer(s.rads??0,0,10000000)&&integer(s.poison??0,0,10000000),'Invalid exposure')
  check(validTreatmentTimers(s),'Invalid treatment timers')
  if(s.chems)check(object(s.chems.active||{})&&Object.values(s.chems.active||{}).every(v=>integer(v,0,11000000))&&
    object(s.chems.addicted||{})&&Object.values(s.chems.addicted||{}).every(v=>typeof v==='boolean'),'Invalid treatments')
  check(!s.story?.origin||['unverified',...origins].includes(s.story.origin),'Unknown origin')
  check(!s.story?.act1Outcome||outcomes.includes(s.story.act1Outcome),'Unknown Auction ruling')
  check(!s.story||object(s.story),'Invalid district record')
  check(validCourtyard(s.story?.courtyardStorage,items),'Invalid Courtyard inventory')
  const notes=s.story?.citizenNotes
  check(notes==null||object(notes)&&Object.entries(notes).every(([k,v])=>
    k==='fruit'?['given','taken'].includes(v):
    k==='coat'?['held','returned'].includes(v):
    k==='repair'?['beds','wash'].includes(v):
    ['pattern','hem','round','past','delivered','scan'].includes(k)&&typeof v==='boolean'),'Invalid Downtown service record')
  for(const key of ['cityDoors','townWorks','districtGrid','visitedCity']){
    const changes=s.story?.[key]
    check(changes==null||object(changes)&&Object.entries(changes).every(([k,v])=>
      /^[a-z][a-zA-Z0-9/-]{0,159}$/.test(k)&&typeof v==='boolean'),'Invalid city ledger '+key)
  }
  check(integer(s.rounds??0,0,12)&&['ammo','ammoAP'].includes(s.ammoType??'ammo'),'Invalid sidearm')
  const magazines=weapons=>{
    for(const [k,v] of Object.entries(weapons||{})){
      if(validDevice(k,v))continue
      const w=items[k]?.weapon
      const cap=w?.chargeCapacity||w?.capacity||0
      const legacyEmpty=w?.chargeCapacity&&!v?.rounds&&v?.ammoType==null
      check(w&&integer(v?.rounds??0,0,cap)&&(!cap||legacyEmpty||w.ammo.includes(v.ammoType)),'Invalid magazine for '+k)
    }
  }
  magazines(s.weapons)
  for(const owner of [s.companion,...(s.party||[]),...Object.values(s.merchants||{}),...Object.values(s.npcCombat||{}),
      ...Object.values(s.story?.courtyardStorage||{})].filter(Boolean)){
    check(validCopies(owner,items),'Invalid item copies')
    magazines(owner.weapons)
  }
  for(const key of ['drops','traps']){
    check(!s[key]||Array.isArray(s[key])&&s[key].length<=2000,'Invalid '+key)
    for(const d of s[key]||[]){
      check(within(place(d.zoneId),d)&&items[d.id]&&(key==='drops'?integer(d.qty,1):
        ['mine','dynamite','plasticExplosives'].includes(d.id)&&typeof d.armed==='boolean'),'Invalid ground item')
    }
  }
  for(const [k,t] of Object.entries(s.npcCombat||{})){
    check(districts[t.zoneId]&&residentKey(k,t,s.story?.courtBuildings)&&integer(t.hp,0,9999)&&
      typeof t.dead==='boolean'&&bag(t.loot||{}),'Invalid district resident '+k)
  }
  for(const [k,b] of Object.entries(s.merchants||{})){
    check(!k.startsWith('stall-')&&bag(b.bag||{})&&integer(b.caps??0,0,1000000),'Invalid trade goods '+k)
  }
  if(s.companion){
    const c=s.companion
    check((!c.waitingZone||c.zoneId===c.waitingZone)&&(!c.zoneId||within(place(c.zoneId),c))&&integer(c.hp,0,9999)&&bag(c.bag||{}),'Invalid companion')
    magazines(c.weapons)
  }
  const t=s.story
  if(root.charter&&(t?.train||t?.homePost)){
    const {reserve={},rooms={},gone={}}=t.train||{}
    check([reserve,rooms,gone,t.homePost||{}].every(object)&&(!t.train||t.train.reserve&&t.train.gone&&t.train.rooms),'Invalid wagon')
    const support=new Set([...(t.buzzer_joined?['buzzer']:[]),...(t.latch_joined?['latch']:[])])
    if(s.companion&&!s.companion.dead)support.add(s.companion.id)
    for(const [id,cp] of [...Object.entries(reserve),...Object.entries(t.homePost||{})]){
      check(object(cp)&&cp.id===id&&Object.hasOwn(company,id)&&!support.has(id)&&!cp.waitingZone&&!cp.downed&&
        !cp.dead&&integer(cp.hp,1,cp.maxHP)&&integer(cp.maxHP,1,999)&&bag(cp.bag)&&bag(cp.playerGiven||{})&&
        (!cp.weapon||items[cp.weapon]?.weapon)&&(!cp.customArmor||gear.includes(cp.customArmor)),'Invalid parked companion')
      check(!reserve[id]||!t.homePost?.[id]&&!gone[id],'Companion at two posts')
      magazines(cp.weapons)
      if(reserve[id])support.add(id)
    }
    for(const [id,home] of Object.entries(rooms)){
      check(support.has(id)&&s.companion?.id!==id&&!broker(id)&&(home==='harp'||home==='towels'&&t.reno_rooms),'Unsafe lodging')
      support.delete(id)
    }
    check([...support].filter(id=>!broker(id)).length<=6,'No berth')
    for(const id of support)if(broker(id))check(t.brokerBerthTaken&&t.brokerHire===id,'Wrong Writ')
  }
}
export function validate(record,root,reg,rules){
  const r=record
  check(r?.format===format&&r.version===version&&r.project===root.id&&r.revision===root.revision,
    'Campaign version or project mismatch')
  check(r.charter===undefined||r.charter===1&&root.charter===1,'This journey requires the Charter campaign.')
  check(Number.isSafeInteger(r.updated)&&Object.hasOwn(stageNames,r.location)&&object(r.state),'Invalid campaign header')
  check(within(rules.districts[r.city?.zoneId],r.city?.player),'Missing Vault City return address')
  validateState(r.state,rules,root,r.location)
  check(r.state.combat.active||r.state.combat.turnVersion===undefined,'Inactive record includes a live turn')
  if(r.state.combat.active)check(r.location!=='route'&&validTurn(r.state.combat,r.state,
    r.location==='field'?r.field:null,r.city.zoneId),'Invalid or orphaned combat turn')
  check(r.road?.version===1&&(!Object.hasOwn(r.road,'verges')||r.road.verges===1)&&integer(r.road.seed,0,4294967295)&&object(r.road.events)&&
    object(r.road.known)&&object(r.road.visits)&&Array.isArray(r.road.history),'Invalid route ledger')
  if(r.field){
    check(!('hero' in r.field)&&r.field.visit.minute===r.state.clockMin,'Duplicate player or mismatched time')
    validateSave(r.field,root,reg,{campaign:true,stock:Object.keys(rules.items)})
  }
  check(r.location!=='field'||r.field,'Missing frontier address')
  if(root.routes){inspect(r.road,r,root.routes);checkSurvey(r,root);inspectStops(root,r)}
  if(root.charter===1)verifyCourse(r)
  rules.checkRoad?.(r)
  return r
}
export function slotsFor(root,reg,rules,store,scope='release'){
  function unpack(raw){
    const record=readCampaign(raw)
    check(record.m01===undefined||record.m01===1&&root.m01===1,'Use the surveyed campaign to open this record.')
    const stock=root.m01===1&&!record.m01?earlier(root):null
    const original=stock||root
    const checkRules=formerDistrict(stock?oldRules(stock,rules):rules)
    adoptSurvey(record.road,original)
    // Early road returns could relabel the square where a hire waited
    // with the player's district. The order still carries the correct map.
    const c=record?.state?.companion
    if(c?.waitingZone&&record.location==='city'&&record.field&&c.zoneId===record.city?.zoneId&&
       c.waitingZone.startsWith?.('mapper-'))c.zoneId=c.waitingZone
    if(record?.road&&record.road.verges===undefined){
      // First prove all addresses against the earlier authored layout.
      // An invalid coordinate must never be repaired into a fresh save.
      if(record.field&&original.maps.some(m=>m.trail&&record.field.visit?.regions?.[m.id])){
        const maps=original.maps.map(m=>m.trail?{...m,objects:m.objects.filter(o=>!o.verge)}:m)
        validate(record,{...original,maps},reg,checkRules)
        upgradeStops(record.field,maps,original.maps,reg)
      }
      record.road.verges=1
    }
    if(stock){
      validate(record,stock,reg,checkRules)
      transpose(record,stock,root,reg)
      adoptSurvey(record.road,root)
    }
    let r
    try{
      r=validate(record,root,reg,formerDistrict(rules))
    }catch(error){
      if(!root.m01||!record.field||!reg)throw error
      // Only repair a blocked address after a full validation against
      // the matching previous plan, never an arbitrary imported point.
      const prior=record.streetPlan===1?beforeRepairs:record.streetPlan===undefined?
        m=>beforeStreets(beforeRepairs(m)):null
      if(!prior)throw error
      const changed=root.maps.filter(m=>prior(m)!==m&&record.field.visit?.regions?.[m.id])
      if(!changed.length)throw error
      validate(record,{...root,maps:root.maps.map(prior)},reg,formerDistrict(rules))
      for(const m of changed)relocateField(record.field,m,reg,prior(m))
      r=validate(record,root,reg,formerDistrict(rules))
    }
    if(root.m01){
      relocateTenants(r,page(root,"outer-court"))
      validate(r,root,reg,rules)
      r.streetPlan=2
    }
    if(root.charter===1){
      r.charter=1
      if(r.state.history)r.state.history=r.state.history.map(printedHistory)
    }
    // Earlier journeys marked receipt of the signed carbon in dialogue
    // but put it in the pocket only upon a second action at the desk.
    // Honour the original decision. Never claim the imprint or its XP.
    const v=r.field?.visit
    reconcileHandoff(r.road,r.state,v)
    if(v?.rewards.hearing&&['tip','bolt'].includes(v.journal['early-grave']?.ending))v.flags['fitch-spill']=true
    if(root.tokens?.carbon&&v?.rewards.hearing&&v.flags['fitch-copy']&&!v.tokens.carbon&&
       ['tip','talk','bolt'].includes(v.journal['early-grave']?.ending)){
      v.tokens.carbon=1
      if(['inhalation','riot','rail'].some(k=>v.tokens[k]))r.state.story.fitchContradictions=true
    }
    // A save from before the siding opened may already be in Modoc.
    // The journey itself, including an interrupted trip, stays intact.
    if(root.routes?.sites?.redding?.map&&r.road.visits.modoc)r.road.known.redding=true
    return r
  }
  return slotStore(store,'servants.frontier.'+scope+'.'+root.id+'.r'+root.revision+'.',unpack)
}
export function capture(live,prior,field,now=Date.now()){
  const region=field?snapshot(field,now):prior.field&&structuredClone(prior.field)
  const v=live.serialize(),state=v.state
  if(region){
    // The mapper uses a stamp for journal comparisons. Recreate it from the
    // Servants clock even if the player waited or traded back in a district.
    delete region.hero
    region.visit.minute=state.clockMin
    region.updated=now
    if(field)state.story.travelSeconds=region.visit.walked
    else region.visit.walked=state.story.travelSeconds||0
  }
  state.npcCombat=retain(state.npcCombat,(k,t)=>!t.zoneId?.startsWith('mapper-'))
  if(state.merchants)state.merchants=retain(state.merchants,k=>!k.startsWith('stall-'))
  return {...prior,...(prior.m01?{streetPlan:2}:{}),updated:now,city:field?prior.city:spatial(v),state,field:region}
}
export function importField(text,dry,root,reg,seed,district){
  const saved=decodeSave(text,dry,reg)
  check(!saved.hero.fight,'Finish the fight before importing a local journey.')
  const r=fromDistrict(district,root,seed)
  // A Dry Wells save never claims a district victory, adds a second
  // starter bag, or modifies the original four-site record.
  Object.assign(r.state,saved.hero,{clockMin:saved.visit.minute})
  r.state.profile.sex??=r.state.sex??'male'
  delete saved.hero
  for(const obj of [saved,saved.visit])Object.assign(obj,{project:root.id,revision:root.revision})
  r.field=saved
  r.location='field'
  r.road.at='wells'
  r.road.known.wells=true
  r.road.events.legacyWells=true
  return r
}

// A mapper hire dismissed while visiting a district returns to one post,
// with only what is still in their own pack after the standard handover.
export {formerCompanion} from '../handback.mjs'
