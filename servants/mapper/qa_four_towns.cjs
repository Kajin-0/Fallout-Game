'use strict'
// Real road exports from qa_frontier. Use GATE_F05_TEST=1. No teleports,
// forced encounters, clock edits or inventory grants. Extra file argument
// resumes a failed crossing from one of this run's own player quick saves.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const tours={
  seams:['12-drift','drift turnout tailrace raise drift raise tailrace turnout drift'],
  plots:['16-acres','acres lees pastures pens pastures lees acres'],
  workshops:['12-heaps','heaps breakers heaps'],
  gecko:['shift','harp meter fork minutes lookout minutes dressings catch dressings harp meter fork heaps jib heaps sort heaps fork apron gallery return hall white hall return harp meter'],
  modoc:['modoc','supper porches rafters porches brush ghost cellars ghost brush porches supper scales-m pens soak brine soak acres barn sample barn supper'],
  redding:['after-vote','platform downtown tables keyroom tables heights tables downtown offices headframe tipple headframe drift headframe offices downtown sheriff beds hoof siding arcade change arcade downtown platform']
}
const fs=require('node:fs'),path=require('node:path')
const [town,dir,resume]=process.argv.slice(3)
const [source,route]=tours[town]
boot(async ctx=>{
  const {p,assert,pass,file}=ctx,n=north(ctx)
  assert(entry.includes('f05=1'))
  const routeIds=route.split(' '),start=resume?Number(path.basename(resume).split('-')[0]):0
  const wait=async()=>p.locator('#starting').waitFor({state:'hidden',timeout:60000})
  await wait()
  await n.key('F7')
  await p.locator('#source').setInputFiles(resume||path.join(dir,source+'.frontier.json'))
  await p.locator('#saves').waitFor({state:'hidden',timeout:32000})
  await wait()
  let io=await n.field(),seen=new Set(routeIds.slice(0,start))
  await io.idle()
  if(town==='redding'&&!resume)io=await n.travel('redding','platform')
  const machines=[]
  try{
    for(const [j,id] of routeIds.entries()){
      if(j<start)continue
      const tag=String(j).padStart(2,'0')+'-'+id
      if(j!==start){
        const gate=await io.f.evaluate(id=>mapperSession.map.exits.find(e=>e.to===id)?.id,id)
        assert(gate,'No passage into '+id)
        const group=await io.f.evaluate(async gate=>{
          const W=await import('./mapper/world.mjs'),s=mapperSession
          return s.zone.mapper.roomAt(W.hex(s.map,...s.map.exits.find(e=>e.id===gate).cell))
        },gate)
        if(group)await io.inside(group)
        await io.exit(gate,id)
        await io.idle()
      }
      const row=await io.read()
      assert.equal(row.id,id);assert.deepEqual(row.errors,[])
      const targets=await io.f.evaluate(()=>{
        const s=mapperSession,m=s.map
        if(!s.zone.mapper.scene.cells.includes(player.cell))throw Error('Player outside the active grid')
        return m.objects.filter(o=>o.action?.apply?.once===m.id+'-'+o.id).map(item=>({
          id:item.id,room:item.group,flag:item.action.apply.once,visible:m.objects.find(o=>o.effectFlag===item.action.apply.once)?.id
        }))
      })
      if(!seen.has(id)){
        await n.key('Home');await io.frames(6)
        await n.show(tag+'-street')
        for(const target of targets){
          const {id:device,room,flag,visible}=target
          if(room)await io.inside(room)
          assert(visible)
          if(!row.flags[flag]){
            await io.click('part-'+device)
            await io.wait(k=>!!mapperSession.visit.flags[k],flag,21000)
            await io.idle()
          }
          const used=await io.read()
          assert(used.flags[flag])
          assert(used.minute>=row.minute+(row.flags[flag]?0:1))
          machines.push(flag)
          await n.key('Home');await io.frames(5)
          await n.show(tag+(targets.length>1?'-'+device:'')+'-used')
          pass('Operate '+flag,{room,visible,at:used.at,time:used.minute})
        }
        seen.add(id)
      }
      if(id==='minutes'&&routeIds[j-1]==='lookout'){
        // Come in from the stair, then walk between the card tables.
        // The shell is cut away but the obstruction queries still apply.
        await io.room('union-roof1',25,13)
        await io.walk(27,9,false)
        const pane=await io.f.evaluate(()=>{
          const s=mapperSession.zone.mapper.scene
          const tank=s.map.objects.find(o=>o.id==='stack-0')
          return ['sight','move','cover'].map(k=>s.trace(player.cell,tank,k,tank.id)?.id||null)
        })
        assert.deepEqual(pane,[null,'union-right-2','union-right-2'])
        await n.key('Home');await io.frames(6)
        await n.show(tag+'-view')
        await io.use('minutes-game')
        assert((await io.read()).options.some(t=>/trade/i.test(t)))
        await io.pick(/walk away/i)
        await io.idle()
        pass('East from the card table, through glass with cover',pane)
      }
      const save=await n.quick(tag)
      for(const k of machines)assert(save.field.visit.rewards[k]&&save.field.visit.flags[k])
      pass('Walk '+tag,{here:save.field.visit.here,hp:save.state.hp,time:save.state.clockMin})
    }
    if(town==='seams'&&!resume)assert.equal(machines.filter(k=>/^(turnout|tailrace|raise)-/.test(k)).length,3)
    if(town==='plots'&&!resume)assert.equal(machines.filter(k=>/^(lees|pastures)-/.test(k)).length,4)
    if(town==='workshops'&&!resume)assert.equal(machines.filter(k=>k.startsWith('breakers-')).length,6)
    const last=await n.quick('end')
    io=await n.restart()
    const after=await io.read()
    assert.equal(after.id,last.field.visit.here)
    assert.equal(after.minute,last.state.clockMin)
    assert.equal(after.health,last.state.hp)
    assert.deepEqual(after.bag,last.state.bag)
    assert.deepEqual(after.flags,last.field.visit.flags)
    fs.writeFileSync(file('streets.json'),JSON.stringify({town,start,machines,routeIds},null,2))
    pass('Restart and retain outcomes in '+town,machines)
  }catch(e){
    console.error(await io.read().then(r=>[r.id,r.at,r.group,r.last,r.errors]).catch(()=>null))
    throw e
  }
},entry,true)
