'use strict'
// Inspect the real district interaction queue. Only the test save supplies gear.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
boot(async({p,assert,pass})=>{
  const reduce=process.env.MOTION==='reduce'
  if(reduce){
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.reload()
  }
  const d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  await d.ev(async()=>{
    alwaysRun16=false
    state.bag.huntingRifle=1
    state.active=0
    await window.mapperBanks.ensure({...state,hands:['huntingRifle',null]},[],false,true)
    await actorTakes.prepare(playerSkin(),'huntingRifle')
    state.hands=['huntingRifle',null]
    window.arrivalAudit={poses:[],talks:0}
    const audit=window.arrivalAudit
    const draw=maleMotion.draw
    maleMotion.draw=function(...args){
      if(args[1]===playerSkin()&&typeof args[3]==='string'){
        const key=args[3]
        if(key!==audit.poses.at(-1)?.key)
          audit.poses.push({key,moving:player.moving,running:player.running,at:now})
      }
      return draw.apply(this,args)
    }
    new MutationObserver(()=>{
      if(modal.open){
        audit.talks++
        audit.opened=now
        audit.contact=maleMotion.runPose()||maleMotion.restPose('huntingRifle')
      }
    }).observe(modal,{attributeFilter:['open']})
  })
  for(const fast of [false,true]){
    if(fast){
      await d.key('Escape')
      await d.still()
      await d.click([10281,4960]);await d.still()
    }
    const start=await d.ev(run=>{
      alwaysRun16=run
      arrivalAudit.poses=[]
      triggerZoneActorClick('keeper')
      return [player.moving,player.running,route.length,maleMotion.held(),reduced]
    },fast)
    assert.deepEqual(start.slice(0,2),[true,fast])
    assert.equal(start[3],'huntingRifle')
    assert.equal(start[4],reduce)
    console.log('approach',start)
    await d.wait(()=>modal.open,null,55000)
    await d.frames(3)
    const result=await d.ev(()=>({...arrivalAudit,moving:player.moving,remaining:route.length,held:maleMotion.held()}))
    const {talks,poses,contact,opened}=result
    console.log('contact trace',JSON.stringify({start,poses:poses.slice(-9),contact,talks}))
    assert.equal(talks,fast?2:1)
    assert.equal(result.moving,false)
    assert.equal(result.remaining,0)
    assert.equal(result.held,'huntingRifle')
    assert.match(contact,/^huntingRifle\/Idle:/)
    const moving=poses.filter(o=>o.moving)
    assert(moving.length)
    for(const o of moving)assert.match(o.key,fast?/^free\/Run:/:/^@?huntingRifle\/Walk:/)
    const end=poses.filter(o=>!o.moving&&o.at<=opened)
    if(!fast)assert(end.some(o=>o.key.includes('/Stop')))
    else if(!reduce)assert(end.some(o=>o.key.startsWith('free/Run:')))
    pass(fast?'Gather before dialogue':'Walk stop before dialogue',{reduce,talks,contact})
  }
},'frontier.html?m01=1')
