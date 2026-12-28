'use strict'
// Repeatable field → workbench → field loop. Inspect game pixels in floor
// coordinates so different monitor scales do not affect this comparison.
const {boot}=require('./checks.cjs')
const fs=require('node:fs'),{controls}=require('./field_driver.cjs')
boot(async({p,url,assert,snap,file,pass,engine})=>{
  const key=k=>p.keyboard.press(k),click=s=>p.locator(s).click()
  const prefix='servants.mapper.v1.project.'
  const read=(suffix='draft')=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),prefix+suffix)
  const shown=()=>p.locator('#loading').waitFor({state:'hidden'})
  const slot=()=>read('saved.dry-wells')
  const refresh=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const project=()=>p.waitForFunction(()=>localStorage.getItem('servants.mapper.v1.project.draft')?.includes('dry-wells'))
  await shown();await click('#open');await click('#dry-wells');await project();await shown()
  const source=await p.evaluate(()=>fetch('./dry-wells.json').then(r=>r.json()))
  assert.deepEqual(await read(),source)
  const mark={x:1125,y:1152}
  const capture=async label=>{
    await key('F5')
    const f=await engine()
    const data=await f.evaluate(({x,y})=>{
      const s=mapperSession,m=s.zone.mapper
      const {e,f}=ctx.getTransform()
      const {data}=ctx.getImageData(x+e-68,y+f-89,150,116)
      const buffer=new Uint8Array(data.buffer)
      let text=''
      for(let i=0;i<buffer.length;i+=2048)text+=String.fromCharCode(...buffer.slice(i,i+2048))
      return {region:s.map.id,at:[player.cell.col,player.cell.row],blocked:!m.cellAt(x,y),seen:s.visit.seen,
        ids:m.scene.entries.filter(e=>e.o.x===x&&e.o.y===y).map(e=>e.o.id),bitmap:btoa(text)}
    },mark)
    assert.equal(data.region,'yard')
    assert.deepEqual(data.at,source.maps[0].spawn)
    assert.deepEqual(data.seen,{})
    await snap(label)
    if(data.blocked){
      const io=await controls(p,engine,snap)
      await io.room('bay',11,22)
      await io.use('dw-socket')
      assert.equal((await io.read()).seen['dw-socket'],1)
      await io.pick('Goodbye')
      await io.idle()
      await io.exit('square','square')
      await snap('06-working-link')
      pass('Walked into the bay, talked and crossed a link in the edited map')
    }
    await key('F5');await p.locator('#session').waitFor({state:'hidden'})
    return {...data,bitmap:Buffer.from(data.bitmap,'base64')}
  }
  await click('[data-desk=project]')
  for(const name of ['square','works','under','yard']){
    await click('[data-map='+name+']');await shown()
    await snap('atlas-'+name)
  }
  await click('#checkWorld')
  const audit=p.locator('#board')
  await audit.getByText('All required approaches and links pass.',{exact:true}).waitFor()
  assert.deepEqual(await audit.locator('[data-open]').evaluateAll(rows=>rows.map(r=>r.dataset.open)),source.maps.map(m=>m.id))
  assert.equal(await audit.locator('[data-issue]').count(),0)
  await snap('01-site-check');await key('Escape')
  await p.selectOption('#previewHour','22');await refresh()
  await snap('02-night')
  await p.fill('#findPiece','drive')
  await click('[data-find=drive]');await click('#lampSettings')
  await p.fill('#powerL','48');await click('#commitForm')
  assert.equal((await read()).maps[0].objects.find(o=>o.id==='drive').lamp.strength,.48)
  await key('Control+z');assert.deepEqual(await read(),source)
  await p.selectOption('#previewHour','')
  await click('#fit');await key('Escape');await refresh()
  pass('Same Dry Wells document, select all four sites, audit, lamp preview and undo')
  const a=await capture('03-before')
  assert(!a.blocked&&!a.ids.length)
  await click('[data-desk=assets]')
  await p.fill('#search','handcart');await click('[data-proto=handcart]')
  await click('#fit')
  const r=await p.locator('#field').boundingBox()
  const {width,height}=source.maps[0]
  const z=Math.min((r.width-40)/width,(r.height-70)/height)
  const x=r.x+(r.width-width*z)/2+mark.x*z,y=r.y+(r.height-height*z)/2+mark.y*z
  await p.mouse.move(x,y)
  for(let i=0;i<4;i++){await p.mouse.wheel(0,-100);await refresh()}
  await snap('04-proposal')
  await p.mouse.click(x,y);await key('Escape');await refresh()
  const current=await read(),newObject=current.maps[0].objects.at(-1)
  assert.deepEqual([newObject.x,newObject.y,newObject.proto],[mark.x,mark.y,'handcart'])
  const revised=structuredClone(source)
  revised.maps[0].objects.push(newObject)
  assert.deepEqual(revised,current)
  await key('Control+s');assert.deepEqual(await slot(),current)
  const [copy]=await Promise.all([p.waitForEvent('download'),click('#export')])
  await copy.saveAs(file('revision.json'))
  assert.deepEqual(JSON.parse(fs.readFileSync(file('revision.json'),'utf8')),current)
  await p.reload();await shown()
  assert.deepEqual(await read(),current)
  await click('#open');await click('#sampleMap');await shown()
  await click('#open');await click('[data-file="0"]');await shown()
  assert.deepEqual(await read(),current)
  pass('Pointer zoom, snapped placement, save, download, reload, F01 switch and explicitly reopen',newObject)
  const b=await capture('05-after')
  assert(b.blocked);assert.deepEqual(b.ids,[newObject.id])
  let diff=0
  for(let n=0;n<a.bitmap.length;n+=4)
    if(Math.abs(a.bitmap[n+3]-b.bitmap[n+3])>42)diff++
  assert(diff>1000)
  assert.deepEqual(await read(),current)
  assert.deepEqual(await p.evaluate(()=>fetch('./dry-wells.json').then(r=>r.json())),source)
  assert.equal(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('servants.field.')).length),0)
  pass('F5, new collision and changed game pixels, F5 back with no journey or sample writes',{diff})
  await click('[data-desk=project]')
},'')
