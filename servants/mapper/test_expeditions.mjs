// Exercise the production choices without loading private art. The installed
// pointer routes, detection and live combat are in qa_expeditions.cjs.
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'
import assert from 'node:assert/strict'
const read=file=>readFileSync(new URL('../data/'+file+'.js',import.meta.url),'utf8')
const script=read('dialogs')
function part(first,last){
  const a=script.indexOf(first),b=script.indexOf(last,a)
  assert(a>=0&&b>a,first)
  return script.slice(a,b)
}
const choices=[
  part("if (id === 'courtyardBountyBoard') {","if (id === 'ridgeTrailProp') {"),
  part("if (id === 'tunnelRunner') {","if (id === 'tunnelLurker') {"),
  part("// === NEW ACT I ZONE #12:",'\n  };\n\n  // 13c.')
].join('\n')
const ridge='vcPerimeterRidge',tank='vcOverflowCistern',yard='outerCourtyard',tunnel='maintenanceTunnels'
function fixture({skills={},success=false,blue=false}={}){
  const s={solidarity:{gate:1}},state={story:s,bag:{},caps:0,combat:{foe:{hp:1}}}
  const dead=new Set(),out={xp:0},window={
    travelToZone:z=>{out.to=z},startHostileEncounter:(z,ids)=>{out.battle=[z,...ids]}
  }
  const show=(tag,name,text,buttons)=>Object.assign(out,{text,buttons})
  const ctx={state,s,window,st:()=>s,show,isNpcDead:id=>dead.has(id),life:{at:()=>[]},
    hide(){},update(){},audio:{play(){}},addRep2274(){},addHeat(){},addKarma2274(){},addSolidarity(){},
    awardXP21:n=>{out.xp+=n},hasSkill:(id,n)=>skills[id]>=n,hasStat:(id,n)=>skills[id]>=n,
    suitExposed:()=>blue,isLowInt:()=>false,skillRoll16:()=>({ok:success}),
    localTalk:(id,tag,name,skin,...a)=>show(tag,name,...a),speakAs:(tag,name,skin,...a)=>show(tag,name,...a)}
  runInNewContext(read('zones')+'\nconst Z=window.SERVANTS_ZONES;\n'+
    part('const brood =','window.runZoneAction =')+part('const escort = Symbol','const bannedTable =')+
    'this.visit=function(zoneId,id){'+choices+'}',ctx)
  const act=(z,id)=>{out.buttons=[];window.ACTIVE_ZONE_ID=z;ctx.visit(z,id)}
  const find=re=>out.buttons.find(([label])=>re.test(label))
  const pick=re=>{const row=find(re);assert(row,String(re));row[1]()}
  return {s,state,dead,out,act,find,pick,window,barrier:ctx.barrier}
}

