import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import * as X from '../../../mapper/project.mjs'
import {library,forms} from './shell.mjs'
import {cores,freeze,district,frame,paint,qualify} from './ward.mjs'
const ctx=library(process.argv[2])
for(const seed of freeze.seeds)for(const place of Object.keys(cores)){
  try{
    const r=district(place,seed),f=frame(ctx,r)
    const {map,recipe,stats}=paint(ctx,r,f)
    const data=X.encode(X.create('gen01-'+place,r.title,map),ctx.reg)
    const root=X.decode(data,ctx.reg)
    assert.equal(X.encode(root,ctx.reg),data)
    const report=qualify(ctx,f,root.maps[0])
    const dir=join(process.argv[3],String(seed),place)
    mkdirSync(dir,{recursive:true})
    writeFileSync(join(dir,'project.json'),data)
    const {fixed,...structure}=f
    writeFileSync(join(dir,'receipt.json'),JSON.stringify({r,structure,report,recipe,stats}))
    console.log(place,seed,r.block,r.program.forms.map(k=>forms[k].pitch),report.doors.map(d=>d.joins.length),
      f.track.length,report.public,report.groups.length)
  }catch(e){console.error(place,seed,e.stack.slice(0,550));process.exitCode=1}
}
