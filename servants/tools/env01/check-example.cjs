'use strict'
// Optional browser smoke test. Only a fresh context on a local private Mapper.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const [file,url]=process.argv.slice(2)
const doc=JSON.parse(readFileSync(file,'utf8'))
const base=new URL(url)
assert.equal(base.hostname,'127.0.0.1')
assert.equal(base.pathname,'/mapper/')
assert(/^layout-(road|wood|rock|yard|bank)$/.test(doc.id)&&doc.maps.length===1)
const map=doc.maps[0]
assert(map.survey&&!map.survey.source&&!map.district&&map.landscape)
base.search='?references=1'
async function test(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
  try{
    const p=await browser.newPage({viewport:{width:1120,height:720}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    const ready=()=>p.locator('#loading').waitFor({state:'hidden',timeout:90000})
    await p.goto(base.href)
    await ready()
    await p.click('#open')
    const [chooser]=await Promise.all([p.waitForEvent('filechooser'),p.click('#importBtn')])
    await chooser.setFiles(file)
    const slot='servants.mapper.v1.references.project.draft'
    await p.waitForFunction(([slot,id])=>JSON.parse(localStorage.getItem(slot))?.id===id,[slot,doc.id])
    await p.keyboard.press('Control+s')
    await p.reload()
    await ready()
    assert.equal(await p.evaluate(slot=>JSON.stringify(JSON.parse(localStorage.getItem(slot))),slot)===JSON.stringify(doc),true)
    await p.keyboard.press('F5')
    await p.locator('iframe').waitFor()
    await p.locator('#starting').waitFor({state:'hidden',timeout:90000})
    const frame=p.frames().find(f=>f.url().includes('playtest.html'))
    await frame.waitForFunction(id=>window.ACTIVE_ZONE_ID===id&&ready&&!!mapperViewport.stats(),'mapper-'+doc.entry)
    const [floor,objects,scale]=await frame.evaluate(()=>{
      const m=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene.map
      return [m.terrain,m.objects.map(o=>[o.id,o.proto,o.x,o.y]),sceneScale]
    })
    assert.deepEqual(floor,map.terrain)
    assert.deepEqual(objects,map.objects.map(o=>[o.id,o.proto,o.x,o.y]))
    await p.keyboard.press('F5')
    await p.locator('#session').waitFor({state:'hidden'})
    assert.deepEqual(errors,[])
    console.log('PASS',doc.id,'import, save, reload, F5 floor and object identities, return',scale)
  }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
