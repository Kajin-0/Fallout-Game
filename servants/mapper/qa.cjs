'use strict'
// Serve the unpacked local edition first. All files written by this suite are private.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const {chromium}=require('playwright')
const root=new URL(process.argv[2]||'http://127.0.0.1:8174/mapper/')
assert.equal(root.hostname,'127.0.0.1')
assert(process.env.GATE_PROOF,'Set GATE_PROOF outside the checkout')
const dir=path.resolve(process.env.GATE_PROOF)
assert(!dir.startsWith(path.resolve(__dirname,'../..')+path.sep),'Keep proof outside Git')
fs.mkdirSync(dir,{recursive:true})
const file=name=>path.join(dir,name)
const errors=[], external=[], results=[], timings={}
const hash=text=>crypto.createHash('sha256').update(text).digest('hex')
function pass(name,value=true) {
  results.push({name,value})
  console.log('PASS',name,JSON.stringify(value))
}

async function verify() {
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-dev-shm-usage']})
  const ctx=await browser.newContext({viewport:{width:1536,height:960},acceptDownloads:true})
  const p=await ctx.newPage()
  const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const snap=async name=>{await wait();await p.screenshot({path:file(name+'.png')})}
  const click=id=>p.locator('#'+id).click()
  const key=k=>p.keyboard.press(k)
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('servants.mapper.v1.saved.mile-nine')))
  const draft=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('servants.mapper.v1.draft')))
  const openFile=async file=>{
    await click('open')
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),click('importBtn')])
    await chooser.setFiles(file)
  }
  const choose=async id=>{
    await p.locator('#search').fill(id)
    await p.locator('[data-proto="'+id+'"]').click()
  }
  const download=async name=>{
    const [d]=await Promise.all([p.waitForEvent('download'),click('export')])
    await d.saveAs(file(name))
    return JSON.parse(fs.readFileSync(file(name)))
  }
  let cam
  function at(x,y){return [cam.x+x*cam.zoom,cam.y+y*cam.zoom]}
  async function fit({width=1672,height=960}={}){
    await click('fit')
    const b=await p.locator('#field').boundingBox()
    const zoom=Math.min((b.width-40)/width,(b.height-70)/height)
    cam={x:b.x+(b.width-width*zoom)/2,y:b.y+(b.height-height*zoom)/2,zoom}
  }
  const ground=(x,y)=>p.mouse.click(...at(x,y))
  const drag=async(a,b)=>{
    await p.mouse.move(...a)
    await p.mouse.down()
    await p.mouse.move(...b,{steps:12})
    await p.mouse.up()
  }
  const loaded=()=>p.locator('#loading').waitFor({state:'hidden'})
  let f,scale
  async function startPlay(viaKey) {
    const t=performance.now()
    if (viaKey) await key('F5')
    else await click('play')
    await p.locator('iframe').waitFor()
    await p.locator('#starting').waitFor({state:'hidden',timeout:65000})
    f=p.frames().find(frame=>frame.url().includes('playtest.html'))
    assert(f,'actual local Servants frame')
    const b=await f.locator('#scene').boundingBox()
    scale={x:b.x,y:b.y,k:b.width/1672}
    return performance.now()-t
  }
  const position=()=>f.evaluate(()=>[player.x,player.y])
  const worldClick=(x,y)=>p.mouse.click(scale.x+scale.k*x,scale.y+scale.k*y)
  async function walk(x,y){
    await worldClick(x,y)
    await f.waitForFunction(([x,y])=>!player.moving && player.x===x && player.y===y,[x,y])
  }

  try {
    await ctx.route('**/*',route=>{
      const url=new URL(route.request().url())
      if (['http:','https:'].includes(url.protocol) && url.origin!==root.origin) {
        external.push(url.origin)
        return route.abort()
      }
      return route.continue()
    })
    p.on('pageerror',e=>errors.push(String(e).slice(0,230)))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,230))})
    p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
    p.on('dialog',d=>d.accept())
    p.setDefaultTimeout(12000)
    const t=performance.now()
    await p.goto(root.href)
    await loaded()
    timings.editorMs=Math.round(performance.now()-t)
    // Keep every F01 location assertion fixed while B is the fresh-install view.
    await click('open')
    await click('sampleMap')
    const summary=await p.evaluate(async()=>{
      const cat=await (await fetch('kit/catalog.json')).json()
      const thumbs=[...document.querySelectorAll('#cards img')]
      // Off-screen cards normally decode only on scroll. Verify every image here.
      for(const img of thumbs)img.loading='eager'
      await Promise.all(thumbs.map(img=>img.decode()))
      const ids=new Set(cat.pieces.map(p=>p.id))
      const decoded=thumbs.filter(i=>i.naturalWidth&&i.naturalHeight).map(i=>i.parentElement.dataset.proto)
      const kit=decoded.filter(id=>ids.has(id))
      return {counts:[cat.pieces.length,kit.length,new Set(cat.pieces.map(i=>i.rgbaSHA256)).size],
        unique:new Set(kit).size,fixtures:decoded.filter(id=>!ids.has(id)).sort()}
    })
    const bank=await p.evaluate(async()=> (await (await fetch('kit/catalog.json')).json()).pieces)
    const originalIds=require('./kit.json').flatMap(s=>s.pieces.map(p=>p.id))
    assert.equal(originalIds.length,65)
    assert.deepEqual(bank.slice(0,65).map(p=>p.id),originalIds)
    const prior=65+require('./garage-kit.json').reduce((n,s)=>n+s.pieces.length,0)
    assert.equal(prior,238)
    const total=prior+require('./settlement-kit.json').reduce((n,s)=>n+s.pieces.length,0)
    assert(bank.slice(prior,total).every(p=>p.bank==='F03'))
    const extra=bank.length<=total?[]:require('./frontier-kit.json').flatMap(g=>g.pieces.map(p=>p.id))
    assert.deepEqual(bank.slice(total).map(p=>p.id),extra)
    assert(bank.slice(total).every(p=>p.bank==='F04'))
    const expected=total+extra.length
    assert.deepEqual(summary.counts,[expected,expected,expected])
    assert.equal(summary.unique,expected)
    // The street palette also exposes existing campaign props. They use
    // game art directly and do not increase the size of the imported kit.
    assert.deepEqual(summary.fixtures,extra.length?['grant-board','siding-rail','spittoon','yard-doc']:[])
    pass('Individual decoded thumbnails and distinct RGBA hashes',summary)
    for (const [width,height] of [[1024,720],[1280,800],[1536,960]]) {
      await p.setViewportSize({width,height})
      await wait()
      const bad=await p.evaluate(()=>['tools','groups','info','inspector','library','cards'].filter(id=>{
        const el=document.getElementById(id)
        return el.scrollWidth > el.clientWidth+1
      }))
      assert.deepEqual(bad,[],'Horizontal overflow at '+width)
    }
    pass('Desktop layouts',[1024,1280,1536])
    await click('save')
    const original=await saved()
    await fit()
    await choose('tyres')
    await ground(789,704)
    assert(await p.locator('#play').isDisabled())
    await key('s')
    await ground(915,736)
    assert.deepEqual((await draft()).spawn,[10,18])
    assert(await p.locator('#play').isEnabled())
    await key('Control+z')
    assert(await p.locator('#play').isDisabled())
    await key('Control+z')
    assert.deepEqual(await draft(),original)
    await p.locator('#search').fill('')
    await key('Escape')
    pass('Blocked start disables play, moving it repairs the map, undo restores the exact sample')
    await click('grid')
    await click('collision')
    await snap('02-navigation')
    await click('collision')
    await click('grid')
    await click('roof')
    await snap('01-editor-exterior')
    await click('roof')
    // An actual blank document. Author adjacent floor, wall and props solely via pointer input.
    await click('new')
    await fit(await draft())
    assert.equal((await draft()).objects.length,0)
    await choose('cement')
    await drag(at(678,410),at(914,428))
    const stroke=Object.values((await draft()).terrain).filter(t=>t==='cement').length
    assert(stroke>=2)
    await choose('frame')
    await ground(846,620)
    await choose('tin')
    await ground(750,644)
    await choose('tyres')
    await ground(789,704)
    assert.deepEqual((await draft()).objects.map(o=>o.proto),['frame','tin','tyres'])
    await key('v')
    await ground(789,666)
    assert.equal(await p.locator('.card small').textContent(),'tyres-1')
    await snap('03-from-blank')
    await click('save')
    pass('New map, terrain drag, wall, doorway and prop created',stroke)
    await click('open')
    await p.locator('#body button[data-file]').filter({hasText:'Mile Nine'}).click()
    assert.deepEqual(await draft(),original)
    await fit()
    // Wheel around an off-center point, then pan. The expected floor point
    // is computed independently from the input, never read from the editor.
    const focus=at(1204,620), old=cam.zoom
    await p.mouse.move(...focus)
    await p.mouse.wheel(0,-180)
    await wait()
    cam.zoom=old*Math.exp(.324)
    cam.x=focus[0]-(focus[0]-cam.x)*cam.zoom/old
    cam.y=focus[1]-(focus[1]-cam.y)*cam.zoom/old
    await p.keyboard.down('Space')
    await drag(at(920,610),at(920,610).map((v,i)=>v+(i? -25:33)))
    await p.keyboard.up('Space')
    cam.x+=33;cam.y-=25
    await choose('oil')
    await p.mouse.move(...at(1167,736))
    await snap('04-brush')
    await ground(1167,736)
    const first=(await draft()).objects.at(-1)
    assert.deepEqual([first.proto,first.x,first.y],['oil',1167,736])
    await key('v')
    await ground(1167,700)
    assert.equal(await p.locator('.card small').textContent(),first.id)
    await drag(at(1167,700),at(1251,700))
    let changed=(await draft()).objects.at(-1)
    assert.deepEqual([changed.id,changed.x,changed.y],[first.id,1251,736])
    const label=p.locator('[data-field=label]')
    await label.fill('Reserve drum')
    await label.press('Enter')
    await p.locator('[data-field=solid]').uncheck()
    changed=(await draft()).objects.at(-1)
    assert.equal(changed.solid,false)
    assert.equal(changed.label,'Reserve drum')
    await snap('05-zoom-move-inspect')
    pass('Wheel, pan, place, alpha pick, drag and property edits preserve object ID',changed)
    await choose('copper')
    await ground(1251,736)
    const repainted=await draft()
    assert.deepEqual(repainted.objects.at(-1),changed)
    assert.deepEqual(repainted.objects.slice(0,-1),original.objects)
    assert.equal(Object.keys(repainted.terrain).filter(k=>repainted.terrain[k]!==original.terrain[k]).length,1)
    await key('Control+z')
    assert.deepEqual((await draft()).terrain,original.terrain)
    await key('Control+Shift+z')
    assert.deepEqual(await draft(),repainted)
    await key('Control+z')
    await key('v')
    await ground(1251,701)
    await key('Delete')
    assert.deepEqual(await draft(),original)
    pass('Independent terrain paint, undo, redo, delete restore complete scene')
    await fit()
    await choose('case')
    await p.keyboard.down('Alt')
    await ground(1270,744)
    await p.keyboard.up('Alt')
    const recover=await draft()
    assert.deepEqual([recover.objects.at(-1).x,recover.objects.at(-1).y],[1270,744])
    await p.reload()
    await loaded()
    assert.deepEqual(await draft(),recover)
    assert.deepEqual(await saved(),original)
    await click('open')
    await p.locator('#body button[data-file]').filter({hasText:'Mile Nine'}).click()
    assert.deepEqual(await draft(),original)
    pass('Free placement survives draft recovery without overwriting the saved version')
    await p.locator('#search').fill('')
    await p.locator('[data-group="props"]').click()
    await key('Escape')
    await snap('06-editor')
    const exported=await download('original.json')
    assert.deepEqual(exported,original)
    await p.reload()
    await loaded()
    assert.deepEqual(await draft(),original)
    await openFile({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{"version":88}')})
    await p.locator('#toast').filter({hasText:'Cannot open'}).waitFor()
    assert.deepEqual(await draft(),original)
    await openFile(file('original.json'))
    await wait()
    assert.deepEqual(await draft(),original)
    pass('Save, reopen, export, refresh, reject bad version and reimport',hash(JSON.stringify(original)))
    await p.evaluate(()=>localStorage.setItem('lastdraw21.slot.0','campaign sentinel'))
    timings.playMs=Math.round(await startPlay(false))
    const live=await f.evaluate(()=>{
      const z=SERVANTS_ZONES[ACTIVE_ZONE_ID], g=z.mapper
      const A=g.cellAt(1083,544), B=g.cellAt(1125,576)
      const cast=castFrame, draw=ctx.drawImage
      let vault=false,blits=0
      try {
        castFrame=function(gc,skin,...rest){
          vault=gc===ctx && skin==='Vault'
          try{return cast(gc,skin,...rest)}finally{vault=false}
        }
        ctx.drawImage=function(...args){if(vault)blits++;return draw.apply(this,args)}
        renderScene16()
      } finally {castFrame=cast;ctx.drawImage=draw}
      return {zone:ACTIVE_ZONE_ID,skin:playerSkin(),width:art.cast.Vault.naturalWidth,blits,
        actor:[player.x,player.y],graph:cells.length,shared:cells.every((c,i)=>c===g.cells[i]),
        blocked:!A.near.includes(B) && !B.near.includes(A),
        via:findPath(B,A).map(n=>[n.x,n.y]),
        same:g.scene.map,isolated:localStorage.getItem('lastdraw21.slot.0')===null}
    })
    assert.deepEqual(live.same,original)
    delete live.same
    assert.equal(live.zone,'mapper-mile-nine')
    assert.equal(live.skin,'Vault')
    assert(live.width>0 && live.blits>0 && live.shared && live.blocked && live.isolated)
    assert(live.via.some(([x,y])=>x===915 && y===608))
    pass('Servants zone, live Vault canvas draw, graph identity, detour and save isolation',live)
    await snap('07-before')
    const vehiclePixels=()=>f.evaluate(()=>{
      const data=ctx.getImageData(868,700,261,137).data
      let n=0
      for (let i=3;i<data.length;i+=4) if (data[i]>192) n++
      return n
    })
    const oldPixels=await vehiclePixels()
    const wallPoint=[1104,556]
    await worldClick(...wallPoint)
    await wait()
    assert.deepEqual(await position(),live.actor)
    assert(await f.evaluate(()=>!player.moving && !route.length))
    await walk(1125,576)
    await worldClick(...wallPoint)
    await wait()
    assert.deepEqual(await position(),[1125,576])
    await snap('08-solid-panel')
    const track=await f.evaluate(()=>{
      const world=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper
      return world.scene.solids.map(o=>({id:o.id,poly:o.poly}))
    })
    assert(track.some(x=>x.id==='front-r'))
    // Record the real interpolated feet at every animation frame.
    await f.evaluate(()=>{
      window.testTrack=[]
      const collect=()=>{window.testTrack.push([player.x,player.y,player.phase,performance.now()]);window.traceFrame=requestAnimationFrame(collect)}
      collect()
    })
    await worldClick(1083,544)
    await f.waitForFunction(()=>player.moving)
    await f.waitForFunction(()=>player.x<1005 && player.moving)
    await snap('09-enter')
    await f.waitForFunction(()=>!player.moving && player.x===1083 && player.y===544)
    await f.waitForFunction(()=>SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.reveal.get('bay')===1)
    await walk(915,480)
    await snap('10-inside')
    await walk(1083,544)
    await worldClick(...wallPoint)
    await wait()
    assert.deepEqual(await position(),[1083,544])
    await walk(1125,576)
    await f.waitForFunction(()=>SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.reveal.get('bay')===0)
    await snap('11-exit')
    const steps=await f.evaluate(()=>{cancelAnimationFrame(window.traceFrame);return window.testTrack})
    const paths=steps.slice(1).map((r,i)=>[steps[i],r]).filter(([a,b])=>a[0]!==b[0]||a[1]!==b[1])
    const plane=([x,y])=>y+x/4-831.5
    const crossing=paths.filter(([a,b])=>plane(a)*plane(b)<0).map(([a,b])=>a[0]+(b[0]-a[0])*plane(a)/(plane(a)-plane(b)))
    assert.equal(crossing.length,2)
    assert(crossing.every(x=>x>897 && x<979))
    assert(new Set(paths.map(([,b])=>Math.floor(b[2]*16))).size>=6)
    const {blocker}=await import('./world.mjs')
    const solids=await f.evaluate(()=>SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene.solids)
    for(const [[x,y],b] of paths) assert.equal(blocker(solids,{x,y},{x:b[0],y:b[1]}),null)
    const deltas=steps.slice(1).map((r,i)=>r[3]-steps[i][3]).sort((a,b)=>a-b)
    timings.frames={samples:deltas.length,median:deltas[Math.floor(deltas.length*.5)],p95:deltas[Math.floor(deltas.length*.95)],max:deltas.at(-1)}
    fs.writeFileSync(file('feet.json'),JSON.stringify(steps))
    pass('Blocked panel both ways, two real threshold crossings, cutaway, no footprint intersections',{crossing,movingFrames:paths.length})
    await f.locator('[data-zone-prop="part-freight"]').click()
    await f.locator('#modal[open]').waitFor()
    assert((await f.locator('#modal').innerText()).includes('spark plugs'))
    const afterChest=await position()
    await snap('12-parts')
    await f.getByText('Close the lid.',{exact:true}).click()
    await f.locator('#modal').waitFor({state:'hidden'})
    assert.notDeepEqual(afterChest,[1125,576])
    pass('Real walk-to-container interaction',afterChest)
    await p.keyboard.down('Shift')
    await walk(915,224)
    await p.keyboard.up('Shift')
    await key('Home')
    await wait()
    assert.equal(await f.evaluate(()=>SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.reveal.get('bay')),0)
    await snap('12b-behind')
    pass('Exterior trip around the back keeps the room closed',await position())
    await key('F5')
    await p.locator('#session').waitFor({state:'hidden'})
    assert.equal(await p.evaluate(()=>localStorage.getItem('lastdraw21.slot.0')),'campaign sentinel')
    await fit()
    await choose('roadster')
    await ground(999,800)
    await key('v')
    await ground(995,746)
    const revision=await draft()
    const vehicle=revision.objects.at(-1)
    assert.deepEqual([vehicle.proto,vehicle.x,vehicle.y],['roadster',999,800])
    await snap('13-change')
    await key('Control+s')
    assert.deepEqual(await saved(),revision)
    assert.deepEqual(await download('modified.json'),revision)
    await click('open')
    await click('sampleMap')
    assert.deepEqual(await draft(),original)
    await openFile(file('modified.json'))
    await p.waitForFunction(()=>JSON.parse(localStorage.getItem('servants.mapper.v1.draft')).objects.at(-1).proto==='roadster')
    assert.deepEqual(await draft(),revision)
    timings.replayMs=Math.round(await startPlay(true))
    const replay=await f.evaluate(id=>{
      const m=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper
      return {object:m.scene.ids.get(id).o,blocked:!m.cellAt(999,800),cells:cells.length,doc:m.scene.map}
    },vehicle.id)
    assert.deepEqual(replay.doc,revision)
    delete replay.doc
    assert.deepEqual(replay.object,vehicle)
    assert(replay.blocked && replay.cells<live.graph)
    await snap('14-after')
    const newPixels=await vehiclePixels()
    assert(newPixels-oldPixels>12000,'Added car must be drawn on the actual game canvas')
    pass('New opaque scene pixels over the previously open road',{oldPixels,newPixels})
    await worldClick(999,800)
    await wait()
    assert.deepEqual(await position(),live.actor)
    assert(await f.evaluate(()=>!player.moving && !route.length))
    await click('back')
    assert.deepEqual(await draft(),revision)
    pass('F5 and toolbar, JSON reload, replayed new object and changed walkability',replay)
    assert.deepEqual(external,[])
    assert.deepEqual(errors,[])
    pass('No external requests, uncaught errors, HTTP or console errors')
    const metrics={browser:browser.version(),node:process.version,timings,errors,external,results}
    fs.writeFileSync(file('metrics.json'),JSON.stringify(metrics,null,2)+'\n')
    console.log('MEASURED',JSON.stringify(timings))
  } catch (e) {
    await p.screenshot({path:file('failed.png')}).catch(()=>{})
    console.error('ERRORS',errors.slice(0,6),external.slice(0,6))
    throw e
  } finally {await browser.close()}
}
verify().catch(e=>{console.error(e.stack?.slice(0,1750));process.exitCode=1})
