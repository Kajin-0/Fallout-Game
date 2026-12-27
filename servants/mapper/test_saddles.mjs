import assert from 'node:assert/strict'
import {newRoad} from './frontier/records.mjs'
import {geography} from './frontier/roads.mjs'
import {course,position} from './frontier/bearing.mjs'
import {tile} from './frontier/country.mjs'
import {markers} from './frontier/saddles.mjs'
import {docket,sync} from './frontier/almanac.mjs'
import * as M from './frontier/explore.mjs'
const routes=geography(),root={routes}
for(const id of ['city','gecko','modoc','redding'])routes.sites[id].map=id
const both=markers(routes,3)
assert.equal(both.length,2)
for(const {bit,title,line} of both){
  const [a,p]=line,b=line.at(-1)
  const r=newRoad(721+bit)
  const s={clockMin:540,story:{act1Outcome:'ncr'}}
  docket(r,s)
  M.chartParty(routes,r)
  const move=n=>M.advance(root,r,s,n,m=>{s.clockMin+=m;sync(r,s.clockMin)},28)
  r.survey.camp=a
  const t=M.launchWalk(routes,r,s,p),raw=t.minutes
  assert(!r.survey.cuts&&!t.walk.cuts)
  move(raw-1)
  assert.equal(r.survey.cuts,bit)
  const restored=structuredClone({road:r,state:s})
  M.checkSurvey(restored,root)
  assert.deepEqual(position(routes,r),position(routes,restored.road))
  assert.equal(t.minutes,raw)
  move(1)
  M.arrive(routes,r,s.clockMin)
  const cut=M.launchWalk(routes,r,s,b)
  assert.equal(cut.walk.cuts,bit)
  move(120)
  const income=structuredClone({road:r,state:s})
  M.checkSurvey(income,root)
  income.road.trip.walk.cuts=3
  assert.throws(()=>M.checkSurvey(income,root),/mountain trail/)
  const durations=[]
  for(const [u,v] of [[a,b],[b,a]]){
    const leg=course(routes,u,v,540),next=course(routes,u,v,540,bit)
    assert.deepEqual(leg.via,[])
    assert.deepEqual(next.via,[title])
    assert(next.minutes<leg.minutes)
    durations.push([leg.minutes,next.minutes])
  }
  const edited=structuredClone(routes)
  edited.country.tiles={[tile(p)]:'water'}
  assert(!markers(edited,3).some(c=>c.bit===bit))
  assert(!course(edited,a,p,530,3))
  console.log('PASS',title,'morning comparisons both ways',durations,'recovery and edited closure')
}
