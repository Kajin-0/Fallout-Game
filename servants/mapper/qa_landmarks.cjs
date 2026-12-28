'use strict'
const {boot}=require('./checks.cjs')
const {controls}=require('./field_driver.cjs')
boot(async ctx=>{
  const {p,snap,assert,pass,engine}=ctx
  const click=id=>p.locator('#'+id).click(),key=k=>p.keyboard.press(k)
  const ready=()=>p.locator('#loading').waitFor({state:'hidden'})
  await ready()
  const landmarks=[['wicket','pass window','civic-section','office'],['forebay','changeover','plant-section','brake']]
  if(process.argv.includes('--streets'))landmarks.push(
    ['den','one long pull','den-section','bread','call','repairs'],
    ['klamath','green weight','klamath-section','dry','scale','inn'],
    ['hills','spring shift','hills-section','front','bleed','tenant'],
    ['reno','preliminary bouts','reno-section','tickets','gong','shop'])
  for(const [map,name,id,part,device,other] of landmarks){
    await click('open')
    await click('study-'+map)
    await ready()
    await p.waitForFunction(label=>document.querySelector('#mapTitle').innerText.toLowerCase().includes(label),name)
    await click('save')
    const saved=await p.evaluate(id=>JSON.parse(localStorage.getItem('servants.mapper.v1.project.saved.'+id)),id)
    assert.equal(saved.maps.length,1)
    assert.equal(saved.maps[0].actors.length,0)
    assert(!saved.routes&&!saved.districtPilot)
    await p.reload()
    await ready()
    await snap(map+'-edit',p)
    await key('F5')
    const g=await controls(p,engine,snap)
    await g.idle()
    assert.equal((await g.read()).id,map)
    await g.frames(16)
    await g.shot(map+'-street')
    const initial=await g.read()
    if(device){
      const flag=map+'-'+device
      assert(!initial.flags[flag])
      await g.click('part-'+device)
      await g.wait(k=>mapperSession.visit.flags[k],flag)
      await g.idle()
      const operated=await g.read()
      assert(operated.flags[flag]&&operated.minute>initial.minute)
      await key('Home')
      await g.frames(8)
      await g.shot(map+'-use')
    }
    const roof=id=>saved.maps[0].objects.find(o=>o.bundle===id&&o.door)?.group||id
    await g.inside(roof(part))
    await key('Home')
    await g.frames(6)
    await g.shot(map+'-inside')
    const a=await g.read()
    assert.equal(a.group,roof(part))
    assert(!a.errors.length)
    if(other){
      await g.inside(roof(other))
      assert.equal((await g.read()).group,roof(other))
      await g.walk(...initial.at)
      assert.deepEqual((await g.read()).at,initial.at)
      pass('Operated, entered two buildings and returned',{map,device,other})
    }
    await key('F5')
    await p.locator('#session').waitFor({state:'hidden'})
    assert(!await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('servants.frontier.'))))
    pass('Isolated edit, disk reload, play, interior and return',{map,room:part,at:a.at})
  }
})
