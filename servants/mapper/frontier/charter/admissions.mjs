import {choose as act,once,say,back,exit,close,earn,DAY,text} from './counter.mjs'

function toll(x){
  const {f,k,low}=x
  if(f['return-die'])return close('The fifth inspection cut on your brass cylinder is deep enough to catch a fingernail. Take it back to Vault City by way of New Reno.')
  if(!k.case)return close('The lock uses four numbered wheels. The combination is on file back in New Reno.')
  if(f['work-vault'])return close('The lock’s teeth match your cylinder. Head up the grade to the trestle.')
  return say('From here the line tunnels straight through the mountain. It’ll take four days to winch down the grade. The soldiers drove a truck in earlier, and only one tire chain ever came back out.',
    act(low?'Pull chain. Go down. Four days.':'Match the combination and set the winch. Four days.',null,null,earn('ledger',DAY*4,{'work-vault':true})),exit('Leave it on the brake.'))
}
function nest({s,f,t,k,skill,low},key,source,id){
  if(f['past-nest'])return close('Water drips steadily onto the highway sign, and the snow melts before it can reach the nest.')
  const ring=id==='trestle-wire'
  if(key==='eggs')return say('For a second the highway sign lifts, revealing four deathclaw eggs tucked against the roadbed. A huge claw hooks the top edge and pulls it back down until the snow stops blowing in.',
    act(low?'Sneak past. Feet quiet.':'Cross on the dry side while the deathclaw’s busy.',{'past-nest':true,nest:'wait'},null,{xp:45}),exit('Stay put.'))
  if(key==='bells')return close('Two intercom voices politely offer to carry your bags. In the next bay, something massive slams into the concrete wall to investigate—leaving the ladder clear.')
  return say(ring?'A porcelain call button reads: FOR PERSONAL SERVICE, SUMMON THE QUARTERMASTER.':
    'On the other side of the pier, a deathclaw is dragging a highway sign under the shed three feet at a time, painted side down.',
    !ring&&back('Watch what the deathclaw does with the sign.','eggs'),
    ring&&act('Ring for service to lure the outside patrols inside.',{'past-nest':true,nest:'bell'},'bells'),
    (s.sneak||skill('sneak',50))&&act('Slip under the concrete lip unseen. [Sneak]',{'past-nest':true,nest:'quiet'}),exit('Stay on this side.'))
}
function code({e,t,d,f,stat,k},key,source,id){
  if(id==='transfer-drop')return say(f['paid-sentry']?'The sentry ran a chain straight through the freight guide, blocking it. The passenger ladder is still open.':
    'A freight code would let you bypass the checkpoint. Otherwise, the passenger wicket is on the other side of the sign.',
    !f['paid-sentry']&&!f['freight-code']&&(f['freight-known']||k['shaft-code'])&&
      act('Punch in the freight code.',{'freight-code':true}),exit())
  if(f['v-raft'])return close('The cage is raised. There’s no passenger air meter behind this grate.')
  return say('It’s a hand-cranked ratchet and pawl—each tooth lowers the raft an inch. If you want warmth down there, you’ll have to make it yourself.',
    act('Crank the raft down to the Benefits lift. (10 min)',{'v-raft':true,inside:true},null,{minutes:10}),exit())
}
function customers(x,key,source,id){
  const {s,r,f,t,k,e,skill,low}=x
  if(id==='wicket-arm')return say('The turnstile rail only swings open if you hold both handles at once—an adult would have to let go of a child’s hand to get through.',
    !k['turn-arm']&&act('Wrench the short arm off the turnstile and keep it.',{'took-arm':true},null,{issue:'turn-arm'}),exit())
  if(key==='water'){
    const title=['F','female'].includes(s.profile?.sex)?'ma’am':'sir'
    return close(`“A water chip?” The two intercom voices confer in a hurry. “For you, ${title}, no charge. Kindly do not touch anything else.”`)
  }
  if(key==='bill')return close('A pair of relays click. “You may now breathe. Collection is on your left. Guests needing the lift may use the ladder.”')
  if(f.inside)return close('Your air fee is paid. No refunds once the seal is broken.')
  const permit=(label,by,extra={})=>once('air-toll',label,{inside:true,'v-meter':by},by==='relic'?'water':'bill',extra)
  return say('Two intercom voices argue behind the wicket: “The mother paid.” “The child was with her.” “Then how much of the air did it use?” They cut off, and a mechanical hand slides through the gate, palm up.',
    e.relic&&!e.relicInspected&&t.waterChipsFound&&s.bag.waterChipRelic&&r.at==='vault'&&
      permit('Hand over Lenny’s water chip for inspection.','relic'),
    (f['chair-code']||f['plot-number'])&&permit('Give the salesman’s wheelchair lift code.','lift'),
    permit(low?'Give $3. Breathe.':'Pay the air fee. $3.','fee',{caps:-3}),
    (skill('steal',40)||s.sneak)&&permit('Pick the tools off the mechanical hand. [Steal]','quiet'),
    permit('Jam the hand under the rail and wrench the tools free. (Take 4 HP burn damage.)','force',{harm:4}),
    exit('Hold your breath.'))
}
function rate({f,k,low},key){
  if(f['air-rated'])return close('RESERVE     '+f['air-rated']+' s\nSERVICE SURVEY     CLOSED')
  const choice=(label,seconds)=>once('v-stars',label,{'air-rated':seconds},'read',{caps:seconds===150?1:0})
  return say('RESERVE     180 s\nPLEASE RATE YOUR ADMISSION.\nSomeone pinched the air hose on the far side of the gauge with a penny.',
    choice('Five stars. (Add 30 seconds of air reserve.)',210),choice('One star. ($1 back, lose 30 seconds of air.)',150),exit('Leave the gauge alone.'))
}
function notices({f,skill,here,low,k},key,source,id){
  if(k.notice)return close('The rest of the form pads have melted solid from the heat.')
  if(id==='carousel-gear')return say('Turning this carousel wheel one way props the gate open; turning it the other unlocks the form drawer.',
    !f['bay-open']&&here&&act('Have your companion hold the gate while you wind the wheel.',{'bay-open':true}),
    !f['bay-open']&&k['turn-arm']&&act('Wedge the turnstile arm under the gate and wind the wheel.',{'bay-open':true}),
    exit('Try the drawer.'))
  const get=label=>once('vacate',label,{'bay-open':true,'blank-notice':true},null,{issue:'notice'})
  return say('Quartermaster’s desk. A small square lock seals the drawer, with two slots on the left for the carousel teeth.',
    skill('lockpick',42)&&get('Pick the drawer lock and take a blank Notice. [Lockpick]'),
    f['bay-open']&&get(low?'Take it.':'Take one watermarked blank Notice. (Still needs a signature.)'),
    exit('Check the carousel wheel.'))
}
function rooms(x,key,source,id){
  const {f,k,low}=x
  if(id==='sales-machine'){
    if(key==='next')return close('“You’ll never owe another soul a thing.” The needle lifts, leaving an ozone smell like a dentist’s office.')
    return say('“Five hundred paying guests—a room for every purse.” The next track is an arrears notice: nine out of ten accounts unverified by the third generation.',
      act('Play the final track.',{'v-sales':true},'next'),exit())
  }
  if(id==='dryclean-batch')return say(k['wash-slip']?'The last dry-cleaning slip came off in your hand, soaked clear through with machine grease.':
    'One greasy dry-cleaning stub is stiff enough to jam a sorting wheel. A smeared red stripe shows it’s already jammed one before.',
    !k['wash-slip']&&act('Take the slip.',{'v-slip':true},null,{issue:'wash-slip'}),exit())
  if(id==='benefits-switch')return say(f['v-lights']?'The lift is up, and a draft of stale air blows in from the east.':
    'The lower circuits died years ago, but the lift stayed live—something up here was still taking admissions.',
    !f['v-lights']&&act('Flip the white switches to call the lift.',{'v-lights':true},null,{note:'The lift door under the red lamp slides open.'}),exit())
  if(id==='debtors-fan'){
    if(f['v-wind'])return close('The paper birds flutter upright one after another, except the last one, which stays pinned flat.')
    return say('A row of folded paper birds sits against the duct. Paint around the fan blades is peeling off in long white strips.',
      act('Spin the fan by hand.',{'v-wind':true},'birds'),exit())
  }
  if(id==='baseboard-pipe')return close(f['v-wind']?'Someone taped a small brass weight to the switch, forcing every puff of air from the fan straight down this branch duct.':
    'The pipe runs back under the baseboard toward a row of folded paper birds.')
  if(id==='rehousing-locker-2')return close('The body inside was folded at both hips to make it fit, with a comb still tied to its wrist. Inside the door, the occupancy dial reads zero.')
  if(id==='rehousing-locker-5')return close('The door latch has been bent right through the wall until it touches a rubber tube. Once every second the tube swells and pushes it back—a line running down to Medical Escrow.')
  if(id==='district-brass')return close(k.tracing?'You lay the bank tracing over the brass envelope—no street names, just a rim that catches at the exact height of the auction rail back in Reno.':
    'It’s a brass finger wheel for dialing a household without a tracing. The last owner’s sweat ate the finish right off the teeth.')
  if(id==='breach-camera'){
    if(f['mask-reel'])return close('Eleven masked intruders, five years apiece. They’ve been breathing Vault 26’s air for free since 2269.')
    return say('The timestamp on the first breach is barely legible—around 2220. Then a fresh cutting torch bites through the old bulkhead in 2269, and eleven people in masks file inside.',
      act('Count the eleven masks and log the footage on the air meter.',{'mask-reel':true},'count'),exit())
  }
}
function collection(x,key,source,id){
  const {f,k,low,t}=x
  if(id==='letters-box')return say(k.returnbox?'Only an empty bracket remains, with a tiny motor humming behind the wall.':
    'Someone drew a hook on the wall in chalk—the real bracket is nearly pulled out of the plaster.',
    !k.returnbox&&act('Ease the brass collection box free.',{'brass-box':true},null,{issue:'returnbox'}),exit())
  if(key==='name')return close('“T-09. Address confirmed.” A little buzz. “That was a noise. That is not my name.” The noise comes again.')
  if(f['route-nine'])return close(t.buzzer_away?'The bell goes on buzzing long after you take your hand off it.':'“No preferred recipient.” Metal sliding carefully against metal. “You left this. Is it a toothbrush?”')
  return say('“Collection, please.” The door with no hinges hums at the bottom. “Collection, please.”',
    k.returnbox&&act(low?'Come. Bring it back here.':'Hang up the box. Offer a collection route back to camp.',{'route-nine':true},'name',{issue:'address'}),
    exit('Check the wall bracket.'))
}
export const admissions={
  'snow-road-snow':toll,'snow-road-drain':x=>close(x.k.counterfoil?'Five inspection cuts mark the collar strip, with the last one facing the opposite way.':'The slot is spring-loaded—it only turns on the way back out.'),
  'trestle-sign':nest,'trestle-wire':nest,'transfer-drop':code,'shaft-cage':code,
  'wicket-arm':customers,'wicket-meter':customers,'admission-ticket':rate,'carousel-gear':notices,'carousel-box':notices,
  'sales-machine':rooms,'dryclean-batch':rooms,'benefits-switch':rooms,
  'debtors-fan':rooms,'baseboard-pipe':rooms,'rehousing-locker-2':rooms,'rehousing-locker-5':rooms,
  'breach-camera':rooms,'district-brass':rooms,'letters-box':collection,'letters-sender':collection
}
