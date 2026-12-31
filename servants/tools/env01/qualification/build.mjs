import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import {key} from '../../../mapper/environment/plan.mjs'
import {briefs,load,setup,prepare,before,after,save,digest,seed} from './field.mjs'

import {legs} from './legs.mjs'
const [kit,old,folder]=process.argv.slice(2)
const write=(file,data)=>fs.writeFileSync(join(folder,file+'.json'),JSON.stringify(data))
const set=await setup(kit,old)
const list=[]
for(const [i,brief] of briefs.entries()){
  const [site,title]=brief
  const base=prepare(set,brief,load(join(folder,'raw',site+'.json')))
  const runs=[before,after].map(fn=>fn(set,base))
  const [{map:b},{map:a}]=runs
  const roots=[b,a].map(map=>save(map,set.reg))
  const scenes=roots.map(root=>W.compilePlay(root.maps[0],set.reg))
  const waypoints=legs(base.path,scenes)
  const spots=waypoints.map(c=>{const {x,y}=W.hex(a,...c);return [x,y]})
  const name=String(i+1).padStart(2,'0')+'-'+site
  const log={name,site,title,seed,waypoints,spots,path:base.path,center:base.center,
    hashes:roots.map(digest),input:digest(base.m),stats:runs.map(r=>r.stats)}
  list.push(log)
  write(name,{root:roots[1],log})
  write(name+'-before',roots[0])
  write(name+'-control',base.card)
  console.log(name,base.core.size,base.path.length-1,spots.length-1,...runs.map(r=>r.map.objects.length-base.m.objects.length))
}
write('manifest',list)
