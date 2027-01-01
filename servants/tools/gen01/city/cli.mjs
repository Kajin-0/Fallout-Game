import {mkdirSync,writeFileSync,renameSync,mkdtempSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {library} from './shell.mjs'
import {freeze} from './ward.mjs'
import {graph,scaffold,generate,supply} from './city.mjs'
import {hash} from '../stop.mjs'

const [kit,out,name,seed]=process.argv.slice(2)
assert(kit&&out,'node cli.mjs KIT EMPTY_OUTPUT [PLACE [SEED]]')
const ctx=library(kit)
for(const n of seed?[Number(seed)]:freeze.seeds)for(const place of name?[name]:Object.keys(supply)){
  try{
    const dir=join(out,String(n)),g=graph(place,n)
    assert(!existsSync(join(dir,place)),'Existing destination')
    const f=scaffold(ctx,g),a=generate(ctx,g,f)
    const b=n===freeze.seeds[0]?generate(ctx,g,f,true):null
    mkdirSync(dir,{recursive:true})
    const stage=mkdtempSync(join(dir,'.draft-'))
    for(const [key,v] of Object.entries({project:a.data,receipt:JSON.stringify(a.receipt),prior:b?.data}))
      if(v)writeFileSync(join(stage,key+'.json'),v,{flag:'wx',mode:0o600})
    renameSync(stage,join(dir,place))
    console.log(place,n,hash(a.data),a.receipt.reports.map(r=>[r.public,r.checks.groups]))
  }catch(e){console.error(place,n,e.stack.slice(0,650));process.exitCode=1}
}
