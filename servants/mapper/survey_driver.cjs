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
  async function stop(visit=false){
    const tag=await p.locator('#route h3').last().textContent()
    calls.push(tag)
    const choice=ctx.stops?.get(tag)
    if(!visit&&!choice&&await el('#passStop').isVisible())return click('#passStop')
    await click('#enterStop')
    const g=await field()
    await g.shot('stop-'+calls.length)
    if(choice)await choice(g,tag)
    await chart()
    assert(await el('#leaveStop').isEnabled(),'No return from '+tag)
    await click('#leaveStop')
  }
  async function until(site){
    for(let n=0;n<48;n++){
      await frames()
      await p.waitForFunction(()=>!document.querySelector('#road[open]')||
        document.querySelector('#route :is(button:not(:disabled),#miles)')&&
        !document.querySelector('#route').innerText.includes('Making the crossing'))
      if(!await el('#road').isVisible())return 'land'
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
  return {p,key,click,tap,show,hide,frames,chart,field,importing,saved,el,go,post,stop,calls,until}
}
