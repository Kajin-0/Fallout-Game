'use strict'
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
boot(async({p,assert,pass})=>{
  const d=await district(p)
  const {ev,wait,f}=d
  await d.pick(/^Take /);await d.still()
  const click=selector=>f.locator(selector).click()
  const speaking=()=>wait(()=>pane.querySelector('[data-th-video]')?.currentTime>.08)
  // Use a shipped voice line. Supply the two possible barter states and
  // tone metadata only inside this disposable profile.
  await ev(()=>{
    state.perks=['empathy']
    window.mediaCheck={plays:0,replies:0,clips:new Set()}
    document.addEventListener('play',e=>{
      if(!e.target.matches('[data-th-video]'))return
      mediaCheck.clips.add(e.target)
      mediaCheck.plays++
    },true)
    const line=SERVANTS_TALKING_HEADS.lenora.lines.find(l=>l.voice)
    const actor={id:'lenora',key:npcKey(ACTIVE_ZONE_ID,'lenora'),name:'Lenora Haskell',
      zoneId:ACTIVE_ZONE_ID,hp:24,maxHP:24,loot:{lighter:1},caps:12}
    window.playLine=trade=>{
      if(trade)state.npcCombat[actor.key]=actor
      speakFieldHead2274('Workshop',actor.name,line.text,[
        ['Leave.',()=>{mediaCheck.replies++;hide()},'empathy-neutral']
      ],actor,line)
    }
    playLine(false)
  })
  const read=()=>ev(()=>({
    text:pane.querySelector('.th-npc')?.innerText,
    style:[...pane.querySelectorAll('.choices button')].map(b=>[b.className,b.getAttribute('aria-description')]),
    plays:mediaCheck.plays,live:[...mediaCheck.clips].filter(v=>!v.paused&&!v.ended).length,
    active:audio.inConversation,replies:mediaCheck.replies
  }))
  await speaking()
  const initial=await read()
  await click('.th-barter')
  const denied=await read()
  await click('.th-review');await speaking()
  const replay=await read()
  console.log('Unavailable',initial.text===replay.text,denied.text,replay.plays,replay.live)
  await d.key('Escape');await d.still()
  await ev(()=>playLine(true))
  await speaking()
  const start=await read()
  await d.key('r');await speaking()
  const review=await read()
  await click('.th-barter')
  await wait(()=>modal.open&&modal.classList.contains('barter21'))
  const inTrade=await read()
  await click('#b21-talk')
  await speaking()
  const back=await read()
  await d.key('1');await d.still()
  const exit=await read()
  console.log('Review and return',JSON.stringify([initial,review,inTrade,back,exit].map(({text,...v})=>v)))
  assert.match(denied.text,/will not barter/)
  assert.equal(start.text,initial.text)
  assert.equal(review.text,initial.text)
  assert.equal(back.text,initial.text)
  assert.deepEqual(back.style,[['empathy-neutral','Neutral']])
  assert.deepEqual(review.style,back.style)
  assert.deepEqual([start.live,review.live,inTrade.live,back.live,exit.live],[1,1,0,1,0])
  assert.equal(review.plays,start.plays+1)
  assert.equal(back.plays,review.plays+1)
  assert(exit.replies===1&&!exit.active&&back.active)
  assert.equal(replay.text,initial.text)
  pass('One replay per request, original words after refusal and trade, one styled reply, no surviving voice')
},'frontier.html?m01=1')
