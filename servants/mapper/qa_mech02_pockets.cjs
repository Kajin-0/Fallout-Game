'use strict'
const {native}=require('./mech02_native.cjs')
native(async({p,assert,pass})=>{
  const results=await p.evaluate(()=>{
    const results=[],s=state
    const actor=getNpcCombatant('clerk',ACTIVE_ZONE_ID)
    if(!actor)throw Error('No local speaker')
    const trade=()=>{
      show('Station',actor.name,'First line',[['Next',()=>
        show('Station',actor.name,'Next line',[['Leave',hide]],'','dialogue',null,{focus:actor})
      ]],'','dialogue',null,{focus:actor})
      pane.querySelector('.choices button').click()
      pane.querySelector('.th-barter').click()
      if(!pane.querySelector('#b21-offer'))throw Error('No personal exchange '+pane.innerText.slice(0,100))
    }
    for(const exit of ['talk','done','escape']){
      s.caps=600;s.bag.lighter=0
      Object.assign(actor,{caps:0,loot:{lighter:1,annexCard:1,jacket:1}})
      trade()
      const phantomCash=!!pane.querySelector('[data-mcash]')
      const paper=!!pane.querySelector('[data-madd=annexCard]')
      pane.querySelector('[data-madd=lighter]').click()
      const value=Number(pane.querySelector('.b21-offer-led-m output').textContent.slice(1))
      pane.querySelector('[data-pcash]').click()
      pane.querySelector('#b21-qty-ok').click()
      pane.querySelector('#b21-offer').click()
      if(exit==='escape')leave()
      else pane.querySelector('#b21-'+exit).click()
      const node=modal.open&&pane.querySelector('.th-npc')?.innerText
      const once=s.caps+value===600&&actor.caps===value&&!actor.loot.lighter&&s.bag.lighter===1
      const retained=actor.loot.annexCard===1&&actor.loot.jacket===1
      hide();trade()
      const returned=!!pane.querySelector('[data-madd=lighter]')
      hide()
      results.push({exit,phantomCash,paper,value,node,once,retained,returned})
    }
    let count=0
    show('Station',actor.name,'Leave',[['Leave',()=>{count++;hide()}]],'','dialogue')
    const reply=pane.querySelector('.choices button')
    reply.click();reply.click()
    return {results,count}
  })
  console.log(JSON.stringify(results))
  if(process.argv.includes('--observe'))return
  assert.equal(results.count,1)
  for(const r of results.results){
    assert(!r.phantomCash&&!r.paper&&!r.returned&&r.once&&r.retained)
    assert.equal(r.node,r.exit==='talk'?'Next line':false)
  }
  pass('Personal ledger commits on payment. TALK, DONE, escape, empty purse, papers, no second reply')
})
