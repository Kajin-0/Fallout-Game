import {talk} from '../author.mjs'
import {job,yes,no,all,any,stage,open,node,opt,claim,end,flag,leave,settled} from '../lines.mjs'

const pickup=opt('Ask about the cut wire on the No. 3 lift bell.',null,'bell')
const join=opt('Take the broken end of the bell wire. See who cut it.',{quest:job('shift'),set:{'r-cut':true}},'cut',stage('shift','new'))
const stitch=claim('r-cable',{set:{'r-cable':true},caps:-12})
const bought=opt('Buy the spare coil of signal wire for $12.',stitch,'sold',all(yes('r-cut'),no('r-cable'),stage('shift')))
const hit=(ending,minutes,xp,standing,other={})=>claim('r-shift',settled('shift',ending,xp,{
  minutes,standing:{redding:standing},set:{'r-bell':ending,'r-cold':ending==='dry'},...other
}))

export function shift(root){
  root.quests.shift={title:'Two for Up',summary:'No. 3 mine shaft lost its warning bell line, yet the hoist cage is still dropping miners down into the pit.',
    goals:[
      {text:'Trace the soapy, greasy wire stub back to the laundry copper in the boarding camp.',done:yes('r-boiler')},
      {text:'Replace the bell wire at No. 3 siding, or work a signal shift on the handle yourself.',done:stage('shift','done')}
    ],
    endings:{wire:'You strung a fresh cable on No. 3 shaft, and both mine shifts keep their hot wash water.',dry:'You yanked the wire back onto No. 3 lift, leaving the boarding camp’s wash taps ice cold.',hand:'You pulled the signal bell by hand through a full shift — forcing the mine boss to hire a paid signalman by morning.'}}
  talk(root,'r-winder','The mine lift cage has a narrow shelf for a miner’s boots, and no floor beneath it. Two bells means haul up — and with the wire cut, there’s no signal at all for going down.',[
    join,opt('Try ringing the lift bell.',null,'cut'),leave()
  ],{
    cut:end('Only a short, greasy stub of braided wire hangs from the bell clapper. White laundry soap smears off onto your fingertips — somebody’s running a wash house down at the boarding camp.'),
    work:node('A chalk hand tally counts one more shift climbing into the cage.',
      opt('Fit the new cable from Split Hoof ranch. (Twenty minutes)',hit('wire',20,72,4),'wire',yes('r-cable')),
      opt('Take the wash wire back from the camp boiler. (One hour, turns camp taps cold)',hit('dry',60,42,-2),'dry',all(yes('r-boiler'),no('r-cable'))),
      opt('Stay on the lift bell and signal shifts by hand for eight hours. (+$8)',hit('hand',480,64,3,{caps:8}),'hand',all(yes('r-boiler'),no('r-cable'))),
      opt('Inspect the cut wire stub again.',null,'cut'),leave()),
    wire:end('The first miner hauled up out of the pit has been singing the whole way. When you ask why, he grins: “Wanted to hear something go quiet when the bell rang.”'),
    dry:end('Steam blows off from the dying boiler down in the boarding camp. A miner steps off the cage with a white ring of ore dust around his mouth and licks it clean.'),
    hand:end('You pull the bell handle until your blistered fingers go numb. At shift change, the miners refuse to step off the cage until the boss agrees to hire a real signalman — leaving you eight caps and a cake of soap.'),
    done:end('Two sharp rings for up. Down in the shaft, the cage crew waits to hear the second ring before moving.')
  },[open(stage('shift','done'),'done'),open(stage('shift'),'work')])
  const found=opt('Match the cut wire ends to the stub from No. 3 lift.',flag('r-boiler'),'risk',all(yes('r-cut'),no('r-boiler')))
  const risk=node('The stolen bell wire is rigged to the boiler’s safety stop valve — yank it off, and the wash boss has to kill the fire. A metal ranch tag twisted around the loose end reads SPLIT HOOF; there’s spare wire on the ranch fence.',leave())
  talk(root,'r-boiler','A stretch of braided steel wire links the wash boiler to its foot safety pedal. Whoever rigged it twisted their initials right into the loose strands.',[
    found,opt('Remember the cut wire here and check the No. 3 mine lift.',flag('r-boiler'),'risk',stage('shift','new')),leave()
  ],{risk,cold:end('Someone draped a soaked towel over the cold firebox. Its safety wire is back on the No. 3 mine lift.')},
  [open(yes('r-bell','dry'),'cold'),open(yes('r-boiler'),'risk')])
  talk(root,'r-bess','“Lost two inches off my ear when that boiler blew its lid. Swiped the signal wire off the mine cage while the boss was at lunch — how’s that working out for him?”',[
    found,pickup,leave()
  ],{risk,bell:end('“Keep your hand on that lift bell yourself if you can’t track down fresh cable. Mine boss’ll have to pay you — though nobody ever promised he’d pay well.”'),
    dry:end('“Soon as mine dust gets in my hair I wash it out with hot water. Right now I’m tempted to show you every spot it’s sticking.”'),
    well:end('She tilts her head to show you her scarred half-ear. “Good on you. I’m real fond of keeping the bottom half.”')},
  [open(yes('r-bell','dry'),'dry'),open(stage('shift','done'),'well')])
  talk(root,'r-cable','The ranch hands have three coils of braided wire stacked by the fence: one strung across the gate, one binding a cracked wagon axle, and a third tagged with a tin price slip.',[
    bought,leave()
  ],{sold:end('You pick up the tagged coil of wire and drop twelve caps into the tin collection boot. A ranch hand crawls out from under the cart and heads off to check the pasture fence.'),gone:end('Only two coils remain — one laced across the gate, and one holding a cracked axle together.')},
  [open(yes('r-cable'),'gone')])
  talk(root,'r-wade','“Twelve caps for that spare coil of fence wire. Tell you what — I’ll throw in the whole pasture fence if you can teach the brahmin which side to stay on.”',[
    bought,{label:'Show me your freight.',trade:true},leave()
  ],{sold:end('“Twelve caps pays a ranch boy to walk the fence line till the next coil rolls in.”')})
  talk(root,'r-pride','“Soup pot’s for tonight’s shift. Keep an eye on the wooden benches out front, would you? Folks steal ’em for firewood awful fast when the wind turns cold.”',[leave()],{
    wet:end('“I keep a low fire under the stove so the miners can at least come in and wash up. Boil plain water in this old pot and it still smells faintly like soup.”'),
    shut:end('“I’m chopping the benches up for kindling. No sense saving seats for a supper truck that isn’t coming.”'),
    back:end('“I owe half these miners a hot supper — best I can do now is get breakfast on the stove.”'),
    full:end('“Don’t scuff the weight numbers off those grain sacks. The cook coming on at two can’t read, but he knows a four when he sees one.”')
  },[open(yes('r-after'),'wet'),open(yes('r-nothing'),'shut'),open(yes('r-back'),'back'),open(yes('r-loaded'),'full')])
  const inspect=opt('Lift the wax paper on the prep board.',null,'paper')
  const paper=end('The cook has chalked ten delivery boxes across the breadboard, each punched for a truck key. Press F2 to open your road book and unfold the winter freight sheet for exact weights.')
  talk(root,'r-hatch','An old woman ladles empty air into a small boy’s tin bowl. “What’s in there?” he asks. “Practice,” she says, handing him the heel of her own bread loaf.',[
    inspect,leave()
  ],{
    paper,
    closed:node('The South kitchen sits dead cold. “We’ve got two whole shifts working down in the shaft — which half do you reckon I should tell to go hungry first?”',inspect,leave()),
    restarted:node('The cookstove fire’s going again. “Eat slow, boys — your bellies have shrunk since last week.”',inspect,leave()),
    gift:node('The cook checks Modoc’s grain sacks against a filed nick in the scale beam. “They paid for two full tonnes — and that includes your weight if you don’t step off the platform.”',inspect,leave()),
    stack:node('She shows the kitchen boy how to scrape each grain bin dry before cracking the next one open. “Leave a fistful in all of them and you’re running a hotel for mice.”',inspect,leave()),
    done:node('Two bent spoons dangle from a string by the hatch — one for each mine shift — and the boy is tall enough to reach both now.',inspect,leave())
  },[open(yes('r-after'),'done'),open(yes('r-nothing'),'closed'),open(yes('r-back'),'restarted'),
      open(yes('r-loaded'),'stack'),open(yes('m-proof'),'gift')])
  talk(root,'r-receiver','“One freight truck on the platform at a time, and driver off the scale. You look heavy enough to pass for a sack of flour.”',[
    opt('Any word on the corn shipment from Modoc?',null,'where'),leave()
  ],{
    where:end('“Go ask at the long supper table in Modoc — nobody gives a receiving clerk a vote on what those farms plant.”'),
    missed:end('“Not a kernel from Modoc’s bins. Company shut the miners’ kitchen first — and that’s the side with the kids lining up for supper.”'),
    wanted:end('“Somebody seized Modoc’s corn at gunpoint — no driver signed the bill, and there’s no certified weight on the books.”'),
    coming:end('“Got a two-tonne trial load coming down from Modoc as part of the main order. I’ll sign the receipt soon as it hits my scale.”'),
    unloaded:end('“Those are running load tallies. That first two-tonne shipment rolls into the full total — otherwise some broker’s gonna show up demanding an extra two tonnes out of thin air.”'),
    arrived:end('“Two gross tonnes on the nose. I stood on the scale with it, stepped off, and it still read two.” A second slip carries the receiving kitchen’s stamp beneath the weight.')
  },[open(yes('r-loaded'),'unloaded'),open(yes('m-proof'),'arrived'),open(yes('r-inbound'),'coming'),open(yes('m-armed'),'wanted'),
      open(any(yes('m-corn','keep'),yes('m-corn','taken')),'missed')])
  talk(root,'r-relief','Three sealed tins of sterile medical filter wraps sit inside the freight crate. Someone chalked a rough outline of your jacket right beside the driver’s price.',[
    opt('Pay the driver’s price — $6 for healing powder and antidote.',
      claim('r-box',{caps:-6,bag:{healingPowder:1,antidote:1},set:{'r-wraps':'paid'}}),'paid'),
    opt('Send the case down to the boarding camp’s wash house instead.',claim('r-box',{
      standing:{redding:5},set:{'r-wraps':'gift','aid-redding':true}}),'gift'),
    leave()
  ],{
    idle:end('A sealed relief crate bound tight with red-striped freight wire belonging to the caravan drivers.'),
    paid:end('You pull out one white tin of healing powder and a brown bottle marked FOR USE AFTER STINGS — no charge at all for the bloodstained sling.'),
    gift:end('For once the wash-house towels come out of the tub clean white. In return, the pit crews offer to post a watch along the mine road.'),
    gone:end('Nothing left in the crate this trip — the driver even nailed the torn sleeve of your old jacket to the siding post.')
  },[open({claimed:'r-box'},'gone'),open(no('relief-pledge'),'idle')])
  const cars=opt('The boundary crew spotted your NCR convoy. Who’s riding in the empty cars?',
    claim('r-empty',{set:{'r-cars':true,'aid-redding':true},standing:{republic:2}}),'cars',
    all(yes('ncr-tip'),no('r-cars')))
  talk(root,'r-post','“There’s a bench for folks thinking about enlisting — that’s the splintered one. The smooth bench is for folks who already signed.”',[
    cars,opt('Where do the rail tracks lead from here?',null,'yard'),leave()
  ],{yard:end('“North up to No. 3 mine siding — beyond that, nothing but condemned ore cars. Looking for a bed, turn south by the water tank.”'),
    cars:end('“Nobody, by written order — though if I happen to catch a flat tire out front, I’ll look the other way while the wash-house crew slips out.” A rail crew quietly offers to clear the mine row.'),
    convoy:node('“East road’s packed tight. Company bought every spare tire in town plus two I had buried behind the shed — everybody with a clean shirt is driving tonight.”',cars,leave()),
    sweep:end('He refuses to take his eyes off the mine road. Behind him, the dispatch chalkboard has run clean out of room for names.')},
  [open(yes('r-swept'),'sweep'),open(yes('r-staged'),'convoy')])
}
