'use strict'
// Run only in a fresh browser against a local source editor. F5 studies do
// not check, replace or read player saves.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {chromium}=require('playwright')
const digest=v=>createHash('sha256').update(v).digest('hex')

async function launch(url,run){
  assert.equal(new URL(url).hostname,'127.0.0.1')
  const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-dev-shm-usage']})
  const page=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const click=s=>page.locator(s).click()
  const ready=()=>page.locator('#loading').waitFor({state:'hidden',timeout:90000})
  const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('servants.mapper.v1.references.project.draft')))
  const download=async id=>{
    const done=page.waitForEvent('download')
    await click(id)
    return fs.readFileSync(await (await done).path(),'utf8')
  }
  const preview=async(button='#locPreview')=>{
    const start=Date.now(),pending=page.waitForResponse(r=>r.url().endsWith('/location-preview'),{timeout:95000})
    await click(button)
    const response=await pending
    assert.equal(response.status(),200)
    const result=await response.json()
    assert.equal(digest(result.text),result.sha256)
    assert.equal(result.manifest.sha256,result.sha256)
    await page.waitForFunction(()=>document.body.classList.contains('location-preview')||
      !document.getElementById('locPreview').hidden,null,{timeout:60000})
    assert(await page.isVisible('#locApply'),await page.textContent('#locStatus'))
    return {...result,elapsed:Date.now()-start,root:JSON.parse(result.text)}
  }
  try{
    await page.goto(new URL(url).origin+'/mapper/?references=1')
    await ready()
    assert.equal(await draft(),null)
    await click('[data-desk=build]')
    await click('#locTitle')
    await page.locator('#locPreview:enabled').waitFor()
    const api={page,click,ready,draft,download,preview}
    const result=await run(api)
    assert.deepEqual(errors,[])
    return result
  }finally{await b.close()}
}

