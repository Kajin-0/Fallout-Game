'use strict'
// Small states for mutually exclusive actions. Keep flags explicit so a
// reader can reproduce each precondition without a cheat menu in the game.
const {fixture,window,life}=require('./life_fixture.cjs')
const stats={ST:'strength',PE:'perception',EN:'endurance',CH:'charisma',IN:'intelligence',AG:'agility',LK:'luck'}
const rooms={
  processingGate:'dose keeper cook clerk fitter walker21 stormGrate annexNoise',vcSpittoon:'loadedDice',
  processingAnnex:'sump dispatch',
  outerCourtyard:'rinse',vcDowntown:'drawerFelt'
}
function address(who) {
  for(const [name,ids] of Object.entries(rooms))if(ids.split(' ').includes(who))return name
  const residents=window.SERVANTS_TENANTS
  if(residents.zoneActors.some(a=>a.id===who)||residents.zoneProps[who])return 'stacksTenements'
  const found=Object.entries(window.SERVANTS_ZONES).find(([,z])=>z.zoneActors?.some(a=>a.id===who)||z.zoneProps?.[who])
  if(!found)throw Error('Unregistered person or object '+who)
  return found[0]
}
function conditions(t,r){
  const {p,s,c:{d,q}}=t
  const id=r.id,who=r.who,b=p.bag
  const one=list=>list.split(' ').includes(id)
  if(r.standing)s.rep[r.standing[0]]=r.standing[1]===-10?r.standing[2]:r.standing[1]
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
  if(id==='slowThrow'){d.wrongCradle=1;t.c.book.due={cradle:p.clockMin+120}}
  if(id==='redRag')d.fall=b.shot=1
  if(id==='kiln'){s.valerieTrust=true;b.smallCell=1}
  if(id==='leftHook')d.teamWrist=1
  if(id==='falseBell')d.oldBreak=1
  if(id==='breadHand')d.catchTray=1
  if(who==='packRail'||one('backLoad skid lath glisten pavers buckle proofBoot turnRail ownCut')){s.metBram=true;d.hoist=1}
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
  if(one('barStock pocketDial glassPay chipClamp fileBite'))s.valerieTrust=true
  if(id==='barStock')b.wrench=1
  if(one('pocketDial glassPay')){d.blownGlass=1;b.smallCell=1}
  if(one('chipClamp oldWax'))d.shipNoise=1
  if(id==='fileBite')d.strapVial=1
  if(id==='feedBack'){d.lampScout=1;s.murderStage=1;b.probateBadge=1}
  if(id==='library')s.ardenVaultLogRead=true
  if(id==='shortList'){b.waterChipRelic=1;s.waterChipsFound=true}
  if(one('hospitalBid clinicStamp'))d.fileBite=1
  if(id==='cutMate'){b.cellKey=1;t.c.book.pockets={castKey:'held'}}
  if(id==='deadSeal'){s.raidLedgerCopied=true;b.raidLedger=1}
  if(id==='rightHand'){s.valerieTrust=true;d.windows=1}
  if(id==='mirrorLock')s.barkusDistracted=true
  if(id==='backShelf'){d.blownGlass=1;s.valerieTrust=true}
  if(id==='guiltLoad'){s.metBram=true;d.hoist=1}
  if(id==='kinPay'){s.waybillFound=true;b.reddingWaybill=1}
  if(id==='glassFraud')d.strapVial=1
  if(r.thread&&r.from){t.c.book.threads={[r.thread]:r.from};d[r.from]=1}
  if(id==='brickRefused')d.pillow=d.bedTerms=1
  if(id==='secondFee')d.kin=1
  if(one('wardPardon corroborate')){s.murderStage=1;s.murderClues={doorLog:true,knife:true};b.probateBadge=1;d.askedFirst=1}
  if(one('ownName hisName')){s.patronCharterFound=true;b.patronCharter=d.felt=1}
  if(id==='weighHouse')d.lug=1
  if(one('weighedIn payPave shutUp')){s.metBram=true;d.hoist=d.polished=1;q.lift='roundTrip'}
  if(id==='welt')d.fitLoop=1
  if(id==='forty')d.loanInk=1
  if(id==='leadToe'){d.poacher=b.spear=1}
  if(one('sellBlue dummyRound washDose wrongCow billEye')){
    const tip={sellBlue:'blueGlass',dummyRound:'testRound',washDose:'nightDose',wrongCow:'tallBottle',billEye:'blueGlass'}[id]
    t.c.book.pockets={[tip]:'held'};d[tip]=1;Object.assign(b,r.take)
  }
  if(id==='receiptAsh')d.deadSeal=1
  if(one('stolenHeart paidPart')){d.backShelf=1;s.valerieTrust=true}
  if(id==='jockey')d.talkOdds=b.jet=1
  if(id==='nameLoader')q.freight='payPave'
  if(id==='informCot')d.cot=1
  if(id==='toeDebt')s.tomaSaved=s.tomaSpokeStacks=true
  if(id==='darkWalk')d.hideEyes=1
  if(id==='lateWatch')s.downtownCleared=true
  if(id==='oneShirt')b.soda=1
  if(id==='sendBoots')d.bellHush=1
  if(id==='onProbation')b.shot=1
  if(id==='otherSignature')d.clothBook=1
  if(id==='countFair'){s.metBram=true;d.hoist=1;q.lift='roundTrip'}
  if(one('freightLien openBarrel')){s.raidLedgerCopied=true;b.raidLedger=1}
  if(id==='bearStamp'){s.murderStage=1;b.probateBadge=1}
  if(id==='publicName'){s.bountyWaybill=true;d.postage=1}
  if(id==='bearRefusal'){d.bearShoe=b.reddingWaybill=1;s.waybillFound=true}
  if(id==='slingAway')b.smallCell=1
  if(one('keepNames shield readCopy')){b.enclaveHolodisk=1;s.haleOutcome='talked'}
  if(id==='readCopy')d.shield=1
  if(id==='cutMast')d.seep=1
  if(id==='newPockets')s.caughtBy={fitter:true}
  if(one('toolBond chalkPeace callBack')){
    const [k,z,target]={
      toolBond:['griggs','maintenanceTunnels','tunnelLurker'],
      chalkPeace:['red','vcSpittoon','redGambler'],
      callBack:['corporal','vcPerimeterRidge','haleEnclave']
    }[id]
    p.npcCombat={[z+':'+target]:{id:target,zoneId:z,hostile:true,watch:true,hp:30,maxHP:30}}
    t.c.book.challenges={[k]:true}
    if(id==='chalkPeace'){s.redCaught=true;b.whiskey=1}
    if(id==='callBack')s.ridgeTracked=true
  }
  if(one('bedTerms ditch wringer linSeat'))d.pillow=1
  if(id==='bedded')d.pillow=d.pegHeld=1
  if(id==='hem')d.pillow=d.pegHeld=1
  if(id==='winter')d.pillow=d.bedTerms=1
  if(id==='morgue')d.pillow=d.foot=1
  if(id==='warmTowel'){q.bed='wringer';t.c.book.bathVote=p.clockMin}
  if(id==='frontDoor')q.bed='rent'
  if(one('halfHem dresserMet pegSeal'))q.bed='hem'
  if(id==='seam')s.metMarta=true
  if(id==='fare')q.awning='laundry'
  if(id==='splitBlanket')t.c.book.dresserToldMira=true
  if(one('lateCount pointAtFive')){s.day=2;p.clockMin+=1440}
  if(one('touchBell light testPipe watchRags whitePaint tether spite duty chalkFlag'))d.countKnuckles=1
  if(one('light whitePaint tether duty'))d.testPipe=1
  if(id==='light')d.whitePaint=1
  if(id==='pointAtFive')q.signs='light'
  if(id==='chalkFlag')d.touchBell=1
  if(id==='cross')d.runner=1
  if(id==='receipts')d.lien=1
  if(id==='hotWater')d.boiler=1
  if(one('pegSeal readAloud')){s.raidLedgerCopied=true;b.raidLedger=1}
  if(id==='sixReturns')d.sixEmpty=1
  if(one('felt askedFirst pegMatch withdraw')){s.patronCharterFound=true;b.patronCharter=1;if(id!=='felt')d.felt=1}
  if(id==='tab'){s.murderStage=1;b.probateBadge=1}
  if(id==='twoHandles')d.myHands=1
  if(id==='longTooth'){s.conduitOpened=true;d.darkHand=1}
  if(id==='hotPalm'){s.gaugeSeen=s.linDrain=true;d.redHand=1}
  if(id==='wetPrint')d.mouseTrack=1
  if(id==='bearing')d.plated=1
  if(one('hoist roundTrip gotMine thumbStone wetStones localHaul'))s.metBram=true
  if(one('roundTrip wetStones'))d.hoist=1
  if(id==='gotMine')q.freight='ownCut'
  if(id==='thumbStone')q.freight='shutUp'
  if(id==='wetStones')d.glisten=1
  if(id==='localHaul'){q.freight='weighedIn';d.voucher=1}
  if(id==='reeds')d.carryDry=1
  if(id==='underSheets'){s.barkusDistracted=true;d.cot=1}
  if(id==='wrongPair')d.sock=1
  if(id==='tack')d.cotton=1
  if(id==='clampIn')d.chipClamp=1
  if(one('noQuestions admitDose drinkBack')){
    const tip={noQuestions:'testRound',admitDose:'nightDose',drinkBack:'tallBottle'}[id]
    t.c.book.pockets={[tip]:'held'};d[tip]=1;Object.assign(b,r.take)
  }
  if(id==='thirstPaid')d.payTongue=1
  if(id==='dayMark')d.sightWires=1
  if(id==='eyesWest')d.shade=1
  if(id==='runSoap')s.caughtBy={barracksServant:true}
  if(id==='tillSpring')s.metCurtis=true
  if(id==='paidSalt')d.tillSpring=1
  if(who==='joraStacks'&&!r.accounts){
    s.joraFreed=true;s.dornResolved='withdrawn'
    q.hunter={burnCard:'splitPot',tellKin:'secondFee',safeAngle:'backstop'}[id]
  }
  if(id==='pouch'){s.murderStage=1;s.murderClues={doorLog:true,knife:true,autopsy:true};s.patronCharterFound=true;b.patronCharter=d.felt=1}
  if(id==='mirrorType')d.pillow=d.bedTerms=1
  if(id==='secondShift')d.pillow=1
  if(id==='footCloth')d.evens=1
  if(one('counterbag underBed')){s.metBram=true;d.hoist=1}
  if(id==='reliefList')s.tomaSaved=s.tomaSpokeStacks=true
  if(id==='unspool')d.shipNoise=1
  if(id==='steadyLatch')s.griggsPacified=true
  if(id==='rinsePattern'){s.murderStage=1;b.probateBadge=1}
  if(id==='warmLine')d.twoBeats=1
  if(r.sight)t.c.book.sights={[r.sight]:true}
  if(id==='spareLatch'){s.annexLoudBreak=s.vanceConfrontedLoud=s.returnGauge=true;b.wrench=1}
  if(id==='breadTin')s.redCaught=true
  if(id==='halfFare'){q.awning='laundry';s.tomaSaved=true}
  if(id==='piecemeal')d.pillow=d.bedTerms=1
  if(id==='reckoning')q.bed='piecemeal'
  if(id==='lastPost')s.ridgeTracked=true
  if(id==='courierRate'){q.hunter='secondFee';s.joraFreed=true;s.dornResolved='withdrawn'}
  if(id==='pullLeft')s.metBram=true
  if(id==='bearCart'){s.murderStage=1;b.probateBadge=1}
  if(one('looseChange redSaddle'))s.metBram=true
  if(id==='dustPan'){s.day=2;p.clockMin+=1440}
  if(r.prior){
    const prior=life.rows.get(r.prior)
    conditions(t,prior)
    d[r.prior]=1
    t.c.book.heard={[r.prior]:p.clockMin}
    p.clockMin+=r.wait
    t.c.met[who]={count:1,at:p.clockMin-r.wait}
  }
  if(r.lost){
    const [id,zoneId]=r.lost,key=zoneId+':'+id
    ;(p.npcCombat??={})[key]={id,zoneId,key,dead:true,hp:0,maxHP:30,isNpc:true}
  }
  if(id==='dryWatch')d.pillow=1
  if(id==='mourningWax'){s.raidLedgerCopied=s.raidLedgerDelivered=true;b.raidLedger=1}
  if(id==='singleFile'){s.conduitOpened=true;b.tunnelMap=1}
  if(id==='threeKnocks')s.manifoldStatus='sabotaged'
  if(id==='nightWindow'){s.chemDilemma='smuggled';b.autoDocMeds=1;s.returnGauge=true}
  if(id==='lostCourier')s.conduitOpened=s.returnGauge=true
  if(id==='lastCarrier'){s.haleOutcome='talked';b.enclaveHolodisk=1}
  if(id==='sealedAffair'){s.murderStage=1;s.murderClues={doorLog:true,knife:true,autopsy:true};b.probateBadge=1}
  if(id==='makeWeight'){s.day=2;p.clockMin+=1440;s.metBram=true;d.hoist=1;q.freight='missed';q.lift='backLoad'}
  if(r.fromPerson){
    conditions(t,life.rows.get(r.fromPerson))
    d[r.fromPerson]=1
  }
  if(id==='northBoot'){s.day=2;p.clockMin+=1440}
  if(id==='harness'){s.haleOutcome='talked';b.enclaveHolodisk=1}
  if(r.accounts){
    for(const k of r.accounts)d[k]=1
    if(id==='allOrNone'){s.joraFreed=true;s.dornResolved='withdrawn';q.hunter='splitPot'}
    if(id==='saleLesson')s.valerieTrust=true
    if(id==='scopeAfter'){s.haleOutcome='talked';b.enclaveHolodisk=1}
    if(id==='falseSum')q.freight='weighedIn'
    if(id==='thinBed'){d.cot=1;s.metLin=true}
    if(id==='secondShiftPeg')q.bed='wringer'
  }
  if(r.lesson){
    p.profile??={level:1,skills:{}}
    const idToFlag={sightLesson:'conduitReported',matLesson:'pitRank',arcLesson:'martaLedgerShown',
      foldLesson:'returnGauge',treadLesson:'raidLedgerDelivered',wireLesson:'tunnelTrapDisarmed',
      honestLesson:'redCaught',windLesson:'cassDrinkShared',earLesson:'citizenshipAttempted'}
    if(idToFlag[id])s[idToFlag[id]]=1
    if(id==='traceLesson'){s.metBram=true;d.hoist=1;q.freight='weighedIn';q.lift='pavers'}
    if(id==='cellLesson'){s.bosRecognized=true;s.rep.bos=2}
    if(id==='reachLesson'){s.pellLedgerShown=true;b.wrench=1}
    if(id==='chartLesson')s.metPhyllis=s.vault8Access=true
    if(id==='slideLesson')s.metDrTroy=s.vault8Access=true
    if(id==='cuffLesson')s.skeevDeal='badPass'
    if(id==='beamLesson'){s.metBram=true;d.hoist=1;q.lift='pavers'}
    if(id==='viseLesson'){s.valerieTrust=true;b.wrench=1}
    if(id==='wardLesson'){s.valerieTrust=true;b.connarKey=1}
  }
  if(r.rumor)d[r.rumor]=1
  if(r.failed){
    conditions(t,life.rows.get(r.failed))
    d[r.failed]=-1
    if(id==='torchPost')b.smallCell=1
    if(id==='pinkMatter')s.jammed={drawer09:true}
    if(id==='unwind')s.griggsPacified=true
    if(id==='ownUp')s.burned={kinPay:true}
    if(id==='backStitch')s.caughtBy={barracksServant:true}
  }
  if(id==='loanReturn')d.rentRelay=1
  if(r.worn){
    p.armor=r.worn==='suit'?null:r.worn
    if(p.armor)b[p.armor]=1
    if(id==='liftPalm')d.countKnuckles=1
    if(id==='cutRivet'){
      s.dornResolved='duel'
      p.npcCombat={'vcSpittoon:dornBounty':{id:'dornBounty',zoneId:'vcSpittoon',dead:true,hp:0}}
    }
  }
  if(r.after){
    const result=life.rows.get(r.after)
    q[result.quest]=result.id
    if(id==='dryRibbon')s.rookBriefed=true
    if(id==='badHarness')s.haleOutcome='talked'
    if(id==='visitorDebt')s.joraFreed=true
    if(id==='openSeat'){s.murderStage=2;s.murderOutcome='exposed'}
  }
  if(id==='gentle')s.rep.vaultCity=1
}
function build(r,opts={}){
  const zone=address(r.who)
  const values={}
  if(r.id==='breadTin')values.perception=7
  if(r.stat)values[stats[r.stat[0]]]=Math.abs(r.stat[1])
  if(r.onlyLow||r.id==='threadCatch')values.intelligence=1
  const skills={}
  if(r.lesson)skills[r.lesson.skill]=r.lesson.limit-4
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
  const prepared=build(r.after?life.rows.get(r.after):r)
  if(r.after&&!prepared.choose(r.after)?.success)throw Error('Missing prerequisite '+r.after)
  const {c,p,s,values,skills,traits}=prepared,zone=address(r.who)
  let label=c.low && r.simple||r.ask
  if(typeof label==='function')label=label(c)
  return {id:r.id,who:r.who,zone,values,skills,label,traits,armor:p.armor,lead:r.lead,lesson:r.lesson,cost:r.cost,minutes:r.minutes,
    s,npcCombat:p.npcCombat,bag:p.bag,caps:p.caps,clock:p.clockMin,hp:p.hp,foeXP:!!p.foeXP,maxHP:p.maxHP,companion:p.companion}
}
const gates=()=>[...life.rows.values()].filter(r=>r.stat||r.skill||r.roll||r.trait||r.standing)
const standalone=()=>[...life.rows.values()].filter(r=>!r.thread)
module.exports={standalone,gates,sample,build,conditions,address,stats}
