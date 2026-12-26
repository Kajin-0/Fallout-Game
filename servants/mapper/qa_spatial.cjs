'use strict'
// Live engine test field. Only this test controls a hit roll, never the geometry,
// chance to hit, projectile commitment, AP, recovery, or impact code.
const {boot}=require('./checks.cjs')
boot(async({p,pass,snap,engine,assert})=>{
  const loaded=()=>p.locator('#loading').waitFor({state:'hidden'})
  await loaded()
  await p.evaluate(async()=>{
    const W=await import('./world.mjs'),reg=W.prototypes(await(await fetch('kit/catalog.json')).json())
    const d={...W.blank(reg,1672,960),title:'Ballistics range',spatial:1,spawn:[9,18],actors:[]}
    for(const [i,proto] of ['tin','link-u','frame','pane-u','oil'].entries()){
      const x=327+252*i,y=544,id='bay-'+i
      const e=W.describe({x,y,id,proto},reg)
      const o={id,proto,x:x-e.dx/2,y:y-e.dy/2}
      if(i===2)o.door={open:false}
      if(i===4){o.foot=[33,15];o.channels={shot:false,sight:false,cover:.24}}
      d.objects.push(o)
      d.actors.push({id:'test-'+i,name:'Sentry '+(i+1),x,y:384,hp:39,skin:'Peasant',dir:2,weapon:'pistol'})
    }
    localStorage.setItem('servants.mapper.v1.draft',W.encode(d,reg))
  })
  await p.reload();await loaded()
  const play=async()=>{
    await p.keyboard.press('F5')
    const f=await engine()
    await f.evaluate(()=>{
      window.range=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper
      window.watch=i=>getNpcCombatant('test-'+i)
      window.place=(x,y)=>{const c=range.scene.at({x,y});Object.assign(player,{cell:c,x:c.x,y:c.y})}
      window.arm=()=>{
        state.bag.pistol=1;equip(state,'pistol',0);state.active=0;weaponState('pistol').rounds=10
        renderSlot();setYardMode16('attack',true);renderScene16(.1)
      }
    })
    return f
  }
  let f=await play()
  const diag=await f.evaluate(()=>[0,1,2,3,4].map(i=>{
    const b=watch(i),a={x:b.x,y:736}
    return {hp:b.hp,blocked:['move','sight','shot','damage','interact'].map(k=>!!traceChannel(a,b,k)),
      penalty:coverAC2274(a,b),back:!!traceWall(b,a),route:range.path(range.scene.at(a),b.cell).length}
  }))

  for(const [i,d] of diag.entries()){
    assert.equal(d.hp,39)
    assert.equal(d.route,0,'cannot occupy a living actor')
    assert.deepEqual(d.blocked,[true,[0,2].includes(i),[0,2].includes(i),[0,2,3].includes(i),true])
    assert.equal(d.back,d.blocked[2])
    assert.equal(d.penalty,[0,7,0,19,14][i])
  }
  pass('Solid, mesh, shut door, glazing and partial cover on the live grid',diag)
  const toggle=async value=>{
    await f.locator('[data-zone-prop=part-bay-2]').click()
    await f.waitForFunction(open=>range.scene.ids.get('bay-2').o.door.open===open&&!player.moving,value)
    assert.equal(await f.evaluate(()=>!!traceWall({x:831,y:736},watch(2))),!value)
  }
  await snap('closed')
  await p.keyboard.press('F7');await snap('costs')
  for(let i=0;i<8;i++)await p.keyboard.press('F7')
  assert.equal(await f.evaluate(()=>range.display),'')
  await toggle(true)
  const steps=await f.evaluate(()=>{
    const at=y=>range.scene.at({x:831,y})
    const r=range.path(at(736),at(480))
    navigate(at(480))
    return r.map(({x,y})=>[x,y])
  })
  assert(steps.some(([x,y])=>Math.abs(x-831)<62&&y===544))
  await f.waitForFunction(()=>!player.moving&&player.y===480)
  await snap('crossing')
  await toggle(false)
  await toggle(true)
  await f.evaluate(()=>navigate(range.scene.at({x:831,y:736})))
  await f.waitForFunction(()=>!player.moving&&player.y===736)
  await toggle(false)
  pass('Pointer opens and closes from each side, real path crosses and re-closes',steps)
  for(const [n,i] of [0,1,2,3,4,5].entries()){
    if(n){
      await p.keyboard.press('F5')
      await p.locator('iframe').waitFor({state:'detached'})
      f=await play()
    }
    const res=await f.evaluate(i=>{
      const target=watch(i===5?2:i)
      if(i===5){range.changeDoor('bay-2',true,[]);rebuildZoneGrid(ACTIVE_ZONE_ID);refreshZoneMarkers()}
      place(target.x,736);arm()
      const chance=aimChance('torso',target),hp=target.hp
      attackTarget(false,target)
      const act=state.combat.action
      if(!act)throw Error(state.history.slice(-2).join(' / '))
      act.pending={hit:true,critical:false,damage:6}
      for(let j=0;!act.contact&&j<50;j++){now+=.04;advance(.04);battleTick(.04)}
      renderScene16(.1)
      return {chance,changed:hp-target.hp,blocked:!!act.result?.blocked,
        penalty:coverAC2274(player,target),spent:Rules.maxAP-state.combat.ap,cost:act.mode.ap,ammo:state.rounds,contact:act.contact}
    },i)
    const stop=i===0||i===2

    assert.equal(res.blocked,stop);assert.equal(res.changed,stop?0:6)
    assert.equal(res.contact,true);assert.equal(res.chance===0,stop)
    assert.equal(res.spent,res.cost);assert.equal(res.ammo,9)
    await snap('shot-'+i)
    pass('Pistol commitment and contact at '+['solid panel','chain link','closed doorway','window','half cover','open doorway'][i],res)
  }
})
