'use strict'
// Extended road legs using normal in-world contacts and F2.
exports.legs=function({ctx,n,reset,p,assert,pass,here,use,exit,save,trip,show,read,field}){
  const klamath=async()=>{
    if(here()==='supper'){
      await trip('den','den')
      await save('flour')
    }
    if(here()==='den'){
      await trip('klamath','klamath')
      await save('trail')
    }
    if(here()==='klamath'){
      await use('part-buck','three days','Leave')
      await exit('pegs')
      await exit('bath')
      await use('part-gear','fitter')
      await exit('pegs')
      await exit('stooks')
      await exit('wart')
      await save('spring')
    }
    if(here()==='wart'){
      await exit('slough')
      await use('part-hand','steam','Leave')
      await exit('auger')
      await save('pit')
    }
    if(here()==='auger'){
      await use('part-screw','lower')
      if(process.env.FIRST_LOAD==='1')await use('part-watch','Post the','spring row','#trappers','Keep')
      else await use('part-watch','Post the','keep')
      await exit('fume')
      await save('fume')
    }
    if(here()==='fume'){
      await use('part-rope','#slings','haul')
      await exit('auger')
      await exit('slough')
      await exit('wart')
      await exit('flats')
      await exit('klamath')
      const q=await save('ears')
      assert(q.state.story.klamath_grain_recovered&&q.state.story.trappers_returned===2&&!q.road.relays.klamath)
      pass('Cold spring via the fitting, both trappers out, no relay claim.',q.road.events.northAt)
      await trip('den','den')
      await save('fresh')
    }
  }
  const den=async()=>{
    if(here()==='den'){
      await use('part-hook','three days','Leave')
      await exit('slice')
      await use('miller','Take the heel')
      await exit('wharf')
      await use('part-roll','Take the payroll')
      await use('butch-hand','last job')
      await save('east')
    }
    if(here()==='wharf'){
      await exit('docket')
      await use('part-screen','splice','Leave')
      await exit('wharf')
      await exit('brand')
      await exit('cages')
      await save('pens')
    }
    if(here()==='cages'){
      const sold=process.env.COMMISSION==='yes'
      await use('part-cask','#cage',sold?'hand the drivers':'turn over the hook')
      await use('part-cut','Pry')
      await exit('flue')
      await use('part-scoot','turn')
      await exit('slice')
      await exit('den')
      const q=await save('heel')
      assert.equal(q.state.story.den_kellerman_resolved,sold?'sold':'free')
      assert.equal(!!q.road.events.packsQuiet,!sold)
      assert.equal(!!q.field.visit.tokens.writ,sold)
      assert(q.road.relays.den&&q.state.story.den_wire_cut)
      pass('Delivery, escape chute and separate wire',q.state.story.den_kellerman_resolved)
    }
  }
  const seek=async(site,x,y,to)=>{
    const a=require('./survey_driver.cjs')({...ctx,p:n.page})
    await a.chart()
    if(!await a.el(a.post(site)).isVisible()){
      await a.tap(x,y,true);await show('toward-'+site)
      await a.tap(x,y)
      const q=await a.until(site)
      if(q==='land'){
        reset(await a.field())
        const r=await save('tapped-'+site)
        assert.equal(r.road.at,site)
        return
      }
    }
    await a.go(site)
    assert.equal(await a.until(),'land')
    reset(await a.field())
    const r=await save('entered-'+site)
    assert.equal(r.road.at,site)
    // An overland survey can arrive on the north approach. Require
    // the actual crossing into the forecourt before starting the job.
    if(site==='navarro'&&r.field.visit.here==='jetty'){
      await exit('gas-stop')
      await save('north-forecourt')
    }
    assert.equal(here(),to)
  }
  const hills=async()=>{
    if(here()==='reno')await seek('hills',726,538,'bh-gate')
    if(here()==='bh-gate'){
      assert(!read().state.story.latch_joined)
      await show('gate')
      await exit('hills')
      await save('shaft')
    }
    if(here()==='hills'){
      await use('part-water','three days','Leave')
      await exit('airline')
      await exit('cubby')
      await use('part-paper','Fold')
      await use('part-draft','vent')
      await exit('hook')
      await use('part-wire','shoe','Leave')
      await exit('gunpit')
      await exit('cisterns')
      await save('water')
    }
    if(here()==='cisterns'){
      await use('part-fare','Leave')
      await use('part-rail','give half')
      const q=await save('shortfall')
      assert(!q.field.visit.flags['bh-met'])
      await use('part-open','double block')
      await use('part-fare','#voice','One of Marcus','Make room')
      await exit('rest')
      await use('part-frame','Brace','listen')
      const after=await save('load')
      assert(after.state.story.latch_joined&&after.state.story.winter_camp_lost)
      assert.equal(after.state.story.latch_response,'heard')
      pass('Original cart, no scout on arrival, two service routes, methane and caps, half water, bearer and keeper.')
    }
    if(here()==='rest'){
      await exit('cisterns')
      await exit('gunpit')
      await exit('hook')
      await exit('tailings')
      await use('part-crew','Take')
      await exit('airline')
      await exit('hills')
      await exit('bh-gate')
      await save('haul')
      await trip('reno','reno')
      await save('rooms')
    }
  }
  const reno=async()=>{
    if(here()==='reno'){
      await use('part-stalled','Work the delivery','Run the press','Leave')
      await exit('second')
      await exit('shark')
      await exit('keys')
      await use('caleb','Follow the marks','#four','Can you','Leave')
      await save('men')
    }
    if(here()==='keys'){
      if(process.env.FREE){
        await exit('outcry')
        await exit('weighing')
        await use('part-ticket','bell')
        await exit('outcry')
        await exit('keys')
        await use('part-hinge','hinge pins','Leave')
        await exit('second')
        const end=await save('paid')
        assert(end.state.story.shark_club_leased_freed&&!end.state.story.fullBroker)
        return pass('Caleb at the street bolt. Freed the crew on the bell.')
      }
      await use('part-hinge','steel key','Leave')
      await exit('shark')
      await use('levy','Hand over','#commission','Leave')
      await save('brace')
    }
    if(here()==='shark'){
      await exit('bishop')
      await use('part-desk','laundry gang','Leave')
      await use('bishop-house','Made-Man','#one-call','Leave')
      const q=await save('made')
      assert(q.state.story.fullBroker&&q.field.visit.flags['caleb-sold'])
      pass('Two distinct consignments, taken cut.',q.state.caps)
    }
  }
  const depot=async()=>{
    if(here()==='reno'){
      await exit('commercial')
      await use('part-box','shipping address','Leave')
      await save('signal')
    }
    if(here()==='commercial'){
      await trip('depot','sentry')
      await save('field')
    }
    if(here()==='sentry'){
      await show('range')
      await use('part-drain','three days','Pull up')
      await exit('grate')
      await use('part-gate','link')
      await exit('scales-in')
      await use('part-signal','Keep')
      await use('part-take','read')
      await exit('wrist')
      await use('part-beacon','Take')
      await save('parts')
    }
    if(here()==='wrist'){
      await exit('bullet')
      await use('part-lamp','Trip')
      await exit('discharge')
      await use('part-vat','Read')
      await exit('sorting')
      await exit('triage')
      await save('exam')
    }
    if(here()==='triage'){
      await field().use('part-split')
      await show('clamp')
      await field().pick(/inches. Sign|own measurement/i)
      await field().pick('Leave')
      await field().idle()
      await use('part-view','raise')
      await exit('reprint')
      await use('part-film','Thread','#frame','Take the box')
      const q=await save('box')
      assert(q.state.story.sad_triage_blackbox&&q.state.story.reclamation_clamp==='leg')
      assert(q.state.dt>=1)
      pass('Drain, brain, surgery and test footage.',q.state.dt)
    }
    if(here()==='reprint'){
      await exit('triage')
      await exit('sorting')
      await exit('bullet')
      await exit('war-room')
      await use('part-safe','both packets')
      await exit('scales-in')
      await exit('striae')
      await show('crossing')
      await exit('sentry')
      await save('unposted')
    }
    if(here()==='sentry'){
      await trip('reno','reno')
      await save('tapes')
    }
  }
  const navarro=async()=>{
    if(here()==='siding')await seek('navarro',86,457,'gas-stop')
    if(here()==='jetty'){
      await exit('gas-stop')
      await save('north-forecourt')
    }
    if(here()==='gas-stop'&&!read().field.visit.tokens.reel){
      await show('forecourt')
      await use('part-cap','three days','ladder')
      await exit('culvert')
      await use('part-siphon','chain')
      await exit('submarine')
      await exit('roster')
      await save('berths')
    }
    if(here()==='roster'){
      await use('part-order','corrected list')
      await exit('rough-sleep')
      await use('part-kit','Burn')
      await use('part-boot','receiver')
      await exit('roster')
      await exit('transfer-film')
      await use('part-roll','splice','#eleven','Compare')
      const q=await save('fuel')
      assert(q.field.visit.tokens.reel&&q.state.bag.m60&&q.state.story.navarro_lindqvist_disk)
      pass('Through the sluice, ledger, emergency kit, transfer reel, slot.',q.field.visit.tokens['shaft-code'])
    }
    if(here()==='transfer-film'){
      await exit('roster')
      await exit('submarine')
      await exit('hangar')
      await use('part-wheel','turn it')
      await exit('shore')
      await use('part-tin','meal')
      await use('part-gauge','Wait')
      await exit('submarine')
      await exit('culvert')
      await exit('gas-stop')
      await save('spray')
    }
    if(here()==='gas-stop'&&read().field.visit.tokens.reel){
      await trip('redding','platform')
      await save('west-road')
    }
  }
  const shipment=async()=>{
    if(here()==='harp'){
      const first=read(),stash=first.field.shops['g-jane']
      await field().inside('harp')
      await use('g-jane','out of town','#deposit','Buy one')
      const pack=await save('carry')
      assert.equal(pack.field.shops['g-jane'].bag.beer,stash.bag.beer-1)
      assert.equal(pack.state.caps,first.state.caps-5)
      assert.equal(pack.state.bag.beer,(first.state.bag.beer||0)+1)
      await trip('city','scales')
      await trip('modoc','supper')
      await save('unload')
    }
    if(here()==='supper'){
      const before=read(),till=before.field.shops['m-bertie']
      await field().inside('shop')
      await use('m-bertie','sent for','#buyer','Hand over')
      const paid=await save('paid')
      assert.equal(paid.field.shops['m-bertie'].bag.beer,till.bag.beer+1)
      assert.equal(paid.field.shops['m-bertie'].caps,till.caps-12)
      assert.equal(paid.state.bag.beer||0,before.state.bag.beer-1)
      assert.equal(paid.state.caps,before.state.caps+12)
      assert.equal(paid.field.visit.flags['cart-toast'],'paid')
      reset(await n.restart())
      await field().idle()
      const check=await save('receipt')
      assert.deepEqual(check.field.shops,paid.field.shops)
      assert.equal(check.field.visit.flags['cart-toast'],'paid')
      pass('Janie to Bertie. Both actual tills, carried item and receipt across restart.')
    }
  }
  const toast=async()=>{
    const first=read().field.visit
    assert.equal(first.here,'supper')
    assert(first.flags['unload-cart-toast'])
    assert(!first.rewards['errand-m-bertie'])
    await exit('barn','barn')
    await exit('supper','supper')
    await field().inside('shop')
    await use('m-bertie','Settle that','#tongs','Wait for him','Leave')
    const end=await save('tooth')
    assert(end.field.visit.rewards['errand-m-bertie'])
    assert.equal(end.field.visit.regions.supper.visits,first.regions.supper.visits+1)
    pass('Bertie remembers delivery after leaving the street, no reload credit.')
  }
  const wagon=async()=>{
    const camp=async(...options)=>{
      const io=field()
      await io.f.locator('#log').click()
      await io.pick('Make camp')
      for(const s of options)if(s[0]==='#')await show(s.slice(1));else await io.pick(s)
      await io.idle()
    }
    const first=read().state.companion
    assert.equal(first.id,'g-mort')
    const kit=cp=>[cp.hp,cp.id,cp.tactic,cp.bag,cp.weapons,cp.customArmor,cp.customWeapon]
    await camp('Walk with')
    const travel=await save('parked')
    assert(!travel.state.companion)
    assert.deepEqual(kit(travel.state.story.train.reserve[first.id]),kit(first))
    await camp('#fire','Mort ·','Stay at')
    await save('loft')
    await exit('return','shift-gate')
    const away=await save('outside')
    assert.equal(away.state.story.train.rooms['g-mort'],'harp')
    reset(await n.restart())
    await field().idle()
    await exit('harp','bunks')
    await camp('Back on the road')
    await camp('Mort ·','Take the point')
    const home=await save('road')
    assert.deepEqual(kit(home.state.companion),kit(first))
    assert(!home.state.story.train.reserve[first.id])
    assert(home.field.visit.away[first.id])
    pass('Fire · one shotgun and magazines survive the isolated loft, absence, restart and exchange.')
  }
  const porch=async()=>{
    if(here()==='debtors'){
      await exit('letters')
      await use('part-sender','Check the wall')
      await use('part-box','Ease the brass')
      const bare=await save('brass')
      assert(!bare.state.story.buzzer_joined)
      await use('part-sender','Offer a collection','#buzz','Leave')
      await exit('debtors')
      await exit('benefits')
      await exit('wicket')
      await exit('trestle')
      await exit('porch')
      await save('threshold')
    }
    const choice=process.env.DELIVER||'hand'
    const io=field()
    await io.use('part-hook')
    const approach=(await io.read()).minute
    await io.pick('Follow it')
    await show('letter')
    await io.pick(({hand:'Carry it',camp:'camp as a',lost:'forget the way'})[choice])
    await io.idle()
    const q=await save('mail')
    assert.equal(q.state.clockMin-approach,1440)
    assert.equal(q.field.visit.flags['paid-buzzer'],choice)
    reset(await n.restart())
    await field().idle()
    await exit('trestle')
    const z=await save('spur')
    assert.equal(z.state.story.buzzer_joined,choice!=='lost')
    pass('The brass box is not consent. A letter at the porch and a new address survive restart.',choice)
  }
  const court=async()=>{
    if(here()==='reno'){
      await exit('commercial')
      await exit('court')
      await save('county')
    }
    const io=field(),{wait,frames,press,f}=io
    await io.use('part-list')
    await show('groceries')
    await io.pick('Hold the lamp')
    await wait(()=>inBattle()||!modal.open&&mapperSession.visit.flags['mort-shot'])
    await frames(15)
    for(let i=0;i<16;i++){
      await wait(()=>state.hp<=0||!inBattle()||canManage())
      const info=await io.read()
      console.log('court',i,info.health,info.combat,info.dead['court-ferry'],info.dead['court-bet'])
      if(i===1)await show('salvage')
      if(!info.combat)break
      assert(info.health>0)
      await press('Space')
      await frames(7)
    }
    await io.idle()
    const dry=await save('shot')
    assert(dry.field.visit.flags['mort-shot'])
    for(const id of ['court-ferry','court-bet'])assert(dry.field.visit.regions.court.actors[id].hostile)
    assert(dry.state.companion.weapons.combatShotgun.rounds<12)
    await use('part-desk','cylinder','#wind','Tell me where')
    await exit('commercial')
    const q=await save('drawing')
    assert.equal(q.field.visit.flags['paid-g-mort'],'trees')
    pass('One shot in the flooded courthouse, one record recovered. Mort walked out.')
  }
  const steps=async()=>{
    const io=field()
    const camp=async(...options)=>{
      await io.f.locator('#log').click()
      await io.pick('Make camp')
      for(const s of options)if(s[0]==='#')await show(s.slice(1));else await io.pick(s)
      await io.idle()
    }
    if(here()==='platform'){
      if(!read().field.visit.flags.published){
        await use('ladle','Fitch works','tried to kill','Take the ladle','shorter measure','second bowl','Serve out','Look for')
        await use('vern','Trace the missing','Take it')
        await use('cassidy','Lever the pan','Leave')
        await use('vern','true reading','Leave')
        await camp('Walk with')
        await use('vern','Bring your rifle')
        await save('ready')
      }
      await camp('#burnt','Walk both','#hatch','Back to the fire','Break camp')
      await exit('siding','spur')
      await save('siding')
    }
    if(here()==='siding'){
      await exit('hoof','hoof')
      await save('gate')
    }
    if(here()==='hoof'){
      if(!read().field.visit.flags['paid-vern']){
        await use('part-road','#wire','Haul the boy')
        await use('part-stream','Boil a cloth','daylight','#two','Go ahead')
        await save('dance')
      }
      await exit('siding','spur')
      await io.inside('assay')
      await use('part-assay-balance','#pan','Use the coal hatch','Look for')
      const e=await save('coal')
      assert(e.field.visit.flags.leak&&e.field.visit.flags['assay-steps']&&e.field.visit.flags.correction)
      assert(e.state.story.train.reserve['g-mort']&&e.state.companion.id==='vern')
      pass('Mort and Vern find dry steps, treat the spike and approach the pan with both surveys.')
    }
  }
  const tradecraft=async()=>{
    const io=field(),gh=here()==='harp'
    const [room,prop,title,skill,which,minutes,phrase,repaired]=gh
      ?['wash-0','wash-0-things','Clean blankets','firstAid',5,15,'Soften','A little warmth']
      :['shop-roof1','shop-irons','Examination lamp','repair',8,9,'Flat bit','A small circle']
    const name='part-'+prop,claim='job-'+here()+'-'+prop
    await io.inside(room)
    const before=await io.read()
    await io.f.locator('#skill16').click()
    const slot=io.f.locator('[aria-keyshortcuts="'+which+'"]')
    await slot.waitFor()
    await show('hand-'+skill)
    console.log('FIELD',skill,await slot.innerText())
    await slot.click()
    await io.frames(3)
    await io.click(name,false)
    await io.wait(()=>modal.open,null,15000)
    const offer=await io.read()
    const reached=await io.f.evaluate(name=>mapperSession.zone.mapper.closeTo(mapperSession.zone.zoneProps[name],player),name)
    assert(reached)
    assert.equal(offer.options.length,2)
    await show('tradecraft')
    await io.pick(phrase)
    const done=await io.read()
    assert.equal(done.minute-offer.minute,minutes)
    assert.equal(done.xp,before.xp+4)
    await show('after')
    await io.pick('Leave.')
    await io.idle()
    const settled=await save('handwork')
    assert(settled.field.visit.rewards[claim])
    const reopen=await n.restart()
    await reopen.use(name)
    const text=await reopen.f.locator('.choices').first().evaluate(e=>e.parentElement.innerText)
    assert(text.includes(repaired),text)
    assert.equal((await reopen.read()).options.length,1)
    await reopen.pick('Leave.')
    assert.equal((await reopen.read()).xp,done.xp)
    pass('Skilldex in the field, reach, acceptance and return '+title,{walk:[before.at,offer.at],work:minutes})
  }
  const reverse=async()=>{
    const io=field()
    assert.equal(here(),'reno')
    assert.equal(read().state.profile.intelligence,1)
    assert(read().state.profile.perception>=5)
    await io.inside('shop-roof1')
    await use('part-shop-sink','#mark','Mirror know','#read','Leave.')
    const settled=await save('initials')
    assert(settled.field.visit.rewards['job-reno-shop-sink'])
    const reopen=await n.restart()
    await reopen.use('part-shop-sink')
    assert.equal((await reopen.read()).options.length,1)
    await reopen.pick('Leave.')
    assert.equal((await reopen.read()).xp,settled.state.xpEarned)
    pass('Perception on the washstand with IN 1, no second offer after a restart.')
  }
  const shortChange=async()=>{
    const io=field()
    assert.equal(here(),'harp')
    const before=read(),key='lift-g-jane',bin='part-harp-bottles'
    await io.inside('harp')
    const reach=async()=>{
      await io.f.locator('#skill16').click()
      await io.f.locator('[aria-keyshortcuts="3"]').click()
      await io.frames(3);await io.click(bin,false)
      await io.wait(()=>modal.open,null,12000)
    }
    await reach()
    await io.pick('Keep your hands')
    const no=await save('hands-off')
    assert(!no.field.visit.rewards[key])
    await reach()
    await show('chance')
    await io.pick('empty in its place')
    await io.idle()
    const result=await save('thirty')
    const taken=result.field.visit.flags[key]==='taken'
    assert(result.field.visit.rewards[key])
    assert.equal((result.state.bag.beer||0)-(before.state.bag.beer||0),+taken)
    assert.equal(result.field.shops['g-jane'].bag.beer,before.field.shops['g-jane'].bag.beer-(+taken))
    await show('crowd')
    const reopened=await n.restart()
    await reopened.f.locator('#skill16').click()
    await reopened.f.locator('[aria-keyshortcuts="3"]').click()
    await reopened.use(bin,false)
    await show('cold')
    assert.equal((await reopened.read()).options.length,1)
    await reopened.pick('Leave.')
    pass('Harp beer. Refusal, Steal, transfer, restart and no replay.',result.field.visit.flags[key])
  }
  const closeout=async()=>{
    const io=field(),before=read()
    await io.inside('harp')
    await io.use('g-jane')
    assert(!(await io.read()).options.some(t=>t.includes('meat left')))
    await io.pick('Walk away.')
    await io.idle()
    await use('g-jane','#first-price','meat left','#offer-ticket','Sell the ends','#block','Leave.')
    const r=await save('short-end')
    assert.equal(r.state.caps,before.state.caps-4)
    assert.equal(r.field.visit.flags['terms-g-jane'],'offer')
    assert.equal(r.field.shops['g-jane'].caps,before.field.shops['g-jane'].caps+4)
    assert.equal(r.field.shops['g-jane'].bag.meatJerky,before.field.shops['g-jane'].bag.meatJerky-1)
    assert.equal(r.state.bag.meatJerky,(before.state.bag.meatJerky||0)+1)
    const reopened=await n.restart()
    await reopened.use('g-jane')
    const opts=(await reopened.read()).options
    assert(opts.some(t=>t.includes('buying out of town'))&&!opts.some(t=>t.includes('meat left')))
    await reopened.pick('Walk away.')
    pass('Talk down the price. Money and stock conserved, freight remains after a restart.')
  }
  const cot=async()=>{
    const io=field(),s=read()
    assert.equal(here(),'harp')
    await io.inside('wash-0')
    const before=await io.read()
    await io.click('part-wash-0-cot',false)
    await io.frames(4)
    const after=await io.read()
    assert(after.last.join(' ').includes('A pail ring'))
    assert.deepEqual(before.at,after.at)
    assert.deepEqual(after.keys,s.field.visit.tokens)
    assert.equal(after.xp,before.xp)
    assert.deepEqual(after.bag,before.bag)
    await show('bedding')
    pass('Look in the washroom. No modal, movement, XP, supply or evidence grant.')
  }
  const relief=async()=>{
    const io=field(),shop='g-jane',key='later-terms-g-jane',bag=x=>x.field.shops[shop].bag.meatJerky
    const arriving=read()
    await io.inside('harp')
    await use(shop,'Walk away.')
    await use(shop,'meat left','Scrape the butcher','#labor','Leave.')
    const paid=await save('labor')
    assert.equal(bag(paid),bag(arriving)-1)
    assert(!paid.field.visit.flags[key])
    await n.key('F2')
    await n.click('#roadLog')
    await n.click('#roadWait')
    await show('roadbook')
    await n.click('#returnMap')
    await io.idle()
    const shifted=await save('next-shift')
    assert(shifted.field.visit.flags[key])
    assert.equal(bag(shifted),bag(arriving))
    assert.equal(shifted.state.caps,paid.state.caps)
    assert.deepEqual(shifted.state.bag,paid.state.bag)
    const reopened=await n.restart()
    await reopened.use(shop)
    const quote=await reopened.f.locator('.choices').first().evaluate(e=>e.parentElement.innerText)
    assert(quote.includes('extra strip'),quote)
    await show('payback')
    await reopened.pick('Walk away.')
    const settled=await n.quick('once')
    assert.equal(bag(settled),bag(arriving))
    pass('Labor shifts the next delivery, normal six-hour road wait and reload.',[paid.state.clockMin,shifted.state.clockMin])
  }
  const banker=async()=>{
    assert.equal(here(),'bonds')
    const io=field(),readout=()=>io.f.locator('#modal').innerText()
    const label=async(fragment,tag)=>{
      const printed=await readout()
      assert.match(printed,fragment)
      assert.doesNotMatch(printed,/\bVoss\b|Marjorie Haskell/i)
      await show(tag)
    }
    await io.use('part-hook')
    await label(/Lenora Haskell/i,'wire-slip')
    await io.pick('Compare')
    await io.pick('Leave')
    await exit('escrow')
    await io.use('voss')
    await label(/Lenora Haskell/i,'service-window')
    await io.pick('Hold up Fitch')
    await label(/advanced his fee/i,'fee')
    await io.pick('Leave')
    const r=await save('signed-fee')
    assert(r.field.visit.tokens['bank-wire']&&r.field.visit.flags['voss-fee'])
    pass('Escrow window, printed receipt and persistent admission')
  }
  return {banker,relief,cot,closeout,shortChange,reverse,tradecraft,steps,porch,court,klamath,den,hills,reno,depot,navarro,shipment,toast,wagon}
}
