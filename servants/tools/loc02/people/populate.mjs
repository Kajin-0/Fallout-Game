import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {currentShift} from '../../../mapper/rotations.mjs'
import {streams} from '../inputs.mjs'
import {reservations,schedule,identify} from './shifts.mjs'
import {services} from './service.mjs'
import {network,seats,restFacing} from './seats.mjs'

function assign(m,a,minute){
  const first=currentShift(a,minute)
  const {x,y}=W.hex(m,...(first.cell||a.patrol[0]))
  Object.assign(a,{x,y})
  m.actors.push(a)
}

function kennel(m,s,r,minute){
  const {bed,loose,id}=r
  const a=s.byHex.get(String(bed)),b=s.byHex.get(String(loose))
  assert(a&&b&&W.route(a,b)&&!W.route(s.start,a),'The dog needs a closed pen with room to walk')
  const dog={id:id+'-dog',name:'Yard dog',role:'Watch dog',skin:'Dog',ai:'idle',examine:'He knows the sound of the feed pail.',
    shifts:[{at:360,kind:'meal',cell:loose},{at:600,kind:'home',cell:bed},
      {at:1020,kind:'meal',cell:loose},{at:1210,kind:'sleep',cell:bed}]}
  assign(m,dog,minute)
  return dog.id
}

export function populate(ctx,root,manifest,labor,team={}){
  const rng=streams(manifest.spec.seed,'duty/')
  let count=0,posts=0,beds=0,animals=0
  const minute=root.hero.hour*60,people=new Set(),names=new Set()
  for(const d of manifest.districts){
    const m=X.page(root,d.map),s=W.compilePlay(m,ctx.reg)
    const ward=labor.wards.find(w=>w.id===d.map)
    const roster=[]
    ward.beds=d.beds
    seats(s,d,ward,manifest.flights||[])
    const cast=ward.jobs.map(job=>identify(job,rng,team[job.id],manifest.spec.layout))
    ward.jobs.forEach((j,i)=>j.skin=cast[i].skin)
    restFacing(s,ward.jobs)
    for(const [i,job] of ward.jobs.entries()){
      const entry=cast[i]
      const shifts=schedule(job,rng.get('start/'+job.id)%30)
      const a={...entry,shifts,...(job.patrol&&{patrol:job.patrol})}
      assert(!people.has(a.id)&&!names.has(a.name),'Repeated assignment '+a.id)
      people.add(a.id);names.add(a.name)
      assign(m,a,minute)
      roster.push(a)
      job.name=a.name
      job.faction=a.faction
    }
    ward.services=services(root,m,d)
    ward.animals=d.yard.pens.map(r=>kennel(m,s,r,minute))
    ward.coverage={...reservations(roster),...network(m,ctx.reg,roster,d,root)}
    beds+=ward.coverage.beds;count+=roster.length;posts+=ward.coverage.posts;animals+=ward.animals.length
  }
  assert(count===labor.count&&posts===labor.positions&&beds===count,'Check worker, position and bed totals')
  Object.assign(manifest.seeds,rng.seeds)
  return {count,posts,beds,animals}
}
