'use strict'
// Disposable controlled turns on real encounter maps. Advance the engine
// clock without painting, then repeat with every optional strip suppressed.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
function trial(skin){
  const t=getZoneHumanCombatants().find(u=>u.skin===skin),s=mapperSession,z=s.zone.mapper
  const check=(v,msg)=>{if(!v)throw Error(skin+' '+msg)}
  check(t&&t.cell,'missing combatant')
  const pos=t.cell.near.find(p=>freeGround(p,player)&&!z.trace(t,p,'sight')&&!z.trace(t,p,'interact')&&!z.trace(t,p,'shot'))
  check(pos,'no adjacent attack hex')
  const old=duelSnapshot(),random=Math.random
  try{
    Object.assign(player,{x:pos.x,y:pos.y,cell:pos})
    state.hp=state.maxHP=90
    Math.random=()=>.11
    startCombat()
    const c=state.combat
    t.hostile=true;t.watch=false
    const ap=t.weapon?5:3
    Object.assign(c,{enemyQueue:[t],activeEnemy:t,enemyAP:ap,attacks:0,turn:'enemy',action:null})
    const ammo=t.rounds
    npcEnemyAction(t)
    const a=c.action
    check(a?.attacker===t&&['npcShoot','npcPunch'].includes(a.kind)&&c.enemyAP===0&&a.pending.hit,'AP contact '+a?.kind)
    const seen=new Set()
    let ticks=0
    while(c.active&&c.turn==='enemy'&&ticks++<110){
      if(sheetCast.uses(t)){
        const f=sheetCast.sample(t)
        check(f?.image.naturalWidth,'unloaded cell')
        seen.add(f.name)
      }
      battleTick(.025)
    }
    check(ticks<110&&c.turn==='player'&&!c.action,'turn handback')
    const damage=90-state.hp
    check(a.contact&&damage===a.pending.damage&&damage>0,'single impact '+damage+' vs '+a.pending.damage)
    const spent=ammo-t.rounds
    check(spent===(a.kind==='npcShoot'?(a.weapon==='smg10'?Math.min(ammo,3):1):0),'magazine')
    return {skin,damage,ticks,ap,spent,seen:[...seen]}
  }finally{
    Math.random=random
    state.combat.checkpoint=old
    restoreDuel();leaveBattle('Trial complete.')
  }
}
function supplies(skin){
  const t=getZoneHumanCombatants().find(u=>u.skin===skin),snapshot=duelSnapshot()
  try{
    startCombat()
    t.hostile=true;t.watch=false
    t.rounds=0
    const c=state.combat
    Object.assign(c,{enemyQueue:[t],activeEnemy:t,enemyAP:2,attacks:0,turn:'enemy',action:null})
    npcEnemyAction(t)
    const a=c.action
    if(c.enemyAP||a?.kind!=='wait')throw Error([skin,t.weapon,c.enemyAP,a?.kind].join(" "))
    const result={held:t.weapon,rounds:t.rounds,poses:[]}
    for(let i=0;i<6;i++){
      result.poses.push(sheetCast.sample(t).name)
      battleTick(a.span/6)
    }
    return result
  }finally{
    state.combat.checkpoint=snapshot
    restoreDuel();leaveBattle('Trial complete.')
  }
}
async function suppress(){
  const before=window.sheetCast,request=window.fetch
  const {originalCast}=await import('/mapper/sheets.mjs')
  const {originalRoster}=await import('/mapper/original_roster.mjs')
  const bank=originalCast(originalRoster,{action:()=>state.combat.action,time:()=>now,reduced:()=>false,height:()=>armorSize})
  try{
    window.fetch=async(...args)=>{
      const response=await request(...args)
      if(!String(args[0]).includes('/originals/'))return response
      const data=await response.json()
      for(const g of Object.values(data.groups)){
        for(const clip of Object.keys(g.clips))if(clip!=='Idle'&&clip!=='Down')delete g.clips[clip]
      }
      return new Response(JSON.stringify(data))
    }
    await bank.prepare(mapperSession.map.actors)
  }finally{window.fetch=request}
  window.sheetCast=bank
  window.restoreSheets=()=>{window.sheetCast=before;delete window.restoreSheets}
}
boot(async({p,engine,pass,assert})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal'})
  await p.evaluate(()=>frontierTrial.testWire())
  for(const [layout,skin] of [
    ['pursuit-0','Dog'],['steam-1-embers','FireGecko'],['burrow-0-gold','GoldenGecko'],
    ['grain-0-grass','Mantis'],['burrow-0-ants','GiantAnt'],['rooters-1-tunnels','MoleRat'],
    ['convoy-0-cattle','Brahmin'],['dig-0-shift','Ghoul'],['dig-0-shift','GlowingGhoul'],
    ['dig-1-relief','MutantLeather'],['dig-0-relief','SuperMutant'],
    ['brood-0-strays','Centaur'],['brood-0-strays','Floater'],
    ['ford-0-pods','MutantPlant'],['claim-0-shaft','Wanamingo'],
    ['patrol-0-reserve','FieldCombat'],['cordon-0-reserve','FieldMetal'],
    ['wreckers-0-bends','FieldLeather'],['pincer-0-flank','FieldJacket'],
    ['gang-0-yard','Farmer'],['gang-1-yard','Settler'],['overlook-0-ridge','FieldHand'],
    ['overlook-1-ridge','Homesteader'],['wrecker-2-booth','StreetLocal'],
    ['convoy-0-relayguard','VaultWorker'],['stakes-2-hedge','RaggedRobe'],['claim-2-watch','Ghoul'],
    ['roadblock-1-reliefguard','FieldJacket']
  ]){
    await p.evaluate(async id=>{
      const a=frontierTrial
      if(a.field){if(!await a.field.fromRoad(id,(await import('./project.mjs')).page(a.root,id).spawn))throw Error(id)}
      else await a.enter(id,'city')
      a.field.advance=()=>{}
    },'trail-range-'+layout)
    const f=await engine(p)
    if(layout==='roadblock-1-reliefguard'||skin==='FieldCombat'){
      const result=await f.evaluate(supplies,skin)
      if(skin==='FieldCombat'){
        assert.equal(result.held,'huntingRifle')
        assert.equal(result.rounds,2)
      }else{
        assert.equal(result.held,'spear')
        assert(result.poses.includes('Unequip')&&result.poses.includes('Equip'))
      }
      pass('Real reserve or carried backup',result)
    }
    const {seen,...normal}=await f.evaluate(trial,skin)
    pass(layout,{...normal,seen})
    assert(seen.some(name=>!['Idle','Walk'].includes(name)))
    await f.evaluate(suppress)
    const {seen:held,...missing}=await f.evaluate(trial,skin)
    await f.evaluate(()=>restoreSheets())
    assert.deepEqual(missing,normal)
    assert(held.every(k=>k==='Idle'))
    pass(layout+' same AP, HP, ammo and turn with missing clips')
  }
},'frontier.html?m01=1&dev=1')
