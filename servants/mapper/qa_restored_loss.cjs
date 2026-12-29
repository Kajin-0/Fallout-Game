'use strict'
// Compare the actual landing, a fresh bank with a failed decode, and the
// previous sheet on the same road. Positions and hit dice are test fixtures.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')

async function attempt([skin,young]){
  const crew=getZoneHumanCombatants()
  const t=crew.find(u=>u.skin===skin&&!!u.young===young)
  const check=(ok,reason)=>{if(!ok)throw Error(skin+' '+reason)}
  check(t,'actor')
  const map=mapperSession.zone.mapper
  const cell=t.cell.near.find(p=>freeGround(p,player)&&!['shot','sight','interact'].some(k=>map.trace(t,p,k)))
  check(cell,'approach')
  const bank=window.restoredCast
  const {restoredCast}=await import('/mapper/restored.mjs')
  let faults=0
  const failed=restoredCast(undefined,async()=>{faults++;throw Error('Unavailable')})
  ;(await failed.prepare([t]))()
  check(faults>0&&!failed.active().length,'optional decode fixture')
  // restoreDuel reconstructs every combatant. Never replay a spent magazine
  // or a different facing on the old object after an earlier sample.
  const initial=[t.id,t.weapon,t.rounds,t.dir,t.x,t.y]
  const run=view=>{
    const t=getZoneHumanCombatants().find(u=>u.id===initial[0])
    check(t&&[t.id,t.weapon,t.rounds,t.dir,t.x,t.y].every((v,i)=>v===initial[i]),'restored shooter')
    const old=duelSnapshot(),rng=Math.random
    try{
      window.restoredCast=view
      const canvas=document.createElement('canvas')
      canvas.width=640;canvas.height=512
      const ctx=canvas.getContext('2d'),paint=ctx.drawImage
      const pages=new Set()
      ctx.drawImage=function(im,...params){
        if(im.src)pages.add(im.src.includes('/art/restored/')?'model':im.src.startsWith('data:')?'embedded':'other')
        paint.call(this,im,...params)
      }
      const sample=window.sheetCast?.uses(t)?sheetCast:roadFauna
      Object.assign(player,{cell,x:cell.x,y:cell.y})
      state.hp=state.maxHP=90
      Math.random=()=>.11
      startCombat()
      t.hostile=true;t.watch=false
      const c=state.combat,ap=t.weapon?5:3
      Object.assign(c,{enemyQueue:[t],activeEnemy:t,enemyAP:ap,attacks:0,turn:'enemy',action:null})
      const ammo=t.rounds||0
      npcEnemyAction(t)
      const a=c.action
      check(a?.attacker===t&&['npcShoot','npcPunch'].includes(a.kind)&&c.enemyAP===0&&a.pending.hit,'paid contact '+[t.weapon,t.rounds,c.enemyAP,a?.kind,a?.pending?.hit])
      if(a.kind==='npcShoot')check(ammo>0&&t.rounds===ammo-1,'one live cartridge')
      const target=sample.box(t)
      let ticks=0
      while(c.active&&c.turn==='enemy'&&ticks++<110){
        if(c.action===a)drawHumanCombatant(t,320,350,armorSize,false,false,ctx)
        battleTick(.025)
      }
      check(ticks<110&&c.turn==='player'&&!c.action,'control')
      check(a.contact&&90-state.hp===a.pending.damage&&a.pending.damage>0,'single impact')
      check(pages.size&&pages.has('model')===(view===bank),'draw source '+[...pages])
      return {ticks,ap,damage:a.pending.damage,spent:ammo-(t.rounds||0),target}
    }finally{
      Math.random=rng
      state.combat.checkpoint=old
      restoreDuel()
      leaveBattle('Trial complete.')
      window.restoredCast=bank
    }
  }
  const normal=run(bank)
  for(const view of [failed,null])check(JSON.stringify(run(view))===JSON.stringify(normal),'different outcome')
  return {skin,young,faults,...normal}
}

boot(async({p,engine,pass})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal'})
  await p.evaluate(()=>frontierTrial.testWire())
  for(const [layout,skin] of [['dig-0-relief','SuperMutant'],['dig-0-shift','Ghoul'],
    ['claim-2-watch','Ghoul'],['convoy-0-cattle','Brahmin'],['talons-1','Deathclaw']]){
    await p.evaluate(async id=>{
      const a=frontierTrial
      if(a.field)await a.field.fromRoad(id,(await import('./project.mjs')).page(a.root,id).spawn)
      else await a.enter(id,'city')
      a.field.advance=()=>{}
    },'trail-range-'+layout)
    const f=await engine(p)
    for(const young of skin==='Deathclaw'?[false,true]:[false])
      pass('Matched impact and handback',await f.evaluate(attempt,[skin,young]))
  }
},'frontier.html?m01=1&dev=1')
