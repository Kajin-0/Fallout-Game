'use strict'
// Small states for mutually exclusive actions. Keep flags explicit so a
// reader can reproduce each precondition without a cheat menu in the game.
const {fixture,window,life}=require('./life_fixture.cjs')
const stats={ST:'strength',PE:'perception',EN:'endurance',CH:'charisma',IN:'intelligence',AG:'agility',LK:'luck'}
const rooms={
  processingGate:'dose keeper cook clerk fitter walker21 stormGrate',
  processingAnnex:'sump dispatch',
  outerCourtyard:'rinse',vcDowntown:'drawerFelt'
}
function address(who) {
  for(const [name,ids] of Object.entries(rooms))if(ids.split(' ').includes(who))return name
  const found=Object.entries(window.SERVANTS_ZONES).find(([,z])=>z.zoneActors?.some(a=>a.id===who)||z.zoneProps?.[who])
  if(!found)throw Error('Unregistered person or object '+who)
  return found[0]
}
function conditions(t,r){
  const {p,s,c:{d,q}}=t
  const id=r.id,who=r.who,b=p.bag
  const one=list=>list.split(' ').includes(id)
  p.caps=Math.max(p.caps,r.cost||0)
  if(who==='dose'){s.metToma=true;b.shot=b.connarKey=1}
  if(who==='caravanScout'){s.day=2;p.clockMin+=1440}
  if(who==='pitPromoter')p.clockMin=21*60
  if(who==='tomaStacks'){s.metToma=s.tomaSaved=s.tomaSpokeStacks=true}
  if(who==='bexCistern')s.bexCisternAlly=true
  if(who==='inspectorKrell')s.heat=4
  if(who==='permitClerk')s.metLin=true
  if(who==='dornBounty')s.joraFreed=true
  if(one('foot pinch rent press'))d.pillow=1
  if(one('rent press'))d.bedTerms=1
  if(one('lung glass'))s.gaugeSeen=s.linDrain=true
  if(id==='shim')b.spear=1
  if(one('clerkPay ration hold'))s.conduitOpened=s.returnGauge=true
  if(one('filers ghostSeal')){s.raidLedgerCopied=true;b.raidLedger=1}
  if(id==='filers')s.raidLedgerDelivered=true
  if(one('wade line insulate'))s.conduitOpened=true
  if(id==='insulate')s.conduitReported=true
  if(one('warranty triage loadCold')){s.chemDilemma='smuggled';b.autoDocMeds=1}
  if(id==='warranty')d.watchIce=1
  if(id==='loadCold')s.courtyardAutoDocFixed=true
  if(id==='officialDry')s.chemDilemma='exposed'
  if(id==='ward')s.metLin=true
  if(id==='double')d.dummy=1
  if(one('roller yellow')){d.bootknife=1;s.barkusDistracted=true}
  if(one('secondBed callIt')){s.patronCharterFound=true;b.patronCharter=d.felt=1}
  if(one('spoon swallow wrist doorTeeth')){s.murderStage=1;b.probateBadge=1}
  if(id==='doorTeeth')s.valerieTrust=true
  if(id==='callIt')q.sponsor='withdraw'
  if(one('squelch dryGully'))s.ridgeTracked=true
  if(id==='redact'){b.enclaveHolodisk=1;s.haleOutcome='talked'}
  if(id==='softThumb')s.heat=2
  if(id==='plated')b.enclaveFragment=1
  if(id==='loosen')d.ringThrow=1
  if(id==='slowThrow')d.wrongCradle=1
  if(id==='redRag')d.fall=b.shot=1
  if(id==='kiln'){s.valerieTrust=true;b.smallCell=1}
  if(id==='leftHook')d.teamWrist=1
  if(id==='falseBell')d.oldBreak=1
  if(id==='breadHand')d.catchTray=1
  if(one('backLoad skid lath glisten pavers buckle proofBoot turnRail ownCut')){s.metBram=true;d.hoist=1}
  if(id==='ownCut')q.lift='backLoad'
  if(id==='carryDry')s.griggsPacified=true
  if(id==='washPay')s.conduitOpened=s.returnGauge=true
  if(id==='cot')d.breath=1
  if(id==='breath')d.cellHeat=1
  if(id==='readDye')d.spun=1
  if(id==='threadCatch')d.countBraid=1
  if(one('postage bindBill')){s.waybillFound=true;b.reddingWaybill=1}
  if(id==='rollTwin'){p.foeXP=true;s.heat=1}
  if(id==='windowSleep')d.pillow=1
  if(one('heel spread eyesFront holdUp softWear')){d.woodenFoot=1;b.whiskey=1}
  if(one('hidePurse till'))d.knotTally=1
  if(id==='bleed')s.redCaught=true
  if(one('tenOut talkOdds'))d.nines=1
  if(id==='loanInk')d.spikes=1
  if(id==='opal')b.tunnelMap=1
  if(id==='oldTag')s.tomaSaved=true
  if(id==='blindToe')d.faint=1
  if(one('floatLatch sinkFast dropSound'))d.faint=1
  if(id==='sinkFast')d.blindToe=1
  if(id==='cleanPole')d.morningPost=1
  if(id==='copperSick')b.enclaveFragment=1
  if(one('silverWrap wireLeft needle'))s.ridgeTracked=true
  if(id==='needle')d.wireLeft=1
  if(id==='silverWrap')d.seep=1
  if(id==='backRoad')b.connarHolotape=1
  if(id==='gentle')s.rep.vaultCity=1
}
function build(r,opts={}){
  const zone=address(r.who)
  const values={}
  if(r.stat)values[stats[r.stat[0]]]=Math.abs(r.stat[1])
  if(r.onlyLow||r.id==='threadCatch')values.intelligence=1
  const skills={}
  if(r.roll)skills[r.roll[0]]=42
  if(r.skill)skills[r.skill[0]]=r.skill[1]
  const traits=r.trait?[r.trait]:[]
  const t=fixture({zone,stats:values,skills,traits,roll:opts.roll??1})
  if(r.stat&&opts.badStat)values[stats[r.stat[0]]]-=Math.sign(r.stat[1])
  if(opts.badSkill&&r.skill){skills[r.skill[0]]--;if(r.alternate)skills[r.alternate[0]]=0}
  if(opts.noTrait)traits.splice(0)
  conditions(t,r)
  return {...t,zone,values,skills,traits}
}
function sample(r) {
  const {c,p,s,zone,values,skills,traits}=build(r)
  let label=c.low && r.simple||r.ask
  if(typeof label==='function')label=label(c)
  return {id:r.id,who:r.who,zone,values,skills,label,traits,
    s,bag:p.bag,caps:p.caps,clock:p.clockMin,hp:p.hp,foeXP:!!p.foeXP,maxHP:p.maxHP,companion:p.companion}
}
const gates=()=>[...life.rows.values()].filter(r=>r.stat||r.skill||r.roll||r.trait)
module.exports={gates,sample,build,conditions,address,stats}
