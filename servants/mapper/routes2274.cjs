'use strict'
// Ten independent starts. Character points, skills and equipment are
// purchased on screen. The aim is to leave ten different playable saves.
function sheet(name,special,tags,traits=[],appearance=0){
  return {name,special,tags:tags.split(' '),traits,appearance}
}
const people={
  diplomat: sheet('Envoy',[6,7,4,9,7,4,3],'speech barter firstAid',['goodNatured'],1),
  scientist:sheet('Flint',[4,7,4,4,10,7,4],'science repair energyWeapons',['skilled'],3),
  doctor:sheet('Stitch',[5,7,7,6,8,4,3],'doctor firstAid speech',['goodNatured'],4),
  thief:sheet('Pin',[4,7,5,4,5,10,5],'steal lockpick sneak',['finesse'],2),
  gunslinger:sheet('Draw',[5,6,5,3,6,9,6],'smallGuns bigGuns unarmed',['fastShot'],3),
  brute:sheet('Brick',[9,5,8,3,5,6,4],'unarmed meleeWeapons throwing',['heavyHanded'],2),
  simple:sheet('Palm',[8,6,8,3,1,8,6],'unarmed repair outdoorsman',['heavyHanded'],2),
  merchant:sheet('Weigh',[4,6,5,9,6,6,4],'barter speech gambling',['smallFrame'],1),
  villain:sheet('Blackcap',[7,5,5,7,5,6,5],'speech sneak smallGuns',['bloodyMess'],4),
  generalist:sheet('Spare',[6,6,6,5,6,6,5],'repair science speech')
}
const routes={
  async simple({rescue,d,visit,select,leave,show,check}){
    await rescue('whistle')
    await d.cross(195,745,'stacksTenements')
    await visit('stServant4')
    await select(/five fingers/)
    await show('five')
    await select(/More\?/)
    await select(/Tap his shoulder/)
    await leave()
    await visit('noticeBoard')
    await select(/little flag/)
    await leave()
    await visit('stServant4')
    await select(/white cloth/)
    await show('answer')
    await leave()
    await visit('stServant2')
    await select(/your bed\?/)
    await leave()
    await visit('tessaStacks')
    await select(/turn crank/)
    await show('two-shifts')
    await leave()
    await check('Hospital corner signal and bed without the ability to read',s=>
      s.profile.intelligence===1&&s.story.districtLife.outcomes.signs==='light'&&s.story.districtLife.outcomes.bed==='wringer'&&s.xpEarned===235)
    return 'reformist'
  },
  async generalist({d,check}){
    await d.workDetail()
    await check('Repair work and impounded sidearm',s=>s.story.conduitOpened&&s.armor==='jacket'&&s.rounds===2)
    return 'gate'
  },
  async brute({rescue,d,visit,select,leave,show,check}) {
    await rescue('shoulder')
    await d.cross(195,745,'stacksTenements')
    await visit('cellarHatch')
    await select(/Climb down/)
    await d.wait(()=>ACTIVE_ZONE_ID==='maintenanceTunnels')
    await visit('tunnelLurker')
    await select(/Drive the bent bolt/)
    await show('settled')
    await leave()
    await visit('tunnelCache')
    await select(/Lift the crate/)
    await leave()
    await visit('tunnelCache')
    await select(/Slip the firing cord/)
    await show('cleared')
    await leave()
    await visit('tunnelCache')
    await select(/Take the Tunnel/)
    await d.still()
    await check('Leave Griggs alive, move the platform and disarm by hand',
      s=>s.story.griggsPacified&&s.story.tunnelTrapDisarmed&&s.bag.tunnelMap&&s.bag.spear&&s.story.districtLife.acts.reeds)
    return 'gate'
  },
  async scientist({rescue,d,visit,select,show,leave,check}){
    await rescue('injection')
    await d.cross(195,745,'stacksTenements')
    await visit('cellarHatch')
    await select(/Climb down/)
    await d.wait(()=>ACTIVE_ZONE_ID==='maintenanceTunnels')
    await visit('geckoManifold')
    await select(/Quench the lamp/)
    await show('switch')
    await leave()
    await visit('geckoManifold')
    await show('locked')
    await leave()
    await check('Cut the motor. Confirm commitment on a second visit',
      s=>s.story.manifoldStatus==='sabotaged'&&s.story.districtLife.outcomes.collar==='glow')
    return 'bell'
  },
  async doctor({rescue,d,p,visit,select,show,leave,go,check}){
    await rescue('binding')
    await d.cross(195,745,'stacksTenements')
    const target=d.f.locator('[data-district-look=fire]')
    const toggle=async()=>p.mouse.click(530,310,{button:'right'})
    if(!await d.ev(()=>field.classList.contains('cmd-mode')))await toggle()
    await target.click({timeout:5000})
    await d.wait(()=>state.story.districtLife.sights?.fire)
    await show('coals')
    await toggle()
    await visit('tomaStacks')
    await select(/in the coals/)
    await leave()
    await visit('stServant2')
    await select(/put you out/)
    await select(/shoe’s built up/)
    await leave()
    await go('outerCourtyard')
    await visit('followersMedic')
    await select(/Any work here/)
    await show('stool')
    await leave()
    await go('stacksTenements')
    await visit('stServant2')
    await select(/seated job/)
    await show('seated')
    await leave()
    await check('Keep the shot, tend the fire, find seated work',
      s=>s.bag.shot===1&&s.story.districtLife.acts.badTea&&s.story.districtLife.acts.linSeat&&s.story.districtLife.outcomes.bed==='morgue')
    return 'reformist'
  },
  async merchant({rescue,go,visit,leave,select,rest,show,check}){
    await rescue('laundry')
    await go('outerCourtyard')
    await visit('courtyardTrader')
    await leave()
    await visit('caravanMira')
    await select(/same sacks twice/)
    await show('unloading')
    await leave()
    await visit('courtyardTrader')
    await select(/freight weights/)
    await show('road')
    await leave()
    await rest('morning')
    await leave()
    await visit('caravanScout')
    await select(/Pay the loader/)
    await show('pounds')
    await leave()
    await go('stacksTenements')
    await rest('4')
    await leave()
    await go('outerCourtyard')
    await visit('courtyardTrader')
    await select(/charging for the stones/)
    await show('cartage')
    await leave()
    await check('Loader paid on day two. Hear about her new cartage rate on return',s=>
      s.story.day===2&&s.story.districtLife.outcomes.freight==='weighedIn'&&
      s.story.districtLife.acts.voucher&&s.story.districtLife.acts.localHaul&&s.caps===12)
    return 'reformist'
  },
  async thief({rescue,d,go,visit,leave,select,show,check}){
    await rescue('injection')
    await d.cross(195,745,'stacksTenements')
    // The shortest line from the lower path skirts the rag nest.
    await d.key('s')
    await d.f.locator('[aria-keyshortcuts="1"]').click()
    await d.wait(()=>state.sneak)
    await visit('stServant2')
    await select(/put you out/)
    await leave()
    await go('outerCourtyard')
    await d.click([524,371])
    await d.still()
    await visit('barracksServant')
    await select(/brass peg off/)
    await show('peg')
    await leave()
    const took=await d.ev(()=>state.story.districtLife.acts.pinch===1)
    await visit('barracksServant')
    await select(took?/I took the peg/:/gone for the peg/)
    await show('tub')
    await leave()
    await go('stacksTenements')
    if(!await d.ev(()=>state.sneak)){
      await d.key('s')
      await d.f.locator('[aria-keyshortcuts="1"]').click()
    }
    await visit('stServant2')
    await select(took?/How’s your roommate/:/shoe’s built up/)
    if(!took)await select(/seated job/)
    await show('after')
    await leave()
    await check('One natural attempt. Make amends and account for both beds',s=>
      took?s.story.districtLife.outcomes.bed==='hem'&&!s.story.districtLife.acts.pegHeld:
      s.story.districtLife.acts.runSoap&&s.story.districtLife.outcomes.bed==='morgue')
    return 'reformist'
  },
  async villain({rescue,d,meet,select,show,leave,check}){
    await rescue('injection')
    await d.packUse('connarKey',/^Use$/i)
    await d.wait(()=>!player.moving&&!motion20&&state.story.lockerUnlocked)
    await d.click('cache')
    await d.take()
    await meet('clerk')
    await select(/cells organizing/)
    await show('offer')
    await select(/Hand over Connar/)
    await show('names')
    await select(/Pocket the 150/)
    await meet('cook')
    await d.wait(()=>pane.innerText.includes('two of Tessa'))
    await show('price')
    await leave()
    await check('Earn clearance, give up the ledger, lose the kitchen',
      s=>s.story.chiefServant&&s.story.marshAlienated&&!s.bag.connarLedger&&s.bag.downtownPass&&s.caps>=165)
    return 'chiefServant'
  },
  async gunslinger({rescue,meet,go,visit,select,show,leave,check}){
    await rescue('injection')
    await meet('keeper')
    await select(/wear at the mouth/)
    await show('holster')
    await leave()
    await meet('keeper')
    await select(/crew weapon/)
    await show('detail')
    await leave()
    await go('outerCourtyard')
    await visit('courtyardTrader')
    await select(/on my cuff/)
    await show('bluing')
    await leave()
    await visit('courtyardTrader')
    await select(/long boxes/)
    await show('barrels')
    await leave()
    await check('Read the holster, sort returned pieces and identify missing hardware',s=>{
      const a=s.story.districtLife.acts
      return a.polished&&a.lug&&a.blued&&Math.abs(a.strapLine)===1&&!!s.story.annexAccess===(a.strapLine===1)&&s.caps===19
    })
    return 'reformist'
  },
  async diplomat({rescue,d,go,visit,select,show,leave,check}){
    await rescue('binding')
    await d.cross(195,745,'stacksTenements')
    await visit('tomaStacks')
    await select(/Stay safe/)
    await visit('tessaStacks')
    await select(/folding the same dress/)
    await leave()
    await visit('stServant2')
    await select(/put you out/)
    await select(/If I see Mrs/)
    await show('conditions')
    await leave()
    await go('outerCourtyard')
    await visit('innerGateGuard')
    await select(/Lot #09 estate summons/)
    await show('petition')
    if(await d.ev(()=>state.story.downtownCleared)){
      await select(/Take Inner Day Pass/)
      await go('vcDowntown')
      await visit('dtCitizen2')
      await select(/stand her rent/)
      await show('ten-nights')
      await leave()
      await visit('deputyRook')
      await select(/Put me on the record/)
      await select(/Sign the NCR/)
      await check('Room guaranteed without a bond, affidavit on file',s=>
        s.story.districtLife.outcomes.bed==='rent'&&s.story.rookBriefed&&s.bag.downtownPass)
      return 'ncr'
    }
    await leave()
    await go('stacksTenements')
    await visit('tessaStacks')
    await select(/two hours at the wringer/)
    await leave()
    await check('Denied at the checkpoint. Pay in time instead',s=>s.story.heat>0&&s.story.districtLife.outcomes.bed==='wringer')
    return 'reformist'
  },
}
module.exports={people,routes}
