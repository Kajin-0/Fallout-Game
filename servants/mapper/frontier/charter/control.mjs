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
  if(f['v-cede'])return close('No active tenant on your claim. The watch will let you into the maintenance port, not the offices.')
  if(!f.reader)return close('Punch your return impression on the inspection reader back at the waiting line first.')
  if(f['command-post'])return close('The sentry steps aside, clearing the way to the launch bridge.')
  if(current(x))return close('The pay clerk has already moved onto the launch bridge.')
  const hired=id==='watch-hire'
  const wants=angry(x)
  const option=(line,post,more={},payment={})=>end(x,'D',line,{'command-post':post,...more},'in',payment)
  return say(text(quote(x),wants?'A bayonet jabs through the wire mesh. “Those were my men you shot.”':
    d['watch-hire']?'The dead captain’s satchel lies open on the desk.':'The old watch takes cash bribes; the new watch only answers to an official office order.',
    'Take the launch bridge or call a floor hearing during the next watch—only a civic hearing can restore your name.'),
    d['watch-hire']&&option('Take his baton and clear the post.','arms'),
    !wants&&f['v-sign']&&option('Show my co-signature and relieve the captain.','sign'),
    !wants&&f.clara==='pass'&&option('Use the couriers’ pass to walk through.','pass'),
    !wants&&powers(f)&&option('Remind them the watch is on my payroll.','salary'),
    !wants&&s.caps>=48&&option('Buy the change of guard. ($48)','pay',{},{caps:-48}),
    (skill('science',50)||skill('repair',53)||t.act1Outcome==='forged'||k.facsimile)&&option('Reverse the seal on the watch envelope and forge a transfer.','seal'),
    broker(x)&&option('Spend Bishop’s one favor to pull the guard detail.','house',{'guns-spent':true}),
    hired&&!d['watch-hire']&&fight('Take the office by force.'),exit('Check the inspection hatch instead.'))
}
function span(x,node,source,id){
  const {e,f,d,low,skill,t}=x
  const front=id==='guard-roll'
  if(f['bridge-held'])return close('You can reach the launch switch without stepping over anyone. A dual-key lock sits in the long console slot.')
  if(f.stairs&&f.bells<=2)return close('The public Chamber doors stand open, leaving the launch brake exposed while the reclamation engine hums below.')
  if(current(x)!==1||!f['command-post'])return close('Just one more barrel of fuel sits on the bridge—nothing else you can reach yet.')
  const prevent=(line,how)=>end(x,'D',line,{'bridge-held':how,'span-clear':true},'took')
  return say(text('The bridge chain pulls tight. Grab this end and you keep control of the launch handle, while the gallery calls for a floor hearing.',
    'If the Council sits, the hearing and vote will eat two watches and leave the bridge exposed—ruling out a two-key withdrawal.'),
    d['guard-roll']&&prevent('Take the brake while the watch is down.','shot'),
    !d['guard-roll']&&prevent('Hold the watch change hostage to secure the bridge.', 'hostage'),
    (skill('lockpick',36)||skill('sneak',40)||f['command-post']==='seal'||f['command-post']==='sign')&&
      prevent('Switch the seals on the two bridge chains.', 'seal'),
    !angry(x)&&act('Call the Registrar. Leave the bridge exposed.',{stairs:true,'span-clear':true},'bench'),
    front&&fight('Open fire.'),exit())
}
function slot(x,node){
  const {f,e,d,k,clock}=x
  if(f.withdrawn)return close('Both keys hang back on the rack. One Director, no trial, and no change to your civil record.')
  if(f.stairs||f.oath)return close('The Council bench is already sitting—a private withdrawal is out of order.')
  if(!f['bridge-held']||current(x)!==2||f.operation!=='D')return close('The far end of the dual-key slot is still locked on the other side of the bridge.')
  const live=free(x)
  const writer=live&&f['v-sign']==='Lindqvist'?'Lindqvist':!d.voss&&!f['voss-gone']?bankKey:null
  if(node==='both'&&writer){
    const late=e.dispatch||clock.left<=Math.max(0,e.bellAt+1080-x.s.clockMin)
    return say(text(writer===bankKey?'“I take controlling interest, and you get the Director’s chair—complete with your own command key.”':
      'She slides her key in until the first tooth catches. “Go on. I can’t turn this alone either.”',
      late?'The dispatch trucks have already rolled out—turning both keys only grants command access.':'Withdraw the contested claim before dispatch. You’ll take command access, with no name restoration, no oath, and no floor vote.',
      'Nobody else at this table can act until you turn your key.'),
      end(x,'D','Turn both keys together.',{'co-key':writer},'together',{issue:'command'}),back(),exit())
  }
  if(node==='together')return close('A new heading flashes across the screen: DISTRICT DIRECTOR—and right below it, the same small black cross.')
  if(f.through)return close('The drawbar coupler sits on the blind side of the engine.')
  return say(text('Two key slots sit side by side at the end of the bridge, and the payroll cage stands open.',
    !writer?'Nobody answers the courtesy bell.':'Someone cracks open the door on the other side.'),
    writer&&back('Offer the second key to '+signature(writer)+'.','both'),
    end(x,'D',k.command?'Keep the Guild key and head into the works.':'Refuse a partner and face the Chief alone.',{uninvited:true}),exit())
}
export function orderDesk(x,key){
  const {f,k,t}=x
  if(f.quiet)return sign(x,key)||close('The district safeties are offline. Assign the municipal keys beside the water boxes.')
  if(!three(x))return close('There’s no active transfer order on the line.')
  if(f.operation!=='D')return close('The watch locked out the command slot. You’ll find the red emergency lever at the far end of the rail.')
  if(f['floor-closed']&&!f.majority)return close('No time left for a second claim—use the emergency dump at the end of the rail.')
  if(!keyholder(x)&&!f.coupled&&!f.served&&!f.converted)return close('The end of the rail is still live. There’s a drawbar coupler by the feed wheel, and the service notice reader stands beside this desk.')
  if(key==='disable')return say('The automatic releases are still armed, and the system is ignoring local commands. Disabling them halts reinforcements at the wire, though any sweep already burning can’t be called back.',
    end(x,'D','Disable automatic releases as your first order.',{stop:'command',captured:true},'orders'),exit())
  return say(text('The top console slot reads REMOTE; the lower one has been bricked shut with confiscated house keys.',
    f.converted?'Lindqvist left you the control handle.':'A fresh dispossession slip creeps out across the glass.'),
    back('Take control of the launch relay.','disable'),
    end(x,'D','Jam a crowbar through the console. Destroy the office.',{stop:'wreck',wrecked:true}),
    f.converted&&end(x,'D','Accept Lindqvist’s shutdown and seal off the controls.',{stop:'consent'}),exit())
}
function machine(x,node){
  const {f,t,k,d,api}=x
  if(f.quiet)return close('The feeder engine is cold, and the dispossession slips have curled up in their tray.')
  if(f.coupled||f.served||f.converted)return close('The drawbar coupler is pulled and the Chief’s cab is dead, though the controller office stays lit.')
  if(f.operation!=='D')return close('The red emergency lever sits at the foot of the rail, its insulation stripped bare.')
  const sections=feeds(x)
  if(!sections.length)return say('The Chief’s gun arms sag, leaving one link in the drawbar still turning. Cut it here and you can save the control office intact.',
    act('Cut the Chief away from the console.',{coupled:true}),
    end(x,'D','Wreck the whole engine—no command console, no more dispatch trucks.',{stop:'wreck',wrecked:true}),exit())
  return say(text('The Chief barks your lot number twice: “WARRANT OF DISPOSSESSION.” '+sections.length+' shield shutters remain powered, and its turret motors are humming.',
    f.oath?'Your name is back on the civil register—it won’t target you unless you strike first.':
      k.command?'Your command key lets you reach the control board, though you can still walk straight into a flamer sweep.':
      'The gangway will burn on its next sweep. Shut down the local return cutoffs first.',
    f['bailiff-free']&&!f.salute?'“UNIT BAILIFF-7. ACCOUNT CURRENT. STAND BY.”':''),
    exit('Look for the local return cutoffs.'))
}
function detail(x,node,source,id){
  if(x.f.quiet||x.f.spared)return close('“We were already packing up to leave.”')
  return say('“If you’re here to serve that eviction notice, please give us a second to get downstairs first.”',
    act('Clear the watch out—tell them to drop their weapons.',{spared:true}),fight('Take the office by force.'),exit())
}
function hand(x){
  if(!danger(x))return close('The switch cover has been wired shut on your side of the bridge.')
  return close('Someone on the far side of the bridge could still pull the emergency launch handle.')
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
  if(f.quiet||f.served||f.coupled||f.converted)return close('The drawbar collar has dropped clear.')
  if(f.operation!=='D'||!three(x))return close('There’s a red emergency handle at the end of the rail that bypasses the shields completely.')
  if(r.relays[part]||f['off-'+part])return close('The status lamp reads OUT, and cool air whistles through the gap in the shield.')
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
      note:gate?'Flamer canister armed under '+lamps[next]+'. '+(surge?'Two turret arms winding up—watch out!':'Stay behind the safety rail.'):
        next?'The shield glass opens with no fire order.':'All reinforcement lines are dead, though the Chief still has fuel—cut the drawbar coupler.'})
  }
  return say(text('Return cutoff · '+lamps[part]+' ('+circuits.length+' shields left). The cutout arm is pinned in place.',
    grace?'“UNIT BAILIFF-7. ACCOUNT CURRENT. STAND BY.” The targeting camera dips in salute.':
      hesitation?'“PARTIAL MUNICIPAL PROPERTY.” Your leg clamp makes the scanner hang up for one safe turn.':
      free?'“TENANT.” The flamer holds its fire, tracking your weapon.':
      (hard?'A live flamer canister sits under the footboard. ':'')+(surge?'Two flamer heads are swinging around!':'The cab whistles once right before each flamer sweep.'),
    keyholder(x)?'Your command key opens the eastern console, though it won’t stop a live flamer.':'The drawbar coupling sits behind the final shutter.'),
    work('Stand on the contact plate and pull the breaker.'+(free?'':' (Take '+heat+' HP burn damage.)'),'hand',free?0:heat),
    skill('repair',51)&&work('Lift the locking pin from inside the casing. [Repair]','tool'),
    !hard&&skill('sneak',44)&&work('Slip around the shield and pull it from below. [Sneak]','low'),
    api.readyRound?.()&&work('Shoot the targeting lens from cover. (Spend 1 round.)','fire'),
    exit('Wait for the flamer whistle.'))
}
export const cutoffs=Object.fromEntries(leads.map(k=>['governor-trip-'+k,returns]))
export function detailOrder({f,api},change){
  if(change['shot-breaker'])api.spendRound()
  // A summoned rifleman stays on his post until cut or served. Visibility
  // and the normal attack pass still decide whether he can open fire.
  for(const id of leads)if(f['guard-'+id]&&(f['off-'+id]||f.coupled||f.served||f.spared||f.quiet))
    f['guard-'+id]=false
}
