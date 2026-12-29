'use strict'
// Staged auction outcome. Ordinary booking, walking, approach, talk and save.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const {controls}=require('./field_driver.cjs')
const entry='frontier.html?dev=1&m01=1'
boot(async({p,engine,open,url,pass,assert,snap})=>{
  const d=await district(p)
  const assets=new Set()
  p.on('response',r=>{
    if(r.ok()&&r.url().includes('/art/originals/'))assets.add(r.url().split('/').pop())
  })
  await d.pick(/^Take /)
  await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal';state.caps=100})
  await p.evaluate(()=>{
    frontierTrial.testWire()
    frontierTrial.active.road.seed=227504
  })
  await p.keyboard.press('F2')
  for(const sel of ['#survey [data-post="modoc"] text','#go','#coverMiles'])await p.locator(sel).first().click()
  await p.waitForSelector('#enterStop',{timeout:60000})
  const ticket=await p.evaluate(()=>frontierTrial.active.road.trip.calls[0])
  assert.equal(ticket.company,'graincart')
  await p.locator('#enterStop').click()
  await p.waitForFunction(()=>window.frontierTrial?.field?.map.range&&!document.querySelector('#road').open,null,{timeout:55000})
  const io=await controls(p,engine,snap)
  await io.idle()
  const read=()=>getZoneHumanCombatants().filter(t=>sheetCast.has(t.skin)).map(t=>({
    skin:t.skin,hp:t.hp,id:t.id,hostile:t.hostile,moving:t.movingPose||0,role:mapperSession.sides.spec(t).profile,
    armed:t.weapon,pose:sheetCast.sample(t).name}))
  const actors=await io.f.evaluate(read)
  assert.equal(actors.length,3)
  assert.deepEqual([...assets].sort(),['101-Body-0.webp','123-Body-0.webp','128-Body-0.webp',
    'Child.json','FieldHand.json','Homesteader.json'])
  pass('Only the three present bodies and registrations were requested',[...assets])
  assert(actors.every(a=>a.role==='civilian'&&!a.armed&&!a.hostile))
  await io.wait(()=>getZoneHumanCombatants().some(t=>t.skin==='Homesteader'&&t.movingPose))
  await snap('grain')
  const worker=actors.find(a=>a.skin==='FieldHand')
  await io.click(worker.id)
  await io.wait(()=>modal.open)
  await snap('sling')
  assert.match(await io.f.evaluate(()=>pane.innerText),/freight sling/)
  await io.pick(/Step away/)
  await io.idle()
  pass('Passing families, child stays civilian, local examination and worker approach',ticket)
  await io.press('F6')
  const before=await p.evaluate(()=>frontierTrial.record())
  p=await open({},true)
  await p.goto(new URL(entry,url).href)
  await p.waitForFunction(()=>window.frontierTrial?.field?.map.range&&!document.querySelector('#road').open,null,{timeout:90000})
  const after=await engine(p)
  const loaded=await p.evaluate(()=>frontierTrial.record())
  assert.deepEqual(loaded.road.trip,before.road.trip)
  const clean=rows=>rows.map(({moving,pose,...t})=>t)
  assert.deepEqual(clean(await after.evaluate(read)),clean(actors))
  pass('Cold restart on the same crossing with no hostility or wardrobe changes')
  // Change the time in a disposable tab, then observe real steps.
  // Do not commit the simulated incident to the saved journey.
  for(const [minute,index] of [[1140,1],[605,0]]){
    await after.evaluate(minute=>{state.clockMin=minute},minute)
    await after.waitForFunction(index=>{
      const t=getZoneHumanCombatants().find(t=>t.skin==='FieldHand')
      const cell=mapperSession.sides.spec(t).shifts[index].cell
      return !t.movingPose&&t.atPost===(index===0)&&t.cell.col===cell[0]&&t.cell.row===cell[1]
    },index,{timeout:15000})
    pass(index?'Went off duty':'Returned to work')
  }
  await after.waitForFunction(()=>sheetCast.sample(getZoneHumanCombatants().find(
    t=>t.skin==='FieldHand')).name==='Use',null,{timeout:12000})
  const test=await after.evaluate(()=>{
    const all=getZoneHumanCombatants(),s=mapperSession.sides
    const t=all.find(u=>u.skin==='FieldHand')
    const observer=all.find(u=>u.skin==='Homesteader')
    const k=all.find(u=>u.skin==='Child')
    const before=state.xpEarned
    s.witness([t],player)
    const hit=sheetCast.sample({...t,hitT:.19}).name
    const move=s.choose(t,null,5,0)
    return {hit,retreat:!!move?.breaking&&!move.target,armed:!!k.weapon,
      adultWitness:observer.hostile,xp:state.xpEarned-before,role:s.spec(k).profile}
  })
  assert.deepEqual(test,{hit:'Hit',retreat:true,armed:false,adultWitness:true,xp:0,role:'civilian'})
  pass('Use gesture, adult witness and retreat after a staged local incident',test)
},entry,true)
