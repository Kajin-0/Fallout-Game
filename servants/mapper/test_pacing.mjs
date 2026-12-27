// Check Rev15's two different calendars on the real regional sheet.
import test from 'node:test'
import assert from 'node:assert/strict'
import {geography,quote,book} from './frontier/roads.mjs'
import {docket,DAY,sync} from './frontier/almanac.mjs'
import {newRoad} from './frontier/records.mjs'
import {xy} from './frontier/country.mjs'
import {course} from './frontier/bearing.mjs'
import * as W from './frontier/explore.mjs'

const routes=geography()
const leg=(a,b,start)=>course(routes,xy(routes.sites[a]),xy(routes.sites[b]),start)
const shops=['city','gecko','modoc','wells','redding']
for(const k of shops)routes.sites[k].map=k
const pair=[['city','gecko',1440],['city','modoc',2160],['city','wells',900],
  ['wells','modoc',1620],['modoc','redding',2880]]
function init(act1Outcome='charter'){
  const state={story:{act1Outcome},clockMin:DAY*3+360,caps:100}
  const road=newRoad(2274)
  docket(road,state)
  for(const id of shops)road.known[id]=true
  W.chartParty(routes,road)
  return {state,road}
}
test('Road timings and passes stay valuable. Loose bearings crossing the same towns pay the local price',()=>{
  const {state:s,road:r}=init()
  for(const [from,to,minutes] of pair){
    for(const [a,b] of [[from,to],[to,from]]){
      r.at=a
      for(const mode of ['foot','freight']){
        const sale=quote(routes,r,s,b,mode)
        assert.equal(sale.minutes,minutes)
        assert.equal(sale.fare>0,mode==='freight')
      }
      const times=[]
      for(const now of [360,754,1410]){
        const path=leg(a,b,now)
        times.push(path.minutes)
        assert(path.minutes>=minutes*.96&&path.minutes<=minutes*1.30)
        assert(path.road/path.length>.55)
      }
      console.log(a,b,'posted',minutes,'departing 06:00, 12:34, 23:30',...times)
    }
  }
  for(const [key,factor] of [['sneed',.5],['artie',.65]]){
    r.events[key]=true
    r.at='city'
    const d=key==='sneed'?'gecko':'modoc'
    assert.equal(quote(routes,r,s,d).minutes,pair.find(p=>p[1]===d)[2]*factor)
  }
})
test('Optional Wells costs a quarter-day. A distant ramble cannot displace the auction or pause the vote',()=>{
  const root={routes}
  for(const ending of ['charter','scandal']){
    const f=init(ending),{state:s,road:r}=f
    const pay=n=>{s.clockMin+=n}
    const follow=(points,mode)=>{
      const t=s.clockMin
      for(const id of points){
        if(mode==='road')book(routes,r,s,id,'foot')
        else W.launchWalk(routes,r,s,xy(routes.sites[id]),id)
        W.advance(root,r,s,r.trip.minutes,pay)
        assert.equal(W.arrive(routes,r,s.clockMin),id)
      }
      return s.clockMin-t
    }
    const posted=follow(['gecko','city','wells','modoc','redding'],'road')
    assert.equal(posted,5.75*DAY)
    const back=follow(['modoc','city'],'paper')
    const count=ending==='scandal'?55:60
    assert.equal(r.filed,DAY*3+360)
    assert(!r.events.survey&&!r.events.dispatch)
    const rest=count*DAY-posted-back
    pay(rest-93)
    sync(r,s.clockMin)
    assert(r.events.survey&&r.events.rations&&!r.events.bid)
    const path=W.launchWalk(routes,r,s,[220,506])
    assert(path.minutes>4.5*DAY)
    W.advance(root,r,s,path.minutes,pay)
    assert.equal(r.events.first,count*DAY+r.filed)
    assert.equal(Object.keys(r.sweeps).length,5)
    assert(r.events.bid&&r.events.dispatch)
    assert.equal(r.sweeps.stacks.state,'lost')
    console.log({ending,posted,back,rest,dispatched:r.events.first,elapsed:s.clockMin-r.filed})
  }
})
test('Reject reversed, settled or incompatible appointments before any time moves',()=>{
  const root={routes,encounters:[{id:'dogs'},{id:'stake'}]}
  const f=init(),sv=f.road.survey
  const make=(id,due)=>({id,due,reason:false,state:'ahead',east:false,bypass:true})
  sv.hooks=[make('dogs',160),make('stake',470)]
  W.checkSurvey(f,root)
  sv.hooks.reverse()
  assert.throws(()=>W.checkSurvey(f,root),/Unknown pending road call/)
  sv.hooks.reverse()
  f.road.events['passed-dogs']=true
  assert.throws(()=>W.checkSurvey(f,root),/Unknown pending road call/)
  delete f.road.events['passed-dogs']
  book(routes,f.road,f.state,'wells','freight')
  assert.throws(()=>W.checkSurvey(f,root),/ticket/)
})
