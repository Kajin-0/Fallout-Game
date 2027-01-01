'use strict'
// Disposable M01 fixture, no review frames. An off-duty lead and three
// distinct support records exercise shared storage without touching the cast.
const fs=require('node:fs')
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {entry}=require('./settlement_driver.cjs')

function post(){
  const pool=activeGrid().filter(c=>c!==player.cell&&localRange(player,c)<=3&&
    freeGround(c,null)&&!isPointOnExit2274(c)&&!traceChannel(player,c,'move'))
  pool.sort((a,b)=>localRange(player,a)-localRange(player,b))
  const group=['wait','follow','incapacitated','dead'].map((id,i)=>{
    const cell=pool[i]
    if(!cell)throw Error('Need four distinct posts in '+ACTIVE_ZONE_ID)
    const cp={id,name:'Fixture '+id,zoneId:ACTIVE_ZONE_ID,cell,x:cell.x,y:cell.y,dir:2,
      skin:'Jacket',defaultSkin:'Jacket',distance:'medium',maxHP:35,hp:i===3?0:24-i,
      waitingZone:i===0?ACTIVE_ZONE_ID:null,downed:i===2,ko:i===2,dead:i===3,
      bag:{pistol:1,ammo:12+i},weapons:{pistol:{rounds:4+i,ammoType:'ammo'}},
      caps:10+i,playerGiven:{ammo:i+1},weapon:'pistol',defaultWeapon:'pistol'}
    companionStats2274(cp)
    return cp
  })
  state.companion=group[0]
  state.party=group.slice(1)
  syncCompanionMarker2274()
}
async function sample(){
  // Walking routes reserve every party member's destination, including
  // this one. Use the static graph to check which side of a wall it is on.
  const {route}=await import('./mapper/world.mjs')
  const here=companionsPresentHere2274()
  const scene=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene
  return {zone:ACTIVE_ZONE_ID,player:[player.x,player.y],bag:state.bag,
    group:[state.companion,...state.party].map(cp=>{
      const live=here.includes(cp),at=live&&scene.at(cp)
      return {id:cp.id,zone:cp.zoneId,order:cp.waitingZone,position:[cp.x,cp.y],
        separated:!!cp.separated,live,hp:cp.hp,downed:cp.downed,ko:cp.ko,dead:cp.dead,
        goods:[cp.bag,cp.weapons,cp.caps,cp.playerGiven],
        clear:!!at&&at===cp.cell&&at!==player.cell&&!isPointOnExit2274(at)&&
          !traceChannel(player,cp,'move')&&localRange(player,cp)<=3&&
          !!route(player.cell,at)?.length}
    })}
}
boot(async ctx=>{
  const {p,pass,assert,file}=ctx
  const field=JSON.parse(fs.readFileSync(process.argv[3],'utf8'))
  assert.equal(field.location,'field','Supply a settled current M01 field quicksave')
  const driver=await district(p)
  await driver.pick(/^Take /)
  await driver.still()
  const frame=()=>p.frames().find(f=>f.url().includes('/playtest.html'))
  const observe=()=>frame().evaluate(sample)
  const rows=[],errors=[]
  async function matrix(boundary,transition){
    await frame().evaluate(post)
    const before=await observe()
    await transition()
    await p.waitForFunction(()=>frontierTrial.free(),null,{timeout:120000})
    const after=await observe()
    const stored=await p.evaluate(()=>{
      const a=frontierTrial,s=a.convert(JSON.stringify(a.record())).state
      return [s.companion,...s.party].map(c=>[c.id,c.bag,c.weapons,c.caps,c.playerGiven])
    })
    for(const orig of before.group){
      const current=after.group.find(cp=>cp.id===orig.id)
      const travels=orig.id==='follow'&&boundary!=='reload'
      const expected={...orig,zone:travels?after.zone:orig.zone,live:travels||boundary==='reload'&&orig.id!=='dead'}
      const row={boundary,orig,current,arrival:after.player,expected}
      rows.push(row)
      try{
        assert.equal(after.zone===before.zone,boundary==='reload')
        assert.equal(after.group.length,4)
        assert.equal(stored.length,4)
        assert.deepEqual(stored.filter(([id])=>id===orig.id),[[orig.id,...orig.goods]])
        assert.deepEqual(after.bag,before.bag)
        for(const key of ['id','order','zone','live','separated','hp','downed','dead','ko','goods'])
          assert.deepEqual(current[key],expected[key],key)
        if(!travels)assert.deepEqual(current.position,orig.position)
        if(current.live)assert(current.clear,'disconnected or wrong side')
        pass(boundary+' / '+orig.id)
      }catch(e){errors.push([boundary,orig.id,e.message])}
    }
    fs.writeFileSync(file('transitions.json'),JSON.stringify({rows,errors},null,2))
  }
  await matrix('district',()=>driver.ev(()=>{travelToZone('vcDowntown',null,true)}))
  await matrix('reload',()=>p.evaluate(async()=>{
    const a=frontierTrial
    a.write('one')
    await a.resume(a.repo.read('one').record)
  }))
  // Start from a genuine, settled field record. No scripted encounter,
  // edited ruling or road dispatch is required to get to the exit.
  await p.evaluate(save=>frontierTrial.resume(save),field)
  await p.waitForFunction(()=>!!frontierTrial.field&&frontierTrial.free(),null,{timeout:120000})
  await matrix('field',()=>p.evaluate(()=>frontierTrial.home('outerCourtyard')))
  assert.equal(rows.length,12)
  assert.deepEqual(errors,[])
},entry)
