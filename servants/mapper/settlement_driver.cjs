'use strict'
// Staged field arrival for independent district tests. The release path
// in north_driver uses the gate and paid road, with no access to this API.
const {district}=require('./district_driver.cjs')
const {controls}=require('./field_driver.cjs')
const entry='frontier.html?dev=1'
async function studio(ctx){
  const {p,snap,engine,assert}=ctx
  let d=await district(p,snap)
  await d.pick(/^Take /)
  await d.still()
  const read=()=>p.evaluate(()=>frontierTrial.repo.unpack(JSON.stringify(frontierTrial.record())))
  const intake=await read()
  let attempts=0
  async function site(id,region,opts={}){
    if(attempts++){
      await p.evaluate(s=>frontierTrial.resume(s),intake)
      d=await district(p,snap)
    }
    await d.ev(opts=>{
      Object.assign(state.story,{act1Outcome:'reformist',day:3},opts.story)
      state.clockMin=opts.minute??4860
      Object.assign(state.profile,opts.profile)
      Object.assign(state.bag,opts.bag)
      if(opts.caps!=null)state.caps=opts.caps
    },opts)
    await p.evaluate(async({id,region,opts})=>{
      const a=frontierTrial
      a.testWire()
      a.active.road.known[region]=true
      a.active.road.visits[region]=1
      a.active.road.seed=227404
      Object.assign(a.active.road.events,opts.events)
      await a.enter(id,region)
    },{id,region,opts})
    const io=await controls(p,engine,snap)
    await io.idle()
    assert.equal((await io.read()).id,id)
    return io
  }
  async function resume(saved){
    await p.evaluate(r=>frontierTrial.resume(r),saved)
    const io=await controls(p,engine,snap);await io.idle()
    return io
  }
  return {site,read,resume}
}
module.exports={entry,studio}
