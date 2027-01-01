// Matched road reservations. The only synthetic terrain penalty is supplied
// directly to the notice rule. The campaign chart has no verified tile link.
import test from 'node:test'
import assert from 'node:assert/strict'
import {newRoad} from './frontier/records.mjs'
import {docket,DAY} from './frontier/almanac.mjs'
import {geography,quote,book,inspect} from './frontier/roads.mjs'
import {exposure,darkness,journey,locate} from './frontier/bearing.mjs'
import {advance,checkSurvey,launchWalk} from './frontier/explore.mjs'
import {between,chart} from './frontier/country.mjs'
import {deal,selectionDraw} from './frontier/deck.mjs'
import * as D from './frontier/detection.mjs'

const routes=geography(),root={routes,encounters:[]}
for(const k of ['city','gecko','modoc','redding'])routes.sites[k].map=k
const ticket={kind:'pipeline',id:1,from:'city',to:'gecko',mode:'foot',minutes:3200,risk:100}
const deck=['traveler','rats'].map(id=>({id,kinds:['pipeline'],weight:5}))
function party(seed=40,clockMin=5355,perks=[]){
  const state={clockMin,story:{act1Outcome:'reformist'},caps:100,perks}
  const road=newRoad(seed)
  docket(road,state)
  return {road,state}
}
function step({road,state},minutes,limit=Infinity){
  advance(root,road,state,minutes,n=>{
    const ticks=(state.clockTick||0)+Math.min(limit,Math.round(n*600))
    state.clockMin+=Math.floor(ticks/600)
    state.clockTick=ticks%600
  },60)
}
test('Booking, next watch and free walking at 12 clock boundaries each',()=>{
  const errors=[]
  for(const time of [360,720,1080,1140])for(const offset of [-1,0,1]){
    const minute=time+offset,night=minute<360||minute>=1080
    const {road:r,state:s}=party(40,4*DAY+minute)
    // On this stream the second watch is due 1,965 minutes in. Its draw
    // (0.3364) lies between the day and night pipeline frequencies.
    const calls=deal(deck.slice(0,1),ticket,r,{...s,clockMin:s.clockMin-1965},60,true)
    const actual=[quote(routes,r,s,'gecko').night,calls.some(c=>c.due===1965),exposure({risk:10},minute)===23]
    for(const [i,value] of actual.entries())if(value!==night)errors.push([minute,['book','watch','walk'][i],value])
    assert.equal(darkness(minute),minute<360||minute>=1140)
  }
  assert.deepEqual(errors,[])
})
test('Morning, afternoon and night are independent of travel speed',()=>{
  for(const [n,part] of [[359,'night'],[360,'morning'],[719,'morning'],[720,'afternoon'],[1079,'afternoon'],[1080,'night']])
    assert.equal(D.encounterBand(2*DAY+n),part)
})
test('Terrain crossings, partial minute, split advance and reload pay for the same walk',()=>{
  for(const rank of [0,1,2]){
    const f=party(40,5355,Array(rank).fill('pathfinder'))
    const t=launchWalk(routes,f.road,f.state,[495,300])
    const path=journey(routes,t)
    assert.deepEqual([...new Set(path.pieces.map(v=>chart(routes).at(between(v.p,v.q,.5)).id))],['sage','salt','wash'])
    const split=structuredClone(f)
    step(f,t.minutes)
    assert.equal(t.done,t.minutes)
    assert.equal(f.state.clockMin,5355+t.minutes)
    step(split,8,1137)
    assert.deepEqual([split.road.trip.done,split.road.trip.partialTicks],[1,537])
    checkSurvey(split,root)
    const restored=JSON.parse(JSON.stringify(split))
    inspect(restored.road,restored,routes)
    for(let i=0;i<=t.minutes;i+=23)step(restored,23)
    assert.equal(restored.road.trip.partialTicks,undefined)
    assert.deepEqual(restored.state,f.state)
    assert.deepEqual(restored.road.survey,f.road.survey)
    assert.deepEqual(locate(path,restored.road.trip.done),[495,300])
  }
})
test('Scout stays bounded and keeps discovery on revisits and reload',()=>{
  for(const perks of [[],['scout']]){
    const f=party(40,5355,perks)
    launchWalk(routes,f.road,f.state,[605,319])
    const count=sv=>sv.fog.replaceAll('0','').length
    step(f,1)
    const n=perks.length?45:26
    assert.equal(count(f.road.survey),n)
    const saved=structuredClone(f)
    checkSurvey(saved,root)
    step(saved,0)
    step(saved,1)
    assert.equal(count(saved.road.survey),n)
    assert.deepEqual(saved.road.survey.seen,f.road.survey.seen)
  }
})
test('CE strict frequency limit, inclusive high roll, difficulty in both directions',()=>{
  for(const [gameDifficulty,threshold] of [[0,28],[1,30],[2,32]]){
    const s={gameDifficulty}
    for(const base of [0,14,30,100]){
      const rate=base===30?threshold:base
      assert.equal(D.encounterRate(s,base),rate)
      for(const i of [0,rate-1,rate,100])if(i>=0)
        assert.equal(D.frequencyTest(s,base,(i+.1)/101),i<rate)
    }
  }
})
test('Luck, difficulty and travel perks move eligible draws, never exhausted entries or the due minute',()=>{
  const {state:s,road:r}=party(40)
  const low=4.5/11
  const pick=(luck,gameDifficulty,perks=[])=>selectionDraw({profile:{luck},gameDifficulty,perks},10,low)
  assert.deepEqual([pick(5,1),pick(6,1),pick(4,1),pick(5,0),pick(5,2)],[4,5,3,9,0])
  for(const [p,w] of [['explorer',2],['ranger',1],['scout',1],['pathfinder',0]])
    assert.equal(pick(5,1,[p,p]),4+w)
  assert.equal(selectionDraw(s,10,1-Number.EPSILON),9)
  assert.equal(selectionDraw(s,0,low),0)
  r.events['passed-traveler']=true
  const [c]=deal(deck,ticket,r,s,60)
  assert.equal(c.id,'rats')
  const [easy]=deal(deck,ticket,r,{...s,gameDifficulty:0,profile:{luck:10}},60)
  assert.equal(easy.due,c.due)
  r.events['passed-rats']=true
  assert.deepEqual(deal(deck,ticket,r,s,60),[])
})
test('An unavailable tracker cannot spot for the party and another owner cannot supply a sensor',()=>{
  const a={hp:27,skills:{outdoorsman:80},bag:{motionSensor:1}}
  const s={party:[a],companion:{skills:{outdoorsman:50}}}
  assert.equal(D.bestTracker(s,46),80)
  for(const k of ['dead','hidden','downed','ko','hostile','waitingZone','hp']){
    const p={...a,[k]:k==='hp'?0:1}
    assert.equal(D.bestTracker({...s,party:[p]},46),50,k)
  }
  s.bag={motionSensor:2}
  assert.deepEqual(D.trackingInputs(s,46),{base:80,sensor:true,tile:0})
  const f=party()
  const t=book(routes,f.road,{...f.state,...s},'gecko','foot',(q,r,s)=>deal(deck,ticket,r,s,46))
  const d=t.calls[0].detection
  assert.deepEqual([d.base,d.sensor,d.skill,d.tile,d.threshold],[80,true,95,0,95])
})
test('Strict 84/85 boundary, paid once across reload and preserved legacy tickets',()=>{
  for(const [seed,roll] of [[340,84],[48,85]]){
    const r={seed,serial:1}
    const c=D.reserve({id:'rats',state:'warned'},seed+'/leg/1',{base:80,sensor:true,tile:-10})
    assert.deepEqual([c.detection.roll,c.detection.threshold,c.bypass],[roll,85,roll===84])
    assert(D.validNotice(r,c))
    for(const patch of [{base:60},{sensor:false},{tile:0},{skill:94},{threshold:84},{tile:undefined}])
      assert(!D.validNotice(r,{...c,detection:{...c.detection,...patch}}))
    const legacy={...c,detection:{kind:'roll',stamp:c.detection.stamp,skill:85,roll}}
    for(const call of [c,legacy]){
      assert(D.validNotice(r,call))
      assert.equal(D.spottingXP(call),roll===84?15:0)
      const copy=JSON.parse(JSON.stringify(call))
      assert(D.validNotice(r,copy))
      assert.equal(D.spottingXP(copy),0)
    }
  }
})
test('Scout clips at the chart edge without wrapping to the other side',async()=>{
  const {chartParty,fogRows,fogCols}=await import('./frontier/explore.mjs')
  for(const y of [20,580]){
    const f=party(40,5355,['scout'])
    const sv=chartParty(routes,f.road)
    sv.camp=[900,y]
    const initial=sv.fog
    launchWalk(routes,f.road,f.state,[888,y])
    step(f,1)
    const changed=[...sv.fog].flatMap((c,k)=>initial[k]!==c?[k]:[])
    assert.equal(sv.fog.length,fogRows*fogCols)
    assert(changed.length>0&&changed.length<45)
    assert(changed.every(k=>k%fogCols>=53&&Math.abs(Math.floor(k/fogCols)-Math.floor(y/16))<=3))
    checkSurvey(structuredClone(f),root)
  }
})
test('Foot traffic uses the encounter period and each saved watch keeps the original equipment',async()=>{
  const {watchCall}=await import('./frontier/explore.mjs')
  for(const minute of [1079,1080,1139,1140]){
    const {road:r,state:s}=party(55,3*DAY+minute)
    const p=[605,319],cell=chart(routes).at(p)
    const kind=cell.road?.edge.kind||cell.area?.kind||cell.kind
    const encounters=['night','sun'].map(period=>({id:period,kinds:[kind],weight:1,cross:[cell.id],period}))
    launchWalk(routes,r,s,p)
    r.survey.walked=r.trip.done=420
    s.bag={motionSensor:2}
    const c=watchCall({routes,encounters},r,s,p,60)
    assert.equal(c.id,minute<1080?'sun':'night')
    s.bag={}
    assert(D.validNotice(r,c))
    assert.deepEqual([c.detection.base,c.detection.sensor,c.detection.tile,c.detection.threshold],[60,true,0,80])
  }
})
