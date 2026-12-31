// R15 characterization only. Run on the pinned baseline before implementing the parallel R16 suite.
// Reference snapshot e0a71951445555837a4c1374bb73453f6b0af4c4, Node 24.24.
// From repo root run node docs/story/r16/baseline.mjs . or add --baseline for legacy tests.
// Uses test fixtures, never a game install, player save, network, or file writes.
// Prints existing behavior. A changed result deserves review, not blind rollback.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const base=resolve(process.argv.slice(2).find(a=>a!=='--baseline')||'.','servants/mapper')
if(process.argv.includes('--baseline')){
 const {spawnSync}=await import('node:child_process')
 const names='roads continuation hearing latch buzzer yard shark escrow lenora march people return_pipe lot09 vault8 expeditions mileage fallout2_mechanics story_bible winter'.split(' ')
 const run=spawnSync(process.execPath,['--test',...names.map(n=>'test_'+n+'.mjs')],{cwd:base,stdio:'inherit'})
 if(run.error)throw run.error
 process.exit(run.status??1)
}
const src=p=>readFileSync(resolve(base,p),'utf8')
const mod=p=>import(pathToFileURL(resolve(base,p+'.mjs')))
const {clerk}=await mod('charter_driver')
const {fixture}=await mod('civic_driver')
const {rulings,leavesCity,createAppeal}=await mod('frontier/bond')
const {docket,DAY}=await mod('frontier/almanac')
const {newRoad}=await mod('frontier/records')
const {winter,recordShift}=await mod('frontier/winter')
const {objection}=await mod('frontier/charter/watch')
const {docketHere}=await mod('frontier/charter/escrow')
const report={}
function part(s,a,b){let i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j)}
const fmt=runInNewContext(part(src('../engine/core.js'),'const PIPBOY_MONTHS_2274','let pipIdleTimer2274')+'\nformatClock21')
const initial=Number(src('../data/items.js').match(/clockMin:\s*(\d+)/)[1])
const stamp=d=>fmt(d).date+' '+fmt(d).time
report.clock={start:stamp(initial),examples:[]}
for(const at of [DAY*2+18*60,initial+200*DAY]){
 const r=newRoad(100),t={act1Outcome:'gate'}
 docket(r,{clockMin:at,story:t})
 const b=winter(r,t,at)
 report.clock.examples.push({filed:stamp(at),start:stamp(b.start),end:stamp(b.end)})
}
// Execute the actual hearing sections selected by the repository's own unit test.
const h=src('test_lot09.mjs'),game=runInNewContext(part(h,'function section(', "test('Holding back")+'\ngame',
 {source:src('../data/dialogs.js'),assert,runInNewContext})
const charter={withEvidence:0,without:0,offered:0,offeredWithout:0,awards:0}
for(const origin of ['voluntary','raided','slaver','outsideBorn','expelled','dontRemember','unverified'])
 for(const low of [false,true])for(const mask of [0,1,2,3]){
  const g=game({origin,patronCharterFound:!!(mask&1)},mask&2?{patronCharter:1}:{})
  g.state.low=low
  charter[mask?'withEvidence':'without']++
  if(g.bids().includes('Estate Charter')){
   charter[mask?'offered':'offeredWithout']++
   g.button(/Estate Charter/)()
   if(g.log.outcome==='charter')charter.awards++
  }
 }
