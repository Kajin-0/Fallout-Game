// Opt in with ?profile=1. No recording, storage writes or uploads by default.
// Intervals use presentation callbacks. CPU samples cover synchronous work,
// not deferred paint, GPU time or browser-managed allocations.
export function distribution(values){
  const a=Array.from(values).sort((x,y)=>x-y)
  const q=p=>a[Math.ceil(p*a.length)-1]??null
  return {n:a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:q(1)}
}
const round=x=>Math.round(100*x)/100
function series(size=8192){
  let cursor=0
  const values=[]
  return {add(x){values[cursor++%size]=round(x)},get:()=>distribution(values)}
}
export function recorder(frame,options={}){
  const w=frame.contentWindow,clock=()=>w.performance.now()
  const limit=Math.max(16,Math.min(2000,+options.stall||150))
  const s=options.session||w.mapperSession
  const bins={moving:series(),standing:series(),transfer:series(),input:series()}
  const cpu={},slow=[],stalls={moving:0,standing:0,transfer:0}
  const origin=clock(),memory=[],tasks=[],frameWork={}
  // The browser can withhold callbacks even when every measured game
  // function is short. Keep anonymous timing only, never script URLs.
  // Long animation frames belong to the top document, even when the
  // expensive script ran inside the same-origin play field.
  const skew=performance.timeOrigin-w.performance.timeOrigin
  const long=window.PerformanceObserver?.supportedEntryTypes||[]
  const visibility=long.includes('long-animation-frame')?'long-animation-frame':long.includes('longtask')?'longtask':null
  let observer
  if(visibility){
    observer=new window.PerformanceObserver(records=>{
      for(const entry of records.getEntries()){
        if(tasks.length===256)tasks.shift()
        tasks.push({at:round(entry.startTime+skew-origin),ms:round(entry.duration),
          blocking:round(entry.blockingDuration||0),layout:entry.styleAndLayoutStart?
            round(entry.startTime+entry.duration-entry.styleAndLayoutStart):null,
          scripts:entry.scripts?round(entry.scripts.reduce((v,z)=>v+z.duration,0)):null})
      }
    })
    observer.observe({type:visibility})
  }
  let here=s.visit.here,t=origin,visible=true,input,busy=false,moving=false,steps=0,cell=s.api.player.cell,quit=false,handle
  const hooks=[]
  function instrument(target,k,label=k){
    const original=target[k]
    if(typeof original!=='function')return
    const hist=cpu[label]=series()
    const wrapped=target[k]=function(...args){
      const before=clock()
      try{return original.apply(this,args)}finally{
        const dt=clock()-before
        hist.add(dt)
        frameWork[label]=(frameWork[label]||0)+dt
      }
    }
    hooks.push(()=>{if(target[k]===wrapped)target[k]=original})
  }
  for(const key of ['advance','renderScene16','travelToZone','accessiblePath','rebuildZoneGrid','drawHumanCombatant'])instrument(w,key)
  const residents=region=>instrument(region,'advance','residents')
  residents(s)
  const mark=e=>{if(!e.repeat&&!input)input=e.timeStamp}
  for(const name of ['pointerdown','keydown'])w.addEventListener(name,mark,true)
  function tick(){
    if(!frame.isConnected||quit)return
    const now=clock(),dt=now-t,playing=!w.document.hidden
    if(playing&&visible){
      const kind=here!==s.visit.here||busy||s.busy?'transfer':moving||s.api.player.moving?'moving':'standing'
      if(input)bins.input.add(now-input)
      if(cell!==s.api.player.cell&&kind!=='transfer')steps++
      bins[kind].add(dt)
      if(dt>limit){
        stalls[kind]++
        if(slow.length===160)slow.shift()
        const inside={}
        for(const k in frameWork)if(frameWork[k]>.05)inside[k]=round(frameWork[k])
        slow.push({ms:round(dt),at:round(now-origin),map:s.visit.here,kind,inside})
      }
      if(!memory.length||now-memory.at(-1).t>5000){
        if(memory.length===120)memory.shift()
        const v=s.stats()
        memory.push({t:Math.round(now),map:s.visit.here,js:w.performance.memory?.usedJSHeapSize??null,
          kit:v.retainedBytes,plates:v.plates?.bytes??0,sources:v.sources?.bytes,actors:v.actors?.total??0})
      }
    }
    for(const label in frameWork)frameWork[label]=0
    here=s.visit.here;input=0;cell=s.api.player.cell;busy=s.busy;moving=s.api.player.moving;t=now;visible=playing
    handle=w.requestAnimationFrame(tick)
  }
  const hidden=()=>{visible=false}
  w.addEventListener('visibilitychange',hidden)
  function report(){
    const summarize=b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.get()]))
    const trips=s.telemetry.trips.slice()
    return {format:'servants.profile',version:1,scenario:options.scenario||'manual',
      viewport:[w.innerWidth,w.innerHeight,w.devicePixelRatio],cores:w.navigator.hardwareConcurrency,
      elapsed:round(clock()-origin),map:s.visit.here,threshold:limit,steps,stalls,slow,
      observation:{type:visibility,tasks,t0:Math.round(w.performance.timeOrigin+origin)},
      intervals:summarize(bins),synchronous:summarize(cpu),cache:s.stats(),memory,
      first:s.telemetry.first,returns:distribution(trips.filter(t=>t.returning).map(t=>t.ms)),
      all:distribution(trips.map(t=>t.ms)),warm:distribution(trips.filter(t=>t.timing?.reuse).map(t=>t.ms)),
      trips,errors:[...s.telemetry.errors]}
  }
  function download(){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}))
    a.download='field-report-'+Date.now()+'.json'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
  }
  if(!options.external)w.addEventListener('keydown',e=>{
    if(e.key==='F9'&&!e.repeat){e.preventDefault();download()}
  },true)
  handle=w.requestAnimationFrame(tick)
  return {report,download,residents,stop(){
    quit=true;observer?.disconnect();w.cancelAnimationFrame(handle)
    for(const undo of hooks.splice(0).reverse())undo()
    for(const name of ['pointerdown','keydown'])w.removeEventListener(name,mark,true)
    w.removeEventListener('visibilitychange',hidden)
  }}
}

