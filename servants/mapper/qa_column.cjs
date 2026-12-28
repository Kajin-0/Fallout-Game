'use strict'
// Stationary leader, moving partner. Use real scene occupancy and the full
// tick through bends, rather than a straight-line check of the destination.
// This runs in an isolated test tab, separately from recruitment and combat.
const {boot}=require('./checks.cjs')
const {entry,studio}=require('./settlement_driver.cjs')
const places={flats:'klamath',slice:'den',airline:'hills',commercial:'reno',
  sentry:'depot','gas-stop':'navarro',stones:'city',scrip:'hills',keys:'reno',stooks:'klamath'}
const exercise=({id,index})=>{
  const m=mapperSession.zone.mapper,z=m.scene
  if(!m.followCorners)throw Error('No route adapter '+id)
  let seed=32401+index
  const choose=list=>list[((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296*list.length)|0]
  const record=[],seen=new Set(),pt=c=>[c.col,c.row].join(',')
  const vacant=z.cells.filter(c=>c.near.length>1&&m.actors().every(a=>localRange(c,a)>.94))
  const traveler=state.companion
  if(inBattle()||modal.open||player.moving)throw Error('Occupied start '+id)
  const old={x:player.x,y:player.y,cell:player.cell}
  try{
    for(let i=0;i<2500&&record.length<20;i++){
      const from=choose(vacant),to=choose(vacant)
      const name=[pt(from),pt(to)].sort().join('/')
      if(seen.has(name)||localRange(from,to)<3||!m.trace(from,to,'move'))continue
      const path=m.path(from,to)
      if(path.length<6||path.length>17)continue
      const spacing=['close','normal','far'][record.length%3]
      const cp=state.companion={id:'test-guide',zoneId:ACTIVE_ZONE_ID,hp:28,maxHP:28,movingPose:0,dir:0,
        distance:spacing,x:from.x,y:from.y,cell:from,waitingZone:ACTIVE_ZONE_ID}
      Object.assign(player,{x:to.x,y:to.y,cell:to})
      tickCompanionFollow2274(.07)
      if(cp.x!==from.x||cp.y!==from.y)throw Error('Wait order broken')
      cp.waitingZone=null
      let ticks=0,steps=0,stop=0,prev=from,furthest=0
      const headings=new Set()
      const dt=[.016,.025,.061,.078][i%4]
      while(++ticks<900&&stop<3){
        const a={x:cp.x,y:cp.y}
        tickCompanionFollow2274(dt)
        const distance=Math.hypot(a.x-cp.x,(a.y-cp.y)*Math.sqrt(.75)*HEX_DX/HEX_DY)
        if(distance>HEX_DX*dt/.55+.0001||m.trace(a,cp,'move')||localRange(cp,player)<=.6)
          throw Error('Clipped or skipped '+id+' '+name+' '+distance)
        if(cp.movingPose){
          if(cp.dir<0||cp.dir>5||!Number.isInteger(cp.dir)||cp.movingPose>8)throw Error('Gait '+cp.dir)
          headings.add(cp.dir)
          if(!followSteps.has(cp)){
            const cell=z.at(cp)
            if(!prev.near.includes(cell))throw Error('Missed corner '+id+' '+name)
            prev=cell
            steps++
          }
          furthest=Math.max(furthest,distance)
          stop=0
        }else stop++
      }
      const gap=localRange(player,cp),wall=!!m.trace(cp,player,'move')
      const problem=stop!==3||cp.movingPose||wall||gap>({close:2.15,normal:2.95,far:3.85})[spacing]+1e-6
      seen.add(name)
      record.push({id,name,spacing,ticks,steps,dt,gap,wall,width:path.length,furthest,problem:!!problem,headings:[...headings]})
      state.companion=null
    }
  }finally{Object.assign(player,old);state.companion=traveler}
  return record
}
boot(async ctx=>{
  const {site,resume}=await studio(ctx)
  const {assert,file,pass}=ctx
  // A real F05 stop at the card table left Mort across the only door.
  // Reflect the exact cell pair here and test the live follow tick,
  // including Wait, before the separate long-bend samples.
  const table=await site('minutes','gecko')
  const kept=await table.f.evaluate(()=>{
    const m=mapperSession.zone.mapper,z=m.scene
    const cell=(i,j)=>z.cells.find(c=>c.col===i&&c.row===j)
    const [i,j]=z.map.exits.find(e=>e.id==='to-dressings').cell
    const to=cell(i,j),from=cell(25,11),door=cell(25,13)
    const prev=state.companion,old={x:player.x,y:player.y,cell:player.cell}
    const check=[]
    try{
      Object.assign(player,{x:from.x,y:from.y,cell:from})
      for(const distance of ['close','normal','far']){
        const cp=state.companion={id:'g-mort',hp:20,zoneId:ACTIVE_ZONE_ID,movingPose:0,
          cell:door,x:door.x,y:door.y,waitingZone:ACTIVE_ZONE_ID,distance}
        tickCompanionFollow2274(.08)
        if(cp.cell!==door||m.path(from,to).length||cp.movingPose)throw Error('Unfaithful door fixture')
        cp.waitingZone=null
        let strides=0
        for(let i=0;i<60;i++){
          const fromStep={x:cp.x,y:cp.y}
          tickCompanionFollow2274(.05)
          if(m.trace(fromStep,cp,'move')||localRange(cp,player)<=.62||
            Math.hypot(cp.x-fromStep.x,(cp.y-fromStep.y)*Math.sqrt(.75)*HEX_DX/HEX_DY)>HEX_DX*.05/.55+.001)
            throw Error('Skipped a foot plant')
          if(cp.movingPose&&!followSteps.has(cp))strides++
        }
        if(cp.movingPose||strides!==1||!door.near.includes(cp.cell)||m.path(from,to).length!==27)
          throw Error('No clear exit with '+distance+' spacing after '+strides+' steps')
        check.push([distance,cp.cell.col,cp.cell.row])
      }
    }finally{Object.assign(player,old);state.companion=prev}
    return check
  })
  pass('Mort waits on order, then clears the only door with one stride',kept)
  let rows=[],index=0
  for(const [id,town] of Object.entries(places)){
    const io=await site(id,town)
    const legs=await io.f.evaluate(exercise,{id,index:index++})
    rows=rows.concat(legs)
    require('node:fs').writeFileSync(file('bends.json'),JSON.stringify(rows))
    console.log(id,legs.length,'faults',legs.filter(l=>l.problem).length)
    assert.equal(legs.length,20)
  }
  // The case number is earned, even in this fixture. An unsolicited
  // transfer into the shed is rejected by the production save validator.
  if(process.argv[3]){
    const fileIn=JSON.parse(require('node:fs').readFileSync(process.argv[3]))
    assert(fileIn.road.known.vault&&fileIn.road.at==='vault')
    const io=await resume(fileIn),id=fileIn.field.visit.here
    assert(!places[id])
    const legs=await io.f.evaluate(exercise,{id,index})
    rows=rows.concat(legs)
    require('node:fs').writeFileSync(file('bends.json'),JSON.stringify(rows))
    console.log(id,legs.length,'faults',legs.filter(l=>l.problem).length)
    assert.equal(legs.length,20)
  }
  const bad=rows.filter(l=>l.problem)
  if(bad.length)console.log(bad.slice(0,5))
  assert(!bad.length)
  assert.equal(new Set(rows.flatMap(r=>r.headings)).size,6)
  pass('Wait, simulated follow ticks and settle behind solid cover',{
    lanes:rows.length,steps:rows.reduce((n,r)=>n+r.steps,0),ticks:rows.reduce((n,r)=>n+r.ticks,0)})
},entry+'&f06=1')