async function terrainTest(api,mark=async()=>{}){
  const {page,click,ready,draft,download,preview}=api
  const before=await download('#export')
  await page.selectOption('#locPreset','landscape/terrain')
  await page.selectOption('#locProfile','rocky_valley')
  await page.fill('#locSeed','271101')
  await page.fill('#locDress','-1')
  await click('#locPreview')
  assert.match(await page.textContent('#locStatus'),/decimal/)
  await page.fill('#locDress','0')
  const spec=JSON.parse(await download('#locSave'))
  assert.equal(spec.version,2)
  await mark('choose')
  const a=await preview()
  assert.deepEqual(spec,a.spec)
  await mark('proposal')
  await click('#locPlan')
  assert.match(await page.textContent('#locStatus'),/freight/)
  await mark('suitability')
  const canvas=await page.locator('#field').boundingBox()
  await page.mouse.move(canvas.x+canvas.width*.48,canvas.y+canvas.height*.5)
  await page.mouse.wheel(0,-130)
  await page.mouse.down()
  await page.mouse.move(canvas.x+canvas.width*.6,canvas.y+canvas.height*.52,{steps:4})
  await page.mouse.up()
  await click('#locPlan')
  await page.keyboard.press('Escape')
  assert.equal(await draft(),null)
  await page.fill('#locDress','29')
  const b=await preview()
  assert.equal(a.manifest.roadHash,b.manifest.roadHash)
  assert.notEqual(a.sha256,b.sha256)
  await click('#locReject')
  await page.selectOption('#locProfile','dry_wash')
  await page.setInputFiles('#locFile',{name:'terrain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(spec))})
  await page.waitForFunction(()=>document.getElementById('locProfile').value==='rocky_valley')
  const c=await preview()
  assert.equal(c.sha256,a.sha256)
  const d=await preview('#locReroll')
  assert.equal(d.spec.seed,271102)
  assert.notEqual(d.manifest.roadHash,a.manifest.roadHash)
  await mark('alternative')
  await click('#locApply')
  await ready()
  assert.deepEqual(await draft(),d.root)
  assert.equal(digest(await download('#export')),d.sha256)
  await click('#undo')
  assert.equal(digest(await download('#export')),digest(before))
  await click('#redo')
  assert.deepEqual(await draft(),d.root)
  await click('#save')
  await page.reload()
  await ready()
  await click('#open')
  await page.locator('[data-file]').filter({hasText:d.root.id}).click()
  await ready()
  assert.deepEqual(await draft(),d.root)
  await mark('reopened')
  return [a,b,c,d].map(({sha256,elapsed,manifest:{roadHash}})=>({sha256,elapsed,roadHash}))
}
module.exports={launch,terrainTest}
if(require.main===module)launch(process.argv[2],terrainTest).then(r=>console.log(JSON.stringify(r)))
  .catch(e=>{console.error(e);process.exitCode=1})

async function townTest(api,request,mark=async()=>{}){
  const {page,click,ready,draft,preview,download}=api
  const doc=await download('#export')
  await page.setInputFiles('#locFile',{name:'town.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(request))})
  await page.waitForFunction(key=>document.getElementById('locPreset').value===key,request.recipe)
  const spec=JSON.parse(await download('#locSave'))
  if(request.stage){
    assert.equal(await page.inputValue('#locStage'),request.stage)
    assert.equal(await page.locator('#locEra').isVisible(),request.stage==='history')
  }
  if(request.stage==='residents')assert.equal(spec.population,38)
  if(request.era&&request.stage!=='history')assert.equal(spec.era,request.era)
  if(request.era&&request.stage==='history'){
    assert.equal(await page.inputValue('#locEra'),request.era)
    for(const option of await page.locator('#locEra option').evaluateAll(aa=>aa.map(o=>o.value))){
      await page.selectOption('#locEra',option)
      assert.deepEqual(JSON.parse(await download('#locSave')),{...spec,era:option})
    }
    await page.selectOption('#locEra',request.era)
    await mark('era')
  }
  if(request.conditions){
    await click('#locCondition summary')
    for(const [k,v]of Object.entries(request.conditions)){
      const id='#locCond-'+k
      assert.equal(await page.inputValue(id),v)
      const other=await page.locator(id).evaluate(e=>[...e.options].find(o=>o.value!==e.value).value)
      await page.selectOption(id,other)
      assert.deepEqual(JSON.parse(await download('#locSave')),{...spec,conditions:{...spec.conditions,[k]:other}})
      await page.selectOption(id,v)
    }
    await mark('conditions')
    await click('#locCondition summary')
  }
  const a=await preview()
  assert.deepEqual(spec,a.spec)
  await mark('proposal')
  await click('#locPlan')
  for(const m of a.root.maps){
    const label=await page.textContent('#locStatus')
    assert(label.includes(m.title))
    if(request.stage==='residents'&&m.actors.some(a=>a.workPlan)){
      assert(label.includes(m.actors.filter(a=>a.workPlan).length+' people'))
      assert(label.includes('Blue bed'))
    }
    await mark(m.id)
    await click('#locFloor')
  }
  await click('#locCut')
  await mark('cut')
  await click('#locApply')
  await ready()
  assert.equal(digest(await download('#export')),a.sha256)
  await click('#undo')
  assert.equal(digest(await download('#export')),digest(doc))
  await click('#redo')
  await click('#save')
  await page.reload()
  await ready()
  await click('#open')
  await page.locator('[data-file]').filter({hasText:a.root.id}).click()
  await ready()
  assert.equal(digest(JSON.stringify(await draft())),digest(JSON.stringify(a.root)))
  await mark('restored')
  return {sha256:a.sha256,elapsed:a.elapsed,maps:a.root.maps.length}
}
module.exports.townTest=townTest

async function parcelTest(api,mark=async()=>{}){
  const {page,click,ready,preview,download}=api
  const before=await download('#export')
  await page.selectOption('#locPreset','town/mine')
  await page.selectOption('#locStage','architecture')
  assert.match(await page.textContent('#locStatus'),/5 maps/)
  await page.selectOption('#locPreset','parcel/build')
  await page.selectOption('#locPurpose','jail')
  await page.fill('#locSeed','281500')
  assert(!await page.isVisible('#locStage'))
  const a=await preview()
  assert.deepEqual(a.spec,{version:2,recipe:'parcel/build',seed:281500,time:'day',purpose:'jail'})
  assert.equal(a.manifest.check.restricted,1)
  assert(!await page.isVisible('#locFloor'))
  await click('#locCut')
  await mark('parcel')
  await click('#locApply')
  await ready()
  assert.equal(digest(await download('#export')),a.sha256)
  await click('#undo')
  assert.equal(digest(await download('#export')),digest(before))
  return {sha256:a.sha256,elapsed:a.elapsed}
}
module.exports.parcelTest=parcelTest

// Use the editor's own fit transform to direct the pointer. The transaction
// and the refused move both enter through the ordinary inspector.
async function fittingTest(api,mark=async()=>{}){
  const {page,preview,click,ready,draft}=api
  await page.selectOption('#locPreset','parcel/build')
  await page.selectOption('#locPurpose','jail')
  await page.fill('#locSeed','281500')
  const a=await preview()
  await click('#locApply')
  await ready()
  const root=await draft(),m=root.maps[0],id='unit-watch-0'
  const get=r=>r.maps[0].objects.find(o=>o.id===id)
  assert.deepEqual(root,a.root)
  if(await page.getAttribute('#roof','aria-pressed')!=='true')await click('#roof')
  await page.keyboard.press('f')
  const pt=await page.evaluate(async({m,o})=>{
    const {viewport}=await import('./viewport.mjs')
    const c=document.querySelector('#field')
    const v=viewport(c,{})
    v.fit(m)
    return {x:v.cam.x+o.x*v.cam.zoom,y:v.cam.y+o.y*v.cam.zoom,z:v.cam.zoom}
  },{m,o:get(root)})
  for(const [dx,dy]of [[-35,-43],[0,-38],[-75,-50],[-41,-64]]){
    await page.locator('#field').click({position:{x:pt.x+dx*pt.z,y:pt.y+dy*pt.z}})
    if(await page.isVisible('#fitRow')&&await page.inputValue('#info [data-field=label]')==='Watch desk')break
  }
  assert(await page.isVisible('#fitRow'),await page.textContent('#info'))
  assert.equal(await page.inputValue('#info [data-field=label]'),'Watch desk')
  await mark('watch',root)
  const set=async h=>{
    await page.fill('#fitColumn',String(h[0]))
    await page.fill('#fitRow',String(h[1]))
    await click('[data-fit=move]')
  }
  await set(m.spawn)
  assert.deepEqual(await draft(),root)
  await mark('blocked')
  await set([112,148])
  const moved=await draft()
  assert.equal(get(moved).y,get(root).y+128,await page.textContent('#toast'))
  assert.deepEqual(get(moved).fitting,get(root).fitting)
  await mark('moved',moved)
  await page.selectOption('#fitFace','112,149')
  await click('[data-fit=use]')
  const aimed=await draft()
  assert.deepEqual(get(aimed).fitting.override.faces,[[42,32]])
  await mark('aimed',aimed)
  await click('[data-fit=reset]')
  assert.deepEqual(await draft(),moved)
  for(const expected of [aimed,moved,root]){
    await click('#undo')
    assert.deepEqual(await draft(),expected)
  }
  await mark('undo',await draft())
  return {initial:a.sha256,id,after:digest(JSON.stringify(aimed)),failedMove:true}
}
module.exports.fittingTest=fittingTest

// Use the locked output from revision/example.mjs in a disposable profile.
// Exercise both kinds of protection, without granting the server a path.
async function revisionTest(api,held,mark=async()=>{}){
  const {page:p,click,ready,download}=api
  const hash=()=>download('#export').then(digest)
  assert.equal(JSON.parse(held).location.spec.stage,'residents')
  await p.setInputFiles('#import',{name:'private-draft.json',mimeType:'application/json',buffer:Buffer.from(held)})
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('servants.mapper.v1.references.project.draft'))?.location?.plan?.locks?.length)
  await ready()
  assert.equal(await hash(),digest(held))
  await click('[data-desk=build]')
  if(!await p.isVisible('#locMode'))await click('#locTitle')
  await click('#locMode')
  async function tryOrder(op){
    await p.selectOption('#locOrder',op)
    await p.selectOption('#locDistrict','trade')
    await p.selectOption('#locLot','saloon')
    if(op==='building')await p.selectOption('#locWealth','prosperous')
    else await p.selectOption('#locLayer','all')
    await click('#locPreview')
    await p.locator('body.location-preview').waitFor({timeout:155000})
    return JSON.parse(await download('#locDiagnose'))
  }
  const failure=await tryOrder('building')
  assert.match(failure.message,/Protected/)
  assert.equal(failure.focus.map,'trade')
  assert(!await p.isVisible('#locApply'))
  await mark('blocked')
  await click('#locFloor')
  await click('#locFocus')
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  assert.match(await p.textContent('#locStatus'),/Repair junction/)
  // Red ring must now fall at the focus cross, even just after a floor swap.
  assert(await p.locator('#field').evaluate(canvas=>{
    const {width:w,height:h}=canvas,r=window.devicePixelRatio||1
    const {data}=canvas.getContext('2d').getImageData(w/2-5*r,h/2+31*r,10*r,10*r)
    return data.some((v,i)=>i%4===0&&v>240&&data[i+1]<120&&data[i+2]<110)
  }))
  await mark('focus')
  await click('#locReject')
  assert.equal(await hash(),digest(held))
  const released=await tryOrder('unlock')
  assert.equal(released.locks.length,0)
  assert.equal(released.manual.total,2)
  await click('#locApply')
  await ready()
  assert.equal(await hash(),released.after)
  await click('#undo')
  assert.equal(await hash(),digest(held))
  await click('#redo')
  assert.equal(await hash(),released.after)
  await mark('released')
  return {focus:failure.focus,locked:digest(held),released:released.after}
}
module.exports.revisionTest=revisionTest

// Use a new loopback profile and the actual study menu. The costs may
// rank the primary last. Always choose it by seed, never by list position.
async function fieldTest(api,request,mark=async()=>{}){
  const {page,click,ready,draft,download}=api
  const before=digest(await download('#export'))
  const {recipe,seed}=request
  await page.selectOption('#locPreset',recipe)
  if(recipe==='town/mine')await page.selectOption('#locStage','residents')
  await page.fill('#locSeed',String(seed))
  const spec=JSON.parse(await download('#locSave'))
  assert.equal(spec.recipe,recipe)
  assert.equal(spec.seed,seed)
  // Three complete districts can exceed Chromium's inspector body limit.
  // Tee the real reply in the page. Leave the request, stream consumed by
  // Mapper and scoring alone. Observe the network status separately.
  await page.evaluate(()=>{
    const original=window.fetch
    window.fetch=async function(...args){
      const response=await original.apply(this,args)
      if(response.url.endsWith('/location-revise')){
        window.fetch=original
        window.loc02ObservedRank=response.clone().text()
      }
      return response
    }
  })
  const rank=page.waitForResponse(r=>r.url().endsWith('/location-revise'),{timeout:180000})
  await click('#locRank')
  const start=Date.now(),r=await rank
  assert(r.ok(),String(r.status()))
  await page.waitForFunction(()=>!!window.loc02ObservedRank)
  const {choices,rows}=JSON.parse(await page.evaluate(async()=>{
    const body=await window.loc02ObservedRank
    delete window.loc02ObservedRank
    return body
  }))
  const elapsed=Date.now()-start
  assert.equal(choices.length,3,JSON.stringify(rows))
  assert.deepEqual(rows.map(v=>v.seed),[seed,seed+1,seed+2])
  await page.locator('#locCompare:visible').waitFor({timeout:35000})
  const order=[]
  for(const [index,c]of choices.entries()){
    const row=rows.find(x=>x.seed===c.spec.seed)
    assert.equal(row.sha256,digest(c.text))
    assert.equal(c.sha256,row.sha256)
    assert(!index||row.soft.cost>=order.at(-1).cost)
    order.push({seed:c.spec.seed,cost:row.soft.cost})
  }
  const select=async i=>{
    const value=String(i)
    if(await page.inputValue('#locChoice')!==value)await page.selectOption('#locChoice',value)
    await page.waitForFunction(({value})=>{
      const pick=document.querySelector('#locChoice')
      return pick.value===value&&!pick.disabled&&!!document.querySelector('body.location-preview')&&
        !document.querySelector('#locCompare').hidden
    },{value})
    const m=JSON.parse(choices[i].text).maps[0]
    assert((await page.textContent('#locStatus')).includes(m.title))
  }
  for(const i of [0,1,2]){
    await select(i)
    await mark('choice-'+choices[i].spec.seed)
  }
  const i=choices.findIndex(c=>c.spec.seed===seed)
  await select(i)
  const chosen=choices[i],root=JSON.parse(chosen.text)
  await page.selectOption('#locOverlay','routes')
  for(const map of root.maps){
    assert((await page.textContent('#locStatus')).includes(map.title))
    await mark('route-'+map.id)
    if(root.maps.length>1)await click('#locFloor')
  }
  await page.selectOption('#locOverlay','light')
  await mark('fans')
  await page.selectOption('#locOverlay','view')
  await click('#locCut')
  await mark('cut')
  await click('#locApply')
  await ready()
  const after=chosen.sha256
  assert.equal(digest(await download('#export')),after)
  await click('#undo')
  assert.equal(digest(await download('#export')),before)
  await click('#redo')
  assert.equal(digest(await download('#export')),after)
  await click('#save')
  await page.reload()
  await ready()
  await click('#open')
  await page.locator('[data-file]').filter({hasText:root.id}).click()
  await ready()
  assert.equal(digest(JSON.stringify(await draft())),digest(JSON.stringify(root)))
  await mark('restored')
  return {rows,order,elapsed,after,reopened:root.maps.length}
}
module.exports.fieldTest=fieldTest
