'use strict'
// Deliberately staged damage and equipment. This is a conservation fixture,
// independent of both the normal Act I route and the rewards test.
const {boot}=require('./checks.cjs'),{controls}=require('./field_driver.cjs'),{district}=require('./district_driver.cjs')
boot(async({p,url,engine,snap,pass,assert})=>{
  const key='servants.mapper.v1.project.saved.frontier'
  await p.waitForFunction(()=>!!window.frontierTrial)
  const fixture=await p.evaluate(k=>{
    const r=structuredClone(frontierTrial.root),m=r.maps.find(m=>m.id==='yard')
    m.objects.push({id:'cart',proto:'motor',x:1251,y:992,label:'Seized hub',examine:'The axle wobbles.',
      action:{verb:'Roll ',change:{by:[-84,0],broken:'sunk-wheel',after:'The rim buckled.'},apply:{minutes:3}}})
    localStorage.setItem(k,JSON.stringify(r))
    return localStorage.getItem(k).length
  },key)
  await p.goto(new URL('frontier.html?local=1&dev=1',url).href)
  const d=await district(p,snap)
  await d.pick(/^Take /)
  await d.still()
  const app=fn=>p.evaluate(fn)
  const read=()=>app(()=>frontierTrial.record())
  await d.ev(()=>{
    Object.assign(state,{poison:7,rads:38,crippled:'arm',hp:17,chems:{active:{mentats:state.clockMin+120},addicted:{jet:true}}})
    Object.assign(state.bag,{smg10:1,ammoAP:5,soda:2})
    Object.assign(weaponState('smg10'),{rounds:11,ammoType:'ammoAP'})
    getNpcCombatant('keeper').hp-=5
    state.story.rep.vaultCity-=7
    dropItem21('soda')
  })
  const before=await read()
  await app(()=>frontierTrial.enter('yard'))
  let io=await controls(p,engine,snap)
  const at=async()=>io.f.evaluate(()=>{
    const m=mapperSession.zone.mapper,o=m.scene.ids.get('cart').o
    return [o.x,o.y,o.proto,m.scene.byHex.has('14,26'),m.scene.byHex.has('13,26')]
  })
  assert.deepEqual(await at(),[1251,992,'motor',false,true])
  await io.click('part-cart')
  await io.wait(()=>mapperSession.area.fixtures?.cart)
  await io.idle()
  assert.deepEqual(await at(),[1167,992,'sunk-wheel',true,false])
  await io.walk(14,26)
  await io.shot('hub')
  await io.f.evaluate(()=>dropItem21('soda'))
  await io.use('dw-lark');await io.pick('Come with me');await io.idle()
  const joined=await read()
  const member=r=>[r.state.companion.id,r.state.companion.hp,r.state.companion.bag,r.state.companion.weapons]
  assert.equal(member(joined)[0],'dw-lark')
  await io.exit('square','square')
  await io.quick()
  await p.reload();io=await controls(p,engine,snap)
  const square=await read()
  assert.deepEqual(member(square),member(joined))
  assert.equal(square.field.visit.here,'square')
  assert.deepEqual(square.state.drops.map(x=>x.zoneId),['processingGate','mapper-yard'])
  assert(await io.f.evaluate(()=>companionPresentHere()&&state.companion.cell!==player.cell))
  await io.exit('yard','yard')
  assert.deepEqual(await at(),[1167,992,'sunk-wheel',true,false])
  await io.press('Home')
  await io.shot('return')
  pass('Moved and damaged prop occupies its new hex. Companion and two district drops survived exits and browser reload.')
  await app(()=>frontierTrial.home())
  const back=await read()
  for(const k of ['profile','hp','poison','rads','crippled','weapons','chems','traits','perks','armor','appearance']){
    assert.deepEqual(back.state[k],before.state[k],k)
  }
  assert.deepEqual(back.state.story.rep,before.state.story.rep)
  assert.equal(back.state.npcCombat['processingGate:keeper'].hp,before.state.npcCombat['processingGate:keeper'].hp)
  assert.deepEqual(member(back),member(joined))
  const again=await district(p,snap)
  assert.equal(await again.ev(()=>document.querySelectorAll('.drop21').length),1)
  await again.ev(()=>dismissCompanion2274())
  await app(()=>frontierTrial.enter('yard'))
  io=await controls(p,engine,snap)
  await io.use('dw-lark');await io.pick('Come with me');await io.idle()
  const rehired=await read()
  assert.deepEqual(member(rehired),member(joined))
  assert(!rehired.state.bag.soda)
  assert.equal(rehired.field.visit.regions.yard.visits,3)
  assert.equal(await p.evaluate(k=>localStorage.getItem(k).length,key),fixture)
  pass('Injuries, addiction, live chem, poison, dose, wounded guard, reputation and special magazine retained. Hire dismissed in the district returns to one post.')
},'frontier.html?dev=1')
