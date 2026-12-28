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
    'A sliver of light travels up and down the windshield of a wreck. Black smoke curls out of the dash.',
    ['torn-backed-stool',881,433,'Newsstand','Wads of paper stuffed under one short leg. A print of the moon on the front page.'],
    ['car-door',936,564,'Open','A hot car door','A shaving mirror is cooking the last Sunday paper, one column at a time. The fire will reach a can of gas before the funnies.'],
    [['sunk-car',931,470,{...low,foot:[109,49]}],['burnt-patch',965,603],['spent-fuel',1053,604,low],['sunk-wheel',1035,532,low]],
    [['shut','Kick the mirror off.','It takes a piece of your boot with it. You save the last panel. The dog was right all along.',{xp:8,minutes:3}],
     ['wait','Get clear and wait.','A short bright flash. Strips of newsprint come tumbling down the road.',{minutes:13}]]],
  ['brace','Service stripe','service',iron,'',
    'A pump bucks against the pavement at very regular intervals. The nozzle is several yards away.',
    ['hose',1192,720,'Pressure line','A bright streak of gas shows the safe edge of the pavement.'],
    ['iron-spout',926,625,'Inspect','Leaking tap','A pressurized tank. The handle is tangled in a mechanic’s work shirt. The little wheel on the meter just passed a million.'],
    [['shirt-pole',792,580,narrow],['rust-splash',862,623],['jack',1043,639,low]],
    [['clamp','Pinch the hose under the jack.','You get a face full of gas. The shaking stops.',{harm:1,minutes:4}],
     ['close','Follow the return line. Close the bypass.','The shirt comes loose. Three coins roll out of a pocket.',{minutes:9,caps:3,xp:16},{skills:{repair:29}}]]],
  ['hound','The right scent','graves',west,'night',
    'A lantern hangs from a stake in the burial ground. Something has been digging around the wrong end.',
    ['discarded-skull',1100,432,'Dog skull','A collar has kept the jaw in place. The brass has worn through at the buckle.'],
    ['wooden-stool',819,597,'Search','Undertaker’s stool','Two handfuls of bone and one very small pine box. A worn picture on the underside shows a man with an old dog on his knee.'],
    [['oil-light',879,637,{...low,...light(.72)}],['empty-box',975,570,low],['rough-cross',1065,551,narrow]],
    [['together','Make room for both.','The dog fits snugly against the thigh bone.',{minutes:45,xp:11}],
     ['bones','Look for a reward on the collar.','IF FOUND RETURN TO OWNER. The address is one row over.',{minutes:7}]]],
  ['rangefire','A strip of black','field',dry,'sun',
    'A grass fire is crawling across the ridge. A line of flour sacks marks a gap in the field.',
    ['shirt-pole',1293,560,'Fire watch','A fireman’s helmet would have done nicely. Somebody settled for a wet shirt.'],
    ['sacks',934,571,'Drag','A line of sacks','The sacks are half full of earth. They would stop the fire if you could drag them to the other side of the ditch.'],
    [['camp-coals',816,483,{...flat,...light(.5)}],['burnt-patch',852,522],['sacks',1080,539,low],['handcart',1193,445,low]],
    [['haul','Drag them over one at a time.','By the time you’re done you can’t close your hands. The grass on your side is still green.',{xp:11,minutes:54,standing:{modoc:2}}],
     ['cut','Widen the ditch where the wind turns.','The flames jump the ditch twice, in the two spots you dug out.',{minutes:12,xp:17,standing:{modoc:2}},{skills:{outdoorsman:28}}],
     ['back','Save the cart.','The wind gets the wheat. The cart will last another winter.',{minutes:5,standing:{freight:1}}]]],
  ['wrack','Fresh paint','creek','pine farm wash','',
    'White stones show where wagons are meant to cross the wash. The last three stones are under water.',
    ['bottles',819,728,'White paint','The corks came out clean. A rag has been used to wipe the labels off the glass.'],
    ['gauge-post',1020,546,'Examine','Fording staff','The staff has slipped down in its socket. What’s marked knee deep would float a brahmin. The ferryman has conveniently left his rates nailed to the back.'],
    [['pale-split-stone',923,589,low],['pale-split-stone',1048,634,low],['handcart',1421,533,low]],
    [['ford','Reset the staff in the shallows.','It reads chest deep. The ferryman was having a hell of a year.',{minutes:17,xp:9,standing:{freight:2}}],
     ['rates','Pocket the nails.','A clean third set of rates underneath. This one quotes a price for widows.',{minutes:3,caps:1}]]],
  ['smoke','The blue seam','canyon',rock,'',
    'Green vapor seeps from a black seam in the rock. A chain of little wooden cages leads up to it.',
    ['shavings',684,736,'Bird seed','Little gray husks stick to the soles of your boots.'],
    ['mineral-flue-mouth',1114,558,'Check','Foul air','A miner’s air pipe tied to a bad seam. One cage is still rocking. The latch is on the far side of the plume.'],
    [['coal-spall',1004,505,low],['empty-box',894,589,low],['empty-box',772,639,low],['vent-stack',1237,478,narrow]],
    [['rush','Hold your breath and let it out.','One yellow streak. You cough all the way back to the track.',{harm:2,xp:13,minutes:2}],
     ['wind','Wait for a change in the wind.','By the time the air clears, there’s just one feather left in the cage.',{minutes:57}],
     ['rod','Trip the latch with a length of pipe.','The tiny bird makes it past the rise. The big one misses.',{minutes:11,xp:15},{skills:{traps:29}}]]],
  ['chill','A hard frost','homestead',west,'night',
    'A ring of smudge pots burns around somebody’s kitchen garden. One has gone dark.',
    ['crop-ears',1282,786,'Pale leaves','Tiny fans of ice have formed on the underside.'],
    ['black-pot',1033,623,'Tend','Smudge pot','Pale green buds hang right over the cold ashes. A bundle of kindling is waiting under the bedroll.'],
    [['bedroll',815,515],['split-wood',769,501,low],['green-bush',1098,573,low],['camp-coals',1179,479,{...flat,...light(.6)}]],
    [['pot','Feed the fire till the next watch.','The frost line ends two fingers short of the buds.',{minutes:88,standing:{families:1},xp:12}],
     ['roll','Cover the plants with the bedroll.','Somebody in the house bangs a pan on the sill. You can’t tell if it’s thanks.',{minutes:6}]]],
  ['fanbelt','Cool change','works',iron,'sun',
    'A fan spins in an open doorway. From the outside it looks like a pleasant place to sit.',
    ['shavings',738,563,'Fine chaff','The shavings all point toward the fan.'],
    ['clad-extractor',985,514,'Inspect','Dust extractor','The air is going the wrong way. Pinched in a belt are a leather glove and two halves of a cheap wristwatch. The second hand is still going.'],
    [['reel',839,604,low],['halfshaft',1088,689,low],['engine-room-cables',1157,417]],
    [['stop','Throw the cutout.','A man on the far side bangs twice on the wall. The dust settles.',{minutes:3,standing:{crews:1}}],
     ['belt','Work the belt off with the shaft.','The glove slips out. Inside it are seven excellent ball bearings.',{xp:12,caps:5,minutes:16},{skills:{repair:32}}]]],
  ['lime','One shade lighter','runoff','wash salt','sun',
    'A chemical pool has dried to a white crust. A single boot stands in the middle.',
    ['salt-bush',1210,579,'Dead bush','All the bark is gone below the white line.'],
    ['bucket-lid',912,570,'Lift','Test bucket','Inside, the other boot. Half of it has turned to jelly. A hundred little hoofprints lead down toward the pool.'],
    [['shallow-chemical-leak',981,502],['iron-spout',1140,457,low],['splayed-salt-spines',783,633]],
    [['bank','Build a low bank across the path.','You work from the dry side. Two new tracks turn away at the bank.',{minutes:36,standing:{families:1}}],
     ['test','See what it does to a piece of copper.','The metal comes out bright red. The rest of the wire stays in the pool.',{minutes:5,xp:4}]]],
  ['flags','Crosswind','pass',rock,'night',
    'Two red lights in the cut. One steady. One swinging in the dark.',
    ['blanket',943,703,'Red cloth','The wind has picked this to strands. The hem is folded round a few stones.'],
    ['red-pilot-light',1059,433,'Signal','Flag station','The steady light means the cut is safe for wagons. The other warns of loose rock. A rock bounces off the post as you watch.'],
    [['bent-pole',1003,395,narrow],['flash-red',914,521,{...low,...light(.69)}],['cone-rock',1160,619,low]],
    [['safe','Smash the steady light.','The line of little yellow lamps in the valley comes to a halt.',{minutes:1,standing:{freight:1}}],
     ['shake','Clear the loose stones.','Half the ledge comes with them. You sit down and wait for the echo to die.',{harm:1,minutes:31,xp:8}]]],

