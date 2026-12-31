'use strict'
// Live M01 benchmark. Supply a disposable Playwright storageState containing
// an earned Council quicksave (day one, public business hours). Restores
// between routes are fixtures, never part of the measured frame samples.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {district}=require('./district_driver.cjs')
const [base,save,file]=process.argv.slice(2)
const flags=['--disable-dev-shm-usage'],viewport={width:1536,height:960}
const read=f=>{try{return fs.readFileSync('/proc/'+f,'utf8').split('\n')[0]}catch{return null}}
const host=()=>['stat','loadavg','pressure/cpu','pressure/memory'].map(read)
async function run(b){
  const seed=JSON.parse(fs.readFileSync(save)),origin=seed.origins[0]
  origin.localStorage=origin.localStorage.filter(v=>v.name.endsWith('.r1.quick'))
  assert.equal(origin.localStorage.length,1)
  origin.origin=new URL(base).origin
  const p=await b.newPage({viewport,storageState:{origins:[origin]}})
  const info=await (await b.newBrowserCDPSession()).send('SystemInfo.getInfo')
  const data={browser:b.version(),viewport,flags,backend:info.gpu.devices[0].deviceString,
    features:info.gpu.featureStatus,runs:[],errors:[],host:host()}
  p.on('pageerror',e=>data.errors.push(e.message))
  const write=()=>fs.writeFileSync(file,JSON.stringify(data))
  const start=performance.now()
  await p.goto(base+'frontier.html?m01=1')
  const d=await district(p),{ev}=d
  await d.still()
  const c=await p.context().newCDPSession(p)
  await c.send('Performance.enable',{timeDomain:'threadTicks'})
  const work=async()=>(await c.send('Performance.getMetrics')).metrics.find(v=>v.name==='TaskDuration').value
  data.boot=performance.now()-start
  data.initial=await ev(()=>{
    const paint=renderScene16
    window.trial=null
    document.addEventListener('pointerdown',()=>{if(trial)trial.input=performance.now()},true)
    renderScene16=function(dt){
      const sample=trial&&dt>0&&!modal.open&&!document.hidden
      const t=sample&&performance.now(),v=paint(dt)
      if(sample)trial.frames.push([t,performance.now()-t,dt,player.x,player.y,
        ACTIVE_ZONE_ID,player.moving,offsetX,offsetY])
      return v
    }
    return [ACTIVE_ZONE_ID,state.clockMin,sceneScale,document.visibilityState,canvas.width,canvas.height]
  })
  assert.equal(data.initial[0],'vcCouncil')
  assert.equal(data.initial[3],'visible')
  async function restore(zone,xy){
    const duration=await ev(([zone,xy])=>{
      const t=performance.now()
      const z=SERVANTS_ZONES[zone]
      travelToZone(zone,xy||z.landingFrom('vcCouncil'),true)
      setYardMode16('move',true)
      return performance.now()-t
    },[zone,xy])
    await d.still();await p.keyboard.press('Home');await d.frames(3)
    return duration
  }
  async function measure(name,action,activation=0){
    const before=host(),t=await work()
    await ev(()=>{window.trial={frames:[],at:performance.now(),pop:SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.actors().length,
      clock:state.clockMin,start:[player.x,player.y],scale:sceneScale}})
    await action()
    const r=await ev(()=>{
      const sample=trial;window.trial=null
      return {...sample,end:performance.now(),zone:ACTIVE_ZONE_ID,stop:[player.x,player.y],cache:combatPages.stats(),visible:!document.hidden}
    })
    data.runs.push({...r,name,activation,cpuMs:1000*(await work()-t),before,after:host()})
    console.log(name,r.zone,r.stop,r.frames.length,r.clock,r.pop,Math.round(r.end-r.at))
    write();assert(r.visible)
  }
  const walk=async(x,y)=>{await d.click([x,y]);await d.still()}
  for(const phase of ['cold','warm']){
    const leg=(n,...args)=>measure(phase+'/'+n,...args)
    // An itinerant resident can occupy the office approach on the
    // integrated walk. Isolate it on the original slot for matched runs.
    if(process.env.PERF_OFFICE==='1'){
      const a=[10029,4768],b=[9609,4576]
      const ms=await restore('vcCouncil',a)
      await leg('office',()=>walk(...b),ms)
      await leg('officeBack',()=>walk(...a))
      continue
    }
    const activate=await restore('vcDowntown',[9441,3232])
    const grid=await ev(()=>{const e=SERVANTS_ZONES.vcDowntown.exits.find(e=>e.to==='vcCouncil');return [e.x,e.y]})
    await leg('entry',()=>d.cross(...grid,'vcCouncil'),activate)
    await p.keyboard.press('Home');await d.frames(3)
    for(const [i,pos] of [[12675,6272],[12213,5920],[12675,6272],[12675,6528]].entries()){
      await leg('gate'+i,()=>walk(...pos))
      await p.keyboard.press('Home');await d.frames(2)
    }
    for(const [n,z,a,b] of [
      ['court','vcCouncil',[8055,4672],[8391,4864]],
      ['office','vcCouncil',[10029,4768],[9609,4576]],
      ['parlor','vcCouncil',[9483,5824],[9945,5728]],
      ['downtown','vcDowntown',[9441,3232],[9441,3648]]
    ]){
      const ms=await restore(z,a)
      await leg(n,()=>walk(...b),ms)
      await leg(n+'Back',()=>walk(...a))
    }
    for(const [n,id,pos] of [['talk','cnHost',[9945,5728]],['loot','part-survey-121048',[10029,4768]]]){
      const ms=await restore('vcCouncil',pos)
      await ev(()=>setYardMode16('command',true))
      await leg(n,async()=>{
        await d.visit(id)
        await d.wait(n=>modal.open&&!modal.classList.contains('opening2274')&&
          modal.classList.contains(n==='talk'?'talkhead2274':'loot22'),n)
      },ms)
      await leg(n+'Close',async()=>{await p.keyboard.press('Escape');await d.still();await d.frames(2)})
    }
  }
  assert.deepEqual(data.errors,[])
}
;(async()=>{const b=await chromium.launch({args:flags});try{await run(b)}finally{await b.close()}})()
