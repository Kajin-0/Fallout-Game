'use strict'
// M01 release path. checks.cjs supplies a new disposable Chromium profile
// and reopens that same directory for the restart. Never use player saves.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const prefix='servants.frontier.m01-release.frontier.r1.'
boot(async({p,open,launchURL,pass,assert,file})=>{
  let d=await district(p)
  await d.pick(/^Take /);await d.still()
  const control=selector=>p.locator(selector)
  const click=selector=>control(selector).click()
  const records=async()=>{
    await p.keyboard.press('F7');await control('#saves').waitFor()
  }
  const raw=id=>p.evaluate(k=>localStorage.getItem(k),prefix+id)
  const row=id=>control('article:has([data-save="'+id+'"])')
  const manual=()=>Promise.all(['one','two','three','prior.one','quick'].map(raw))
  const save=async(id,name,caps)=>{
    // Distinguish two synthetic characters even when the clock is identical.
    await d.ev(([name,caps])=>{state.profile.name=name;state.caps=caps},[name,caps])
    await d.f.locator('#menu').click();await d.pick(/^Save game/)
    await click('[data-save="'+id+'"]')
    await control('#saves').waitFor({state:'hidden'})
    assert.equal(JSON.parse(await raw(id)).state.caps,caps)
  }
  const loaded=async(name,caps)=>{
    await control('#saves').waitFor({state:'hidden'})
    d=await district(p);await d.still()
    assert.deepEqual(await d.ev(()=>[state.profile.name,state.caps]),[name,caps])
  }
  const load=async(id,name,caps)=>{
    await click('[data-load="'+id+'"]')
    await loaded(name,caps)
  }
  const remove=async(id,accept=true)=>{
    let prompt
    p.removeAllListeners('dialog')
    p.once('dialog',dialog=>{
      prompt=dialog.message()
      return accept?dialog.accept():dialog.dismiss()
    })
    await click('[data-delete="'+id+'"]')
    p.on('dialog',dialog=>dialog.accept())
    assert(prompt.startsWith('Delete Journal '+(id==='one'?'I':'II')+'?\n'))
    return prompt
  }
  const empty=async id=>{
    assert.equal(await raw(id),null)
    assert.match(await row(id).innerText(),/Empty/)
    assert.equal(await row(id).locator('[data-delete],[data-load="'+id+'"]').count(),0)
  }
  await p.keyboard.press('F6')
  assert(await raw('quick'))
  await save('one','Nolan A',21)
  const original=await raw('one')
  await save('two','Nolan B',22)
  await save('one','Nolan A',23)
  const both=await manual()
  assert.equal(both[3],original)
  const a=JSON.parse(both[0])
  pass('Created and overwrote Journal I',{url:p.url(),prefix,format:a.format,version:a.version})
  await d.f.locator('#menu').click();await d.pick(/^Load game/)
  assert.equal(await control('[data-delete]').count(),2)
  assert.match(await remove('one',false),/Nolan A.*\$23/)
  assert.deepEqual(await manual(),both)
  await load('one','Nolan A',23);await records();await load('two','Nolan B',22)
  assert.deepEqual(await manual(),both)
  pass('Cancelled, both records byte-identical and loadable')
  await records()
  const [download]=await Promise.all([p.waitForEvent('download'),click('#export')])
  await download.saveAs(file('synthetic.json'))
  assert.match(await remove('one'),/Nolan A.*\$23/)
  const remaining=[null,...both.slice(1)]
  const check=async()=>{
    await empty('one')
    assert.deepEqual(await manual(),remaining)
    assert(await control('[data-load="prior.one"]').isVisible())
    assert.match(await row('two').innerText(),/Nolan B/)
  }
  await check()
  await p.reload();d=await district(p);await records();await check()
  p=await open({},true);await p.goto(launchURL)
  d=await district(p);await records();await check()
  await load('two','Nolan B',22)
  pass('Confirmed removal persisted through page reload and Chromium restart, neighbour loadable')
  await save('one','Nolan A',24)
  await records();await load('one','Nolan A',24);await records()
  await remove('one');await remove('two')
  for(const id of ['one','two','three'])await empty(id)
  assert.equal(await raw('quick'),both[4])
  assert.equal(await raw('prior.one'),original)
  await load('prior.one','Nolan A',21)
  pass('Reused journal, emptied manual slots and loaded preserved Previous')
  await records()
  await control('#source').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"format":0}')})
  await control('#result').filter({hasText:'Campaign version'}).waitFor()
  assert.equal(await d.ev(()=>state.caps),21)
  await control('#source').setInputFiles(file('synthetic.json'))
  await loaded('Nolan B',22)
  pass('Malformed import rejected in place, portable export reloaded')
},'frontier.html?m01=1',true)
