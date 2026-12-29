'use strict'
// Release shell controls. Read the ink and the F6 record. Don't dispatch
// simulation functions, write slots, pick the dice or jump game time.
const {controls}=require('./field_driver.cjs')
module.exports=function compass(ctx){
  const {p,engine,snap,assert}=ctx
  const key=k=>p.keyboard.press(k)
  const el=s=>p.locator(s).first()
  const show=selector=>el(selector).waitFor({timeout:45000})
  const hide=selector=>el(selector).waitFor({state:'hidden',timeout:70000})
  const click=async selector=>{await el(selector).click()}
  const frames=(n=2)=>p.evaluate(n=>new Promise(done=>{
    const f=()=>--n>0?requestAnimationFrame(f):done()
    requestAnimationFrame(f)
  }),n)
  const chart=async()=>{
    if(!await el('#road').isVisible()){await key('F2');await show('#road')}
  }
  const field=async()=>{
    await hide('#road')
    const g=await controls(p,engine,snap)
    await g.idle()
    return g
  }
  const importing=async file=>{
    await hide('#starting')
    const f=p.frames().find(f=>f.url().includes('playtest.html'))
    await f.locator('.choices button span:last-child').filter({hasText:/^Take /}).first().click()
    await key('F7')
    await show('#saves')
    await el('#source').setInputFiles(file)
    await hide('#saves')
    await hide('#starting')
    await engine(p)
  }
  const saved=async()=>{
    const place=await p.evaluate(()=>{
      const q=new URLSearchParams(location.search)
      return (q.get('m01')==='1'?'m01-':q.get('f06')==='1'?'f06-':q.get('f05')==='1'?'f05-':'')+(q.has('pilot')?'apron':q.has('local')?'local':'release')
    })
    const k='servants.frontier.'+place+'.frontier.r1.quick'
    const prev=await p.evaluate(k=>localStorage.getItem(k),k)
    await key('F6')
    await p.waitForFunction(([k,prev])=>localStorage.getItem(k)!==prev,[k,prev],{timeout:9000})
    return JSON.parse(await p.evaluate(k=>localStorage.getItem(k),k))
  }
  const tap=async(x,y,hover=false)=>{
    const [a,b]=await el('#survey').evaluate((svg,[x,y])=>{
      const hit=new DOMPoint(x,y).matrixTransform(svg.getScreenCTM())
      return [hit.x,hit.y]
    },[x,y])
    await p.mouse.move(a,b)
    if(!hover)await p.mouse.click(a,b)
  }
  const post=id=>'#route [data-post="'+id+'"]'
  const go=async(id,mode='foot')=>{
    await click(post(id))
    if(await el('#go').isVisible()){
      if(mode==='freight')await click('[data-mode=freight]')
      await click('#go')
    }
  }
  const calls=[]
  let detectionXP=0
  // A missed crossing can already have an active exchange. A player
  // turn will never become idle without input. Use an affordable trail,
  // without ending the turn or touching either side's hostility.
  async function retreat(g){
    const f=g.f
    await g.wait(()=>inBattle()&&canManage(),null,85000)
    const exit=await f.evaluate(()=>{
      const ap=state.combat.ap+(state.combat.freeMoveAP||0)
      return mapperSession.zone.exits.filter(e=>e.trail).flatMap(e=>e.tiles.map(t=>({
        xy:[t.col,t.row],steps:accessiblePath(player.cell,t).length,ap,
        minute:state.clockMin,xp:state.xpEarned
      }))).filter(t=>t.steps>0&&t.steps<=t.ap).sort((a,b)=>a.steps-b.steps)[0]
    })
    assert(exit,'No reachable trail this turn')
    for(let i=0;i<3&&await f.evaluate(()=>yardMode16!=='move');i++){
      await p.mouse.click(835,458,{button:'right'})
      await g.frames(4)
    }
    assert(await f.evaluate(()=>yardMode16==='move'))
    await g.click(exit.xy,false)
    await show('#coverMiles')
    const after=await g.read()
    assert(!after.combat)
    assert.deepEqual(after.at,exit.xy)
    assert.equal(after.xp,exit.xp)
    assert.equal(after.minute,exit.minute)
    console.log('Left combat via trail',exit)
  }
  async function stop(visit=false){
    const asked=await el('#enterStop').isVisible()
    if(asked){
      const c=(await saved()).road.trip.calls.find(c=>c.state==='warned')
      assert(c.bypass)
      if(c.detection?.kind==='roll'){
        assert(c.detection.paid&&c.detection.roll<c.detection.skill)
        detectionXP+=100-c.detection.skill
      }
      const tag=await p.locator('#route h3').last().textContent()
      if(!visit&&!ctx.stops?.get(tag)&&await el('#passStop').isVisible()){
        calls.push(tag)
        return click('#passStop')
      }
      await click('#enterStop')
    }
    await hide('#road')
    const g=await controls(p,engine,snap)
    await g.wait(()=>!mapperSession.busy&&(inBattle()||mapperSession.api.free()))
    const tag=await g.f.evaluate(()=>mapperSession.map.title)
    calls.push(tag)
    if((await g.read()).combat)return retreat(g)
    await g.idle()
    const choice=ctx.stops?.get(tag)
    await g.shot('stop-'+calls.length)
    if(choice)await choice(g,tag)
    await chart()
    assert(await el('#leaveStop').isEnabled(),'No return from '+tag)
    await click('#leaveStop')
  }
  async function landed(){
    if(await el('#road').isVisible())return false
    const f=await engine(p)
    return f.evaluate(()=>!!mapperSession.map.trailEnds)
  }
  async function until(site){
    for(let n=0;n<48;n++){
      await frames()
      await p.waitForFunction(()=>!document.querySelector('#road[open]')||
        document.querySelector('#route :is(button:not(:disabled),#miles)')&&
        !document.querySelector('#route').innerText.includes('Making the crossing'))
      if(!await el('#road').isVisible()){
        if(!await landed())return 'land'
        await stop()
        continue
      }
      if(await el('#enterStop').isVisible()){await stop();continue}
      if(site&&await el(post(site)).isVisible())return 'sight'
      // A walking watch can expire between the visibility probe and
      // pointer down. Bind the click to this button only. Never let
      // locator retries land a click in a new encounter or later leg.
      const advance=await p.$('#road[open] #coverMiles')
      if(advance){
        try{await advance.click()}
        catch(e){
          if(!/not attached to the DOM/.test(e.message))throw e
          console.log('Travel control replaced before click. Reading the new state.')
        }finally{await advance.dispose()}
        continue
      }
      // A short leg can already be at the next pause. Re-read all
      // possible successors at once before deciding this is a camp.
      const next=await p.evaluate(()=>{
        const panel=document.querySelector('#road[open] #route')
        if(!panel)return 'land'
        if(panel.querySelector('#enterStop,#miles'))return 'changed'
        return panel.querySelector('#goOutside')?'camp':null
      })
      if(next==='changed')continue
      if(next)return next
      throw Error('Unknown itinerary '+await el('#route').innerText())
    }
    throw Error('Too many stops')
  }
  return {get detectionXP(){return detectionXP},landed,p,key,click,tap,show,hide,frames,chart,field,importing,saved,el,go,post,stop,calls,until}
}
