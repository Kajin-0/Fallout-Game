'use strict'
// Walk the town with a real pointer. There are no story prerequisites for
// entering the public buildings. Entering the parts cage needs a key or skill.
const {boot}=require('./checks.cjs'),{controls}=require('./field_driver.cjs')
boot(async({p,engine,snap,pass,assert})=>{
  const io=await controls(p,engine,snap),{f,read,shot,use,room,exit,pick,idle,press,wait,click}=io
  const sites=process.argv.slice(3)
  const rooms=[],merchants=[],bins=[]
  async function inside(name,col,row){
    await room(name,col,row)
    await wait(key=>[...mapperSession.zone.mapper.reveal].every(([k,v])=>v===Number(key===k)),name)
    await press('Home');await io.frames()
    rooms.push(name)
    await shot('room-'+name)
  }
  async function trade(name,line='Show me your stock'){
    await use('dw-'+name)
    await pick(line)
    const first=f.locator('[data-madd]').first()
    await first.waitFor()
    const k=await first.getAttribute('data-madd')
    const v=await read()
    assert(v.shops['stall-dw-'+name].bag[k])
    await first.click({modifiers:['Shift']})
    await shot('trade-'+name)
    await f.locator('#b21-done').click()
    if(await f.evaluate(()=>modal.open))await press('Escape')
    await idle()
    assert.deepEqual((await read()).bag,v.bag)
    merchants.push(name)
  }
  async function box(...ids){
    for(const id of ids){
      const item='part-'+id
      if(id==='stall'||id==='lease-safe'){
        await use(item);await pick('Back away')
        await press('4');await click(item)
        await wait(k=>mapperSession.area.disarmed[k],id)
      }
      if(id==='toll-sum'||id==='lease-safe'){
        await click(item);await wait(()=>state.history.at(-1)?.startsWith('A '));await idle()
        assert(!(await read()).boxes[id]);bins.push(id+' · lock held');continue
      }
      await use(item)
      const details=(await read()).boxes[id]
      assert(details&&!details.opened,id)
      assert((await read()).options.some(line=>line.includes('Take everything')))
      await pick('Close.');await idle()
      bins.push(id)
    }
  }
  const yes=k=>!sites.length||sites.includes(k)
  try{
    if(yes('yard')){
      await inside('bay',11,22)
      await trade('socket','How much for rounds')
      await box('bay-kit','bay-returns')
      await press('2');await click('part-cage-front-2')
      await wait(()=>mapperSession.map.objects.find(o=>o.id==='cage-front-2').door.open);await idle()
      await inside('cage',3,29);await box('cage-keybox')
      await inside('store',19,13);await trade('latch');await box('store-rejects')
      await inside('toll',29,34);await box('toll-sum')
      await box('carton')
      pass('Roadside shops, counter, cage, gate and freight',bins)
    }
    if(yes('square')){
      await exit('square','square')
      await inside('counter',6,34);await box('counter-book')
      await inside('clinic',9,20);await trade('flint');await box('clinic-scale','clinic-disposal')
      await inside('saloon',22,11);await trade('cork','on the shelf');await box('saloon-jar')
      await inside('empty',32,12);await box('empty-old')
      await inside('wash',23,35);await box('wash-pot')
      await inside('home',16,38);await box('home-trunk')
      await exit('yard','yard')
      pass('Each room alone, including the ruins',rooms)
    }
    if(yes('works')||yes('under'))await exit('works','works')
    if(yes('works')){
      await inside('watch',8,34);await box('watch-med','package')
      await inside('stores',28,13);await box('stores-bales','stores-crate')
      await inside('lease',18,14);await box('lease-file','lease-safe')
      await inside('pump',9,20);await box('pump-rag','pump-tools')
      pass('Works, office, stores and watch',bins)
    }
    if(yes('under')){
      if(!yes('works'))await inside('pump',9,20)
      await exit('lift','under')
      await box('stall','plant-kit','service','lost')
      await exit('shaft','square')
      pass('Two ways down, guarded bins excluded',bins)
    }
    if(!sites.length){
      assert.equal(new Set(rooms).size,14)
      assert.equal(new Set(merchants).size,4)
      assert.equal(new Set(bins).size,25)
    }
    pass('Entered using legal cells, no remote reveal, inspected stock and contents',{rooms,merchants,bins})
  }catch(e){console.error('Context',JSON.stringify(await read()));throw e}
},'game.html')
