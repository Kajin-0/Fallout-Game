// Run from a clean tree. Output is one JSON object per declared case.
// No list of acceptable seeds, rank search, substitution or retry loop.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {pathToFileURL} from 'node:url'
import {writeSync} from 'node:fs'
import {context,sha} from '../inputs.mjs'
import {qualification} from '../cases.mjs'
import {generateLocation} from '../../locations.mjs'
import {rejectSpec,rejectProject} from './refusals.mjs'
import {witness} from './witness.mjs'

export const contract='5e4a761b11abf1e918b102c06bcc61997bdac6c403a7da8115e54b2deb61b025'
export function cases(part=0,parts=1){
  const list=qualification()
  assert.equal(sha(JSON.stringify(list)+'\n'),contract)
  assert(Number.isInteger(parts)&&parts>=1&&parts<=1000&&Number.isInteger(part)&&part>=0&&part<parts)
  return list.rows.map((item,number)=>({...item,number})).filter(c=>c.number%parts===part)
}
export function brief(row){
  const study=row.site==='blackpit'?{recipe:'town/mine',stage:'residents'}:
    {recipe:'study/'+row.site.replaceAll('_','-')}
  return {version:2,seed:row.seed,...study}
}
function decision(phase,error){
  if(error?.code==='ERR_SCRIPT_EXECUTION_TIMEOUT')return 'timeout'
  if(phase==='probe')return 'wrong-outcome'
  if(phase==='reopen'||phase==='replay')return 'post-build-defect'
  if(error instanceof assert.AssertionError||error?.attempts||/^(No |Lost |Inaccessible |Missing |Blocked |Cannot |Conflicting |Unexpected |Invalid |Incorrect |Not enough |Isolated )/.test(error?.message))
    return 'refused'
  return 'crash'
}

function execute(out,first,second){
  const {site,seed,fault}=out
  const spec=brief({site,seed})
  if(['unknown-field','negative-population'].includes(fault)){
    out.phase='probe'
    Object.assign(out,rejectSpec(spec,fault))
    out.outcome='correct-refusal'
    return
  }
  const start=performance.now()
  const r=generateLocation(spec,first)
  out.drawMs=performance.now()-start
  Object.assign(out,{generation:r.manifest.generation,inputs:sha(r.manifest.inputs),sha256:r.sha256,
    proof:sha(r.manifest),bytes:Buffer.byteLength(r.text)})
  if(fault){
    out.phase='probe'
    Object.assign(out,rejectProject(first,r,fault))
    out.outcome='correct-refusal'
    return
  }
  out.phase='reopen'
  const t=performance.now()
  out.checks=witness(first,r)
  out.checkMs=performance.now()-t
  out.phase='replay'
  const u=performance.now()
  const replay=generateLocation(spec,second)
  out.replayMs=performance.now()-u
  assert(replay.text===r.text&&replay.sha256===out.sha256,'Project changed on replay')
  assert(sha(replay.manifest)===out.proof,'Placement manifest changed on replay')
  out.outcome='accepted'
}

// Limit individual jobs, including their independent second draw. A timed
// out worker is retired by the caller. Never silently reissue a timed-out seed.
export function run(row,first,second){
  const out={...row,contract,phase:'draw'}
  const start=performance.now()
  try{
    runInNewContext('attempt()', {attempt:()=>execute(out,first,second)},{timeout:300000})
  }catch(e){
    out.outcome=decision(out.phase,e)
    if(row.fault&&out.phase==='draw'&&out.outcome==='refused')out.outcome='setup-refused'
    out.error=String(e.message).split('\n')[0].slice(0,240)
    out.at=String(e.stack).split('\n').find(t=>t.includes('servants/'))?.split('servants/').pop()?.replace(/\)$/,'')
    if(e.attempts)out.partitionFailures=e.attempts.length
  }
  out.ms=performance.now()-start
  out.rss=process.memoryUsage.rss()
  out.peakKiB=process.resourceUsage().maxRSS
  return out
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {KIT,P10_MANIFEST}=process.env
  assert(KIT&&P10_MANIFEST,'Supply KIT and P10_MANIFEST')
  const [part=0,parts=1,offset=0]=process.argv.slice(2).map(Number)
  const list=cases(part,parts)
  assert(process.argv.length<=5&&Number.isInteger(offset)&&offset>=0&&offset<list.length)
  const inputs=()=>context(KIT,P10_MANIFEST)
  const a=inputs(),b=inputs()
  for(const c of list.slice(offset)){
    const result=run(c,a,b)
    writeSync(1,JSON.stringify(result)+'\n')
    if(result.outcome==='timeout'){process.exitCode=2;break}
  }
}
