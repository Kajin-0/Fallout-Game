// IV-D. A junior signature, a withdrawal, a captured bridge and a
// controller credential are different instruments. None casts a vote.
import {say,choose as act,once,text,exit,close,back} from './counter.mjs'
import {end,current,free,danger,angry,quote,broker,attending} from './watch.mjs'
import {bankKey,signature} from './signatures.mjs'
import {feeds,three} from './current.mjs'
import {sign,powers} from './settle.mjs'
const fight=(label)=>({label,fight:true})
export const keyholder=x=>!!(x.k.command&&x.f['v-sign']||x.f.withdrawn||x.f.captured||powers(x.f))
function gatekeeper(x,node,source,id){
  const {f,t,skill,k,d,s}=x
  if(f['v-cede'])return close('No tenant. The watch will let you into the inspection port, not the offices.')
  if(!f.reader)return close('Leave a return impression on the inspection reader at the line.')
  if(f['command-post'])return close('The sentry steps aside. The control span is behind him.')
  if(current(x))return close('Pay clerk’s gone to the bridge.')
  const hired=id==='watch-hire'
  const wants=angry(x)
  const option=(line,post,more={},payment={})=>end(x,'D',line,{'command-post':post,...more},'in',payment)
  return say(text(quote(x),wants?'A bayonet goes through the wire. “Those are my men you shot.”':
    d['watch-hire']?'The captain’s satchel is open.':'The old watch wants cash. The new watch will take an office order.',
    'Secure the bridge or call the floor in the next watch. Only the hearing can restore your name.'),
    d['watch-hire']&&option('Take his baton.','arms'),
    !wants&&f['v-sign']&&option('Show my co-signature. Relieve the captain.','sign'),
    !wants&&f.clara==='pass'&&option('Use the couriers’ pass.','pass'),
    !wants&&powers(f)&&option('The watch is on my payroll.','salary'),
    !wants&&s.caps>=48&&option('Buy the change of guard. $48.','pay',{},{caps:-48}),
    (skill('science',50)||skill('repair',53)||t.act1Outcome==='forged'||k.facsimile)&&option('Reverse the seal on the watch envelope. Forge a transfer.','seal'),
    broker(x)&&option('Spend Bishop’s one call on the guard detail.','house',{'guns-spent':true}),
    hired&&!d['watch-hire']&&fight('Take the office by force.'),exit('Look at the inspection hatch.'))
}
function span(x,node,source,id){
  const {e,f,d,low,skill,t}=x
  const front=id==='guard-roll'
  if(f['bridge-held'])return close('You can reach the switch without stepping over anyone. There’s a double lock in the long slot.')
  if(f.stairs&&f.bells<=2)return close('The public doors are open. The brake is exposed. You can still hear the machine.')
  if(current(x)!==1||!f['command-post'])return close('One more barrel of fuel on the bridge. That’s all you can see.')
  const prevent=(line,how)=>end(x,'D',line,{'bridge-held':how,'span-clear':true},'took')
  return say(text('The chain pulls up hard. Take this end and you can keep a hand on the launch handle. The gallery’s calling for a hearing.',
    'If the floor sits, the hearing and vote will take two watches. The bridge stays exposed. No two-key withdrawal.'),
    d['guard-roll']&&prevent('Take the brake.','shot'),
    !d['guard-roll']&&prevent('Hold the watch change hostage.', 'hostage'),
    (skill('lockpick',36)||skill('sneak',40)||f['command-post']==='seal'||f['command-post']==='sign')&&
      prevent('Switch the seals on the two chains.', 'seal'),
    !angry(x)&&act('Call the Registrar. Leave the bridge exposed.',{stairs:true,'span-clear':true},'bench'),
    front&&fight('Open fire.'),exit())
}
function slot(x,node){
  const {f,e,d,k,clock}=x
  if(f.withdrawn)return close('The keys are back on the rack. One director. No trial. No change to your civil entry.')
  if(f.stairs||f.oath)return close('The bench is sitting. A private release is out of order.')
  if(!f['bridge-held']||current(x)!==2||f.operation!=='D')return close('The far end of the slot is still on the other side of the bridge.')
  const live=free(x)
  const writer=live&&f['v-sign']==='Lindqvist'?'Lindqvist':!d.voss&&!f['voss-gone']?bankKey:null
  if(node==='both'&&writer){
    const late=e.dispatch||clock.left<=Math.max(0,e.bellAt+1080-x.s.clockMin)
    return say(text(writer===bankKey?'“I take controlling interest. You can have the chair. The chair comes with your own key.”':
      'She slides her key in until the first tooth catches. “Go on. I can’t do this alone either.”',
      late?'The trucks will have left. Command access only.':'Withdraw the contested claim before dispatch. You get command access. No restoration. No oath, no vote.',
      'Nobody else at this table can do anything until you turn.'),
      end(x,'D','Turn both keys together.',{'co-key':writer},'together',{issue:'command'}),back(),exit())
  }
  if(node==='together')return close('A new heading comes up on the display. DISTRICT DIRECTOR. Below it the same little black cross.')
  if(f.through)return close('The coupler is on the blind side of the engine.')
  return say(text('Two keys at one end of the bridge. The payroll cage stands open.',
    !writer?'No answer to the courtesy bell.':'Someone opens the door on the other side.'),
    writer&&back('Offer the second key to '+signature(writer)+'.','both'),
    end(x,'D',k.command?'Keep the Guild key. Go to the works.':'Refuse a partner. Face the Chief.',{uninvited:true}),exit())
}
export function orderDesk(x,key){
  const {f,k,t}=x
  if(f.quiet)return sign(x,key)||close('The district safeties are out. See the water boxes for the keys.')
  if(!three(x))return close('No transfer order.')
  if(f.operation!=='D')return close('The watch has sealed the command slot. The red emergency lever is under the end of the rail.')
  if(f['floor-closed']&&!f.majority)return close('No time for a second claim. The emergency dump is at the end of the rail.')
  if(!keyholder(x)&&!f.coupled&&!f.served&&!f.converted)return close('The end of the rail is live. There’s a coupler by the feed wheel. The service reader stands beside this desk.')
  if(key==='disable')return say('Releases still armed. No local orders accepted. Reinforcements will stop at the wire. What’s already burning can’t be called back.',
    end(x,'D','Disable automatic releases. First order.',{stop:'command',captured:true},'orders'),exit())
  return say(text('The top slot reads REMOTE. The one under it is bricked up with house keys.',
    f.converted?'She has left you the handle.':'A slip of paper goes creeping out across the glass.'),
    back('Take control of the launch relay.','disable'),
    end(x,'D','Put a bar through the case. Destroy the office.',{stop:'wreck',wrecked:true}),
    f.converted&&end(x,'D','Accept her shutdown. Seal off the controls.',{stop:'consent'}),exit())
}
function machine(x,node){
  const {f,t,k,d,api}=x
  if(f.quiet)return close('No heat in the feeder. The encumbrance slips have curled up in their tray.')
  if(f.coupled||f.served||f.converted)return close('The coupler is out. The cab is dead. The office is still lit.')
  if(f.operation!=='D')return close('The emergency lever is at the foot of the rail. Insulation stripped right to the bone.')
  const sections=feeds(x)
  if(!sections.length)return say('The shoulders drop. A single link in the drawbar still turns. You could cut there and save the office.',
    act('Cut the Chief away from the console.',{coupled:true}),
    end(x,'D','Wreck the whole engine. No command. No more trucks.',{stop:'wreck',wrecked:true}),exit())
  return say(text('The Chief calls your lot twice. “WARRANT OF DISPOSSESSION.” '+sections.length+' shield sections. The little motors are all turning.',
    f.oath?'Your name is in the register. It can’t mark you until you strike.':
      k.command?'It has to let you past to reach the board. You can still walk into a fire.':
      'The gangway will burn on the next pass. Look for the local returns.',
    f['bailiff-free']&&!f.salute?'“UNIT BAILIFF-7. ACCOUNT CURRENT. STAND BY.”':''),
    exit('Look for the local cutoffs.'))
}
function detail(x,node,source,id){
  if(x.f.quiet||x.f.spared)return close('“We were on our way out.”')
  return say('“If you’re serving that paper please let us get down first.”',
    act('Clear the watch. Give up your weapons.',{spared:true}),fight('Take the office.'),exit())
}
function hand(x){
  if(!danger(x))return close('The cover has been wired shut on your side.')
  return close('Someone on the far side of the bridge could still open the release.')
}
export const controller={
  'paygate-wages':gatekeeper,'paygate-reader':gatekeeper,'watch-hire':gatekeeper,'guard-roll':span,'spans-lever':span,
  'spans-slot':slot,'spans-cockpit':hand,'governor-wall':orderDesk,'governor-engine':machine,'merc-detail':detail
}
export function orders(x,delta){
  const {f,e,s,t}=x
  if(delta['co-key']){
    if(!e.dispatch){
      f.withdrawn=true
      e.hold=true
      e.withdrawalAt=s.clockMin
      t.claim_withdrawn=true
    }else f.captured=true
    if(delta['co-key']===bankKey)t.voss_share=true
  }
  if(delta.served)t.notice_served=f.endorsed
}

