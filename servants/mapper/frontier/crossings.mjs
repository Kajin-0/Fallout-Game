// Chance meetings that require a walking watch. A booked ride never draws
// from these pools. Surface, local jurisdiction and daylight are saved on
// the editable card. The field uses ordinary actors, props and dialogue.
import {flat,light,low,narrow,look,stock,use,weapon} from './author.mjs'
import {lay} from './wilds.mjs'
import {prepareStory} from './trail-stories.mjs'

const range='range ridge highway alkali'
const east='flats pipeline alkali ruts'
const common='range ridge highway alkali flats pipeline ruts'
const signal=lamp=>({...narrow,...light(lamp,164)})
export const walks=[
  ['assay','House money','creek','wash farm',range,'sun',
    'A scruffy prospector pans a trickle of creek water while a smooth-talking man in a clean coat takes side bets on the result.',
    ['stones',687,704,'Gilt chips','Painted tin flakes underneath — even this creek’s gold fever has a crooked house edge.']],
  ['borrow','The borrowed moon','desert','sage salt',east,'night',
    'Two lit oil lanterns bob through the desert brush beside a woman clutching her belly, hiding a third lantern behind her back.',
    ['shavings',1185,727,'Lamp wick','Strips of cotton torn neatly from the cuffs of a work shirt.']],
  ['wheelchair','Prescription for spokes','service','sage wash',common,'',
    'A medical runner and his injured patient stand over a makeshift stretcher built from a wooden door strapped to one crooked wheel.',
    ['sunk-wheel',1467,374,'Worn hub','The axle nut is long gone — someone lashed the wheel on with a cloth tourniquet.']],
  ['starter','Mother ought to eat','homestead','farm sage',common,'sun',
    'A traveling baker cools a bubbling glass jar in a water trough while muttering soothingly to it.',
    ['green-reeds',522,772,'Malted barley','Smells sharp like fresh beer; most of the grain heads have been stripped clean.']],
  ['dye','Fast colours','runoff','wash salt',east,'',
    'Long bolts of cloth dry over a toxic chemical spill, stained the electric blue of a clean pre-war sky.',
    ['shavings',1225,406,'Blue curls','The chemical dye peels off the washers’ skin in long, rubbery blue strips.']],
  ['mute','The silent joint','works','scree salt sage',common,'night',
    'A crew of pipe fitters stands around a screaming cracked steam pipe trying to silence the leak — and one of them has brought a violin.',
    ['engine-room-cables',789,390,'Scrap bow','Drawn across the pressurized pipe, this wire bow hits the exact shrill note of the steam leak.']],
  ['kin','Paid mourners','graves','pine farm',range,'sun',
    'Two strangers in crisp Sunday clothes stand over a roadside coffin, bickering over who gets to start crying first.',
    ['dry-plant',758,444,'Bent wreath','Someone has tied a fresh mourning ribbon over the old dedication — twice.']],
  ['molt','Soft shell','canyon','scree wash',common,'',
    'A huge split radscorpion shell lies right across the canyon trail. Something heavy clicks under the rock ledge nearby.',
    ['discarded-skull',1398,609,'Picked bones','Whatever skeleton was picked clean here was far too small to have shed that monster shell.'],true],
  ['mill','Shape of a thief','field','farm',range,'',
    'A frustrated farmer has nailed a whole row of rat traps up a fence post. One by one, they snap shut on empty air.',
    ['crop-ears',1197,890,'Loose grain','Two neat trails of spilled grain kernels lead straight away from the decoy traps.'],true],
  ['cradle','Ballast','wreck','sage pine',common,'',
    'A caravan hand lies pinned beneath a heavy wagon wheel while a scavenger across the road coolly auctions off her boots.',
    ['tyre',796,888,'Cut casing','The cargo lashing was sliced cleanly from inside — someone sabotaged this load on purpose.'],true],
  ['relay','Our finest hour','blacktop','farm sage wash',common,'sun',
    'Two exhausted runners have stopped dead in the middle of a desert road race, waving you down to act as referee.',
    ['mat',635,358,'Finish tape','Someone moved the finish line farther down the blacktop — the old chalk line still hides under the mat.']],
  ['blind','A fine view','pass','pine scree',range,'night',
    'An old artillery rangefinder sits aimed down the mountain pass, manned by a watchman wearing bandages over both eyes.',
    ['stones',1073,883,'Empty cairn','Two dusty depressions in the dirt where heavy binoculars used to rest.']],
  ['ice','Keep upright','wreck','salt wash sage',common,'',
    'A wrecked delivery van sits ice-cold to the touch in the sun. Drops of condensation run upward along a wire under the chassis.',
    ['shavings',1293,743,'Foil tags','Tiny squares of lead foil from medicine vials, each carrying a different nurse’s thumbprint.'],false,1],
  ['roll','Here, miss','field','farm pine',range,'night',
    'An abandoned school desk sits out in a dark field. Every time the hanging lantern swings, a faint bell rings out across the grass.',
    ['mat',1134,695,'Plaited mat','Woven reeds worn thin by two neat rows of bare children’s feet.'],false,1],
  ['switchback','One good turn','canyon','pine scree sage',common,'sun',
    'A wooden direction sign on the canyon switchback points west — until a cloud crosses the sun, and the arm swings to point east.',
    ['old-cast-bootprint',729,584,'Skid marks','One set of cart tracks climbing uphill, and four desperate sets of boot heels dug deep on the plunge back down.'],false,1]
]
const crew={crews:4}
const actions={
  ice({prop,table}){
    prop('box','old-icebox',974,559,{...low,...light(.24,142),...use('Cold locker','A wicking wire draws meltwater straight back up into the cooling condenser.','choice-ice','Unseal')})
    prop('carrier','plastic-trolley-chair',1169,475,low)
    prop('pad','steri-bin',883,454,{...low,...look('Transfer bin','A metal dosing spoon strapped to the lid is still coated in crisp frost.')})
    table('Inside sit six vials of insulin with packing slips stretching back three winters — and fresh thumbprints on the newest sheet. The rubber gasket has rotted loose, leaking precious cold.',[
      ['Pack the leaking gasket tight with road tar. [25 min]','tar','As you seal the cold locker, you spot six tiny footprints traced under the lid by the same parent’s hand — each winter’s trace a little longer than the last.',{minutes:25,standing:{clinic:5},xp:14}],
      ['Wire in a fresh energy cell to keep the condenser running. [Lose Small Energy Cell]','power','The frost bites your fingers as the compressor hums back to life. The insulin will stay cold through another winter.',{bag:{smallCell:-1},xp:27,standing:{clinic:7}},{bag:{smallCell:1}}],
      ['Strip the cooling condenser for spare energy cells. [+2 Small Energy Cells]','strip','The cooling unit dies with a hiss. The last cold drop freezes halfway up the wire.',{bag:{smallCell:2},standing:{clinic:-7}}]])
  },
  roll({prop,table}){
    prop('bell','call-bell-standard',851,516,narrow)
    prop('desk','old-school-desk',999,569,{...low,...use('School desk','Faint carved letters appear and vanish as the oil lamp swings overhead.','choice-roll','Read')})
    prop('lamp','oil-light',1086,462,signal(.86))
    prop('seat','worn-chair',960,450,low)
    table('Children have carved their own names into the desk top — beside each, a sibling’s name and a farm, with the word “sold” fiercely scratched out. A taut string links the desk bell to a nearby bunkhouse.',[
      ['Carve the list of names free and hide it under the mat for the kids. [22 min]','hide','A small hand reaches out of the dark and takes the wooden list before you even let go. “Thank you. Now we know where to look.”',{standing:crew,xp:17,minutes:22}],
      ['Ring the school bell twice to warn the bunkhouse. [5 min]','call','Every lantern in the valley winks out at once. From the dark field, a child whispers, “Here, miss,” then another — and shows you the watchman’s blind side.',{minutes:5}],
      ['Scrape the carved farm names completely off the wood. [10 min]','erase','Later, a boy runs his fingers across the shaved bare desk top — he’s already forgotten which road they took his sister down.',{standing:{crews:-4},minutes:10}]])
  },
  switchback({prop,table}){
    prop('glass','wye-signpost',967,505,{...narrow,...use('Split sign','One wooden arrow pivots smoothly on a freshly greased bolt.','choice-switchback','Turn')})
    prop('puddle','sump',1039,577,flat)
    prop('rope','windlass',1155,445,low)
    prop('pull','handcart',839,388,{...low,...look('Hauling cart','No brake lever at all — just deep rope burns scorched into both wooden handles.')})
    table('The sign arm is secretly wired to the canyon winch. Haul a load up from the east and the arrow flips west, luring the next downhill cart onto the steep runaway drop. Four notches mark teamsters who died here.',[
      ['Bolt the sign arm straight toward the safe level crossing. [40 min]','pin','By the time the first mule takes the safe long way around, the crooked winch operator is already down at the bottom selling overpriced water instead.',{standing:{freight:5},xp:15,minutes:40}],
      ['Re-rig the winch cable as an emergency downhill brake. [Repair 35, 20 min]','brake','The first runaway load your new brake catches safely turns out to be a crate of replacement wagon brakes.',{minutes:20,standing:{freight:6},xp:27},{skills:{repair:35}}],
      ['Follow the winch cable uphill to see how the haulers avoid the drop. [14 min]','follow','You uncover the hidden goat trail the hauling crew uses to bypass the deadly switchback — handy for your next stretch of road.',{minutes:14}]])
  },
  assay({prop,local,table}){
    prop('pan','black-pot',830,666,low)
    prop('game','card-table',1080,490,low)
    table('“Even money my partner hits gold before dinner!” Coppercoat slaps a cap onto the card table while the prospector slyly rolls a shiny flake down his sleeve.',[
      ['Call out the rigged gold flake before he drops it in the pan. [Gambling 25]','salt','“What are you, the cheaters’ union?” Coppercoat grumbles and slips you five caps to keep your mouth shut.',{caps:5,xp:12},{skills:{gambling:25}}],
      ['Shout a warning to the miners working downstream.','call','Somebody downstream yells back an offer to buy the trick — and the prospector yells back his asking price.',{standing:crew}],
      ['Stake a cap on the house anyway. [-1 Cap]','lose','For one thrilling second something flashes in the pan. Turns out it’s your own bottle cap.',{caps:-1},{caps:1}]])
    local('lead','Coppercoat','Odds maker','Jacket',971,608,{appearance:'C'})
    local('pan','Whisk','Prospector','Peasant',759,559,{appearance:'D'})
  },
  borrow({prop,local,table}){
    prop('ember','oil-light',819,634,signal(.66))
    prop('sister','oil-light',1160,552,signal(.65))
    prop('old','oil-light',1260,536,signal(.36))
    table('“One lantern means send the water cart. Two means send the midwife. Three means they send a supervisor just to count our lanterns.” Wren presses both hands tight against her belly — she’s going into labor.',[
      ['Haul the second lantern up the ridge to signal the midwife. [35 min]','midwife','The water cart arrives anyway — its driver ends up holding your hand while his wife delivers the baby.',{minutes:35,xp:22,standing:{families:4}}],
      ['Deliver the baby right here yourself. [Doctor 26, 20 min]','birth','“I’ve done this before,” you tell her — and she laughs through her tears that she’s faking calm too. Together you coax the newborn girl into her first cry.',{minutes:20,xp:32,standing:crew},{skills:{doctor:26}}],
      ['Light all three lanterns to bring the fastest rider out here. [12 min]','reckon','The supervisor rides up to count the lanterns, takes one look at Wren, and immediately gallops back for warm blankets.',{minutes:12,standing:{families:1}}]])
    local('lead','Wren','Night irrigator','Skirt',1001,596)
  },
  wheelchair({prop,local,table}){
    prop('skid','field-bed',1039,504,low)
    prop('bike','sunk-wheel',1229,498,low)
    prop('offcut','car-door',822,567,flat)
    table('“The doc told me to keep his broken foot higher than his heart — nobody mentioned how high.” The brakeman groans from the door-stretcher. “Quite high enough, thanks.”',[
      ['Rig carrying straps with my rope so they can haul him level. [Lose Rope]','lift','With proper shoulder slings, they lift him without tipping him off the door. Spoke gives you his spare healing powder.',{bag:{rope:-1,healingPowder:1},xp:12},{bag:{rope:1}}],
      ['Grab the other end of the stretcher and help carry him to the pass. [55 min]','lifted','You sweat all the way to the pass before the medic informs you they’ve been elevating the wrong foot.',{minutes:55,standing:{freight:4},xp:16}],
      ['Straighten and splint the bent wheel fork. [Repair 28]','repair','The wheel rolls smooth at last — for the first time since the wreck, the patient is outrunning his own stretcher crew. Spoke pays you three caps.',{minutes:7,caps:3,xp:14},{skills:{repair:28}}]])
    local('lead','Spoke','Medicine runner','Vest',920,638)
    local('heel','Pike','Lame brakeman','Jacket',1133,593,{hp:7,appearance:'B'})
  },
  starter({prop,local,table}){
    prop('oven','pot-stove',775,442,{...low,...light(.7)})
    prop('board','plank-table',1027,493,low)
    prop('bag','sacks',1117,512,low)
    table('“My sourdough mother’s eighty years old — she needs fresh sugar soon or the yeast dies.” A thick bubble swells and pops inside the jar. “Hear that? She agrees.”',[
      ['Drop a piece of mutated fruit into his sourdough jar. [Lose Mutated Fruit]','feed','The starter perks right up, and the grateful baker trades you a hot iguana-on-a-stick for lunch.',{bag:{mutatedFruit:-1,iguanaOnAStick:1},xp:10},{bag:{mutatedFruit:1}}],
      ['Help him split the starter so half goes back to Modoc’s farms. [30 min]','split','Half an hour later, Rusk is holding two bubbling jars and trying to figure out which “mother” to introduce first.',{minutes:30,standing:{modoc:4}}],
      ['Sniff the jar and buy a bottle of his side brew. [-2 Caps]','sniff','He corks the starter and sells you two caps’ worth of an “old family remedy” — which turns out to be remarkably strong beer.',{caps:-2,bag:{beer:1}},{caps:2}]])
    local('lead','Rusk','Travelling baker','Peasant',940,588,{appearance:'D',shop:{caps:9,barter:26,bag:{mutatedFruit:2,meatJerky:1}}})
  },
  dye({prop,local,table}){
    prop('line','shirt-pole',896,422,narrow)
    prop('drain','shallow-chemical-leak',1022,673,flat)
    prop('vat','drum',1289,448,low)
    table('“Thirty blue uniform coats due by six in the morning — and Vault City only inspects the shade of blue.” Indigo’s stained fingernails are already coming loose from the toxic runoff.',[
      ['Pay four caps for a clean rinse so she stops handling the runoff. [-4 Caps]','clean','The coats rinse out pale white. The foreman docks her a day’s pay, but her hands will heal.',{caps:-4,xp:19,standing:{gecko:4}},{caps:4}],
      ['Show her the corrosive warning stenciled under the vat. [Science 32]','strip','Appalled, she refuses to make coats out of it — instead she cuts the bright cloth into hazard flags and sells them by the yard to the same inspector.',{xp:23,standing:crew},{skills:{science:32}}],
      ['Help scrub the hazard stamps off the cloth for a five-cap cut. [-3 HP, +5 Caps]','cut','A newlywed couple will wear those poisoned coats at inspection tomorrow, and the caustic dye burns the skin clean off your thumbs.',{harm:3,caps:5,standing:{gecko:-4}}]])
    local('lead','Indigo','Dyer','Vest',892,557)
  },
  mute({prop,local,table}){
    prop('valve','hand-valve',904,579,narrow)
    prop('joint','sluice-tube',1080,514,{sight:true,...look('Pipe coupling','The iron steam joint glows nearly hot enough to see by.')})
    prop('light','oil-light',901,428,signal(.67))
    table('“This pipe screams whenever the line runs dry. The boss ordered us to silence the noise; the night shift wants to keep the dry-line warning.” Rosin matches the shrill hiss against a violin string.',[
      ['Cut a second vent an octave lower so the duet wakes the whole camp. [25 min]','octave','The howling two-note harmony carries straight to the superintendent’s porch — he finally orders more water pumped into the line.',{minutes:25,xp:21,standing:{gecko:4}}],
      ['Hammer the whistling seam flat and collect the boss’s fee. [+6 Caps]','quiet','You pocket six caps for quieting the pipe. Without the warning whistle, the night crew has to draw lots to babysit the dry valve.',{caps:6,standing:{crews:-5}}],
      ['Hook up the old float valve to kill flow when the line dries out. [Repair 40]','shut','The float trips shut on the very first test — turns out this steam joint has been dangerously dry all week.',{minutes:9,xp:27,standing:crew},{skills:{repair:40}}]])
    local('lead','Rosin','Pipe fitter','LongHairJacket',783,606)
  },
  kin({prop,local,table}){
    prop('box','covered-casket',944,595,low)
    prop('toll','wooden-stool',819,446,low)
    table('“We were hired to weep for a full hour, but there’s only half an hour’s pay in the envelope. You happen to know anything sad about the poor fellow in the box?”',[
      ['Make up a story about a stranger who held a door for you once. [30 min]','door','“Oh, that sounds just like him!” One of the hired mourners catches the hiccups, and both end up crying the extra half-hour for free.',{minutes:30,xp:14}],
      ['Chip in two caps to cover the missing half hour of mourning. [-2 Caps]','extra','“Bless you — two caps takes us all the way to the sobbing speech about the pear tree.”',{caps:-2,standing:{families:4}},{caps:2}],
      ['Tell them you’ll sit with the coffin so they can take a break. [14 min, +3 HP]','relief','Their relief is completely genuine — and the quiet rest by the roadside does your own nerves good.',{minutes:14,heal:3}]])
    local('lead','Veil','Professional widow','Skirt',811,647)
    local('late','Sable','Professional brother','Jacket',1133,566,{appearance:'B'})
  },
  molt({prop,foe}){
    prop('pack','iron-straps',979,548,stock('Shell trader’s box','The metal latch rattles loose, the lid barely clearing the canyon ledge. A vial of antivenom survived inside.',{bag:{antidote:1}}))
    prop('pile','pale-split-stone',1072,402,low)
    prop('blind','crow-rock',1372,521,{sight:true,scale:1.2,foot:[65,26]})
    foe('lead','Newly moulted scorpion','Radscorpion',1175,523,{hp:20,xp:25,scale:.86,reach:4})
  },
  mill({prop,foe}){
    prop('bait','sacks',935,641,low)
    prop('bench','handcart',1040,482,low)
    prop('catch','toolchest',1011,592,stock('Thresher’s purse','Four caps and a kid’s drawing of a giant rat — the farmer paid a bounty by the tooth.',{caps:4},{trap:{damage:4,level:24,hint:'A thin tripwire runs straight into the biggest rat trap.'}}))
    foe('big','Mill rat','Rat',884,558,{hp:10,xp:10,reach:4,scale:.84})
    foe('small','Weaned rat','Rat',1214,623,{hp:7,xp:6,reach:4,scale:.69})
  },
  cradle({prop,local,table}){
    prop('jack','windlass',819,606,low)
    prop('wheel','sunk-wheel',957,584,low)
    prop('couch','bedroll',1104,617,flat)
    table('“Cut that cargo rope and sure, she’ll live to buy another pair — but I’ll be out some prime leather.” The scavenger’s hand rests right on his holster.',[
      ['Tell him what the freight teamsters do to scavengers like him. [Speech 35]','bluff','Stitch suddenly remembers urgent business in the next valley and leaves his wagon jack behind so you can free Salt.',{xp:18,standing:{freight:4}},{skills:{speech:35}}],
      ['Pay six caps for her boots and hand them right back to her. [-6 Caps]','give','Grateful to be free, Salt pulls on her left boot and half-jokes about offering to split the other one with you.',{caps:-6,xp:24,standing:crew},{caps:6}],
      ['“I bid one broken nose.” Draw your weapon. [Fight]','fight','',{alarm:'salvors'},null,'fight']])
    local('lead','Stitch','Claim jumper','Leather',1084,512,{faction:'salvors',...weapon('pistol',1,18),hp:24,xp:25})
    local('runner','Salt','Freighter','Vest',1041,680,{ai:'flee',hp:9})
  },
  relay({prop,local,table}){
    prop('table','painted-table',902,499,low)
    prop('lamp','oil-light',819,545,signal(.47))
    prop('post','yellow-board',1135,509,narrow)
    table('“Loser hauls the grain sacks all winter! He ran farther, sure, but my leg was all uphill. Give us an impartial ruling.” One runner slips you a warm Nuka-Cola.',[
      ['Declare it a dead tie — and take a turn hauling sacks yourself. [65 min, +1 Soda]','tie','Turns out the tiebreaker judge gets stuck hauling the sacks. You slog through one brutal lap until both runners finally stop laughing.',{minutes:65,bag:{soda:1},xp:20}],
      ['Tell them whoever gets back on his feet first wins the race.','feet','Both runners explode off the gravel and are halfway to the county line before you even start counting.',{standing:{freight:2},xp:11}],
      ['Calculate the uphill calories so they split the winter load fairly. [Science 38]','measure','Your math convinces them to divide the winter hauling evenly — neither runner will blow out his back this season.',{minutes:16,xp:19},{skills:{science:38}}]])
    local('lead','Sprint','East runner','Peasant',842,633,{appearance:'A'})
    local('west','Cinder','West runner','Jacket',1202,612,{appearance:'B'})
  },
  blind({prop,local,table}){
    prop('glass','radio-u',924,493,low)
    prop('chair','lounge-chair',1086,538,low)
    prop('lamp','oil-light',1051,581,signal(.49))
    table('“I count freight wheels by ear — only excuse that gets my wife to come sit out here with me at sunset. Don’t blow my cover.” Behind him, his wife quietly shifts a lantern along the wall.',[
      ['Play along and listen for the last evening caravan with him. [45 min]','count','He names every passing wagon by the squeak of its axles — and guesses your own stride on the second try. He tips you off to a quiet patrol gap.',{minutes:45,xp:14,set:{watcher:true}}],
      ['Offer to change his “eye bandages.” [First Aid 33]','dress','You lift the gauze — his eyes are completely fine. “Aw hell,” Glass sighs. “Now she’ll make me go back to real work.”',{minutes:10,xp:18},{skills:{firstAid:33}}]])
    local('lead','Glass','Toll listener','Peasant',998,619,{appearance:'D'})
    local('west','Pitch','Lamplighter','Vest',1267,506)
  }
}
function shoulder(b,def){
  const [proto,x,y,label,line]=walks.find(a=>a[0]===def.id)[7]
  b.put('trace',proto,x,y,{...flat,...look(label,line)})
}
export function crossings(root,reg){
  for(const [id,title,land,surfaces,kinds,period,hint,,danger=false,weight=8] of walks){
    const def={id,title,land,kinds:kinds.split(' '),weight,period,cross:surfaces.split(' '),hint,danger,seed:227401,map:'trail-'+id}
    const b=lay(root,reg,def,shoulder)
    prepareStory(root,b,def,actions[id])
    b.m.spawn=b.xy(285,769)
    b.m.trailEnds=[b.m.spawn,b.xy(1760,421)]
    root.encounters.push(def)
  }
}
