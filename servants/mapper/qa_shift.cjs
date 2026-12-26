'use strict'
// One bounded wall-clock run on the built-in journey. Navigate to real
// cells, never write positions or time. The crossing pairs are discovered
// from the registered jambs at runtime. No accelerated animation clock.
const fs=require('node:fs')
const {boot}=require('./checks.cjs'),{controls}=require('./field_driver.cjs')
boot(async({p,engine,file,snap,pass,assert})=>{
  const io=await controls(p,engine,snap)
  const {f,read,press,wait,click,idle,frames,exit,shot,quick,pick}=io
  const full=process.argv.includes('--shift')
  const began=Date.now(),elapsed=()=>Math.floor((Date.now()-began)/1000)
  const schedule={
    yard:['bay-right-2','cage-front-2','toll-left-2','toll-back-2','store-front-2'],
    square:['counter-right-2','counter-front-2','home-front-3','home-right-2','wash-left-2','wash-front-2',
      'empty-front-2','saloon-front-2','saloon-left-3','clinic-front-2'],
    works:['watch-front-1','stores-front-2','lease-front-2','pump-right-2','pump-front-2'],
    under:['partition-3']
  }
  const pairs={},events=[]
  await f.evaluate(async()=>{
    const W=await import('./mapper/world.mjs'),{crossesOpening}=await import('./mapper/spatial.mjs')
    const s=mapperSession
    const log={ticks:0,seconds:0,runs:0,walk:0,frames:0,bad:[],unique:new Set(),rooms:new Set(),encounters:0,
      directed:new Set(),delays:{loading:0,walking:0,atRest:0},
      hitches:0,start:performance.now(),longest:0}
    let last=performance.now(),prev,busy=false,running=false
    const observe=()=>{
      const t=performance.now(),diff=t-last
      if(diff>150){
        log.hitches++
        log.delays[busy||s.busy?'loading':running||player.moving?'walking':'atRest']++
      }
      busy=s.busy
      running=player.moving
      log.longest=Math.max(log.longest,diff)
      last=t;log.frames++
      const m=s.zone.mapper,c=player.cell
      if(!s.busy){
        if(prev&&prev.map===s.map.id&&prev.c!==c){
          const wall=m.trace(prev.c,c,'move')
          if(wall||!c.near.includes(prev.c)){
            if(log.bad.length<20)log.bad.push({id:s.map.id,from:[prev.c.col,prev.c.row],to:[c.col,c.row],wall:wall?.id})
          }
          log.directed.add(s.map.id+'/'+[prev.c.col,prev.c.row,c.col,c.row].join())
          log.unique.add(s.map.id+'/'+c.col+','+c.row)
          log[prev.run?'runs':'walk']++
        }
        prev={map:s.map.id,c,run:player.running}
        for(const [id,n] of m.reveal)if(n===1)log.rooms.add(id)
      }else prev=null
      requestAnimationFrame(observe)
    }
    observe()
    const original=advance
    advance=dt=>{log.ticks++;log.seconds+=dt;return original(dt)}
    const cell=c=>[c.col,c.row]
    window.shiftProof={
      snapshot:()=>{
        const {loaded,evictions,retained,retainedBytes,limit,budget,peakBytes}=s.stats()
        return {...log,rooms:[...log.rooms],unique:log.unique.size,directed:log.directed.size,minute:state.clockMin,
          trips:s.telemetry.trips.length,map:s.map.id,errors:s.telemetry.errors,
          memory:{loaded,evictions,retained,retainedBytes,limit,budget,peakBytes,js:performance.memory?.usedJSHeapSize}}
      },
      crossing(id){
        const m=s.zone.mapper,a=m.scene
        const item=a.ids.get(id)
        const occup=W.occupancy(a,m.actors())
        const routes=W.paths(player.cell,{occupied:occup})
        const pairs=[]
        for(const [c,d] of routes.cost)for(const n of c.near){
          if(!crossesOpening(item,c,n)||occup.has(n))continue
          const marker=s.zone.zoneProps['part-'+id]
          const usable=[c,n].every(h=>m.closeTo(marker,{...h,cell:h}))
          pairs.push({cells:[cell(c),cell(n)],cost:d+(usable?0:500)})
        }
        return pairs.sort((a,b)=>a.cost-b.cost)[0]
      },
      go([i,j],run){
        const g=s.zone.mapper.scene,goal=g.byHex.get(i+','+j)
        if(!goal)return false
        if(goal===player.cell)return true
        const path=accessiblePath(player.cell,goal)
        if(!path.length)return false
        player.running=run
        navigate(goal)
        return player.moving
      },
      target(seed){
        const m=s.zone.mapper,a=m.scene
        const dist=W.paths(player.cell,{occupied:W.occupancy(a,m.actors())}).cost
        const pool=[...dist].filter(([c,d])=>d>=11&&d<27&&
          !s.map.exits.some(e=>e.cell.join(',')===cell(c).join(','))&&
          !s.map.actors?.some(t=>t.ai==='hostile'&&localRange(c,t)<6))
        return cell(pool[seed%pool.length][0])
      }
    }
  })
  const log=async label=>{
    const rec=await f.evaluate(()=>shiftProof.snapshot())
    events.push({elapsed:elapsed(),label,...rec})
    console.log('check',elapsed(),label,rec.runs+rec.walk,rec.unique,rec.frames,rec.rooms.length,rec.trips,rec.memory.retained,rec.memory.evictions)
    fs.writeFileSync(file('shift.json'),JSON.stringify({pairs,events},null,2))
    assert.deepEqual(rec.bad,[])
    assert.deepEqual(rec.errors,[])
    assert(rec.memory.retained<=rec.memory.limit)
    return rec
  }
  async function walkTo(cell,run=false){
    const at=await f.evaluate(({cell,run})=>shiftProof.go(cell,run),{cell,run})
    assert(at,'No open path to '+cell)
    await wait(()=>!player.moving||inBattle()||modal.open,null,60000)
    const v=await read()
    assert(!v.combat&&!v.options.length);assert.deepEqual(v.at,cell)
    await press('Home');await frames(2)
    await wait(()=>{const m=mapperSession.zone.mapper;return [...m.reveal].every(([id,x])=>x===Number(m.roomAt(player)===id))})
  }
  async function crossing(id){
    const result=await f.evaluate(k=>shiftProof.crossing(k),id)
    assert(result,'No crossing for '+id)
    const [a,b]=result.cells
    await walkTo(a,true)
    await walkTo(b)
    await walkTo(a)
    pairs[id]=result.cells
    await log(id)
  }
  async function travel(link,to){
    await exit(link,to)
    await log('→ '+to)
  }
  try{
    await press('2');await click('part-cage-front-2')
    await wait(()=>mapperSession.map.objects.find(o=>o.id==='cage-front-2').door.open);await idle()
    await log('start')
    for(const [id,gates] of Object.entries(schedule)){
      if(id==='square')await travel('square','square')
      if(id==='works')await travel('works','works')
      if(id==='under')await travel('lift','under')
      for(const key of gates)await crossing(key)
      await quick();await shot('survey-'+id)
    }
    const walk=await log('All sills')
    assert.equal(Object.keys(pairs).length,21)
    assert.equal(walk.rooms.length,14)
    pass('Both ways through all 21 openings in the unmodified playable',pairs)
    if(!full)return
    const links=['shaft:square','yard:yard','works:works','square:square','shaft:under',
      'lift:works','yard:yard','square:square','works:works','lift:under']
    let seed=2274,hop=0
    // Spend one shift on a rotating set of walks. Never wait out a budget or
    // keep a background task after the test. Duration excludes launch.
    while(elapsed()<1260&&hop<100){
      const id=(await read()).id
      if(id!=='under'){
        for(let n=0;n<2;n++){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0
          const cell=await f.evaluate(v=>shiftProof.target(v),seed)
          await walkTo(cell,!!(seed&1))
          await log(id+' survey '+cell)
        }
      }
      if(hop%6===2){
        await press('l');await pick('Rest here');await pick('Four hours');await idle()
        await quick()
      }
      const [link,to]=links[hop%links.length].split(':')
      if(id==='works'&&link==='lift'&&(await read()).group!=='pump')await walkTo([9,20],true)
      await travel(link,to)
      if(hop%5===0)await shot('trip-'+String(hop+1).padStart(2,'0'))
      hop++
    }
    await quick()
    const last=await log('End of shift')
    if(process.argv.includes('--profile')){
      const profile=await p.evaluate(()=>window.fieldProfiler.report())
      fs.writeFileSync(file('profile.json'),JSON.stringify(profile))
      assert(profile.steps>=last.runs+last.walk-80&&profile.memory.length>50)
      assert.deepEqual(profile.errors,[])
    }
    assert(elapsed()>=1200&&elapsed()<1800)
    assert(last.runs>100&&last.walk>100&&last.unique>400)
    pass('Calibrated clock, steady play, no non-adjacent edges or blocked crossings',{elapsed:elapsed(),hop,last})
  }catch(e){console.error('Stop',elapsed(),JSON.stringify(await read()).slice(-640));throw e}
},process.argv.includes('--profile')?'game.html?profile=1':'game.html')
