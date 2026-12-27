'use strict'
// Stage the independently tested decisions. Exercise the real v21 save,
// clock, district access, return hooks and interface history on both sides
// of each boundary. Loading is never a shortcut for a required visit.
const {life}=require('../tools/life_fixture.cjs')
const {build}=require('../tools/opportunity_fixture.cjs')
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const fs=require('node:fs')
boot(async ctx=>{
  const {assert,pass}=ctx,n=north(ctx),d=await n.desk()
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  const records=[]
  for(const id of ['wade','triage','yellow','corroborate','dryGully','rentThumb','wrongCradle','shutUp',
    'washDose','wrongCow','billEye','deadSeal','guiltLoad','kinPay','payTongue','glassFraud','nameLoader',
    'informCot','sendBoots','clinicStamp','bedRest','lastPost']){
    const r=life.rows.get(id),key=r.later,e=life.news.get(key)
    assert(e.return&&e.where)
    const t=build(r)
    assert(t.choose(id).success)
    const result=await d.ev(({key,z,story,bag,clock,wait})=>{
      hide()
      Object.assign(state,{clockMin:clock,story,bag,npcCombat:{},history:[]})
      if(z==='vcVault8')story.vault8Access=true
      const away=({vcVault8:'vcDowntown',vcMaintenance:'vcDowntown',vcDowntown:'vcCouncil',vcCouncil:'vcDowntown',
        vcPerimeterRidge:'outerCourtyard',vcSpittoon:'outerCourtyard'})[z]||'processingGate'
      const book=()=>state.story.districtLife
      const done=()=>book().acts[key]
      const check=(ok,why)=>{if(!ok)throw Error(key+' '+why+' '+JSON.stringify(state.history.slice(-2)))}
      check(travelToZone(z,undefined,true),'initial')
      advanceClock21(wait-1)
      check(travelToZone(away)&&travelToZone(z)&&!done(),'too early')
      advanceClock21(1)
      check(!done()&&saveSlot21(3)&&loadSlot21(3)&&!done(),'restore counted as return')
      check(travelToZone(away)&&!done(),'triggered on departure')
      check(travelToZone(z)&&done()===1&&book().due[key]===-1,'missed')
      const receipt=state.history.at(-1)
      const balance=()=>JSON.stringify([state.bag,state.caps,state.story.rep,state.story.karma,state.story.heat,state.xpEarned])
      const before=balance()
      check(saveSlot21(3)&&loadSlot21(3)&&travelToZone(away)&&travelToZone(z),'repeat trip')
      check(done()===1&&book().due[key]===-1&&before===balance(),'double charge')
      check(state.history.filter(s=>s===receipt).length===1,'repeat note')
      return {key,z,wait,receipt}
    },{key,z:e.where,story:t.s,bag:t.p.bag,clock:t.p.clockMin,wait:e.after})
    records.push(result)
    if(['lastPost','bedRest','nameLoader'].includes(id))await n.show('return-'+id)
  }
  fs.writeFileSync(ctx.file('returns.json'),JSON.stringify(records,null,2))
  pass('Letters, debts and reports after waiting and returning in v21',records.map(r=>r.key))
},entry)
