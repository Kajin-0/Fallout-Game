// node test_mech03_receipts.mjs /path/to/M01
// Exercise an installed controller with its own charter and generated trail
// exits. The harness models standing at a marker. No battle or UI is filmed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const build=resolve(process.argv[2])
const load=k=>import(pathToFileURL(build+'/servants/mapper/'+k+'.mjs'))
const read=k=>JSON.parse(readFileSync(build+'/kit/'+k+'.json'))
const {prototypes}=await load('world')
const [{docket},{newRoad,readCampaign},roads,survey,range,stops,{xy},{validNotice,spottingXP}]=
  await Promise.all(['almanac','records','roads','explore','range','stops','country','detection'].map(k=>load('frontier/'+k)))
const catalog=read('catalog'),root=read('charter-'+catalog.charterHash),{routes}=root
const reg=prototypes(catalog)
range.registerTraffic(routes)
const buttons={}
global.document={getElementById:id=>buttons[id]??={}}
const rows=[]
for(const mode of ['foot','freight','walk'])for(const action of ['decline','accept','reload','return']){
  const seed=227404,open=mode==='walk',fare=mode==='freight'?8:0
  const minutes=open?1596:1440,due=open?840:645,roll=open?37:47
  const marker={},exit={trail:true,tiles:[marker]}
  const app={active:{road:newRoad(seed),state:{caps:200,hp:28,xpEarned:0,clockMin:510,story:{act1Outcome:'scandal'}}},
    root,flash(){},free:()=>true,live:{skill:()=>70,player:{cell:marker},engaged:()=>false,
      get state(){return app.active.state},spot:n=>app.active.state.xpEarned+=n}}
  const road=()=>app.active.road,state=()=>app.active.state,call=()=>roads.currentCall(road())
  const advance=()=>survey.advance(root,road(),state(),minutes,n=>{state().clockMin+=n},70)
  const check=record=>{
    roads.inspect(record.road,record,routes)
    survey.checkSurvey(record,root)
    stops.inspectStops(root,record)
  }
  let entries=0,ctrl
  const field=id=>({map:{id},zone:{exits:[exit]},visit:{flags:{}}})
  function controller(){
    return stops.tripController(app,async(id,from,entry)=>{
      assert.equal(from,'city')
      assert.equal(id,range.roadCard(root,call()).map)
      assert.deepEqual(entry,root.maps.find(m=>m.id===id).trailEnds[+call().east])
      // District departure installs a different object, as in enterCall.
      app.active=readCampaign(JSON.stringify(app.active))
      Object.assign(app.active,{location:'field',field:{visit:{here:id}}})
      app.field=field(id)
      entries++
    })
  }
  function reopen(){
    const saved=JSON.stringify(app.active)
    app.active=readCampaign(saved)
    check(app.active)
    assert.equal(JSON.stringify(app.active),saved)
    app.field=app.active.location==='field'?field(app.active.field.visit.here):null
    ctrl=controller()
  }
  ctrl=controller()
  docket(road(),state())
  const t=open?survey.launchWalk(routes,road(),state(),xy(routes.sites.gecko),'gecko'):
    survey.ticket(routes,road(),state(),'gecko',mode,ctrl.deal)
  assert.deepEqual([t.fare,t.minutes,state().caps],[fare,minutes,200-fare])
  check(app.active)
  advance()
  assert(call()?.bypass)
  const {id,detection:d}=call(),{stamp}=d
  assert.deepEqual([d.roll,d.skill,d.tile,d.paid,call().due,t.done,state().clockMin],[roll,70,0,undefined,due,due,510+due])
  const card=range.roadCard(root,call())
  if(!root.maps.some(m=>m.id===card.map))root.maps.push(range.terrainFor(card.map,reg,root))
  ctrl.contact(call())
  assert.equal(d.paid,true)
  const receipt=JSON.stringify(d)
  check(app.active)
  if(action==='reload'){
    reopen()
    state().bag={motionSensor:1}
    assert(validNotice(road(),call()))
    // Result-only legacy bookings never acquire a new award on restore.
    const old={...call()}
    delete old.detection
    assert(validNotice(road(),old))
    assert.equal(spottingXP(old),0)
    const prior={...old,detection:{kind:'roll',stamp,skill:70,roll,paid:true}}
    assert(validNotice(road(),prior))
    assert.equal(spottingXP(prior),0)
  }
  ctrl.contact(call())
  assert.equal(JSON.stringify(call().detection),receipt)
  advance()
  assert.equal(road().trip.done,due)
  ctrl.actions(call(),fn=>fn())
  const enter=action==='accept'||action==='return'
  if(enter){
    await buttons.enterStop.onclick()
    assert.equal(call().state,'at')
    check(app.active)
    if(action==='return')reopen()
    assert(ctrl.atRoadEdge(call(),exit))
    assert.equal(JSON.stringify(call().detection),receipt)
    const here=call()
    ctrl.leaveEdge(here)
    assert.throws(()=>ctrl.leaveEdge(here))
  }else{
    buttons.passStop.onclick()
    assert.throws(()=>buttons.passStop.onclick())
  }
  assert(!call())
  assert.equal(entries,+enter)
  const done=road().trip.calls.find(c=>c.id===id)
  assert.equal(done.state,'past')
  assert.equal(JSON.stringify(done.detection),receipt)
  assert.deepEqual([state().caps,state().clockMin,state().xpEarned],[200-fare,510+due,30])
  reopen()
  advance()
  assert(!call())
  assert.equal(survey.arrive(routes,road(),state().clockMin),'gecko')
  assert.deepEqual([state().caps,state().clockMin,state().xpEarned,road().visits.gecko],[200-fare,510+minutes,30,1])
  assert.equal(road().history.filter(h=>h.line.includes('spotted a roadside encounter')).length,1)
  assert(!road().trip)
  check(app.active)
  rows.push({mode,action,seed,id,stamp,roll,due,fare,minutes,xp:state().xpEarned,entries,destination:road().at})
}
assert.equal(rows.length,12)
console.log(JSON.stringify(rows,null,2))
