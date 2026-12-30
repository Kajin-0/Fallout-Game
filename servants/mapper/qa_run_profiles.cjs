'use strict'
// Disposable fitted-suit fixtures, independent of a campaign or recorded route.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')

boot(async({p,assert,pass})=>{
  const reduce=process.env.MOTION==='reduce'
  {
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
  }
},'frontier.html?m01=1')
