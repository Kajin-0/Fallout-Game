// Corrupt a working copy only. A failed control, bad test setup, unrelated
// exception or signature change never passes a negative case.
import assert from 'node:assert/strict'
import * as X from '../../../mapper/project.mjs'
import * as W from '../../../mapper/world.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {validateFloors,face} from '../../../mapper/vertical.mjs'
import {specification} from '../../../mapper/location-spec.mjs'
import {retainLocks} from '../../../mapper/loc02/retention.mjs'
import {landingFree,publicWay,joins,access} from './witness.mjs'
import {sha} from '../inputs.mjs'

function refused(method,operation,expected){
  const tick=performance.now()
  let error
  try{operation()}catch(e){error=e}
  assert(error&&expected.test(error.message),method+' returned '+(error?.message||'success'))
  return {probe:method,message:error.message,refusalMs:performance.now()-tick}
}
export function rejectSpec(spec,fault){
  specification(spec)
  if(fault==='unknown-field')return refused('closed fields',()=>specification({...spec,autoplay:true}),
    /Unexpected location brief field/)
  if(fault==='negative-population'){
    // The mine accepts exactly 38. Fixed study recipes expose no headcount.
    return refused('staffing schema',()=>specification({...spec,population:-1}),
      spec.recipe==='town/mine'?/requires 38 residents/:/Unexpected location brief field/)
  }
  throw Error('Unsupported brief probe')
}
function damage(fault,root,r,reg){
  const first=X.page(root,root.entry)
  const validate=()=>X.validate(root,reg)
  const d=r.districts?.find(a=>a.map===first.id)
  const e=first.exits[0]
  const station=d?.units[0].visits[0]||r.below[0].visits[0]
  switch(fault){
    case 'missing-destination':
      root.entry='missing-destination'
      return refused('entry map',validate,/Entry map is missing/)
    case 'duplicate-district':
      root.maps.push(structuredClone(first))
      return refused('duplicate ID',validate,/Repeated map /)
    case 'no-public-path':{
      const sc=W.compilePlay(first,reg)
      const goal=d||{front:[{exterior:station.face}]}
      publicWay(sc,goal,new Set())
      assert(sc.start.near.length)
      first.survey.pins.push(...sc.start.near.map(h=>pair(h)))
      const sealed=W.compilePlay(first,reg)
      return refused('isolate spawn',()=>publicWay(sealed,goal,new Set()),/No public approach/)
    }
    case 'shifted-shaft':{
      // The saloon mat and its catch are checked before vertical
      // registration. Use the exposed mine shaft or service stair here.
      const free=m=>o=>['down','descend'].includes(o.vertical?.method)&&!face(m,o).coveredBy
      const top=root.maps.find(m=>m.exits.some(free(m)))
      const leg=top.exits.find(free(top))
      // Move the approach with the object. A missing handle isn't proof
      // of an off-axis stair or a misregistered landing below.
      face(top,leg).x+=84
      leg.cell[0]++
      face(top,leg)
      return refused('shaft in world space',()=>validateFloors(root,reg),/Misaligned vertical stack/)
    }
    case 'occupied-arrival':{
      const m=e?X.page(root,e.to):first,h=e?e.arrival:m.spawn
      const sc=W.compilePlay(m,reg)
      landingFree(sc,h,W.occupancy(sc,m.actors))
      const occupied=W.occupancy(sc,[{...W.hex(m,...h),hp:10}])
      return refused(e?'transfer':'entry spawn',()=>landingFree(sc,h,occupied),/Occupied arrival/)
    }
    case 'broken-reciprocal':{
      if(e){
        const dest=X.page(root,e.to)
        const reverse=dest.exits.find(x=>x.id===e.target&&x.target===e.id&&x.to===first.id)
        assert(reverse)
        reverse.target='missing-return'
        return refused('return link',validate,/Missing reverse fixture|unpaired link/)
      }
      const door=d.units[0].links[0]
      joins(W.compilePlay(X.unlocked(first),reg),[door])
      first.survey.pins.push(door.b)
      const damaged=W.compilePlay(X.unlocked(first),reg)
      return refused('blocked far jamb',()=>joins(damaged,[door]),/Broken reciprocal threshold/)
    }
    case 'locked-replacement':{
      root.location.plan={locks:[{layer:'geometry',map:first.id}]}
      const replacement=structuredClone(root)
      retainLocks(root,replacement)
      const m=X.page(replacement,first.id)
      const o=m.objects.find(v=>v.id===station.id)
      assert(o?.fitting)
      o.x+=84
      return refused('held geometry',()=>retainLocks(root,replacement),/Protected geometry/)
    }
    case 'blocked-work-face':{
      const sc=W.compilePlay(first,reg)
      access(sc,station,new Set())
      first.survey.pins.push(station.work||station.face)
      const damaged=W.compilePlay(first,reg)
      return refused('covered face',()=>access(damaged,station,new Set()),/Lost working contact/)
    }
    default:throw Error('Unsupported scene probe')
  }
}
export function rejectProject(ctx,result,fault){
  const {text,manifest,sha256}=result
  const root=X.decode(text,ctx.reg)
  const signature=sha(manifest)
  const record=damage(fault,structuredClone(root),manifest,ctx.reg)
  assert(sha256===sha(X.encode(root,ctx.reg))&&signature===sha(manifest),'Negative changed source')
  return record
}
