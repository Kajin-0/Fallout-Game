'use strict'
// Replay actual exports from the opening or an earlier Frontier release.
// Arguments after the URL are private travel records, kept outside Git.
const fs=require('node:fs')
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const slots=process.argv.slice(3)
const compare=({state:s,city,location,road})=>{
  const t=s.story,l=t.districtLife
  const {profile,bag,hands,rounds,hp,armor,xpEarned,caps,appearance,traits}=s
  return {location,city:city.zoneId,at:road.at,
    profile,bag,hands,rounds,hp,armor,xpEarned,caps,appearance,traits,
    name:profile.name,origin:t.origin,auction:t.act1Outcome,karma:t.karma,rep:t.rep,
    done:l?.outcomes||{},acts:l?.acts||{},due:l?.due||{},sights:l?.sights||{},meetings:l?.meetings||{},
    dead:Object.keys(s.npcCombat||{}).filter(k=>s.npcCombat[k].dead).sort()}
}
boot(async ctx=>{
  const {assert,p,pass}=ctx,n=north(ctx)
  assert(slots.length>0,'Pass the travel records to import')
  await n.desk()
  assert(!await p.evaluate(()=>window.frontierTrial))
  for(const file of slots){
    const record=JSON.parse(fs.readFileSync(file,'utf8'))
    const old=await p.locator('iframe').first().elementHandle()
    await p.keyboard.press('F7')
    await p.locator('#saves').waitFor()
    await p.locator('#source').setInputFiles(file)
    await p.waitForFunction(el=>!el.isConnected&&document.querySelector('#starting').hidden,old,{timeout:60000})
    await old.dispose()
    const copy=await n.quick()
    assert.deepEqual(compare(copy),compare(record))
    assert.equal(copy.state.clockMin,record.state.clockMin)
    pass('Portable record after disk import and quicksave',{
      name:copy.state.profile.name,at:copy.road.at,zone:copy.city.zoneId,
      clock:copy.state.clockMin,awards:copy.state.xpEarned
    })
  }
},entry)
