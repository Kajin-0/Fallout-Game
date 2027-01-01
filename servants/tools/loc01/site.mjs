import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {defaults,specification} from '../../mapper/location-spec.mjs'
import {compiler,compose,sources,checkGraph} from '../../mapper/environment/compose.mjs'
import {study} from '../plan01/study.mjs'
import {frontage} from './frontage.mjs'
import {standing} from './fixtures.mjs'
import {streets} from './roads.mjs'

export function neighbourhood(lib){
  const {reg,kit}=lib.ctx
  const make=compiler(reg,Object.fromEntries(sources.map(id=>[id,JSON.parse(readFileSync(
    join(kit,'survey/sites','survey-'+id+'.json'))).maps[0]])))
  return (kind,seed,site=defaults())=>{
    specification({version:1,recipe:'site/'+kind,seed,site})
    const {brief,upkeep,time}=site
    const {root,metrics,d}=study(lib,brief,seed),m=root.maps[0]
    const front=frontage(m,reg,d,metrics.origin,metrics.proof,upkeep)
    const path=streets(m,reg,d,metrics,kind)
    const profile=({rock:'rock',wood:'wood',dirt:'road',yard:'yard'})[kind]||'yard'
    const {options,...road}=path
    const lit=upkeep!=='vacant'&&['paved','crossroads','yard'].includes(kind)
    if(lit){
      const sc=W.compilePlay(m,reg),u=metrics.origin[0]+d.gates[0].x
      // Find a clear sidewalk lamp on the building side of the road,
      // beyond the line from the street to the public door.
      const near=c=>{
        const [a,b]=W.tileAt(m,c)
        return b===road.lane&&Math.abs(a-u)>=3&&Math.abs(a-u)<=5&&a<road.side-1
      }
      const lamp=standing(m,reg,sc.cells,new Set(),'light-street',seed,'FLAMP5',near)
      front.lamps.push(lamp.id)
    }
    const service=upkeep==='vacant'?'salvage':({D:'stores',shop:'trade',home:'home',workshop:'repair'})[brief]
    const {plan,map,stats}=compose(m,reg,make,{profile,seed,constraints:options,service,context:'exposure-v1'})
    assert.deepEqual(map.objects.slice(0,m.objects.length),m.objects)
    for(const k of options.lock)assert.equal(map.terrain[k],m.terrain[k])
    root.hero.hour=time==='night'?22:10
    root.id='plan01-'+kind+'-'+brief.toLowerCase()+'-'+seed
    root.title=brief+' · '+kind+' '+seed
    root.maps[0]=map
    const text=X.encode(root,reg),saved=X.decode(text,reg)
    assert.equal(X.encode(saved,reg),text)
    const sc=W.compilePlay(saved.maps[0],reg)
    checkGraph(plan,sc,options)
    const open=structuredClone(saved.maps[0])
    for(const o of open.objects)if(o.door&&!o.door.locked)o.door.open=true
    const play=W.compilePlay(open,reg)
    for(const face of [...metrics.proof.faces,...metrics.proof.visits.flatMap(v=>[v.work,v.companion])]){
      const c=play.byHex.get(String(face))
      assert(c&&W.route(play.start,c),'Lost an indoor working face')
    }
    const audit=X.audit(saved,reg)
    assert.deepEqual(audit.errors,[])
    return {root:saved,text,metrics:{kind,seed,site,front,road,stats,warnings:audit.warnings,
      locked:options.lock.length,route:plan.route.size,rooms:metrics.proof,building:metrics.mask}}
  }
}
