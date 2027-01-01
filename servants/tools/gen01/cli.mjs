// Exclusive-create private output. One proposal per ID, no retry loop.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as X from '../../mapper/project.mjs'
import {kit,ids,program,propose,brief,delta,hash} from './stop.mjs'

const [path,out,arg=String(brief.master),...more]=process.argv.slice(2)
assert(path&&out&&!more.length&&/^(0|[1-9]\d*)$/.test(arg)&&Number(arg)<=0xffffffff,
  'node cli.mjs KIT NEW_PRIVATE_DIRECTORY [SEED]')
const ctx=kit(path),seed=Number(arg)
mkdirSync(out,{mode:0o700})
const write=(name,text)=>writeFileSync(join(out,name+'.json'),typeof text==='string'?text:JSON.stringify(text),{flag:'wx',mode:0o600})
write('substrate',X.encode(ctx.base,ctx.reg))
write('inputs',{seed,brief,evidence:ctx.evidence})
const index=[]
let control
for(const id of ids){
  const start=performance.now()
  const result=propose(ctx,program(seed,id))
  const {ok,root,reason,r,stages,report,stats,frame,site}=result
  const text=X.encode(root,ctx.reg)
  if(id==='control'&&seed===brief.master){
    assert(ok,reason)
    assert.equal(hash(text),readFileSync(new URL('control.sha256',import.meta.url),'utf8').trim())
  }
  if(id==='control')control=root.maps[0]
  if(ok){
    write(id+'-empty',X.encode(X.create(root.id,root.title,frame.m),ctx.reg))
    write(id+'-diff',delta(control,root.maps[0]))
  }else process.exitCode=1
  write(ok?id:id+'-rollback',text)
  write(id+'-receipt',{ok,r,reason,stages,stats,report,lineage:site?.lineage,
    locks:frame?.m.landscapeInput.lock,rollback:!ok?hash(text):undefined})
  index.push({id,kind:r.kind,ok,reason,sha256:hash(text),ms:performance.now()-start})
}
write('index',index)
console.log(JSON.stringify(index))
