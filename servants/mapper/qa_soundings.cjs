'use strict'
// Chart timing probe using the development reader on one ordinary scales
// export. No time writes, auto-driving or synthetic browser clock. The
// route matrix after input is a separate CPU and determinism test.
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
const fs=require('node:fs')
const {createHash}=require('node:crypto')
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
boot(async ctx=>{
  const {p,file,assert,pass,snap}=ctx,d=compass(ctx)
  const input=process.argv[3]
  await d.importing(input)
  const cdp=await p.context().newCDPSession(p)
  const heap=()=>cdp.send('Runtime.getHeapUsage')
  const samples=[await heap()]
  const start=await p.evaluate(()=>performance.now())
  await d.chart()
  await d.frames()
  const opened=await p.evaluate(v=>performance.now()-v,start)
  const fixed=await p.evaluate(async()=>{
    const {root,record}=frontierTrial
    const {launchWalk}=await import('./frontier/explore.mjs')
    const copy=structuredClone(record())
    launchWalk(root.routes,copy.road,copy.state,[204,544])
    return JSON.stringify(copy)
  })
  const run=await p.evaluateHandle(async()=>{
    const {distribution}=await import('./profile.mjs')
    const times={frame:[],save:[],tap:[],sight:[]}
    let last=performance.now(),move,tap,save,tick
    const t=()=>performance.now()
    const measure=(event,k,a,b,capture)=>{
      window.addEventListener(event,e=>{if(!k||e.key===k)a(t())},capture)
      if(b)window.addEventListener(event,e=>{if(!k||e.key===k)b(t())})
    }
    const frame=()=>{
      const now=t()
      times.frame.push(now-last)
      if(tap!=null){times.tap.push(now-tap);tap=null}
      last=now;tick=requestAnimationFrame(frame)
    }
    tick=requestAnimationFrame(frame)
    measure('click',null,v=>tap=v,null,true)
    measure('keydown','F6',v=>save=v,v=>times.save.push(v-save),true)
    measure('pointermove',null,v=>move=v,null,true)
    const eye=new MutationObserver(()=>{
      if(move==null||document.getElementById('reading').hidden)return
      times.sight.push(t()-move)
      move=null
    })
    eye.observe(document.getElementById('reading'),{childList:true})
    return ()=>{
      cancelAnimationFrame(tick);eye.disconnect()
      const data={}
      for(const [k,a] of Object.entries(times))data[k]=a.map(x=>Math.round(100*x)/100)
      return {data,counts:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,distribution(v)])),
        stalls:data.frame.filter(x=>x>150).length}
    }
  })
  const view=await p.locator('#survey').evaluate(svg=>{
    const {a,d,e,f}=svg.getScreenCTM()
    return {a,d,e,f}
  })
  const aims=[[447,340],[282,264],[696,437],[382,91],[835,380],[114,286],[340,540],[474,272]]
  const saves=[]
  for(const [i,[x,y]] of aims.entries()){
    await p.mouse.move(view.a*x+view.e,view.d*y+view.f,{steps:17})
    await d.frames()
    await p.mouse.click(view.a*x+view.e,view.d*y+view.f)
    await p.waitForFunction(()=>document.querySelector('#miles')?.value>0)
    await d.key('F6')
    const s=await p.evaluate(()=>{
      const {repo,active}=frontierTrial
      const a=localStorage.getItem(repo.prefix+'quick'),r=JSON.parse(a)
      return {paid:r.road.survey.walked,minutes:r.road.trip?.minutes,goal:r.road.trip?.walk?.goal,
        clock:r.state.clockMin,bytes:new Blob([a]).size,seed:active.road.seed}
    })
    assert(s.goal&&Math.hypot(x-s.goal[0],y-s.goal[1])<3,'Aim '+i+' reached '+JSON.stringify(s))
    assert(!i||s.paid>saves.at(-1).paid)
    saves.push(s)
    await d.frames()
  }
  const field=await run.evaluate(get=>get())
  samples.push(await heap())
  assert.equal(field.counts.save.n,aims.length)
  assert.equal(field.counts.tap.n,aims.length)
  assert(field.counts.sight.n>55)
  await snap('changed',p)
  // Hold the same clock and graph fixed for both revisions. Cost of
  // arbitrary route calculation and the same fixed in-flight slot decode.
  const matrix=await p.evaluate(async saved=>{
    const {repo,root}=frontierTrial
    const {course}=await import('./frontier/bearing.mjs')
    const {distribution}=await import('./profile.mjs')
    const {chart,center,point}=await import('./frontier/country.mjs')
    const cells=chart(root.routes).cells.flatMap((c,i)=>c.rate&&point(center(i))?[center(i)]:[])
    const times=[],answers=[],decode=[]
    const round=v=>Math.round(v*100)/100
    for(let i=0;i<160;i++){
      if(i%2===0)await new Promise(requestAnimationFrame)
      const a=cells[(i*71+123)%cells.length],b=cells[(i*57+761)%cells.length]
      const t=performance.now()
      const q=course(root.routes,a,b,4200+i*67,i%4)
      times.push(round(performance.now()-t))
      answers.push(q&&[q.minutes,q.risk,q.road,q.via,q.points,q.pieces])
      if(i%4===3){
        const t1=performance.now()
        repo.unpack(saved)
        decode.push(round(performance.now()-t1))
      }
    }
    return {times,decode,answers,cost:distribution(times),unpack:distribution(decode)}
  },fixed)
  samples.push(await heap())
  const {answers,...cpu}=matrix
  const digest=hash(answers)
  assert(answers.every(Boolean))
  assert(saves.every(s=>s.clock-s.paid===saves[0].clock-saves[0].paid))
  const result={field,opened,saves,samples,cpu,digest}
  fs.writeFileSync(file('chart-timing.json'),JSON.stringify(result))
  pass('Browser chart input, eight bearings and F6 writes',{opened,...field.counts,stalls:field.stalls})
  pass('Route matrix and decoding',{cost:cpu.cost,unpack:cpu.unpack,digest})
},'frontier.html?dev=1')