report.charter=charter
const root={format:'servants.project',tokens:{cylinder:'Cylinder',chain:'Chain'},quests:{'early-grave':{title:'Fitch'},'work-detail':{title:'Detail'}},dialogues:{},maps:[{id:'chain',actors:[]},{id:'scales',actors:[]}]}
const departures=[]
for(const act1Outcome of Object.keys(rulings)){
 const story={act1Outcome,origin:'outsideBorn'}
 let dest
 const app={active:{road:{}},live:{state:{story},stat:()=>5,hide(){}},free:()=>true,slotsOpen:()=>false,
  prepareRoad(){},checkpoint(){},auto(){},flash(){},async enter(id){dest=id}}
 createAppeal(app).offer()
 await Promise.resolve()
 assert(dest)
 const {session,v,s}=fixture(root,{here:dest,story})
 const r=newRoad(42),depart=()=>leavesCity({...session,applied:undefined},r)
 depart()
 if(dest==='chain'){
  assert(r.filed==null)
  v.here='scales';v.flags['chain-free']=true
  depart()
 }
 assert(r.filed!=null)
 const n=r.history.length,caps=s.caps
 depart()
 assert.equal(s.caps,caps);assert.equal(r.history.length,n)
 departures.push({act1Outcome,dest,days:r.base,death:r.history.some(item=>item.line.includes('reported dead')),credential:r.events.bond})
}
report.departures=departures
report.reno={delivery:[],conditions:['g-letter','m-dawn','ore-tap','yardClosed','yard-result']}
for(let mask=0;mask<32;mask++){
 const x=clerk()
 for(const [i,key] of report.reno.conditions.entries())if(mask&(1<<i))(i===3?x.e:x.f)[key]=i===4?'endured':true
 const check=docketHere(x)
 x.at('reno','reno')
 if(check||x.f.delivery)report.reno.delivery.push({mask,check,delivery:!!x.f.delivery})
}
report.pen=[]
for(const dead of [true,false])for(const order of ['first','after','never']){
 const x=clerk(null,{bag:{wrench:1},skills:{speech:60,repair:62,lockpick:49}})
 Object.assign(x.f,{'g-letter':true,'m-dawn':true,'ore-tap':true,'yard-result':'endured'})
 x.e.yardClosed=true
 x.at('reno','reno')
 x.click('reno-stalled','work the delivery','take the transformer','leave')
 x.at('reno','keys')
 x.click('caleb','Follow the marks','Can you','Leave')
 if(dead)x.d.caleb=true
 const open=()=>x.click('keys-street','Free the bolt')
 const read=()=>({journal:x.v.journal.piano.ending,free:x.t.shark_club_leased_freed,shown:x.line('keys-hinge').text,XP:x.s.xpEarned})
 if(order==='first')open()
 const start=x.s.xpEarned
 x.click('keys-hinge','Pay','Leave')
 const paid=read()
 if(order==='after'&&!x.f['shark-gate'])open()
 const final=read()
 x.at('reno','bonds')
 x.click('bonds-hook','compare','leave')
 x.at('reno','outfall')
 x.click('outfall-chain','follow the guide')
 x.at('reno','drum')
 x.click('drum-spindle','look through','lift the drum','leave')
 x.at('reno','escrow')
 const stair=x.line('escrow-relay').choices.some(c=>c.label.includes('freed worker'))
 if(stair)x.click('escrow-relay','freed worker')
 report.pen.push({dead,order,paid,paidXP:paid.XP-start,final,stair,exit:x.f['bank-exit']||''})
}
report.rations=[]
for(const day of [15,69,70]){
 const x=clerk()
 Object.assign(x.t,{modoc_seed_corn:'split',modoc_freight:'cass',gecko_grow_rooms:true,klamath_grain_recovered:true,modoc_leased_freed:true})
 x.s.clockMin=x.r.filed+day*DAY
 Object.assign(x.e,{trial:x.s.clockMin,delegation:true})
 recordShift(x.r,x.t,x.s.clockMin)
 // Synthetic full cooperation, no loss. This isolates the timing predicate.
 x.s.clockMin+=10*DAY
 x.e.receipt=true
 Object.assign(x.f,{trays:true,reweighed:true,'bad-sack':true})
 const {b,ok,keys,carry,fed,yieldLoad}=objection(x)
 report.rations.push({day,keys,fed,carry,yieldLoad,ok,coverage:b.projected,viable:b.viable,trips:b.trips.length,trialGross:b.gross,trialNet:b.net,committed:b.committed})
}
const {verifyCourse,checkBench}=await mod('frontier/charter/proof')
const {standing}=await mod('frontier/charter/settle')
function validation(x){
 const rec={road:x.r,state:x.s,field:{visit:x.v}}
 try{verifyCourse(rec);checkBench(rec);return 'accepted'}catch(err){return err.message}
}
report.validation={}
for(const [key,patch] of Object.entries({plain:{},earlyDelivery:{delivery:true},shortcut:{'return-die':true},oneBell:{watching:true,bells:1},ramp:{'night-over':true,flatbed:'ramp'}})){
 const x=clerk()
 Object.assign(x.f,patch)
 report.validation[key]=validation(x)
}
report.endings={}
for(const kind of ['open','shadow','bell','annex','chief']){
 const x=clerk()
 Object.assign(x.f,{quiet:true,bells:4,stop:true})
 x.e.isolated=true
 if(kind==='open'){Object.assign(x.f,{oath:'one',majority:true,'floor-closed':true});x.t.won_floor=true;x.k.civic=1}
 if(kind==='bell')Object.assign(x.f,{'last-pump':true,sacrifice:true,scrapped:true})
 if(kind==='annex')x.f['clean-totals']=true
 if(kind==='chief')x.f.captured=true
 const available=()=>standing(x)[kind]
 const row={eligible:available()}
 for(const target of ['quiet','bells','isolated','stop']){
  const scope=target==='isolated'?x.e:x.f
  const prev=scope[target]
  scope[target]=target==='bells'?3:false
  row['without_'+target]=available()
  scope[target]=prev
 }
 report.endings[kind]=row
}
report.ramp=[]
for(const int of [1,6]){
 const x=clerk(null,{stats:{intelligence:int}})
 Object.assign(x.f,{'g-letter':true,'m-dawn':true,'ore-tap':true,'yard-result':'endured'})
 x.e.yardClosed=true
 x.at('reno','reno')
 const begin=x.s.clockMin
 const start=x.line('heel').choices.find(c=>c.apply)
 const next=x.click('heel',start.label)
 const drop=next.choices.find(c=>c.apply?.set?.flatbed==='ramp')
 x.click('heel','ramp')
 x.at('reno','keys')
 report.ramp.push({int,days:(x.s.clockMin-begin)/DAY,offered:drop.label,hasPen:x.line('keys-hinge').choices.some(c=>c.apply),lotDone:x.f['lot-done']||false,crewFree:!!x.t.shark_club_leased_freed})
}
console.log(JSON.stringify(report,null,2))
