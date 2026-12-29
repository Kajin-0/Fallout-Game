'use strict'
// Browser-only input for the installed game. Read the camera and the marker
// rectangles, pan the camera if necessary, then send ordinary pointer events.
// No teleport, inventory edits, quest edits or replacement simulation clock.
const assert=require('node:assert/strict')
async function controls(p,engine,snap,track=console.log){
  const f=await engine(p)
  const press=k=>p.keyboard.press(k)
  const wait=(test,value,timeout=29000)=>f.waitForFunction(test,value,{timeout})
  const frames=(n=2)=>f.evaluate(n=>new Promise(resolve=>{
    const next=()=>--n<=0?resolve():requestAnimationFrame(next)
    requestAnimationFrame(next)
  }),n)
  const read=()=>f.evaluate(()=>{
    const s=mapperSession,v=s.visit,z=s.zone
    return {id:v.here,at:[player.cell.col,player.cell.row],group:z.mapper.roomAt(player),
      health:state.hp,cash:state.caps,ammo:state.rounds,weapon:state.hands[0],bag:state.bag,xp:state.xpEarned,
      minute:state.clockMin,level:state.profile.level,flags:v.flags,jobs:v.journal,standing:v.standing,keys:v.tokens,
      seen:v.seen,dead:v.deaths,doors:s.area.doors,shops:state.merchants,boxes:s.area.containers,travel:s.telemetry.trips,
      errors:s.telemetry.errors,combat:inBattle(),movement:!!player.moving,
      last:state.history.slice(-3),options:modal.open?[...document.querySelectorAll('.choices button')].map(n=>n.textContent):[]}
  })
  const idle=async()=>{await wait(()=>mapperSession.api.free()&&!mapperSession.busy);await frames()}
  const shot=name=>snap(name,p)
  const pick=async text=>{
    await wait(()=>modal.open)
    if(text==='Take All'){
      await wait(()=>!modal.classList.contains('opening2274'))
      await f.locator('.loot22 .take').click()
      return frames()
    }
    const button=f.locator('.choices button').filter({hasText:text}).first()
    if(!await button.count())throw Error('Missing '+text+' in '+JSON.stringify((await read()).options))
    track('choice',String(text))
    await button.click()
    await frames()
  }
  const renderPoint=async (target,pan)=>{
    return f.evaluate(async({target,pan})=>{
      const rect=field.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2
      const s=mapperSession.zone.mapper.scene
      const h=Array.isArray(target)?s.byHex.get(target.join(',')):null
      const btn=typeof target==='string'?document.querySelector('[data-zone-prop="'+target+'"]'):null
      if(!btn&&!h)throw Error('Missing target on '+mapperSession.visit.here+' · '+target)
      function at(){
        const r=(btn||document.getElementById('plate')).getBoundingClientRect()
        if(btn&&!r.width)throw Error('Hidden marker · '+target)
        return {x:r.left+(h?h.x*sceneScale:r.width/2),y:r.top+(h?h.y*sceneScale:r.height/2),
          w:h?31*sceneScale:r.width*.43,h:h?11*sceneScale:r.height*.43}
      }
      let t=at()
      if(pan&&(t.x<82||t.y<82||t.x>2*cx-82||t.y>2*cy-82)){
        panBy26(t.x-cx,t.y-cy)
        t=at()
      }
      // A patrolling resident may temporarily cover a legal floor target.
      // Wait for actual clearance. A stationary obstruction fails immediately.
      const until=performance.now()+6000
      while(true){
        const hit=[]
        for(const i of [0,.43,-.43,.92,-.92])for(const j of [0,.43,-.43,.92,-.92]){
          const x=t.x+t.w*j,y=t.y+t.h*i
          if(x<19||y<19||x>rect.right-19||y>rect.bottom-19)continue
          const element=document.elementFromPoint(x,y)
          if(element&&(btn?element===btn:field.contains(element)&&!element.closest('button,.mark')&&activeNearest(h.x+(x-t.x)/sceneScale,h.y+(y-t.y)/sceneScale)===h))return {x,y}
          hit.push(element?.dataset.zoneProp||element?.id)
        }
        const transient=mapperSession.map.actors?.some(a=>hit.includes(a.id)&&(a.ai==='wander'||a.patrol?.length||a.shifts?.length&&getNpcCombatant(a.id)?.movingPose))
        if(!transient||performance.now()>=until)
          throw Error('No pointer access to '+target+' · '+JSON.stringify(t)+' covered by '+[...new Set(hit)])
        await new Promise(requestAnimationFrame)
        t=at()
      }
    },{target,pan})
  }
  async function acquire(target){
    await frames()
    await renderPoint(target,true)
    await frames()
    // The preview places a toolbar above the same game iframe.
    const box=await p.locator('iframe').boundingBox()
    const at=await renderPoint(target,false)
    return [box.x+at.x,box.y+at.y]
  }
  async function click(target,run=true,point){
    track('field',target)
    const xy=point||await acquire(target)
    if(run)await p.keyboard.down('Shift')
    try{await p.mouse.click(...xy)}
    finally{if(run)await p.keyboard.up('Shift')}
  }
  async function walk(col,row,run=true,point){
    await click([col,row],run,point)
    await wait(([x,y])=>!player.moving&&player.cell.col===x&&player.cell.row===y,[col,row])
    await frames()
  }
  async function room(group,col,row){
    await walk(col,row)
    await wait(g=>mapperSession.zone.mapper.reveal.get(g)===1,group)
    assert.equal((await read()).group,group)
  }
  async function inside(group,run=true){
    // A resident under an intact roof has no remote hit box. Pick a
    // genuinely walkable square through an open door before targeting.
    const candidates=await f.evaluate(async group=>{
      const W=await import('./mapper/world.mjs')
      const m=mapperSession.zone.mapper,scene=m.scene
      if(m.roomAt(player)===group)return []
      const occupied=W.occupancy(scene,m.actors())
      const path=W.paths(player.cell,{occupied})
      const options=scene.cells.filter(c=>m.roomAt(c)===group&&path.cost.has(c)&&!occupied.has(c))
      if(!options.length)throw Error('No open door onto '+group)
      return options.sort((a,b)=>path.cost.get(a)-path.cost.get(b)).map(c=>[c.col,c.row])
    },group)
    let reason
    for(const cell of candidates){
      // A moving silhouette or door target can cover the first choice
      // while the camera settles. Check again before selecting the cell.
      // Once dispatched, a click must really land and enter the room.
      let point
      try{point=await acquire(cell);reason=null}
      catch(e){
        if(!e.message.includes('No pointer access to '))throw e
        reason=e;continue
      }
      await walk(...cell,run,point)
      break
    }
    if(reason)throw reason
    await wait(g=>mapperSession.zone.mapper.reveal.get(g)===1,group)
    assert.equal((await read()).group,group)
  }
  async function use(id,run=true){
    await click(id,run)
    await wait(()=>modal.open)
    await frames()
  }
  async function exit(id,map){
    await click('way-'+id)
    // Full sheets can exceed a hundred running hexes. Keep the same
    // success condition and allow the actual locomotion to finish.
    const wide=await f.evaluate(()=>!!mapperSession.map.survey)
    await wait(key=>mapperSession.visit.here===key&&!mapperSession.busy,map,wide?105000:29000)
    await frames()
    const data=await read()
    assert.equal(data.id,map)
    assert.deepEqual(data.errors,[])
  }
  async function door(id,expected=true){
    const wide=await f.evaluate(()=>!!mapperSession.map.survey)
    await click('part-'+id)
    await wait(([key,open])=>mapperSession.zone.mapper.scene.ids.get(key).o.door.open===open,[id,expected],wide?105000:29000)
    await idle()
  }
  const quick=async()=>{
    await idle()
    await press('F6')
    await p.locator('#notice').filter({hasText:'Quick save'}).waitFor()
  }
  // Work out whether a normal player could move up and still fire.
  // Return a legal hex for the pointer. Keep the original simulation in
  // charge of the steps, the AP budget and the actual line of fire.
  async function lane(id){
    return f.evaluate(async id=>{
      const W=await import('./mapper/world.mjs')
      const t=getNpcCombatant(id),m=mapperSession.zone.mapper
      const wall=m.trace(player,t,'shot')
      const near=localRange(player,t)<=2
      if(!wall&&near&&!m.trace(player,t,'cover'))return {}
      const occupied=W.occupancy(m.scene,m.actors())
      const budget=state.combat.ap-5
      const fieldRect=field.getBoundingClientRect(),plate=document.getElementById('plate').getBoundingClientRect()
      const choices=[]
      for(const [c,cost] of W.paths(player.cell,{limit:budget,occupied}).cost){
        if(!cost||m.trace(c,t,'shot')||!freeGround(c,null))continue
        const x=plate.left+c.x*sceneScale,y=plate.top+c.y*sceneScale
        if(x<25||y<25||x>fieldRect.right-25||y>fieldRect.bottom-25)continue
        const el=document.elementFromPoint(x,y)
        if(!el||el.closest('button,.mark'))continue
        const merit=cost*.18+localRange(c,t)+(m.trace(c,t,'cover')?.opacity||0)*12
        choices.push({merit,cost,cell:[c.col,c.row]})
      }
      choices.sort((a,b)=>a.merit-b.merit)
      return {wall:wall?.id,step:choices[0]}
    },id)
  }
  async function flank(step,id){
    const budget=await f.evaluate(()=>state.combat.ap)
    for(let n=0;n<3&&await f.evaluate(()=>yardMode16!=='move');n++){
      await f.locator('#field').click({button:'right',position:{x:260,y:240}})
      await frames(3)
    }
    await walk(...step.cell,false)
    await wait(()=>canManage())
    const at=await f.evaluate(id=>({ap:state.combat.ap,stopped:!!window.traceChannel(player,getNpcCombatant(id),'shot')}),id)
    assert(!at.stopped&&at.ap===budget-step.cost,'Move must pay its actual cost and clear the shot')
    await f.locator('#slot').click();await frames()
  }
  return {p,f,press,read,shot,pick,wait,frames,idle,walk,room,inside,click,exit,use,door,quick,lane,flank}
}
// Use the existing optional RNG argument. Camera duration, dust and sound
// vary by host and would consume a different number of draws from Math.random.
// Only the player's attack dice get this stream. Leave all rules intact.
async function playerDice(f,seed){
  await f.evaluate(s=>{
    const roll=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
    const original=weaponStrike
    weaponStrike=(mode,part,profile,random,target)=>original(mode,part,profile,roll,target)
  },seed)
}
module.exports={controls,playerDice}
