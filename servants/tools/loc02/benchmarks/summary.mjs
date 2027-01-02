// Join the fixed partitions after generation. Reject partial files and duplicates,
// including an earlier failure followed by a successful replacement.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {benchmarks,adversarial} from '../cases.mjs'
import {cases,contract} from './qualify.mjs'
import {variety} from './variation.mjs'

const hash=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v)
const timing=v=>Number.isFinite(v)&&v>=0
const normal=['accepted','refused','post-build-defect']
const negative=['correct-refusal','wrong-outcome','setup-refused']
const unexpected=['crash','timeout']
function validate(r,c){
  const id='case '+c.number
  assert(r.contract===contract,id+' has a different contract')
  for(const k of ['number','index','site','seed','split','expected','film','fault'])
    assert.equal(r[k],c[k],id+' changed '+k)
  assert([...unexpected,...(c.fault?negative:normal)].includes(r.outcome),id+' invalid outcome')
  assert(timing(r.ms)&&r.rss>0&&r.peakKiB>0,id+' missing resource measurement')
  if(r.outcome==='accepted'){
    assert.equal(r.phase,'replay')
    assert(hash(r.sha256)&&hash(r.proof)&&hash(r.inputs)&&r.bytes>0,id+' no export proof')
    assert([r.drawMs,r.replayMs,r.checkMs].every(timing),id+' missing phase timing')
    const w=r.checks
    assert(w?.maps>0&&w.maps===w.surface.length+w.levels.length,id+' missing map witness')
    for(const k of ['parcels','outlines','rooms','streets','choices'])
      assert(hash(w.variation?.[k]),id+' missing '+k)
  }else if(r.outcome==='correct-refusal'){
    assert(r.phase==='probe'&&r.probe&&r.message&&timing(r.refusalMs),id+' no tested refusal')
    if(!['unknown-field','negative-population'].includes(r.fault))
      assert(hash(r.sha256)&&hash(r.proof),id+' missing control')
  }else assert(typeof r.error==='string',id+' missing failure description')
}
function distribution(values){
  const v=values.filter(timing).sort((a,b)=>a-b)
  if(!v.length)return {n:0}
  const pct=p=>{
    const i=(v.length-1)*p,a=v[Math.floor(i)]
    return +(a+(v[Math.ceil(i)]-a)*(i%1)).toFixed(3)
  }
  return {n:v.length,median:pct(.5),p95:pct(.95),max:pct(1)}
}
function count(rows,adverse=false){
  const outcomes=Object.fromEntries([...(adverse?negative:normal),...unexpected].map(v=>[v,0]))
  for(const r of rows)outcomes[r.outcome]++
  const out={scheduled:rows.length,outcomes,elapsedMs:distribution(rows.map(r=>r.ms)),
    rssBytes:distribution(rows.map(r=>r.rss)),peakKiB:Math.max(...rows.map(r=>r.peakKiB))}
  if(adverse)return {...out,refusalMs:distribution(rows.map(r=>r.refusalMs))}
  const ok=rows.filter(r=>r.outcome==='accepted')
  return {...out,rate:ok.length/rows.length,at95:ok.length*100>=95*rows.length,
    drawMs:distribution(ok.map(r=>r.drawMs)),reopenAndWitnessMs:distribution(ok.map(r=>r.checkMs)),
    replayMs:distribution(ok.map(r=>r.replayMs)),
    refusalMs:distribution(rows.filter(r=>r.outcome==='refused').map(r=>r.ms)),
    variation:variety(ok.map(r=>({seed:r.seed,variation:r.checks.variation})))}
}
export function summarize(records){
  const schedule=cases()
  const rows=Array.from(records).sort((a,b)=>a.number-b.number)
  assert.equal(rows.length,schedule.length,'Incomplete or overlapping partitions')
  rows.forEach((r,i)=>validate(r,schedule[i]))
  const ordinary=rows.filter(r=>r.expected==='accept')
  const sites=benchmarks.map(site=>{
    const trials=ordinary.filter(r=>r.site===site)
    return {site,all:count(trials),development:count(trials.slice(0,80)),validation:count(trials.slice(80)),
      showcase:count(trials.slice(0,3))}
  })
  const faults=adversarial.map(fault=>({fault,...count(rows.filter(r=>r.fault===fault),true)}))
  const failures=rows.filter(r=>r.outcome!=='accepted'&&r.outcome!=='correct-refusal')
    .map(({number,site,split,seed,fault,phase,outcome})=>({number,site,split,seed,fault,phase,outcome}))
  return {contract,sites,faults,failures}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const records=process.argv.slice(2).flatMap(file=>{
    const text=readFileSync(file,'utf8')
    assert(text.endsWith('\n'),'Incomplete record')
    return text.slice(0,-1).split('\n').map(row=>JSON.parse(row))
  })
  process.stdout.write(JSON.stringify(summarize(records),null,2)+'\n')
}
