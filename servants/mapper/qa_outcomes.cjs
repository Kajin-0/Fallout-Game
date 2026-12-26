'use strict'
// Follow the alternative route from an unmodified new journey. Use the F6
// checkpoint as it was written. qa_town covers the seventh choice (the filter).
const {boot}=require('./checks.cjs'),{controls}=require('./field_driver.cjs')
boot(async({p,url,engine,snap,pass,assert})=>{
  const enter=()=>controls(p,engine,snap)
  let io=await enter()
  const visit=async (what,...lines)=>{
    await io.use(what)
    for(const label of lines)await io.pick(label)
    await io.idle()
  }
  const start=async()=>{
    await visit('part-tap','Let a drop','Step away')
    await io.exit('square','square')
    await visit('part-well','Wet a finger','Nothing like','Find where')
    await io.exit('shaft','under')
    await visit('part-split','Count the strokes','Step away')
    await io.quick()
    const v=await io.read()
    assert(v.flags.road&&v.flags.town&&v.flags.split)
    assert.equal(v.jobs.taste.state,'open')
    assert.equal(Object.keys(v.seen).length,0)
    pass('The abandoned route and three physical clues, no job giver',v.flags)
    await io.shot('01-readings')
    return v
  }
  async function rewind(){
    await io.press('F7')
    const old=io.f
    await p.locator('[data-load=quick]').click()
    await p.locator('#starting').waitFor({state:'hidden',timeout:67000})
    io=await enter()
    assert(old.isDetached())
  }
  const cases={
    burnt:[0,async()=>visit('part-bypass','Try to','Burn both','Step away')],
    wheel:[92,async()=>{
      await visit('part-priority','Step away')
      await visit('dw-wheel','two cups','leak','Goodbye')
      await visit('part-priority','Town first','Step away')
    }],
    board:[115,async()=>{
      await io.exit('shaft','square')
      await visit('part-saloon-board','Chalk','aloud','Step away')
    }],
    seizure:[78,async()=>{
      await io.exit('lift','works')
      await visit('dw-crow','pay always','Goodbye')
      await io.room('lease',18,14)
      await visit('dw-glass','in charge','pistol','Goodbye')
    }],
    hush:[55,async()=>{
      await io.exit('lift','works')
      await io.room('lease',18,14)
      await visit('dw-glass','silence','Give it','Goodbye')
      await io.exit('yard','yard')
      await io.room('store',19,13)
      assert.equal((await io.read()).keys.coupon,1)
      await visit('dw-latch','My chit','Goodbye')
      await io.use('dw-latch')
      assert(!(await io.read()).options.some(c=>c.includes('My chit')))
      await io.pick('Goodbye')
    }],
    deal:[125,async()=>{
      await io.exit('lift','works')
      await io.exit('yard','yard')
      await visit('dw-trace','measured','every other','Goodbye')
      await io.exit('works','works')
      await io.room('lease',18,14)
      await visit('dw-glass','alternate','Put the saving','Goodbye')
    }]
  }
  try{
    const before=await start()
    let first=true
    const selected=process.argv.slice(3)
    for(const [key,[xp,path]] of Object.entries(cases)){
      if(selected.length&&!selected.includes(key))continue
      if(!first)await rewind()
      first=false
      const v=await io.read()
      for(const prop of ['id','at','flags','jobs','cash','keys','bag','health','xp'])assert.deepEqual(before[prop],v[prop],prop)
      await path()
      const after=await io.read()
      assert.equal(after.jobs.taste.ending,key)
      assert.equal(after.jobs.taste.state,key==='burnt'?'failed':'done')
      assert.equal(after.health,key==='burnt'?53:65)
      assert.equal(after.cash,key==='hush'?72:42)
      assert.equal(after.xp,xp)
      if(key==='hush'){assert(!after.keys.coupon);assert.equal(after.bag.soda,2)}
      await io.press('l')
      await io.pick('The Taste of Money')
      await io.shot(key)
      await io.pick('Close.')
      pass('Field decision · '+key,{xp,health:after.health,cash:after.cash,standing:after.standing,flags:after.flags})
    }
  }catch(e){console.error('Context',JSON.stringify(await io.read().catch(()=>null)));throw e}
},'game.html')
