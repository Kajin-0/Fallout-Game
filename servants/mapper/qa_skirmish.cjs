'use strict'
// Controlled encounter matrix in an isolated developer page. Real field,
// strike, counter, movement, AP, reaction and handoff functions. Consecutive
// 50 ms simulation steps, without running a display frame between decisions.
// Use qa_conduct, qa_squad, qa_encounter and the films for wall-clock play.
const {boot}=require('./checks.cjs')
const {entry,studio}=require('./settlement_driver.cjs')
const fs=require('node:fs')
const places=['ambush','flour','inspection','axle','rats']
const gears=['pistol','huntingRifle','smg10',null]
const suits=[null,'jacket','combat']
const speeds=[4,11]
// Fix all dice including fumbles and critical hits inside the synchronous
// fixture only. All RNG hooks and effects stay in this disposable tab.
async function run({map,gears,suits,seeds,lines,stage,against,capped}){
  const S=mapperSession,Z=S.zone.mapper,grid=Z.scene
  const W=await import('./mapper/world.mjs')
  const contacts=()=>getZoneHumanCombatants().filter(t=>!t.dead)
  // Engage both patrol members in the inspection scenario. Leave the
  // relief driver at the broken axle neutral and count collateral injury.
  const list=contacts().filter(t=>t.hostile||map==='inspection'||against?.includes(t.id))
  if(!list.length||against?.some(id=>!list.find(t=>t.id===id)))throw Error('Missing opposition · '+map)
  for(const t of list){t.hostile=true;t.watch=false}
  const hours=state.clockMin
  const basic=duelSnapshot(),spares=structuredClone(S.visit)
  // Freeze the M01 *fixture* coordinates when the runtime range rule changes.
  const placement=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.32)/84
  const validCells=grid.cells.filter(c=>c.near.length>1&&list.every(e=>placement(c,e)>1.1))
  const starts=[],indices=new Set()
  // Keep candidates on connected free cells. Exercise a wall, a clear
  // close approach and longer approach angles, including low protection.
  for(let i=0;i<lines;i++){
    const angle=(i*2.39996+.41),d=[4,2,9,5,7][i%5]
    const center=list[0],goal={x:center.x+84*Math.cos(angle)*d,y:center.y+62*Math.sin(angle)*d}
    const score=c=>{
      const blocked=!!Z.trace(c,center,'shot'),shelter=!!Z.trace(c,center,'cover')
      return placement(c,goal)+(i===0?!blocked*14:i===4?(!shelter||blocked)*12:blocked*14)
    }
    const cell=validCells.map(c=>[score(c),c]).sort((a,b)=>a[0]-b[0]).find(([,c])=>!indices.has(c)&&W.route(c,player.cell))[1]
    indices.add(cell);starts.push(cell)
  }
  const rows=[],before=Math.random,sound=audio.play,oldTrace=window.mechanicsTrace2274
  const ammoTypes=new Set(Object.values(goods).flatMap(g=>g.weapon?.ammo||[]))
  const supply=people=>people.reduce((sum,t)=>sum+(t.rounds||0)+
    Object.values(t.weapons||{}).reduce((n,m)=>n+(m.rounds||0),0)+
    Object.entries(t.loot||{}).reduce((n,[k,v])=>n+(ammoTypes.has(k)?v:0),0),0)
  const loose=()=>state.drops.flatMap(d=>d.loads||[]).reduce((v,l)=>v+(l.rounds||0),0)

  // Device-dependent audio synthesis uses pitch noise. Keep that draw
  // on the browser's original source so an audio unlock cannot change dice.
  audio.play=function(...args){
    const current=Math.random
    try{Math.random=before;return sound.apply(this,args)}
    finally{Math.random=current}
  }
  let seed=0
  const dice=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const test=g=>{if(!g)throw Error('Invalid combat state · '+JSON.stringify(rows.at(-1)))}
  function ready(){
    Object.assign(S.visit,structuredClone(spares))
    state.clockMin=hours
    state.combat.checkpoint=basic
    restoreDuel()
    test(inBattle()&&canManage())
  }
  function trial(pos,id,suit,index,loadout){
    const time=performance.now(),limit=capped?32:8
    seed=(227404+index*139+pos*3271+map.length*99991)>>>0
    const salt=seed
    const original=capped?.find(r=>r.seed===salt&&r.id===(id||'punch')&&r.suit===(suit||'suit')&&r.pos===pos)
    if(capped&&!original)return
    ready()
    seed=salt
    const cell=starts[pos]
    Object.assign(player,{x:cell.x,y:cell.y,cell})
    const c=state.combat
    state.hp=state.maxHP=loadout?.health||38
    const spec=id&&goods[id].weapon
    const loaded=spec?Math.min(spec.capacity,loadout?.load??(spec.burst?16:7)):0
    const stock=spec?.ammo?.[0],spare=spec?(loadout?.stock??4):0
    state.bag={}
    if(suit){state.bag[suit]=1;wear(state,suit)}
    if(id){
      state.bag[id]=1
      state.bag[stock]=spare
      equip(state,id,0)
      Object.assign(weaponState(id),{rounds:loaded,ammoType:stock,gunMode:spec.burst?3:0})
    }
    state.active=0
    test(state.armor===suit&&handAction(state)===(id||'punch'))
    let guards=0,ap=0,enemyShots=0,used=0,moves=0,covered=0,badShots=0,tries=0,hits=0,shots=0
    let jamLost=0,spent=0,sim=0,ticks=0,action,paid,enemyCost=0,fills=0
    let last=player.cell
    const all=contacts(),enemies=all.filter(t=>t.hostile),locals=all.filter(t=>!t.hostile)
    const startRange=Math.round(10*localRange(player,enemies[0]))/10
    const openingWall=!!Z.trace(player,enemies[0],'shot')
    const traced=S.tactics?.summary?.()
    const issued=supply(all)+loose(),decisions={},draws={},trace=[],losses=[],balance=[]
    let previousSupply=issued
    window.mechanicsTrace2274=(name,event)=>{
      if(name==='lostAmmo')losses.push(event)
      if(name==='decision')decisions[event.action]=(decisions[event.action]||0)+1
      if('draw' in event)draws[name]=(draws[name]||0)+1
      if(!rows.length)trace.push([name,event])
    }
    // Policy: shoot the closest open lane, otherwise seek one on foot.
    // If dry, reload from pack or punch. Bank unused AP as Guard.
    function act(){
      const targets=getLivingHostiles()
      if(!targets.length){endCombat();return}
      const cost=t=>localRange(player,t)+(Z.trace(player,t,'shot')?30:0)
      const near=targets.sort((a,b)=>cost(a)-cost(b))[0]
      const old=c.ap
      if(armed18()&&weaponState().rounds<=0&&state.bag[stock]&&c.ap>=2){
        reload18();fills++
      }else if(armed18()&&(!weaponState().rounds||armLocked(id))){
        // Only switch to an empty second hand through the normal swap.
        cycleItem()
      }else if(armed18()&&Z.trace(player,near,'shot')){
        const path=groundPaths(player,Math.min(c.ap,4),(p,n)=>-localRange(p,near)-(Z.trace(p,near,'shot')?21:0)-n*.15)
        const dest=path.map(pt=>grid.at(pt))
        if(dest.length)moveCombat(dest)
      }else if(armed18()){
        const mode=currentMode(id,near)
        if(c.ap>=mode.ap&&mode.range<=mode.maxRange)attackTarget(false,near)
      }else{
        const path=meleePathToTarget(near)
        if(path&&path.length+currentMode().ap<=c.ap)attackTarget(false,near)
        else if(path?.length)moveCombat(path,true)
      }
      if(!player.moving&&!c.action&&!gate18&&old===c.ap){guards+=c.ap;endTurn()}
      else ap+=Math.max(0,old-c.ap)
    }
    // At each settled player decision compare gameplay state, including the
    // dice cursor. Round labels, elapsed test time and cosmetic poses must
    // not prevent a match. Store actual round numbers alongside the key.
    const history=[],seen=new Map(),positions=new Map()
    let loop,prefix
    const point=p=>[p.x,p.y]
    function observe(){
      const now=gameTicks2274()
      const body=t=>[...point(t),t.hp,t.dead,t.ko,t.stun,t.prone,t.crippled,t.ap,t.weapon,
        t.rounds,t.weapons,t.loot,t.withdrawn,t.breaking,t.hostile,t.koUntil>now?t.koUntil-now:0]
      const legal=['guard']
      const hand=handAction(state),gun=armed18(),mag=gun&&weaponState()
      const step=moveStepCost2274()
      if(c.ap+(c.freeMoveAP||0)>=step)for(const p of player.cell.near)
        if(freeGround(p,player)&&!Z.trace(player,p,'move'))legal.push(['step',...point(p)])
      if(gun&&!armLocked(hand)&&mag.rounds<magazineCapacity18(goods[hand].weapon)&&
          c.ap>=2&&reserve18(hand))legal.push('reload')
      if(state.hands?.length>1)legal.push('swap')
      for(const t of getLivingHostiles()){
        const m=currentMode(hand,t)
        if(gun){
          if(!armLocked(hand)&&mag.rounds&&m.range<=m.maxRange&&m.ap<=c.ap&&
             !Z.trace(player,t,'shot'))legal.push(['shoot',t.id])
        }else{
          const path=meleePathToTarget(t)
          if(path&&attackMoveAP2274(path.length)+m.ap<=c.ap)legal.push(['punch',t.id])
        }
      }
      const timers=(state.events2274||[]).map(e=>[e.kind,e.owner,e.due-now,e.data])
      const snapshot={player:[...point(player),state.hp,state.active,hand,state.hands,state.bag,
          state.rounds,state.ammoType,state.gunMode,state.weapons,state.crippled,state.ko,state.stun,c.ap,c.freeMoveAP,c.guard],
        actors:all.map(body),order:[c.turn,c.target?.id,c.actorOrder,c.remaining,c.acted],
        pending:[c.action,!!gate18,player.moving,c.queue?.target?.id,timers,state.poisonSeconds],
        legal}
      const physical=JSON.stringify(snapshot)
      const key=physical+'#'+seed
      const earlier=positions.get(physical),same=seen.get(key)
      const activity=tries+enemyShots+moves+spent+fills
      if(same!=null&&same!==c.round)loop=[same,c.round]
      if(!same)seen.set(key,c.round)
      if(!earlier)positions.set(physical,c.round)
      const data={round:c.round,tick:ticks,rng:seed,earlier,activity,...snapshot}
      history.push(JSON.parse(JSON.stringify(data)))
    }
    const maxTicks=limit*525
    while(c.active&&state.hp>0&&c.round<=limit&&ticks++<maxTicks){
      if(capped&&!c.action&&!player.moving&&!gate18&&c.turn==='player'){
        observe()
        if(loop&&prefix)break
      }
      if(modal.open)throw Error('Unplanned modal at '+map+' · '+modal.innerText.slice(0,120))
      if(!c.action&&!player.moving&&!gate18&&c.turn==='player')act()
      const a=c.action
      if(a&&action!==a){
        action=a
        if(a.kind==='pistol'){shots+=a.mode.shots;tries++}
        if(a.kind==='kick'||a.kind==='punch')tries++
        if(a.kind==='npcMove'){
          moves++
          const from=grid.at(a.from)
          const dest=grid.at(a.to)
          test(from&&dest&&from.near.includes(dest)&&a.to.x===dest.x&&a.to.y===dest.y)
          test(!Z.trace(a.from,a.to,'move'))
        }
        if(a.kind==='npcShoot'){
          const ranged=goods[a.weapon]?.weapon?.capacity>0
          if(ranged){
            enemyShots++
            if(Z.trace(a.attacker,a.mark||player,'shot'))badShots++
            if(window.coverAC2274(a.attacker,player)>0)covered++
          }
        }
        paid=false
      }
      const bullets=id?weaponState(id).rounds:0
      const prev=c.ap,ea=c.enemyAP,turn=c.turn,who=c.activeEnemy
      const step=.05
      if(gate18)roll18(gate18.last+step*1000)
      if(player.moving)advance(step)
      battleTick(step)
      sim+=step
      if(a&&turn==='enemy'&&(a.contact&&!paid||a.t<=step)){
        const now=supply(all)+loose()
        if(now!==previousSupply){
          balance.push({at:ticks,before:previousSupply,after:now,action:a.kind,actor:a.attacker?.id,
            fumble:a.pending?.fumble||a.result?.fumble||null,rounds:a.attacker?.rounds})
          previousSupply=now
        }
      }
      if(!paid&&a?.contact){
        paid=true
        if(a.result?.hit&&a.target?.isNpc)hits++
        if(a.kind==='pistol'&&a.result?.fumble==='jam'&&a.result.lostAmmo!=null)test(a.result.lostAmmo===Math.max(0,bullets-a.mode.shots))
      }
      if(player.cell!==last){
        test(last.near.includes(player.cell))
        test(!Z.trace(last,player.cell,'move'))
        last=player.cell
        spent+=Math.max(0,prev-c.ap)
      }
      if(turn==='enemy'&&who===c.activeEnemy&&c.turn==='enemy')enemyCost+=Math.max(0,ea-c.enemyAP)
      test(c.ap>=0&&(c.enemyAP>=0||c.turn!=='enemy'&&c.enemyAP===undefined))
      if(id)test(weaponState(id).rounds>=0)
      if(c.turn==='enemy'&&!c.action&&c.active)throw Error('Stuck enemy queue')
      if(capped&&!prefix&&c.round>8)prefix=structuredClone(receipt(8))
    }
    if(!capped&&ticks>=maxTicks)throw Error('Combat stalled · '+[map,pos,id,suit,salt,c.turn,c.round,!!gate18,c.action?.kind])
    function receipt(cap){
      const dead=enemies.filter(t=>t.dead).length
      const result=state.hp<=0?'down':dead===enemies.length?'cleared':!c.active?'escaped':'unresolved'
      const dropped=id?state.drops.filter(d=>d.id===id&&d.owner==='@player').flatMap(d=>d.loads||[])
        .reduce((n,v)=>n+(v.rounds||0),0):0
      const ammoLeft=id?(state.bag[id]?weaponState(id).rounds:0)+(state.bag[stock]||0)+dropped:0
      jamLost=losses.filter(e=>e.actor==='@player').reduce((n,v)=>n+v.count,0)
      used=loaded+spare-ammoLeft
      test(used>=0&&used<=loaded+spare)
      if(used!==shots+jamLost)throw Error('Unaccounted rounds '+[map,pos,id,suit,salt,used,shots,jamLost])
      const actions=S.tactics?.summary?.()||{}
      for(const k of Object.keys(actions))actions[k]-=traced[k]||0
      const unspent=supply(all)+loose()-dropped,consumed=issued-unspent
      const actorLoss=losses.filter(e=>e.actor!=='@player').reduce((n,v)=>n+v.count,0)
      if(consumed!==actions.fired+actorLoss)throw Error('Actor supply mismatch '+JSON.stringify({map,pos,id,salt,hours,issued,unspent,consumed,actions,losses,balance,
        all:all.map(t=>[t.id,t.weapon,t.rounds,t.weapons,t.loot])}))
      return {allocated:issued,unspent,consumed,losses,actorLoss,decisions,draws,...(trace.length?{trace}:{}),retreats:decisions.retreat||0,withdrawals:decisions.withdraw||0,retired:all.filter(t=>t.breaking||t.withdrawn).length,
        map,pos,from:[cell.col,cell.row],seed:salt,id:id||'punch',suit:suit||'suit',startRange,openingWall,
        ...(loadout?{tier:loadout.tier,health:loadout.health,loaded,spare,
          opposition:enemies.map(t=>t.id)}:{}),result,hp:state.hp,enemies:enemies.length,dead,civilians:locals.length,collateral:locals.filter(t=>t.hp<t.maxHP).length,bystandersLost:locals.filter(t=>t.dead).length,rounds:Math.min(cap,c.round),guard:guards,attackAP:ap,moveAP:spent,
        enemyAP:enemyCost,used,shots,jamLost,fills,tries,hits,enemyShots,moves,covered,badShots,
        simulated:+sim.toFixed(2),elapsedMs:+(performance.now()-time).toFixed(2),...actions}
    }
    const row=receipt(limit)
    if(capped){
      const finished=row.result!=='unresolved'
      const last=history.at(-1),prior=history.find(t=>t.round>=28)
      const progress=last&&prior&&last.round>prior.round&&
        (last.activity>prior.activity||last.rng!==prior.rng||last.player[2]!==prior.player[2]||
         JSON.stringify(last.actors)!==JSON.stringify(prior.actors))
      const status=finished?'resolved':loop?'deterministic loop':
        ticks<maxTicks&&c.round>limit&&progress?'progressing at cap':'blocked'
      Object.assign(row,{prefix:prefix||structuredClone(row),status,loop,history,finalRng:seed,
        pending:[c.action?.kind,c.action?.t,!!gate18,!!player.moving,state.events2274]})
    }
    rows.push(row)
  }
  Math.random=dice
  try{
    if(stage){
      for(let i=0;i<starts.length;i++)for(const load of stage)trial(i,load.id,load.suit,seeds[0],load)
    }else for(let i=0;i<starts.length;i++)for(const id of gears)for(const suit of suits)for(const index of seeds)trial(i,id,suit,index)
  }finally{Math.random=before;audio.play=sound;window.mechanicsTrace2274=oldTrace}
  return rows
}
// Campaign gear checkpoints, independent of the historical F04 matrix.
// These are controlled trials, including attacks on otherwise neutral guards.
// No scripted hostile flag or item from this experiment goes into a save.
const tiers=[
  {tier:'intake',id:null,suit:null,health:29},
  {tier:'annex',id:'pistol',suit:'jacket',health:29,load:2,stock:0},
  {tier:'return yard',id:'pistol',suit:'leather',health:33,load:7,stock:4},
  {tier:'commercial',id:'huntingRifle',suit:'metal',health:38,load:5,stock:3},
  {tier:'vault access',id:'smg10',suit:'combat',health:38,load:16,stock:6}
]
const campaign=[
  ['under','wells'],['fringe','gecko'],['trail-flour','redding'],
  ['escrow','reno',['escrow-escort']],['tarmac','navarro',['steel-team','bear-team','deck-team']],
  ['governor','city',['merc-detail']]
]
const progression=process.argv.includes('--progression')
boot(async ctx=>{
  const {site}=await studio(ctx)
  const {pass,assert,file}=ctx
  if(progression){
    const rows=[]
    for(const [map,region,against]of campaign){
      const io=await site(map,region)
      await io.f.evaluate(async()=>{
        Object.assign(state.bag,{pistol:1,huntingRifle:1,jacket:1,leather:1,metal:1,combat:1,smg10:1})
        await mapperBanks.ensure(state,mapperSession.map.actors,false,true)
      })
      const series=await io.f.evaluate(run,{map,against,stage:tiers,seeds:[31],lines:2})
      assert.equal(series.length,10)
      assert(series.every(r=>!r.badShots&&r.enemies>0))
      rows.push(...series)
      fs.writeFileSync(file('progression.json'),JSON.stringify({tiers,campaign,rows}))
      pass(map+' · staged gear and injuries',series.map(a=>a.result))
    }
    assert.equal(new Set(rows.map(r=>[r.map,r.tier,r.from].join('/'))).size,60)
    assert(rows.some(r=>r.tries&&r.dead)&&rows.some(r=>r.enemyShots)&&rows.some(r=>r.moveAP))
    pass('Six arenas, two lanes and five gear snapshots',rows.length)
    return
  }
  // --capped takes one of the paired eight-round ledgers. Match the entire
  // historical prefix (including costs and draws) before accepting a result.
  const index=process.argv.indexOf('--capped')
  const full=index!==-1||process.argv.includes('--full')
  let open
  if(index!==-1){
    const ledger=JSON.parse(fs.readFileSync(process.argv[index+1])).rows
    assert.equal(ledger.length,600)
    open=ledger.filter(r=>r.result==='unresolved')
    assert.equal(open.length,235)
    assert(open.every(r=>r.rounds===8))
  }
  const rows=[],data={policy:'8 rounds · 50ms simulated steps · 38 HP · 7 rounds (16 SMG) or capacity plus 4 spare',rows}
  if(open)data.policy=data.policy.replace('8 rounds','32 rounds maximum, original open cases')
  for(const map of full?places:['ambush','flour','rats']){
    const io=await site('trail-'+map,'city')
    await io.f.evaluate(async()=>{
      Object.assign(state.bag,{pistol:1,huntingRifle:1,jacket:1,combat:1,smg10:1})
      await mapperBanks.ensure(state,mapperSession.map.actors,false,true)
    })
    const capped=open?.filter(r=>r.map===map)
    const series=await io.f.evaluate(run,{map,gears,suits,seeds:full?speeds:[4],lines:full?5:2,capped})
    rows.push(...series)
    fs.writeFileSync(file('engagements.json'),JSON.stringify(data))
    if(capped){
      const clean=({elapsedMs,trace,...row})=>row
      assert.deepEqual(series.map(r=>clean(r.prefix)),capped.map(clean))
      assert(series.every(r=>r.history.length&&r.rounds<=32))
    }
    const sum=k=>series.reduce((a,r)=>a+r[k],0)
    assert(!sum('badShots'))
    assert.equal(new Set(series.map(r=>[r.from,r.seed,r.id,r.suit].join('/'))).size,series.length)
    pass('Field · '+map,{trials:series.length,cleared:series.filter(t=>t.result==='cleared').length,
      down:series.filter(t=>t.result==='down').length,dead:sum('dead'),turns:sum('rounds'),
      ammo:sum('used'),enemyShots:sum('enemyShots'),allocated:sum('allocated'),issued:sum('issued'),unspent:sum('unspent'),consumed:sum('consumed'),lost:sum('actorLoss'),retreats:sum('retreats'),badShots:sum('badShots'),batchMs:Math.round(sum('elapsedMs'))})
  }
  assert.equal(rows.length,open?235:full?600:72)
  if(!open)assert(rows.some(r=>r.used&&r.dead)&&rows.some(r=>r.enemyShots)&&rows.some(r=>r.moveAP>0))
  pass('Controlled encounters',rows.length)
},progression?entry+'&f06=1':entry)
