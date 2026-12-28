// IV-C. Four actual feeder positions. A burned-out housing will carry
// exactly one neighboring return. Remote assistance needs a living crew.
import {say,choose as act,back,exit,text,close,alive} from './counter.mjs'
import {teams,current,objection,localCrew,attending,quote,end,lost,free,danger} from './watch.mjs'

export const live=['gecko','klamath','den','uplink']
const indicators=['Reactor','Caves','Warehouse','Uplink']
export const feeds=({r,f})=>live.filter(id=>!r.relays[id]&&!f['off-'+id])
export const scrap=({r,f})=>live.filter(id=>r.relays[id]&&!f['spent-'+id])
export const technician=x=>x.here==='bex'&&!x.t.trixBetrayed
export const fitter=x=>alive(x.s,'fitter')&&!x.t.sneedDead&&!lost(x,'stacks')
export const three=x=>current(x)===3&&!x.f.quiet
export function mark(x){
  const {f,e,t,k,d}=x
  if(!k.notice||k.stamped)return []
  return [
    k.facsimile&&['bond','Bond facsimile'],
    (t.halvorsen_flipped||f['court-signature'])&&['signature','Halvorsen’s hand'],
    t.tenant_tag&&attending(x,'chair')&&['civil','Restoration writ'],
    k.carbon&&f['fitch-mark']&&['fitch','Roadside notary']
  ].filter(Boolean)
}
export function notice(x,key,from,id){
  const {f,k,d}=x
  if(f.served)return close(f.spared?'The last hired guard set his rifle down carefully, and nobody came back to pick it up.':
    'The Chief took the eviction notice literally—nobody left in those helmets survived.')
  if(!f.reader||!x.v.flags.watching)return close('No one with controlling authority is logged in at the switch.')
  if(!k.notice)return close('It’s an empty document slot sized for the blank Notices from the Admissions carousel.')
  const risk=!d['merc-detail']&&!f.spared
  if(key==='serve'||f.endorsed)return say(text('LOCAL CLEARANCE NOTICE. Your thumb fits neatly under the feed roller beside the signature line.',
    risk?'The listed trespassers are the hired guards—anyone still in harness armor will burn.':'The hired guard detail has already left the works.',
    'Serving this clears the plant floor, not the sweeps already on the road.'),risk&&act('Give them time to drop their weapons first.',{spared:true},'serve'),
    act('Slide in the endorsed Notice.',{served:true,'guard-loss':risk},'delivered',{issue:'stamped',tokens:{notice:-1}}),exit())
  return say(text('The authorization box is blank, though a faint bank watermark shows under the lamp.',
    !mark(x).length?'The reader requires an official mark from the paymaster, the Council, the Registrar, or the field examiner.':''),
    mark(x).map(([tag,title])=>act('Stamp with '+title+'.',{endorsed:tag},'serve')),exit('Keep it blank.'))
}
function socket(x,key){
  const {f,k,low,e}=x
  if(f.reader)return close(f.bypass?'The red emergency bypass runs straight from the flooded maintenance tunnel to the knife switch.':
    'The maintenance hatch stands open over the lower works—smells faintly of hot soup down there.')
  if(!f['return-die'])return close('The return impression slot is empty.')
  return say(text(quote(x),'Enter the lower power works directly—no hearing required. The hatch admits your stamped cylinder even if the watch bars you at the gate.',
    e.hold?'Your lien is frozen, though the emergency breaker still has to be made safe.':'An open control line exposes the launch handle, though it doesn’t fire on its own.',
    'The wet cellar grille lies west, the pay window east, and this handwheel controls the maintenance run.'),
    act(low?'Let me down there.':'Seat the counterfoil in the Maintenance reader.',{reader:true}),exit())
}
function run(x,key,source,id){
  const {f,t,low,here}=x
  if(!f.reader)return close('No power on the port. Stamp your cylinder at the inspection reader back at the waiting line first.')
  if(f.bypass)return close('The drain gate is lifted, exposing a bare red emergency lever at the end of the passage.')
  if(current(x))return close(f.indicators?'Three warning lamps glow down the shaft—the feeder handles sit behind the end wall.':'The inspection port is sealed shut against you.')
  if(key==='open')return close('The load-indicator board drops down the shaft to the feeder room, and the warning whistles begin sounding one by one.')
  if(id==='downpipe-relay')return close(f['v-link']?'Over the pipe you hear a laundry hand yelling at the Gecko shift to pipe down: “I can’t hear my own bloody engine!”':'Nothing comes through but the hum of the pipe.')
  if(key==='brake')return say('Someone up on the launch bridge is reaching for the handle. Tripping the flywheel brake from here will jam the crossing—you can do it right now.',
    act('Block the crossing with the flywheel brake.',{'bridge-held':'brake'},'entry'),exit('Let it go.'))
  const choose=(line,how)=>end(x,'C',line,{indicators:true,run:how,reader:true},'open')
  return say(text(quote(x),'One flight down. Drop all four load indicators before the watch ends—whoever holds the bridge gets the launch lever.',
    f.clara==='guide'?'Clara’s white chalk marks point out the dry rungs.':'The bottom steps are ankle-deep in water.',f['v-cede']?'Maren’s frozen lien holds steady.':''),
    !f['bridge-held']&&back('Find the flywheel brake first.','brake'),
    technician(x)&&choose('Send Trix ahead to turn the turrets away.','trix'),
    fitter(x)&&choose('Take Sneed’s flooded run to lower the dials.','sneed'),
    choose(low?'Down the white ladder.':'Climb down the inspection hatch and lower them by hand.','alone'),exit('Back out.'))
}
function feeder(x,key,source,id){
  const {r,f,k,low,skill}=x
  if(current(x)!==1||!f.indicators)return close('The feeder handles are locked back under seal.')
  const liveNow=feeds(x)
  if(id==='ceramics-riser'){
    if(liveNow.length===0)return say('The last whistle dies out. Nothing is left to trip the feeder bus.',
      end(x,'C','Bring the load down and shift it to the accumulator.',{'load-down':true}),exit())
    const order=liveNow.map(id=>indicators[live.indexOf(id)])
    return close((low?'Listen close—highest whistle first:':'Ground the hottest pipe first, in order:')+' '+order.join(' · ')+'. An empty dead housing can shunt one live line.')
  }
  const which=id.slice(9),i=live.indexOf(which)
  if(r.relays[which]||f['off-'+which])return close(!r.relays[which]?'The ceramic glaze has gone dull—this feeder is cold.':
    f['spent-'+which]?'Both shunt contacts on this dead housing have been used.':'This line died out on the road—its empty recess can take a shunt from a live feeder.')
  const first=which===liveNow[0]
  const burn=!(f.run==='trix'||f['turret-turn']||f.spared)
  const off=(label,how,set={},extra={})=>act(label,{['off-'+which]:how,...!first&&{'bed-lost':true},...set},null,{
    note:(!first?'Wrong order—one clinic bed loses power! ':'')+(liveNow.length===1?'All lines grounded—the white handles are clear.':indicators[i]+' feeder isolated.'),...extra})
  const by=scrap(x)[0]
  const operator=which==='gecko'?teams(x).gecko:which==='den'?f['den-free']:which==='klamath'?x.t.klamath_grain_recovered:false
  return say(text('Feeder · '+indicators[i]+(first?' — rising whistle (hottest pipe—safe to cut now).':' — cut '+indicators[live.indexOf(liveNow[0])]+' first, or one clinic bed loses power!'),
    'Once all four go quiet, pull down the white ceramic handles.'),
    by&&off('Shunt this load into the dead '+indicators[live.indexOf(by)]+' recess.','shunt',{['spent-'+by]:true}),
    skill('repair',48)&&off('Bypass the latch safely. [Repair]','repair'),
    operator&&off('Radio the local operator to cut power.','crew'),
    off('Ground it by hand.'+(burn?' (Take 3 HP shock damage.)':''),'hand',{},burn?{harm:3}:{}),exit('Listen again.'))
}
function wheel(x,key,source,id){
  const {f,k,s}=x
  if(current(x)!==2||!f['load-down'])return close('No electrical load has been shifted onto the dead side yet.')
  if(id==='accumulator-whistle'){
    return say('Both pump casings are bone dry, so their wheels spin clean with nowhere for the current to bleed off.',
      !f.primed&&act('Put both dead pumps across the flywheel to absorb the load.',{primed:true},null,{note:'District return is ready to divert.'}),exit())
  }
  if(!f.primed)return close('Throwing this now will fry the town houses—route the load across both dead pumps first.')
  const powered=['power','laserRifle','plasmaPistol'].find(id=>s.bag[id])
  const placement=(label,method,extra={},effects={})=>end(x,'C',label,{diverted:method,...extra},null,effects)
  return say(text('The surge on the district line will shear the catch right off unless something braces the load.',
    f.served?'There’s a heavy service jack sitting on an empty gun carriage.':k.notice?'The security slot beside the return accepts a watermarked Notice.':'',
    !f['bridge-held']?'While you do it, someone up on the bridge can still reach the launch lever.':'The bridge brake is locked.'),
    f.served&&placement('Brace it with the service jack and lift.','jack',{},{issue:'jack-handle'}),
    localCrew(x)&&placement('Ask a crew to shoulder the load.','crew'),
    powered&&placement('Weld the catch shut with your '+x.api.item(powered)+'. (Destroys the weapon.)','weld',{welded:powered},{bag:{[powered]:-1}}),
    placement('Vent it by hand. (Take 8 HP burn damage and permanently cripple your arm.)','arm',{'bad-arm':true},{harm:8}),exit())
}
function kill(x,key){
  const {f}=x
  if(f.quiet)return close('The starter bus is dead. Assign the municipal keys on the hooks beside the cabinet.')
  if(!three(x))return close('It’s a red emergency kill switch behind glass—breaking it now will only trip the alarm.')
  if(key==='last')return say('The lever has no insulation. Pulling it deals 12 HP, permanently cripples one arm, and burns out the grow circuit—locking every remaining unit inside while any truck already on the road finishes its sweep.',
    end(x,'C','I know the cost. Pull the red lever.',{dump:true,stop:'dump','bad-arm':true},null,{harm:12}),exit('Leave it alone.'))
  return say('EMERGENCY KILL SWITCH: Dump the starter bus straight back into its own supply so it can never run again.',
    back('Break the glass.','last'),exit())
}
function seal(x,key){
  const {f}=x
  if(f.quiet)return close('The Chief is cold. Assign the municipal keys beside the cabinet.')
  if(!f.diverted||!three(x))return close('No shunt is in place—the main return still feeds through the city, so only the red emergency lever can take it.')
  return say(text('“Whoever’s already out there stays out—this keeps the rest locked inside.” A kid grips the ceramic breaker bar with a wet shirt.',
    f['v-cede']?'Once the breaker is isolated, you can take Maren off life support without triggering a release.':'The valve telephone up to the balcony still works.'),
    end(x,'C','Seal the breaker and leave the Chief trapped behind the cutoff.',{stop:'island'}),exit())
}
function stamp({k,f,d}){
  if(f['fitch-mark'])return close('Fresh ink fills the corners, and the embossed notary curve stops right where Fitch’s signature begins.')
  return say(text('A muffled clerk speaks behind two layers of iron: “I can certify a man’s handwriting, not the date on a death claim.”',
    !k.carbon?'They want a signed carbon copy.':'There’s barely room left on the paper strip for a thumbprint.'),
    k.carbon&&act(d.fitch?'Authenticate the dead examiner’s signature.':'Authenticate Fitch’s signature against your book.',{'fitch-mark':true},null,{note:'Fitch’s signature certified by the roadside notary.'}),
    exit())
}
export const electricity={
  'scales-brass':stamp,
  'stones-alarm':socket,'downpipe-valve':run,'downpipe-steps':run,'downpipe-relay':run,
  'ceramics-riser':feeder,...Object.fromEntries(live.map(id=>['ceramics-'+id,feeder])),
  'accumulator-whistle':wheel,'accumulator-wheel':wheel,'accumulator-order':notice,
  'knife-kill':kill,'governor-reel':kill,'knife-last':seal,service:notice
}
