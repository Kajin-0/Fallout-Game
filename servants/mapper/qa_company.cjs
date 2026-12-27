'use strict'
const {boot}=require('./checks.cjs'),{controls}=require('./field_driver.cjs')
boot(async({p,engine,snap,pass,assert})=>{
  let io=await controls(p,engine,snap)
  const check=()=>io.f.evaluate(()=>{
    const cp=state.companion,s=mapperSession,z=s.zone,m=z.mapper
    return {map:s.visit.here,away:!!s.visit.away['dw-lark'],id:cp?.id,post:cp?.waitingZone,where:cp?.zoneId,
      x:cp?.x,y:cp?.y,hp:cp?.hp,bag:cp?.bag,caps:cp?.caps,skin:cp?.skin,
      markers:document.querySelectorAll('[data-companion-mark]').length,body:document.querySelectorAll('[data-zone-prop=dw-lark]').length,
      visible:!!companionPresentHere(),passable:cp&&!!m.scene.at(cp),overlap:cp&&m.scene.at(cp)===player.cell,
      following:followSteps.has(cp)}
  })
  const command=async function(label){
    await io.press('l');await io.pick('Travel companion')
    await io.pick(label);if(await io.f.evaluate(()=>modal.open))await io.press('Escape')
    await io.idle()
  }
  const trace=()=>io.f.evaluate(()=>{
    const s=mapperSession,cp=state.companion,site=s.visit.here
    let prev
    const log=window.followerLog={crossings:0,motion:0,max:0,poses:[],inside:0}
    const draw=castFrame
    log.draws=0;log.walk=[];log.wrong=0
    castFrame=function(g,skin,row,pose,x,y,...rest){
      if(cp===state.companion&&skin===cp.skin&&x===cp.x&&y===cp.y&&cp.movingPose){
        if(pose==='pistol/Walk:'+(cp.movingPose-1))log.draws++
        else log.wrong++
        if(!log.walk.includes(pose))log.walk.push(pose)
      }
      return draw(g,skin,row,pose,x,y,...rest)
    }
    const sample=()=>{
      if(cp!==state.companion||site!==s.visit.here){castFrame=draw;return}
      const m=s.zone.mapper
      if(prev){
        const dist=Math.hypot(prev.x-cp.x,prev.y-cp.y)
        if(dist>.01){
          log.motion++
          if(m.trace(prev,cp,'move'))log.crossings++
          if(!m.scene.at(cp))log.inside++
          log.max=Math.max(log.max,dist)
          if(!log.poses.includes(cp.movingPose))log.poses.push(cp.movingPose)
        }
      }
      prev={x:cp.x,y:cp.y};requestAnimationFrame(sample)
    }
    sample()
  })
  try{
    await io.use('dw-lark');await io.pick('Come with me');await io.idle()
    const start=await check()
    assert(start.visible&&start.away&&start.body===0&&start.markers===1)
    await io.shot('01-hired')
    await io.press('l');await io.pick('Travel companion')
    await io.pick('A word before')
    await io.pick('Which road')
    await io.shot('01-voice')
    await io.pick('Let’s go');await io.idle()
    assert(await io.f.evaluate(()=>state.story.trailTalk['dw-lark'].road))
    pass('Lark recalls the loading yard to the player')
    await trace()
    await io.room('store',19,13)
    await io.press('Home')
    await io.wait(()=>!followSteps.has(state.companion)&&localRange(player,state.companion)<3.2)
    await io.shot('02-follow')
    const motion=await io.f.evaluate(()=>followerLog)
    assert(motion.motion>=8&&motion.max<18&&motion.crossings===0&&motion.poses.length>=6)
    assert(motion.walk.length>=6&&motion.draws>8&&!motion.wrong&&!motion.inside,JSON.stringify(motion))
    pass('Follower moving at paid stride, no wall crossings or duplicate markers',{motion,start})
    await io.exit('square','square')
    const landing=await check()
    assert(landing.visible&&landing.passable&&!landing.overlap&&landing.where==='mapper-square')
    await command('Wait right')
    const key=await check()
    assert.equal(key.post,'mapper-square')
    await io.exit('works','works')
    const alone=await check()
    assert(!alone.visible&&alone.markers===0)
    await io.quick();await p.reload()
    io=await controls(p,engine,snap)
    const loaded=await check()
    assert.deepEqual(loaded,alone)
    await io.exit('square','square')
    const waiting=await check()
    for(const k of ['id','post','x','y','hp','bag','caps','skin','visible','markers'])assert.deepEqual(waiting[k],key[k],k)
    assert(!waiting.overlap)
    pass('Wait, depart, persist and rejoin on separate cells',{key,waiting})
    await command('follow me again')
    await io.exit('yard','yard')
    const returned=await check()
    assert.equal(returned.post,null)
    assert(returned.visible&&!returned.overlap&&returned.body===0)
    await command('part ways')
    await io.shot('03-back')
    const atHome=await check()
    assert(!atHome.id&&atHome.body===1&&!atHome.away&&!atHome.markers)
    await io.quick();await p.reload();io=await controls(p,engine,snap)
    await io.use('dw-lark')
    await io.pick('Come with me')
    const repeat=await check()
    for(const k of ['bag','hp','caps','skin','id','body','markers'])assert.deepEqual(repeat[k],start[k],k)
    pass('Dismiss, save, load and hire again without copying items',repeat)
  }catch(e){console.error('Context',JSON.stringify(await check().catch(()=>null)),JSON.stringify((await io.read()).last));throw e}
},'game.html')
