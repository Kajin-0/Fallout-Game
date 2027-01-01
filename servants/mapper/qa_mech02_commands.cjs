'use strict'
const {native}=require('./mech02_native.cjs')
const observe=process.argv.includes('--observe')
native(async({p,assert,pass})=>{
  const a=await p.evaluate(()=>{
    const key='companion:scout'
    const cell=player.cell.near.find(c=>freeGround(c,null)&&!traceChannel(c,player,'interact'))
    const far=activeGrid().find(c=>localRange(c,player)>12&&freeGround(c,null))
    const recruit=(c,extra={})=>({id:'scout',name:'Scout',skin:'Jacket',hp:21,maxHP:26,ac:7,
      dt:0,dr:0,zoneId:ACTIVE_ZONE_ID,cell:c,x:c.x,y:c.y,dir:0,bag:{shot:1},weapon:null,...extra})
    const menu=(id,meta)=>{
      openYardMenu16(id,340,301,meta)
      return [...yardMenuEl16.querySelectorAll('button')].map(b=>b.title)
    }
    const rows={}
    for(const [name,where,extra] of [
      ['normal',cell,{}],['dead',cell,{dead:true,hp:0}],['down',cell,{downed:true}],
      ['ko',cell,{ko:2}],['hostile',cell,{hostile:true}],['otherZone',cell,{zoneId:'processingAnnex'}],
      ['far',far,{}]]){
      if(!where)throw Error('Missing '+name+' control')
      const t=state.companion=recruit(where,extra)
      const choices=menu(key)
      closeYardMenu16()
      let look=''
      try{examineTarget16(key);look=state.history.at(-1)}catch(e){look=String(e)}
      const pushed=pushActor2274(t)
      rows[name]={choices,look,pushed,moved:t.cell!==where}
    }
    state.companion=recruit(cell)
    for(const id of ['hatch','cache','keeper']){
      rows[id]=menu(id)
      closeYardMenu16()
    }
    const f=state.combat.foe,old=f.hp
    f.hp=0
    rows.corpse=menu('enemy')
    closeYardMenu16();f.hp=old
    syncCompanionMarker2274()
    return rows
  })
  console.log('Target controls',JSON.stringify(a))
  const pick=label=>p.locator('#yardMenu16 button[aria-label="'+label+'"]').click()
  const open=id=>p.evaluate(id=>openYardMenu16(id,354,283),id)
  const costs=()=>p.evaluate(()=>[state.caps,state.combat.ap,state.clockMin,state.clockTick,state.xpEarned,
    player.cell.col,player.cell.row,JSON.stringify(state.bag)])
  const key=k=>p.keyboard.press(k),base=await costs()
  for(const mode of ['look','cancel','item','skill']){
    await open('cache')
    await p.locator('#yardMenu16 [data-icon="'+mode+'"]').first().click()
    if(mode==='item'||mode==='skill'){
      assert(await p.evaluate(()=>modal.open))
      await key('Escape');await p.waitForFunction(()=>!modal.open)
    }
    assert.deepEqual(await costs(),base)
  }
  await key('2')
  assert.equal(await p.evaluate(()=>selectedSkill()),'lockpick')
  await key('Escape');assert(!await p.evaluate(()=>selectedSkill()))
  await key('s');await p.locator('[data-skill="science"]').click()
  assert.equal(await p.evaluate(()=>selectedSkill()),'science')
  // Blank ground in command mode cannot spend AP or start movement.
  const empty=await p.evaluate(()=>{
    const b=field.getBoundingClientRect()
    for(const c of activeGrid()){
      if(!freeGround(c,null)||localRange(c,player)<2||localRange(c,player)>5)continue
      const x=Math.round(b.x+offsetX+sceneScale*c.x),y=Math.round(b.y+offsetY+sceneScale*c.y)
      const target=document.elementFromPoint(x,y)
      if(!field.contains(target)||target.closest('button')||y>b.bottom-90)continue
      const hit=locate({clientX:x,clientY:y,target})
      if(hit.cell&&!hit.id)return [x,y]
    }
    throw Error('No free input cell')
  })
  await p.mouse.click(...empty)
  assert(await p.evaluate(()=>!selectedSkill()&&!player.moving&&!route.length))
  assert.deepEqual(await costs(),base)
  await open('companion:scout');await pick('Cancel')
  assert.deepEqual(await costs(),base)
  if(!observe){
    await p.evaluate(()=>{
      Object.assign(state.companion,{hp:0,dead:true})
      openYardMenu16('companion:scout',354,283)
    })
    await pick('Loot')
    await p.waitForFunction(()=>modal.open&&modal.classList.contains('loot22'))
    assert(await p.evaluate(()=>pane.textContent.includes('Scout')||pane.querySelector('[data-loot="shot"]')!=null))
    await key('Escape')
    await p.waitForFunction(()=>!modal.open)
  }
  const dog=await p.evaluate(()=>{
    state.companion=null
    travelToZone('outerCourtyard',undefined,true)
    const t=yardDog.here()
    if(!t)return null
    openYardMenu16('zactor:yardDog',412,300)
    const acts=[...yardMenuEl16.querySelectorAll('button')].map(b=>b.title)
    yardMenuEl16.querySelector('[data-icon="look"]').click()
    return {name:t.name,acts,line:state.history.at(-1)}
  })
  console.log('Dog',dog)
  assert(dog&&dog.acts.includes('Approach')&&!dog.acts.includes('Steal'))
  assert(a.hatch.includes('Open')&&a.cache.includes('Open')&&a.keeper.includes('Talk')&&a.corpse.includes('Loot'))
  if(!observe){
    assert.match(a.normal.look,/Scout/)
    assert(a.normal.moved&&a.normal.pushed)
    assert(a.normal.choices.includes('Trade Gear')&&!a.normal.choices.includes('Use'))
    assert(a.dead.choices.includes('Loot'))
    for(const n of ['down','ko','hostile','otherZone','far','dead']){
      assert(!a[n].choices.includes('Push')&&!a[n].pushed&&!a[n].moved,n)
    }
  }
  pass('Look, Approach, Talk, Use, Push, Skilldex, Loot, item targeting and cancel. No change on empty ground or abort')
})
