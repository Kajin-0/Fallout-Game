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
    'A prospector is panning a dribble of water. A man in a clean coat sets the odds on the result.',
    ['stones',687,704,'Gilt chips','Tin underneath. Even the water has a house percentage.']],
  ['borrow','The borrowed moon','desert','sage salt',east,'night',
    'Two lamps follow a woman through the brush. She holds a third one behind her back.',
    ['shavings',1185,727,'Lamp wick','Strips of cotton cut from the cuffs of a work shirt.']],
  ['wheelchair','Prescription for spokes','service','sage wash',common,'',
    'A courier and his patient stand over a stretcher made from a door. It has acquired one wheel.',
    ['sunk-wheel',1467,374,'Worn hub','The axle nut is gone. In its place someone tied a tourniquet.']],
  ['starter','Mother ought to eat','homestead','farm sage',common,'sun',
    'A baker is cooling a jar in a watering trough. He keeps talking to it.',
    ['green-reeds',522,772,'Malted barley','It smells a little like beer. Most of the heads have been stripped.']],
  ['dye','Fast colours','runoff','wash salt',east,'',
    'Bolt after bolt of blue cloth dries over a poisonous spill. They are the colour of a clean sky.',
    ['shavings',1225,406,'Blue curls','The washers peel the dye off their hands in long strips.']],
  ['mute','The silent joint','works','scree salt sage',common,'night',
    'A team of fitters is trying to silence the whistle of a cracked pipe. One has brought a violin.',
    ['engine-room-cables',789,390,'Scrap bow','Drawn across the pipe, this makes the same high note as the leak.']],
  ['kin','Paid mourners','graves','pine farm',range,'sun',
    'Two people in Sunday clothes are arguing about who gets to cry first.',
    ['dry-plant',758,444,'Bent wreath','A different ribbon has been tied over the old dedication. Twice.']],
  ['molt','Soft shell','canyon','scree wash',common,'',
    'A cast-off shell lies on the path, split down the middle. Something is clicking under the ledge.',
    ['discarded-skull',1398,609,'Picked bones','Nothing here was large enough to shed that shell.'],true],
  ['mill','Shape of a thief','field','farm',range,'',
    'A farmer has nailed all his traps to a post. They snap shut one after the other.',
    ['crop-ears',1197,890,'Loose grain','Kernels lead away from the traps. Two lines of them.'],true],
  ['cradle','Ballast','wreck','sage pine',common,'',
    'A freighter is pinned under a wheel. Across the road, someone is bidding for her boots.',
    ['tyre',796,888,'Cut casing','Cut from within. The rope holding the load together has come apart.'],true],
  ['relay','Our finest hour','blacktop','farm sage wash',common,'sun',
    'In the middle of a relay race, both runners have stopped. They ask for a referee.',
    ['mat',635,358,'Finish tape','The race course has been extended. The old finish line lies under the mat.']],
  ['blind','A fine view','pass','pine scree',range,'night',
    'An old range finder is trained on the road. Its attendant has a bandage over each eye.',
    ['stones',1073,883,'Empty cairn','Two hollows in the dirt. Binoculars used to sit here.']],
  ['ice','Keep upright','wreck','salt wash sage',common,'',
    'The wreck is cold to the touch. Now and then a drop of water falls upwards under the chassis.',
    ['shavings',1293,743,'Foil tags','Small squares of lead foil. Each bears the print of a different thumb.'],false,1],
  ['roll','Here, miss','field','farm pine',range,'night',
    'An empty desk. Every time the light swings a little bell rings in the field.',
    ['mat',1134,695,'Plaited mat','The reeds have been worn through by two rows of bare feet.'],false,1],
  ['switchback','One good turn','canyon','pine scree sage',common,'sun',
    'The arrow on a switchback points west. The sun slips behind a cloud. When it comes out the arrow points east.',
    ['old-cast-bootprint',729,584,'Skid marks','One set of tracks going up. Four sets of heels dug in on the way down.'],false,1]
]
const crew={crews:4}
const actions={
  ice({prop,table}){
    prop('box','old-icebox',974,559,{...low,...light(.24,142),...use('Cold locker','A wire takes the drip back up to the condenser.','choice-ice','Unseal')})
    prop('carrier','plastic-trolley-chair',1169,475,low)
    prop('pad','steri-bin',883,454,{...low,...look('Transfer bin','A spoon strapped to the lid has stayed frosty.')})
    table('Six doses of insulin. The packing slips go back three winters. Fresh thumbprints on the last one. The gasket has come loose.',[
      ['Pack the seam with tar. 25 min.','tar','On the underside of the lid the same hand has traced six little feet, each longer than the last.',{minutes:25,standing:{clinic:5},xp:14}],
      ['Swap in a power cell.','power','The spoon sticks to your fingers. The cold ought to last another winter.',{bag:{smallCell:-1},xp:27,standing:{clinic:7}},{bag:{smallCell:1}}],
      ['Pull the condenser for parts.','strip','The last drop makes it halfway up.',{bag:{smallCell:2},standing:{clinic:-7}}]])
  },
  roll({prop,table}){
    prop('bell','call-bell-standard',851,516,narrow)
    prop('desk','old-school-desk',999,569,{...low,...use('School desk','Faint writing comes and goes as the lamp swings.','choice-roll','Read')})
    prop('lamp','oil-light',1086,462,signal(.86))
    prop('seat','worn-chair',960,450,low)
    table('Children have cut their own names in the wood. Next to each, a second name and a farm. Someone has scratched away the word “sold”. A taut string leads from the bell to a bunkhouse.',[
      ['Cut out the list and tuck it under the mat.','hide','A small hand takes the carving before you can let go. “We know where to look now.”',{standing:crew,xp:17,minutes:22}],
      ['Ring the bell twice.','call','Every light in the valley goes out. Someone whispers, “Here, miss.” Then another.',{minutes:5}],
      ['Plane away the farm names.','erase','A boy runs his fingers over the bare wood. He has forgotten which way his sister went.',{standing:{crews:-4},minutes:10}]])
  },
  switchback({prop,table}){
    prop('glass','wye-signpost',967,505,{...narrow,...use('Split sign','One arm swings on a greasy bolt.','choice-switchback','Turn')})
    prop('puddle','sump',1039,577,flat)
    prop('rope','windlass',1155,445,low)
    prop('pull','handcart',839,388,{...low,...look('Hauling cart','No brake. There are rope burns on both handles.')})
    table('The sign is wired to the winch. Pull a load up from the east and the arrow turns west, sending the next cart down for free. Four men have died on the descent. Their heights are marked on the pole.',[
      ['Pin it at the level crossing. 40 min.','pin','By the time the first mule takes the long way round, the winch man is down there selling water.',{standing:{freight:5},xp:15,minutes:40}],
      ['Rig the winch as a brake.','brake','The first load down is a box of spare brakes.',{minutes:20,standing:{freight:6},xp:27},{skills:{repair:35}}],
      ['Follow the cable uphill.','follow','You find the foot trail the hauling crew use to get home alive.',{minutes:14}]])
  },
  assay({prop,local,table}){
    prop('pan','black-pot',830,666,low)
    prop('game','card-table',1080,490,low)
    table('“Even money I find gold before dinner.” The gentleman lays a cap on the cloth. His partner rolls something shiny up his sleeve.',[
      ['Name the trick before he draws.','salt','“What are you, our union?” He buys your silence with half his stake.',{caps:5,xp:12},{skills:{gambling:25}}],
      ['Shout a warning downstream.','call','Someone downstream shouts a price for the trick. The prospector shouts one back.',{standing:crew}],
      ['Stake a cap on the house.','lose','For a moment there is a flash in the pan. It turns out to be your cap.',{caps:-1},{caps:1}]])
    local('lead','Coppercoat','Odds maker','Jacket',971,608,{appearance:'C'})
    local('pan','Whisk','Prospector','Peasant',759,559,{appearance:'D'})
  },
  borrow({prop,local,table}){
    prop('ember','oil-light',819,634,signal(.66))
    prop('sister','oil-light',1160,552,signal(.65))
    prop('old','oil-light',1260,536,signal(.36))
    table('“One lamp means send the water cart. Two means send the midwife. For three they’ll send a man to count the lamps.” She has one hand pressed hard against her belly.',[
      ['Carry the second one up the slope. 35 min.','midwife','The cart comes anyway. Its driver holds your hand while his wife does the work.',{minutes:35,xp:22,standing:{families:4}}],
      ['I’ve done this before. Stay still. 20 min.','birth','She tells you she was lying too. It takes you both to get the little girl breathing.',{minutes:20,xp:32,standing:crew},{skills:{doctor:26}}],
      ['Use all three.','reckon','He counts the lamps. Then he counts the people and rides for blankets.',{minutes:12,standing:{families:1}}]])
    local('lead','Wren','Night irrigator','Skirt',1001,596)
  },
  wheelchair({prop,local,table}){
    prop('skid','field-bed',1039,504,low)
    prop('bike','sunk-wheel',1229,498,low)
    prop('offcut','car-door',822,567,flat)
    table('“I was told to keep his foot higher than his heart. Nobody said how far.” The patient raises a hand. “Quite far enough.”',[
      ['Use my rope to make carrying straps.','lift','They can lift him without rolling him off the door. You get the spare dressings.',{bag:{rope:-1,healingPowder:1},xp:12},{bag:{rope:1}}],
      ['Take the other handle. 55 min.','lifted','At the pass they tell you it was the other foot.',{minutes:55,standing:{freight:4},xp:16}],
      ['Splint the bent fork.','repair','For the first time since the accident he’s going faster than they are.',{minutes:7,caps:3,xp:14},{skills:{repair:28}}]])
    local('lead','Spoke','Medicine runner','Vest',920,638)
    local('heel','Pike','Lame brakeman','Jacket',1133,593,{hp:7,appearance:'B'})
  },
  starter({prop,local,table}){
    prop('oven','pot-stove',775,442,{...low,...light(.7)})
    prop('board','plank-table',1027,493,low)
    prop('bag','sacks',1117,512,low)
    table('“My mother’s eighty years old. She needs a little sugar or she’ll die.” A bubble swells inside the jar and breaks. “There. She agrees.”',[
      ['Feed the starter a piece of fruit.','feed','The baker pays you in lunch. The mother settles down.',{bag:{mutatedFruit:-1,iguanaOnAStick:1},xp:10},{bag:{mutatedFruit:1}}],
      ['Split the starter. Send half back to the farms.','split','Half an hour later, the baker has two mothers and no idea which one to introduce first.',{minutes:30,standing:{modoc:4}}],
      ['Smell it first.','sniff','He stoppers the jar and sells you an old family remedy. It is older than he thinks.',{caps:-2,bag:{beer:1}},{caps:2}]])
    local('lead','Rusk','Travelling baker','Peasant',940,588,{appearance:'D',shop:{caps:9,barter:26,bag:{mutatedFruit:2,meatJerky:1}}})
  },
  dye({prop,local,table}){
    prop('line','shirt-pole',896,422,narrow)
    prop('drain','shallow-chemical-leak',1022,673,flat)
    prop('vat','drum',1289,448,low)
    table('“Thirty blue coats by morning. Inspection’s at six. They only inspect the colour.” Her fingernails are falling out.',[
      ['Pay for a clean rinse. $4.','clean','The coats come out nearly white. They give her the day off without pay.',{caps:-4,xp:19,standing:{gecko:4}},{caps:4}],
      ['Show her the warning under the vat.','strip','She cuts the cloth into flags and sells it to the same inspector by the yard.',{xp:23,standing:crew},{skills:{science:32}}],
      ['Scrub the stamps off for a cut.','cut','A married couple will wear these on inspection day. The skin comes off your thumbs.',{harm:3,caps:5,standing:{gecko:-4}}]])
    local('lead','Indigo','Dyer','Vest',892,557)
  },
  mute({prop,local,table}){
    prop('valve','hand-valve',904,579,narrow)
    prop('joint','sluice-tube',1080,514,{sight:true,...look('Pipe coupling','The joint is almost hot enough to see by.')})
    prop('light','oil-light',901,428,signal(.67))
    table('“She whistles when she runs dry. Boss wants us to stop the noise. Shift wants us to keep the warning.” A fiddler measures the note against a string.',[
      ['Cut a second hole an octave lower.','octave','The duet carries all the way to the superintendent’s house. He orders more water.',{minutes:25,xp:21,standing:{gecko:4}}],
      ['Bend the tongue flat. Take the fee.','quiet','You get your money. The crew draws lots for the dry watch.',{caps:6,standing:{crews:-5}}],
      ['Set the old float to kill the flow.','shut','It shuts off on the first test. The joint has been dry all week.',{minutes:9,xp:27,standing:crew},{skills:{repair:40}}]])
    local('lead','Rosin','Pipe fitter','LongHairJacket',783,606)
  },
  kin({prop,local,table}){
    prop('box','covered-casket',944,595,low)
    prop('toll','wooden-stool',819,446,low)
    table('“We were hired to weep for an hour. There’s only half an hour of incidentals in the envelope. Know anything about him?”',[
      ['Tell them about a stranger who held a door for you once.','door','“Him. Yes. Sounds just like him.” One of them gets the hiccups and they both go on crying for free.',{minutes:30,xp:14}],
      ['Buy the missing half hour. $2.','extra','“Thank you. That takes us clear to the bit about the pear tree.”',{caps:-2,standing:{families:4}},{caps:2}],
      ['I’m here to relieve you.','relief','Their relief is genuine. So is the silence that follows.',{minutes:14,heal:3}]])
    local('lead','Veil','Professional widow','Skirt',811,647)
    local('late','Sable','Professional brother','Jacket',1133,566,{appearance:'B'})
  },
  molt({prop,foe}){
    prop('pack','iron-straps',979,548,stock('Shell trader’s box','The catch rattles. The lid barely clears the lip of the ledge.',{bag:{antidote:1}}))
    prop('pile','pale-split-stone',1072,402,low)
    prop('blind','crow-rock',1372,521,{sight:true,scale:1.2,foot:[65,26]})
    foe('lead','Newly moulted scorpion','Radscorpion',1175,523,{hp:20,xp:25,scale:.86,reach:4})
  },
  mill({prop,foe}){
    prop('bait','sacks',935,641,low)
    prop('bench','handcart',1040,482,low)
    prop('catch','toolchest',1011,592,stock('Thresher’s purse','A child’s drawing of a rat. The artist was paid by the tooth.',{caps:4},{trap:{damage:4,level:24,hint:'A thread runs into the rat trap.'}}))
    foe('big','Mill rat','Rat',884,558,{hp:10,xp:10,reach:4,scale:.84})
    foe('small','Weaned rat','Rat',1214,623,{hp:7,xp:6,reach:4,scale:.69})
  },
  cradle({prop,local,table}){
    prop('jack','windlass',819,606,low)
    prop('wheel','sunk-wheel',957,584,low)
    prop('couch','bedroll',1104,617,flat)
    table('“You cut that rope, she’ll live to buy another pair. But I’ll be out good leather.” The bidder’s hand is on his gun.',[
      ['Tell him what the teamsters do to a man like him.','bluff','He remembers an appointment in the next valley and leaves the jack.',{xp:18,standing:{freight:4}},{skills:{speech:35}}],
      ['Buy the boots. Give them back. $6.','give','She pulls on the left one and offers to split the other with you.',{caps:-6,xp:24,standing:crew},{caps:6}],
      ['I bid one broken nose.','fight','',{alarm:'salvors'},null,'fight']])
    local('lead','Stitch','Claim jumper','Leather',1084,512,{faction:'salvors',...weapon('pistol',1,18),hp:24,xp:25})
    local('runner','Salt','Freighter','Vest',1041,680,{ai:'flee',hp:9})
  },
  relay({prop,local,table}){
    prop('table','painted-table',902,499,low)
    prop('lamp','oil-light',819,545,signal(.47))
    prop('post','yellow-board',1135,509,narrow)
    table('“Loser carries the sacks all winter. He ran farther but I ran uphill. We’d like an impartial ruling.” One runner hands you a soda.',[
      ['Award them both first place.','tie','The judge gets the sacks. You put in one very long heat until they stop laughing.',{minutes:65,bag:{soda:1},xp:20}],
      ['Let the first to his feet decide.','feet','They are halfway to the county line before you remember to start counting.',{standing:{freight:2},xp:11}],
      ['Measure the course in calories.','measure','They split the work three ways. Neither one of them will get sick this winter.',{minutes:16,xp:19},{skills:{science:38}}]])
    local('lead','Sprint','East runner','Peasant',842,633,{appearance:'A'})
    local('west','Cinder','West runner','Jacket',1202,612,{appearance:'B'})
  },
  blind({prop,local,table}){
    prop('glass','radio-u',924,493,low)
    prop('chair','lounge-chair',1086,538,low)
    prop('lamp','oil-light',1051,581,signal(.49))
    table('“I count wheels by ear. Only way I can make the missus come out here at sunset. Don’t spoil it.” His wife is quietly moving a light along the parapet.',[
      ['Sit with him for the last freight. 45 min.','count','Every axle has a name. He gets yours right on the second try.',{minutes:45,xp:14,set:{watcher:true}}],
      ['Offer to change the dressings.','dress','There’s nothing wrong with his eyes. “Now she’ll make me go back to work.”',{minutes:10,xp:18},{skills:{firstAid:33}}]])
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
