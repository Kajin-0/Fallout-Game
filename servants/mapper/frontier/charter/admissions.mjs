import {choose as act,once,say,back,exit,close,earn,DAY,text} from './counter.mjs'

function toll(x){
  const {f,k,low}=x
  if(f['return-die'])return close('The fifth cut is deep enough to catch a nail. Take the cylinder home by way of Reno.')
  if(!k.case)return close('The lock has four numbered wheels. The number is insured in New Reno.')
  if(f['work-vault'])return close('The saw teeth on the lock match the cylinder. Go up the grade to the trestle.')
  return say('From here the line goes through the mountain. Four days to winch your way down the grade. The soldiers took a truck in. Only one chain has come back.',
    act(low?'Pull chain. Four days.':'Match the number and set the winch. Four days.',null,null,earn('ledger',DAY*4,{'work-vault':true})),exit('Leave it on the brake.'))
}
function nest({s,f,t,k,skill,low},key,source,id){
  if(f['past-nest'])return close('A steady drip on the sign. The snow melts before it reaches the nest.')
  const ring=id==='trestle-wire'
  if(key==='eggs')return say('For a second the sign lifts. Four eggs against the road bed. A claw hooks the top edge and draws it down until the snow stops coming in.',
    act(low?'Feet quiet.':'Cross on the dry side while it works.',{'past-nest':true,nest:'wait'},null,{xp:45}),exit('Stay put.'))
  if(key==='bells')return close('Two voices offer to carry your bags. In the next bay a huge weight throws itself against the concrete. The ladder is clear.')
  return say(ring?'A porcelain button. FOR PERSONAL SERVICE SUMMON THE QUARTERMASTER.':
    'A deathclaw on the other side of the pier is dragging a highway sign under the shed. Three feet at a time. Painted side down.',
    !ring&&back('Watch what it does with the sign.','eggs'),
    ring&&act('Ring for service. Draw the outside units in.',{'past-nest':true,nest:'bell'},'bells'),
    (s.sneak||skill('sneak',50))&&act('Ease under the concrete lip. [Sneak]',{'past-nest':true,nest:'quiet'}),exit('Stay on this side.'))
}
function code({e,t,d,f,stat,k},key,source,id){
  if(id==='transfer-drop')return say(f['paid-sentry']?'The sentry has run a chain right through the guide. A passenger ladder is still open.':
    'A freight code would take you in behind the checkpoint. The passenger wicket is on the other side of the sign.',
    !f['paid-sentry']&&!f['freight-code']&&(f['freight-known']||k['shaft-code'])&&
      act('Press the freight sequence.',{'freight-code':true}),exit())
  if(f['v-raft'])return close('The cage is up. No passengers’ meter behind the grate.')
  return say('A ratchet and pawl. Each tooth brings you down an inch. Any heat you’ve got going, you’ll have to make yourself.',
    act('Wind the raft down to the Benefits lift.',{'v-raft':true,inside:true},null,{minutes:10}),exit())
}
function customers(x,key,source,id){
  const {s,r,f,t,k,e,skill,low}=x
  if(id==='wicket-arm')return say('The little rail swings back when you hold both handles. An adult would have to let go of a child’s hand.',
    !k['turn-arm']&&act('Pull the short arm off the rail. Keep it.',{'took-arm':true},null,{issue:'turn-arm'}),exit())
  if(key==='water')return close('“A water chip?” The two voices work it over. “For you, sir, no charge. Kindly do not touch anything else.”')
  if(key==='bill')return close('A pair of clicks. “You may now breathe. Collection on the left. Customers needing the lift may use the ladder.”')
  if(f.inside)return close('Air paid. No refunds on an open container.')
  const permit=(label,by,extra={})=>once('air-toll',label,{inside:true,'v-meter':by},by==='relic'?'water':'bill',extra)
  return say('“The mother paid.” “The child was with her.” “How much of the air did it use?” Two voices fall silent. A hand comes through the gate, palm up.',
    e.relic&&!e.relicInspected&&t.waterChipsFound&&s.bag.waterChipRelic&&r.at==='vault'&&
      permit('Hand over Lenny’s chip for inspection.','relic'),
    (f['chair-code']||f['plot-number'])&&permit('Give the salesman’s wheelchair code.','lift'),
    permit(low?'Give $3. Breathe.':'Pay the air fee. $3.','fee',{caps:-3}),
    (skill('steal',40)||s.sneak)&&permit('Lift the tools off the hand. [Steal]','quiet'),
    permit('Trap the hand under the rail. Wrench the tool free. Burns for 4 HP.','force',{harm:4}),
    exit('Hold your breath.'))
}
function rate({f,k,low},key){
  if(f['air-rated'])return close('RESERVE     '+f['air-rated']+' s\nSERVICE SURVEY     CLOSED')
  const choice=(label,seconds)=>once('v-stars',label,{'air-rated':seconds},'read',{caps:seconds===150?1:0})
  return say('RESERVE     180 s\nPLEASE RATE YOUR ADMISSION. A penny pinches the hose on the far side of the gauge.',
    choice('Five stars. Add 30 seconds.',210),choice('One star. $1 back. Lose 30 seconds.',150),exit('Keep the needle where it is.'))
}
function notices({f,skill,here,low,k},key,source,id){
  if(k.notice)return close('The other pads are glued together with heat.')
  if(id==='carousel-gear')return say('Turn it one way to hold the gate and the other way for the drawer.',
    !f['bay-open']&&here&&act('Have your partner stand in the gate. Wind the wheel.',{'bay-open':true}),
    !f['bay-open']&&k['turn-arm']&&act('Wedge the turnstile arm under the gate. Wind it.',{'bay-open':true}),
    exit('Try the drawer.'))
  const get=label=>once('vacate',label,{'bay-open':true,'blank-notice':true},null,{issue:'notice'})
  return say('Quartermaster. A little square lock. Two holes to the left admit the carousel teeth.',
    skill('lockpick',42)&&get('Pick the drawer. Take a blank Notice. [Lockpick]'),
    f['bay-open']&&get(low?'Take it.':'Take one watermarked Notice. No signature yet.'),
    exit('Look at the wheel.'))
}
function rooms(x,key,source,id){
  const {f,k,low}=x
  if(id==='sales-machine'){
    if(key==='next')return close('“You’ll never owe another soul a thing.” The needle lifts. An electrical smell like a dentist’s office.')
    return say('“Five hundred paying guests, a room for every purse.” The next band is an arrears notice. Nine out of ten accounts, unverified by the third generation.',
      act('Play the last band.',{'v-sales':true},'next'),exit())
  }
  if(id==='dryclean-batch')return say(k['wash-slip']?'The last slip came off in your hand. The grease goes all the way through.':
    'One stub is stiff enough to stop a sorting wheel. A greasy red stripe means it has already done this once.',
    !k['wash-slip']&&act('Take the slip.',{'v-slip':true},null,{issue:'wash-slip'}),exit())
  if(id==='benefits-switch')return say(f['v-lights']?'The lift is up. To the east there is a draught of stale air.':
    'The lower circuit has been dead much longer than the lift. Something up here was still taking admissions.',
    !f['v-lights']&&act('Throw the white switches. Call the lift.',{'v-lights':true},null,{note:'The door under the red lamp slides back.'}),exit())
  if(id==='debtors-fan'){
    if(f['v-wind'])return close('The birds stand up one after the other. The last one stays flat.')
    return say('A row of folded birds against the metal. The paint around the fan has come loose in long white strips.',
      act('Turn the fan by hand.',{'v-wind':true},'birds'),exit())
  }
  if(id==='baseboard-pipe')return close(f['v-wind']?'A little brass weight has been taped to the button. Every breath from the fan goes down this branch.':
    'It runs back under the skirting toward a row of paper birds.')
  if(id==='rehousing-locker-2')return close('Folded at both hips to make them fit. The comb was tied to the wrist. On the inside of the door the occupancy dial reads zero.')
  if(id==='rehousing-locker-5')return close('The latch is bent through the wall. It touches a tube. Once every second the tube swells and pushes it back. A line goes down to Medical Escrow.')
  if(id==='district-brass')return close(k.tracing?'You fit the tracing on the envelope. No streets. A rim catches at exactly the height of the rail at the sale.':
    'A finger wheel to select a household without a tracing. The sweat of the last owner has lifted the brass off the teeth.')
  if(id==='breach-camera'){
    if(f['mask-reel'])return close('Eleven masks, five years apiece. They’ve been using the air free since 2269.')
    return say('The date on the first cut is hard to read. Around 2220. A new flame bites into old metal in 2269. Eleven masks come through.',
      act('Count the masks. Set the footage on the meter.',{'mask-reel':true},'count'),exit())
  }
}
function collection(x,key,source,id){
  const {f,k,low,t}=x
  if(id==='letters-box')return say(k.returnbox?'An empty bracket. A little motor turns on the other side of the wall.':
    'Somebody drew the hook in chalk. The actual hook has almost pulled out of the wall.',
    !k.returnbox&&act('Ease the brass collection box free.',{'brass-box':true},null,{issue:'returnbox'}),exit())
  if(key==='name')return close('“T-09. Address confirmed.” A little buzz. “That was a noise. That is not my name.” The noise comes again.')
  if(f['route-nine'])return close(t.buzzer_away?'The bell goes on buzzing long after you take your hand off it.':'“No preferred recipient.” Metal sliding carefully against metal. “You left this. Is it a toothbrush?”')
  return say('“Collection, please.” The door with no hinges hums at the bottom. “Collection, please.”',
    k.returnbox&&act(low?'Come. Bring it back here.':'Hang up the box. Offer a collection route back to camp.',{'route-nine':true},'name',{issue:'address'}),
    exit('Check the wall bracket.'))
}
export const admissions={
  'snow-road-snow':toll,'snow-road-drain':x=>close(x.k.counterfoil?'Five impressions. The last cut is in the opposite direction.':'The slot is spring loaded. It turns only on the way out.'),
  'trestle-sign':nest,'trestle-wire':nest,'transfer-drop':code,'shaft-cage':code,
  'wicket-arm':customers,'wicket-meter':customers,'admission-ticket':rate,'carousel-gear':notices,'carousel-box':notices,
  'sales-machine':rooms,'dryclean-batch':rooms,'benefits-switch':rooms,
  'debtors-fan':rooms,'baseboard-pipe':rooms,'rehousing-locker-2':rooms,'rehousing-locker-5':rooms,
  'breach-camera':rooms,'district-brass':rooms,'letters-box':collection,'letters-sender':collection
}
