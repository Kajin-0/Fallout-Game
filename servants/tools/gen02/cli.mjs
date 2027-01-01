import {hash} from '../gen01/stop.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {read} from './scan.mjs'
import {context,version,options,pad,qualify} from './library.mjs'
import {reviews,planKey} from './digest.mjs'

export function approved(record){
  const rule=reviews[record.key]
  return !!(record.accepted&&rule?.review==='approved'&&rule.ref===record.ref&&
    rule.role===record.role&&rule.sha===record.sha)
}
export function catalog(file){
  const {version:v,manifest}=read(file)
  assert.equal(v,version,'Unsupported manifest')
  const available=manifest.filter(approved)
  assert.equal(new Set(available.map(d=>d.plan)).size,available.length,'Repeated plan')
  return available
}
// A manifest is a selector. Always remount against the installed revision and
// reproduce the reviewed default pad before allowing a translation.
export function place(ctx,record,input,origin=[38,38]){
  const d=record
  assert(approved(d),'Not a reviewed form')
  assert.equal(d.key,d.old||d.geometry)
  if(!d.old&&d.fit.length)assert.deepEqual(options(ctx,d),d.fit,'Furniture selection')
  const base=qualify(ctx,pad(ctx,d),d)
  assert.equal(planKey(base.root.maps[0],ctx.reg),d.plan)
  assert.equal(d.sha,hash(base.text),'Reviewed course drift')
  return input?qualify(ctx,input,d,origin):base
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [command,file,kit,key,out,...extra]=process.argv.slice(2)
  const forms=catalog(file)
  if(command==='list'){
    for(const d of forms)console.log(d.key,d.role,d.tier,d.ref,d.width+'x'+d.height,d.proof.rooms)
  }else{
    assert(command==='place'&&out&&!extra.length,'place MANIFEST KIT KEY NEW_FILE')
    const form=forms.find(d=>d.key===key)
    assert(form,'Unknown or withheld form')
    const {text,proof}=place(context(kit),form)
    writeFileSync(out,text,{flag:'wx',mode:0o600})
    console.log(key,form.tier,proof.rooms,'rooms',proof.links.length,'leaves',proof.faces.length,'faces')
  }
}