['stormjar','Small weather','desert',east,'',
    'A stand of metal poles hums in the dry air. Every hair on your arms stands up.',
    ['bottles',743,429,'Broken glass','A little glass has melted into the sand.'],
    ['bent-mast',904,558,'Examine','Weather pole','The pole is wired to a row of jars. Sparks the length of your finger jump between them. A thin copper lead runs all the way to a bunk.'],
    [['jars',985,603,low],['bunk',1291,548,low],['reel',1122,573,low],['shavings',833,636]],
    [['down','Knock the lead loose with a dry stick.','A very small thunderclap. A bed spring goes sailing over your head.',{minutes:9,xp:7}],
     ['store','Bleed the charge into a cell.','The cell holds. The sky starts filling the jars again.',{bag:{smallCell:1},minutes:12,xp:11},{skills:{science:35}}]]],
  ['dive','Road ration','wreck',iron,'night',
    'A wrecked car blinks its headlights in groups of three. Something scratches on the inside.',
    ['sacks',826,651,'Empty sacks','Meal sacks, neatly split along the stitching and folded open.'],
    ['car-door',1036,549,'Reach in','Inside handle','Every time a fat little rat climbs the steering column the lights come on. Its tail is wound around the brake pedal.'],
    [['cabriolet',1132,437,{...low,foot:[114,43]}],['drive-light',976,482,{...narrow,...light(.78)}],['ash-chair',1177,549,low],['sunk-wheel',1151,627,low]],
    [['tail','Unwind the tail. Mind the teeth.','It runs over your shoulder into the brush. A much bigger one trots after it.',{minutes:2,harm:1,xp:9}],
     ['lamp','Disconnect the lights.','A faint squeak and the sound of wire being chewed. Then the lights come back on.',{minutes:5}]]],
  ['pithead','Last rung','works',rock,'',
    'One set of footprints leads to an open shaft. A second set, very faint, comes back on hands and knees.',
    ['empty-satchel',1408,476,'Rescue kit','Somebody has carried off the kit and left a pair of spectacles.'],
    ['stair-hole',1009,611,'Call down','Emergency shaft','A voice asks how many rungs you can see. You can see six. “Those are the ones I’m missing.”'],
    [['ladder',932,579,narrow],['stripped-tree-post',813,594,low],['lumber',1088,562,low]],
    [['line','Weave a line from the sling straps.','A white hand appears. The man drags himself out, flattens six rungs and goes back for his tools.',{minutes:42,xp:14,standing:{crews:1}}],
     ['lift','Lean down and haul.','A wrench, a sack of ore, a pair of boots. He saves the heavy part for last.',{minutes:6,xp:15,standing:{crews:1}},{stats:{strength:7}}],
     ['mark','Set up a warning.','You leave him reading the back of a sign that says HELP WANTED.',{minutes:4}]]],
  ['fly','Natural causes','graves',dry,'sun',
    'Something has tipped a new coffin off a cart. There’s a slow black cloud over it.',
    ['pewter-cup',674,442,'Offering','A jam jar lid. Every last trace of sugar is gone.'],
    ['upright-casket',994,491,'Listen','Sealed coffin','Bees. The undertaker has a thriving sideline. Someone keeps slipping the box a list of flowers.'],
    [['handcart',863,592,low],['green-bush',1175,599,low],['jars',978,601,low]],
    [['set','Load the hive back on the cart.','Only one sting. A raisin-sized queen watches through the keyhole.',{harm:1,minutes:13,xp:7}],
     ['sweet','Smoke them out and take a little honey.','There is a line of ants under every spoonful.',{minutes:27,heal:2},{skills:{outdoorsman:25}}]]],
  ['coolant','Salt lick','runoff','salt wash sage','',
    'Two heads rise from a green pool. One of them is trying to drag the other away.',
    ['earth-line',634,565,'Drag mark','Deep furrows from a hoof that refuses to budge.'],
    ['team-ox',1042,531,'Approach','Stray bull','One tongue is stained green. A split feed bag hangs from the horns. He has been walking in circles long enough to dig a ditch.'],
    [['shallow-chemical-leak',964,604],['sacks',1109,569,low],['tyre',1269,671,low]],
    [['lead','Lead him upwind with the feed.','He follows till both heads get a whiff of fresh water. Then you follow.',{minutes:31,standing:{freight:1}}],
     ['flush','Wash out the sore mouth first.','The healthy head licks the sick one’s nose while you work.',{minutes:17,xp:16,standing:{families:1}},{skills:{doctor:20}}]]],
  ['sheets','The clean side','field',west,'',
    'Long lines of fresh washing hang over dead crops. Something tears loose with every gust.',
    ['black-pot',882,718,'Lye pot','A finger bone has been carved into a little white spoon.'],
    ['shirt-pole',1130,551,'Read','Signal shirt','The shirt is covered in charcoal figures. Four hundred paces to the road. Sixteen to the old privy. Three to the place where the money is.'],
    [['blanket',675,553],['shirt-pole',817,481,narrow],['old-marker',925,538,low]],
    [['dig','Try three paces from the post.','A tiny box of pennies. You leave the button on top where it was.',{minutes:11,caps:2}],
     ['study','Measure from the privy.','A tin of coins. A much smaller tin holds the key to the first.',{minutes:16,caps:6,xp:5},{stats:{perception:6}}],
     ['wash','Finish the washing.','You hang the directions out to dry. A small fortune trickles into the dirt.',{minutes:22}]]],
  ['velvet','One warm place','pass','pine scree','night',
    'Heat shimmers in the cold air under the parapet. Snow has melted off one little patch of rock.',
    ['bedroll',1004,743,'A hot bed','There’s a brown mark where a man’s shoulder would go.'],
    ['tar-vent',740,558,'Feel','Vent','A split in the cliff leaks warm air. Small birds sleep in it. One has fallen asleep on its back, with its legs straight up.'],
    [['dark-slab-end',675,451,low],['loose-ironstone',831,638,low],['black-pot',946,487,low]],
    [['nap','Sleep a little way up the hill.','A fine rest, except for the headache.',{minutes:101,heal:2}],
     ['fence','Pile up stones around the vent.','It goes on breathing. The stones are just high enough to trip a man before he settles in.',{xp:9,minutes:22}]]],
  ['smile','On the house','service',east,'',
    'A faded machine promises a free drink to the millionth customer. It has been saying that all morning.',
    ['pewter-cup',1018,773,'Bent tin','The bottom has been punched out.'],
    ['drinks-machine',1131,551,'Read','Cold drinks','One tiny light says WINNER. The chute is jammed full of bottle tops. The owner has painted over the refund button.'],
    [['red-chair',905,646,low],['bottles',1230,632,low],['painted-table',1391,578,low]],
    [['coin','Try the refund.','The light goes out. Out rolls a single cap, ice cold.',{caps:1}],
     ['chute','Free the chute without resetting the counter.','The bottle rolls out so slowly you have time to read the ingredients. You regret reading the ingredients.',{bag:{soda:1},minutes:12},{skills:{lockpick:24}}]]],
  ['shells','Hot ballast','canyon',rock,'sun',
    'Dark shells keep falling from the rock face. Each one lands with a vegetable sort of crunch.',
    ['discarded-skull',603,471,'Shell fragments','The little ones are shed skins. There’s meat in the big ones.'],
    ['sacks',996,587,'Check','Ballast sacks','A prospector was carrying his best samples in a warm sack. Something in it has hatched.'],
    [['coal-spall',1029,543,low],['tip-wagon',834,453,low],['rock',1097,613,low]],
    [['cover','Cover the nest with stones.','The noise stops. A faint scratching begins on the other side of the wall.',{xp:6,minutes:7}],
     ['carry','Salvage the prospector’s change.','You shake out the coins one at a time. The last one has legs.',{caps:4,minutes:4}]],
    ['Radscorpion','Brood scorpion',1233,568,21,.82]],
  ['lining','Teeth marks','homestead','farm sage','',
    'A spare feed bin shakes from side to side. Something runs from one door of the barn to the other.',
    ['spark-coils',1237,700,'Trap spring','Sprung from the inside.'],
    ['can-stack',1048,544,'Check','Feed tins','A nest has been made out of the labels. There’s one clean tin left in the stack, still warm.'],
    [['empty-box',917,453,low],['halfshaft',931,592,low],['torn-backed-stool',1216,504,low]],
    [['feed','Seal the feed in the good tin.','A few grains rattle in the bottom. Enough for another planting.',{minutes:4,standing:{families:1}}],
     ['spring','Fix the trap for the next litter.','You move the spring to the outside of the bin.',{xp:12,minutes:17},{skills:{traps:23}}]],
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
