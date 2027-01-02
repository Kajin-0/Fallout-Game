import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {studies} from '../../../mapper/loc02/benchmarks.mjs'
import {conditionSet} from '../../../mapper/loc02/conditions.mjs'
import {developed} from '../architecture/neighborhood.mjs'
import {jobs,bedding} from '../people/demand.mjs'
import {addBeds} from '../people/quarters.mjs'
import {populate} from '../people/populate.mjs'
import {porter} from '../levels/stack.mjs'
import {dusthaven} from './dusthaven.mjs'
import {junction} from './junction.mjs'
import {ashford} from './ashford.mjs'
import {hollows} from './hollows.mjs'
import {ironworks} from './ironworks.mjs'
import {mercer} from './mercer.mjs'
import {providence} from './providence.mjs'
import {facility} from './station.mjs'
import {rights} from './rights.mjs'

const programs={dusthaven,ashford,ironworks,'old-providence':providence,'fort-mercer':mercer,'red-junction':junction,'the-hollows':hollows}
const permanent=['shack','home','compound','tenement','hotel']
function staffing(def){
  const plan={},team={}
  for(const [lot,title,post,service,name,sex,faction] of def.staff){
    const duties=plan[lot]??=[]
    duties.push([title,post,service])
    team[jobs([lot],plan).at(-1).id]={name,female:sex==='F',faction}
  }
  const wards=def.wards.map(w=>({id:w.id,jobs:jobs(w.uses.filter(l=>plan[l]),plan)}))
  const all=wards.flatMap(a=>a.jobs)
  assert.equal(all.length,def.staff.length,'Missing post')
  const labor={wards,count:all.length,positions:new Set(all.map(j=>j.post)).size}
  return {team,labor}
}
export function neighborhood(ctx,spec,def){
  const {team,labor}=staffing(def)
  return developed(ctx,spec,{
    ...def,conditions:conditionSet(def.conditions),generation:'loc02/v2.8',
    reserveHousing(opts){
      const ward=labor.wards.find(w=>w.id===opts.layout.w.id)
      addBeds(opts,ward.jobs,permanent)
    },
    staff(ctx,root,manifest,batch){
      const ward=id=>{
        const d=manifest.districts.find(w=>w.map===id)
        const m=X.page(root,id)
        return {m,d,sc:W.compilePlay(m,ctx.reg)}
      }
      if(!manifest.porter)manifest.porter=porter(root,ctx.reg,spec.layout)
      root.maps[0].actors.find(a=>a.id==='porter').examine='Travels light and waits for you at the crossing.'
      for(const d of manifest.districts){
        const roster=labor.wards.find(w=>w.id===d.map)
        d.beds=bedding(d.units)
        assert.equal(d.beds.length,roster.jobs.length,'Beds and crew at '+d.map)
      }
      labor.coverage=populate(ctx,root,manifest,labor,team)
      manifest.labor=labor
      manifest.walk=def.walk
      return ()=>{manifest.study=def.setup({ctx,root,ward,manifest,batch})}
    }
  })
}
export function fieldStudy(ctx,spec){
  const brief=studies.find(s=>s.recipe===spec.recipe)
  assert(brief,'Unrecognized field study')
  const id=spec.recipe.slice(6)
  const plan=programs[id]
  const result=id==='station-twelve'?facility(ctx,spec):
    neighborhood(ctx,spec,typeof plan==='function'?plan(spec):plan)
  assert.equal(result.report.maps.length,brief.maps,'Unexpected district count')
  rights(JSON.parse(result.text))
  return result
}
