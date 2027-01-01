'use strict'
// Two installed targets. Start beside their real interaction points and use the pack through normal controls.
const {boot}=require('./checks.cjs'),{entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {p,snap,assert,pass}=ctx,{site}=await studio(ctx)
  const district=require('./district_driver.cjs').district
  const roll=[]
  for(const [map,area,id] of [['return','gecko','part-lead-bank'],['trail-dogs','city','part-story-stake-two']]){
    const io=await site(map,area,{bag:{shovel:1},caps:190}),d=await district(p,snap)
    const details=()=>io.f.evaluate(()=>({caps:state.caps,hp:state.hp,shovel:state.bag.shovel,shot:state.bag.shot||0,karma:state.story.karma||0,
      graves:state.story.dugGraves,at:[player.x,player.y],history:state.history.slice(-2),modal:modal.open}))
    const at=await io.f.evaluate(id=>{
      const z=mapperSession.zone,p=z.zoneProps[id]
      if(!p) return Object.keys(z.zoneProps).filter(k=>k.includes('stake')||k.includes('bank'))
      const c=z.mapper.approach(p,player.cell)
      if(!c)return {missing:p.name}
      Object.assign(player,{x:c.x,y:c.y,cell:c});panBy26(c.x*sceneScale+offsetX-field.clientWidth/2,c.y*sceneScale+offsetY-field.clientHeight/2)
      return [p.name,c.x,c.y]
    },id)
    console.log(map,'approach',at)
    await io.frames(6)
    for(let n=0;n<(map==='return'?1:2);n++){
      const start=await details()
      await d.packUse('shovel',/^Use$/i)
      await io.click(id);await io.frames(5)
      await io.wait(()=>!player.moving&&!motion20&&!selectedFieldItem2274(),null,8000)
      const end=await details()
      console.log('dig',JSON.stringify(end))
      roll.push([end.caps-start.caps,end.shot-start.shot,end.karma-start.karma,end.shovel])
    }
  }
  assert.deepEqual(roll,[[0,0,0,1],[18,1,-5,1],[0,0,0,1]])
  pass('A shovel at Wet gravel did nothing. Shallow grave gave 18 caps and one Stimpak, -5 karma, once.',roll)
},entry)
