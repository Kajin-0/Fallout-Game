'use strict'
// Fresh departure at each eligible hub. Only the setup and aim dice are
// controlled. Use real travel, pointer selection, AP and the normal clock.
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const {controls,playerDice}=require('./field_driver.cjs')
const entry='frontier.html?dev=1&m01=1'
const itinerary={
  steam:['city','gecko',227407],
  grass:['city','gecko',227612],
  rooters:['city','modoc',227438],
  talons:['reno','depot',227422],
  adult:['reno','depot',227596]
}
const name=process.argv[3]||'steam'
// Optional facing fixture only. Keep the campaign's normal ticket, rolls,
// pointer, movement, award and cold-restart assertions in both cases.
const rear=process.argv[4]==='rear'&&name==='steam'
boot(async({p,assert,pass,snap,engine,open,url,file})=>{
  const [from,to,seed]=itinerary[name]
  const d=await district(p,snap)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{
    state.story.act1Outcome='scandal';state.caps=100
    Object.assign(state.bag,{pistol:1,ammo:2})
    equip(state,'pistol',0);state.active=0;state.profile.skills.smallGuns=140
    Object.assign(weaponState('pistol'),{rounds:10,ammoType:'ammo',gunMode:1})
  })
  await p.evaluate(async({seed,from,to})=>{
    const a=frontierTrial
    a.testWire()
    const r=a.active.road
    r.seed=seed
    if(from!=='city'){
      r.known[from]=r.known[to]=true
      r.visits[from]=1
      await a.enter(a.root.routes.sites[from].map,from)
    }
  },{seed,from,to})
  if(from!=='city')await engine(p)
  const key=k=>p.keyboard.press(k),click=s=>p.locator(s).first().click()
  await key('F2');await click('#survey [data-post="'+to+'"] text')
  await click('#go');await click('#coverMiles')
  await p.waitForFunction(()=>frontierTrial.active.road.trip?.calls.some(c=>['warned','at'].includes(c.state)),null,{timeout:55000})
  const call=await p.evaluate(()=>frontierTrial.active.road.trip.calls[0])
  pass('Ticket',call);assert.equal(call.family,name==='adult'?'talons':name==='grass'?'grain':name)
  if(name==='grass')assert.equal(call.company,'grass')
  await require('./stop_driver.cjs')(p)
  await p.waitForFunction(()=>window.frontierTrial?.field?.map.range&&!document.querySelector('#road').open,null,{timeout:65000})
  const io=await controls(p,engine,snap),f=io.f
  const ready=async()=>{await io.wait(()=>canManage()||state.hp<=0,null,75000);await io.frames(4)}
  await ready()
  const proof=await f.evaluate(()=>{
    const population=getZoneHumanCombatants(),c=state.combat,old=c.action
    // The pipeline stop has two shift workers alongside the same gecko.
    // Check them independently. Target only wildlife in this fixture.
    const actors=population.filter(t=>!mapperSession.sides.spec(t).bystander)
    const travelers=population.filter(t=>mapperSession.sides.spec(t).bystander)
    for(const t of travelers){
      if(t.hostile||t.weapon||t.isWild||!sheetCast.sample(t))throw Error('invalid passer')
    }
    const rows=['idle','walk','attack','hit','fall','down']
    const board=document.createElement('canvas')
    const samples=[...new Map(actors.map(t=>[t.name,t])).values()]
    board.width=6*300;board.height=rows.length*240*samples.length
    const g=board.getContext('2d')
    const records=[]
    try{
      for(const [j,t] of samples.entries()){
        if(!t.isWild||freeGround(t.cell,player)||t.caps||Object.keys(t.loot).length)throw Error('field binding')
        const info={name:t.name,hp:t.hp,ac:t.ac,ap:t.apMax,xp:t.xp,scale:t.scale,ink:[],keys:[]}
        for(const [i,key] of rows.entries())for(let dir=0;dir<6;dir++){
          const test={...t,dir,dead:i>=4,hitT:i===3?.24:0,fallT:i===4?.12:1}
          c.action={kind:i===1?'npcMove':i===2?'npcPunch':'wait',attacker:test,span:.76,t:.27,wind:.26}
          const x=dir*300+150,y=(i+j*rows.length)*240+186
          const bank=t.skin==='Mantis'?sheetCast:roadFauna
          const cell=bank.sample(test),b=bank.box(test)
          bank.draw(test,x,y,g)
          const a=g.getImageData(x-150,y-186,300,240).data
          let n=0
          for(let k=3;k<a.length;k+=4)if(a[k]>64)n++
          if(n<90||b.top>0||b.top+b.h<0||!bank.contains(test,t.x+b.left+b.w/2,t.y+b.top+b.h/2)||
             bank.contains(test,t.x+b.left-8,t.y))throw Error('selection or grounding '+key+' '+dir)
          if(i===0)info.ink.push(n)
          if(!dir)info.keys.push(cell.name)
          g.fillStyle='#a3987e';g.fillText(t.name+' / '+cell.name+' / '+dir,x-140,y+39)
        }
        records.push(info)
      }
    }finally{c.action=old}
    return {records,board:board.toDataURL(),population:actors.map(t=>t.skin),
      bystanders:travelers.map(t=>t.skin).sort()}
  })
  require('node:fs').writeFileSync(file(name+'.png'),Buffer.from(proof.board.split(',')[1],'base64'))
  pass('Six-way field registrations',proof.records)
  assert.deepEqual(proof.bystanders,name==='steam'?['Settler','VaultWorker']:[])
  if(name==='steam')assert.deepEqual(proof.population,['Gecko'])
  if(name==='grass')assert.deepEqual(proof.population,['Mantis','Mantis','Mantis'])
  if(name==='talons'){
    const [small,big]=proof.records
    for(const k of ['hp','ap','ac','scale','xp'])assert(small[k]<big[k])
    assert(small.ink.every((v,i)=>v<big.ink[i]*.4))
  }
  await snap('field')
  const options=await f.evaluate(()=>getZoneHumanCombatants().filter(t=>t.isWild).map(t=>({id:t.id,young:t.young,
    clear:!window.traceChannel(player,t,'shot')&&!window.traceChannel(player,t,'sight'),dist:localRange(t,player)})))
  pass('Sight',options)
  if(name==='adult'){
    // Walk into defended ground instead of shooting from an exit. Detection
    // may interrupt a path, so wait for initiative rather than arrival.
    const step=await f.evaluate(async()=>{
      const W=await import('./mapper/world.mjs'),m=mapperSession.zone.mapper,t=getZoneHumanCombatants()[0]
      const occupied=W.occupancy(m.scene,m.actors())
      const near=[...W.paths(player.cell,{occupied}).cost].find(([q,cost])=>cost&&freeGround(q,null)&&
        localRange(q,t)<3.5&&!m.trace(q,t,'sight')&&!m.trace(q,t,'interact'))
      const original=roadsideAction
      window.claws=[]
      window.pursuit=[]
      roadsideAction=(e,...args)=>{
        const before=state.combat.enemyAP
        const team=mapperSession.sides
        const item={ap:before,e:[e.x,e.y],p:[player.x,player.y],cell:[player.cell.x,player.cell.y],
          watch:e.watch,leash:localRange(team.spec(e),e),near:e.cell.near.includes(player.cell),
          legal:team.legal(e,player),blocked:!!m.trace(e,player,'interact')}
        const result=original(e,...args),c=state.combat,a=c.action
        item.action=a?.kind;pursuit.push(item)
        if(a?.kind==='npcPunch'&&a.attacker===e)
          claws.push({cost:before-c.enemyAP,near:e.cell.near.includes(player.cell),
            wall:!!m.trace(e,player,'interact'),damage:a.pending.damage})
        return result
      }
      return [near[0].col,near[0].row]
    })
    await io.click(step,false)
    await io.wait(()=>inBattle())
    for(let i=0;i<4;i++){
      await ready()
      const q=await f.evaluate(()=>({hits:claws,steps:pursuit,hp:state.hp,round:state.combat.round,last:state.history.slice(-3)}))
      pass('Threat',q)
      if(q.hits.length||q.hp<=0)break
      await key('Space')
      await io.wait(n=>!inBattle()||state.hp<=0||state.combat.round>n,q.round,60000)
    }
    const hits=await f.evaluate(()=>claws)
    assert(await f.evaluate(()=>pursuit.every(s=>s.p[0]===s.cell[0]&&s.p[1]===s.cell[1])&&
      player.x===player.cell.x&&player.y===player.cell.y))
    assert(hits.length&&hits.every(a=>a.near&&!a.wall&&a.cost===3))
    await snap('adult')
    return
  }
  const wants=t=>name!=='talons'||t.young
  const target=options.find(t=>t.clear&&wants(t))||options.find(wants)
  assert(target)
  if(!target.clear){
    const step=await f.evaluate(async id=>{
      const W=await import('./mapper/world.mjs'),m=mapperSession.zone.mapper,t=getNpcCombatant(id)
      const occupied=W.occupancy(m.scene,m.actors())
      for(const [q,cost] of W.paths(player.cell,{occupied}).cost){
        if(!cost||!freeGround(q,null)||m.trace(q,t,'shot')||m.trace(q,t,'sight'))continue
        if(getZoneHumanCombatants().some(e=>e.isWild&&localRange(q,e)<=mapperSession.sides.spec(e).reach+.5))continue
        return [q.col,q.row]
      }
    },target.id)
    pass('Walk to clear firing lane',step)
    assert(step);await io.walk(...step,false);await ready()
  }
  const roll=await f.evaluate(id=>{
    const t=getNpcCombatant(id),m=mode18('pistol',t)
    for(let k=1;k<50000;k++){
      let seed=k
      const hit=weaponStrike(m,'body',state.profile,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),t)
      if(hit.damage>=t.hp)return k
    }
    return 1
  },target.id)
  if(rear)await f.evaluate(id=>{
    const t=getNpcCombatant(id)
    t.dir=toward(t.x-player.x,t.y-player.y)
  },target.id)
  await playerDice(f,roll)
  const shoot=async()=>{
    if(!await f.evaluate(()=>yardMode16==='attack'||field.classList.contains('attack-mode')))await f.locator('#slot').click()
    await io.click(target.id,false)
    await f.locator('[data-part="body"]').waitFor()
    await snap('aim')
    assert.equal(await f.locator('[data-part]').count(),1)
    await f.locator('[data-part="body"]').click()
    await io.wait(()=>!modal.open&&!gate18&&!state.combat.action&&!motion20,null,40000)
    await ready()
  }
  const read=()=>f.evaluate(id=>{
    const t=getNpcCombatant(id)
    return {hp:t.hp,dead:t.dead,corpse:(t.skin==='Mantis'?sheetCast:roadFauna).sample(t).name,xp:state.xpEarned,ammo:state.rounds,
      turn:state.combat.round,live:inBattle(),self:state.hp,last:state.history.slice(-2)}
  },target.id)
  await shoot()
  let q=await read()
  pass('Aimed hit',q)
  assert(q.ammo<10&&q.hp<proof.records[0].hp)
  for(let i=0;i<3&&!q.dead&&q.self>0;i++){
    if(q.live){
      await key('Space')
      await io.wait(n=>!inBattle()||state.hp<=0||state.combat.round>n,q.turn,85000)
      await ready()
    }
    if(await f.evaluate(()=>state.hp>0))await shoot()
    q=await read();pass('Next round',q)
  }
  await io.frames(15)
  q=await read();pass('Terminal',q);await snap('outcome')
  assert(q.dead&&q.corpse===(name==='grass'?'Down':'down')&&q.xp===proof.records[0].xp+(call.bypass?100-call.detection.skill:0))
  const landing=id=>{
    const t=getNpcCombatant(id),paint=roadFauna.sample(t,true)
    return [t.faceDown,t.downDir,paint.name,!!window.roadModels?.stats().clips.includes('downFront')]
  }
  const placed=rear?await f.evaluate(landing,target.id):null
  if(rear){
    assert(placed[0]&&placed[1]>=0&&placed[1]<6&&placed[2]==='downFront'&&placed[3])
  }
  if(name!=='steam'&&name!=='grass')return
  if(q.live){await key('Enter');await io.idle()}
  await key('F6')
  const before=await p.evaluate(()=>frontierTrial.record())
  p=await open({},true)
  await p.goto(new URL(entry,url).href)
  await p.waitForFunction(()=>window.frontierTrial?.field?.map.range&&!document.querySelector('#road').open,null,{timeout:90000})
  const after=await engine(p)
  const loaded=await p.evaluate(()=>frontierTrial.record())
  assert.deepEqual(loaded.road.trip,before.road.trip)
  assert.equal(loaded.state.xpEarned,before.state.xpEarned)
  assert(await after.evaluate(id=>{
    const t=getNpcCombatant(id)
    const grounded=t.skin==='Mantis'?sheetCast.sample(t).name==='Down':roadFauna.sample(t).name==='down'
    return t.dead&&t.isWild&&t.xpGiven&&grounded&&freeGround(t.cell,player)&&
      getZoneHumanCombatants().every(u=>!mapperSession.sides.spec(u).bystander||!u.hostile)
  },target.id))
  if(rear){
    assert.deepEqual(await after.evaluate(landing,target.id),placed)
    pass('Rear landing and prepared model after cold restart',placed)
  }
  pass('Cold restart, same ticket, corpse and XP')
},entry,true)