// Bounded reproducible tour. Send the same Use click the exit receives in
// ordinary play. Never move a sprite or advance a simulated clock by hand.
export async function tour(frame,cycles,profile,notify){
  const w=frame.contentWindow,s=w.mapperSession
  const sequence=['square','works','yard','works','square','shaft:under','lift:works','yard']
  const next=()=>new Promise(resolve=>w.requestAnimationFrame(resolve))
  let problem=''
  try{
    for(let n=0;n<cycles;n++)for(const [i,spec] of sequence.entries()){
      if(!frame.isConnected)return
      const [id,dest=id]=spec.split(':')
      const button=w.document.querySelector('[data-zone-prop="way-'+id+'"]')
      if(!button||button.hidden||!s.api.free())throw Error('Exit unavailable on '+s.map.id)
      notify('Field trial   /   '+(n*8+i+1)+' of '+(cycles*8)+'   ·   '+s.map.title)
      const deadline=performance.now()+40000
      button.dispatchEvent(new w.MouseEvent('click',{bubbles:true,shiftKey:true,detail:1}))
      do{
        await next()
        if(!frame.isConnected)return
        if(performance.now()>deadline)throw Error('Interrupted at '+s.map.id+' → '+dest)
      }while(s.busy||s.visit.here!==dest||!s.api.free())
      await next()
    }
  }catch(e){problem=e.message}
  profile.stop()
  const r=profile.report()
  const dialog=document.createElement('dialog')
  dialog.id='trial'
  const fields=[
    ['Local field trial',r.trips.length+' crossings · '+r.steps+' steps'],
    ['Prepared ground',r.warm.n+' of '+r.trips.length+' crossings'],
    ['Return visits',r.returns.n?r.returns.p50+' ms median · '+r.returns.p95+' ms p95':'No returns'],
    ['Movement interval',r.intervals.moving.p95+' ms p95 · '+r.stalls.moving+' over '+r.threshold+' ms'],
    ['Loading interval',r.intervals.transfer.p95+' ms p95 · '+r.stalls.transfer+' over '+r.threshold+' ms']]
  for(const [name,value] of fields){
    const row=document.createElement('article'),head=document.createElement('div'),val=document.createElement('strong')
    head.textContent=name;val.textContent=value;row.append(head,val);dialog.append(row)
  }
  const line=document.createElement('p')
  line.textContent=problem||'Dry Wells · Disposable trial. Input latency is measured during manual play.'
  const footer=document.createElement('footer')
  for(const [label,onclick] of [['Export JSON',profile.download],['Open game',()=>location.replace('./game.html')]]){
    const button=document.createElement('button')
    button.textContent=label;button.onclick=onclick;footer.append(button)
  }
  dialog.append(line,footer);document.body.append(dialog);dialog.showModal()
}
