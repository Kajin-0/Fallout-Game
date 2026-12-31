'use strict'
// Disposable fitted-suit fixtures, independent of a campaign or recorded route.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')

boot(async({p,assert,pass})=>{
  const reduce=process.env.MOTION==='reduce'
  await p.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'})
  if(reduce)await p.reload()
  const d=await district(p)
  await d.pick(/^Modify/)
  await d.f.locator('[data-ccsex=female]').click()
  await d.f.locator('[data-ed-verb="Done"]').click()
  await d.still()
  const result=await d.ev(async()=>{
    const ids=[null,'pistol','pistol223','plasmaPistol','huntingRifle','laserRifle',
      'combatShotgun','smg10','spear','ripper','flamer','minigun']
    const fail=m=>{throw Error(m)}
    const sink=document.createElement('canvas').getContext('2d')
    const ready=castMotion.current()
    if(ready!=='VaultFemale')fail('No issue bank')
    let total=0,own=0,stop=0
    const skinCounts={},families=new Set()
    for(const armor of [null,'jacket','leather','metal','combat','power']){
      state.armor=armor
      const skin=playerSkin()
      if(skinCounts[skin])fail('Duplicate armor '+skin)
      skinCounts[skin]=0
      await castMotion.hand(null)
      for(const id of ids){
        if(id&&!goods[id]?.weapon)continue
        state.hands=[id,null];state.active=0
        if(id)state.bag[id]=1
        const before=JSON.stringify([state.hands,state.active,state.bag,state.armor])
        families.add(id)
        for(const sex of ['male','female']){
          state.profile.sex=sex
          for(const active of [true,false]){
            const c={...state.combat,active,action:null}
            maleMotion.interrupt()
            player.running=true;maleMotion.beginStep();player.moving=true
            for(let row=0;row<6;row++){
              player.dir=row<3?1:-1;player.row=row<3?row-1:4-row
              player.phase=row/6
              const v=[[42,-32],[84,0],[42,32],[-42,32],[-84,0],[-42,-32]][row]
              maleMotion.runStep(...v)
              const logical=pose18(player,c,1)
              if(!/^free\/Run:[0-9]+$/.test(logical))fail([skin,sex,id,row,logical])
              if(castMotion.current()){
                const frame=castMotion.hero(sink,skin,row,logical,100,150,150,1)
                if(frame?.pose!=='free/Run')fail(['issue',skin,id,row,frame?.pose])
                own++
              }else if(!runCells[skin].free[Number(logical.split(':')[1])][row])
                fail('No directional run '+skin)
              total++;skinCounts[skin]++
            }
            maleMotion.finishStep();player.running=player.moving=false
            const rest=maleMotion.runPose()
            if(reduced?rest!==null:!/^free\/Run:/.test(rest))fail('Gather '+rest)
            maleMotion.interrupt()
            if(maleMotion.runPose()!==null)fail('Stale gather')
            stop++
          }
        }
        if(before!==JSON.stringify([state.hands,state.active,state.bag,state.armor]))fail('Equipment changed')
      }
    }
    return {total,own,stop,skinCounts,items:[...families],reduced}
  })
  assert.equal(result.reduced,reduce)
  assert(result.total>=6*10*2*2*6&&result.own>0)
  pass('All running directions, turns and interrupted stops',result)
  const coverage=await d.ev(async()=>{
    const check=(ok,msg)=>{if(!ok)throw Error(JSON.stringify(msg))}
    const ctx=document.createElement('canvas').getContext('2d')
    ctx.canvas.width=ctx.canvas.height=400
    const stats={walk:0,resume:0,run:0,recovery:0,fitted:0,resident:0}
    for(const bank of [humanFrames,identityIndex]){
      for(const entries of Object.values(bank))for(const key of Object.keys(entries)){
        check(!/\/(Depart)\b/.test(key),key)
        if(key.includes('/Run'))check(key.startsWith('free/Run:'),key)
      }
    }
    state.hands=[null,null]
    const prior=state.combat.action
    state.armor=null;state.profile.sex='male'
    for(const id of ['pistol','pistol223','huntingRifle','combatShotgun','laserRifle','smg10','spear']){
      state.hands=[id,null];state.active=0;state.bag[id]=1
      await window.mapperBanks.ensure(state,[],true,true)
      check(maleMotion.held()===id,['held',id])
      const frozen=JSON.stringify([state.hands,state.active,state.bag,state.combat.ap,player.x,player.y])
      const first=maleMotion.idle(id,0)
      const view=plain=>pose18(player,state.combat,plain)
      for(let row=0;row<6;row++){
        player.dir=row<3?1:-1;player.row=row<3?row-1:4-row
        for(let i=0;i<8;i++){
          maleMotion.interrupt()
          Object.assign(player,{running:false,moving:true,phase:i/(armorSize===96?16:8)})
          maleMotion.beginStep()
          const pose=view(1)
          check(pose===maleMotion.walk(id,i),['departure',id,i,pose])
          maleMotion.finishStep();player.moving=false
          const stop=view(0)
          const landing=maleMotion.frame(id,'Stop'+i,0)
          check(stop===landing,['walk end',landing,stop])
          const t0=now
          for(let j=0;j<4;j++){
            now=t0+j*.060+.001
            const at=view(0)
            check(at===maleMotion.frame(id,'Stop'+i,j),['contact',at])
            maleMotion.draw(ctx,'Vault',row,at,200,310,197)
          }
          now=t0+.241
          check(view(0)===first,['after stop',view(0)])
          now=t0+.081
          stats.walk++
          player.phase=0;player.moving=true;maleMotion.beginStep()
          now=t0
          check(view(1)===maleMotion.walk(id,0),['resume',id,row]);stats.resume++
          maleMotion.interrupt();player.running=true;maleMotion.beginStep()
          check(view(1)==='free/Run:2','takeoff')
          maleMotion.runStep(32+10*i,0)
          check(view(1).startsWith('free/Run:'),id);stats.run++
          maleMotion.finishStep();player.moving=player.running=false
          const contact=view(0)
          check(reduced?contact===first:/^free\/Run:(8|18|20|22)$/.test(contact),['plant',id,contact])
          maleMotion.interrupt()
          check(view(0)===first,['interrupt',id]);stats.recovery++
        }
      }
      check(frozen===JSON.stringify([state.hands,state.active,state.bag,state.combat.ap,player.x,player.y]),'state mutation')
    }
    state.hands=[null,null]
    for(const [skin,rows] of Object.entries(runCells)){
      check(Object.keys(rows).join()==='free'&&rows.free.length===24,skin)
      for(let d=0;d<6;d++){
        const t={skin,dir:d,scale:.92,weapon:'smg10',isNpc:true,movingPose:0}
        const a={kind:'npcMove',attacker:t,from:{x:0,y:0},to:{x:84,y:0},t:0}
        state.combat.action=a
        await castMotion.shelter(t,a)
        for(const u of [0,.25,.66,1]){
          t.movingPose=u?1:0
          castMotion.fleeing(t,a,u,84)
          const k=castMotion.flight(t,u?'smg10/Walk:0':'smg10/Idle:0')?.pose
          check(k?.startsWith('free/Run:'),['NPC',skin,d,u,k])
          maleMotion.draw(ctx,skin,d,k,200,310,197)
          stats.fitted++
        }
        t.hitT=.1
        check(!castMotion.flight(t,'smg10/Walk:0'),'hit priority')
        check(t.weapon==='smg10','NPC inventory')
      }
    }
    for(const skin of ['PrimitiveMale','LongHairJacket','PrimitiveFemale','Vault13Female']){
      const keys=castMotion.keys(skin)
      check(keys.includes('free/Run')&&keys.every(k=>!k.endsWith('/Run')||k==='free/Run'),skin)
      for(let d=0;d<6;d++){
        const t={skin,dir:d,scale:.92,weapon:'smg10',isNpc:true,movingPose:0}
        const a={kind:'npcMove',attacker:t,t:0,from:{x:0,y:0},to:{x:42,y:32}}
        state.combat.action=a
        await castMotion.shelter(t,a)
        for(const u of [0,.33,.67,1]){
          t.movingPose=u?2:0
          castMotion.travel(t,a,u,64)
          const cell=castMotion.city(t,u?'walk':'idle')
          check(cell?.pose==='free/Run'&&cell.d===d&&cell.page?.naturalWidth,['resident',skin,d,u,cell?.pose])
          stats.resident++
        }
      }
    }
    state.combat.action=prior
    return stats
  })
  pass('Walk arrival, recovery, NPC flight and overlays',coverage)
},'frontier.html?m01=1')
