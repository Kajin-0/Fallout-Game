'use strict'
// Browser reachability at exact gates, independently staged. Exercising the
// production talk and object dispatch is separate from navigating to them.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const {standalone,sample}=require('../tools/opportunity_fixture.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx,n=north(ctx),d=await n.desk()
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  const initial=await d.ev(()=>JSON.stringify({profile:state.profile,story:state.story}))
  // Simulate a partial profile. The old medicine hand-in must still work
  // and the teacher may not write a new rating over a rejected sheet.
  const partial=await d.ev(()=>{
    travelToZone('outerCourtyard',undefined,true)
    state.profile.skills.firstAid=30
    state.profile.tags=[]
    state.story.returnGauge=true
    state.story.chemDilemma='smuggled'
    state.bag.autoDocMeds=1
    runZoneAction('outerCourtyard','followersMedic')
    const deliver=Array.from(pane.querySelectorAll('.choices button')).find(b=>b.textContent.includes('Auto-Doc Medpack'))
    if(!deliver)return false
    const hidden=!/let me put the dressings/i.test(pane.innerText)
    deliver.click()
    return hidden&&state.story.chemDilemma==='delivered'&&!state.bag.autoDocMeds&&!state.profile.tags.length&&state.profile.skills.firstAid===30
  })
  assert(partial)
  pass('Partial tag list keeps the clinic open without awarding a lesson')
  const wanted=process.env.GATE_ONLY?.split(',')
  const cases=standalone().filter(r=>!wanted||wanted.includes(r.id)).map(sample).sort((a,b)=>a.zone.localeCompare(b.zone))
  const failed=[],seen=[]
  let prev=''
  for(const x of cases){
    const result=await d.ev(({initial,x})=>{
      hide()
      const {profile,story}=JSON.parse(initial)
      const attr={...profile,...x.values,traits:x.traits,skills:{...profile.skills,...x.skills}}
      if('unarmed' in x.skills)attr.unarmed=x.skills.unarmed
      Object.assign(state,{profile:attr,story:{...story,...x.s},bag:x.bag,caps:x.caps,foeXP:x.foeXP,clockMin:x.clock,traits:x.traits,
        xpEarned:0,npcCombat:x.npcCombat||{},hands:[null,null],reserved:[0,0],armor:x.armor||null,companion:x.companion,baseStrength:attr.strength,annexStock:null})
      // The shared fixture describes story sites. A connected M01 save
      // indexes Vance, Red and Tessa on the Courtyard instead. Resolve
      // after the story edition is known, just like the live death check.
      for(const [old,actor] of Object.entries(state.npcCombat)){
        const key=npcKey(actor.zoneId,actor.id)
        if(old===key)continue
        if(state.npcCombat[key])throw Error('Duplicate fixture actor '+key)
        delete state.npcCombat[old]
        state.npcCombat[key]={...actor,key,zoneId:key.split(':')[0]}
      }
      if(x.maxHP)state.maxHP=x.maxHP
      if(x.hp)state.hp=x.hp
      if(ACTIVE_ZONE_ID!==x.zone)travelToZone(x.zone,undefined,true)
      const zone=SERVANTS_ZONES[x.zone],who=x.who
      const src=zone.zoneActors?.find(a=>a.id===who)||zone.zoneProps?.[who]
      if(src&&(src.hiddenWhen?.()||src.showWhen&&!src.showWhen()))return 'Not on map '+who
      const btns=()=>[...pane.querySelectorAll('.choices button')]
      const label=b=>b.querySelector('span:last-child').textContent.trim()
      if(who==='annexNoise'){
        state.story.vanceConfrontedLoud=false
        travelToZone('processingAnnex',undefined,true)
        crossDoor(false)
      }else if(who==='loadedDice'){
        state.story.redCaught=false
        runZoneAction(x.zone,'redGambler')
        btns().find(b=>label(b).includes('those bone dice'))?.click()
      }else if(x.zone==='processingGate'){
        if(who==='keeper')talk()
        else if(who==='walker21')talkWalker21()
        else if(who==='stormGrate')inspectPump()
        else if(who==='dose')collect20()
        else shiftTalk(who)
      }else if(x.zone==='processingAnnex'){
        houseAction(who==='sump'?'pump':'console')
        if(who==='dispatch')btns().find(b=>label(b).startsWith('File the completed'))?.click()
      }else runZoneAction(x.zone,({rinse:'courtyardAutoDoc',drawerFelt:'patronRegistry'})[who]||who)
      // Report the actual deed before asking about it again. Both contacts
      // play their normal one-time hand-in before reopening their dialogue.
      if(['newLintel','kneeDeep','lampTrial'].includes(x.id)){
        const bell=x.id==='lampTrial'
        const report=btns().find(b=>(bell?/Be ready for the signal/:/inspect the Gecko conduit/).test(label(b)))
        if(!report)return 'Missing first hand-in'
        report.click()
        if(!(bell?state.story.bellRelayReported:state.story.conduitReported))return 'No credit'
        if(bell)talkWalker21()
        else shiftTalk(who)
      }
      for(let page=0;page<6;page++){
        const b=btns().find(b=>label(b)===x.label)
        if(b&&b.clientHeight&&modal.open){
          const skillFirst=x.lesson&&CharacterStats.open(state).skills.find(s=>s.id===x.lesson.skill).value
          const points=state.profile.skillPoints
          b.click()
          const outcome=state.story.districtLife?.acts[x.id]
          if(!outcome)return 'Not consumed '+x.id
          if(x.lesson){
            const {skill,limit}=x.lesson
            const result=pane.innerText
            hide()
            if(skillFirst!==limit-4||!result.includes(limit+'%)')&&!result.includes(limit+'%.)'))return 'No lesson '+result.slice(-150)+' from '+skillFirst
            if(!saveSlot21(2)||!loadSlot21(2))return 'Save error '+skill
            if(state.clockMin!==x.clock+x.minutes||state.caps!==x.caps-x.cost)return 'Payment '+skill
            if(state.profile.skillPoints!==points||!state.story.districtLife.acts[x.id]||
              CharacterStats.open(state).skills.find(s=>s.id===skill).value!==limit||
              (skill==='unarmed'&&state.profile.unarmed!==limit))return 'Missing skill on load '+skill
          }
          if(x.lead){
            hide();openPipBoy21('status')
            const names=[...pane.querySelectorAll('.pip21-quest strong')].map(b=>b.textContent.slice(2))
            if(names.filter(k=>k===x.lead).length!==1)return 'Missing or duplicate journal '+x.lead
          }
          return outcome
        }
        const opener=btns().find(b=>/^(“Can we talk about something else|“More\?|“Something else\.|Inspect the readouts|Feel along the back|Examine other ways of seating the collar)/.test(label(b)))
        if(!opener)break
        opener.click()
      }
      const skills=Object.keys(x.skills).map(k=>k+'='+skillVal16(k))
      return skills.join(' ')+' '+btns().map(label).join(' / ').slice(0,215)
    },{initial,x})
    if(typeof result==='string'){
      failed.push([x.id,x.who,result])
      console.log('MISSING',x.id,x.who,result)
    }else {
      seen.push([x.id,result])
      if(prev!==x.zone)await d.frames()
      if(x.id==='schoolSlates'||['oldCrush','lug','dryGully','gauge','breadHand','leaseWeight','wheelBars','liftPalm','cutRivet','dryBrand','oldCollar','polish'].includes(x.id))await n.show('trade-'+x.id)
    }
    prev=x.zone
  }
  require('node:fs').writeFileSync(ctx.file('dispatch.json'),JSON.stringify({seen,failed},null,2))
  assert.equal(failed.length,0)
  pass('Visible conditional actions and their handlers',{seen:seen.length,failedRolls:seen.filter(p=>p[1]<0).length})
},entry)
