// Report every draw, including rejected studies. The held-out catalog never
// supplies a part. Re-run original topology checks and measure transfer.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {hash} from '../../gen01/stop.mjs'
import {measure} from './native.mjs'
import {draw,build} from './build.mjs'
import {studies} from './courses.mjs'
import {catalog,place} from '../cli.mjs'
import {exportStudy} from './cli.mjs'

const [kit,file,out]=process.argv.slice(2)
assert(out,'node qualify.mjs KIT MANIFEST NEW_DIRECTORY')
const lib=measure(kit,file)
mkdirSync(out)
const draws=[],types=new Set(),forms=catalog(file)
for(const brief of studies)for(const seed of [271501,271502,271509]){
  const d=draw(brief,seed),id=brief+'-'+seed
  let result
  try{
    result=build(lib,d)
  }catch(error){
    if(!error.code||error.code!=='ERR_ASSERTION')throw error
    draws.push({id,accepted:false,reason:error.message})
    console.log(id,'REFUSE',error.message)
    continue
  }
  const {metrics,text}=result,{plan,shape,knownOutline,bill}=metrics
  assert.equal(hash(text),hash(build(lib,d).text),'Replay drift')
  exportStudy(join(out,id),result)
  if(seed!==271509)for(const name of Object.keys(bill))types.add(name)
  draws.push({id,accepted:true,sha:hash(text),plan,shape,knownOutline})
  console.log(id,plan,shape,knownOutline)
}
const validation=measure(kit,file,true)
const transfer=validation.samples.map(s=>{
  const d=forms.find(d=>d.key===s.key)
  const {proof}=place(lib.ctx,d)
  assert.deepEqual(proof,d.proof,'Holdout access')
  return {ref:s.ref,key:s.key,doors:s.doors,rooms:proof.rooms,n:s.labels.length,
    registered:s.labels.filter(name=>lib.parts.has(name)).length,
    used:s.labels.filter(name=>types.has(name)).length}
})
const connections=[...validation.joins].map(([k,v])=>({key:k,count:v.n,seen:lib.joins.has(k)}))
const save=(file,data)=>writeFileSync(join(out,file),JSON.stringify(data,null,2),{flag:'wx',mode:0o600})
save('measure.json',{samples:lib.samples,joins:[...lib.joins.values()]})
save('report.json',{draws,transfer,connections})
console.log('Reproved',transfer.length,'holdouts. Directed pair types seen',
  connections.filter(c=>c.seen).length,'of',connections.length)
