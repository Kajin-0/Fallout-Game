// Same ENV windows, native contact roles, protected cells and scorer in both arms.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import {pair,name} from '../../../mapper/environment/plan.mjs'
import {surveyCell} from '../../../mapper/frontier/desert.mjs'
import {brief} from '../stop.mjs'
import {setup,load,prepare,after,save} from '../../env01/qualification/field.mjs'
import {neighbours,adjacent,tv,change,within} from '../../env01/qualification/score.mjs'
import {clusterStudy,patches,clearings} from '../../env01/qualification/spatial.mjs'

const trial=load(new URL('trial.json',import.meta.url))
const [kit,old,rawDir,out,mode]=process.argv.slice(2)
const set=await setup(kit,old),{reg}=set
const roles=load(join(rawDir,'roles.json')),reports=[],panels=[]
mkdirSync(out,{mode:0o700})
const write=(file,data)=>writeFileSync(join(out,file+'.json'),JSON.stringify(data),{mode:0o600,flag:'wx'})
for(const [site,land,card,profile] of [...trial.known,...mode==='known'?[]:trial.fresh]){
  const raw=load(join(rawDir,site+'.json'))
  set.sites[site]=load(join(kit,'survey/sites/survey-'+site+'.json')).maps[0]
  const report={site,family:raw.family,sha:raw.sha,center:raw.center,rows:[]}
  reports.push(report)
  let base
  try{base=prepare(set,[site,site,raw.center,land,card,profile],raw)}
  catch(e){report.refusal=e.message;console.log(site,'refused',e.message);continue}
  const {core,cells,m,center}=base,paint=new Set(m.landscapeInput.paint)
  const cluster=clusterStudy(core)
  const sample=(pts,floor)=>({...neighbours(core,pts),all:adjacent(cells,floor),paint:adjacent(paint,floor),
    clearing:clearings(core,pts),pairs:cluster(pts),rim:patches(cells,paint,floor)})
  const reference=sample(raw.nature.map(([h])=>surveyCell(h)).filter(c=>core.has(String(c))),raw.floor)
  Object.assign(report,{core:core.size,tiles:cells.size,paint:paint.size,reference})
  const known=trial.known.some(t=>t[0]===site)
  for(const seed of (known?[brief.master,...trial.terrain]:trial.terrain)){
    for(const arm of ['prior','exposure-v1']){
      let result
      try{result=after(set,base,seed,arm==='prior'?undefined:arm)}
      catch(e){report.rows.push({seed,arm,refusal:e.message});console.log(site,arm,seed,e.message);continue}
      const {map,stats}=result
      const root=save(map,reg)
      const pts=map.objects.slice(m.objects.length).filter(o=>roles[name(reg,o.proto)])
        .map(o=>pair(W.hexAt(m,o))).filter(c=>core.has(String(c)))
      const floor=Object.fromEntries([...cells].map(k=>[k,name(reg,map.terrain[k])]))
      assert(Object.values(floor).every(Boolean))
      const values=sample(pts,floor)
      const delta={density:change(reference.density,values.density),spacing:change(reference.spacing,values.spacing),
        all:tv(reference.all,values.all),paint:tv(reference.paint,values.paint)}
      const pass=Object.fromEntries(Object.entries(delta).map(([k,v])=>[k,within(v,['all','paint'].includes(k)?.1:10)]))
      report.rows.push({seed,arm,values,delta,pass,veto:stats.veto,exposure:stats.exposure})
      console.log(site,seed,arm,values.n+'/'+reference.n,...Object.values(delta).map(d=>d?.toFixed(3)??'NA'))
      const id=site+'-'+seed+'-'+arm
      write(id,root)
      panels.push({id,file:join(out,id+'.json'),center,width:1440,height:900,zoom:.5276829769736842,floor:true})
    }
  }
}
write('panels',panels)
write('metrics',reports)
