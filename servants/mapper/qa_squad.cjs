'use strict'
// Arrange controlled firing lines on the real patrol and flour maps.
// Keep initiative, targeting, AP, obstruction tests and the frame clock live.
const {boot}=require('./checks.cjs')
const {studio,entry}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx
  const {site}=await studio(ctx)
  let io
  async function line(card,friend,rounds){
    io=await site('trail-'+card,'city')
    const result=await io.f.evaluate(({friend,rounds})=>{
      Math.random=()=>.55 // Avoid accidental critical drops in this line-of-fire fixture.
      const s=mapperSession,m=s.zone.mapper,grid=m.scene
      const list=getZoneHumanCombatants(),a=list[0],b=list[1]
      const slot=grid.cells.find(c=>{
        if(c.col<4||c.row<8||c.row>18)return false
        const last=grid.byHex.get([c.col+7,c.row].join(','))
        return last&&!m.trace(c,last,'shot')&&!m.trace(c,last,'sight')&&
          [1,2,3,4,5,6].every(n=>grid.byHex.has([c.col+n,c.row].join(',')))&&
          last.near.some(p=>Math.abs(p.y-c.y)>24&&!m.trace(p,c,'shot'))
      })
      const at=d=>grid.byHex.get([slot.col+d,slot.row].join(','))
      window.arrange=(t,d)=>{
        const cell=at(d)
        Object.assign(t,{x:cell.x,y:cell.y,cell,moved:true,dir:d?4:1})
        if(t.isNpc)syncNpcVisual(t)
        return t
      }
      arrange(player,0)
      state.maxHP=state.hp=80
      if(friend){
        s.api.join(b)
        const cp=arrange(state.companion,4)
        cp.tactic='aggressive'
        cp.maxHP=cp.hp=65
      }else{
        arrange(b,4);b.watch=false;b.hostile=true
      }
      arrange(a,7)
      Object.assign(a,{rounds,perception:10,watch:false,hostile:true,apMax:friend?10:8})
      const log=window.fireLog={calls:[],actors:{},shots:[],hazard:false,cp:friend}
      const original=nextAction,draw=castFrame
      nextAction=function(kind,span,o){
        const t=o?.attacker
        if(t){
          if(kind==='npcShoot'){
            log.shots.push([t.id,t.rounds])
            if(m.trace(t,player,'shot')||s.tactics.unsafe(t,player))log.hazard=true
          }
          log.calls.push([t.id,kind,state.combat.enemyAP])
        }
        return original(kind,span,o)
      }
      castFrame=function(g,skin,r,k,x,y,...etc){
        if(typeof k==='string'&&k.includes('/')){
          const frames=(log.actors[skin]??={})
          frames[k]=(frames[k]||0)+1
        }
        return draw(g,skin,r,k,x,y,...etc)
      }
      const ally=friend?state.companion:b
      const screened=!!s.tactics.unsafe(a,player)
      startCombat(false,a);frameDuel()
      return {screened,ally:ally.id,shooter:a.id,start:[slot.col,slot.row]}
    },{friend,rounds})
    await io.press('Home');await io.frames(3)
    return result
  }
  const turns=[]
  async function turn(){
    // Sample only while handing the turn to the AI. Loading a site, framing
    // the scene and capturing screenshots happen outside this window.
    const index=await io.f.evaluate(()=>{
      const intervals=[]
      let start=performance.now(),raf
      function sample(){
        const now=performance.now()
        intervals.push(Math.round((now-start)*100)/100)
        start=now
        raf=requestAnimationFrame(sample)
      }
      raf=requestAnimationFrame(sample)
      window.takeIntervals=()=>{cancelAnimationFrame(raf);return intervals}
      return state.combat.round
    })
    await io.press('Space')
    await io.wait(n=>state.combat.round===n+1&&canManage(),index,19000)
    turns.push(await io.f.evaluate(()=>takeIntervals()))
    return io.f.evaluate(()=>{
      const cp=state.companion
      return {traces:fireLog,meter:mapperSession.tactics.summary(),ap:state.combat.ap,guard:state.combat.guard,
        people:getZoneHumanCombatants().map(t=>[t.id,t.rounds,t.weapon,t.loot]),
        companion:cp&&companionInventorySummary2274(cp)}
    })
  }
  try{
    const setup=await line('inspection',false,2)
    assert(setup.screened)
    await io.shot('01-in-line')
    const first=await turn()
    const log=first.traces
    assert(!log.hazard)
    assert(first.meter.screen&&first.meter.flank)
    assert.equal(log.calls[0][0],setup.shooter)
    assert.equal(log.calls[0][1],'npcMove')
    assert(log.shots.some(a=>a[0]===setup.shooter))
    assert(Object.keys(log.actors.Combat||{}).some(k=>k.startsWith('pistol/High')))
    assert(first.ap>0&&first.guard===0)
    await io.shot('02-open-fire')
    pass('Two patrol members, live AP, flank before shooting, no shot through partner',log.calls)
    const duel=await line('inspection',true,1)
    const answer=await turn()
    const man=answer.people.find(([id])=>id===duel.shooter)
    console.log('last round',answer.traces.calls,man)
    assert.equal(man[1],0)
    assert.equal(answer.meter.fired,1)
    assert.equal(answer.meter.spentGun,1)
    assert.equal(man[2],null)
    assert(answer.companion.ammoLoaded<12)
    for(const skin of ['Combat','Leather'])assert(Object.keys(answer.traces.actors[skin]||{}).some(k=>k.startsWith('pistol/High:')),skin)
    await io.shot('03-empty')
    pass('One loaded round spent on the closer companion, no second magazine',answer.people)
    const spray=await line('inspection',true,6)
    const risk=await io.f.evaluate(async id=>{
      const t=getNpcCombatant(id)
      state.bag.smg10=1
      await mapperBanks.ensure(state,mapperSession.map.actors,false,true)
      equip(state,'smg10',0)
      Object.assign(weaponState('smg10'),{rounds:16,ammoType:'ammo',gunMode:3})
      state.active=0
      // Force misses at the far end to exercise the stray cone in front.
      t.ac=112
      state.companion.dt=0;state.companion.dr=0
      Math.random=()=>.31
      const warn=targetStatus(t),a=state.combat.ap,cost=currentMode('smg10',t).ap
      attackTarget(false,t)
      return [warn,a,cost]
    },spray.shooter)
    console.log('sight',risk)
    assert.match(risk[0],/Crossfire/)
    await io.wait(()=>mapperSession.tactics.summary().pressed===1,null,5000)
    const harm=await io.f.evaluate(()=>[state.companion.hp,weaponState('smg10').rounds,state.combat.ap])
    assert(harm[0]<65&&harm[1]<16&&harm[2]===risk[1]-risk[2])
    await io.shot('04-crossfire')
    pass('Actual burst costs AP, misses, warns and clips ally in front, armed target under fire',{risk,harm})
    const run=await line('inspection',true,6)
    const escape=await io.f.evaluate(id=>{
      const t=getNpcCombatant(id),z=mapperSession.zone.mapper
      if(endCombat()||!inBattle())throw Error('Engaged at seven')
      const path=groundPaths(player,state.combat.ap,(p,n)=>localRange(p,t)-n*.01)
      let n=path.findIndex(p=>localRange(p,t)>10)
      if(n<0)throw Error('Missing retreat')
      moveCombat(path.slice(0,n+1).map(p=>z.scene.at(p)))
      return n+1
    },run.shooter)
    await io.wait(()=>canManage()&&canBreakContact(),null,7500)
    await io.press('Enter')
    await io.idle()
    const clear=await io.f.evaluate(id=>!inBattle()&&getNpcCombatant(id).watch,run.shooter)
    assert(clear)
    pass('Cannot leave a live line at seven. Legal AP retreat breaks combat and keeps the sentry on watch',escape)
    const shaft=await line('flour',false,0)
    await io.f.evaluate(id=>{
      const t=getNpcCombatant(id)
      t.loot[goods[t.weapon].weapon.ammo[0]]=2
      arrange(getNpcCombatant('trail-flour-spear'),1)
    },shaft.shooter)
    const attack=await turn()
    assert.equal(attack.meter.issued,2)
    assert(attack.traces.calls.some(([id,k])=>id===shaft.ally&&k==='npcPunch'))
    assert(Object.keys(attack.traces.actors.Jacket||{}).some(k=>k.startsWith('spear/Thrust')))
    assert(!Object.keys(attack.traces.actors.Jacket).some(k=>k.startsWith('pistol/')))
    await io.shot('04-spear')
    pass('Two loose rounds, spear attack and no unrelated sidearm pose',attack.traces.calls)
    io=await site('trail-axle','city')
    const plates=await io.f.evaluate(()=>{
      const t=getNpcCombatant('trail-axle-lead')
      const was=state.combat.action,bank=cityFrames[t.skin]
      let used=0
      for(let dir=0;dir<6;dir++)for(const kind of ['npcPunch','npcShoot']){
        Object.assign(t,{dir,attackPose:kind==='npcPunch'?'punch':'shoot'})
        const a=state.combat.action={kind,attacker:t,t:0,span:.8,wind:.3}
        for(a.t=0;a.t<.8;a.t+=.1){
          const [clip,k]=cityCast.sample(t)
          if(!bank[clip]?.[k]?.[dir])throw Error('Missing '+t.skin+' '+clip+' '+k)
          drawHumanCombatant(t,t.x,t.y,148)
          used++
        }
      }
      state.combat.action=was;t.attackPose=null
      return [t.skin,used]
    })
    assert.equal(plates[0],'LongHairJacket')
    pass('Unarmed relief driver keeps a legal body frame in all six views',plates)
    const timings=turns.flat().sort((a,b)=>a-b)
    const q=n=>timings[Math.ceil(timings.length*n)-1]
    require('node:fs').writeFileSync(ctx.file('turns.json'),JSON.stringify(turns))
    pass('Real turns, RAF intervals in ms',{turns:turns.length,n:timings.length,
      p50:q(.5),p95:q(.95),p99:q(.99),stalls:timings.filter(n=>n>150).length,max:q(1)})
  }catch(e){
    if(io){console.log(await io.f.evaluate(()=>[window.fireLog,mapperSession.tactics.summary(),state.history.slice(-3)]));await io.shot('failure')}
    throw e
  }
},entry)
