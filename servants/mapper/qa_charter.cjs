'use strict'
// Inputs only. With no archive, start a fresh Intake. To recheck a part
// of the road, supply a real exported save and mark that trial a branch.
// Do not use dev placement, scripted clock grants or write to the state.
const {north,entry}=require('./north_driver.cjs')
const {boot}=require('./checks.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx
  let p=ctx.p,n=north(ctx)
  const role=process.env.BUILD_ROLE
  const trial=process.env.FIRST_LOAD==='1'
  const laundry=process.env.WASH_SLIP==='1'
  if(laundry)assert(role==='simple'&&process.env.CHARTER==='A'&&!trial)
  assert(!entry.includes('dev')&&(entry.includes('?f06=1')||entry.includes('?m01=1')))
  let io,record
  const save=async tag=>{
    record=await n.quick(tag)
    const {state:s,road:r,field:g}=record
    console.log('SAVE',tag,r.at,g?.visit.here,s.clockMin,s.hp,s.caps,s.xpEarned,s.profile.level)
    return record
  }
  const show=tag=>n.show(tag)
  const restartAct=async tag=>{
    if(process.env.RESTART_ACTS!=='1')return
    const a=await save(tag)
    io=await n.restart()
    p=n.page
    const b=await save(tag+'-reopened')
    for(const k of ['profile','appearance','traits','armor','hp','bag','hands','rounds','caps','xpEarned','clockMin'])
      assert.deepEqual(b.state[k],a.state[k],tag+' · '+k)
    for(const k of ['here','deaths','flags','rewards','tokens','journal'])
      assert.deepEqual(b.field.visit[k],a.field.visit[k],tag+' · '+k)
    assert.equal(a.road.filed,b.road.filed)
    assert.equal(a.road.at,b.road.at)
    pass('Complete browser restart at '+tag,b.field.visit.here)
  }
  // Follow the shorter choices that the game actually offers to Palm.
  const short={
    'shorter measure':'Little for all','Trace the missing':'Count tins','Lever the pan':'Tip it up',
    'Sit on the weigh pan':'Me heavy','Wind the chain':'Take chains off','Seat the cylinder':'Press thumb',
    'get out':'Sister safe','Work the delivery':'Stay. Four days','Drop the ramp':'Let men out',
    'Give Una':'Two keys','Try the chime notes':'Tap, tap','Play the dumbwaiter':'Tap, tap',
    'Lift the drum':'Take paper','set the winch':'Pull chain','Cross on':'Feet quiet',
    'Pay the air':'Give $3','watermarked':'Take it','Warm her mitten':'Warm her hand',
    'Turn again':'Corn?','my name':/who pick me|show me the refusals/i,'Seat the counterfoil':'Let me down',
    'soup pails':'Bring soup'
  }
  const use=async(id,...answers)=>{
    console.log('CONTACT',id)
    await io.use(id)
    for(const label of answers){
      if(typeof label==='string'&&label.startsWith('#'))await show(label.slice(1))
      else await io.pick(role==='simple'&&Object.hasOwn(short,label)?short[label]:label)
    }
    await io.idle()
  }
  const exit=async(to,id='to-'+to)=>{
    console.log('CROSS',to,id)
    await io.exit(id,to);await io.idle()
  }
  const trip=async(to,id)=>{io=await n.travel(to,id)}
  const start=async()=>{
    if(role){
      const {p:next,d,vote}=await require('./qa_lives.cjs').intake(ctx,role)
      p=next;n=north(ctx,p)
      await d.key('F2')
      const {rulings}=await import('./frontier/bond.mjs')
      await d.pick(rulings[vote][4])
      io=await n.field()
      await io.idle()
      const gate=await save('scales')
      assert.equal(gate.state.story.act1Outcome,vote)
      assert.equal(gate.road.filed,gate.state.clockMin)
      assert(!gate.road.known.wells)
      pass('F2 after the auction',gate.road.events.bond)
      await n.certificate(io)
    }else{
      const d=await n.districtStart()
      await n.summons(d)
      await n.certificate(await n.hearing(d))
    }
    await restartAct('road-begins')
    await wells()
  }
  const wells=async()=>{
    await trip('wells','yard')
    await io.inside('bay')
    await io.use('dw-socket')
    await io.pick('Who keeps paying');await io.pick('trace it');await io.pick('Show me your stock')
    const select=sel=>io.f.locator(sel).first()
    await select('[data-madd=ammo]').click()
    if(await select('#b21-qty-input').count()){
      await select('#b21-qty-input').fill('1')
      await select('#b21-qty-ok').click()
    }
    await select('#b21-bal').click()
    await select('#b21-offer').click();await select('#b21-done').click()
    await io.idle()
    await io.door('cage-front-2')
    await io.inside('cage')
    await use('part-cage-keybox','Take everything')
    await save('purchased')
    await trip('city','scales')
    await trip('gecko','meter')
    await use('g-beth','wrong with the tap','Leave')
    await use('part-taps','Count the dry','Leave')
    await use('part-count','Pull out the bent','Leave')
    await use('part-wicket','Push the bent','Fill the public','Leave')
    await exit('harp','wash-steps')
    await use('g-tess','Beth’s sending','Leave')
    await use('g-mort','going far','Bring your gun')
    await save('shift')
  }
  const gecko=async()=>{
    if(role){
      await io.inside('harp')
      await use('g-jane','pay in water','Leave')
    }
    await exit('return','shift-gate')
    if(!record.state.bag.wrench){
      await io.inside('stores')
      await use('part-stores-odds','Take everything')
    }
    await io.inside('brake')
    await use('part-brake-stand','Rub a little','Leave')
    await use('g-gull','cut the pin','Charge it','Leave')
    await exit('hall','turbine')
    await use('part-tape','Split the tape','Leave')
    await use('g-dottie','Trace the cold','Leave')
    await exit('white','rail')
    await use('part-watch','Take the watch','Leave')
    await exit('sector','down')
    await use('part-glass','Wipe','Leave')
    await use('part-glass','Pass my wrench','Leave')
    await use('part-wheel','#wheel','Wheel it open','Leave')
    await use('part-tap','Send occupied','Leave')
    await use('part-call','Night shift','Leave')
    await exit('return','wet')
    const sample=await save('gecko')
    assert.equal(sample.field.visit.tokens['map-one'],1)
    assert.equal(sample.road.deadline,sample.road.base+3)
    pass('Intact impression, leased shift, pressure release and relay')
  }
  const pact=async()=>{
    await use('part-cart','Sign on','Give Vault','Leave')
    await exit('hall','turbine')
    await io.inside('trip')
    await use('part-trip-board','Hand it to Mina','Leave')
    await use('part-flange','The phone','Leave')
    const r=await save('heaters')
    assert(r.state.story.gecko_restored&&r.state.story.gecko_grow_rooms)
    assert(!r.field.visit.tokens.seat&&r.road.work.pact>=r.road.work.gecko+4320)
    pass('Clinic gaskets and a night crew')
    await exit('return','stores')
  }
  const march=async side=>{
    if(here()==='supper'&&record.state.story.modoc_freight==='none'){
      await exit('scales-m','scale')
      await use('part-dispatch','spring grain surplus','Leave an order','Leave')
      await exit('supper','east')
      const paid=await save('first-load')
      assert.equal(paid.state.story.modoc_freight,'trappers')
    }
    if(['supper','den','klamath','wart','auger','fume'].includes(here())&&!record.state.story.klamath_grain_recovered)await side.klamath()
    if(here()==='den'){
      assert(record.state.story.klamath_spring_diverted)
      await trip('redding','platform')
      await save('scored')
    }
  }
  const modoc=async()=>{
    await trip('city','scales')
    await trip('modoc','supper')
    await use('m-lupe','Why twelve','Leave')
    await exit('barn','barn')
    await use('part-slate','Ask the families','Move the children','Strip the planks','See who')
    await exit('supper','supper')
    await use('m-lupe','Eat on','Leave')
    await exit('barn','barn')
    await use('part-slate','Ring the night','Hold the porch','Leave')
    await exit('acres','farms')
    await use('part-red','Give the upper','Leave')
    await exit('scales-m','scale')
    await use('part-dispatch','replace half','Remember')
    await exit('supper','east')
    await use('part-cups','Seat the people','Give Hattie','Split it','Leave')
    await use('m-lupe','second time','Leave')
    const sample=await save('modoc')
    assert(sample.state.story.lupe_witness_ready)
    pass('Seed split, two meals and the creek')
  }
  const gold=async()=>{
    if(record.field.visit.here!=='platform')await trip('redding','platform')
    await save('depot')
    await use('ladle','#bowls','Fitch works','tried to kill','Take the ladle','shorter measure','second bowl','Serve out','Look for')
    await use('vern','Trace the missing','Take it')
    await use('cassidy','Lever the pan','Leave')
    await use('vern','true reading','Leave')
    await exit('siding','spur')
    await io.inside('assay')
    await use('part-assay-balance','Sit on the weigh pan','Look for')
    await save('safe')
    await jack()
  }
  const jack=async()=>{
    await exit('bullion')
    await use('part-cut','Crawl under','Leave')
    await exit('siding')
    await exit('jack')
    await use('halpern','#halpern','Wind the chain','Leave')
    await use('part-tap','Raise the empty','Seat the cylinder','Leave')
    const alarm=await save('bells')
    assert.equal(alarm.road.events.yardDue-alarm.state.clockMin,1440)
    pass('Public weights, the truck, free shift and all three bells')
  }
  const yard=async()=>{
    await exit('siding')
    await exit('condemned')
    await use('part-signal','#bells','Take the ladder','Cross to','children down','#pass-three','Sever','Back to')
    await exit('siding')
    await use('rail-wash','Run the wheelbarrow','last walk','get out','#socks','both drivers','Leave')
    const end=await save('wash-rail')
    const f=end.field.visit.flags
    assert.equal(f['yard-result'],'cut')
    assert.equal(f['second-meeting'],'hands')
    assert.deepEqual(end.state.story.rehearsal_names,{fen:'aboard',ivy:'aboard',paz:'aboard'})
    pass('Four machines, two fires, an independent count and no repeated trial')
  }
  const reno=async()=>{
    if(record.field.visit.here!=='reno')await trip('reno','reno')
    const r=await save('street')
    await restartAct('reno-begins')
    assert(r.field.visit.flags.delivery)
    await use('part-stalled','#wagon','Work the delivery','Drop the ramp','behind the wheel','Leave')
    await exit('second')
    await exit('bonds')
    await save('bonds')
  }
  const upstairs=async()=>{
    await use('part-hook','Compare','Leave')
    await exit('upstairs')
    await use('rent-room','Ask Una','#eleven','Give them a minute','called Fitch','When was','Leave her','Give Una','Leave')
    await use('part-chime','Try the chime notes','Leave')
    await save('offer')
  }
  const lift=async()=>{
    await exit('pantry')
    await use('part-pin','Play the dumbwaiter')
    await exit('drum')
    await save('drum')
  }
  const bank=async()=>{
    await use('part-writ','Take both')
    await use('part-spindle','Look through','#paper','Lift the drum','Leave')
    const run=await save('lifted')
    assert(!run.road.known.vault&&run.field.visit.flags.shutters)
    await exit('escrow')
    await use('part-box','#drill','Call a drill')
    await exit('bonds')
    await use('part-valet','kitchens')
    const book=await save('list')
    assert(book.road.known.vault&&book.field.visit.tokens.case&&book.field.visit.tokens.tracing)
    assert.equal(book.field.visit.flags.list,'public')
    assert.equal(book.field.visit.flags.offer,'keys')
    assert.equal(book.field.visit.tokens.repo,2)
    pass('Deliver the flatbed passengers, joint keys, chime and drill. One case number and no early address.')
    io=await n.restart()
    const after=await save('restart')
    assert.deepEqual(after.field.visit.flags,book.field.visit.flags)
    assert.deepEqual(after.field.visit.tokens,book.field.visit.tokens)
    assert.equal(book.state.clockMin,after.state.clockMin)
    pass('Fresh process, title, signature and list survive')
  }
  const snow=async()=>{
    await trip('vault','snow-road')
    await save('chain')
    await use('part-snow','set the winch')
    await exit('trestle')
    await use('part-sign','Watch what','#nest','Cross on')
    await exit('wicket')
    await use('part-arm','short arm off the turnstile')
    await use('part-meter','Pay the air','Leave')
    await exit('admission')
    await use('part-ticket','Five stars','#gauge','Leave')
    await save('admit')
  }
  const bay=async()=>{
    await exit('carousel')
    await use('part-gear','Wedge')
    await use('part-box','watermarked')
    await exit('admission')
    if(laundry){
      await exit('dryclean')
      await use('part-batch','#grease','Take the slip')
      assert.equal((await save('wash-slip')).field.visit.tokens['wash-slip'],1)
    }
    await exit('sales')
    await exit('benefits')
    await use('part-switch','white switches to call the lift')
    await exit('debtors')
    await save('houses')
  }
  const debt=async()=>{
    await use('part-fan','Spin the fan by hand','Leave')
    await exit('baseboard')
    await use('part-pipe','#branch','Leave')
    await exit('debtors')
    await exit('rehousing')
    await use('part-locker-5','Leave')
    await exit('mortgage')
    await save('glass')
  }
  const legacy=async()=>{
    await use('part-glass','#mitten','Warm her mitten','my line','Look at','Flush the pump','Leave')
    await use('part-pump','staffed litter')
    await exit('breach')
    await use('part-camera','Count the eleven masks','Leave')
    await exit('district')
    await exit('overseer')
    await save('light-table')
  }
  const ledger=async()=>{
    await use('part-map','Ease the tracing','Hold the wheel','Turn again','laundry yard','Keep your hand','#boundary','Wait until','my name','Release the table')
    await save('released')
    const before=(await io.read()).flags.air
    assert(before>20000&&before<=21000)
    await exit('roll')
    await io.use('part-reader')
    const held=(await io.read()).flags.air
    assert(held<before)
    await io.pick('Test the interlocks');await io.pick('Set the first')
    await io.pick('Master drive');await io.pick(laundry?'Stuff the chute':'Link the towns')
    await show('two-stops')
    assert.equal((await io.read()).flags.air,held)
    await io.pick('Turn both');await io.pick('Leave');await io.idle()
    if(laundry){
      const bins=await save('shredded')
      const {flags:f,tokens:k}=bins.field.visit
      assert(f['v-safe']&&f['v-jam']&&!f.purging&&!k.folio&&!k['wash-slip'])
      assert(bins.road.relays.uplink&&!bins.state.story.v26_halvorsen_page)
      pass('Laundry chute opens the vents, kills the uplink and shreds the original')
      return
    }
    await use('part-air','Charge the eleven men','Fifty-five','Leave')
    await exit('refuge')
    await use('part-red','last pull','Leave')
    await save('pressure')
    pass('Active reserve decreases on foot, held through menus. Two stops, one address link and original page.',{before,held})
  }
  const out=async()=>{
    await exit('sled')
    await use('part-rack','Fasten')
    await exit('waybill')
    await use('part-hook','#punch','Take the counterfoil')
    await exit('snow-road')
    const fifth=await save('fifth')
    assert.equal(fifth.state.story.maren_holt_outcome,'litter')
    if(laundry)assert(!fifth.state.story.v26_halvorsen_page&&!fifth.state.story.v26_linked&&!fifth.field.visit.tokens.folio)
    else assert(fifth.state.story.v26_halvorsen_page&&fifth.state.story.v26_linked&&fifth.field.visit.tokens.folio===1)
    for(const k of ['map-one','map-two','map-three','case','counterfoil','notice'])assert.equal(fifth.field.visit.tokens[k],1,k)
    assert.equal(fifth.field.visit.journal.ledger.ending,'punch')
    pass('Fifth impression, Maren on independent supply, signed index still required')
  }
  const home=async()=>{
    await trip('reno','reno')
    await trip('city','scales')
    const r=await save('west')
    assert(r.state.story.v26_counterfoil&&r.road.events.fitch)
  }
  const gate=async()=>{
    if(laundry&&!record.state.story.fitchContradictions){
      await use('fitch','Open the box','Gecko sheet','#amendment','Fold the original','Go.')
      const dates=await save('two-dates')
      assert(dates.state.story.fitchContradictions&&dates.field.visit.tokens.carbon&&dates.field.visit.tokens.inhalation)
    }
    await exit('stones')
    await use('part-board','#guards','Who’s holding the watch','Walk away')
    if(trial){
      await use('part-tube','Edie','#trays','Leave')
      await use('part-tube','Unseal','#trial','wagon key','#rotten','Stop the line','Leave')
      const turn=await save('keyring')
      assert(turn.road.events.receipt&&turn.field.visit.flags['bad-sack']&&turn.field.visit.flags.trays)
    }
    await use('part-place','pens','#winter-crew','Go back','Walk away')
    await use('part-grille','lose the filter line',operation==='D'?'filter string to the guards':'send the last filters to the clinic','Leave')
    await save('perimeter')
    await restartAct('bells-begin')
  }
  const gateA=async()=>{
    await use('part-gate','Who can','Freed workers','Niles','Back to','#pledges','soup pails','Leave')
    await exit('heels')
    const trial=await save('same-floor')
    assert.equal(trial.field.visit.flags.bells,1)
    await show('sale-again')
  }
  const pen=async()=>{
    await io.use('part-at-chamber-relay')
    await io.pick(role==='simple'?'I put my feet':'Seat the cylinder')
    await io.pick('Lupe')
    await io.pick('Compare')
    await show('cost')
    await io.pick(role==='simple'?'That one knows':'Turn the key')
    const quiet=await io.f.evaluate(()=>({music:audio.inConversation,paused:document.querySelector('.choices').inert}))
    assert.deepEqual(quiet,{music:true,paused:true})
    assert(await io.f.evaluate(()=>!document.getElementById('clockCurtain21')?.getAnimations().length))
    await show('name')
    await io.wait(()=>!document.querySelector('.choices').inert)
    assert.match(await io.f.locator('.th-npc').innerText(),/Crane farm/)
    await show('struck')
    await io.pick('Take the brass key')
    await io.pick('Thirteen.')
    await io.pick('Leave')
    await io.idle()
    const oath=await save('thumb')
    assert(oath.state.story.crane_claim_lost&&oath.field.visit.tokens.civic)
    assert.equal(oath.field.visit.flags.oath,'lupe')
    pass('Willing witness, birth entry and theft of the farm. Silence while the pen moves.')
  }
  const floor=async()=>{
    await use('seat-civil','bind this seat','Leave')
    if(laundry){
      await use('seat-chair','#dispute','Dead twice?','Leave')
    }else{
      await use('seat-brass','File the assay','Leave')
      await use('seat-chair','exemption','Leave')
    }
    await exit('salver')
    await use('part-gate','pledged','Leave')
    await exit('heels')
    await use('part-at-auction-lectern','#roll','Call the roll','Leave')
    const count=await save('floor')
    await show('watch')
    assert(count.road.events.hold&&!count.road.events.dispatch&&count.state.story.won_floor)
    assert.equal(count.state.clockMin-count.road.events.bellAt,1080)
    await exit('salver')
    await save('balcony')
    if(laundry){
      const f=count.field.visit.flags
      assert.equal(f.pledged,'civil')
      assert.equal(f['filed-chair'],'dates')
      assert(!f['vote-brass']&&!f.flipped&&f['m-oren-safe'])
      pass('Marsh by oath and Mercer by two death dates. No third vote or original page.')
    }else pass('Three seats, no dispatch on the third bell. The pledged crew holds the brake.')
  }
  const credits=async ending=>{
    const labels=[]
    for(let i=1;i<=17;i++){
      const pane=io.f.locator('#modal.closing06')
      await pane.waitFor({state:'visible',timeout:6200})
      const picture=pane.locator('.body img')
      if(await picture.count()){
        const content=await picture.evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight]})
        assert.deepEqual(content,[1024,448])
      }else assert(await pane.locator('.body canvas').count(),'Current scene fallback')
      const text=await pane.innerText()
      assert.doesNotMatch(text,/\bVoss\b|Marjorie Haskell/i)
      if(record.field.visit.flags['co-key']==='Voss'&&/^Escrow$/i.test(await pane.locator('h2').innerText())){
        assert.match(text,/Haskell took the controlling interest/)
        await show('co-signer')
      }
      const name=await pane.locator('h2').innerText()
      if(!labels.length)assert.equal(name.toLowerCase(),ending.toLowerCase())
      if(text.includes('Close the book')){
        await show('credits')
        await io.pick('Close the book')
        break
      }
      labels.push(name)
      if(i<=2||i===12)await show('plate-'+i)
      await io.pick(text.includes('Credits.')?'Credits.':'Continue.')
    }
    assert(labels.length>=12&&labels.length<=16)
    assert.equal(labels.at(-1).toLowerCase(),'highway 95')
    await io.idle()
    const settled=await save('done')
    assert(settled.field.visit.flags.signed&&settled.road.events.isolated)
    pass('Last action through credits: '+ending,{labels,day:(settled.state.clockMin-settled.road.filed)/1440})
  }
  const table=async()=>{
    if(trial)await use('part-phone','Spread','#bags','short ration','back door','#half-turn','take the shutdown handle','Leave')
    else await use('part-phone','Spread','short ration','Walk away')
    await use('part-meal','Pin the breaker','Go back through')
    await exit('heels')
    const q=await save('book')
    assert.equal(q.road.events.securedAt-q.road.events.bellAt,1440)
    assert.equal(!!q.field.visit.flags.converted,trial)
    if(trial){
      assert(q.state.story.ration_agreement)
      pass('A sealed load, short issue and two public keys at the balcony')
    }
  }
  const volume=async()=>{
    await io.use('part-at-auction-lectern')
    await io.pick('Pick up the first')
    await show('outside')
    await io.pick('Keep walking')
    await credits('The Open Ledger')
  }
  const operation=process.env.CHARTER||'A'
  const here=()=>record.field.visit.here
  const ballot=async()=>{
    if(here()==='stones'){
      await use('part-alarm','Seat the counterfoil')
      await exit('washback')
      await use('part-alarm','Open the flood','Leave')
      await exit('stretcher')
      await use('part-steel','shifts will vote','#fuse','second bell','Leave')
      await exit('sluice')
      await save('pressure-door')
    }
    if(here()==='sluice'){
      await use('part-stock','steam on the relay','Leave')
      await use('part-relief','#volunteer','Leave Sneed')
      await exit('millroom')
      await save('sling')
    }
    if(here()==='millroom'&&!record.field.visit.flags.quiet){
      await use('part-hook','#cable','Scrap it')
      const breakage=await save('pump-vote')
      assert.equal(breakage.road.events.securedAt-breakage.road.events.bellAt,1440)
      assert(breakage.state.story.sneedDead&&breakage.state.story.clinic_warned)
    }
    await io.use('part-speaker');await show('hands')
    await io.pick('Stand aside')
    await credits('The Broken Bell')
  }
  const power=async()=>{
    // The convoy returns to the same gate after all four watches.
    // An imported last-action save cannot spend the alarm a second time.
    if(here()==='stones'&&record.field.visit.flags.quiet){
      assert.equal(operation,'N')
      assert.equal(record.field.visit.flags.bells,4)
      assert.equal(record.road.events.securedAt-record.road.events.bellAt,1440)
    }else if(here()==='stones'){
      await use('part-alarm','Seat the counterfoil')
      await exit('downpipe')
      await use('part-valve','Find the flywheel','Block the crossing','Sneed’s flooded','Leave')
      await exit('ceramics')
      await save('handles')
    }
    if(here()==='ceramics'&&!record.field.visit.flags['load-down']){
      await use('part-riser','Leave')
      await use('part-klamath','dead Reactor')
      await use('part-den','Ground it')
      await use('part-uplink','Ground it')
      await use('part-riser','Bring the load')
      await save('ceramic-done')
      await exit('accumulator')
      await save('room')
    }
    if(here()==='accumulator'){
      await use('part-whistle','both dead')
      await use('part-wheel','crew to shoulder the load')
      await exit('knife')
      await save('starter')
    }
    if(here()==='knife'&&!record.field.visit.flags.quiet){
      await use('part-last','Seal the breaker')
      const q=await save('knife')
      assert.equal(q.road.events.securedAt-q.road.events.bellAt,1440)
    }
    if(operation==='N'){
      if(here()==='knife'){
        await use('part-truck','Reconcile','Show the clean','Meet the first','Leave')
        await exit('accumulator')
        await exit('ceramics')
        await exit('downpipe')
        await exit('stones')
        await save('wagons')
      }
      await io.use('part-gate');await show('hire')
      await io.pick('Walk the first')
      await credits('The Quiet Annex')
    }else{
      await io.use('part-truck')
      await io.pick('Seal the books')
      await show('keys')
      await io.pick('Give Sneed')
      await credits('The Shadow Charter')
    }
  }
  const command=async()=>{
    if(here()==='stones'){
      await use('part-alarm','Seat the counterfoil')
      await exit('paygate')
      await use('part-wages','couriers’ pass','Leave')
      await exit('spans')
      await use('part-lever','hostage','Leave')
      await save('two-keys')
    }
    if(here()==='spans'){
      await io.use('part-slot')
      const quote=await io.f.locator('#modal').innerText()
      assert.match(quote,/Offer the second key to Haskell/)
      assert.doesNotMatch(quote,/\bVoss\b/i)
      await show('offer-key')
      await io.pick('Offer the second')
      await show('co-key')
      await io.pick('Turn both')
      await io.pick('Leave')
      await io.idle()
      await exit('governor')
      const q=await save('console')
      assert(q.road.events.hold&&!q.state.story.witness&&q.field.visit.tokens.command)
      assert.equal(q.field.visit.flags['co-key'],'Voss')
      assert(q.state.story.voss_share)
    }
    if(here()==='governor'&&!record.field.visit.flags.quiet){
      await use('part-wall','control of the launch','automatic releases','Walk away')
      const q=await save('office')
      assert.equal(q.road.events.securedAt-q.road.events.bellAt,1440)
    }
    await io.use('part-wall');await show('order')
    await io.pick('Replace her')
    await credits('The New Director')
  }
  try{
    if(process.argv[3]){
      await p.locator('#starting').waitFor({state:'hidden',timeout:65000})
      await n.key('F7');await p.locator('#source').setInputFiles(process.argv[3])
      await p.locator('#saves').waitFor({state:'hidden',timeout:30000})
      await p.locator('#starting').waitFor({state:'hidden',timeout:65000})
      io=await n.field()
      await io.idle()
      await save('imported')
      const saved=JSON.parse(require('node:fs').readFileSync(process.argv[3],'utf8'))
      for(const flag of ['co-key','v-sign','voss-fee','voss-gone'])
        assert.equal(record.field.visit.flags[flag],saved.field.visit.flags[flag])
      for(const flag of ['manual_release','v26_cosigner','voss_share'])
        assert.equal(record.state.story[flag],saved.state.story[flag])
      assert.equal(record.field.visit.deaths.voss,saved.field.visit.deaths.voss)
    }else await start()
    const side=require('./charter_sides.cjs').legs({ctx,n,reset:next=>{io=next},p,assert,pass,here,use,exit,save,trip,show,read:()=>record,field:()=>io})
    if(process.env.SPUR){
      await side[process.env.SPUR]()
      return
    }
    if(here()==='scales'&&!record.field.visit.tokens.counterfoil)await wells()
    if(record.field.visit.here==='harp')await gecko()
    if(trial&&here()==='return'&&!record.state.story.gecko_restored)await pact()
    if(['return','hall'].includes(here()))await modoc()
    if(trial)await march(side)
    if(['supper','platform'].includes(record.field.visit.here))await gold()
    if(record.field.visit.here==='siding'&&!record.field.visit.flags['ore-tap'])await jack()
    if(record.field.visit.here==='jack')await yard()
    if(['reno','siding'].includes(record.field.visit.here)&&record.field.visit.flags['yard-result'])await reno()
    if(record.field.visit.here==='bonds'&&!record.field.visit.flags['clear-bank'])await upstairs()
    if(record.field.visit.here==='upstairs')await lift()
    if(record.field.visit.here==='drum')await bank()
    if(record.field.visit.here==='bonds'&&record.field.visit.flags['clear-bank'])await snow()
    if(record.field.visit.here==='admission')await bay()
    if(record.field.visit.here==='debtors')await debt()
    if(record.field.visit.here==='mortgage')await legacy()
    if(record.field.visit.here==='overseer')await ledger()
    if(record.field.visit.here==='refuge'||laundry&&here()==='roll'&&record.field.visit.flags['v-jam'])await out()
    if(record.field.visit.here==='snow-road'&&record.field.visit.tokens.counterfoil)await home()
    if(record.field.visit.here==='scales'&&record.field.visit.tokens.counterfoil)await gate()
    if(record.field.visit.flags.signed){
      assert.equal(record.field.visit.journal.bell.state,'done')
      pass('Completed campaign reload preserves the last action',record.field.visit.flags.settlement)
      return
    }
    if(operation==='B')return await ballot()
    if(operation==='C'||operation==='N')return await power()
    if(operation==='D')return await command()
    if(record.field.visit.here==='stones')await gateA()
    if(record.field.visit.here==='heels'&&record.field.visit.flags.bells===1)await pen()
    if(record.field.visit.here==='heels'&&record.field.visit.flags.bells===2)await floor()
    if(record.field.visit.here==='salver'&&record.field.visit.flags.bells===3)await table()
    if(record.field.visit.here==='heels'&&record.field.visit.flags.quiet)await volume()
  }catch(error){
    if(io)console.error('Field',JSON.stringify(await io.read()).slice(-1690))
    await show('last').catch(()=>{})
    throw error
  }
},entry,true)
