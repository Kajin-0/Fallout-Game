'use strict'
// Identical controls in a territorial encounter and a deliberate fight.
// A seed selects a normal series of rolls, never forces a hit or death.
const {boot}=require('./checks.cjs'),{controls,playerDice}=require('./field_driver.cjs')
boot(async({p,engine,snap,pass,assert})=>{
  const io=await controls(p,engine,snap)
  const {f,wait,frames,read,room,click,use,exit,press,idle,pick,shot,quick}=io
  const seed=process.argv[3]==='guard'?227403:227419
  const rat=process.argv[3]==='rat',toll=process.argv[3]==='toll'
  const id=rat?'dw-drain':toll?'dw-tithe':'dw-wheel'
  const info=()=>f.evaluate(id=>{
    const t=getNpcCombatant(id),c=state.combat
    return {id,hp:t.hp,dead:t.dead,range:localRange(player,t),watch:t.watch,hostile:t.hostile,xp:t.xpGiven,
      wounded:state.hp,ap:c.ap,round:c.round,mode:yardMode16,cartridges:state.rounds,action:c.action?.kind,
      awake:getLivingHostiles().map(o=>o.id),at:[t.cell?.col,t.cell?.row],active:inBattle(),line:state.history.at(-1)}
  },id)
  try{
    if(!toll){
      await exit('square','square')
      await exit('shaft','under')
      await use('part-split')
      await pick('Count');await pick('who set')
      await idle()
      assert(!(await read()).combat)
      pass('Alternate shaft and central meters are outside aggro')
    }
    if(rat){
      await click('part-boxes')
      await wait(()=>inBattle()||modal.open)
      assert((await read()).combat)
      const v=await info()
      assert(v.range<=2&&v.hostile&&!v.watch)
      assert.deepEqual(v.awake,[id])
    }else if(toll){
      await use(id);await pick('Pay the four');await pick('Draw on him')
    }else{
      await use(id);await pick('Get away')
      await shot('01-warning')
      await pick('Go for')
    }
    await wait(()=>inBattle()&&canManage())
    await press('Home');await frames(3)
    await shot('02-engage')
    await playerDice(f,seed)
    const turns=[]
    let obstruction,flanked=false
    for(let n=0;n<16;n++){
      await wait(()=>canManage()||state.hp<=0)
      const before=await info()
      turns.push(before)
      console.log('turn',JSON.stringify(before))
      if(!before.active)break
      assert(before.wounded>0)
      if(before.ap<5||before.dead){
        await press('Space')
        await frames(3)
        continue
      }
      if(!before.cartridges){
        assert((await read()).bag.ammo>0,'Out of cartridges in the seeded encounter')
        await press('r');await frames(3);continue
      }
      const ray=await io.lane(id)
      if(ray.wall&&!obstruction){
        await shot('behind-steel')
      }else if(ray.step){
        await io.flank(ray.step,id)
        await shot('clear-lane')
        pass('AP paid for an open lane',ray)
        flanked=true
        continue
      }else if(ray.wall){
        await press('Space');await frames(3);continue
      }
      if(before.mode!=='attack'){
        await f.locator('#field').click({button:'right',position:{x:260,y:240}})
        await frames()
      }
      await click(id,false)
      await wait(c=>!!state.combat.action||!inBattle()||state.rounds<c,before.cartridges,3600)
      await frames(3)
      if(before.cartridges===5)await shot('03-shot')
      if(ray.wall&&!obstruction){
        const v=await info()
        assert.equal(v.ap,before.ap-5)
        await wait(()=>state.combat.action?.contact||!state.combat.action)
        const impact=await info()
        assert.equal(impact.hp,before.hp);assert.equal(impact.cartridges,before.cartridges-1)
        obstruction=ray.wall
        pass('Deliberate obstructed shot costs 5 AP, one round and inflicts no harm',ray.wall)
      }
      await wait(()=>!state.combat.action||state.hp<=0)
      await frames()
    }
    const after=await info()
    if(!rat&&!toll)assert(obstruction&&flanked,'Expected a wall and a paid move around it')
    assert(after.dead&&after.xp&&!after.active&&!after.hostile)
    await idle()
    await wait(id=>mapperSession.visit.deaths[id],id)
    const won=await read()
    assert.equal(won.xp,rat?9:toll?8:21)
    await shot('04-aftermath')
    pass('Combat, AP, hostile death and XP',{seed,round:after.round,hp:won.health,xp:won.xp,ammo:won.ammo})
    if(rat){
      await use('part-boxes');await shot('05-guarded');await pick('Close.')
      await exit('lift','works');await exit('lift','under')
    }else if(toll){
      assert.equal(won.jobs.toll.ending,'dead');assert.equal(won.jobs.toll.state,'failed')
      await exit('square','square');await exit('yard','yard')
    }else{
      await use('part-priority');await pick('Town first');await pick('Step away')
      assert.equal((await read()).jobs.taste.ending,'wheel')
      await exit('shaft','square');await exit('shaft','under')
    }
    const returned=await info()
    assert(returned.dead&&returned.xp&&!returned.hostile)
    await quick()
    const end=await read()
    assert.equal(end.xp,won.xp+(rat||toll?0:92))
    pass('Leave and revisit, settled consequence retained, no extra XP',{at:returned.at,dead:end.dead,job:end.jobs})
    await p.reload()
    const restored=await engine()
    const loaded=await restored.evaluate(id=>{
      const t=getNpcCombatant(id)
      return [t.dead,t.xpGiven,t.hostile,state.xpEarned,state.rounds,mapperSession.visit.deaths[id],mapperSession.visit.journal]
    },id)
    assert.deepEqual(loaded,[true,true,false,end.xp,end.ammo,true,end.jobs])
    pass('Reloaded casualty, magazine and settled record',loaded)
  }catch(e){
    console.error('Current',JSON.stringify(await info().catch(()=>null)),JSON.stringify((await read()).last))
    throw e
  }
},'game.html')
