'use strict';
// Fixtures for late and mutually exclusive conversations only. These tests
// never form a playthrough, and are separate from the clean intake driver.
const {life,window}=require('./life_fixture.cjs')
const rows=[...life.rows.values()].filter(r=>r.thread&&r.onlyLow)
const gate=['keeper','clerk','cook','fitter','walker21']
function place(id){
  if(window.SERVANTS_TENANTS.zoneActors.some(a=>a.id===id))return 'stacksTenements'
  if(gate.includes(id))return 'processingGate'
  const zone=Object.values(window.SERVANTS_ZONES).find(z=>z.zoneActors?.some(a=>a.id===id))
  if(!zone)throw Error('No actor '+id)
  return Object.keys(window.SERVANTS_ZONES).find(k=>window.SERVANTS_ZONES[k]===zone)
}
function cases(){
  return rows.filter(r=>!rows.some(n=>n.from===r.id)).map(r=>{
    const {id,who}=r,zone=place(who)
    const steps=[]
    for(let n=r;n;n=life.rows.get(n.from))steps.unshift([n.id,n.ask])
    const s={},bag={},acts={}
    if(id==='walkBack')s.returnGauge=true
    if(who==='fitter'||who==='tomaStacks'||who==='barracksServant'){
      Object.assign(s,{metToma:true,tomaSaved:true,tomaSpokeStacks:true})
    }
    if(who==='caravanMira'){s.metBram=true;acts.drinkPrice=1}
    if(who==='vexStacks')acts.hideEyes=1
    if(id==='warmLeg'||id==='shirtPocket')acts.pillow=1
    if(id==='soupList')bag.connarLedger=1
    if(id==='measurePaper'){s.patronCharterFound=true;acts.felt=1;bag.patronCharter=1}
    if(id==='lettersLift'){s.patronCharterFound=true;bag.patronCharter=1}
    if(who==='permitClerk')s.metLin=true
    if(who==='tunnelRunner')s.conduitOpened=true
    if(id==='freeBear')s.joraFreed=true
    return {id,who,zone,s,bag,acts,steps}
  })
}
module.exports={cases,rows}