// The four returns can be worked in any order. The yard indicators and
// the starter read the same circuits. A local cut never earns road time.
const lamps={gecko:'NORTH',den:'HOUSE',klamath:'ORE',uplink:'MASTER'}
const leads=Object.keys(lamps)
export function returns(x,node,source,id){
  const {f,k,r,skill,api}=x
  const part=id.slice('governor-trip-'.length)
  if(f.quiet||f.served||f.coupled||f.converted)return close('The collar has dropped clear of the drawbar.')
  if(f.operation!=='D'||!three(x))return close('There’s an emergency handle at the end of the rail. It bypasses the shields.')
  if(r.relays[part]||f['off-'+part])return close('The lamp reads OUT. Air comes through the hole in the shield.')
  const circuits=feeds(x),surge=circuits.length<=2
  const grace=!!(f['bailiff-free']&&!f.salute)
  const hesitation=!grace&&x.t.reclamation_clamp==='leg'&&!f['scanner-hold']
  const free=grace||hesitation||f.oath&&!f.struck
  const hard=f.barrier===part
  const heat=(hard?8:4)*(surge?2:1)
  const work=(label,mode,dam=0)=>{
    const strikes=mode==='fire'
    const awakened=!!(f.struck||strikes||!f.oath)
    const next=leads.find(p=>p!==part&&circuits.includes(p))
    const gate=next&&awakened
    return act(label,{['off-'+part]:mode,barrier:gate?next:false,struck:awakened,
      ...grace&&{salute:true},...hesitation&&{'scanner-hold':true},...gate&&!f.spared&&{['guard-'+next]:true},
      ...strikes&&{'shot-breaker':part}},null,{harm:dam,
      note:gate?'Canister under '+lamps[next]+'. '+(surge?'Two arms winding up.':'Keep behind the rail.'):
        next?'The glass opens. No fire order.':'No reinforcement line. The Chief still has fuel. Cut the coupler.'})
  }
  return say(text('Return · '+lamps[part]+'  /  '+circuits.length+' shutters. The cutout arm is pinned.',
    grace?'“UNIT BAILIFF-7. ACCOUNT CURRENT. STAND BY.” The camera bows once.':
      hesitation?'“PARTIAL MUNICIPAL PROPERTY.” The scanner hangs up for one return.':
      free?'“TENANT.” The flamer stays up. It’s watching your gun.':
      (hard?'Canister under the footboard. ':'')+(surge?'Two flamer heads coming round.':'The cab whistles once before each sweep.'),
    keyholder(x)?'The command key opens the console to the east. It won’t stop a flame.':'The coupling is behind the last shutter.'),
    work('Stand on the contact and pull.'+(free?'':' Lose '+heat+' HP.'),'hand',free?0:heat),
    skill('repair',51)&&work('Lift the pin from inside the casing. [Repair]','tool'),
    !hard&&skill('sneak',44)&&work('Slip round the shield. Pull from below.','low'),
    api.readyRound?.()&&work('Shoot the lens from cover. Spend one round.','fire'),
    exit('Wait for the whistle.'))
}
export const cutoffs=Object.fromEntries(leads.map(k=>['governor-trip-'+k,returns]))
export function detailOrder({f,api},change){
  if(change['shot-breaker'])api.spendRound()
  // A summoned rifleman stays on his post until cut or served. Visibility
  // and the normal attack pass still decide whether he can open fire.
  for(const id of leads)if(f['guard-'+id]&&(f['off-'+id]||f.coupled||f.served||f.spared||f.quiet))
    f['guard-'+id]=false
}
