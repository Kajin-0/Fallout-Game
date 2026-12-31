'use strict'
// One unaltered Northern Frontier profile per invocation. The driver may
// pan the camera. Use actual menus for every action and decision, then
// export a travel record and close Chromium before resuming at the Auction.
const fs=require('node:fs'),{boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const {create}=require('./intake_driver.cjs')
const {people,routes}=require('./routes2274.cjs')

const outcome={
  reformist:/Reformist Bid/,gate:/rear Maintenance Escape/,bell:/trigger Roxy/,
  chiefServant:/appointment as Chief Servant/,charter:/Article IV/,ncr:/Castellano/,
  forged:/Forged Manumission/,citizenExam:/Exam Hash/,mainframe:/Central Mainframe/,scandal:/indict Councilor/
}
const summary=rec=>{
  const s=rec.state,t=s.story,l=t.districtLife||{},kills=Object.values(s.npcCombat||{}).filter(a=>a.dead).map(a=>a.id)
  if(s.combat?.foe?.hp<=0)kills.push('scorpion')
  return {location:rec.location,day:t.day,clock:s.clockMin,profile:s.profile,traits:s.traits,look:s.appearance,
    hp:s.hp,xp:s.xpEarned,caps:s.caps,bag:s.bag,hands:s.hands,armor:s.armor,ammo:s.rounds,kills,
    standing:t.rep,karma:t.karma,heat:t.heat,groups:t.solidarity,
    decisions:l.acts||{},sights:l.sights||{},threads:l.threads||{},outcomes:l.outcomes||{},timers:l.due||{},
    company:s.companion?.id,awake:t.tomaSaved,
    access:Object.keys(t).filter(k=>/cleared|access|discovered|admitted|opened/i.test(k)&&t[k]),auction:t.act1Outcome}
}
async function intake(ctx,role){
  if(!Object.hasOwn(routes,role))throw Error('Pass a character after the mapper URL')
  const {pass,assert,file}=ctx
  let p=ctx.p,n=north(ctx),d=await n.desk()
  const save=(key,data)=>fs.writeFileSync(file(key+'.json'),JSON.stringify(data,null,2))
  const buttons=()=>d.ev(()=>modal.open?[...pane.querySelectorAll('.choices button span:last-child')].map(b=>b.textContent.trim()):[])
  const trail=[],shots=[]
  const film=process.env.GATE_FILM==='1'
  const pause=async ms=>{if(film)await p.waitForTimeout(ms)}
  const show=async key=>{await n.show(key);shots.push(key);await pause(1800)}
  async function pick(test){
    const options=await buttons()
    const ok=options.find(s=>typeof test==='string'?s.includes(test):test.test(s))
    await pause(520)
    await d.pick(test)
    trail.push(ok||String(test))
  }
  const select=async test=>{
    await d.wait(()=>modal.open)
    for(let i=0;i<6;i++){
      const opts=await buttons()
      if(opts.some(s=>typeof test==='string'?s.includes(test):test.test(s)))return pick(test)
      const more=/^(“Can we talk about something else|“More\?|“One more thing\.|“Something else\.|Inspect the readouts|Feel along the back|Examine other ways of seating the collar)/
      if(!opts.some(s=>more.test(s)))break
      await pick(more)
    }
    return pick(test)
  }
  const leave=async()=>{
    if(await d.ev(()=>modal.open)){
      const close=/^(Leave\.|Step back\.|“Bye\.|“Let’s go\.|“Stay safe|Close\.|Back away\.)/
      if((await buttons()).some(s=>close.test(s)))await pick(close)
      else await d.key('Escape')
    }
    await d.still()
  }
  async function visit(id){
    // On the taller streets the feet can be visible while the head and
    // shoulders are above the viewport. Frame the actor before hit testing.
    const panned=await d.ev(id=>{
      const b=document.querySelector('[data-zone-prop="'+id+'"]')
      if(!b)return false
      const r=b.getBoundingClientRect(),v=field.getBoundingClientRect()
      if(r.left>=v.left&&r.right<=v.right&&r.top>=v.top&&r.bottom<=v.bottom)return false
      panBy26((r.left+r.right-v.left-v.right)/2,(r.top+r.bottom-v.top-v.bottom)/2)
      return true
    },id)
    if(panned)await d.frames()
    // A patrolling guard can cover the middle of a taller actor. Click the
    // exposed part in the viewport. No forced events through other actors.
    const exposed=await d.ev(id=>{
      const b=document.querySelector('[data-zone-prop="'+id+'"]')
      if(!b)return
      const box=b.getBoundingClientRect()
      if(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)===b)return
      for(const i of [.5,.35,.65,.2,.8])for(const j of [.32,.18,.5,.72,.9]){
        const x=box.x+box.width*i,y=box.y+box.height*j
        if(document.elementFromPoint(x,y)===b)return [x,y]
      }
    },id)
    if(await d.ev(()=>state.sneak)&&id==='stServant2'){
      const rect=await p.locator('iframe').boundingBox()
      if(exposed)await p.mouse.click(rect.x+exposed[0],rect.y+exposed[1])
      else await d.f.locator('[data-zone-prop="stServant2"]').click()
    }else if(exposed){
      const rect=await p.locator('iframe').boundingBox()
      await p.keyboard.down('Shift')
      try{await p.mouse.click(rect.x+exposed[0],rect.y+exposed[1])}
      finally{await p.keyboard.up('Shift')}
    }else await d.visit(id)
    await d.wait(()=>modal.open)
    trail.push('Visit '+id)
  }
  async function meet(id){
    const crewSpot=await d.ev(k=>{
      const t=crew.find(a=>a.id===k)
      return t&&[t.x,t.feet-68]
    },id)
    await d.click(crewSpot||id)
    await d.wait(()=>modal.open)
    trail.push('Meet '+id)
  }
  const go=async zone=>{
    await d.still()
    if(await d.ev(z=>ACTIVE_ZONE_ID===z,zone))return
    await d.key('z')
    await d.f.locator('[data-ptab=map]').click()
    await d.f.locator('[data-travel="'+zone+'"]').click()
    await d.wait(z=>ACTIVE_ZONE_ID===z&&!modal.open,zone)
    await d.frames()
    trail.push('Automap '+zone)
  }
  const rest=async slot=>{
    if(!await d.ev(()=>modal.open))await d.key('z')
    if(await d.f.locator('[data-ptab=rest]').count())await d.f.locator('[data-ptab=rest]').click()
    await d.f.locator('[data-rest="'+slot+'"]').click()
    await d.frames(4)
    trail.push('Rest '+slot)
  }
  const check=async(msg,fn)=>{
    await d.still()
    const rec=await n.quick()
    assert(fn(rec.state),msg)
    pass(msg,{caps:rec.state.caps,time:rec.state.clockMin,xp:rec.state.xpEarned})
  }
  const rescue=async method=>{
    await meet('dose')
    const origin={villain:/Slavers hauled/,gunslinger:/parents kept the suit/}
    await pick(origin[role]||/patrol hit|chain men/i)
    await show('under-canvas')
    await pick(({whistle:/bird noises/,shoulder:/on my back/,laundry:/laundry crew/,injection:/Inject Toma/,binding:/bind your ribs/})[method])
    await pick(/cookfire safely|I’ll find/)
    await d.still()
    assert(await d.ev(k=>state.story.tomaSaved&&state.story.districtLife.outcomes.awning===k,method))
  }
  try{
    const made=await create(d,people[role])
    pass('New custom '+role,{tags:made.profile.tags,traits:made.traits})
    await show('fresh')
    const vote=await routes[role]({ctx,d,n,p,buttons,show,pick,select,leave,visit,meet,go,rest,check,rescue})
    await d.still()
    await show('last-shift')
    const checkpoint=await n.quick()
    const before=summary(checkpoint)
    assert(!before.auction&&before.clock<54*60+12*60)
    await d.key('F7')
    const fileEvent=p.waitForEvent('download')
    await p.locator('#export').click()
    const download=await fileEvent
    await download.saveAs(file(role+'.frontier.json'))
    assert.deepEqual(summary(JSON.parse(fs.readFileSync(file(role+'.frontier.json')))),before)
    await show('portable')
    p=await ctx.open({},true)
    await p.goto(new URL(entry,ctx.url).href)
    n=north(ctx,p)
    d=await n.desk()
    await d.still()
    const after=summary(await n.quick())
    assert.deepEqual(after,before)
    save('stage',{role,trail,shots,before,after,vote})
    pass('Persistent build and outcomes after browser shutdown',before.outcomes)
    await show('resumed')
    for(let i=before.day;i<3;i++)await rest('morning')
    await rest('night')
    await show('call')
    await pick('Report immediately')
    await d.wait(()=>modal.open||ACTIVE_ZONE_ID===(SERVANTS_ZONES.vcCouncil?.gallery?'vcCouncil':'vcCouncilChamber'))
    if(await d.ev(()=>modal.open))await pick('Wait by the gate')
    await d.wait(()=>ACTIVE_ZONE_ID===(SERVANTS_ZONES.vcCouncil?.gallery?'vcCouncil':'vcCouncilChamber')&&!modal.open)
    if(await d.ev(()=>ACTIVE_ZONE_ID==='vcCouncil')){
      await d.visit('auctionPodium')
      await d.pick('Call the clerk')
      await d.still()
      await d.visit('auctionPodium')
    }else await d.visit('auctionLectern')
    await pick(/Step forward/)
    await show('floor')
    const offered=await buttons()
    await pick(outcome[vote])
    await d.wait(()=>window.mapperSession?.visit?.here==='scales'&&!modal.open)
    await (await n.field()).idle()
    await show('decision')
    const final=summary(await n.quick('scales'))
    assert.equal(final.auction,vote)
    assert.equal(final.profile.name,before.profile.name)
    assert(final.xp>=before.xp+250)
    save('result',{role,before,after,final,trail,offered,shots})
    pass('Auction',final)
    return {p,d,vote}
  }catch(e){
    const info=await d.ev(()=>({zone:ACTIVE_ZONE_ID,room:state.room,clock:state.clockMin,
      text:modal.open?pane.innerText.slice(0,1024):null,latest:state.history.slice(-3),
      records:state.story?.districtLife})).catch(()=>null)
    save('interrupted',{info,trail,shots})
    console.log('At failure',JSON.stringify(info).slice(0,1353))
    throw e
  }
}
if(require.main===module)boot(ctx=>intake(ctx,process.argv[3]),entry,true)
module.exports={intake}
