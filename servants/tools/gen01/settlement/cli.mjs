import {mkdirSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {registry} from './native.mjs'
import {trial,program,frame,bake,verify} from './place.mjs'
import {hash,delta} from '../stop.mjs'
import * as X from '../../../mapper/project.mjs'

const [kit,folder,value,one]=process.argv.slice(2)
assert(kit&&folder,'node cli.mjs KIT NEW_PRIVATE_DIRECTORY [SEED [PLACE]]')
const out=resolve(folder),ctx=registry(kit)
mkdirSync(out,{mode:0o700})
for(const place of one?[one]:trial.places){
  const r=program(place,value===undefined?trial.seeds[0]:Number(value))
  const t=performance.now()
  const status={r}
  try{
    const f=frame(ctx,r),run=bake(ctx,r,f)
    const ms=performance.now()-t
    const report=verify(ctx,r,f,run.root)
    const prior=bake(ctx,r,f,true)
    verify(ctx,r,f,prior.root)
    const {fixed,...graph}=f
    Object.assign(status,{ok:true,graph,recipe:run.recipe,stats:run.stats,report,ms,
      sha:hash(run.bytes),prior:hash(prior.bytes),fixed:hash(fixed)})
    // Publish a complete pair only after both pass. Never overwrite an input.
    const folder=join(out,'.'+place)
    mkdirSync(folder,{mode:0o700})
    const save=(k,data)=>writeFileSync(join(folder,k+'.json'),data,{flag:'wx',mode:0o600})
    save('prior',prior.bytes)
    save('project',run.bytes)
    save('fixed',X.encode(X.create('gen01-'+place,fixed.title,fixed),ctx.reg))
    save('changes',JSON.stringify(delta(fixed,run.root.maps[0])))
    save('receipt',JSON.stringify(status))
    assert(!existsSync(join(out,place)))
    renameSync(folder,join(out,place))
    console.log(place,r.seed,status.sha,Math.round(ms),report.checks.parts)
  }catch(e){
    if(e instanceof TypeError||e instanceof RangeError)throw e
    writeFileSync(join(out,place+'-refusal.json'),JSON.stringify({r,reason:e.message}),{flag:'wx',mode:0o600})
    console.error(place,r.seed,e.stack.slice(0,620))
    process.exitCode=1
  }
}
