'use strict'
// Tactical resolution alone misses failures between contact and recovery.
// Run a full kick on the freight road and then resolve held poses in the
// actual field renderer, including banks which have no armed reaction.
const {boot}=require('./checks.cjs')
const {studio,entry}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {site}=await studio(ctx)
  const {assert,snap,pass}=ctx
  const io=await site('trail-flour','city',{bag:{jacket:1}})
  const strike=await io.f.evaluate(async()=>{
    const s=mapperSession,z=s.zone.mapper
    Object.assign(state,{armor:'jacket',appearance:'A',active:1,hands:[null,null],hp:29})
    await mapperBanks.ensure(state,s.map.actors)
    const t=getNpcCombatant('trail-flour-lead'),b=getNpcCombatant('trail-flour-spear')
    Object.assign(b,{dead:true,fallT:8,hp:0})
    const center=z.scene.byHex.get('14,10')
    const position=(who,c)=>{
      Object.assign(who,{x:c.x,y:c.y,cell:c,moved:true})
      if(who.isNpc)syncNpcVisual(who)
    }
    position(t,center)
    position(player,center.near.find(c=>!z.trace(c,center,'interact')))
    Object.assign(t,{hp:33,watch:false,hostile:true,dir:1})
    const turn=state.combat
    Object.assign(turn,{active:false,action:null})
    const random=Math.random,hits=[]
    try{
      Math.random=()=>.03
      startCombat(false,t)
      const start=turn.ap
      attackTarget(false,t)
      for(let i=0;i<32;i++){
        advance(.04);battleTick(.04);tickFloats16(.04);renderScene16(.04)
        if(t.hitT>0)hits.push(maleMotion.guardPose(t,turn.action))
        if(!turn.action&&canManage())break
      }
      return {skin:t.skin,id:t.weapon,damage:33-t.hp,cost:start-turn.ap,hits,
        done:!turn.action&&canManage(),attack:handAction(state)}
    }finally{Math.random=random}
  })
  assert.equal(strike.skin,'Leather')
  assert.equal(strike.id,'huntingRifle')
  assert.equal(strike.attack,'kick')
  assert(strike.cost>0&&strike.damage>0&&strike.done)
  assert(strike.hits.length>=3&&strike.hits.every(k=>k.startsWith('huntingRifle/')))
  console.log(strike)
  pass('Live kick, damage, armed hit frames, recovery and AP on flour road')
  await snap('after-contact')
  const families=await io.f.evaluate(async()=>{
    const canvas=document.createElement('canvas')
    canvas.width=320;canvas.height=280
    const g=canvas.getContext('2d',{willReadFrequently:true})
    const results=[]
    const weapons=['pistol','plasmaPistol','pistol223','smg10','huntingRifle','combatShotgun','laserRifle','spear','throwingSpear','sharpenedSpear']
    for(const [skin,bank] of Object.entries(humanFrames)){
      await mapperBanks.ensure(state,weapons.map(weapon=>({skin,weapon})))
      for(const weapon of weapons){
        const t={isNpc:true,hostile:true,skin,weapon,hitT:.16}
        const k=maleMotion.family(weapon)
        maleMotion.dress(t,.36)
        const pose=maleMotion.guardPose(t,null)
        const [clip,n]=pose.split(':')
        if(!clip.startsWith(k+'/')||!bank[clip]?.[n])throw Error([skin,weapon,pose])
        if(k!=='spear'&&!!bank[k+'/React']!==clip.endsWith('/React'))throw Error('reaction '+[skin,weapon,pose])
        for(let dir=0;dir<6;dir++){
          t.dir=dir;g.clearRect(0,0,320,280)
          drawHumanCombatant(t,160,230,148,false,false,g)
          const data=g.getImageData(0,0,320,280).data
          let count=0
          for(let j=3;j<data.length;j+=4)if(data[j]>128)count++
          if(count<1000)throw Error('Unpainted '+[skin,weapon,dir,pose,count])
          results.push(count)
          drawHumanCombatant(t,160,230,148,true,false,g)
        }
      }
    }
    return results.length
  })
  assert.equal(families,7*10*6)
  pass('420 armed contacts with hover across skins, aliases and headings')
},entry)
