// Negative controls for an exported, staffed Blackpit. The antagonistic
// edits below live only in copies and never change a command's input.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import * as X from '../../../mapper/project.mjs'
import {dutyStatus} from '../../../mapper/rotations.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {rehearsal,simulate} from './day.mjs'
import {context,sha} from '../inputs.mjs'

export function challenges(root,reg){
  const digest=sha(root),checks=[]
  const map='trade',factor='crew-caravan-counter'
  function test(label,run){
    const scratch=structuredClone(root),m=X.page(scratch,map)
    run(scratch,m,m.actors.find(a=>a.id===factor))
    checks.push(label)
  }
  test('repeated resident',(copy,m,a)=>{
    m.actors.push(structuredClone(a))
    assert.throws(()=>X.validate(copy,reg),/Duplicate|Repeated|resident|occupied|actor/i)
  })
  test('restricted door added to staff list',(copy,m)=>{
    const id=m.objects.find(o=>o.door?.locked).id
    m.dutyDoors.push({...m.dutyDoors[0],id})
    assert.throws(()=>X.validate(copy,reg),/public leaf/)
  })
  test('bed deleted',(copy,m,a)=>{
    a.workPlan.bed='missing'
    assert.throws(()=>X.validate(copy,reg),/staffing/)
  })
  test('occupied counter, late arrival and release',(copy,m,a)=>{
    const {api,mapper,session,doors}=rehearsal(copy,map,reg),t=api.actor(factor)
    const work=a.shifts.find(r=>r.kind==='work'),meal=a.shifts.find(r=>r.kind==='meal')
    const on=h=>String(h)===String(pair(t.cell))&&!t.movingPose
    const advance=(at,n)=>{
      api.state.clockMin=at
      for(let i=0;i<n;i++)session.advance(.1)
    }
    advance(meal.at,800)
    assert(on(meal.cell)&&doors.some(d=>d.id==='caravan-unit-entry'))
    const held=mapper.scene.byHex.get(String(work.cell))
    api.road=()=>[held]
    advance(meal.at+90,800)
    assert(t.cell.near.includes(held)&&!on(work.cell))
    assert(dutyStatus(a,t,work,mapper.scene))
    api.road=()=>[]
    advance(meal.at+91,50)
    assert(on(work.cell)&&!dutyStatus(a,t,work,mapper.scene))
  })
  test('missed shift behind a locked leaf, then normal recovery',(copy,m,a)=>{
    // Isolate the attendance change. The player can still reach the outside.
    m.actors=[a]
    const {api,mapper,session,doors}=rehearsal(copy,map,reg),t=api.actor(factor)
    const leaf=mapper.scene.ids.get('caravan-unit-entry').o
    const meal=a.shifts.find(r=>r.kind==='meal')
    const home=a.shifts.find(r=>r.kind==='home')
    leaf.door.locked=true
    const tick=(at,n)=>{
      api.state.clockMin=at
      for(let i=0;i<n;i++)session.advance(.1)
    }
    tick(meal.at,300)
    assert(!doors.length&&!leaf.door.open)
    assert.deepEqual(pair(t.cell),a.shifts[0].cell)
    tick(home.at,40)
    assert(!doors.length)
    leaf.door.locked=false
    tick(home.at,1200)
    assert(doors.length>=1&&leaf.door.open)
    assert.deepEqual(pair(t.cell),home.cell)
  })
  test('an isolated time clock is reported rather than skipped',(copy,m,a)=>{
    m.actors=[a]
    m.dutyDoors=m.dutyDoors.filter(o=>o.id!=='caravan-unit-entry')
    for(const p of copy.maps)if(p!==m)p.actors=[]
    const [day]=simulate(copy,reg)
    assert(day.missing.includes(a.id)&&day.missed.some(row=>row.shift.kind==='meal'))
    assert(day.missed.some(row=>row.shift.kind==='sleep'))
    assert(!day.doors.length)
  })
  test('stale service, insufficient funds, full health and repeated charge',(copy,m)=>{
    const {api,session}=rehearsal(copy,map,reg)
    const medic=m.actors.find(a=>a.workPlan?.service==='care')
    let lines,choices
    api.show=(_place,_name,text,items)=>{lines=text;choices=items}
    const use=()=>session.use(medic.id,{kind:'actor'})
    const treat=()=>choices.find(([s])=>s.includes('Treat my wounds'))?.[1]
    use()
    const delayed=treat()
    api.state.clockMin=0
    delayed()
    assert(!treat()&&api.state.hp===65)
    api.state.clockMin=600
    api.state.caps=2
    use();treat()()
    assert.match(lines,/need/)
    assert(api.state.caps===2&&api.state.hp===65)
    api.state.caps=8
    use();treat()()
    assert(api.state.hp===90&&api.state.caps===0&&api.state.clockMin===612)
    use();treat()()
    assert.match(lines,/full health/)
    assert.equal(api.state.clockMin,612)
  })
  assert.equal(digest,sha(root),'A challenge wrote to its input')
  return checks
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {reg}=context(process.env.KIT,process.env.P10_MANIFEST)
  for(const path of process.argv.slice(2)){
    const root=X.decode(readFileSync(path,'utf8'),reg)
    console.log(root.id,challenges(root,reg))
  }
}
