'use strict'
// All landings and the ordinary road controls. This test explicitly pins
// the shuffled deck order. Seeded dealing is exercised in test_trail.mjs.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs'),{controls}=require('./field_driver.cjs')
const entry='frontier.html?dev=1'
boot(async({p,engine,snap,assert,pass,url})=>{
  // Keep the return address available even in a partial source build.
  // Install it as a local map, so the same draft survives a browser restart.
  await p.waitForFunction(()=>!!window.frontierTrial,null,{timeout:60000})
  await p.evaluate(()=>{
    const root=structuredClone(frontierTrial.root)
    root.routes.sites.city.map??='yard'
    localStorage.setItem('servants.mapper.v1.project.saved.frontier',JSON.stringify(root))
  })
  await p.goto(new URL(entry+'&local=1',url).href)
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  const key=k=>p.keyboard.press(k),click=k=>p.locator(k).first().click()
  await d.ev(()=>{state.story.act1Outcome='gate';state.caps=155})
  const initialize=()=>p.evaluate(()=>{
    const a=frontierTrial
    a.root.routes.sites.city.map??='yard'
    a.deal=()=>[{state:'ahead',id:a.pin,due:172,east:false,bypass:true,reason:false}]
  })
  await initialize()
  const all=await p.evaluate(()=>{
    const a=frontierTrial
    a.testWire()
    return a.root.encounters.map(c=>c.id)
  })
  const routeChoices={caravan:'Count out equal',traveler:'Follow the tracks',toll:'Five, then',inspection:'cite the driver',survey:'Stretch my blanket',wheel:'Pay the balance',poster:'post fell',coasters:'Buy a coaster',screen:'hold the lamp',choir:'whistle together',clinic:'wait its turn',copper:'Cross the pair',
    assay:'Shout a warning',borrow:'Carry the second',wheelchair:'Take the other handle',starter:'Split the starter',
    dye:'Pay for a clean rinse',mute:'Cut a second hole',kin:'Tell them about a stranger',cradle:'Buy the boots',
    relay:'Let the first',blind:'Sit with him'}
  const relics={ice:['box','Pack the seam','tar'],roll:['desk','Ring the bell twice','call'],switchback:['glass','Follow the cable','follow']}
  const chosen=process.argv.slice(3)
  const card=chosen.length?chosen:all
  let io
  for(const [i,id] of card.entries()){
    console.log('stop',i,id)
    await p.evaluate(id=>frontierTrial.pin=id,id)
    await key('F2')
    await click('#route [data-post='+(i%2?'city':'wells')+']')
    await click('#go');await click('#coverMiles')
    await p.locator('#enterStop').waitFor()
    if(!i)await snap('warning')
    await click('#enterStop')
    await p.waitForFunction(id=>window.frontierTrial?.field?.visit.here==='trail-'+id&&!document.querySelector('#road').open,id,{timeout:30000})
    io=await controls(p,engine,snap);await io.idle()
    await io.f.evaluate(()=>{
      const m=mapperSession.map
      panBy26(m.width*sceneScale*.5+offsetX-field.clientWidth/2,m.height*sceneScale*.5+offsetY-field.clientHeight/2)
    })
    await io.frames(24) // Sample after the game has faded up.
    await snap('stop-'+id)
    const state=await io.read()
    assert(!state.combat&&!state.errors.length)
    const ids=await io.f.evaluate(()=>mapperSession.map.actors.map(a=>a.id))
    if(id==='dogs'&&await p.evaluate(()=>!!frontierTrial.field.map.banks)){
      const proof=await p.evaluate(async()=>{
        const {field,kit,repo,record}=frontierTrial
        const W=await import('./world.mjs'),m=field.map
        const old=W.compile({...m,objects:m.objects.filter(o=>!o.verge)},kit.reg)
        const now=W.compile(m,kit.reg),lost=old.cells.find(c=>!now.at(c))
        const raw=record(),read=()=>repo.unpack(JSON.stringify(raw))
        const attempt=()=>{try{read();return true}catch{return false}}
        raw.field.at.cell=[lost.col,lost.row]
        const current=attempt()
        delete raw.road.verges
        const upgraded=read(),dest=upgraded.field.at.cell
        const free=!!now.at(W.hex(m,...dest))
        const again=repo.unpack(JSON.stringify(upgraded))
        const fixed=JSON.stringify(again.field.at.cell)===JSON.stringify(dest)
        raw.field.at.cell=[old.denied[0].col,old.denied[0].row]
        return {current,free,fixed,corrupt:attempt(),from:[lost.col,lost.row],dest,verges:upgraded.road.verges}
      })
      assert(!proof.current&&proof.free&&proof.fixed&&!proof.corrupt&&proof.verges===1)
      pass('Only a formerly walkable stop can move to an available adjacent route.',proof)
    }
    if(id==='dogs'){
      const dog=await io.f.evaluate(()=>[getNpcCombatant('trail-dogs-lead').roadDog,!!yardDog.here(),state.dog?.id||null])
      assert.deepEqual(dog.slice(0,2),[true,false])
      await io.use('trail-dogs-lead');await io.pick('shade cloth');await io.pick('On my way')
      pass('Distinct interactive road animal on the original dog rig',dog)
    }else if(id==='courier'){
      const attendants=await io.f.evaluate(()=>getZoneHumanCombatants().map(t=>t.id).filter(k=>k.startsWith('trail-courier-')))
      assert.deepEqual(attendants.sort(),['trail-courier-lead','trail-courier-watch'])
      const price=(await io.read()).cash
      await io.use('trail-courier-watch')
      await snap('bounty')
      await io.pick('Offer twenty');await io.pick('Go.')
      await io.idle()
      assert.equal((await io.read()).cash,price-20)
      await io.use(ids[0]);await io.pick('lose the report');await io.pick('On my way')
      await io.idle();await io.quick()
      const outcome=await io.read()
      await p.reload()
      io=await controls(p,engine,snap);await io.idle();await initialize()
      const restored=await io.read()
      assert.equal(restored.cash,outcome.cash)
      assert.equal(restored.flags['stop-courier'],'lost')
      assert.equal(restored.flags['tail-answer'],'pass')
      assert(await p.evaluate(()=>frontierTrial.active.road.events['road-cleared']))
      await io.use('trail-courier-watch');await io.pick('Walk away')
      await io.idle()
      assert.equal((await io.read()).cash,price-32)
      pass('Only the gate pursuit is here. Bought one clearance. Reload keeps the transaction.')
      await io.use(ids[0]);await io.pick('Walk away')
      pass('Resolved dispatch survives save. Reload gives no second payout.')
    }else if(['stake','signal','camp'].includes(id)){
      await io.use(({stake:'part-story-machine',signal:'part-story-wire',camp:'part-story-fire'})[id])
      await io.pick(({stake:'Turn the stake',signal:'Knock once',camp:'Cool the fire'})[id])
      await io.pick('On my way')
      pass('Interacted with physical discovery · '+id)
    }
    if(relics[id]){
      const [part,choice,flag]=relics[id]
      await io.use('part-story-'+part)
      await io.pick(choice)
      await io.wait(()=>!document.querySelector('#clockCurtain21')?.getAnimations().length)
      await io.shot('result-'+id)
      await io.pick('On my way')
      await io.idle()
      const a=await io.read()
      assert.equal(a.flags['stop-'+id],flag)
      await io.quick()
      await p.reload()
      io=await controls(p,engine,snap);await io.idle();await initialize()
      await io.use('part-story-'+part)
      await io.pick('Walk away')
      await io.idle()
      const b=await io.read()
      for(const k of ['bag','cash','minute','xp','standing'])assert.deepEqual(a[k],b[k])
      assert.equal(b.flags['stop-'+id],flag)
      if(id!=='ice')assert(await p.evaluate(()=>frontierTrial.active.road.events.scout))
      else assert.equal(b.standing.clinic,(state.standing.clinic||0)+5)
      pass('Retained '+id+' after reentry without a second payment',flag)
    }
    if(routeChoices[id]){
      await io.use(ids[0])
      await io.pick(routeChoices[id])
      if(card.length<=15)await io.shot('deal-'+id)
      await io.pick('On my way')
      const data=await io.read()
      assert(data.flags['stop-'+id])
      pass('Reached local exchange · '+id,data.flags['stop-'+id])
    }
    if(routeChoices[id]||relics[id]||['dogs','courier','stake','signal','camp'].includes(id)){
      await io.idle();await io.click('part-left-marker')
    }else await key('F2')
    await click('#leaveStop')
    await click('#coverMiles')
    await p.waitForFunction(id=>!document.querySelector('#road').open&&frontierTrial.active.road.events['passed-'+id],id,{timeout:30000})
    await io.idle()
    const after=await p.evaluate(()=>{const a=frontierTrial;return a.repo.unpack(JSON.stringify(a.record())).road})
    assert(!after.trip)
    if(id==='copper')assert.equal(after.deadline,63)
    assert.equal(after.at,i%2?'city':'wells')
  }
  pass('Physical encounter maps, safe start, field controls and onward arrival',card)
},entry)
