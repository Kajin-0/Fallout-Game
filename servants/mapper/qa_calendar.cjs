'use strict'
// Extended *accelerated* stability tests, never full campaign evidence.
// Start from F7 exports at the cleared bond exchange or isolated command
// console. Advance the in-game clock in nonuniform steps. Walk every local
// connection with the mouse, save, reload the page and read back the result.
const {boot}=require('./checks.cjs')
const {north}=require('./north_driver.cjs')
const fs=require('node:fs')
boot(async ctx=>{
  const {assert,pass,p,file}=ctx
  const initial=fs.readFileSync(process.argv[3],'utf8'),base=JSON.parse(initial)
  const start=base.field.visit.here,protectedCity=start==='governor'
  const stops=protectedCity?
    'salver heels stones washback downpipe stones paygate spans governor knife millroom sluice stretcher washback downpipe stones paygate spans governor':
    'east-side wrights east-rail east-side reno commercial induction commercial reno bottles soles bottles floor-show bottles reno second outcry second bonds escrow bonds'
  assert(protectedCity&&base.road.events.isolated||start==='bonds'&&base.field.visit.flags['clear-bank'])
  const rows=[]
  const page=p
  let io,steps=0,elapsed=0
  const wait=async()=>{
    await page.waitForFunction(()=>window.frontierTrial?.free(),null,{timeout:80000})
    io=await north(ctx,page).field()
    await io.idle()
  }
  const check=async()=>{
    const step=await page.evaluate(()=>{
      const a=frontierTrial,g=a.repo.unpack(JSON.stringify(a.record()))
      const {visit}=g.field
      return {minute:g.state.clockMin,at:visit.here,name:g.state.profile.name,
        receipt:visit.flags['co-key'],bag:g.state.bag,slots:g.state.hands,
        sales:g.state.story.soldHands,keys:visit.tokens.command,
        launches:Object.keys(g.road.sweeps).length,signed:!!visit.flags.signed,
        isolated:!!g.road.events.isolated,bid:g.road.events.bid,
        notices:g.road.history.length,bytes:JSON.stringify(g).length}
    })
    assert.deepEqual(step.bag,base.state.bag)
    assert.deepEqual(step.slots,base.state.hands)
    assert.equal(step.name,base.state.profile.name)
    assert.equal(step.receipt,base.field.visit.flags['co-key'])
    assert.equal(step.keys,base.field.visit.tokens.command)
    assert.equal(step.isolated,protectedCity)
    assert(!step.signed&&step.bytes<2400000)
    return step
  }
  const desk=await north(ctx,p).desk()
  await desk.pick(/^Take /)
  await desk.still()
  await p.evaluate(async raw=>{const a=frontierTrial;await a.resume(a.convert(raw))},initial)
  await wait()
  let q=await check()
  assert.equal(q.at,start)
  for(const target of stops.split(' ')){
    console.log('age',target,q.minute)
    await io.exit('to-'+target,target);await io.idle()
    const delta=await page.evaluate(index=>{
      const a=frontierTrial,x=a.live.state
      const minutes=x.clockMin
      const n=19+index%5
      for(let i=0;i<n;i++){
        const tick=71+(17*index+i*93)%521
        const prior=x.clockMin
        a.advance(tick)
        if(x.clockMin!==prior+tick)throw Error('Unexpected time debit')
        const copy=a.repo.unpack(JSON.stringify(a.record()))
        if(copy.field.visit.flags['road-winter']!==!!copy.road.events.rations)throw Error('Road calendar out of sync')
        if(copy.state.clockMin!==x.clockMin||copy.field.visit.minute!==x.clockMin)throw Error('Clock drift')
      }
      a.write('quick')
      return {steps:n,elapsed:x.clockMin-minutes}
    },rows.length)
    steps+=delta.steps;elapsed+=delta.elapsed
    const was=q;q=await check()
    assert(q.minute>=was.minute+delta.elapsed&&q.launches>=was.launches)
    assert.equal(q.at,target)
    rows.push(q)
    if([5,13,stops.split(' ').length].includes(rows.length)){
      await io.f.waitForFunction(()=>!document.querySelector('#clockCurtain21')?.getAnimations().length)
      await ctx.snap('road-'+rows.length,page)
      const before=await page.evaluate(()=>frontierTrial.record())
      await page.reload()
      await wait()
      const after=await page.evaluate(()=>frontierTrial.record())
      // Record size also reflects the district load message, live actor
      // positions and timestamps. Verify the economic and political state.
      const changed=(a,b,k='')=>{
        if(a===b)return []
        if(!a||!b||typeof a!=='object'||typeof b!=='object')return [k]
        return [...new Set([...Object.keys(a),...Object.keys(b)])].flatMap(id=>changed(a[id],b[id],k+'.'+id))
      }
      const keys=changed(before,after)
      fs.writeFileSync(file('changes-'+rows.length+'.json'),JSON.stringify(keys))
      console.log('reload',rows.length,keys.length,keys.slice(0,15))
      const persistent=({state:s,road,field:g})=>({
        road,profile:s.profile,armor:s.armor,xp:s.xpEarned,health:s.hp,caps:s.caps,
        pose:g.at,journal:g.visit.journal,rewards:g.visit.rewards,tokens:g.visit.tokens,
        dead:g.visit.deaths,shops:g.shops,flags:g.visit.flags,standings:g.visit.standing
      })
      assert.deepEqual(persistent(after),persistent(before))
      const again=await check()
      assert(Math.abs(again.bytes-q.bytes)<4096)
      assert.deepEqual({...again,bytes:q.bytes},q)
    }
  }
  assert.equal(q.launches,protectedCity?0:5)
  assert(q.bid&&elapsed>=80*1440)
  fs.writeFileSync(file('stability.json'),JSON.stringify(rows,null,1))
  pass('Accelerated calendar, local exits, no reinjection after reload',{start,steps,
    days:elapsed/1440,crossings:rows.length,sites:new Set(rows.map(row=>row.at)).size,launches:q.launches})
},'frontier.html?f06=1&dev=1')
