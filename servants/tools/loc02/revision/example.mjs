// The continuing Blackpit example. Run against the original 271101 day
// residents export. No filesystem writes. The CLI test and UI exercise use
// the same two edits, one lock, one refusal and one selected district.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {context,sha} from '../inputs.mjs'
import {reviseLocation} from '../../locations.mjs'
import {changeFitting,checkMove} from '../../../mapper/loc02/working.mjs'
import {compilePlay} from '../../../mapper/world.mjs'
import {decode,encode,page} from '../../../mapper/project.mjs'

export function protectedRoad(ctx,text,onStep=()=>{}){
  const value=decode(text,ctx.reg),before=sha(value),work=structuredClone(value)
  const spec=work.location.spec
  assert(spec.recipe==='town/mine'&&spec.seed===271101&&spec.stage==='residents'&&
    !work.location.plan&&spec.time==='day'&&!spec.dressing,'Use the fresh 271101 day export.')
  const room=page(work,'trade'),old=compilePlay(page(value,'trade'),ctx.reg)
  const shelf='saloon-unit-bar-1'
  changeFitting(room,{op:'move',id:shelf,cell:[120,208]})
  room.objects.find(o=>o.id===shelf).label='Ledger shelves'
  room.objects=room.objects.filter(o=>o.id!=='saloon-yard-4')
  checkMove(old,room,ctx.reg)
  const edit=encode(work,ctx.reg)
  onStep('hand',edit)
  const call=(project,action)=>reviseLocation({version:1,action,project},ctx)
  const scope={map:'trade',lot:'saloon'}
  const candidate=call(work,{op:'lock',...scope,layer:'all'})
  assert(candidate.choices.length,candidate.incident?.message)
  const saved=candidate.choices[0]
  const locked=decode(saved.text,ctx.reg),preserved=sha(locked)
  onStep('held',saved.text)
  const denial=call(locked,{op:'building',...scope,wealth:'prosperous'})
  assert.equal(denial.choices.length,0)
  assert.match(denial.incident.message,/Protected/)
  assert.equal(denial.incident.focus.map,'trade')
  assert.equal(sha(locked),preserved)
  const map='abandoned-west'
  const {choices:[town],evidence,incident}=call(locked,{op:'district',map,seed:632101})
  assert(town,incident?.message)
  const reopened=decode(town.text,ctx.reg)
  assert.equal(encode(reopened,ctx.reg),town.text)
  assert.deepEqual(Object.keys(evidence.changes.byMap),[map])
  assert.equal(evidence.manual.total,2)
  for(const m of locked.maps)if(m.id!==map)assert.deepEqual(page(reopened,m.id),m)
  assert.deepEqual(page(locked,map).exits,page(reopened,map).exits)
  assert.equal(sha(value),before)
  assert.equal(sha(locked),preserved)
  onStep('west',town.text)
  return {text:town.text,sha256:town.sha256,manifest:town.manifest,denial:denial.incident,
    receipt:{hand:sha(edit),held:saved.sha256,west:town.sha256,kept:evidence.manual.keys,
      changed:evidence.changes.byMap,blocked:denial.incident.message}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const ctx=context(process.env.KIT,process.env.P10_MANIFEST)
  const result=protectedRoad(ctx,readFileSync(0,'utf8'))
  console.log(JSON.stringify(result.receipt,null,2))
}
