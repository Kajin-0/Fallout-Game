'use strict'
// Unpainted, seeded AP trials in the actual private M01 runtime. Every arena
// enters through the Mapper bridge. Only sound, DOM feedback and the wall
// clock are suppressed during synchronous batches in this disposable tab.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const fs=require('node:fs')
function batch({id,n,index}){
  const s=mapperSession,z=s.zone.mapper,g=z.scene,unit=getZoneHumanCombatants
  const check=(v,why)=>{if(!v)throw Error(id+' '+why+' seed '+salt)}
  let seed=0,salt=0
  const orig={random:Math.random,sound:audio.play,update,renderSlot,renderVitals,syncNpcVisual,spawnFloat16,frameDuel,positionFoe}
  const silent=()=>{}
  const visual=['renderScene16','renderStatus16','renderDrops21','startAudio','syncMusicZone16','refreshZoneMarkers','syncCompanionMarker2274']
  const paints=Object.fromEntries(visual.map(k=>[k,window[k]]))
  const baseline=duelSnapshot(),oldVisit=structuredClone(s.visit)
  const stats={id,n,down:0,observer:0,cleared:0,rounds:0,hp:0,xp:0,spent:0,dead:0,lootCaps:0,drugs:0,
    moves:0,ai:0,npcHits:0,dogBites:0,dogHits:0,shots:0,breaks:0,withdrawn:0,casualties:0,ap:0,party:0,
    wall:0,stuck:0,overflow:0,turns:0,turnMs:0,worstMs:0,open:0,ended:0,sideB:0,youngSwipes:0,crits:0,allyDown:0,passiveDeaths:0,
    usedRounds:0,roundsLeft:0,exits:0,carried:0,classes:{},species:{}}
  const time=performance.now()
  try{
    Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
    for(const k of visual)if(window[k])window[k]=silent
    audio.play=update=renderSlot=renderVitals=syncNpcVisual=spawnFloat16=frameDuel=positionFoe=silent
    for(let i=0;i<n;i++){
      salt=seed=227400+index*10000+i
      Object.assign(s.visit,structuredClone(oldVisit))
      state.combat.checkpoint=baseline;restoreDuel()
      const c=state.combat,crew=unit(),clash=!!s.map.actors[0].opposed
      const observe=clash&&i%4===0,flip=clash&&i%4===2
      const side=s.sides.spec(crew[flip?0:crew.length-1]).side
      const civilians=new Set(crew.filter(t=>s.sides.spec(t).charge))
      const oldXp=state.xpEarned
      const start=g.byHex.get(s.map.trailEnds[i%2].join(','))
      Object.assign(player,{x:start.x,y:start.y,cell:start})
      const geared=i%3===1
      state.maxHP=state.hp=geared?45:29
      state.bag={pistol:1,ammo:3}
      if(geared){state.bag.jacket=1;wear(state,'jacket')}
      equip(state,'pistol',0);state.active=0
      Object.assign(weaponState('pistol'),{rounds:6,ammoType:'ammo',gunMode:0})
      if(flip)stats.sideB++
      if(observe)stats.observer++
      else{
        for(const t of crew)if(!s.sides.spec(t).bystander&&(!clash||s.sides.spec(t).side===side)){t.hostile=true;t.watch=false}
        if(i%6===5){
          const q=start.near.find(p=>freeGround(p,player))
          check(q,'follower spot')
          state.companion={id:'fixture',name:'Escort',skin:'Jacket',hp:24,maxHP:24,ac:6,dt:0,dr:0,
            bag:{},tactic:'aggressive',weapon:null,zoneId:ACTIVE_ZONE_ID,cell:q,x:q.x,y:q.y,dir:1}
          stats.party++
        }
      }
      const injected=crew.reduce((n,t)=>n+(t.loot.shot||0),0)
      const group=observe?'watch':flip?'reverse':i%6===5?'party':geared?'jacket':'plain'
      const sample=stats.classes[group]??={n:0,down:0,damage:0,rounds:0,spent:0,xp:0,loot:0}
      sample.n++
      let ticks=0,action,started=0
      const tally=()=>{
        if(!started)return
        const dt=performance.now()-started
        stats.turnMs+=dt;stats.worstMs=Math.max(stats.worstMs,dt);stats.turns++;started=0
      }
      while(c.active&&state.hp>0&&c.round<=6&&ticks++<2000){
        if(c.turn==='player'&&!c.action&&!player.moving&&!gate18){
          tally()
          const targets=getLivingHostiles().filter(t=>!z.trace(player,t,'shot'))
          const t=targets.sort((a,b)=>localRange(a,player)-localRange(b,player))[0]
          if((observe&&!s.sides.queue().length)||(!observe&&!getLivingHostiles().length)){
            endCombat();break
          }
          if(!observe&&t&&state.rounds>0&&c.ap>=5&&currentMode('pistol',t).range<=currentMode('pistol',t).maxRange)
            attackTarget(false,t)
          if(!gate18&&!c.action&&!player.moving){
            started=performance.now();endTurn()
          }
        }
        const a=c.action
        if(a&&a!==action){
          action=a
          const e=a.attacker
          if(a.kind==='npcMove'){
            const h=g.at(a.from)
            check(h.near.includes(a.to)&&!z.trace(a.from,a.to,'move')&&freeGround(a.to,e),'occupied or blocked step')
            stats.moves++
          }
          if(e&&['npcShoot','npcPunch'].includes(a.kind)){
            const mark=a.mark||player
            check(!z.trace(e,mark,a.kind==='npcShoot'?'shot':'interact'),'wall')
            if(e.faction==='creature'){
              const type=(e.young?'baby':'')+e.skin
              const group=stats.species[type]??={attempts:0,hits:0,damage:0}
              group.attempts++
              group.hits+=Number(a.pending.hit)
              group.damage+=a.pending.damage
              if(e.skin==='FireGecko'){
                check(!a.weapon&&localRange(e,mark)<=5&&s.sides.legal(e,mark,null)&&
                  !z.trace(e,mark,'shot')&&!z.trace(e,mark,'sight'),'illegal breath')
              }else if(e.isWild||e.isRat||e.isDog)check(e.cell.near.includes(mark.cell),'nonadjacent claw or bite')
              if(e.isWild){
                check(!e.caps&&!Object.keys(e.loot).length&&!a.weapon,'armed wildlife or farmable cargo')
                if(e.young)check(e.skin==='Deathclaw'&&e.apMax===6&&e.maxHP===24&&e.xp===19&&e.scale===.59,'calf')
                if(window.sheetCast?.has(e.skin)){
                  check(sheetCast.sample(e)?.name===(e.skin==='FireGecko'?'Flame':'Punch'),'missing original strike')
                }else check(roadFauna.sample(e)?.name==='attack','missing native strike')
              }
            }
            if(e.young&&e.skin==='Radscorpion'){
              check(!a.radSting&&e.apMax===6&&e.scale===.52&&e.xp===(clash?0:7),'juvenile registration')
              stats.youngSwipes++
            }
            if(a.pending.critical)stats.crits++
            if(e.isDog){
              check(e.cell.near.includes(mark.cell),'nonadjacent bite')
              stats.dogBites++
              stats.dogHits+=Number(a.pending.damage>0)
            }
            if(a.mark?.isNpc&&a.pending.hit)stats.npcHits++
            stats.ai++
            if(a.kind==='npcShoot')stats.usedRounds++
          }
          if(a.kind==='pistol'){
            check(!z.trace(player,a.target,'shot'),'player fired into wall')
            stats.shots+=a.mode.shots
          }
        }
        const ap=c.enemyAP,turn=c.turn,who=c.activeEnemy
        if(gate18)roll18(gate18.last+150)
        if(player.moving)advance(.15)
        battleTick(.15)
        if(c.active&&turn==='enemy'&&c.turn==='enemy'&&who===c.activeEnemy)stats.ap+=Math.max(0,ap-c.enemyAP)
        check(c.ap>=0&&!(c.enemyAP<0)&&crew.every(t=>t.rounds>=0),'AP or ammo')
        check(!modal.open,'unexpected modal')
        check(!(c.active&&c.turn==='enemy'&&!c.action),'empty queue')
      }
      tally()
      check(ticks<2000,'stalled')
      check(crew.every(t=>!s.sides.spec(t).bystander||!t.hostile&&!t.weapon),'unprovoked passer')
      check(crew.every(t=>t.skin!=='MutantPlant'||g.at(t)===g.at(s.sides.spec(t))),'uprooted')
      check(new Set(crew.filter(t=>!t.dead).map(t=>g.at(t))).size===crew.filter(t=>!t.dead).length,'overlap')
      if(observe)check(state.xpEarned===oldXp&&state.hp===state.maxHP,'passive reward or damage')
      if(observe)stats.passiveDeaths+=crew.filter(t=>t.dead).length
      stats.exits+=crew.filter(t=>t.withdrawn&&!t.dead&&!civilians.has(t)).length
      stats.roundsLeft+=crew.reduce((n,t)=>n+t.rounds,0)
      stats.allyDown+=Number(!!state.companion?.downed)
      stats.dead+=crew.filter(t=>t.dead).length
      stats.breaks+=crew.filter(t=>t.breaking).length
      stats.withdrawn+=crew.filter(t=>t.withdrawn).length
      stats.casualties+=crew.filter(t=>t.dead&&civilians.has(t)).length
      stats.spent+=6-state.rounds
      const drugs=injected-crew.reduce((n,t)=>n+(t.loot.shot||0),0)
      stats.drugs+=drugs
      check(drugs>=0,'manufactured healing')
      sample.down+=Number(state.hp<=0)
      sample.damage+=state.maxHP-Math.max(0,state.hp)
      sample.rounds+=Math.min(c.round,6)
      sample.spent+=6-state.rounds
      sample.xp+=state.xpEarned-oldXp
      sample.loot+=crew.filter(t=>t.dead).reduce((n,t)=>n+t.caps,0)
      stats.carried+=crew.filter(t=>t.dead).reduce((n,t)=>n+Object.entries(t.loot).filter(([k,v])=>v&&goods[k]?.weapon?.capacity).length,0)
      stats.xp+=state.xpEarned-oldXp
      stats.lootCaps+=crew.filter(t=>t.dead).reduce((n,t)=>n+t.caps,0)
      stats.rounds+=Math.min(c.round,6);stats.hp+=state.hp
      if(state.hp<=0)stats.down++
      else if(!s.sides.queue().length)stats.cleared++
      else if(!c.active)stats.ended++
      else stats.open++
    }
    // Independent inventory probes on two of the authored crews. Do not
    // include these forced starting wounds in the outcome population.
    if(id==='trail-range-patrol-0'||id==='trail-range-roadblock-0'){
      state.combat.checkpoint=baseline;restoreDuel()
      const c=state.combat,t=unit().find(a=>a.weapon==='huntingRifle')
      Object.assign(c,{turn:'enemy',activeEnemy:t,enemyAP:8,action:null,attacks:0})
      t.watch=false
      if(id==='trail-range-patrol-0'){
        check(t.loot.shot===1&&t.loot.fmj223===2,'patrol stock')
        t.hp=10
        npcEnemyAction(t)
        check(c.enemyAP===6&&t.hp===28&&!t.loot.shot,'stimpak charge')
        c.action=null;t.rounds=0
        npcEnemyAction(t)
        check(t.rounds===2&&c.enemyAP===4&&!t.loot.fmj223,'reload charge')
        stats.supplyChecks=2
      }else{
        t.rounds=0
        npcEnemyAction(t)
        check(c.enemyAP===6&&t.weapon==='spear'&&t.loot.spear===1,'carried backup')
        stats.supplyChecks=1
      }
    }
  }finally{
    state.combat.checkpoint=baseline;restoreDuel();leaveBattle('Trial complete.')
    for(const k of visual)if(paints[k])window[k]=paints[k]
    Math.random=orig.random;audio.play=orig.sound;update=orig.update;renderSlot=orig.renderSlot;renderVitals=orig.renderVitals
    syncNpcVisual=orig.syncNpcVisual;spawnFloat16=orig.spawnFloat16;frameDuel=orig.frameDuel;positionFoe=orig.positionFoe
  }
  stats.elapsedMs=Math.round(performance.now()-time)
  return stats
}
boot(async({p,engine,pass,assert,file})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal'})
  const ids=await p.evaluate(async expand=>{
    const a=frontierTrial
    a.testWire()
    const {families}=await import('./frontier/range.mjs')
    const base=families.flatMap(f=>f.variants)
    const {companies}=await import('./frontier/companies.mjs')
    return (expand?base.flatMap(companies):base).map(v=>v.map)
  },process.argv.includes('--companies'))
  const n=Number(process.argv[3]||144),choose=process.argv.slice(4).filter(k=>k!=='--companies')
  const logs=file('trials.jsonl')
  fs.writeFileSync(logs,'')
  for(const [index,id] of ids.entries()){
    if(choose.length&&!choose.some(k=>id.includes(k)))continue
    await p.evaluate(async id=>{
      const a=frontierTrial
      if(a.field){if(!await a.field.fromRoad(id,(await import('./project.mjs')).page(a.root,id).spawn))throw Error(id)}
      else await a.enter(id,'city')
      a.field.area.flags.volley=true
      // The harness owns elapsed time until the next arrival.
      a.field.advance=()=>{}
    },id)
    const f=await engine(p)
    const result=await f.evaluate(batch,{id,n,index})
    fs.appendFileSync(logs,JSON.stringify(result)+'\n')
    pass(id,[result.n,result.down,result.npcHits,result.elapsedMs])
  }
},'frontier.html?m01=1&dev=1')
