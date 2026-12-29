'use strict'
// Isolated browser fault injection. Remove optional poses in memory only,
// then run the same close-range enemy turn as the intact atlas.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
function contact(index){
  const t=getZoneHumanCombatants()[index],s=mapperSession,z=s.zone.mapper
  const check=(ok,msg)=>{if(!ok)throw Error(t.name+' '+msg)}
  const q=t.cell.near.find(p=>freeGround(p,player)&&!z.trace(t,p,'sight')&&!z.trace(t,p,'interact'))
  check(q,'no adjacent free cell')
  const old=duelSnapshot(),rng=Math.random
  let record
  try{
    Object.assign(player,{x:q.x,y:q.y,cell:q})
    state.hp=state.maxHP=90
    Math.random=()=>.17
    startCombat()
    const c=state.combat
    t.hostile=true;t.watch=false
    Object.assign(c,{enemyQueue:[t],activeEnemy:t,enemyAP:3,attacks:0,turn:'enemy',action:null})
    npcEnemyAction(t)
    const a=c.action
    check(a?.attacker===t&&a.kind==='npcPunch'&&c.enemyAP===0&&a.pending.hit,'3 AP contact')
    const draw=document.createElement('canvas')
    draw.width=512;draw.height=512
    const g=draw.getContext('2d',{willReadFrequently:true})
    let poses=0
    for(let i=0;i<5;i++)for(let dir=0;dir<6;dir++){
      const e={...t,dir,movingPose:i===1?2:0,attackPose:i===2?1:0,hitT:i===3?.18:0,dead:i===4,fallT:.2}
      c.action={attacker:e,t:.28,wind:.26,span:.76,from:t.cell,to:q,kind:i===1?'npcMove':i===2?'npcPunch':'wait'}
      g.clearRect(0,0,512,512)
      if(e.isDog)yardDog.silhouette(g,e.x,e.y,e)
      else drawHumanCombatant(e,256,350,armorSize,false,false,g)
      const rgba=g.getImageData(0,0,512,512).data
      check(rgba.some((v,k)=>k%4===3&&v>120),'empty frame '+i+'/'+dir)
      poses++
    }
    c.action=a
    let ticks=0
    while(c.active&&c.turn==='enemy'&&ticks++<50)battleTick(.05)
    check(ticks<50&&c.turn==='player'&&!c.action,'enemy did not release the turn')
    const damage=90-state.hp
    check(a.contact&&damage===a.pending.damage&&damage>0,'contact not paid once')
    record={name:t.name,poses,damage,ticks}
  }finally{
    Math.random=rng
    state.combat.checkpoint=old
    restoreDuel();leaveBattle('Trial complete.')
  }
  return record
}
async function removeClips(){
  // The supplied members live only in the offline install.
  const src=await (await fetch('engine/rat.js')).text()
  const call=src.split('\nroadFauna.install(').at(-1).split(');')[0]
  const [bank,url]=JSON.parse('['+call+']')
  const fallback=Object.fromEntries(Object.entries(bank).map(([k,v])=>[k,{idle:v.idle}]))
  roadFauna.install(fallback,url)
  const restored=[]
  window.restoreCreatureFrames=()=>{
    roadFauna.install(bank,url)
    for(const [frames,clip,data] of restored)frames[clip]=data
    delete window.restoreCreatureFrames
  }
  for(const [frames,clips] of [
    [ratAtlas.frames,['walk','bite','hit','fall','pool']],
    [dogAtlas.frames,['walk','run']],
    [adultFrames31,['walk','dodge','strike','fall','bleed','pool']]
  ]){
    for(const clip of clips){
      if(!frames[clip])throw Error('Expected native '+clip)
      restored.push([frames,clip,frames[clip]])
      delete frames[clip]
    }
  }
  // The scorpion's sixth recoil key doubles as its standing pose.
  restored.push([adultFrames31,'hit',adultFrames31.hit])
  adultFrames31.hit=adultFrames31.hit.map(row=>row.slice().fill(null,0,5))
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
}
boot(async({p,engine,pass,assert})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal'})
  await p.evaluate(()=>frontierTrial.testWire())
  for(const [layout,indices] of [['steam-0',[0]],['rooters-1',[0]],['talons-1',[0,1]],
    ['pursuit-0',[0]],['grain-0',[0]],['brood-0',[0,1]]]){
    await p.evaluate(async id=>{
      const a=frontierTrial
      if(a.field){if(!await a.field.fromRoad(id,(await import('./project.mjs')).page(a.root,id).spawn))throw Error(id)}
      else await a.enter(id,'city')
      a.field.advance=()=>{}
    },'trail-range-'+layout)
    const f=await engine(p)
    const run=async()=>{const out=[];for(const i of indices)out.push(await f.evaluate(contact,i));return out}
    const intact=await run()
    pass(layout+' intact',intact)
    await f.evaluate(removeClips)
    const held=await run()
    await f.evaluate(()=>restoreCreatureFrames())
    assert.deepEqual(held,intact)
    pass(layout+' missing banks',held)
  }
},'frontier.html?m01=1&dev=1')
