import {talk} from '../author.mjs'
import {job,yes,no,all,any,stage,open,node,opt,claim,end,flag,leave,settled} from '../lines.mjs'

const pickup=opt('Ask about the lift bell.',null,'bell')
const join=opt('Take the broken end. See who cut it.',{quest:job('shift'),set:{'r-cut':true}},'cut',stage('shift','new'))
const stitch=claim('r-cable',{set:{'r-cable':true},caps:-12})
const bought=opt('Buy the spare for $12.',stitch,'sold',all(yes('r-cut'),no('r-cable'),stage('shift')))
const hit=(ending,minutes,xp,standing,other={})=>claim('r-shift',settled('shift',ending,xp,{
  minutes,standing:{redding:standing},set:{'r-bell':ending,'r-cold':ending==='dry'},...other
}))

export function shift(root){
  root.quests.shift={title:'Two for Up',summary:'No. 3 lost its warning line. The cage is still taking men down.',
    goals:[
      {text:'Follow the greasy end of the wire to the wash copper in the boarding camp.',done:yes('r-boiler')},
      {text:'Restore the bell at the siding or work a shift on it yourself.',done:stage('shift','done')}
    ],
    endings:{wire:'A new cable for No. 3. Both crews get a wash.',dry:'The cable is back on the lift. The taps have gone cold.',hand:'One crew home safe. In the morning the owner will need a paid signalman.'}}
  talk(root,'r-winder','There’s a shelf for a man’s boots on the lift cage. There isn’t a floor. Two bells for up. No bell for down, it seems.',[
    join,opt('Try the bell.',null,'cut'),leave()
  ],{
    cut:end('The clapper has a short, greasy tail of braided wire. Some white soap comes off on your fingers. There’s a clothes line down at the camp.'),
    work:node('A chalk hand counts one more load into the cage.',
      opt('Fit the new cable. Twenty minutes.',hit('wire',20,72,4),'wire',yes('r-cable')),
      opt('Take the wash wire back. One hour.',hit('dry',60,42,-2),'dry',all(yes('r-boiler'),no('r-cable'))),
      opt('Stay on the bell for eight hours.',hit('hand',480,64,3,{caps:8}),'hand',all(yes('r-boiler'),no('r-cable'))),
      opt('Look at the loose end again.',null,'cut'),leave()),
    wire:end('The first man up has been singing all the way. When you ask why, he says, “I wanted something I could hear go quiet.”'),
    dry:end('Steam hisses out of a drain in the camp. A miner comes up with a ring of white dust round his mouth. He licks it clean.'),
    hand:end('You pull until you stop feeling the finger with the blister. At the change of shift the men stand in the cage until the boss agrees to pay the next signalman. Eight dollars and a lump of soap.'),
    done:end('Two for up. Somebody waits to hear it twice.')
  },[open(stage('shift','done'),'done'),open(stage('shift'),'work')])
  const found=opt('Match the cut ends.',flag('r-boiler'),'risk',all(yes('r-cut'),no('r-boiler')))
  const risk=node('A stop valve. Without the wire the keeper has to put the fire out. A tag round the end says SPLIT HOOF. There’s a coil on the ranch fence.',leave())
  talk(root,'r-boiler','A length of braided wire runs from the boiler to the safety pedal. The man who tied it has wound his initials in the loose strands.',[
    found,opt('Remember the cut. Check the lift.',flag('r-boiler'),'risk',stage('shift','new')),leave()
  ],{risk,cold:end('Somebody has put a wet towel on the fire. The wire’s gone back to No. 3.')},
  [open(yes('r-bell','dry'),'cold'),open(yes('r-boiler'),'risk')])
  talk(root,'r-bess','“I lost two inches off my ear to that thing. Took the wire out of the cage while the boss was at lunch. How’s it working out?”',[
    found,pickup,leave()
  ],{risk,bell:end('“Keep your hand on the bell if you can’t get another wire. He’ll have to pay you. We never said what he’d pay.”'),
    dry:end('“When the dust gets in I usually wash it out. I’d like to show you where it gets in.”'),
    well:end('She shows you half an ear. “Good. I’m awful fond of the bottom half.”')},
  [open(yes('r-bell','dry'),'dry'),open(stage('shift','done'),'well')])
  talk(root,'r-cable','The stockmen have three coils. One on the gate, one round a cracked axle and one with a tin price tag.',[
    bought,leave()
  ],{sold:end('You take the coil with the price tag and put the money in a shoe. A hand gets up from under the cart and heads out to check the fence.'),gone:end('Two coils. One on the gate and one on a cracked axle.')},
  [open(yes('r-cable'),'gone')])
  talk(root,'r-wade','“A twelve-dollar length of wire. I’ll trade you the fence too if you can make the cows stay on the right side.”',[
    bought,{label:'Show me your freight.',trade:true},leave()
  ],{sold:end('“That pays one boy to walk the fence till the next coil comes in.”')})
  talk(root,'r-pride','“Pot’s for tonight. Keep an eye on the benches out there, would you? They go awful quick when it’s cold.”',[leave()],{
    wet:end('“I keep the fire in. Let them come in and wash. If you heat a little water in there it even smells like soup.”'),
    shut:end('“I’m chopping the benches. No use saving seats for a supper that isn’t coming.”'),
    back:end('“I owe a lot of men a supper. I can give them breakfast.”'),
    full:end('“Don’t rub the numbers off the sacks. The cook who comes on at two can’t read. He knows a four.”')
  },[open(yes('r-after'),'wet'),open(yes('r-nothing'),'shut'),open(yes('r-back'),'back'),open(yes('r-loaded'),'full')])
  const inspect=opt('Look under the wax paper.',null,'paper')
  const paper=end('The cook has drawn ten squares on the bread board. A hole in each for a truck key. F2 opens the road book. Unfold the winter line for the weights.')
  talk(root,'r-hatch','An old woman scoops air into a boy’s tin. “What’s in that?” he asks. “Practice.” She hands him the heel of her own loaf.',[
    inspect,leave()
  ],{
    paper,
    closed:node('The South kitchen is cold. “We got two shifts down a hole. Which one of them do you reckon I should feed first?”',inspect,leave()),
    restarted:node('The fire’s going again. “Eat slow. Your belly’s smaller than it was.”',inspect,leave()),
    gift:node('The cook checks the sacks against a little nick in the scale. “They paid for two tonnes. That includes you, if you don’t get off.”',inspect,leave()),
    stack:node('She shows the lad how to empty each bin before he opens the next one. “Leave a fistful in all of them and you’re running a hotel for mice.”',inspect,leave()),
    done:node('Two bent spoons on a string. One for each shift. The boy can reach both now.',inspect,leave())
  },[open(yes('r-after'),'done'),open(yes('r-nothing'),'closed'),open(yes('r-back'),'restarted'),
      open(yes('r-loaded'),'stack'),open(yes('m-proof'),'gift')])
  talk(root,'r-receiver','“One truck at a time. Driver off the scale. You look heavy enough to pass for flour.”',[
    opt('Corn from Modoc?',null,'where'),leave()
  ],{
    where:end('“Ask at the long table in Modoc. I don’t get a say in what they plant.”'),
    missed:end('“Nothing from the family bins. They shut the miners’ kitchen first. That’s the side with the children on it.”'),
    wanted:end('“Somebody took it by the gun. We got no driver’s name. No weight either.”'),
    coming:end('“A two-tonne load coming down. Part of the order. I’ll sign for what gets here.”'),
    unloaded:end('“Those are load numbers. That first little two goes in with the rest. Otherwise we’ll have some fellow out here looking for his extra two tonnes.”'),
    arrived:end('“Two gross tonnes. I stood on the scale with it. I stepped off. It was still two.” A second slip has the receiving kitchen’s mark under the weight.')
  },[open(yes('r-loaded'),'unloaded'),open(yes('m-proof'),'arrived'),open(yes('r-inbound'),'coming'),open(yes('m-armed'),'wanted'),
      open(any(yes('m-corn','keep'),yes('m-corn','taken')),'missed')])
  talk(root,'r-relief','Sterile filter wraps in three sealed tins. Somebody has drawn a jacket in white chalk next to the price.',[
    opt('Pay the driver’s price. $6 for a dressing and a dose.',
      claim('r-box',{caps:-6,bag:{healingPowder:1,antidote:1},set:{'r-wraps':'paid'}}),'paid'),
    opt('Send the case down to the wash house.',claim('r-box',{
      standing:{redding:5},set:{'r-wraps':'gift','aid-redding':true}}),'gift'),
    leave()
  ],{
    idle:end('A relief crate. A bit of freight wire stops you opening it. The red stripe belongs to the drivers.'),
    paid:end('One white tin and a brown bottle marked FOR USE AFTER STINGS. No price at all on the bloodstained sling.'),
    gift:end('For once the towels come up white. The pit boys offer to put a watch on the mine road.'),
    gone:end('Nothing for you this trip. The driver left the sleeve of your jacket on a nail.')
  },[open({claimed:'r-box'},'gone'),open(no('relief-pledge'),'idle')])
  const cars=opt('The boundary crew saw your convoy. Who rides in the empty cars?',
    claim('r-empty',{set:{'r-cars':true,'aid-redding':true},standing:{republic:2}}),'cars',
    all(yes('ncr-tip'),no('r-cars')))
  talk(root,'r-post','“There’s a bench for people who want to enlist. That’s the one with the splinters. The other one’s for people who did.”',[
    cars,opt('Where do the tracks go?',null,'yard'),leave()
  ],{yard:end('“Up to No. 3. Beyond there, just condemned cars. You want a bed, turn down at the water tank.”'),
    cars:end('“Nobody, by order. Let me get a flat tire out front and I’ll see which way the men at the wash house can run.” A train crew offers to clear the mine row.'),
    convoy:node('“East road. They’ve bought every tire you see here, and two I’d buried. Everybody with a clean shirt drives tonight.”',cars,leave()),
    sweep:end('He won’t take his eyes off the mine road. The chalkboard has run out of room for names.')},
  [open(yes('r-swept'),'sweep'),open(yes('r-staged'),'convoy')])
}
