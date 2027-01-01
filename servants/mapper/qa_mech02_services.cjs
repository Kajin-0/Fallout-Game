'use strict'
const {native}=require('./mech02_native.cjs')
native(async ({p,restart,assert,pass})=>{
  const result=await p.evaluate(()=>{
    if(!travelToZone('outerCourtyard',undefined,true))throw Error('yard')
    const s=state,flags=s.story
    s.clockMin=510;s.caps=50
    const open=(id='followersMedic')=>{hide();runZoneAction(id==='followersMedic'?'outerCourtyard':'vcSpittoon',id)}
    const option=r=>[...pane.querySelectorAll('.choices button')].find(b=>r.test(b.innerText))
    const check=(r,id)=>{open(id);const seen=!!option(r);hide();return seen}
    const gates={int:[],skill:[],rep:[]}
    for(const n of [3,4,5]){
      s.profile.intelligence=n
      gates.int.push(check(/Trade for medicine/))
    }
    for(const n of [49,50,51]){
      s.profile.skills.gambling=n
      gates.skill.push(check(/Fifty caps/,'redGambler'))
    }
    flags.rep??={}
    for(const n of [-6,-5,-4]){
      flags.rep.followers=n
      gates.rep.push(check(/Trade for medicine/))
    }
    flags.rep.followers=0
    s.hp=s.maxHP-8
    const services={}
    for(const [key,amount,label] of [['care',25,/Pay 25/],['vial',35,/vial of Radscorpion/]]){
      const snapshot=()=>[s.caps,s.hp,s.bag.antidote||0,s.merchants.lin?.bag.antidote,s.merchants.lin?.caps]
      s.caps=amount-1
      const short=!check(label)
      s.caps=amount;open()
      const prior=snapshot()
      if(!option(label))throw Error(key+': '+pane.innerText.slice(-350))
      leave()
      const aborted=JSON.stringify(prior)===JSON.stringify(snapshot())
      open();s.caps=amount-1
      option(label).click()
      const refused=s.caps===amount-1&&s.hp===prior[1]&&(s.bag.antidote||0)===prior[2]
      s.hp=prior[1];s.caps=amount
      open()
      const button=option(label);button.click();button.click()
      const after=snapshot()
      hide()
      services[key]={short,prior,aborted,refused,after}
    }
    s.profile.intelligence=3;s.caps=50
    takeDose2274('mentats',s,s,()=>.99)
    const before=check(/Trade for medicine/)
    advanceTicks2274(1440*600)
    const after=check(/Trade for medicine/)
    return {gates,services,before,after,health:s.maxHP,seen:!!s.story.metToma}
  })
  console.log(JSON.stringify(result))
  p=await restart()
  const settled=await p.evaluate(()=>{
    runZoneAction('outerCourtyard','followersMedic')
    const stock=state.merchants.lin
    return [state.caps,state.hp,state.bag.antidote,stock.bag.antidote,stock.caps,/Trade for medicine/.test(pane.innerText)]
  })
  console.log('restored',settled)
  if(process.argv.includes('--observe'))return
  for(const gate of Object.values(result.gates))assert.deepEqual(gate,[false,true,true])
  assert(result.before&&!result.after&&!result.seen)
  const {care,vial}=result.services
  for(const row of [care,vial])assert(row.short&&row.aborted&&row.refused)
  assert.deepEqual(care.after,[0,result.health,care.prior[2],care.prior[3],care.prior[4]])
  assert.deepEqual(vial.after,[0,result.health,vial.prior[2]+1,vial.prior[3]-1,vial.prior[4]+35])
  assert.deepEqual(settled,[50,...vial.after.slice(1),false])
  pass('INT, Gambling, reputation, expired Mentats and revisit without prior knowledge')
  pass('Care and finite sale, refused/aborted/exact, duplicate activation and cold restore')
})
