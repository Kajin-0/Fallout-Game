'use strict'
// Installed M01. Normal clinic and counter clicks plus isolated scene,
// companion, unavailable-media and framing fixtures in a disposable profile.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
boot(async({p,assert,pass,snap})=>{
  const d=await district(p)
  const {ev,frames,pick}=d
  const close=async()=>{await d.key('Escape');await d.still()}
  const populated=async()=>assert(await ev(()=>{
    const view=pane.querySelector('.th-world')
    const pixels=view.getContext('2d').getImageData(0,0,view.width,view.height).data
    let count=0
    for(let i=0;i<pixels.length;i+=16)if(pixels[i]+pixels[i+1]+pixels[i+2]>30)count++
    return count>pixels.length/160
  }),'Empty scene in dialogue aperture')
  const stage=async(world=true)=>{
    await d.wait(()=>modal.open&&pane.querySelector('.th-frame')?.naturalWidth>0)
    assert.deepEqual(await ev(()=>[
      pane.querySelectorAll(':scope > .th-stage').length,
      !!pane.querySelector('.th-world'),!!pane.querySelector('.th-npc')?.textContent,
      !!pane.querySelector('.th-stage .choices button:enabled'),
      !!pane.querySelector('.cap,.talkrow,.radio,#speaker,.body'),player.moving
    ]),[1,world,true,true,false,false])
  }
  await pick(/^Take /);await d.still()
  await d.click([10953,4384]);await d.still();await frames(10)
  await d.visit('followersMedic');await stage()
  await pick(/need stitches/);await stage()
  await d.key('r')
  assert.match(await d.f.locator('.th-npc').innerText(),/need stitches/)
  await d.key('r');await pick(/Thanks, Doc/);await d.still()
  pass('Courtyard, walk to Lin, reply, review and close')
  await ev(()=>{
    state.bag.downtownPass=1
    state.clockMin=547
    travelToZone('vcDowntown',null,true)
    setYardMode16('command',true)
  })
  await frames(10)
  // Adapter restored with an offscreen subject. Keep showing the local scene.
  await ev(()=>runZoneAction('vcDowntown','shops-clerk'))
  await stage();await populated();await close()
  await ev(async()=>{
    const {hex}=await import('./mapper/world.mjs')
    const c=hex(SERVANTS_ZONES.vcDowntown.mapper.scene.map,151,167)
    travelToZone('vcDowntown',[c.x,c.y],true)
    setYardMode16('command',true)
  })
  await frames(10);await d.visit('shops-clerk')
  await stage();await populated()
  assert(await ev(()=>SERVANTS_ZONES.vcDowntown.mapper.atCounter(getNpcCombatant('shops-clerk'),player)))
  await snap('downtown-counter');await close()
  await ev(()=>{
    travelToZone('vcCouncil',[9945,5728],true)
    setYardMode16('command',true)
  })
  await frames(12)
  await d.visit('cnHost');await stage()
  await d.f.locator('.th-barter').click()
  await d.wait(()=>modal.classList.contains('barter21')&&!pane.querySelector('.th-stage'))
  await d.f.locator('#b21-talk').click();await stage()
  await pick(/When does/);await stage()
  await d.key('1');await stage()
  assert.match(await d.f.locator('.th-npc').innerText(),/What else/);await close()
  await ev(()=>{state.profile.intelligence=2})
  await d.visit('cnHost');await stage()
  assert.match(await d.f.locator('.choices').innerText(),/Why all the cups/)
  await close()
  pass('Downtown merchant, parlor barter return, numeric reply and low Intelligence')
  await ev(()=>{
    state.profile.intelligence=6
    runZoneAction('vcCouncil','cnLinen')
  })
  assert(await ev(()=>!modal.open&&floats16.some(f=>f.kind==='bark')))
  pass('Prompted flavor stays overhead')
  await ev(()=>{
    recruitCompanion2274('bex')
    openCompanionControl2274()
  })
  await stage()
  assert(await ev(()=>{const box=pane.querySelector('.th-npc');return box.scrollHeight>box.clientHeight}))
  await close()
  pass('Companion controls, long copy scrolls')
  await ev(()=>{
    const pack=SERVANTS_TALKING_HEADS.lenora,line=pack.lines.find(l=>l.voice)
    speakFieldHead2274('Workshop','Lenora Haskell',line.text,[['Leave.',hide]],{id:'lenora'},line)
  })
  await stage(false)
  await d.wait(()=>pane.querySelector('[data-th-video]')?.currentTime>.05)
  await snap('head')
  await close()
  assert(await ev(()=>!audio.inConversation&&!pane.querySelector('video')))
  await ev(()=>{
    // Corrupt local test media. No request to a missing or external URL.
    SERVANTS_TALKING_HEADS.probe={frame:'data:image/png,broken',lit:'data:image/png,broken'}
    speakFieldHead2274('Test','Probe','Fallback',[['Close.',hide]],{id:'probe'})
  })
  await d.wait(()=>!!pane.querySelector('.th-world'))
  await stage();await populated();await snap('failed-portrait');await close()
  assert(await ev(()=>!audio.inConversation))
  pass('Installed speech clip, missing portrait and frame, audio teardown')
  await ev(()=>travelToZone('vcCouncil',[10029,4768],true))
  await frames(8)
  // Compare identical simulation state and camera with the play-only
  // projection cache bypassed. Readback is never part of the live bench.
  const diff=await ev(()=>{
    const sample=()=>{
      renderScene16(0)
      return ctx.getImageData(0,0,canvas.width,canvas.height).data
    }
    const id=canvas.id
    let raw
    try{canvas.id='';raw=sample()}finally{canvas.id=id}
    const cached=sample()
    let max=0,sum=0,large=0
    for(let i=0;i<raw.length;i++){
      const d=Math.abs(raw[i]-cached[i])
      max=Math.max(max,d);sum+=d;if(d>3)large++
    }
    return {max,mean:sum/raw.length,large,total:raw.length}
  })
  console.log(diff)
  assert(diff.mean<.1&&diff.large/diff.total<.001)
  pass('Office projection within pixel tolerance',diff)
},'frontier.html?m01=1')
