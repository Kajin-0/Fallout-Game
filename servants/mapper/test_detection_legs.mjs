// Paid-route calibration, not a simulation of fights. Exercise the real
// booking, roll, clock, controller and retirement. Model an immediate walk
// back to the marker in place of rendering a field or resolving combat.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import * as W from './world.mjs'
import {mix,hash} from './frontier/author.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {book,currentCall,advance,land} from './frontier/roads.mjs'
import {roadCard,registerTraffic,terrainFor} from './frontier/range.mjs'
import {tripController,inspectStops} from './frontier/stops.mjs'

const dir=process.argv[2]
const root=JSON.parse(readFileSync(dir+'/'+readdirSync(dir).find(k=>/^charter-.*json$/.test(k))))
const reg=W.prototypes(JSON.parse(readFileSync(dir+'/catalog.json')))
const {routes,encounters}=root
registerTraffic(routes)
const seen=new Set(root.maps.map(m=>m.id)),layout=new Set(),companies=new Set()
const groups={},seeds={}
function group(name){
  return groups[name]??={legs:0,minutes:0,fare:0,stops:0,detected:0,miss:0,dispatch:0,
    accepted:0,declined:0,entered:0,xp:0,minutesAtContact:0}
}
const marker={},buttons={}
global.document={getElementById:id=>buttons[id]??={}}
let tripCount=0,firstStops=0,continuous=0,inclusive=0
for(const edge of routes.links)for(const [from,to] of [[edge.a,edge.b],[edge.b,edge.a]])
for(const night of [false,true])for(const empty of [false,true])for(const skill of [15,70])
for(let i=0;i<500;i++){
  const seed=227400+i,s={story:{act1Outcome:'scandal'},caps:200,clockMin:night?1260:510}
  const r=newRoad(seed),mode=i%5?'foot':'freight'
  docket(r,s)
  r.at=from;r.known[to]=true
  if(empty)for(const c of encounters)r.events['passed-'+c.id]=true
  let xp=0
  const app={active:{road:r},root,flash(){},free:()=>true,
    live:{state:s,skill:()=>skill,engaged:()=>false,player:{cell:marker},spot:n=>{xp+=n}}}
  const ctrl=tripController(app,async(id,node,entry)=>{
    assert.equal(node,from)
    assert.equal(id,roadCard(root,currentCall(r)).map)
    assert.deepEqual(entry,root.maps.find(m=>m.id===id).trailEnds[+currentCall(r).east])
    app.field={map:{id},zone:{exits:[{trail:true,tiles:[marker]}]},visit:{flags:{}}}
  })
  const t=book(routes,r,s,to,mode,ctrl.deal),tick=n=>{s.clockMin+=n}
  const rows=['all',from+'/'+to,mode,edge.kind,night?'night':'day','skill'+skill,empty?'depleted':'fresh'].map(group)
  for(const g of rows){g.legs++;g.minutes+=t.minutes;g.fare+=t.fare}
  // No scripted summons in this sample. Check each paid departure against
  // both the previous continuous draw and the CE inclusive die.
  const u=mix(hash([seed,t.id,from,to].join('/')))()
  continuous+=+(u*100<t.risk)
  inclusive+=+(Math.floor(u*101)<t.risk)
  assert.equal(t.calls.length>0,Math.floor(u*101)<t.risk)
  if(t.calls.length)firstStops++
  assert(t.calls.filter(c=>!c.family).length<=1)
  for(const [index,c] of t.calls.entries()){
    advance(r,s,t.minutes-t.done,tick)
    assert.equal(currentCall(r),c)
    if(index)assert(c.family&&c.due>=t.calls[index-1].due+840)
    const prev=xp
    inspectStops(root,{road:r})
    const field=roadCard(root,c),d=c.detection
    if(!seen.has(field.map)){root.maps.push(terrainFor(field.map,reg));seen.add(field.map)}
    if(c.family)layout.add(c.id)
    if(c.company)companies.add(field.map)
    const counts=rows.concat(group(c.family?'repeat':'unique'),group(field.danger?'danger':'quiet'))
    const direct=d.kind==='dispatch'
    const detected=!direct&&d.roll<skill
    assert.equal(c.bypass,detected)
    assert(direct||(d.roll>=1&&d.roll<=100))
    ctrl.contact(c)
    ctrl.contact(c)
    assert.equal(xp-prev,detected?100-skill:0)
    const due=t.done
    const decline=detected&&i%2===0
    if(decline){
      ctrl.actions(c,fn=>fn())
      buttons.passStop.onclick()
    }else{
      await ctrl.enterCall(c)
      inspectStops(root,{road:r,location:'field',field:{visit:{here:field.map}}})
      assert(ctrl.atRoadEdge(c,app.field.zone.exits[0]))
      ctrl.leaveEdge(c)
    }
    assert.equal(t.done,due)
    assert.equal(c.state,'past')
    assert(!currentCall(r))
    assert.throws(()=>ctrl.leaveEdge(c))
    inspectStops(root,{road:r})
    const key=[from,to,skill,mode,field.danger?'danger':'quiet',detected?'choice':'direct'].join('/')
    if(!empty&&!night)seeds[key]??={seed,id:c.id,company:c.company,roll:d.roll,due}
    for(const g of counts){
      g.stops++;g.detected+=+detected;g.dispatch+=+direct;g.miss+=+(!detected&&!direct)
      g.accepted+=+(detected&&!decline);g.declined+=+decline;g.entered+=+!decline
      g.xp+=xp-prev;g.minutesAtContact+=due
    }
  }
  advance(r,s,t.minutes-t.done,tick)
  assert.equal(s.caps,200-t.fare)
  assert.equal(s.clockMin,t.arrival)
  land(r,s.clockMin,to,to)
  assert.equal(r.at,to)
  assert(!r.trip)
  tripCount++
}
assert.equal(tripCount,120000)
// Matched C02 corpus. SM01 adds exposure on longer trips (81,268 previously).
assert.equal(continuous,95312)
assert.equal(inclusive,94456)
assert.equal(firstStops,inclusive)
assert.deepEqual([groups.all.stops,groups.all.detected,groups.all.miss,groups.all.dispatch,
  groups.all.fare,groups.all.minutes,groups.all.xp],[129996,53460,76536,0,470400,308160000,2092860])
assert.equal(layout.size,81)
console.log(JSON.stringify({groups,layout:layout.size,companies:companies.size,seeds}))
