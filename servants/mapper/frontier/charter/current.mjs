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
  if(f.served)return close(f.spared?'The last man put his rifle down carefully. Nobody came to pick it up.':
    'The Chief took the order at its word. There is nobody left in the helmets.')
  if(!f.reader||!x.v.flags.watching)return close('There’s no controlling interest at the switch.')
  if(!k.notice)return close('An empty frame, the size of the forms on the carousel at Admissions.')
  const risk=!d['merc-detail']&&!f.spared
  if(key==='serve'||f.endorsed)return say(text('LOCAL CLEARANCE. Your thumb fits under the first roller beside the signature.',
    risk?'The listed occupants are the hired guards. Anyone still in harness will burn.':'The detail has left the works.',
    'No effect on the sweeps outside.'),risk&&act('Give them time to drop their weapons.',{spared:true},'serve'),
    act('Slide in the Notice.',{served:true,'guard-loss':risk},'delivered',{issue:'stamped',tokens:{notice:-1}}),exit())
  return say(text('Not a single name in the first box. The paper has a ghost of the bank seal under the lamp.',
    !mark(x).length?'The machine wants the paymaster, the Council, the Registrar or the field examiner.':''),
    mark(x).map(([tag,title])=>act('Impress · '+title+'.',{endorsed:tag},'serve')),exit('Keep it blank.'))
}
function socket(x,key){
  const {f,k,low,e}=x
  if(f.reader)return close(f.bypass?'The red emergency line goes straight from the flooded run to the knife.':
    'The hatch has opened over the maintenance inlet. It smells of soup.')
  if(!f['return-die'])return close('The return slot is empty.')
  return say(text(quote(x),'Inspect the lower works. No hearing. The hatch admits the cylinder even if the watch won’t admit its owner.',
    e.hold?'Frozen lien. The emergency breaker still has to be made safe.':'An open control line exposes the launch handle, not an order to use it.',
    'The wet grille is west. Pay window east. The handwheel controls the inspection run.'),
    act(low?'Let me down there.':'Seat the counterfoil in Maintenance.',{reader:true}),exit())
}
function run(x,key,source,id){
  const {f,t,low,here}=x
  if(!f.reader)return close('No light. Try the inspection reader up at the waiting line.')
  if(f.bypass)return close('The little gate by the drain is up. A bare red lever is visible at the end.')
  if(current(x))return close(f.indicators?'Three red lights on the way down. The feeder handles are behind the end wall.':'The port is locked against you.')
  if(key==='open')return close('The indicator board slides down the shaft to the feeder room. The whistles start one at a time.')
  if(id==='downpipe-relay')return close(f['v-link']?'A man in the laundry asks the shift in Gecko to be quiet. “I can’t hear my own bloody engine.”':'You hear nothing but the pipe.')
  if(key==='brake')return say('Someone on the bridge is trying the handle. The flywheel brake will block the crossing. You can do it from here.',
    act('Block the crossing.',{'bridge-held':'brake'},'entry'),exit('Let it go.'))
  const choose=(line,how)=>end(x,'C',line,{indicators:true,run:how,reader:true},'open')
  return say(text(quote(x),'One flight down. Lower the load indicators by the end of the watch. Whoever has the bridge gets the launch lever.',
    f.clara==='guide'?'White marks on the dry rungs.':'The bottom step is under water.',f['v-cede']?'Maren’s lien reads steady.':''),
    !f['bridge-held']&&back('Find the flywheel brake.','brake'),
    technician(x)&&choose('Send Trix to turn the turrets.','trix'),
    fitter(x)&&choose('Go by Sneed’s flooded run. Lower the dials.','sneed'),
    choose(low?'Down the white ladder.':'Take the inspection hatch. Lower them by hand.','alone'),exit('Back out.'))
}
function feeder(x,key,source,id){
  const {r,f,k,low,skill}=x
  if(current(x)!==1||!f.indicators)return close('The handles are back under seal.')
  const liveNow=feeds(x)
  if(id==='ceramics-riser'){
    if(liveNow.length===0)return say('The last note dies. Nothing to trip the feeder now.',
      end(x,'C','Bring the load down. To the accumulator.',{'load-down':true}),exit())
    const order=liveNow.map(id=>indicators[live.indexOf(id)])
    return close((low?'Listen. Highest note first.':'The hottest pipe first.')+' '+order.join(' · ')+'. An empty housing can shunt one line.')
  }
  const which=id.slice(9),i=live.indexOf(which)
  if(r.relays[which]||f['off-'+which])return close(!r.relays[which]?'The glaze has gone dull. It’s cold.':
    f['spent-'+which]?'Both contacts have been used.':'Dead on the road. The spare recess could take a shunt.')
  const first=which===liveNow[0]
  const burn=!(f.run==='trix'||f['turret-turn']||f.spared)
  const off=(label,how,set={},extra={})=>act(label,{['off-'+which]:how,...!first&&{'bed-lost':true},...set},null,{
    note:(!first?'One clinic bed goes dark. ':'')+(liveNow.length===1?'The white handles are clear.':indicators[i]+' feed isolated.'),...extra})
  const by=scrap(x)[0]
  const operator=which==='gecko'?teams(x).gecko:which==='den'?f['den-free']:which==='klamath'?x.t.klamath_grain_recovered:false
  return say(text('Feeder · '+indicators[i]+(first?' · Rising whistle. The hottest pipe.':' · A higher note at '+indicators[live.indexOf(liveNow[0])]+'. Risk one clinic bed.'),
    'When it goes quiet, bring down the white handles.'),
    by&&off('Shunt into the dead '+indicators[live.indexOf(by)]+' recess.','shunt',{['spent-'+by]:true}),
    skill('repair',48)&&off('Bypass the latch. [Repair]','repair'),
    operator&&off('Call the local operator.','crew'),
    off('Ground it by hand.'+(burn?' Take 3 damage.':''),'hand',{},burn?{harm:3}:{}),exit('Listen again.'))
}
function wheel(x,key,source,id){
  const {f,k,s}=x
  if(current(x)!==2||!f['load-down'])return close('No load on the dead side.')
  if(id==='accumulator-whistle'){
    return say('No water left in either casing. The wheels turn clean. Nowhere for the current to go.',
      !f.primed&&act('Put both dead pumps across the flywheel.',{primed:true},null,{note:'Open the district return.'}),exit())
  }
  if(!f.primed)return close('The return will go straight to the houses. Set it across the dead pumps first.')
  const powered=['power','laserRifle','plasmaPistol'].find(id=>s.bag[id])
  const placement=(label,method,extra={},effects={})=>end(x,'C',label,{diverted:method,...extra},null,effects)
  return say(text('The current on the district side will tear the catch off. You need something to take the load.',
    f.served?'A service jack on an empty gun carriage.':k.notice?'The security slot beside the return takes a watermarked form.':'',
    !f['bridge-held']?'While you do it, someone can reach the launch lever.':'The brake is on.'),
    f.served&&placement('Take the service jack. Lift.','jack',{},{issue:'jack-handle'}),
    localCrew(x)&&placement('Ask a crew to take the load.','crew'),
    powered&&placement('Weld the catch with your '+x.api.item(powered)+'. Lose it.','weld',{welded:powered},{bag:{[powered]:-1}}),
    placement('Vent it by hand. Permanent burn. Lose the use of an arm.','arm',{'bad-arm':true},{harm:8}),exit())
}
function kill(x,key){
  const {f}=x
  if(f.quiet)return close('Dead. The municipal key hooks are beside the cabinet.')
  if(!three(x))return close('A red switch under glass. Breaking it now will only set off the alarm.')
  if(key==='last')return say('No insulation. You’ll cripple one arm and burn the grow circuit out. No unit still in the works will get out. Any on the road will finish its sweep.',
    end(x,'C','I know. Pull the red lever.',{dump:true,stop:'dump','bad-arm':true},null,{harm:12}),exit('Leave it.'))
  return say('EMERGENCY. Vent the starter back into its own supply. It will never run again.',
    back('Break the glass.','last'),exit())
}
function seal(x,key){
  const {f}=x
  if(f.quiet)return close('The Chief is cold. Assign the keys beside the cabinet.')
  if(!f.diverted||!three(x))return close('No shunt. The main return runs through the city. Only the red emergency lever can take that.')
  return say(text('“Whoever is out is out. This keeps the rest inside.” A boy holds the end of the ceramic bar in a wet shirt.',
    f['v-cede']?'After isolation you can take Maren off the machine without starting a release.':'The valve telephone still works.'),
    end(x,'C','Seal the breaker. Leave the Chief on the wrong side of the ditch.',{stop:'island'}),exit())
}
function stamp({k,f,d}){
  if(f['fitch-mark'])return close('Ink in the corners. The embossed curve ends just where his signature begins.')
  return say(text('The voice from the booth is behind two layers of iron. “I can certify a hand, not the date on a death claim.”',
    !k.carbon?'They want a signed copy.':'No room left on the strip except for a thumb mark.'),
    k.carbon&&act(d.fitch?'Authenticate the dead examiner’s signature.':'Match this signature against your book.',{'fitch-mark':true},null,{note:'Fitch’s existing signature certified by the road notary.'}),
    exit())
}
export const electricity={
  'scales-brass':stamp,
  'stones-alarm':socket,'downpipe-valve':run,'downpipe-steps':run,'downpipe-relay':run,
  'ceramics-riser':feeder,...Object.fromEntries(live.map(id=>['ceramics-'+id,feeder])),
  'accumulator-whistle':wheel,'accumulator-wheel':wheel,'accumulator-order':notice,
  'knife-kill':kill,'governor-reel':kill,'knife-last':seal,service:notice
}
