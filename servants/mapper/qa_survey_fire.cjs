'use strict'
// Controlled impact roll in a throwaway profile. Use actual converted
// collision shapes and city combat, independent of an actor's daily post.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')

boot(async ({p,snap,assert,pass,open,launchURL})=>{
  for(const test of ['wall','door','clear']){
    const page=test==='wall'?p:await open()
    if(page!==p)await page.goto(launchURL)
    const d=await district(page)
    await d.pick(/^Take /);await d.still()
    await d.cross(615,874,'outerCourtyard')
    await d.still()
    const report=await d.ev(async test=>{
      const W=await import('/mapper/world.mjs')
      const scene=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene
      if(!scene.map.survey)throw Error('M01 campaign required')
      const target=getNpcCombatant('barracksServant')
      const blocked=test!=='clear'
      function lane(){
        for(const {o,p,solid} of scene.groundObjects){
          if(!p.survey||p.layer!=='walls'||!solid||!!o.door!==(test==='door'))continue
          const adjacent=W.neighbors(scene.map,W.hexAt(scene.map,o))
            .map(v=>scene.byHex.get(v.col+','+v.row)).filter(Boolean)
          for(const a of adjacent)for(const b of adjacent){
            if(a===b||a.near.includes(b))continue
            if(scene.trace(a,b)?.id!==o.id||scene.trace(b,a)?.id!==o.id)continue
            if(blocked)return [a,b,o.id]
            for(const c of a.near)for(const t of c.near)
              if(a!==t&&!a.near.includes(t)&&!scene.trace(a,t)&&!scene.trace(t,a))return [a,t,null]
          }
        }
        throw Error('No eligible firing lane for '+test)
      }
      const [from,to,leaf]=lane()
      state.bag.pistol=1
      equip(state,'pistol',0);state.active=0;weaponState('pistol').rounds=10
      for(const [actor,c] of [[target,to],[player,from]])Object.assign(actor,{x:c.x,y:c.y,cell:c,moved:true})
      syncNpcVisual(target);renderSlot();setYardMode16('attack',true)
      const chance=aimChance('torso',target),hp=target.hp
      const cues=[],play=audio.play.bind(audio)
      audio.play=(key,...args)=>{cues.push(key);return play(key,...args)}
      attackTarget(false,target)
      const a=state.combat.action
      if(!a)throw Error('No attack: '+state.history.slice(-2))
      a.pending={hit:true,critical:true,damage:4}
      for(let i=0;i<90&&!a.contact;i++){now+=.04;advance(.04);battleTick(.04)}
      audio.play=play
      renderScene16(.1)
      return {test,leaf,chance,loss:hp-target.hp,blocked:!!a.result?.blocked,critical:!!a.result?.critical,
        impact:!!a.contact,ammo:state.rounds,ap:state.combat.ap,cost:a.mode.ap,available:effectiveMaxAP2274(),
        through:!!window.traceWall(target,player),cues}
    },test)
    await d.key('Home');await d.frames()
    await snap('survey-'+test,page)
    assert.equal(report.impact,true,JSON.stringify(report))
    assert.equal(report.blocked,test!=='clear')
    assert.equal(report.through,report.blocked)
    assert.equal(report.loss,report.blocked?0:4)
    assert.equal(report.ammo,9)
    assert.equal(report.ap,report.available-report.cost)
    assert.equal(report.cues.filter(k=>k==='pistol18').length,1)
    if(report.blocked){
      assert.equal(report.critical,false)
      assert.equal(report.chance,0)
      assert.equal(report.cues.filter(k=>k==='armorClang').length,1)
    }else assert(report.chance>0)
    pass('Survey ray, preview, AP and impact',report)
    await page.close()
  }
},'frontier.html?m01=1')
