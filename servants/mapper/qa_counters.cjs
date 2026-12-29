'use strict'
// Controlled entrances at midday. From each landing reach the seller by
// the ordinary pointer, ask for trade and inspect the real barter shelf.
const {boot}=require('./checks.cjs')
const {studio,entry}=require('./settlement_driver.cjs')
const installed=process.env.GATE_M01_TEST==='1'
const targets={
  gecko:'meter harp return fork minutes dressings heaps apron',
  modoc:'supper scales-m acres porches brush pens soak cellars',
  redding:'platform beds hoof downtown tables arcade offices'
}
boot(async ctx=>{
  const {site}=await studio(ctx)
  const {assert,pass}=ctx,town=process.argv[3]
  const passed=new Set(),failed=[]
  for(const id of process.argv[4]?.split(',')||targets[town].split(' ')){
    let io
    try{
      io=await site(id,town,{minute:1440*3+730})
      const sellers=await io.f.evaluate(()=>mapperSession.map.actors.filter(a=>a.shop).map(a=>a.id))
      assert(sellers.length,'No seller in '+id)
      for(const npc of sellers){
        const room=await io.f.evaluate(id=>{
          const m=mapperSession.zone.mapper
          return m.roomAt(getNpcCombatant(id))
        },npc)
        if(room)await io.inside(room)
        await io.use(npc)
        await io.pick(/trade|show me your freight/i)
        await io.wait(()=>document.querySelector('#b21-done'),null,10000)
        const stock=await io.f.evaluate(()=>Array.from(document.querySelectorAll('[data-madd]'),a=>a.dataset.madd))
        assert(stock.length,'No merchandise '+id)
        if(installed && town==='gecko' && ['heaps-drum','g-lenny'].includes(npc)){
          const sheet=await io.f.locator('canvas.b21-portrait').getAttribute('data-portrait-sheet')
          assert.equal(sheet,'105',npc+' must render the registered ghoul before closing trade')
        }
        await io.shot('goods-'+npc)
        await io.f.locator('#b21-done').first().click()
        await io.frames(5)
        const row=await io.read()
        if(row.options.length)await io.pick(/leave|walk away|goodbye|back later|forget it/i)
        await io.idle()
        assert.deepEqual(row.errors,[])
        passed.add(npc)
        pass('At the counter '+id,{npc,stock,room})
      }
    }catch(e){
      console.log(id,String(e).slice(0,480))
      if(io)await io.shot('failed-'+id)
      failed.push(id)
    }
  }
  assert.deepEqual(failed,[])
  if(!process.argv[4])assert.equal(passed.size,{gecko:10,modoc:10,redding:9}[town])
},installed?entry+'&m01=1':entry)
