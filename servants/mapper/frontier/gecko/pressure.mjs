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
  root.quests.gecko={title:'The Half-Life Clause',summary:'Someone sawed partway through the reactor lock’s retaining pin, and it won’t survive another pressure surge. Check who is still trapped below in Sector B.',
    goals:[
      {text:'Follow Dottie’s yellow pipe paint from the turbine hall — or climb down the wet drain from the return yard — and time three steam strokes.',done:started},
      {text:'Check the oval window in Sector B, then work the emergency handwheel. Dropping the safety rods will cut heat to the Stacks.',done:over},
      {text:'Read the brass survey tap beside the handwheel and decide what the company learns.',when:no('tap-fried'),done:{claimed:'tap-one'}},
      {text:'Settle the boilermakers’ fate on the green call box in Sector B.',when:safe,done:yes('g-crew')},
      {text:'Help the shop committee staff the hydroponic grow rooms at the shift board in the turbine hall.',when:over,done:yes('g-staff')}
    ],endings:{
      vent:'You vented the steam straight into Sector B. The turbine held, but nobody inside the inner lock survived. The survey cylinder stamped an outline of the turbine hall.',
      scram:'You dropped the safety rods to save the crew. The Stacks lose heat first — check the repair cart in the return yard for a replacement gasket.',
      bypass:'You cross-fed the power line and saved both the crew and the heat, burning the survey tap to a cinder. A burned carrier trace points straight across the hills toward Redding.'}}
  const work=workSite('gecko',4,{set:{'g-signal':true},
    note:'Four days watching the return cycle. The sawed retaining pin just snapped — reach the window in Sector B. The wet drain in the return yard also leads behind it.'})
  const listen=()=>opt('Take the watch for four days and time all three steam strokes.',work,'rise',stage('gecko','new'))
  const rise=node('First steam stroke. Second stroke. On the third, a blinding white wall hides both handrails — and the retaining pin snaps clean across its saw cut beneath your boots. Through the mist on the far side, someone raises a rifle.',
    leave('Head down to the Sector B window.'))
  const taken=end('One, one, two — that long third steam burst hides you from both walkways. The inspection stairs at the far end lead straight down into Sector B.')
  const fixed=end('The steam pressure is off. The saw cut went nearly all the way through the retaining pin — whoever sabotaged it pocketed the last brass sliver.')
  const warned=end('Three clean strokes. Because you warned them, the crew is braced when the pin shears, and someone ties a strip of red cloth to the valve. No rifle flash answers from the far handrail.')
  const attentive=any(yes('g-stop'),yes('g-warning-sent'),yes('g-warn'),{dead:'g-gull'},yes('g-title','empty'),yes('g-title','pinned'),{dead:'g-darius'})
  for(const [key,text] of [['g-observe','Steam bursts light up the catwalk twice, then a long white cloud blots out the far side completely. Three strokes per cycle — while it holds, you can’t see the guards and they can’t see you.'],
    ['g-remote','A black acoustic pipe carries every sound from the upper catwalk down to this listening box. Every time the gauge climbs, you hear a faint metallic click from inside the locked chamber.']]){
    talk(root,key,text+'\nTake the watch for four days and you’ll be standing at the wheel when the sabotaged pin snaps.',[
      {...listen(),next:'warned',when:all(stage('gecko','new'),attentive)},
      {...listen(),when:all(stage('gecko','new'),{not:attentive})},
      opt('Tap Mort’s steam count back up the pipe to warn the crew.',flag('g-warning-sent'),'map',all(no('g-warning-sent'),any(yes('g-crossout'),yes('g-mort-able')))),
      leave('Just listen — don’t commit four days yet.')],{rise,warned,taken,fixed,map:end('A wrench clangs twice inside the pipe — they heard you. Watch all three steam strokes before moving on the handwheel.')},
      [open(over,'fixed'),open(started,'taken')])
  }
  talk(root,'g-valve','Steam clouds the oval observation glass. Behind it, a worker’s boot sole keeps dragging across the fog to get your attention.',[
    opt('Wipe the fogged glass to see who’s inside.',flag('g-glass'),'boots'),
    opt('Pass my wrench through the floor drain so they can unbolt the grate.',claim('g-cut',{bag:{wrench:-1},set:{'g-cut':true}}),'cut',all(no('g-cut'),{not:noCrew})),
    leave('Step back from the window.')],{
    boots:end('Mina Cho presses her boot up to the window. “Company’s charging rent on these — cut us out through the floor, will you? I’d like to keep ’em.” Behind her, two other boilermakers are already prying at the deck plates.'),
    cut:end('They lash a cord around the wrench jaws and haul it through. The last floor bolt squeals free — leaving a crawlspace under the grate big enough for a person, once you kill the pressure.'),
    quiet:end('Three chalk wage tallies are scratched across the inside of the glass. A single dried bootprint sits right in the middle of one.'),
    dry:end('The floor plates are pried loose around the escape hatch. A muffled voice crackles from the green call box: “What happens to us now?”')},
    [open(any(yes('g-reactor','vent'),noCrew),'quiet'),open(safe,'dry')])
  // Include the carrier trace in all three states. The intact and the
  // fried head award the same chart. Only an intact tap has a second use.
  const choose=(kind,xp)=>claim('g-letter',{
    set:{'g-letter':true,'g-reactor':kind,'tap-fried':kind==='bypass','g-out':kind==='scram',
      'g-tap':kind==='bypass'?'fried':'intact','g-pressure-off':true},
    xp,tokens:{'map-one':1,'g-key':1},quest:job('gecko','done',kind)})
  talk(root,'g-emergency','The red valve vents live steam straight into Sector B. The white handwheel drops the safety rods, cutting power to the Stacks. Beside them hangs a bundle of unlabeled bypass wire, and on the wall your brass cylinder fits snugly into an old survey cradle.',[
    opt('Turn red — vent pressure through Sector B, killing the trapped crew to save the grid.',choose('vent',90),'hot'),
    opt('Wheel it open — drop the safety rods, save the crew, and lose heat to the Stacks.',choose('scram',136),'rods'),
    opt('Cross-feed the return wire — save crew and power, but fry the survey tap. [Science 80]',choose('bypass',182),'alive',fed),
    opt('Inspect the unlabeled bypass wire.',null,'wire',{not:fed}),leave('Hold off for now.')],{
    locked:end('The handwheel is still pinned shut. Time all three steam strokes from the White Crossing catwalk or the listening pipe first.'),
    listen:end('Three workers’ wage tallies are chalked onto the oval glass nearby. Look through the window before you touch the handwheel.'),
    wire:end('A black power lead hides under the paint. Find Dottie in the turbine hall to trace the circuit with you — then reverse the current with Science 80, or jump the leads with Energy Weapons 56 and six small energy cells (expect a nasty arc burn).'),
    hot:end('Live steam explodes across the oval window, wiping away the three chalk marks. The turbine keeps spinning. A hidden die stamps your brass cylinder — take a final reading from the brass survey tap.'),
    rods:end('You break the safety seal and crank the wheel. One by one the overhead lights die — and on the other end of the line, somebody in the Stacks is already hammering on a cold radiator. A die stamps your cylinder. Check the brass tap and the green call box.'),
    alive:end('For three blinding seconds the arc lights up every bone in your hand — then the turbine holds steady. A scorched trace burns across the chart, pointing straight for Redding. The survey tap is fried, though the die still stamped your cylinder. Check the green call box.'),
    after:end('The pressure’s safely down. Your stamped brass cylinder shows a clean relief map: plenty of room marked for the turbine hall, and not a single house on it.')},
    [open(over,'after'),open({not:started},'locked'),open(all(no('g-glass'),{not:noCrew}),'listen')])
  const useTap=(id,xp,more={})=>({once:'tap-one',set:{'g-tap':id,...more.set},xp,...more.tokens&&{tokens:more.tokens}})
  const easy={not:{stats:{intelligence:4}}}
  const take=opt('Pull it out — take the brass cutout as proof for Redding.',useTap('pull',36,{tokens:{'tap-one':1}}),'case')
  const spoof=opt('Send occupied readings to jam the company relay.',useTap('spoof',54),'busy',any({skills:{science:70}},yes('g-mort-able')))
  talk(root,'g-brass','The brass survey cutout frames the turbine hall to the millimeter — cutting Gecko’s entire row of houses right outside the boundary line. Someone stamped a serial number in the far corner: 01.',[
    take,spoof,
    opt('Plug it into the cattle scale — count the ghouls like cows so nobody kicks ’em out!',useTap('stock',39,{set:{'g-cattle':true}}),'cows',easy),
    leave('Think it over first.')],{
    early:end('The brass tap is still scalding hot. Work the emergency handwheel and bring the pressure down first.'),
    case:end('A metal tooth snaps off the rim as you wrench it free. You wrap both pieces in your sleeve — somebody in Redding will know that serial number.'),
    busy:end('The spoofed transmitter floods its own channel so the relay can’t phone home. Check your road book to see how many days that stalls the company’s inspectors.'),
    cows:end('The scale logs “147 head of ghoul — protected stock for one week.” Everybody laughs until the Council clerk dryly writes “no human residents” beneath the total.'),
    burned:end('A curl of melted gray slag fuses to the glass, its scorched needle pointing toward Redding.'),
    spent:end('No second reading left in it — a tiny melted contact has welded itself shut to the rim.')},
    [open(yes('tap-fried'),'burned'),open({claimed:'tap-one'},'spent'),open({not:intact},'early')])
  const staff=(how,extra={})=>claim('g-crew',{set:{'g-crew':true,'g-leased':how},xp:how==='sold'?12:65,...extra})
  talk(root,'g-line','Mina’s voice crackles through the green intercom box. “Inner lock’s open. Is it safe for us to come out?”',[
    opt('Night shift gets the turbine trip switch — come out and return my wrench.',staff('paid',{bag:{wrench:1}}),'back',all(yes('g-cut'),no('g-staff'),{not:lost})),
    opt('Take the road and run before the company paymaster shows up.',staff('free'),'free'),
    opt('Hand over the leases to the Reno driver for $600 and a Broker Writ.',staff('sold',{caps:600,issue:'writ',standing:{gecko:-15}}),'sold',all(yes('g-title','empty'),{not:lost})),
    leave('Hold tight a minute longer.')],{
    back:end('Your wrench comes sliding back up the drain pipe, wiped clean and wrapped in cotton waste. “See you up at the shift board.”'),
    free:end('The old intercom handle snaps off in your fist as a truck door slams out in the yard. The shift desk will need a new crew before winter.'),
    sold:end('The Reno driver pays you six hundred caps in an envelope addressed to somebody’s mother — along with a signed Broker Writ.'),
    mute:end('Intercom for the locked lower deck. The indicator light only turns on once the pressure is clear.'),
    busy:end('The shift line is tied up with personal calls; through the static you hear someone quietly practicing a name.'),
    empty:end('The little call bell rings twice into an empty room.')},
    [open(any(noCrew,yes('g-reactor','vent'),yes('g-departed')),'empty'),open(yes('g-crew'),'busy'),open({not:safe},'mute')])
}
