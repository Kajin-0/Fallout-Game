'use strict'
// One staged late arrival. The landlord and the lease crew are operated
// through their live offers. Follow the actual walk grid to the fence.
const {boot}=require('./checks.cjs'),{entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {site,read,resume}=await studio(ctx)
  const {assert,snap,pass}=ctx
  let io=await site('harp','gecko',{minute:3*1440+1315})
  const crew=()=>io.f.evaluate(()=>mapperSession.map.actors.filter(a=>a.shifts).map(a=>{
    const t=getNpcCombatant(a.id)
    return [a.id,t.cell.col,t.cell.row,!!t.resting]
  }))
  const view=async()=>{
    await io.f.evaluate(()=>panBy26(2990*sceneScale+offsetX-field.clientWidth/2,995*sceneScale+offsetY-field.clientHeight/2))
    await io.frames(4)
  }
  const before=await crew()
  await view();await snap('wash')
  await io.inside('harp')
  await io.use('g-darius');await io.pick('get a chair')
  await io.pick('Sign.');await io.pick('Leave');await io.idle()
  await io.f.evaluate(()=>{
    const z=mapperSession.zone.mapper,s=z.scene
    const actors=mapperSession.map.actors.filter(a=>a.shifts)
    const rows=window.observed={bad:[],counts:{},done:false}
    const last=new Map()
    function step(){
      const occupied=new Set()
      rows.done=actors.every(a=>{
        const t=getNpcCombatant(a.id)
        const target=a.shifts.at(-1).cell
        return !t.movingPose&&t.cell?.col===target[0]&&t.cell.row===target[1]&&
          (!!t.resting===(a.shifts.at(-1).kind==='sleep'))
      })
      for(const a of actors){
        const t=getNpcCombatant(a.id),c=s.at(t),prev=last.get(a.id)
        if(!c||occupied.has(c)||prev&&prev!==c&&!prev.near.includes(c))rows.bad.push(a.id)
        if(prev&&prev!==c)rows.counts[a.id]=(rows.counts[a.id]||0)+1
        last.set(a.id,c);occupied.add(c)
      }
      if(!rows.done&&!rows.stop)requestAnimationFrame(step)
    }
    step()
  })
  await view()
  await io.wait(()=>Object.keys(observed.counts).length>=3)
  await snap('crossing')
  try{await io.wait(()=>observed.done,null,56000)}
  finally{console.log('walked',await io.f.evaluate(()=>{observed.stop=true;return observed}),await crew())}
  assert.deepEqual(await io.f.evaluate(()=>observed.bad),[])
  const after=await crew()
  assert.equal(after.length,5)
  assert.equal(after.filter(c=>c[3]).length,4)
  for(const c of after)assert(!before.some(b=>b[1]===c[1]&&b[2]===c[2]))
  await view();await snap('fence')
  const r=await read()
  assert(r.field.visit.flags['g-bedded'])
  io=await resume(r)
  await view();await snap('resumed')
  assert.deepEqual(await crew(),after)
  pass('Four evictions, one guard, legal live routes to new beds and unchanged sleeping locations on reload')
},entry)
