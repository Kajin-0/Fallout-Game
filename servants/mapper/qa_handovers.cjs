'use strict'
// Stage the pack and a reachable starting hex. Use the action menu,
// actual path, reach, confirmation and return. Never call applyItem.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const {cases}=require('../tools/test_handovers.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx,n=north(ctx),d=await n.desk(),got=[],fail=[]
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  const initial=await d.ev(()=>state.story)
  const filter=process.env.GATE_ONLY?.split(',')
  for(const r of cases().sort((a,b)=>a.zone.localeCompare(b.zone))){
    if(filter&&!filter.includes(r.id))continue
    const started=await d.ev(({r,initial})=>{
      hide()
      Object.assign(state,{story:{...initial,...r.story},bag:r.bag,clockMin:620,hands:[null,null],reserved:[0,0],npcCombat:{}})
      if(ACTIVE_ZONE_ID!==r.zone)travelToZone(r.zone,undefined,true)
      const z=SERVANTS_ZONES[r.zone], prop=z.zoneProps?.[r.who]
      const key=r.zone==='processingGate'?r.who:(prop?'zprop:':'zactor:')+r.who
      const actor=resolveTargetById(key)
      const target=actor||prop
      if(!target||target.showWhen&&!target.showWhen()||target.hiddenWhen?.())return {error:'missing '+r.who}
      // Start inside the jail's public corridor when presenting a
      // key through the bars. The road behind it is a district exit.
      const feet=r.who==='prisonerJora'?{x:780,y:510}:target
      const cells=activeGrid().filter(c=>!window.exitAtPoint2274(c)&&localRange(c,feet)>1.7&&localRange(c,feet)<3.1)
      if(feet!==target)cells.sort((a,b)=>Math.abs(a.y-feet.y)-Math.abs(b.y-feet.y))
      const cell=cells.find(c=>!window.traceChannel(c,target,'interact')&&accessiblePath(player.cell,c).length)
        ||cells.find(c=>accessiblePath(player.cell,c).length)
      if(!cell)return {error:'start'}
      Object.assign(player,{cell,x:cell.x,y:cell.y})
      holdNpcPatrol2274?.(r.who,3)
      openYardMenu16(key,240,320,prop)
      const b=[...yardMenuEl16.querySelectorAll('button')].find(b=>b.textContent.includes('Use Item'))
      if(!b)return {error:'menu'}
      b.click()
      return {name:goods[r.item].name,x:player.x,y:player.y}
    },{r,initial})
    if(started.error){fail.push([r.id,started]);continue}
    // The approved pack picker replaced the old list of dialogue replies.
    const choice=d.f.locator('.bag16[data-use-target] .inv-pack [data-loot="'+r.item+'"]')
    if(!await choice.count()){fail.push([r.id,'menu item']);continue}
    assert((await choice.first().getAttribute('aria-label')).startsWith(started.name+', quantity '))
    await choice.first().click()
    await d.frames(3)
    await d.f.waitForFunction(()=>modal.open||(!player.moving&&!motion20&&!gate18),null,{timeout:11000})
    const here=await d.ev(r=>{
      const buttons=[...pane.querySelectorAll('.choices button')]
      const b=buttons.find(b=>b.textContent.includes(r.ask))
      if(!modal.open||!b)return {error:state.history.at(-1),zone:ACTIVE_ZONE_ID,open:modal.open,other:buttons[0]?.textContent?.slice(0,60)}
      const x=player.x,y=player.y
      const target=getNpcCombatant(r.who)||SERVANTS_ZONES[r.zone].zoneProps[r.who]
      return {x,y,distance:localRange(player,target),spent:!!state.story.districtLife.acts[r.id]}
    },r)
    if(here.x==null){fail.push([r.id,here]);console.log('MISSING',r.id,here);continue}
    assert(!here.spent)
    await d.f.locator('.choices button').filter({hasText:r.ask}).first().click()
    assert(await d.ev(id=>state.story.districtLife.acts[id]===1,r.id),r.id)
    if(['washDetail','wrongCell','watchKey','clinicMark','lastBreath','wetTins','seatGlass'].includes(r.id))await n.show('give-'+r.id)
    got.push([r.id,here.distance,Math.round(Math.hypot(here.x-started.x,here.y-started.y))])
    await d.ev(()=>hide())
    await d.still()
  }
  require('node:fs').writeFileSync(ctx.file('give.json'),JSON.stringify({got,fail},null,2))
  console.log('Using',got.length,fail)
  assert.equal(fail.length,0)
  pass('Targeted handovers',{activated:got.length,moved:got.filter(t=>t[2]).length})
},entry)
