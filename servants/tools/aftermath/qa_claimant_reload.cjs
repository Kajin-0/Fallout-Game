'use strict'
// Inventory fixture only. Trigger reloads through the campaign keyboard.
const {boot}=require('../../mapper/checks.cjs')
const {district}=require('../../mapper/district_driver.cjs')
boot(async({p,assert,pass})=>{
  const d=await district(p)
  await d.pick(/^Modify/)
  await d.f.locator('[data-ccsex=female]').click()
  await d.f.locator('[data-ed-verb="Done"]').click()
  await d.still()
  await d.ev(()=>{
    window.reloadViews=[]
    const show=castMotion.hero
    castMotion.hero=function(){
      const frame=show(...arguments)
      if(state.combat.action?.kind==='reload')
        reloadViews.push([castMotion.current(),frame?.pose,frame?.key])
      return frame
    }
  })
  for(const [item,gear] of [['smg10','leather'],['pistol','metal'],['huntingRifle','jacket'],
    ['vindicatorMinigun','combat'],['rocketLauncher',null]]){
    const spec=await d.ev(async([id,armor])=>{
      initCombat()
      if(armor)state.bag[armor]=1
      wear(state,armor)
      state.bag[id]=1
      state.active=0
      if(!equip(state,id))throw Error('Equip '+id)
      const w=goods[id].weapon,ammo=w.ammo[0]
      for(const a of w.ammo)state.bag[a]=0
      Object.assign(weaponState(id),{rounds:0,ammoType:ammo,gunMode:0})
      await mapperBanks.ensure(state,[],false,true)
      await actorTakes.prepare(playerSkin(),id)
      await castMotion.beginClaimant()
      window.reloadViews.length=0
      startCombat()
      renderSlot()
      return {ammo,n:w.capacity,family:castMotion.family(id),ap:state.combat.ap}
    },[item,gear])
    const read=()=>d.ev(([id,a])=>[state.combat.ap,weaponState(id).rounds,state.bag[a],
      handAction(state),state.armor,state.profile.sex,castMotion.current()],[item,spec.ammo])
    const empty=await read()
    assert.deepEqual(empty,[spec.ap,0,0,item,gear,'female','VaultFemale'])
    await d.key('r')
    await d.frames(4)
    assert.deepEqual(await read(),empty)
    await d.ev(({ammo,n})=>{state.bag[ammo]=n+2},spec)
    await d.key('r')
    await d.wait(()=>window.reloadViews.length&&!state.combat.action)
    const loaded=await read()
    assert.deepEqual(loaded,[spec.ap-2,spec.n,2,...empty.slice(3)])
    await d.key('r')
    await d.frames(4)
    assert.deepEqual(await read(),loaded)
    const views=await d.ev(()=>reloadViews)
    assert(views.every(([body,pose])=>body==='VaultFemale'&&pose.startsWith(spec.family+'/')))
    if(item==='smg10'){
      assert(views.every(([,pose])=>pose==='smg10/Idle'))
      assert(new Set(views.map(v=>v[2])).size>1,'Magazine inspection should advance')
    }
    pass(item+' empty, single paid reload and full magazine',Array.from(new Set(views.map(v=>v[1]))))
  }
},'frontier.html?m01=1')
