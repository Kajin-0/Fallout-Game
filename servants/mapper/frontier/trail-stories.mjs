// Each stop has its own one-shot decision, optional people and physical
// evidence. Non-hostile choices are ordinary map dialogue transactions.
import {flat,low,narrow,light,lamp,look,stock,use,weapon,talk,leave,node,opt} from './author.mjs'
import {pursuit} from './pursuit.mjs'
export const plots={
  caravan(c){
    const {prop,local,table}=c
    prop('load','tanker',917,463,{slope:-.25,...look('Water tanker','A small padlock on the drinking spout. A much larger one on the hose.')})
    prop('stores','bundled-crates',1195,420,low)
    prop('pails','drum',773,538)
    table('The hose is twelve feet short. If I split a barrel, the axle clears that rock. Nobody gets a whole drink.',
      [['Count out equal cups. Save one for the driver.','cups','Even the two men with rifles have to wait in line.',{standing:{freight:3},xp:20}],
       ['Let me brace it with my rope.','rope','A second sling. Now they can move the full barrel.',{bag:{rope:-1},caps:13,standing:{freight:5}},{bag:{rope:1}}],
       ['Sell the last cup to the highest bidder.','bid','A man has paid you eight caps to drink in front of his brother.',{caps:8,standing:{freight:-3}}]])
    local('lead','Orra','Teamster','Vest',815,619,{shop:{caps:40,bag:{mutatedFruit:3,ammo:4,soda:1},barter:36}})
    local('rear','Reef','Tail rider','Jacket',1299,519,{ai:'guard',appearance:'B',...weapon('pistol',1,18)})
  },
  traveler({prop,local,table}){
    prop('cab','red-car',1330,480,{slope:-.28,...look('Empty cab','Fresh tracks end where the rear wheels should be.')})
    prop('tap','pump-other',874,443)
    prop('bed','bedroll',493,331,flat)
    table('Lost me a wheel. Set it against the pump for a minute and it took the hill. Got three minutes to help find it?',
      [['Follow the tracks under the tamarisk.','track','A kid’s been using it for a hoop. The driver trades him the steering wheel.',{xp:18,standing:{freight:2}}],
       ['Lift the car on a bar and make a skid.','skid','He comes away with two good tyres and a lot of splinters.',{xp:24,bag:{healingPowder:1}},{stats:{strength:6}}],
       ['Show me the handbill under your bedroll.','bill','Water sold by the load. Dry Wells, west of the scales. He lends you his map.',{set:{'wells-sign':true}}]])
    local('lead','Skip','Stranded mechanic','Peasant',992,581,{appearance:'A'})
  },
  ambush({prop,local,foe,table}){
    prop('gun','rig',1032,467,{sight:true,...look('Gun truck','The light swivels. The pintle welded to it swivels too.')})
    prop('bulb','flood',937,443,{...narrow,...lamp(1,'soft',340,{outage:'beam-dead'})})
    prop('hose','hose',689,593,flat)
    table('The gun turns when the lamp turns. Somebody has to keep the motor fed. The cable runs under a cracked orange cone.',
      [['Short the feed with the tyre iron.','short','Dark. The beam crew runs for the hills.',{xp:32,set:{'beam-dead':true}},{any:[{skills:{repair:30}},{bag:{wrench:1}}]}],
       ['Point the lamp into the cab.','cab','A shot through the windscreen. The driver crawls into the ditch.',{xp:15,harm:4,set:{'beam-dead':true}}],
       ['Kick the cone toward the gunner.','fight','He can see you now.',{alarm:'ambush'}]])
    prop('cone','flash-red',649,663,{...narrow,...use('Lamp cable','There’s a thorn caught in the insulation.',cId('ambush'),'Check')})
    foe('lead','Beam operator','Leather',1251,489,{...weapon('pistol',2,25,59),hp:27,reach:5})
    foe('rear','Loader','Jacket',1301,605,{hp:19,reach:4})
  },
  rats({prop,foe}){
    prop('wheel','tip-wagon',988,447,{...low,...look('Bait wagon','The tyres are gone. So is most of the flour.')})
    prop('sack','sacks',906,523,stock('Ripped sack','Five pounds of flour. There were twenty when the rain started.',{bag:{boxOfNoodles:1}}))
    prop('carton','case',1157,659,stock('Rat catchers’ pay','The coin purse has teeth marks on both sides.',{caps:7}))
    foe('lead','Sack rat','Rat',846,609,{hp:9,reach:4,scale:.79,xp:9})
    foe('second','White paw','Rat',1107,571,{hp:10,dir:4,reach:5,scale:.83,xp:9})
    foe('third','Wire tail','Rat',1243,780,{hp:8,reach:3,scale:.75,xp:9})
  },
  dogs({prop,local,table}){
    prop('stake','peg-post',781,517,narrow)
    prop('hide','hide',1156,712,flat)
    prop('stake-two','rough-cross',1318,424,{...low,...look('Shallow grave','A dog lead runs under the stone. It has been chewed through twice.')})
    table('One dog offers you the lead. The leather is warm. The other keeps looking at a mound behind the bed.',
      [['Feed both dogs from your pack.','share','The smaller dog brings back a water seller’s tag. Dry Wells. The lead stays by the grave.',{bag:{meatJerky:-1},xp:18,set:{'wells-sign':true}},{bag:{meatJerky:1}}],
       ['Tie a shade cloth above the bowl.','shade','Two noses, one bowl. They take turns.',{xp:10}],
       ['Pocket the brass licence.','theft','The big one waits for you to put it back.',{caps:3,standing:{freight:-1}}]])
    local('lead','Latch','Sheepdog','Dog',890,585,{ai:'flee',hp:13,dir:4,scale:.7})
    local('small','Pepper','Sheepdog','Dog',1021,534,{ai:'wander',reach:2,hp:11,dir:5,scale:.7,dialogue:cId('dogs')})
  },
  axle({prop,local,foe,table}){
    prop('trailer','hauler',954,421,{slope:-.2,...look('Relief wagon','A red cross painted over the mark of a powder merchant.')})
    prop('box','iron-straps',1024,555,{...low,...look('Filter crate','“Burn after opening.” A joke only on the outside.')})
    prop('split','axle',757,455,flat)
    table('Don’t let the filters touch dirt. Got a clean coat? No? Then hold the damn crate.',
      [['Make a sling out of my jacket.','sling','“You’re the one with the jacket. I’ll have them put a case by the signal at Redding. Driver’s prices.”',{bag:{jacket:-1},xp:32,set:{'relief-pledge':true}},{bag:{jacket:1}}],
       ['I’ll hold it while you fix the axle.','hold','One of the springs takes a strip of skin. The crate stays clean.',{harm:5,xp:18,standing:{freight:2}}],
       ['I’ll take my cut first.','take','There are two clean shots in the broken crate. The rest has to burn.',{bag:{shot:2},standing:{freight:-5}}]])
    local('lead','Kite','Relief driver','LongHairJacket',735,602)
    foe('sting','Axle scorpion','Radscorpion',1428,525,{hp:22,scale:.85,reach:4,xp:35})
  },
  toll({prop,local,table}){
    prop('planks','barrier-block',867,505,{slope:.41})
    prop('fees','register',812,589,narrow)
    prop('camp','bivouac',1042,240,highCover())
    table('One cap for road repairs. Four for the man who stops you asking where the first one went.',
      [['Pay one. Show me what needs fixing.','patch','Five minutes with a pry bar. The other men grumble, but they let you pass.',{caps:-1,xp:25},{stats:{strength:5}}],
       ['Five, then. I want the lane clear.','paid','He hands over a receipt. It’s the back of another receipt.',{caps:-5}],
       ['Pull out the nails.','rush','Behind him the sentry shoulders his gun.',{alarm:'toll'},null,'fight']])
    local('lead','Sawyer','Road syndicate','Leather',923,649,{faction:'toll',appearance:'C',...weapon('pistol',2,19,47),hp:23,xp:26})
    local('rear','Briar','Picket','Jacket',1185,431,{faction:'toll',ai:'guard',dir:4,...weapon('spear',1,16),xp:15})
  },
  inspection({prop,table,local}){
    prop('post','staff-car',965,449,{...look('Patrol car','A pack animal tows this car between checks. The siren still works.')})
    prop('chain','screen-gate',1366,478,{...low,slope:-.28})
    table('The collar says you’re dead. Driver says a corpse owes no toll. I’m willing to hear both sides.',
      [['Show the seal on my dispatch.','permit','“Courtesy transit.” She raises the chain without meeting your eye.',{xp:20},{flags:{'road-authority':true}}],
       ['Tell her to cite the driver for hauling a body.','body','“Check the axle weight,” she tells him. You slip past on the other side.',{xp:14}],
       ['Slip her a roll of coin.','pay','She slips you a card marked PAID. It’s still damp.',{caps:-9,set:{'road-cleared':true}}],
       ['Take the keys.','fight','The other guard tears off the safety strap.',{alarm:'inspection'},null,'fight']])
    local('lead','Ensign Ferrel','Acquisition','Combat',838,626,{faction:'inspection',appearance:'B',...weapon('pistol',5,40,69),hp:44,xp:55})
    local('watch','Patrol driver','Security','Leather',1148,560,{ai:'guard',dir:3,faction:'inspection',...weapon('pistol',2,29,51)})
  },
  survey({prop,local,table}){
    prop('rod','gauge-post',891,391,narrow)
    prop('rod-two','peg-post',902,845,narrow)
    prop('desk','plank-table',1207,570,low)
    table('North stake’s mine. South stake’s his. Those people sleeping between the stakes are tomorrow’s problem.',
      [['Stretch my blanket from one stake to the other.','blanket','The two surveyors spend the night on opposite ends of the same relief shift.',{xp:27,standing:{republic:2}}],
       ['Sell him the shortest line to the water.','water','He writes down the farms that will need moving.',{caps:16,standing:{creek:-3}}],
       ['Ask what’s two miles short of the gate.','queue','“A convoy. They haven’t told us which way it’s going.”',{set:{'ncr-tip':true}}]])
    local('lead','Pine','Republic survey','Peasant',918,602,{appearance:'A'})
    local('west','Ash','Boundary crew','Vest',1285,658,{dir:4})
  },
  courier({prop,local,table}){
    prop('load','handcart',1073,495,low)
    prop('tube','iron-straps',956,482,narrow)
    table('Got a sealed tube for a man in a hurry. If he wanted me to hurry too he’d have paid for a horse.',
      [['Pay him to lose the report.','lost','He screws down the cap and drops it into the dry well.',{caps:-12,set:{'tube-lost':true}}],
       ['Slip your own message into the tube.','commend','A commendation. Good for one checkpoint before the second rider comes.',{xp:24,set:{'road-cleared':true}},{skills:{steal:33}}],
       ['Help fix the dragging brake.','brake','A free trip for the freight. He won’t say what it carries.',{xp:13,standing:{freight:2}}]])
    local('lead','Holler','Guild dispatch','Jacket',936,620,{appearance:'C',ai:'idle',bag:{soda:1},onDeath:{set:{'tube-lost':true}}})
  },
  wheel({prop,local,table}){
    prop('trailer','cart',914,425,low)
    prop('wheel','wheel-set',709,464,rubble())
    prop('chain','hook',1009,600,narrow)
    table('Wheel came off this morning. He’s got us turning the axle so we don’t lose the habit.',
      [['Leave the picks under your heel.','pick','Two locks spring. The third was tied on with string. Three pairs of feet in the sage.',{bag:{lockpicks:-1},xp:34,standing:{crews:4}},{bag:{lockpicks:1}}],
       ['Pay the balance and burn all three leases.','cancel','The older one asks if you want help. The younger one wants his shoes.',{caps:-24,xp:38,standing:{crews:5}}],
       ['Hold the chain while they run.','run','By the time the drover looks up, the only thing left on the chain is you.',{xp:23,alarm:'lease'}],
       ['Put all three names on your own tally.','bound','“Any pay on yours?”',{caps:-6,standing:{crews:-6}}]])
    local('lead','Vale','Wheel hand','Peasant',832,559,{hp:18,appearance:'D',ai:'flee'})
    local('pair','Nest','Wheel hand','PrimitiveFemale',1072,556,{dir:4,ai:'flee',hp:16})
    local('third','Patch','Wheel hand','Jacket',961,516,{dir:2,appearance:'B',ai:'flee',hp:19})
    local('holder','Drover','Lease carrier','Metal',1314,509,{dir:4,faction:'lease',...weapon('spear',4,29,48)})
  },
  poster({prop,local,table}){
    prop('post','reading',827,541,{...narrow,...look('Wanted board','Somebody guessed at the chin under your helmet. They gave you two.')})
    prop('bed','lean-to',921,308,highCover())
    table('If that’s your face up there, I have to ask you to come down. It’s not much of a likeness.',
      [['Offer to sit for a better likeness.','sit','While he works, his partner runs out of nails.',{xp:14},{not:{flags:{'road-wanted':true}}}],
       ['Take it up with the post that signed this.','papers','“That was an expensive nail.” He pockets the seal and rips down the notice.',{xp:16},{flags:{'road-authority':true}}],
       ['That bounty is payable on delivery. What if I die?','bluff','He scratches at his figures. You leave before he gets to cartage.',{xp:28},{skills:{speech:45}}],
       ['Here. Pretend the post fell down.','pay','It falls down.',{caps:-17}],
       ['The nails are worth more than you.','duel','Both men go for their weapons.',{alarm:'poster'},null,'fight']])
    local('lead','Tack','Bounty hunter','Leather',961,549,{appearance:'C',faction:'poster',...weapon('pistol',2,23,59),xp:42})
    local('other','Dimple','Tracker','Jacket',1132,658,{dir:4,faction:'poster',...weapon('spear',1,17),xp:27})
  },
  coasters({prop,local,table}){
    prop('truck','truck',887,422,{slope:-.23,...look('Buried truck','The shipping labels are soft from sixteen different kinds of beer.')})
    prop('cups','pub-end',907,584,low)
    prop('chips','bottles',878,561,{...flat,offset:[0,-38]})
    table('Genuine water chip. Two caps. Watch. See? Not a ring on the table.',
      [['Buy a coaster.','bought','He tips his glass to stamp the guarantee. It runs out immediately.',{caps:-2,tokens:{coaster:1}}],
       ['Ask about Crate 409.','ask','“If I knew where that crate went I’d sell you the number off the side.”',{xp:11}],
       ['Put the good chip down beside it.','show','“Go easy with that one. I only sell by the dozen.”',{xp:18},{flags:{'road-chip':true}}]])
    local('lead','Pith','Ghoul peddler','Peasant',941,676,{appearance:'D',shop:{caps:41,bag:{beer:4,gammaGulpBeer:2,radAway:1},barter:43}})
  },
  camp({prop,table}){
    prop('tent','bivouac',951,408,{...highCover(),slope:-.21})
    prop('sleep','bedroll',958,541,flat)
    prop('shoes','case',1071,494,{...low,...look('Small case','Two left shoes. Both show the same repair.')})
    prop('fire','camp-coals',837,633,{...flat,...light(.61,133),...use('Ashes','A shape in the fire.',cId('camp'),'Stir')})
    table('Five cups standing in the ashes. The fresh tracks of one person circle the tent five times.',
      [['Leave a meal and build up the fire.','meal','In the morning the serving spoon is clean.',{bag:{boxOfNoodles:-1},xp:20,standing:{freight:2}},{bag:{boxOfNoodles:1}}],
       ['Cool the fire before the wind gets up.','cool','In the damp ash you find a sixth ring.',{xp:12}],
       ['Pack the cups for scrap.','take','A name under every cup. The same name.',{caps:4}]])
  },
  signal({prop,table}){
    prop('wire','radio-u',804,545,{...low,...lamp(.65,'cool',205),...use('Receiver','A tapping. Three short, two long.',cId('signal'),'Tune')})
    prop('rod','signal-stack',1014,395,narrow)
    prop('well','dead-well',679,695,low)
    table('Something under the sealed well repeats the beat you tap on the receiver. Every time but the last.',
      [['Knock once and walk away.','last','It takes a long time before you realize the second knock came from your pack.',{xp:18}],
       ['Disconnect the battery.','quiet','Silence. Then another tap.',{bag:{smallCell:2}}],
       ['Tune the set to its own return.','tune','“...next delivery to Dry Wells.” The tapping stops until the speaker takes a breath.',{xp:25,set:{'wells-sign':true}},{skills:{science:33}}]])
  },
  stake({prop,local,table}){
    prop('machine','booth',824,546,{...lamp(.65,'cool',156),...use('Survey crawler','The wheels carry this thing six feet west each hour.',cId('stake'),'Inspect')})
    prop('peg','gauge-post',1086,514,narrow)
    prop('peg-two','peg-post',1231,478,narrow)
    table('The survey machine drives a stake, reverses, pulls it out, then drives it a little farther into somebody’s farm.',
      [['Turn the stake round.','turn','The machine solemnly fences itself in.',{xp:26,standing:{creek:3}}],
       ['Calibrate the odometer.','fix','Seven feet east on the first try. The farmer waves you off before you can make it exact.',{xp:35,standing:{creek:4}},{skills:{repair:44}}],
       ['Sell the owner his land by the hour.','bill','He pays you to leave.',{caps:9,standing:{creek:-4}}]])
    local('owner','Bud','Sharecropper','Peasant',1082,625,{appearance:'D',examine:'His hammer has a notch the size of a steel peg.'})
  },
  screen({prop,local,table}){
    prop('mic','square-lamp',700,475,narrow)
    prop('lamp','flood',857,455,{...light(.98,250),...narrow})
    prop('star','hall-statue',1205,605,{...look('Leading man','The studio gave him a fresh coat of silver.')})
    table('It’s the Chosen One versus the emperor of space. We’ve done the brahmin close-ups. Can you look imperial?',
      [['Put the bucket on backwards.','star','“Perfect. Don’t learn to read until we’ve wrapped.”',{caps:150,bag:{jacket:1},xp:20},{not:{stats:{intelligence:4}}}],
       ['I can hold the lamp.','lamp','Your left hand gets a credit. It’s the one the audience can see.',{caps:6,xp:10}],
       ['Tell him the leading man wants a raise.','raise','“Not without moving his lips.”',{xp:5}]])
    local('lead','Gable','Ghoul director','Jacket',801,618,{appearance:'D',dir:1})
  },
  choir({prop,local,table}){
    prop('receiver','gauge-post',922,555,narrow)
    prop('pipe','pipe',1032,463,{slope:-.26})
    prop('organ','windlass',1212,403)
    table('Sing a high C into the meter and the price of water drops. My brother insists it’s a B flat. We’re both dry.',
      [['Teach them to whistle together.','together','The meter starts paying out. Both families whistle on the way home.',{xp:26,standing:{creek:4}}],
       ['Move the needle to zero.','free','Water until the spring runs dry.',{xp:21},{skills:{repair:35}}],
       ['Tell the toll man the tune.','sell','He pays you in advance out of next year’s increase.',{caps:12,standing:{creek:-4}}]])
    local('lead','Tern','Tenant','Vest',819,562)
    local('bass','Gull','Tenant','Peasant',1108,529,{dir:4,appearance:'B'})
  },
  clinic({prop,local,table}){
    prop('ward','field-bed',884,437,low)
    prop('cool','steri-bin',1016,426,low)
    prop('shade','canvas-wall',958,337,{slope:-.24})
    table('One course of RadAway. There’s a wagon here and a man coming on foot. The wagon can go somewhere else.',
      [['Put the man in the wagon. I’ll pay the driver.','ride','The doctor takes the back seat to keep him upright.',{caps:-7,xp:25,standing:{clinic:3}}],
       ['Give the wagon my dose.','give','It fits where the empty bottle was.',{bag:{radAway:-1},xp:40,standing:{clinic:6}},{bag:{radAway:1}}],
       ['Make the wagon wait its turn.','wait','“He came on foot.” The driver looks down at his own boots.',{xp:10}]])
    local('lead','Walt','Traveling medic','Peasant',914,574,{appearance:'C',shop:{caps:37,bag:{shot:2,antidote:1},barter:20}})
    local('patient','Sunburnt driver','Teamster','Jacket',1153,461,{ai:'flee',appearance:'A',hp:12})
  },
  copper({prop,local,table}){
    prop('wire','bent-mast',1045,352,narrow)
    prop('coil','reel',881,434,low)
    prop('pliers','slat-case',739,531,low)
    table('The red one orders a patrol. The green one says everything’s fine. I think. Mind holding the red one?',
      [['Cross the pair. Tie up the Den wire.','cut','A patrol calls itself in for repairs.',{xp:21,harm:3,set:{'den-cut':true}}],
       ['Listen before you cut.','listen','A clerk asks for the current time. That’s all they ever send on green.',{xp:20,set:{'wire-tip':true}},{skills:{science:36}}],
       ['Hold the red one.','help','He spits out the wire. “Definitely the other one.”',{caps:7,harm:2}]])
    local('lead','Lid','Repair lineman','Jacket',838,545,{appearance:'A'})
  },
  flour({prop,foe}){
    prop('bags','sacks',906,455,{...low,...look('Payment','Every sack has a name and a muzzle velocity.')})
    prop('post','sandbags-v',1224,535,{...low,slope:.55,channels:{...low.channels,cover:.62}})
    prop('cart','tip-wagon',1037,837,{slope:.48,...look('Grain cart','The flour is packed in empty ammunition tins.')})
    foe('lead','Hired rifle','Leather',1174,489,{...weapon('huntingRifle',2,22,57),hp:33,reach:6,xp:53})
    foe('spear','Flour scout','Jacket',924,727,{...weapon('spear',1,18),hp:22,xp:29})
  }
}
function highCover(){return {solid:true,sight:true}}
function rubble(){return {...low,slope:-.23}}
const cId=id=>'choice-'+id
export const facts=key=>'stop-'+key
export function prepareStory(root,b,def,story=plots[def.id]){
  const key=def.id,choice=facts(key),did=cId(key)
  const prop=(id,...rest)=>b.put('story-'+id,...rest)
  const local=(role,name,job,skin,x,y,fields={})=>b.cast('trail-'+key+'-'+role,name,job,skin,b.xy(x,y),{
    faction:'freight',dialogue:role==='lead'&&root.dialogues[did]?did:undefined,...fields})
  const foe=(role,name,skin,x,y,fields={})=>local(role,name,'Ambush',skin,x,y,{faction:skin==='Rat'||skin==='Radscorpion'?'creature':key,ai:'hostile',dir:4,reach:4,...fields})
  function table(line,decisions){
    const trade={label:'What will you trade?',trade:true}
    const choices=[],nodes={}
    decisions.forEach(([label,outcome,reply,award,when,fight])=>{
      const effect={once:'settled-'+key,...award,set:{[choice]:outcome,...award.set}}
      choices.push(opt(label,effect,fight?undefined:outcome,when||undefined))
      if(fight)choices.at(-1).fight=true
      else nodes[outcome]=node(reply,trade,leave('On my way.'))
    })
    choices.push(trade,leave())
    nodes.done=node('There’s nothing more to settle here.',trade,leave())
    talk(root,did,line,choices,nodes,[{when:{claimed:'settled-'+key},node:'done'}])
  }
  story({prop,local,foe,table})
  if(key==='courier')pursuit(root,local)
}
