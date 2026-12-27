import test from 'node:test'
import assert from 'node:assert/strict'
import {newRoad} from './frontier/records.mjs'
import {geography,book} from './frontier/roads.mjs'
import {service,protection,settle,lines} from './frontier/pickets.mjs'
import {chart} from './frontier/country.mjs'
import {position} from './frontier/bearing.mjs'
import {docket,sync} from './frontier/almanac.mjs'
import * as M from './frontier/explore.mjs'
const routes=geography(),root={routes}
for(const k of ['city','gecko','modoc','redding'])routes.sites[k].map=k
const destinations={rail:[239,333],water:[794,142]}
const start=()=>{
  const s={clockMin:5430,story:{act1Outcome:'reformist'},caps:17}
  const r=newRoad(2679)
  docket(r,s)
  M.chartParty(routes,r)
  const tick=t=>{s.clockMin+=t;sync(r,s.clockMin)}
  const travel=n=>M.advance(root,r,s,n,tick,25,{},true)
  return {r,s,tick,travel}
}
for(const [id,target] of Object.entries(destinations)){
  test(id+' first entry, both prices, no repeat, one local hazard and a safe alternative',()=>{
    const {r,s,travel}=start()
    const step=M.launchWalk(routes,r,s,target)
    assert(!service(routes,r,s))
    const sightings=travel(step.minutes)
    if(id==='rail'){
      assert.deepEqual(sightings,['wells'])
      assert(!service(routes,r,s))
      travel(step.minutes)
    }
    const post=service(routes,r,s),p=position(routes,r)
    const cell=chart(routes).at(p)
    assert.equal(post.id,id)
    assert(step.done>0&&step.done<step.minutes)
    const copy=structuredClone(r)
    const prior=step.done,at=s.clockMin
    const choices=post.options
    assert.equal(choices.length,2)
    for(const k of choices){
      const rec=JSON.parse(JSON.stringify({road:r,state:s}))
      const check=()=>M.checkSurvey(rec,root)
      check()
      const ss=rec.state,rr=rec.road,standing={}
      const tick=t=>{ss.clockMin+=t;sync(rr,ss.clockMin)}
      const opts=lines[id].choices[k]
      if(opts.cost){
        ss.caps=0
        assert.throws(()=>settle(routes,rr,ss,standing,k,tick),/Short/)
        assert.deepEqual(rr,r)
        ss.caps=s.caps
      }
      settle(routes,rr,ss,standing,k,tick)
      assert.equal(ss.clockMin-at,opts.minutes||0)
      assert.equal(s.caps-ss.caps,opts.cost||0)
      if(opts.side)assert.equal(standing[opts.side],3)
      assert(protection(rr,cell)<0&&protection(r,cell)>0)
      assert.equal(rr.trip.done,prior)
      assert.deepEqual(position(routes,rr),p)
      check()
      for(const again of choices)assert.throws(()=>settle(routes,rr,ss,standing,again,tick),/offer/)
      rr.survey.lines[id].served=rr.survey.lines[id].seen-1
      assert.throws(check,/duty/)
    }
    if(id==='rail'){
      s.story.vcWantedMurder=true
      assert.deepEqual(service(routes,r,s).options,['ring'])
      delete s.story.vcWantedMurder
    }
    const deck={routes,encounters:[{id:lines[id].hazard,weight:3,kinds:[],danger:true}]}
    let seen=0,safe=0,spotted=0
    for(let seed=100;seed<612;seed++){
      const a=structuredClone(copy),b=structuredClone(copy)
      a.seed=b.seed=seed
      b.survey.lines[id].duty=choices[0]
      const left=M.watchCall(deck,a,s,p,0),right=M.watchCall(deck,b,s,p,0)
      if(left){seen++;if(!left.bypass)spotted++}
      if(right){assert(left&&right.bypass);safe++}
    }
    assert(seen>safe&&safe>0&&spotted>0)
    console.log({jurisdiction:id,matchedSeeds:512,seen,spotted,safe})
    const last=travel(step.minutes)
    if(id==='rail'){
      assert.deepEqual(last,['redding'])
      travel(step.minutes)
    }
    assert.equal(step.done,step.minutes)
    M.arrive(routes,r,s.clockMin)
    const back=M.launchWalk(routes,r,s,[704,263],'city')
    travel(back.minutes)
    assert.equal(r.history.filter(h=>h.line.includes(post.line.title)).length,1)
    assert(!service(routes,r,s))
  })
}
test('Posted travelers use the existing route arrangements',()=>{
  const {r,s,travel}=start()
  const quote=book(routes,r,s,'gecko','freight')
  travel(quote.minutes)
  assert.equal(s.caps,9)
  assert(!r.survey.lines)
  assert.equal(r.trip.done,1440)
})
