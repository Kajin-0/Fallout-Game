// A generation takes its toll on little things before it takes the roof.
// These cards belong to the cross-country watch only. A paid leg and its
// reserved encounters still use the original manifest.
import {lay} from './wilds.mjs'
import {prepareStory} from './trail-stories.mjs'
import {flat,low,narrow,look,use,light} from './author.mjs'
import {forkChoice} from './outlying.mjs'

const route='ruts range ridge highway pipeline flats alkali coast'
const west='pine farm sage',east='salt sage wash',rock='pine scree wash'
const dry='farm sage wash',iron='sage salt scree'
const scenes=[
  ['tongs','Late edition','blacktop',east,'sun',
    'A glare of sunlight sweeps across a wrecked car’s windshield. Thin black smoke curls out of the dashboard.',
    ['torn-backed-stool',881,433,'Newsstand','Wads of old newspaper stuffed under one short stool leg. A pre-war moon landing fills the front page.'],
    ['car-door',936,564,'Open','A hot car door','A tilted shaving mirror is focusing sunlight onto the last pre-war Sunday paper, burning one column at a time. The fire will reach a leaking gas can before it hits the comics.'],
    [['sunk-car',931,470,{...low,foot:[109,49]}],['burnt-patch',965,603],['spent-fuel',1053,604,low],['sunk-wheel',1035,532,low]],
    [['shut','Kick the mirror off the dash before the gas catches.','The mirror slices a strip off your boot, but you save the car and the last comic strip. Turns out the dog was right all along.',{xp:8,minutes:3}],
     ['wait','Get clear and wait for the gas can to blow.','A sharp orange flash shakes the wreck, and charred strips of Sunday funnies rain down across the highway.',{minutes:13}]]],
  ['brace','Service stripe','service',iron,'',
    'A fuel pump slams against the cracked pavement in steady, rhythmic jolts. Its torn nozzle lies yards away.',
    ['hose',1192,720,'Pressure line','A glistening trail of spilled gas marks the safe edge of the cracked asphalt.'],
    ['iron-spout',926,625,'Inspect','Leaking tap','A pressurized fuel tank is thrashing loose, its shutoff handle tangled in a mechanic’s work shirt. The rusted gallon meter just ticked past one million.'],
    [['shirt-pole',792,580,narrow],['rust-splash',862,623],['jack',1043,639,low]],
    [['clamp','Pinch the bucking fuel hose under the car jack. [-1 HP]','High-pressure gas sprays straight into your eyes, but the hose pinches shut and the pump goes quiet.',{harm:1,minutes:4}],
     ['close','Trace the return pipe and shut the bypass valve. [Repair 29]','The pressure drops and the mechanic’s shirt comes free — three caps roll out of its breast pocket.',{minutes:9,caps:3,xp:16},{skills:{repair:29}}]]],
  ['hound','The right scent','graves',west,'night',
    'A dim oil lantern hangs over a roadside graveyard. Something has been digging around the wrong end of a grave.',
    ['discarded-skull',1100,432,'Dog skull','A weathered dog skull — an old brass collar has kept the jawbone intact, though the buckle is worn thin.'],
    ['wooden-stool',819,597,'Search','Undertaker’s stool','Beside the stool sit two handfuls of bones and a tiny pine box. Tucked underneath is a faded photo of an old man with a hound curled across his lap.'],
    [['oil-light',879,637,{...low,...light(.72)}],['empty-box',975,570,low],['rough-cross',1065,551,narrow]],
    [['together','Widen the grave to bury the old man and his dog together. [45 min]','The hound’s bones fit right beside its master’s leg, just like in the photograph.',{minutes:45,xp:11}],
     ['bones','Check the brass collar tag for a reward address.','IF FOUND RETURN TO OWNER. The grave address stamped beneath it is one row over.',{minutes:7}]]],
  ['rangefire','A strip of black','field',dry,'sun',
    'A grass fire is creeping across the dry ridge toward a farm field. A stack of half-filled flour sacks sits beside an irrigation ditch.',
    ['shirt-pole',1293,560,'Fire watch','A fireman’s helmet would have been safer; whoever kept watch here settled for a wet shirt tied to a stick.'],
    ['sacks',934,571,'Drag','A line of sacks','The sacks are half full of packed earth — enough to smother the grass fire if you haul them across to the other side of the ditch.'],
    [['camp-coals',816,483,{...flat,...light(.5)}],['burnt-patch',852,522],['sacks',1080,539,low],['handcart',1193,445,low]],
    [['haul','Drag the heavy dirt sacks across the ditch one by one. [54 min]','By the time the last sack drops, your blistered hands can barely uncurl — but the grass on the farm side stays green.',{xp:11,minutes:54,standing:{modoc:2}}],
     ['cut','Widen the ditch where the wind is pushing the flames. [Outdoorsman 28]','The flames try to jump your firebreak twice and die both times right where you dug it wide.',{minutes:12,xp:17,standing:{modoc:2}},{skills:{outdoorsman:28}}],
     ['back','Forget the wheat and haul the farm cart out of the fire’s path.','The wind takes the wheat field, but the saved cart will haul freight through another winter.',{minutes:5,standing:{freight:1}}]]],
  ['wrack','Fresh paint','creek','pine farm wash','',
    'Whitewashed guide stones mark the wagon ford across the creek — except the last three stones are completely underwater.',
    ['bottles',819,728,'White paint','Freshly uncorked bottles of white paint, with a damp rag used to scrub off the labels.'],
    ['gauge-post',1020,546,'Examine','Fording staff','The depth-gauge post has been shoved down in its socket so waist-high floodwater reads “knee deep.” Conveniently, the local ferryman nailed his toll rates to the back.'],
    [['pale-split-stone',923,589,low],['pale-split-stone',1048,634,low],['handcart',1421,533,low]],
    [['ford','Pull the rigged depth post up and reset it honestly in the shallows. [17 min]','Now it honestly reads chest-deep. No wonder that crooked ferryman was having such a profitable year.',{minutes:17,xp:9,standing:{freight:2}}],
     ['rates','Pry off the ferryman’s rate board and pocket the nails.','Underneath sits a third, cleaner rate card — this one charging a special discount for widows.',{minutes:3,caps:1}]]],
  ['smoke','The blue seam','canyon',rock,'',
    'Noxious green vapor seeps from a cracked coal seam in the canyon wall. A chain of tiny miner’s birdcages leads straight into the fumes.',
    ['shavings',684,736,'Bird seed','Spilled gray birdseed hulls stick to the mud on your boots.'],
    ['mineral-flue-mouth',1114,558,'Check','Foul air','A miner’s air pipe vents foul gas straight out of a bad seam. One tiny canary cage is still rocking inside the plume, its latch on the far side.'],
    [['coal-spall',1004,505,low],['empty-box',894,589,low],['empty-box',772,639,low],['vent-stack',1237,478,narrow]],
    [['rush','Hold your breath, dash into the fumes, and pop the cage open. [-2 HP]','A bright yellow streak shoots past your face into clean air. You cough all the way back to the trail.',{harm:2,xp:13,minutes:2}],
     ['wind','Wait out the fumes until the canyon wind shifts. [57 min]','By the time the wind clears the green haze, only a single yellow feather remains on the cage floor.',{minutes:57}],
     ['rod','Hook the cage latch from upwind with a length of pipe. [Traps 29]','The latch clicks free. The little canary clears the ridge — and a hovering buzzard swoops too late.',{minutes:11,xp:15},{skills:{traps:29}}]]],
  ['chill','A hard frost','homestead',west,'night',
    'A ring of iron smudge pots burns around a homestead’s vegetable garden to fight the freezing night air. One pot has gone cold.',
    ['crop-ears',1282,786,'Pale leaves','Tiny fans of frost are already creeping across the undersides of the young leaves.'],
    ['black-pot',1033,623,'Tend','Smudge pot','Tender green buds hang directly above the dead smudge pot’s cold ashes. A bundle of dry kindling sits stashed under a bedroll nearby.'],
    [['bedroll',815,515],['split-wood',769,501,low],['green-bush',1098,573,low],['camp-coals',1179,479,{...flat,...light(.6)}]],
    [['pot','Relight the smudge pot and tend the fire until the next watch. [88 min]','You feed the embers through the worst of the night. By dawn, the frost line stops two fingers short of the buds.',{minutes:88,standing:{families:1},xp:12}],
     ['roll','Drape the bedroll over the fragile plants to shield them from frost.','Someone inside the farmhouse bangs a tin pan on the windowsill — hard to tell if they’re thanking you or yelling about their blanket.',{minutes:6}]]],
  ['fanbelt','Cool change','works',iron,'sun',
    'An industrial exhaust fan hums in an open mill doorway, blowing a deceptively cool breeze outside.',
    ['shavings',738,563,'Fine chaff','Every pile of metal shavings on the floor points straight toward the spinning fan.'],
    ['clad-extractor',985,514,'Inspect','Dust extractor','The dust extractor is wired backward, sucking grit inside instead of venting it. Jammed in the belt are a leather work glove and two halves of a cheap watch — its second hand still ticking.'],
    [['reel',839,604,low],['halfshaft',1088,689,low],['engine-room-cables',1157,417]],
    [['stop','Throw the emergency cutout switch to stop the fan.','Someone on the far side of the wall bangs twice in relief as the blinding dust storm settles.',{minutes:3,standing:{crews:1}}],
     ['belt','Use the drive shaft to pry the jammed belt loose safely. [Repair 32]','The leather glove pops free — stuffed inside the fingers are seven prime steel ball bearings worth five caps.',{xp:12,caps:5,minutes:16},{skills:{repair:32}}]]],
  ['lime','One shade lighter','runoff','wash salt','sun',
    'A pool of toxic chemical runoff has crusted white around the edges. A single leather boot stands upright in the center.',
    ['salt-bush',1210,579,'Dead bush','Every scrap of bark below the white chemical tide line has been stripped bare.'],
    ['bucket-lid',912,570,'Lift','Test bucket','Inside the metal test bucket sits the matching boot — half-dissolved into gray jelly. Hundreds of small hoofprints lead straight down to the poisoned water.'],
    [['shallow-chemical-leak',981,502],['iron-spout',1140,457,low],['splayed-salt-spines',783,633]],
    [['bank','Pile rocks and dirt into a low dike to block livestock from the pool. [36 min]','Working from the dry side, you throw up a solid barrier. Before you leave, two fresh sets of tracks turn safely away at the bank.',{minutes:36,standing:{families:1}}],
     ['test','Dip a strip of copper wire into the runoff to see how hot it is.','The acid turns the wire bright glowing red and eats half of it clean off before you yank it back.',{minutes:5,xp:4}]]],
  ['flags','Crosswind','pass',rock,'night',
    'Two red signal lanterns glow in the mountain pass — one burning steady, the other whipping wildly in the gale.',
    ['blanket',943,703,'Red cloth','A red signal flag shredded to ribbons by the mountain wind, its hem weighted down with pebbles.'],
    ['red-pilot-light',1059,433,'Signal','Flag station','The steady lantern tells caravan wagons the pass is clear; the swinging lantern warns of rockslides. As you watch, a jagged boulder slams right off the signal post.'],
    [['bent-pole',1003,395,narrow],['flash-red',914,521,{...low,...light(.69)}],['cone-rock',1160,619,low]],
    [['safe','Smash the false “all clear” lantern so the caravans halt in time.','Down in the dark valley below, the long string of yellow wagon lamps grinds safely to a stop.',{minutes:1,standing:{freight:1}}],
     ['shake','Try to pry the loose overhang stones off the ledge yourself. [-1 HP, 31 min]','Half the rock shelf breaks loose in a deafening slide, grazing your leg. You catch your breath until the canyon echoes fade.',{harm:1,minutes:31,xp:8}]]],

['stormjar','Small weather','desert',east,'',
    'A cluster of rusted metal poles hums loudly in the dry desert air. Every hair on your arms stands straight up.',
    ['bottles',743,429,'Broken glass','Puddles of desert sand fused into jagged glass by lightning strikes.'],
    ['bent-mast',904,558,'Examine','Weather pole','The lightning rod is wired to a row of glass jars, finger-long sparks snapping between them — and a thin copper wire runs straight from the jars to somebody’s metal bunk.'],
    [['jars',985,603,low],['bunk',1291,548,low],['reel',1122,573,low],['shavings',833,636]],
    [['down','Knock the live copper wire off the bunk with a dry wooden stick.','A sharp crack of indoor thunder splits the air and sends a metal bedspring cartwheeling over your head.',{minutes:9,xp:7}],
     ['store','Bleed the static charge cleanly into an empty energy cell. [Science 35]','The small energy cell drinks up the charge and holds steady — and the desert sky immediately starts refilling the glass jars.',{bag:{smallCell:1},minutes:12,xp:11},{skills:{science:35}}]]],
  ['dive','Road ration','wreck',iron,'night',
    'A wrecked pre-war car blinks its headlights in frantic bursts of three, while something claws loudly inside the cab.',
    ['sacks',826,651,'Empty sacks','Empty grain sacks neatly slit open along the seams and folded flat.'],
    ['car-door',1036,549,'Reach in','Inside handle','Every time a fat little wasteland rat scrambles up the steering column, the headlights flash on — its long tail is tangled tightly around the brake pedal.'],
    [['cabriolet',1132,437,{...low,foot:[114,43]}],['drive-light',976,482,{...narrow,...light(.78)}],['ash-chair',1177,549,low],['sunk-wheel',1151,627,low]],
    [['tail','Reach in and untangle the rat’s tail without losing a finger. [-1 HP]','It nips your knuckle, scrambles over your shoulder into the brush, and a much bigger rat trots right out after it.',{minutes:2,harm:1,xp:9}],
     ['lamp','Disconnect the headlight wires and leave the cab shut.','A muffled squeak, the crunch of chewed copper — and two seconds later the headlights blink right back on.',{minutes:5}]]],
  ['pithead','Last rung','works',rock,'',
    'One set of boot prints marches straight to an open mine shaft. A faint second set crawls back out on hands and knees.',
    ['empty-satchel',1408,476,'Rescue kit','Someone stripped the emergency rescue bag clean and left behind only a bent pair of spectacles.'],
    ['stair-hole',1009,611,'Call down','Emergency shaft','A hoarse voice echoes up from the dark shaft asking how many ladder rungs you can see. You count six. “Great — those are the six I’m missing down here.”'],
    [['ladder',932,579,narrow],['stripped-tree-post',813,594,low],['lumber',1088,562,low]],
    [['line','Braid a rescue rope from the sling straps and lower it down. [42 min]','A chalk-white hand grabs the rim. The miner hauls himself out, hammers six bent rungs straight, and immediately climbs back down for his tools.',{minutes:42,xp:14,standing:{crews:1}}],
     ['lift','Brace yourself at the rim and haul his gear and him up by hand. [STR 7]','Up come a heavy wrench, a full ore sack, and a pair of iron-toed boots — the miner saves himself for last.',{minutes:6,xp:15,standing:{crews:1}},{stats:{strength:7}}],
     ['mark','Prop a warning sign by the open shaft and move on.','You leave him shouting up from the bottom while staring at the back of a board that reads HELP WANTED.',{minutes:4}]]],
  ['fly','Natural causes','graves',dry,'sun',
    'A brand-new pine coffin has tumbled off a roadside handcart, surrounded by a low, furious black cloud.',
    ['pewter-cup',674,442,'Offering','An overturned jam jar lid licked clean of every last grain of sugar.'],
    ['upright-casket',994,491,'Listen','Sealed coffin','Bees — not flies. The local undertaker is running a honey business on the side, and someone keeps slipping flower lists through the coffin seam.'],
    [['handcart',863,592,low],['green-bush',1175,599,low],['jars',978,601,low]],
    [['set','Hoist the buzzing hive-coffin back onto the handcart. [-1 HP]','You take only one sharp sting while a raisin-sized queen peers suspiciously out at you through the keyhole.',{harm:1,minutes:13,xp:7}],
     ['sweet','Smoke the bees calm and scoop out a little wild honey. [Outdoorsman 25]','Sweet and sticky, even if you have to blow a neat line of ants off every spoonful.',{minutes:27,heal:2},{skills:{outdoorsman:25}}]]],
  ['coolant','Salt lick','runoff','salt wash sage','',
    'A two-headed brahmin stands knee-deep in a green chemical runoff pool — one head trying furiously to drag the other away.',
    ['earth-line',634,565,'Drag mark','Deep hoof furrows churned into the bank where one head dug in and refused to budge.'],
    ['team-ox',1042,531,'Approach','Stray bull','The left head’s tongue is stained sickly green from drinking runoff, a torn feed bag dangling off its horns. The poor beast has paced in circles long enough to wear a trench.'],
    [['shallow-chemical-leak',964,604],['sacks',1109,569,low],['tyre',1269,671,low]],
    [['lead','Use the feed bag to lure the brahmin upwind toward clean water. [31 min]','He stumbles after the grain until both heads catch the scent of fresh creek water — then you’re the one running to keep up.',{minutes:31,standing:{freight:1}}],
     ['flush','Rinse out the poisoned head’s burned mouth first. [Doctor 20]','While you flush the chemical burns clean, the healthy head gently licks the sick one’s nose.',{minutes:17,xp:16,standing:{families:1}},{skills:{doctor:20}}]]],
  ['sheets','The clean side','field',west,'',
    'Long clotheslines of freshly washed laundry snap in the wind above a dead farm field, ripping loose with every gust.',
    ['black-pot',882,718,'Lye pot','An iron lye pot with a carved finger bone resting inside like a tiny white spoon.'],
    ['shirt-pole',1130,551,'Read','Signal shirt','A charcoal map is scrawled right across a hanging shirt: four hundred paces to the highway, sixteen to the old privy, three to where the hidden cash is buried.'],
    [['blanket',675,553],['shirt-pole',817,481,narrow],['old-marker',925,538,low]],
    [['dig','Pace three steps from the clothesline post and dig.','You unearth a tiny box holding two caps, and carefully leave the lucky button sitting back on top.',{minutes:11,caps:2}],
     ['study','Cross-check the paces from the old privy instead. [PER 6]','You strike a buried tin holding six caps — plus a tiny box inside carrying the key to the first.',{minutes:16,caps:6,xp:5},{stats:{perception:6}}],
     ['wash','Rinse the charcoal directions off the shirt and hang it to dry.','The secret treasure map trickles into the dirt as gray wash water. Whoever hid it keeps their secret.',{minutes:22}]]],
  ['velvet','One warm place','pass','pine scree','night',
    'Heat shimmers in the freezing mountain air below the parapet, melting the snow off one inviting patch of rock.',
    ['bedroll',1004,743,'A hot bed','A worn bedroll laid right by the warm rock — with a scorched brown mark where a sleeper’s shoulder rested.'],
    ['tar-vent',740,558,'Feel','Vent','A volcanic crack in the cliff breathes warm, foul-smelling air. Small mountain birds huddle in the warmth — except one lies flat on its back with its legs sticking stiffly up.'],
    [['dark-slab-end',675,451,low],['loose-ironstone',831,638,low],['black-pot',946,487,low]],
    [['nap','Catch some rest safely uphill, upwind of the bad fumes. [101 min, +2 HP]','A warm enough sleep in the cold pass, even if you wake up with a dull chemical headache.',{minutes:101,heal:2}],
     ['fence','Stack a low ring of rocks around the toxic vent to keep travelers out. [22 min]','The fissure keeps hissing poisonous warmth, but your stone ring is high enough to trip any tired traveler before they curl up beside it.',{xp:9,minutes:22}]]],
  ['smile','On the house','service',east,'',
    'A faded Nuka-Cola machine promises a free bottle to its millionth customer — and its winner light has been blinking all morning.',
    ['pewter-cup',1018,773,'Bent tin','A dented tin cup with its bottom punched clean out.'],
    ['drinks-machine',1131,551,'Read','Cold drinks','One tiny bulb glows WINNER, but the dispenser chute is jammed solid with bottle caps, and the stingy owner painted thick enamel over the refund button.'],
    [['red-chair',905,646,low],['bottles',1230,632,low],['painted-table',1391,578,low]],
    [['coin','Force the painted-over refund button.','The WINNER bulb dies with a click, and a single ice-cold bottle cap drops into the return slot.',{caps:1}],
     ['chute','Pick the jammed chute clear without resetting the counter. [Lockpick 24]','A dusty bottle rolls out so slowly you have time to read the pre-war ingredient label. You immediately regret reading the ingredients.',{bag:{soda:1},minutes:12},{skills:{lockpick:24}}]]],
  ['shells','Hot ballast','canyon',rock,'sun',
    'Dark chitin shells keep clattering down the canyon rock face, landing with a wet, crunchy thud.',
    ['discarded-skull',603,471,'Shell fragments','The small fragments are shed radscorpion skins — the big chunks still have fresh meat inside.'],
    ['sacks',996,587,'Check','Ballast sacks','A prospector packed his prized ore samples in a warm burlap sack, and something venomous inside has just hatched.'],
    [['coal-spall',1029,543,low],['tip-wagon',834,453,low],['rock',1097,613,low]],
    [['cover','Bury the writhing nest under heavy canyon stones.','The clicking stops dead — until a faint, persistent scratching begins on the other side of the rock wall.',{xp:6,minutes:7}],
     ['carry','Shake the dead prospector’s coin pouch out of the sack. [+4 Caps]','Four caps rattle onto the dirt one by one. The fifth thing that drops out has eight legs.',{caps:4,minutes:4}]],
    ['Radscorpion','Brood scorpion',1233,568,21,.82]],
  ['lining','Teeth marks','homestead','farm sage','',
    'A rusted steel feed bin rocks violently on its feet while something darts between the barn doors.',
    ['spark-coils',1237,700,'Trap spring','A heavy rat trap spring — somehow sprung from the inside.'],
    ['can-stack',1048,544,'Check','Feed tins','Giant rats have shredded the tin labels into a warm nest, leaving just one clean, sealed seed tin standing upright in the stack.'],
    [['empty-box',917,453,low],['halfshaft',931,592,low],['torn-backed-stool',1216,504,low]],
    [['feed','Seal the spilled grain inside the last intact tin for the homesteaders.','Only a handful of clean kernels rattle at the bottom — still enough to save next spring’s planting.',{minutes:4,standing:{families:1}}],
     ['spring','Reset and bolt the trap spring to the outside of the bin. [Traps 23]','You remount the heavy spring outside where the next litter can’t chew it loose.',{xp:12,minutes:17},{skills:{traps:23}}]],
    ['Rat','Bin rat',811,609,12,.83]]
]
export function weathering(root,reg){
  for(const [id,title,land,cross,period,hint,clue,action,set,options,beast] of scenes){
    const def={id,title,land,cross:cross.split(' '),period,hint,weight:4,danger:!!beast,
      kinds:route.split(' '),seed:227405,map:'trail-'+id}
    const b=lay(root,reg,def,side=>{
      const [item,x,y,label,text]=clue
      side.put('trace',item,x,y,{...flat,...look(label,text)})
    })
    prepareStory(root,b,def,({prop,foe})=>{
      set.forEach(([key,x,y,fields],i)=>prop('set-'+i,key,x,y,fields||flat))
      const [key,x,y,verb,label,text]=action
      const script=forkChoice(root,'stop-'+id,text,options)
      prop('trace',key,x,y,{...low,...use(label,text,script,verb)})
      if(beast){
        const [skin,name,px,py,hp,scale]=beast
        foe('lead',name,skin,px,py,{hp,scale,reach:4,xp:hp})
      }
    })
    b.m.spawn=b.xy(285,769)
    b.m.trailEnds=[[...b.m.spawn],b.xy(1760,421)]
    root.encounters.push(def)
  }
}
