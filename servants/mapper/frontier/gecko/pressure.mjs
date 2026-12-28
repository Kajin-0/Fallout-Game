// The three routes to the glass share one spent shift, one survey plate
// and one roster. A player can arrive from either end, even after a fight.
import {talk,opt,leave,node,flag,yes,no} from '../author.mjs'
import {job,workSite,stage,all,any,open,claim,end} from '../settlement.mjs'
const started=yes('work-gecko')
const over=yes('g-letter')
const intact=all(over,no('tap-fried'))
const crew=['g-mina','g-lip','g-vic'].map(dead=>({dead}))
const lost=any(...crew)
const noCrew=all(...crew)
const safe=all(over,no('g-reactor','vent'),{not:noCrew})
const fed=all(yes('g-traced'),{skills:{science:80}})
export function pressure(root){
  root.tokens['g-key']='Mechanical release · inner lock'
  root.tokens['tap-one']='Brass cutout · turbine hall'
  root.tokens['map-one']='Cylinder · turbine casing and carrier bearing'
  root.quests.gecko={title:'The Half-Life Clause',summary:'Cold pipe, hot wire. The saw cut in the lock won’t last another rise. Check who is still below.',
    goals:[
      {text:'Follow Dottie’s paint from the turbine hall or climb down from the return yard. Watch three strokes.',done:started},
      {text:'Take a turn at the glass in B. The wheel may cost the Stacks their heat.',done:over},
      {text:'Read the survey tap beside the wheel. Decide what the company hears.',when:no('tap-fried'),done:{claimed:'tap-one'}},
      {text:'Settle with the shift at the call box in B.',when:safe,done:yes('g-crew')},
      {text:'The committee has to staff the grow rooms. Try the shift board in control.',when:over,done:yes('g-staff')}
    ],endings:{
      vent:'Pressure off. The turbine holds. Nobody got out of the inner lock. The survey cylinder caught the outline of the hall.',
      scram:'Rods in. Look for a replacement gasket at the repair cart in the return yard. Heat goes first in the Stacks.',
      bypass:'The power held. The tap burned to the base. A carrier needle points across the hills toward Redding.'}}
  const work=workSite('gecko',4,{set:{'g-signal':true},
    note:'Four days on the return. The pin has split. Reach the glass in B. A drain in the return yard also opens behind it.'})
  const listen=()=>opt('Take the watch. Count all three strokes. Four days.',work,'rise',stage('gecko','new'))
  const rise=node('First stroke. Second stroke. The third covers both handrails in white. There’s a clack under your boots. The retaining pin splits across a saw cut. On the far side of the steam, somebody lifts a rifle.',
    leave('Head for the glass.'))
  const taken=end('One, one, two. The long burst hides you from both banks. The inspection exit at the far end opens on Sector B.')
  const fixed=end('Pressure off. The saw cut goes almost through the pin. Somebody carried home the last little sliver.')
  const warned=end('Three strokes. The crew is ready when the pin shears. Somebody tied a strip of red cloth to the valve. No answering flash from the handrail.')
  const attentive=any(yes('g-stop'),yes('g-warning-sent'),yes('g-warn'),{dead:'g-gull'},yes('g-title','empty'),yes('g-title','pinned'),{dead:'g-darius'})
  for(const [key,text] of [['g-observe','The catwalk lights up twice. A long white breath takes the far side away. Three strokes to a cycle. You can’t see them. They can’t see you.'],
    ['g-remote','A black tube brings every noise on the upper handrail down to this listening box. Each time the gauge comes up there’s a little click from inside the lock.']]){
    talk(root,key,text+'\nTake over for four days and you can be at the wheel when the pin goes.',[
      {...listen(),next:'warned',when:all(stage('gecko','new'),attentive)},
      {...listen(),when:all(stage('gecko','new'),{not:attentive})},
      opt('Tap back Mort’s count.',flag('g-warning-sent'),'map',all(no('g-warning-sent'),any(yes('g-crossout'),yes('g-mort-able')))),
      leave('Listen without signing on.')],{rise,warned,taken,fixed,map:end('A wrench knocks twice in the pipe. They’re listening. Watch the three strokes before taking the wheel.')},
      [open(over,'fixed'),open(started,'taken')])
  }
  talk(root,'g-valve','The glass is opaque with water. Through it a boot sole keeps trying to write something in the fog.',[
    opt('Wipe the glass.',flag('g-glass'),'boots'),
    opt('Pass my wrench through the drain. Open the floor.',claim('g-cut',{bag:{wrench:-1},set:{'g-cut':true}}),'cut',all(no('g-cut'),{not:noCrew})),
    leave('Step back.')],{
    boots:end('Mina Cho holds the boot up. “Rent on these. Cut us out low, will you? I’d like to keep ’em.” Two more people are taking the floor up behind her.'),
    cut:end('They wind the cord around the jaws. The last screw squeals. There’s room for a man to crawl under the grill, if you can stop the pressure.'),
    quiet:end('Three chalk marks across the inside of the glass. A bootprint has dried in the middle of one of them.'),
    dry:end('The floor is up around the hatch. A voice calls through the green switch box. “What happens to us?”')},
    [open(any(yes('g-reactor','vent'),noCrew),'quiet'),open(safe,'dry')])
  // Include the carrier trace in all three states. The intact and the
  // fried head award the same chart. Only an intact tap has a second use.
  const choose=(kind,xp)=>claim('g-letter',{
    set:{'g-letter':true,'g-reactor':kind,'tap-fried':kind==='bypass','g-out':kind==='scram',
      'g-tap':kind==='bypass'?'fried':'intact','g-pressure-off':true},
    xp,tokens:{'map-one':1,'g-key':1},quest:job('gecko','done',kind)})
  talk(root,'g-emergency','The red pipe empties into B. White lever drops the safety rods. The bypass is a bundle of unlabeled wire. On the wall your brass cylinder fits very neatly into an old survey cradle.',[
    opt('Turn red. Vent through B with the workers inside.',choose('vent',90),'hot'),
    opt('Wheel it open. Drop the rods and lose the heat.',choose('scram',136),'rods'),
    opt('Cross-feed the return. Burn the tap. [Science 80]',choose('bypass',182),'alive',fed),
    opt('Check the wire.',null,'wire',{not:fed}),leave('Wait.')],{
    locked:end('The wheel is pinned. Count three strokes from the white catwalk or the listening box by the drain.'),
    listen:end('Three people’s wages are chalked on the side of the glass. Look through it before touching the wheel.'),
    wire:end('Black lead under the paint. Find Dottie in the turbine hall and trace the line together. Reverse the current with Science 80, or jump the leads with Energy Weapons 56 and six small energy cells. The flash will hurt.'),
    hot:end('The glass blooms. Three sets of chalk marks disappear. The armature keeps turning. A die stamps your cylinder. Take a last reading from the brass tap.'),
    rods:end('You break the seal. One by one the lights go out. On the other end of the line someone in the Stacks is already beating on a radiator. A die stamps your cylinder. Check the tap and the green call box.'),
    alive:end('For three seconds you can see every bone in your hand. The lights hold. A line burns into the chart, straight for Redding. The survey head is gone. The die still marked your cylinder. Try the call box.'),
    after:end('The pressure is down. The cylinder bears a little map in relief. Plenty of room for a turbine. No room for the houses.')},
    [open(over,'after'),open({not:started},'locked'),open(all(no('g-glass'),{not:noCrew}),'listen')])
  const useTap=(id,xp,more={})=>({once:'tap-one',set:{'g-tap':id,...more.set},xp,...more.tokens&&{tokens:more.tokens}})
  const easy={not:{stats:{intelligence:4}}}
  const take=opt('Pull it out. Keep the cutout for proof.',useTap('pull',36,{tokens:{'tap-one':1}}),'case')
  const spoof=opt('Send occupied readings. Kill the relay.',useTap('spoof',54),'busy',any({skills:{science:70}},yes('g-mort-able')))
  talk(root,'g-brass','The cutout fits the turbine room to a hair. The row of houses falls outside its edge. Someone has stamped a number into the far corner. 01.',[
    take,spoof,
    opt('Plug it into the cattle scale. Wave the line across.',useTap('stock',39,{set:{'g-cattle':true}}),'cows',easy),
    leave('Think it over.')],{
    early:end('The tap is hot. Reach the wheel and get the pressure down first.'),
    case:end('A tooth snaps off the rim. You wrap both pieces in your sleeve. Somebody in Redding will recognize that number.'),
    busy:end('The transmitter fills its own channel. The relay can’t call for help. Check the road book to see how much time the insurance men have to spend on it.'),
    cows:end('147 head of ghoul. Protected for a week. Somebody laughs until the Council clerk writes “no human residents” under the total.'),
    burned:end('A curl of gray metal sticks to the glass. The needle points to Redding.'),
    spent:end('No second reading. A tiny contact welded itself to the rim.')},
    [open(yes('tap-fried'),'burned'),open({claimed:'tap-one'},'spent'),open({not:intact},'early')])
  const staff=(how,extra={})=>claim('g-crew',{set:{'g-crew':true,'g-leased':how},xp:how==='sold'?12:65,...extra})
  talk(root,'g-line','The scratchy voice on the green line belongs to the work gang. “Door’s open. Is it safe to come out?”',[
    opt('Night shift keeps the trip switch. Return the wrench.',staff('paid',{bag:{wrench:1}}),'back',all(yes('g-cut'),no('g-staff'),{not:lost})),
    opt('Take the road before the paymaster gets here.',staff('free'),'free'),
    opt('Hand over the leases. $600 and a Broker Writ from the Reno driver.',staff('sold',{caps:600,issue:'writ',standing:{gecko:-15}}),'sold',all(yes('g-title','empty'),{not:lost})),
    leave('Give them time.')],{
    back:end('The wrench comes up the drain, wrapped in clean waste. “See you on the shift board.”'),
    free:end('The handle comes off in your hand. In the yard a truck door slams. The desk will need new people for winter.'),
    sold:end('The driver hands you the money in an envelope addressed to somebody’s mother.'),
    mute:end('Call box for the lower deck. A light comes on when the line is free.'),
    busy:end('The line is busy with personal calls. You hear somebody practicing a name.'),
    empty:end('The little bell tries twice.')},
    [open(any(noCrew,yes('g-reactor','vent'),yes('g-departed')),'empty'),open(yes('g-crew'),'busy'),open({not:safe},'mute')])
}
