'use strict'
// Run a revised version of the sample as a persistent local game. The
// project revision, release journey and disposable preview must never mix.
const {boot}=require('./checks.cjs')
boot(async({p,url,assert,snap,pass,engine,errors})=>{
  const click=s=>p.locator(s).click()
  const key=k=>p.keyboard.press(k)
  const shown=()=>p.locator('#loading').waitFor({state:'hidden'})
  const read=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k)
  const source=()=>read('servants.mapper.v1.project.draft')
  const store=()=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('servants.field.')))
  await shown();await click('#open');await click('#dry-wells')
  await p.waitForFunction(()=>document.querySelector('#mapTitle').textContent==='South Yard')
  await shown();await click('[data-desk=project]')
  const original=await source()
  const active=original.maps.find(m=>m.id===original.entry)
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1024,768]]){
    await p.setViewportSize({width,height});await click('#fit')
    const metrics=await p.evaluate(()=>{
      const ids=['new','open','save','export','play','tools','desks','field']
      const nodes=ids.map(id=>document.getElementById(id))
      const boxes=nodes.map(e=>e.getBoundingClientRect()),canvas=boxes.at(-1)
      return {w:canvas.width,h:canvas.height,clipped:boxes.filter(b=>b.left<0||b.right>innerWidth+.1||b.top<0||
        b.bottom>innerHeight+.1||b.width<10||b.height<10).length,
        tools:nodes[5].scrollWidth-nodes[5].clientWidth,tabs:nodes[6].scrollWidth-nodes[6].clientWidth}
    })
    await snap('workspace-'+width)
    assert(metrics.w>=445&&metrics.h>=390&&!metrics.clipped&&metrics.tools<=1&&metrics.tabs<=1,JSON.stringify({width,metrics}))
  }
  pass('Desktop header, tools, work surface and tabs fit four viewport sizes')
  await p.setViewportSize({width:1280,height:720})
  await click('[data-desk=build]');await click('#newRoom');await snap('room');await key('Escape')
  await click('[data-desk=field]');await click('[data-person=dw-socket]');await click('#editPerson')
  await p.locator('#commitForm').scrollIntoViewIfNeeded()
  await snap('worksheet')
  const excess=await p.locator('#body').evaluate(e=>e.scrollWidth-e.clientWidth)
  assert(excess<=1,'Person form overflows '+excess)
  await key('Escape')
  await click('[data-desk=project]')
  await click('[data-exit=square]');await p.fill('#minutesExit','17')
  await p.fill('#labelExit','Market gate');await p.locator('#walkExit').check()
  await click('#writeExit')
  const edited=await source(),link=edited.maps[0].exits.find(e=>e.id==='square')
  assert(link.step&&link.label==='Market gate'&&link.minutes===17)
  await click('[data-exit=square]');await click('#removeExit')
  const removed=await source()
  assert(!removed.maps[0].exits.some(e=>e.to==='square'))
  assert(!removed.maps.find(m=>m.id==='square').exits.some(e=>e.to===active.id))
  await key('Control+z');assert.deepEqual(await source(),edited)
  await key('Control+z');assert.deepEqual(await source(),original)
  pass('Edit local crossing settings, unlink the reciprocal pair and undo each transaction')
  await click('#settings')
  const rev=original.revision+1
  await p.selectOption('#entryM','square');await p.fill('#revisionM',String(rev))
  await p.fill('#projName','Night queue')
  await click('#commitForm')
  await click('#visitSaved')
  assert.match(await p.locator('#toast').textContent(),/Save/)
  await click('#save')
  const copy=await source()
  assert.equal(copy.entry,'square')
  assert.equal(copy.revision,rev)
  const base='servants.field.local.'+copy.id+'.r'+rev+'.'
  // All windows share this one origin, including the editor's old slots.
  await p.context().route('**/*',r=>{
    const target=new URL(r.request().url())
    if(/^https?:/.test(target.protocol)&&target.origin!==url.origin){
      errors.push('External request');return r.abort()
    }
    return r.continue()
  })
  p.context().on('page',win=>{
    win.on('pageerror',e=>errors.push(e.message))
    win.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))})
    win.on('response',r=>{if(r.status()>=400||new URL(r.url()).origin!==url.origin)errors.push(r.url())})
  })
  const run=async()=>{
    const [win]=await Promise.all([p.context().waitForEvent('page'),click('#visitSaved')])
    await win.waitForURL(new URL('game.html?local='+copy.id,url).href)
    return [win,await engine(win)]
  }
  const [local,f]=await run()
  const start=await f.evaluate(()=>[mapperSession.visit.here,state.clockMin,mapperSession.root.title])
  assert.deepEqual(start,['square',600,'Night queue'])
  await local.keyboard.press('l')
  const choose=v=>f.locator('.choices button').filter({hasText:v}).first().click()
  await choose('Rest here');await choose('One hour')
  await f.waitForFunction(()=>state.clockMin===660&&mapperSession.api.free())
  await local.keyboard.press('F6');await local.locator('#notice').filter({hasText:'Quick save'}).waitFor()
  assert.equal((await read(base+'quick')).visit.minute,660)
  await local.keyboard.press('F7');await local.locator('#saves').waitFor()
  await snap('slots',local);await local.close()
  const [again,g]=await run()
  assert.deepEqual(await g.evaluate(()=>[mapperSession.visit.here,state.clockMin]),['square',660])
  await snap('permanent',again)
  assert((await store()).every(k=>k.startsWith(base)))
  pass('World settings revision and new start, warning on dirty launch, save, rest and reopen through Play saved project')
  // Navigate the actual second play window, keeping the browser store.
  const release=again
  await release.setViewportSize({width:1280,height:720})
  await release.goto(new URL('game.html',url).href)
  const e=await engine(release)
  assert.deepEqual(await e.evaluate(()=>[mapperSession.visit.here,state.clockMin,mapperSession.root.title]),['yard',600,'Dry Wells'])
  await release.keyboard.press('F6');await release.locator('#notice').filter({hasText:'Quick save'}).waitFor()
  const full='servants.field.release.'+original.id+'.r'+original.revision+'.quick'
  assert.equal((await read(full)).visit.here,'yard')
  assert.equal((await read(base+'quick')).visit.here,'square')
  assert.deepEqual(await source(),copy)
  assert.deepEqual(await read('servants.mapper.v1.project.saved.dry-wells'),copy)
  assert.deepEqual(await p.evaluate(()=>fetch('dry-wells.json').then(r=>r.json())),original)
  await snap('separate',release)
  pass('Bundled release on the same origin gets independent game saves without touching either editor document')
})
