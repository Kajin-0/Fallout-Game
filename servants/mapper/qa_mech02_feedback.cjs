'use strict'
const {native}=require('./mech02_native.cjs')
native(async({p,assert,pass,restart})=>{
  const setup=await p.evaluate(()=>{
    examineTarget16('enemy')
    const untrained=state.history.at(-1)
    state.perks=['awareness']
    state.rads=65
    renderVitals()
    const below=!!document.querySelector('[data-status=radiated]')
    state.rads=66
    crippleLimb2274('leftLeg')
    Object.assign(state.bag,{jet:1,pistol:1,ammoAP:12})
    state.active=0
    equip(state,'pistol',0)
    Object.assign(weaponState(),{rounds:4,ammoType:'ammoAP',gunMode:0})
    useChem2274('jet',()=>0)
    const event=state.events2274.find(e=>e.kind==='withdrawal')
    if(!event)throw Error('No withdrawal scheduled')
    advanceTicks2274(event.due-gameTicks2274(state))
    renderVitals();renderSlot()
    return {untrained,below}
  })
  const read=()=>p.evaluate(()=>{
    const flag=k=>document.querySelector('[data-status='+k+']')?.title
    const result={radiated:flag('radiated'),crippled:flag('crippled'),hooked:flag('addicted'),
      type:document.querySelector('#itemname').textContent,hand:weaponState().ammoType,loaded:weaponState().rounds}
    examineTarget16('enemy')
    result.look=state.history.at(-1)
    openPipBoy21('status')
    result.withdrawal=pane.textContent.match(/Addicted: [^)]*\)/)?.[0]
    hide()
    openInventory()
    result.weight=pane.querySelector('.weight16')?.textContent
    result.calculated='Total Wt '+totalWeight21()+'/'+carryWeight21()
    result.weapon=[...pane.querySelectorAll('.equip16')].map(v=>v.textContent)
    pane.querySelector('.inv-done').click()
    return result
  })
  await p.waitForFunction(()=>!gate18&&!pack18)
  const first=await read()
  console.log('First',setup,first)
  p=await restart()
  await p.waitForFunction(()=>!gate18&&!pack18)
  const restored=await read()
  console.log('Restored',restored)
  assert.deepEqual(restored,first)
  assert(!setup.below&&!setup.untrained.includes('HP'))
  assert.match(first.radiated,/66 rem/)
  assert.match(first.crippled,/Left Leg/)
  assert.match(first.hooked,/Jet/)
  assert.match(first.look,/HP \d+\/\d+ · AC \d+/)
  assert.match(first.withdrawal,/Jet \(withdrawal/)
  assert.equal(first.weight,first.calculated)
  assert(first.weapon.some(s=>/AP/.test(s)&&s.includes('4/')))
  assert.deepEqual([first.hand,first.type,first.loaded],['ammoAP','10mm AP',4])
  pass('Awareness, warning boundary, injury, withdrawal, ammunition and weight survive cold load')
  await p.waitForFunction(()=>!modal.open&&!gate18&&!pack18)
  const combat=await p.evaluate(()=>{
    const c=state.combat,t=c.foe
    const cell=player.cell.near.find(v=>freeGround(v,player)&&!window.traceChannel(player,v,'shot'))
    Object.assign(t,{cell,x:cell.x,y:cell.y,hp:36,engaged:true,apMax:2})
    state.profile.skills.smallGuns=90
    startCombat(false,t)
    setYardMode16('attack',true)
    function hover(ap){
      c.ap=ap
      updateCursorVisual16({clientX:450,clientY:320,target:field},{id:'enemy'})
      const out=reticle.lastElementChild
      return [out.textContent,out.dataset.blocked,hoverAP16]
    }
    const cost=currentMode(handAction(state),t).ap
    const short=hover(cost-1)
    attackTarget(false,t)
    const rejected=[c.ap,weaponState().rounds,!!c.action]
    const ready=hover(cost+2),pct=aimChance('body',t),status=targetStatus(t)
    const random=Math.random
    try{Math.random=()=>.5;attackTarget(false,t)}finally{Math.random=random}
    return {cost,short,rejected,ready,pct,status,ap:c.ap,kind:c.action?.kind,
      committed:Rules.chance(c.action.mode,c.action.part,state.profile,t),
      attack:c.action?.pending,mode:c.action?.mode?.ap}
  })
  console.log('Commit',combat)
  const {cost,pct}=combat
  assert.deepEqual(combat.short,['X','1',cost])
  assert.deepEqual(combat.rejected,[cost-1,4,false])
  assert.deepEqual(combat.ready,[pct+'%','0',cost])
  assert(combat.status.includes(pct+'%')&&combat.status.includes(cost+' AP'))
  assert.equal(combat.ap,2)
  assert.equal(combat.kind,'pistol')
  assert.equal(combat.mode,cost)
  assert.equal(combat.committed,pct)
  assert(combat.attack)
  await p.waitForFunction(()=>canManage()&&!state.combat.action,null,{timeout:45000})
  const turn=await p.evaluate(()=>{
    const c=state.combat,ap=c.ap,ac=state.ac
    endTurn()
    return {ap,ac,spent:c.ap,guard:c.guard,shown:Number(document.querySelector('#ac').textContent)}
  })
  console.log('Turn',turn)
  assert.deepEqual([turn.spent,turn.guard,turn.shown],[0,turn.ap,turn.ac+turn.ap])
  await p.waitForFunction(()=>canManage()&&inBattle()&&!state.combat.action,null,{timeout:45000})
  const end=await p.evaluate(()=>{
    const c=state.combat
    c.foe.hp=0;c.foe.engaged=false
    setYardMode16('attack',true)
    endCombat()
    return [inBattle(),yardMode16,field.classList.contains('attack-mode'),c.guard,hoverAP16]
  })
  assert.deepEqual(end,[false,'move',false,0,0])
  pass('Short AP, chance, paid attack, armor class, turn and exit',end)
})
