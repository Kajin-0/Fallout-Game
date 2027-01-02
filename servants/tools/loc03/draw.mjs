import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {context} from '../loc02/inputs.mjs'
import {brief,cases} from '../loc02/benchmarks/qualify.mjs'
import {witness} from '../loc02/benchmarks/witness.mjs'
import {generateLocation} from '../locations.mjs'
import {rooms} from '../loc02/benchmarks/variation.mjs'
import {skins} from '../../mapper/content.mjs'

const register=JSON.parse(fs.readFileSync(new URL('register.json',import.meta.url)))
const [site,dir]=process.argv.slice(2)
assert(Object.hasOwn(register,site)&&dir)
const seeds=register[site]
const ordinary=cases().filter(r=>r.site===site&&r.expected==='accept').slice(0,20)
assert.equal(new Set(seeds).size,20)
assert.deepEqual(ordinary.map(r=>r.seed),seeds)
const ctx=context(process.env.KIT,process.env.P10_MANIFEST)
for(const [i,row] of ordinary.entries()){
  const spec={...brief(row),layout:'settled'}
  const stem=join(dir,site+'-'+row.seed)
  const save=(suffix,content)=>fs.writeFileSync(stem+suffix,content,{flag:'wx'})
  save('.request',JSON.stringify(spec))
  const report={site,index:i,seed:row.seed}
  try{
    const built=generateLocation(spec,ctx)
    const {text,manifest,sha256}=built
    const checks=witness(ctx,built)
    const configs=manifest.districts.flatMap(d=>d.units.map(rooms))
    const casts=JSON.parse(text).maps.flatMap(m=>m.actors.map(a=>[m.id,a.role||a.ai,a.skin]))
    for(const [,,model] of casts)assert(skins.includes(model)&&model!=='VaultFemale','Unregistered or player model '+model)
    const sites=manifest.districts.map(d=>({map:d.map,margins:d.stats.margins,secondary:d.auxiliary,
      emitters:d.lamps.filter(l=>l.marker).length,service:d.proof.supply.length}))
    if(i===0){
      save('.json',text)
      save('.proof',JSON.stringify({manifest,report:built.report}))
    }
    Object.assign(report,{outcome:'accepted',checks,configs,casts,sites,sha256})
  }catch(e){
    Object.assign(report,{outcome:'failed',reason:e.message,trace:e.stack,attempts:e.attempts})
  }
  save('.result',JSON.stringify(report))
  console.log(site,i,row.seed,report.outcome,report.checks?.surface[0].exterior.open3??report.reason.slice(0,140))
}