test('Discover on foot, then use the reciprocal exits. Custody still wins.',()=>{
  const f=fixture()
  for(const [site,from,id] of [[tank,tunnel,'cisternExitDoor'],[ridge,yard,'ridgeExitTrail']]){
    f.window.ACTIVE_ZONE_ID=from
    assert(f.barrier(site))
    f.act(site,id)
    assert.equal(f.out.to,from)
  }
  f.s.ridgeDiscovered=f.s.cisternDiscovered=true
  for(const id of [tank,ridge])assert.equal(f.barrier(id),'')
  f.s.imprisoned=true
  for(const id of [tank,ridge])assert.match(f.barrier(id),/Cell B/)
})
test('Cover is one job. Never replace a party member, held runner or casualty.',()=>{
  const {act,s,find,dead,state,pick,window,out}=fixture()
  const runner=window.SERVANTS_ZONES[tunnel].zoneActors.find(a=>a.id==='tunnelRunner')
  const backup=window.SERVANTS_ZONES[tank].zoneActors.find(a=>a.id==='bexCistern')
  act(tunnel,'tunnelRunner');pick(/Cover me in/)
  act(tunnel,'tunnelRunner');assert(!find(/join my party/));assert(!find(/Cover me in/))
  assert(backup.showWhen())
  dead.add('cisternScorp1')
  act(tank,'bexCistern');pick(/flooded bridge/);pick(/Kick the grate/)
  assert.deepEqual(out.battle,[tank,'cisternScorp2','cisternScorp3'])
  s.bexServed=true
  act(tunnel,'tunnelRunner');assert(find(/join my party/))
  state.companion={id:'jora'};state.party=[{id:'bex'}]
  assert(runner.hiddenWhen()&&!backup.showWhen())
  state.party=[];window.frontierExit={held:id=>id==='bex'}
  assert(runner.hiddenWhen()&&!backup.showWhen())
  delete window.frontierExit
  dead.add('tunnelRunner');assert(!backup.showWhen())
  dead.add('bexCistern');assert(runner.hiddenWhen())
})
test('Quiet approaches risk the brood, pay for one locker and never claim a sweep',()=>{
  for(const [skill,min,re] of [['sneak',50,/Slip silently/],['outdoorsman',35,/Read the damp/]]){
    const skills={[skill]:min-1}
    const denied=fixture({skills});denied.act(tank,'connarFootlocker');assert(!denied.find(re))
    skills[skill]=min
    for(const success of [false,true]){
      const {act,pick,state,s,out,find}=fixture({skills,success})
      act(tank,'connarFootlocker');pick(re)
      if(success){
        act(tank,'connarFootlocker');assert(!find(re))
        assert.equal(state.bag.connarHolotape,1);assert.equal(state.bag.ammo,14)
        assert.equal(state.caps,35);assert.equal(out.xp,90)
      }else{
        assert.equal(out.battle.length,4);assert(!s.connarLastStandLooted);assert.equal(out.xp,0)
      }
      act(yard,'courtyardBountyBoard');assert(!find(/Claim Contract #3/))
    }
  }
})
test('Only three deaths earn the bounty. A sunken box stays lost.',()=>{
  const {act,pick,dead,s,find,out,state}=fixture()
  s.tapeOnly=s.connarLastStandLooted=true
  for(let i=1;i<=3;i++){
    act(yard,'courtyardBountyBoard');assert(!find(/Claim Contract #3/))
    dead.add('cisternScorp'+i)
  }
  act(yard,'courtyardBountyBoard');pick(/Claim Contract #3/)
  act(yard,'courtyardBountyBoard');assert(!find(/Claim Contract #3/))
  act(tank,'connarFootlocker')
  assert.equal(state.caps,120);assert.equal(out.xp,90);assert.deepEqual(state.bag,{})
})
test('Courier, transmitter and the two patrol log decisions are independent',()=>{
  const {act,pick,find,s,state,out}=fixture({blue:true,skills:{IN:6,science:40}})
  act(ridge,'ridgeWaybill');pick(/Pocket the Stamped/)
  act(ridge,'haldenBos');pick(/Recognize the stamp/);assert.equal(state.bag.reddingWaybill,1)
  act(yard,'courtyardBountyBoard');pick(/Turn in Stamped/)
  act(ridge,'ridgeWaybill');assert(!state.bag.reddingWaybill)
  assert.equal(state.caps,85);assert.equal(out.xp,95);assert(!s.haleOutcome&&!s.relaySilenced)
  act(ridge,'relayBeacon');assert(!find(/Shut down/))
  act(ridge,'haleEnclave');pick(/Step straight/)
  assert.equal(s.haleOutcome,'talked');assert(!s.relaySilenced)
  act(ridge,'relayBeacon');pick(/Shut down the looping/)
  act(ridge,'relayBeacon');assert(!find(/Shut down/))
  assert(s.relaySilenced&&!s.bosRecognized)
  act(ridge,'haldenBos');pick(/Hand Knight Torrence/)
  act(ridge,'haldenBos');assert(!find(/Hand Knight Torrence/))
  assert(s.bosRecognized&&!s.rookGotEnclaveDisk);assert.equal(state.bag.enclaveHolodisk,1)
})
