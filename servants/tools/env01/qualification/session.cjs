// Clean loopback session only. Import a detached draft, then use the ordinary
// browser save, reload, explicit local file open and F5 bridge.
'use strict'
const assert=require('node:assert/strict')
const hash=data=>require('node:crypto').createHash('sha256').update(JSON.stringify(data)).digest('hex')
async function open(p,url,root){
  assert.equal(new URL(url).hostname,'127.0.0.1')
  assert(root.id.startsWith('p26-demo-')&&root.maps.length===1&&!root.maps[0].survey.source)
  const ready=()=>p.locator('#loading').waitFor({state:'hidden',timeout:90000})
  const slot='servants.mapper.v1.references.project.draft'
  await p.addInitScript(({doc,slot})=>{
    if(window===top&&!sessionStorage.getItem('once')){
      sessionStorage.setItem('once','yes')
      localStorage.setItem(slot,JSON.stringify(doc))
      localStorage.setItem('servants.mapper.v1.references.active',doc.entry)
    }
  },{doc:root,slot})
  await p.goto(url+'?references=1')
  await ready()
  await p.keyboard.press('Control+s')
  await p.evaluate(slot=>localStorage.removeItem(slot),slot)
  await p.reload()
  await ready()
  await p.click('#open')
  await p.locator('[data-file]').filter({hasText:root.id}).click({timeout:30000})
  await ready()
  const reopened=await p.evaluate(slot=>JSON.parse(localStorage.getItem(slot)),slot)
  assert.equal(hash(reopened),hash(root))
  await p.keyboard.press('F5')
  await p.locator('iframe').waitFor({timeout:30000})
  await p.locator('#starting').waitFor({state:'hidden',timeout:90000})
  const f=p.frames().find(x=>x.url().includes('playtest.html'))
  await f.waitForFunction(()=>window.ACTIVE_ZONE_ID?.startsWith('mapper-')&&ready&&!!mapperViewport.stats(),null,{timeout:80000})
  const [id,objects,floor]=await f.evaluate(()=>{
    const m=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene.map
    return [m.id,m.objects.map(o=>[o.id,o.proto,o.x,o.y]),m.terrain]
  })
  const m=root.maps[0]
  assert.equal(id,m.id)
  assert.equal(hash(objects),hash(m.objects.map(o=>[o.id,o.proto,o.x,o.y])))
  assert.equal(hash(floor),hash(m.terrain))
  return f
}
module.exports={open,hash}
