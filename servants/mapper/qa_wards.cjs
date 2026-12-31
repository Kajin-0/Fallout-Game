'use strict'
// Staged papers, no teleport between the two ends of a tested crossing.
// Use ordinary movement, prop and actor clicks on the linked city grids.
const {north}=require('./north_driver.cjs')
const {boot}=require('./checks.cjs')
boot(async ctx=>{
  const {p,assert,pass}=ctx,n=north(ctx)
  const d=await n.desk()
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  const here=()=>d.ev(()=>ACTIVE_ZONE_ID)
  const stage=async(id,permits={})=>{
    await d.ev(([id,s])=>{
      if(modal.open)hide()
      Object.assign(state.story,s)
      travelToZone(id,null,true)
      setYardMode16('command',true)
    },[id,permits])
    await d.still()
    await d.frames(3)
    assert.equal(await here(),id)
  }
  const at=async id=>{
    await d.wait(id=>!modal.open&&!player.moving&&ACTIVE_ZONE_ID===id,id)
    await d.frames(3)
    assert(await d.ev(()=>{
      const z=SERVANTS_ZONES[ACTIVE_ZONE_ID]
      return z.five&&z.mapper.ground===document.getElementById('plate')&&
        z.mapper.scene.cells.includes(player.cell)&&!z.mapper.scene.trace(player,player,'move')
    }),id)
  }
  const cross=async to=>{
    const pair=await d.ev(to=>{
      setYardMode16('move',true)
      const p=SERVANTS_ZONES[ACTIVE_ZONE_ID].exits.find(e=>e.to===to)
      return [p.x,p.y]
    },to)
    await d.cross(...pair,to)
    await at(to)
    await d.ev(()=>setYardMode16('command',true))
    console.log('walked to',to)
  }
  async function walkTo(id){
    const pos=await d.ev(async id=>{
      const z=SERVANTS_ZONES[ACTIVE_ZONE_ID],m=z.mapper
      const obj=z.zoneProps[id],actor=z.zoneActors.find(a=>a.id===id)
      const where=obj?m.approach(obj,player.cell):m.talk(actor,player.cell)
      if(!where)throw Error('No route to '+id)
      setYardMode16('move',true)
      return [where.x,where.y]
    },id)
    if(!await d.ev(([x,y])=>player.x===x&&player.y===y,pos))await d.click(pos)
    await d.still()
    await d.ev(()=>setYardMode16('command',true))
    await d.frames(7)
  }
  async function station(id){
    const map=await d.ev(()=>SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene.map.id)
    const key=map+'-'+id
    // Walk first. Five seconds in motion also consumes a district minute.
    await walkTo('part-'+id)
    const before=await d.ev(()=>state.clockMin)
    await d.visit('part-'+id)
    await d.wait(k=>state.story.townWorks?.[k],key)
    await d.still()
    const next=await d.ev(()=>state.clockMin)
    assert.equal(next,before+1)
    await n.show('at-'+map)
    await d.visit('part-'+id);await d.still()
    assert.equal(await d.ev(()=>state.clockMin),next)
  }
  async function counter(id,item,count){
    await walkTo(id)
    await d.visit(id)
    await d.pick(/trade/i)
    assert(await d.ev(([id,key,n])=>state.merchants['booth-'+id]?.bag[key]===n,[id,item,count]))
    await n.show(id==='shops-bar'?'counter':'counter-'+id)
    await d.key('Escape');await d.frames(3)
    if(await d.ev(()=>modal.open))await d.key('Escape')
    await d.still()
    pass('Local counter and live stock',id)
  }
  const allowed=to=>d.ev(to=>{
    const ok=checkZoneExitAccess({to})
    if(modal.open)hide()
    return ok
  },to)
  async function enterRoom(item,actor=d,inside=false){
    const goal=await actor.ev(async ([item,inside])=>{
      const W=await import('./mapper/world.mjs')
      const z=SERVANTS_ZONES[ACTIVE_ZONE_ID],m=z.mapper,s=m.scene
      const pos=z.zoneProps[item],dest=s.ids.get(inside?item:pos.subject),group=dest.group
      const target=inside?dest.o:pos.goal
      const taken=W.occupancy(s,m.actors()),candidates=W.paths(player.cell,{occupied:taken})
      setYardMode16('move',true)
      // Avoid a door handle over the first hex. Pan the actual camera
      // before hit testing, as a player looking beyond the threshold does.
      const rect=field.getBoundingClientRect()
      panBy26(offsetX+dest.o.x*sceneScale-rect.width/2,offsetY+dest.o.y*sceneScale-rect.height/2)
      await new Promise(requestAnimationFrame)
      const score=c=>Math.hypot(c.x-target.x,c.y-target.y)+candidates.cost.get(c)
      for(const c of s.cells.filter(c=>m.roomAt(c)===group&&candidates.cost.has(c)&&!taken.has(c)).sort((a,b)=>score(a)-score(b))){
        const element=document.elementFromPoint(rect.left+offsetX+c.x*sceneScale,rect.top+offsetY+c.y*sceneScale)
        if(element&&field.contains(element)&&!element.closest('button,.mark'))return [c.x,c.y]
      }
      throw Error('No clear hex in '+group)
    },[item,inside])
    await actor.click(goal);await actor.still()
    await actor.ev(()=>setYardMode16('command',true));await actor.frames(12)
  }
  const kind=process.argv[3]||'all'
  if(kind==='all'||kind==='wards'){
    assert.equal(await allowed('processingAnnex'),false)
    await stage('outerCourtyard')
    assert.equal(await allowed('vcDowntown'),false)
    for(const id of ['vcCouncil','vcCouncilChamber','vcGarden','vcVault8','vcAmenities','vcLaboratory','vcPerimeterRidge','vcOverflowCistern','maintenanceTunnels'])
      assert.equal(await allowed(id),false,id)
    await cross('vcOrchard')
    await station('wheel')
    await cross('outerCourtyard')
    await d.ev(()=>{state.bag.downtownPass=1})
    assert.equal(await allowed('vcDowntown'),true)
    await cross('vcDowntown')
    assert.equal(await allowed('vcVault8'),false)
    assert.equal(await allowed('vcLaboratory'),false)
    pass('Outer farm lane, intake and hidden paths, Inner Gate only with papers and a separate Vault 8 check')
    for(const [zone,key] of [['vcAllocation','box'],['vcGarden','watering'],['vcAmenities','serve-cold']]){
      await cross(zone)
      await station(key)
      if(zone==='vcAmenities'){
        await counter('shops-bar','soda',2)
        await counter('shops-clerk','boxOfNoodles',1)
      }
      await cross('vcDowntown')
    }
    await d.ev(()=>{state.bag.vault8Pass=1})
    await d.visit('vault8Gate');await at('vcVault8')
    await d.visit('serviceLift')
    await d.wait(()=>modal.open && modal.classList.contains('terminal'))
    assert.match(await d.ev(()=>pane.innerText),/LOWER STOPS.*STAFF ONLY/i)
    assert.match(await d.ev(()=>SERVANTS_ZONES.vcVault8.zoneProps.serviceLift.examine),/staff key/i)
    await d.pick(/Disconnect/)
    assert.equal(await here(),'vcVault8')
    await cross('vcLaboratory')
    await station('rinse')
    await counter('lab-work','healingPowder',1)
    await cross('vcVault8')
    await d.visit('vault8ExitDoor');await at('vcDowntown')
    await d.still()
    const session=await n.quick('medical').catch(async e=>{
      console.log('Record refused',await p.locator('#notice').textContent(),await d.ev(()=>[document.hasFocus(),inBattle(),!!motion20,!!gate18]))
      throw e
    })
    await p.reload()
    const next=await n.desk()
    await next.still()
    const check=await n.quick('back')
    assert.equal(check.city.zoneId,'vcDowntown')
    assert.equal(Object.keys(check.state.story.townWorks).length,5)
    assert.deepEqual(check.state.story.townWorks,session.state.story.townWorks)
    assert.deepEqual(check.state.merchants['booth-shops-bar'],session.state.merchants['booth-shops-bar'])
    pass('Five ward machines, reciprocal crossings, counter stock, restricted lift and restart')
  }
  if(kind==='terrace'){
    await d.ev(()=>{state.bag.downtownPass=1})
    await stage('vcDowntown')
    await cross('vcGarden')
    const stops=['radio-set','practice-desk','signal-board','first-gift',
      'glaze-rack','parcel-paper','nest-cot','wash-hot']
    for(const id of stops){
      const item='part-'+id
      await enterRoom(item)
      const here=await d.ev(id=>{
        const m=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper
        return [m.roomAt(player),m.scene.ids.get(id).group]
      },id)
      assert(here[0]&&here[0]===here[1],id+' '+here)
      await d.visit(item)
      await d.still()
      await d.frames(5)
      await n.show(id)
      pass('Citizen and service rooms',id)
    }
    await cross('vcDowntown')
    pass('Return from Apricot Terrace')
  }
  if(kind==='all'||kind==='doors'){
    const a=kind==='all'?await n.desk():d
    for(const [from,id,to,back,choice] of [
      ['outerCourtyard','spittoonDoor','vcSpittoon','spittoonExitDoor'],
      ['outerCourtyard','ridgeTrailProp','vcPerimeterRidge','ridgeExitTrail','Follow the ridge'],
      ['maintenanceTunnels','cisternDoor','vcOverflowCistern','cisternExitDoor','Unlatch'],
      ['vcDowntown','maintenanceDoor','vcMaintenance','maintExitDoor'],
      ['vcCouncil','auctionPodium','vcCouncilChamber','chamberExitDoor']
    ]){
      await a.ev(from=>{
        state.story.downtownCleared=true
        travelToZone(from,null,true)
        setYardMode16('command',true)
      },from)
      await a.still()
      if(id==='auctionPodium'){
        await n.show('council-exterior')
        await enterRoom('rear-3',a,true)
        assert(await a.ev(()=>ACTIVE_ZONE_ID==='vcCouncil'&&
          SERVANTS_ZONES.vcCouncil.mapper.roomAt(player)==='portico'&&!state.story.day3Summoned))
        await n.show('public-gallery')
        pass('The public arcade is still in the plaza. No summons issued.')
      }
      // Test the return in a previously cleared ward. The live brood
      // forces combat on arrival and intentionally suppresses exit controls.
      if(to==='vcOverflowCistern')await a.ev(()=>{
        state.npcCombat??={}
        for(const i of [1,2,3])state.npcCombat['vcOverflowCistern:cisternScorp'+i]={dead:true,hp:0}
      })
      await a.visit(id)
      if(choice)await a.pick(choice)
      await a.wait(to=>!modal.open&&ACTIVE_ZONE_ID===to&&!player.moving,to)
      await n.show('at-'+to)
      await a.visit(back)
      await a.wait(from=>!modal.open&&ACTIVE_ZONE_ID===from&&!player.moving,from)
      pass(id+' and '+back+' through the district dispatcher')
    }
  }
},'frontier.html?f05=1')
