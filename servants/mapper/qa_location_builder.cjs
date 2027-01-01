'use strict'
// Run against a loopback source editor with the reviewed library. Fresh
// Playwright context only. Never edit a pre-existing draft or player slot.
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const fs=require('node:fs')
const {chromium}=require('playwright')
const sha=text=>createHash('sha256').update(text).digest('hex')
async function exercise(p,url,mark=async()=>{},extended=true){
  assert(['127.0.0.1','localhost'].includes(new URL(url).hostname))
  const errors=[],result=[]
  p.on('pageerror',e=>errors.push(e.message))
  const click=sel=>p.locator(sel).click(),ready=()=>p.locator('#loading').waitFor({state:'hidden',timeout:90000})
  const store='servants.mapper.v1.references.project.'
  const draft=(k='draft')=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),store+k)
  const status=()=>p.locator('#locStatus').textContent()
  const title='[data-field="title"]'
  const edit=async text=>{
    await p.fill(title,text)
    await p.press(title,'Tab')
  }
  const download=async sel=>{
    const done=p.waitForEvent('download')
    await click(sel)
    const file=await done
    return fs.readFileSync(await file.path(),'utf8')
  }
  async function preview(recipe,seed,button='#locPreview'){
    const start=Date.now()
    const done=p.waitForResponse(r=>r.url().endsWith('/location-preview'),{timeout:95000})
    await click(button)
    const response=await done
    assert.equal(response.status(),200,recipe)
    const data=await response.json()
    assert.deepEqual(data.spec,{version:1,recipe,seed})
    assert.equal(data.sha256,sha(data.text))
    await p.waitForFunction(()=>document.body.classList.contains('location-preview')||
      !document.querySelector('#locPreview').hidden,null,{timeout:60000})
    assert(await p.isVisible('#locApply'),await status())
    const record={recipe,seed,sha256:data.sha256,ms:Date.now()-start,report:await status()}
    result.push(record)
    console.log(JSON.stringify(record))
    return JSON.parse(data.text)
  }
  async function apply(root){
    await click('#locApply')
    await ready()
    assert.deepEqual(await draft(),root)
    assert.equal(sha(await download('#export')),result.at(-1).sha256)
  }
  async function play(root){
    const start=Date.now()
    await click('#play')
    await p.locator('#starting').waitFor({state:'hidden',timeout:90000})
    const f=p.frames().find(f=>f.url().includes('playtest.html'))
    assert(f,'Missing game frame')
    await f.waitForFunction(()=>window.ACTIVE_ZONE_ID?.startsWith('mapper-')&&ready&&!!mapperViewport.stats())
    const live=await f.evaluate(()=>{
      const m=mapperSession.zone.mapper.scene.map
      return [m.id,m.spawn,m.objects.map(o=>[o.id,o.proto,o.x,o.y])]
    })
    const m=root.maps.find(m=>m.id===root.entry)
    assert.deepEqual(live,[m.id,m.spawn,m.objects.map(o=>[o.id,o.proto,o.x,o.y])])
    result.at(-1).boot=Date.now()-start
    await mark('play')
    await click('#back')
    await p.locator('#session').waitFor({state:'hidden'})
    assert.deepEqual(await draft(),root)
  }
  await p.goto(new URL(url).origin+'/mapper/?references=1'+(process.env.BASEART?'&original=1':''))
  await ready()
  assert.equal(await draft(),null)
  await mark('start')
  await click('[data-desk=build]')
  await click('#builder summary')
  await p.locator('#locPreview:enabled').waitFor()
  await mark('open')
  if(extended){
    await p.fill('#locSeed','-1')
    await click('#locPreview')
    assert.match(await status(),/decimal/)
    await p.fill('#locSeed','227404')
    await click('[data-lock=walls]')
    await click('#locPreview')
    assert.match(await status(),/unlock/)
    await click('[data-lock=walls]')
    await click('#locPreview')
    await p.keyboard.press('Escape')
    assert.equal(await draft(),null)
    const pending=p.waitForRequest(r=>r.url().endsWith('/location-preview'))
    await click('#locPreview')
    await pending
    await click('[data-desk=assets]')
    await click('[data-desk=build]')
    assert(!await p.isVisible('#locApply'))
  }
  await preview('terrain/road',227404)
  await mark('terrain')
  const road=await preview('terrain/road',227405,'#locReroll')
  assert.notEqual(result[0].sha256,result[1].sha256)
  await mark('reroll')
  if(extended){await apply(road);await play(road);await click('#undo')}
  else await click('#locReject')
  await mark('back')
  await p.selectOption('#locPreset','plan/A')
  await p.fill('#locSeed','271501')
  const spec=await download('#locSave')
  assert.deepEqual(JSON.parse(spec),{version:1,recipe:'plan/A',seed:271501})
  await mark('spec')
  await p.selectOption('#locPreset','plan/B')
  await p.setInputFiles('#locFile',{name:'plan.location.json',mimeType:'application/json',buffer:Buffer.from(spec)})
  await p.waitForFunction(()=>document.querySelector('#locPreset').value==='plan/A')
  const intake=await preview('plan/A',271501)
  await mark('outline')
  await click('#locCut')
  await mark('inside')
  await apply(intake)
  await click('#roof')
  await mark('applied')
  await click('#undo')
  await mark('undo')
  await click('#redo')
  assert.deepEqual(await draft(),intake)
  await click('#roof')
  await mark('redo')
  // Fit derives its scale from the occupied map and the actual viewport.
  const b=await p.locator('#field').boundingBox()
  const [x,y,z]=await p.evaluate(async m=>{
    const W=await import('./world.mjs'),at=W.hex(m,...m.spawn)
    const {clientWidth:w,clientHeight:h}=document.querySelector('#field')
    const pts=[...m.objects,at],xs=pts.map(a=>a.x),ys=pts.map(a=>a.y)
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),d=Math.max(...ys)
    const z=Math.min(1,(w-48)/(r-l+440),(h-56)/(d-t+540))
    return [w/2+(at.x-(l+r)/2)*z,h/2+(at.y-(t+d-220)/2)*z,z]
  },intake.maps[0])
  await click('[data-mode=spawn]')
  await p.mouse.click(b.x+x+84*z,b.y+y)
  const moved=await draft()
  assert.deepEqual(moved.maps[0].spawn,[intake.maps[0].spawn[0]+1,intake.maps[0].spawn[1]])
  await mark('moved')
  await click('#undo')
  assert.deepEqual(await draft(),intake)
  await mark('restored')
  await click('#redo')
  assert.deepEqual(await draft(),moved)
  await mark('shifted')
  await edit('Intake and stores')
  const modified=await draft()
  assert.equal(modified.maps[0].title,'Intake and stores')
  await mark('edited')
  await click('#undo')
  assert.deepEqual(await draft(),moved)
  await click('#redo')
  assert.deepEqual(await draft(),modified)
  await click('#locPreview')
  assert.match(await status(),/Save/)
  await mark('protected')
  await click('#save')
  assert.deepEqual(await draft('saved.'+intake.id),modified)
  await mark('save')
  await p.reload()
  await ready()
  await click('#open')
  await mark('openfile')
  await p.locator('[data-file]').filter({hasText:intake.id}).click()
  await ready()
  assert.deepEqual(await draft(),modified)
  await click('[data-desk=build]')
  await click('#builder summary')
  assert.equal(await p.inputValue('#locPreset'),'plan/A')
  await mark('reload')
  await play(modified)
  await mark('returned')
  if(extended){
    await preview('plan/A',271501)
    await click('#locApply')
    assert.equal((await draft()).id,intake.id+'-copy-2')
    await click('#undo')
    assert.deepEqual(await draft(),modified)
    assert.deepEqual(await draft('saved.'+intake.id),modified)
  }
  await p.selectOption('#locPreset','plan/ladder')
  const cellar=await preview('plan/ladder',271501)
  await mark('workshop')
  await click('#locFloor')
  await click('#locCut')
  await mark('cellar')
  await apply(cellar)
  await click('#save')
  await play(cellar)
  await mark('end')
  assert.deepEqual(errors,[])
  return result
}
module.exports={exercise}
if(require.main===module)(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']})
  const p=await b.newPage({viewport:{width:1440,height:900}})
  try{console.log('PASS',await exercise(p,process.argv[2],async step=>console.log(step)))}
  finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,240),e.stack.split('\n').filter(l=>l.startsWith('    at ')).slice(-3));process.exitCode=1})
