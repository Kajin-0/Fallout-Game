'use strict'
const {boot}=require('./checks.cjs')
const {entry,studio}=require('./settlement_driver.cjs')
const {district}=require('./district_driver.cjs')
boot(async ctx=>{
  const {p,pass,assert}=ctx
  const game=await studio(ctx),d=await district(p)
  await d.click([10953,4384]);await d.still();await d.frames(10)
  const local=await d.ev(()=>{
    const rows=[]
    for(const on of [false,true]){
      state.perks=on?['empathy']:[]
      const options=['good','neutral','bad',undefined].map(t=>['Reply',hide,t])
      // The same district presenter handles ordinary and voiced responses.
      window.speakFieldHead2274('Check','Listener','Reply',options,{id:'listener',skin:'Vault'})
      rows.push([...pane.querySelectorAll('.choices button')].map(b=>[b.className,b.getAttribute('aria-description')]))
      hide()
    }
    state.clockMin=510
    runZoneAction('outerCourtyard','followersMedic')
    const before=pane.querySelector('.th-npc').innerText
    const button=pane.querySelector('.th-barter')
    button.click()
    if(!pane.querySelector('#b21-talk'))throw Error(pane.innerText.slice(-280))
    pane.querySelector('#b21-talk').click()
    pane.querySelector('.th-review').click()
    const review=pane.querySelector('.th-npc').innerText
    hide()
    return {rows,before:!!before,review:review.includes(before)&&/You —/.test(review)}
  })
  const io=await game.site('yard','wells',{minute:5040,caps:500})
  const test=await io.f.evaluate(async()=>{
    const {field}=await import('./mapper/field.mjs')
    const s=mapperSession,actor=s.map.actors.find(a=>a.shop&&!s.api.actor(a.id)?.hostile)
    if(!actor)throw Error('Need an ordinary counter')
    const live=s.api.actor(actor.id),v=s.visit,make=()=>[...pane.querySelectorAll('.choices button')]
    const doc={nodes:{
      start:{text:'Opening line',choices:[{label:'Ask',next:'details'},{label:'Finish'}]},
      details:{text:'Details',choices:[{label:'Yes',tone:'good'},{label:'Wait',tone:'neutral'},
        {label:'No',tone:'bad'},{label:'Trade',trade:true},{label:'Leave'}]}
    }}
    // Isolated input types exercise the production field adapter without
    // changing any actor, question or tone in the campaign package.
    const model=Object.create(s)
    Object.defineProperty(model,'root',{value:{...s.root,dialogues:{...s.root.dialogues,probe:doc}}})
    const f=field(model)
    const rows=[]
    const opened=v.seen[actor.id]||0
    for(const on of [false,true]){
      state.perks=on?['empathy']:[]
      f.talk('probe',actor);make()[0].click()
      rows.push(make().slice(0,4).map(b=>[b.className,b.getAttribute('aria-description')]))
      if(!on)hide()
    }
    const key=s.area.memory[actor.id]
    pane.querySelector('.th-barter').click()
    pane.querySelector('#b21-talk').click()
    const back=s.area.memory[actor.id]
    pane.querySelector('.th-review').click()
    const history=pane.querySelector('.th-npc').innerText
    hide()
    f.talk('probe',actor);make()[0].click()
    pane.querySelector('.th-barter').click()
    live.ko=1;pane.querySelector('#b21-talk').click()
    const closed=!modal.open
    hide();live.ko=0
    return {rows,key,back,history,seen:v.seen[actor.id]-opened,closed}
  })
  console.log(JSON.stringify({local,test}))
  if(process.argv.includes('--observe'))return
  const styles=[Array(4).fill(['',null]),[['empathy-good','Approval'],['empathy-neutral','Neutral'],
    ['empathy-bad','Hostility'],['empathy-neutral','Neutral']]]
  assert.deepEqual(local.rows,styles);assert.deepEqual(test.rows,styles)
  assert(local.before&&local.review)
  assert.equal(test.key,'details');assert.equal(test.back,'details');assert(test.closed)
  assert.equal(test.seen,3)
  assert.match(test.history,/Opening line[\s\S]+You — Ask[\s\S]+Details/)
  for(const n of [9,16]){
    await io.f.evaluate(()=>{
      window.pickLog=[]
      mapperSession.api.show('Field','Contact','Questions',
        Array.from({length:16},(_,i)=>['Reply '+(i+1),()=>{pickLog.push(i+1);hide()}]),'dialogue')
    })
    assert(await io.f.locator('.choices').evaluate(el=>el.scrollHeight>el.clientHeight))
    if(n===9)await io.press('9')
    else await io.f.locator('.choices button').last().click()
    await io.idle()
    assert.deepEqual(await io.f.evaluate(()=>window.pickLog),[n])
  }
  pass('Keyboard and pointer select once in a scrolling list of sixteen')
  pass('P17.01 Twelve tone/perk/client combinations plus absent metadata')
  pass('P17.03 Return to the current detail, preserve review, one visit per approach, interrupted trade')
},entry)
