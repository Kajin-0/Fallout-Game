// Detached F5 smoke test with a real exported project. Never edits the project.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {createHash}=require('node:crypto')
const pin=require('./runtime-pin.json')
async function run(browser){
  const root=JSON.parse(fs.readFileSync(process.argv[2]))
  const url=new URL(process.argv[3])
  assert.equal(url.hostname,'127.0.0.1')
  url.searchParams.set('references','1')
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  await p.addInitScript(doc=>{
    if(window!==top)return
    const key='servants.mapper.v1.references.'
    localStorage.setItem(key+'project.draft',JSON.stringify(doc))
    localStorage.setItem(key+'active',doc.entry)
  },root)
  await p.goto(url.href)
  await p.locator('#loading').waitFor({state:'hidden',timeout:60000})
  const get=async name=>{
    const response=await p.request.get(new URL('/'+name,url).href)
    assert.equal(response.status(),200,name)
    return response.body()
  }
  const info=JSON.parse(await get('mapper/runtime-receipt.json'))
  assert.equal(info.inventory,pin.inventory)
  assert.equal(info.installation,pin.commit)
  assert.deepEqual(Object.keys(info.files).sort(),Object.keys(pin.surface).sort())
  assert.equal(info.source,require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{cwd:__dirname,encoding:'utf8'}).trim())
  assert.equal(info.mode,'detached F5')
  for(const [file,sha] of Object.entries(info.files))
    assert.equal(createHash('sha256').update(await get(file)).digest('hex'),sha,file)
  await p.keyboard.press('F5')
  await p.locator('iframe').waitFor()
  const frame=p.frames().find(f=>f.url().includes('playtest.html'))
  assert(frame)
  await frame.waitForFunction(()=>window.ACTIVE_ZONE_ID?.startsWith('mapper-')&&ready&&!!mapperViewport.stats(),null,{timeout:90000})
  const result=await frame.evaluate(async()=>{
    const {restoredCast}=await import('/mapper/restored.mjs')
    const cast=restoredCast()
    const land=await cast.prepare([{skin:'RoadLocal'}])
    land()
    const counts={}
    for(const a of mapperSession.root.maps.flatMap(m=>m.actors||[]))
      counts[a.skin]=(counts[a.skin]||0)+1
    return {project:mapperSession.root.id,counts,clips:cast.active().sort(),
      banks:!!(yk32Pack&&vaultUnarmedBank),hud:[...document.styleSheets].some(s=>s.href?.endsWith('/engine/hud.css'))}
  })
  assert.equal(result.project,root.id)
  assert.deepEqual(result.clips,['Hit','Idle','Punch','Walk'].map(x=>'RoadLocal/Body/'+x))
  assert(result.banks&&result.hud)
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({info,result}))
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']})
  try{await run(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
