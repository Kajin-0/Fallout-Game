'use strict'
// Inputs only. With no archive, start a fresh Intake. To recheck a part
// of the road, supply a real exported save and mark that trial a branch.
// Do not use dev placement, scripted clock grants or write to the state.
const {north,entry}=require('./north_driver.cjs')
const {boot}=require('./checks.cjs')
boot(async ctx=>{
  const {assert,pass,p}=ctx,n=north(ctx)
  assert(!entry.includes('dev')&&entry.includes('?f06=1'))
  let io,record
  const save=async tag=>{
    record=await n.quick(tag)
    const {state:s,road:r,field:g}=record
    console.log('SAVE',tag,r.at,g?.visit.here,s.clockMin,s.hp,s.caps,s.xpEarned,s.profile.level)
    return record
  }
  const show=n.show
  const use=async(id,...answers)=>{
    console.log('CONTACT',id)
    await io.use(id)
    for(const label of answers){
      if(label.startsWith('#'))await show(label.slice(1))
      else await io.pick(label)
    }
    await io.idle()
  }
  const exit=async(to,id='to-'+to)=>{
    console.log('CROSS',to,id)
    await io.exit(id,to);await io.idle()
  }
  const trip=async(to,id)=>{io=await n.travel(to,id)}
  const start=async()=>{
    const d=await n.districtStart()
    await n.summons(d)
    await n.certificate(await n.hearing(d))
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
    await exit('return','shift-gate')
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
    await use('part-assay-balance','Sit on the pan','Look for')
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
    await use('part-chime','Try the notes','Leave')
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
    await use('part-arm','Pull the short')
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
    await exit('sales')
    await exit('benefits')
    await use('part-switch','Throw the white')
    await exit('debtors')
    await save('houses')
  }
  const debt=async()=>{
    await use('part-fan','Turn the fan','Leave')
    await exit('baseboard')
    await use('part-pipe','#branch','Leave')
    await exit('debtors')
    await exit('rehousing')
    await use('part-locker-5','Leave')
    await exit('mortgage')
    await save('glass')
  }
  const legacy=async()=>{
    await use('part-glass','#mitten','Warm the mitten','my line','Look at','Flush the pump','Leave')
    await use('part-pump','staffed litter')
    await exit('breach')
    await use('part-camera','Count the masks','Leave')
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
    await io.pick('Master drive');await io.pick('Link the towns')
    await show('two-stops')
    assert.equal((await io.read()).flags.air,held)
    await io.pick('Turn both');await io.pick('Leave');await io.idle()
    await use('part-air','Charge the men','Fifty-five','Leave')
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
    assert(fifth.state.story.v26_halvorsen_page&&fifth.state.story.v26_linked)
    for(const k of ['map-one','map-two','map-three','case','counterfoil','notice','folio'])assert.equal(fifth.field.visit.tokens[k],1,k)
    assert.equal(fifth.field.visit.journal.ledger.ending,'punch')
    pass('Fifth impression, Maren on independent supply, signed index still required')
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
    }else await start()
    if(record.field.visit.here==='harp')await gecko()
    if(record.field.visit.here==='return')await modoc()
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
    if(record.field.visit.here==='refuge')await out()
  }catch(error){
    if(io)console.error('Field',JSON.stringify(await io.read()).slice(-1690))
    await show('last')
    throw error
  }
},entry,true)
