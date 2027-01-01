// Headless rehearsal. Same resident scheduler, clock scale, live mesh,
// leaf swaps and activity predicates as F5. No rendering or combat here.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {currentShift} from '../../../mapper/rotations.mjs'
import {residents} from '../../../mapper/residents.mjs'
import {field} from '../../../mapper/field.mjs'
import {initialState,localState,regionMap} from '../../../mapper/session.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {context} from '../inputs.mjs'

export function rehearsal(root,id,reg,save=initialState(root,id)){
  const map=regionMap(root,save,id),area=localState(save)
  let s=W.compilePlay(map,reg)
  const actors=new Map(map.actors.map(a=>[a.id,{...a,cell:s.at(a),hp:30}]))
  const doors=[],steps={},last=new Map(),warnings=[]
  const player={...s.start,cell:s.start}
  const mapper={get scene(){return s},actors:()=>[...actors.values()],hidden:()=>false,trace:()=>null}
  const api={actor:id=>actors.get(id),player,facing:()=>2,road:()=>[],distance:W.hexDistance,
    battle:()=>false,live:()=>true,free:()=>true,state:{clockMin:save.minute,caps:root.hero.caps,
      hp:65,maxHP:90,bag:{...root.hero.bag},hands:[]},
    warn:t=>warnings.push(t),item:k=>k,time:n=>{api.state.clockMin+=n},note(){},show(){},hide(){},
    sync(t){
      const was=last.get(t.id)
      if(was&&was!==t.cell){
        assert(was.near.includes(t.cell),'Non-walk edge '+t.id)
        steps[t.id]=(steps[t.id]||0)+1
      }
      last.set(t.id,t.cell)
    },
    door(id,open){
      const o=s.ids.get(id).o
      assert(!o.door.locked)
      s=W.changeDoor(s,id,open,[player,...mapper.actors()])
      doors.push({id,open,at:api.state.clockMin})
    }}
  const session={root,map,visit:save,area,zone:{mapper},api,options:{},telemetry:{enters:[]},
    seenDeaths(){},triggers(){}}
  Object.assign(session,field(session),residents(session))
  session.initRoster()
  return {session,api,actors,steps,mapper,doors,warnings}
}

function day(root,id,reg){
  const {session,api,actors,steps,mapper,doors}=rehearsal(root,id,reg)
  const people=session.map.actors.filter(a=>a.shifts?.length)
  const active=new Map(),events=[],missed=[],snapshots=[]
  const start=api.state.clockMin
  // Rehearse 24 hours with one minute per five seconds of scheduler time.
  // Sample assignments after each half second, check exclusive occupancy
  // at each update and every movement edge at the moment it is crossed.
  for(let minute=start;minute<start+1440;minute++){
    api.state.clockMin=minute
    for(let i=0;i<50;i++){
      session.advance(.1)
      const taken=new Set([api.player.cell])
      for(const t of actors.values()){
        assert(!taken.has(t.cell),'Shared hex at '+minute+' · '+t.id)
        taken.add(t.cell)
      }
      if(i%5)continue
      for(const a of people){
        const t=actors.get(a.id),shift=currentShift(a,minute,session),at=minute+i/50
        let row=active.get(a)
        if(row?.shift!==shift){
          if(row&&row.arrived==null)missed.push(row)
          row={id:a.id,shift,at,from:pair(t.cell),pads:[]}
          events.push(row)
          active.set(a,row)
        }
        const stops=shift.kind==='patrol'?a.patrol:[shift.cell]
        const pad=stops.find(h=>mapper.scene.byHex.get(String(h))===t.cell)
        if(pad&&t.x===t.cell.x&&t.y===t.cell.y&&!row.pads.includes(pad)){
          row.pads.push(pad)
          row.arrived??=at
          if(row.pads.length===stops.length)row.completed=at
        }
      }
    }
    if([6,10,12,14,18,22].includes((minute%1440)/60))
      snapshots.push({minute,roster:people.map(a=>{
        const t=actors.get(a.id)
        return {id:a.id,cell:pair(t.cell),activity:active.get(a).shift.kind,sleeping:!!t.resting}
      })})
  }
  for(const row of active.values())if(row.arrived==null)missed.push(row)
  for(const row of events)if(row.arrived!=null&&row.completed==null)missed.push(row)
  const delays=events.filter(r=>r.completed!=null).map(r=>r.completed-r.at)
  return {id,schedulerSteps:72000,slots:events.length,worstMinutes:+Math.max(...delays).toFixed(2),
    missed,missing:people.filter(a=>!steps[a.id]).map(a=>a.id),steps,doors,snapshots,events}
}

export function simulate(root,reg){
  return root.maps.filter(m=>m.actors.some(a=>a.workPlan)).map(m=>day(root,m.id,reg))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {reg}=context(process.env.KIT,process.env.P10_MANIFEST)
  const root=X.decode(readFileSync(process.argv[2],'utf8'),reg)
  const results=simulate(root,reg)
  console.log(JSON.stringify(results))
  if(!results.length||results.some(r=>r.missing.length||r.missed.length))process.exitCode=1
}
