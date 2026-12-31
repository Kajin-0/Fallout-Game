'use strict'
// Installed campaign only. Regular input for the first three crossings.
// Later cases explicitly stage restoration, obstruction and access fixtures.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
boot(async({p,pass,assert,snap,open,launchURL})=>{
  let d=await district(p)
  await d.pick(/^Take /);await d.still()
  const local=async(x,y,id)=>{
    // A roving guard can step in front of the cursor after the pan.
    // Issue the same ground order directly for these five interior steps.
    await d.ev(([x,y])=>navigate(SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene.at({x,y}),''),[x,y])
    await d.still()
    assert.deepEqual(await d.ev(()=>[player.x,player.y,ACTIVE_ZONE_ID]),[x,y,id])
  }
  const safe=async id=>{
    await d.wait(id=>ACTIVE_ZONE_ID===id&&!player.moving&&!modal.open,id)
    await d.frames(5)
    assert(await d.ev(()=>{
      const m=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper
      return !isPointOnExit2274(player)&&m.scene.at(player)===player.cell&&!m.trace(player,player,'move')
    }))
  }
  const cross=async id=>{
    const pt=await d.ev(id=>{
      const e=SERVANTS_ZONES[ACTIVE_ZONE_ID].exits.find(e=>e.to===id)
      return [e.x,e.y]
    },id)
    const from=await d.ev(()=>ACTIVE_ZONE_ID)
    await d.cross(...pt,id);await safe(id)
    assert(await d.ev(from=>{
      const e=SERVANTS_ZONES[ACTIVE_ZONE_ID].exits.find(q=>q.to===from)
      const v=toward(player.x-e.x,player.y-e.y)
      return player.dir===(v<3?1:-1)&&player.row===(v<3?v-1:4-v)
    },from))
  }
  // The bunks and the street are one walk. Exercise both sides of
  // the surviving green service crossing with real pointer input.
  assert(await d.ev(()=>!Object.hasOwn(SERVANTS_ZONES,'stacksTenements')&&
    ACTIVE_ZONE_ID==='outerCourtyard'&&SERVANTS_ZONES.outerCourtyard.mapper.buildings))
  await cross('processingGate')
  await cross('outerCourtyard')
  await cross('processingGate')
  pass('Public service lane in both directions with facing and safe arrival')
  // Walk away from the grid, reverse and divert a pending exit order.
  const points=await d.ev(()=>{
    const s=SERVANTS_ZONES.processingGate.mapper.scene
    const cells=s.cells.filter(c=>!isPointOnExit2274(c)&&freeGround(c,player)).sort((a,b)=>b.x-a.x)
    const path=cells.map(c=>accessiblePath(player.cell,c)).find(q=>q?.length===6&&
      q.every(c=>!isPointOnExit2274(c)))
    return path.map(c=>[c.x,c.y])
  })
  for(const i of [1,3,5,3,5])await local(...points[i],'processingGate')
  await d.click(await d.ev(()=>{
    const e=SERVANTS_ZONES.processingGate.exits.find(e=>e.to==='outerCourtyard')
    return [e.x,e.y]
  }))
  await d.wait(()=>player.moving)
  await d.ev(([x,y])=>navigate(SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene.at({x,y}),''),points[4])
  await d.still()
  assert.equal(await d.ev(()=>ACTIVE_ZONE_ID),'processingGate')
  await d.ev(()=>{
    const q=player.cell.near.find(c=>freeGround(c,player))
    state.companion={id:'fixture',name:'Escort',skin:'Jacket',hp:24,maxHP:24,ac:6,dt:0,dr:0,
      bag:{},tactic:'aggressive',weapon:null,zoneId:ACTIVE_ZONE_ID,cell:q,x:q.x,y:q.y,dir:1}
  })
  await cross('outerCourtyard')
  assert(await d.ev(()=>{
    const a=state.companion
    return a.zoneId===ACTIVE_ZONE_ID&&a.cell!==player.cell&&!isPointOnExit2274(a)&&
      SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene.at(a)===a.cell
  }))
  pass('Companion followed onto a separate legal tile')
  await d.ev(()=>{state.companion=null;syncCompanionMarker2274()})
  await cross('processingGate')
  pass('Redirect, deliberate exit, immediate return and clear landings')
  const audit=await d.ev(()=>{
    let tested=0,cells=0,backs=0,aims=0
    const errors=[]
    for(const z of Object.values(SERVANTS_ZONES)){
      if(!z.five||!z.crossings)continue
      travelToZone(z.id,null,true)
      const m=z.mapper
      for(const e of z.exits){
        ++tested
        for(const c of e.tiles){
          ++cells
          if(exitAtPoint2274(c)!==e||!m.cells.includes(c))errors.push([e.id,c.x,c.y])
        }
        for(const c of [e.tiles[0],m.scene.at(e),e.tiles.at(-1)]){
          const target=nearestExitCell2274(e,c)
          if(!target||!e.tiles.includes(target))errors.push([z.id,e.id,'unroutable'])
          else ++aims
        }
        if(!e.to)continue
        const dest=SERVANTS_ZONES[e.to],land=dest.landingFrom(z.id)
        if(!land||dest.exits.some(ex=>ex.hexes.some(h=>String(h)===String(land))))errors.push([z.id,e.id,'return'])
        else ++backs
      }
    }
    const downtown=SERVANTS_ZONES.vcDowntown
    const folded=['vcAmenities','vcAllocation']
    for(const id of folded){
      if(!downtown.continuous.includes(id)||downtown.exits.some(e=>e.to===id)||
        !SERVANTS_ZONES[id].exits.some(e=>e.to==='vcDowntown'))errors.push([id,'legacy direction'])
    }
    return {tested,cells,backs,aims,errors,folded:folded.length}
  })
  assert.deepEqual(audit.errors,[])
  assert.equal(audit.tested+audit.folded,17)
  assert.equal(audit.backs+audit.folded,16)
  pass('Installed city centres, tested cells and reverse landings',audit)
  await d.ev(()=>travelToZone('processingGate',null,true))
  await d.still()
  const fixture=await d.ev(()=>{
    const z=SERVANTS_ZONES.processingGate,e=z.exits.find(e=>e.to==='outerCourtyard')
    const m=z.mapper,actors=m.actors
    m.actors=()=>[...actors(),{x:e.x,y:e.y,hp:8}]
    const alt=nearestExitCell2274(e,e)
    m.actors=actors
    const c=e.tiles[0],from=c.near.find(n=>!isPointOnExit2274(n))||c.near[0]
    const forced=pushCell16({x:2*from.x-c.x,y:2*from.y-c.y},from,1)
    return [alt!==m.scene.at(e)&&e.tiles.includes(alt),!forced.moved||!isPointOnExit2274(forced.cell)]
  })
  assert.deepEqual(fixture,[true,true])
  pass('Occupied centre rerouted within the same grid and knockback kept off the grid')
  await d.ev(()=>{
    const z=SERVANTS_ZONES.processingGate,e=z.exits.find(e=>e.to==='outerCourtyard')
    travelToZone(z.id,[e.x,e.y],true)
  })
  await d.frames(14)
  assert(await d.ev(()=>isPointOnExit2274(player)&&ACTIVE_ZONE_ID==='processingGate'))
  await d.key('F6')
  await p.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith('.quick')))
  p=await open({},true);await p.goto(launchURL);d=await district(p)
  await d.still();await d.frames(15)
  assert(await d.ev(()=>isPointOnExit2274(player)&&ACTIVE_ZONE_ID==='processingGate'))
  await cross('outerCourtyard')
  pass('Restored endpoint stayed put after a cold restart and obeyed a fresh crossing')
  await d.ev(()=>{
    const z=SERVANTS_ZONES.outerCourtyard
    travelToZone(z.id,z.landingFrom('vcDowntown'),true)
  })
  await d.frames(7)
  // Click beyond the leading edge. Follow the ordinary movement graph,
  // including the paid prefix of a combat route, up to FIRST contact.
  const aim=await d.ev(()=>{
    const z=SERVANTS_ZONES.outerCourtyard,e=z.exits.find(e=>e.to==='vcDowntown')
    let closest
    for(const tile of e.tiles){
      const path=accessiblePath(player.cell,tile)
      const i=path.findIndex(c=>e.tiles.includes(c))
      if(i<1||i===path.length-1||Math.abs(tile.x-player.x)>550||Math.abs(tile.y-player.y)>315)continue
      if(!closest||i+1<closest.cost)closest={end:[tile.x,tile.y],first:[path[i].x,path[i].y],cost:i+1}
    }
    return closest
  })
  assert(aim)
  assert.notDeepEqual(aim.first,aim.end)
  await d.click(aim.end);await d.wait(()=>!player.moving);await d.frames(6)
  const gate=await d.ev(()=>[ACTIVE_ZONE_ID,player.x,player.y,modal.open])
  assert.deepEqual(gate,['outerCourtyard',...aim.first,true])
  pass('No papers, no transfer or free reposition',gate)
  // Stage the same approach on an ordinary player combat turn. There
  // must be exactly one charge for the walk and no search or arrest.
  const start=await d.ev(()=>{
    hide()
    const z=SERVANTS_ZONES.outerCourtyard
    travelToZone(z.id,z.landingFrom('vcDowntown'),true)
    const e=z.exits.find(e=>e.to==='vcDowntown')
    startCombat();setYardMode16('move',true)
    return {ap:state.combat.ap,steps:accessiblePath(player.cell,z.mapper.scene.at(e)).length}
  })
  assert(start.steps>0&&aim.cost<=start.ap)
  await d.click(aim.end);await d.still();await d.frames(7)
  const blocked=await d.ev(()=>[ACTIVE_ZONE_ID,inBattle(),state.combat.turn,state.combat.ap,
    player.x,player.y,modal.open,state.story.imprisoned||false])
  assert.deepEqual(blocked,['outerCourtyard',true,'player',start.ap-aim.cost,...aim.first,false,false])
  pass('Refused combat exit retained the player turn and charged only movement',blocked)
},'frontier.html?m01=1',true)
