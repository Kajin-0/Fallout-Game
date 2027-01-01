'use strict'
// Shared browser proof for source, native and Python distributions. No Internet.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const proof=process.env.GATE_PROOF
const pass=(label,data=true)=>console.log('PASS',label,JSON.stringify(data))
const file=name=>path.join(proof,name)
const boot=async (test,entry='',disk=false)=>{
  assert(proof,'Set GATE_PROOF to an external directory')
  const url=new URL(process.argv[2]||'http://127.0.0.1:8175/mapper/')
  assert(['127.0.0.1','localhost'].includes(url.hostname))
  fs.mkdirSync(proof,{recursive:true})
  const errors=[]
  const launch={executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']}
  // Only a newly created temporary profile is ever passed to Chromium.
  // A disk test closes the process, then opens the very same directory.
  const profile=disk?fs.mkdtempSync(path.join(require('node:os').tmpdir(),'gate-journey-')):null
  let browser,p
  async function open(options={},restart=false) {
    if(restart)await browser.close()
    const config={viewport:{width:1536,height:960},...options}
    if(profile){
      assert(!config.storageState&&!config.userDataDir)
      browser=await chromium.launchPersistentContext(profile,{...launch,...config})
      p=browser.pages()[0]||await browser.newPage()
    }else{
      if(restart||!browser)browser=await chromium.launch(launch)
      p=await browser.newPage(config)
    }
    const page=p
    // Synthetic engine assertions and named Mapper studies have no standing
    // as campaign footage. No query parameter enables this harness.
    const mode=new URL(entry,url)
    if(mode.pathname==='/index.html'||mode.pathname.endsWith('/game.html')||
       mode.pathname.endsWith('/frontier.html')&&(mode.searchParams.has('dev')||
       mode.searchParams.get('m01')!=='1'&&mode.searchParams.has('pilot'))){
      console.log('ISOLATED FIXTURE · not player campaign proof',mode.pathname)
      await page.addInitScript(()=>{window.__mapperFixture=true})
    }
    await page.route('**/*',route=>{
      const u=new URL(route.request().url())
      if(/^https?:$/.test(u.protocol)&&u.origin!==url.origin){
        errors.push('Unexpected network access');return route.abort()
      }
      return route.continue()
    })
    page.setDefaultTimeout(12000)
    page.on('pageerror',e=>errors.push(String(e.stack||e).slice(0,550)))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,230))})
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
    page.on('dialog',d=>d.accept())
    return page
  }
  async function engine(page=p){
    await page.locator('iframe').waitFor({timeout:61000})
    const f=page.frames().find(frame=>frame.url().includes('playtest.html'))
    if(!f){await page.waitForEvent('framenavigated',{predicate:frame=>frame.url().includes('playtest.html')});return engine(page)}
    await f.waitForFunction(()=>{
      if(!window.ACTIVE_ZONE_ID?.startsWith('mapper-')||!ready)return false
      const plate=document.getElementById('plate'),z=SERVANTS_ZONES[ACTIVE_ZONE_ID]
      if(z.mapper?.scene?.map.survey)return plate===z.mapper.ground&&!!plate.surveyFloor&&
        !!window.mapperViewport?.stats()&&z.width===z.mapper.scene.map.width&&z.mapper.scene.at(player)===player.cell
      return z.mapper.ground?plate===z.mapper.ground&&plate.width===z.width&&plate.height===z.height:
        plate.complete&&plate.naturalWidth===z.width
    },null,{timeout:65000})
    await page.locator('#starting').waitFor({state:'hidden',timeout:65000})
    return f
  }
  const snap=async (name,page=p)=>{
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
    await page.screenshot({path:file(name+'.jpg'),quality:92})
  }
  try{
    const page=await open()
    const destination=new URL(entry,url)
    if(destination.pathname.endsWith('/frontier.html')&&!destination.searchParams.has('local')&&
       !destination.searchParams.has('pilot')){
      destination.searchParams.delete('f05')
      destination.searchParams.delete('f06')
      destination.searchParams.set('m01','1')
    }
    await page.goto(destination.href)
    await test({p:page,url,requestedURL:new URL(entry,url).href,launchURL:destination.href,open,snap,engine,pass,file,assert,errors})
    assert.deepEqual(errors,[])
    pass('Local requests only, no uncaught, console or HTTP errors')
  } catch(e){
    console.error(e,errors.slice(0,6))
    if(p&&!p.isClosed())await p.screenshot({path:file('failure.png')}).catch(()=>{})
    process.exitCode=1
  } finally {
    await browser?.close()
    if(profile){
      fs.rmSync(profile,{recursive:true,force:true})
      console.log('Removed temporary test profile',path.basename(profile))
    }
  }
}
// The local preview uses files. The private portable release supplies
// the same registered clips as embedded URLs. Match the actual source.
const spoken=(frame,actor,key,minimum=.15,timeout=12000)=>frame.waitForFunction(({actor,key,minimum})=>{
  const v=document.querySelector('[data-th-video]')
  const src=window.SERVANTS_TALKING_HEADS?.[actor]?.lines.find(line=>line.id===key)?.voice
  return !!src&&v?.getAttribute('src')===src&&(src.startsWith('data:video/mp4;')||src.endsWith('/'+key+'.mp4'))&&v.currentTime>minimum
},{actor,key,minimum},{timeout})
module.exports={boot,pass,file,spoken}
