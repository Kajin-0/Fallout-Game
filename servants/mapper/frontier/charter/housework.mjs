// The work behind a night out. Public street or stairs in. No through
// routes under the three parties, the Shark auction or the Escrow doors.
// Save the terms in the shared ledger. A dead or absent worker can't
// provide service by way of the counter.
import {quarter,desk,bulk,bar,bulb,shade,foot,left,right} from './plans.mjs'
import {flat,low,talk} from '../author.mjs'
import {claim,node,open,opt,leave,yes} from '../lines.mjs'
import {west,east,north,south} from '../districts/street.mjs'

const chair={...shade,scale:.87}
const pile={...low,foot:[46,19]}
const work=(skill,n)=>({skills:{[skill]:n}})
const pay=caps=>({caps:-caps})
const time=(minutes,xp)=>({minutes,xp})
const fee=(minutes,caps)=>({minutes,caps})
const trade={label:'What have you got for sale?',trade:true}
const till=(bag,caps)=>({shop:{bag,caps,barter:57}})
const tool=key=>({bag:{[key]:1}})

// A one-off action, admission price or job. The reply is remembered
// by this person, not by everybody in the neighbourhood.
export function counter(root,b,who,line,options){
  const [name,role,skin,u,v,examine,fields={}]=who
  const id=b.m.id+'-house',shift='call-'+b.m.id
  const nodes={},revisit=[],choices=[]
  const retail=fields.shop?[trade]:[]
  for(const [caption,value,answer,future,effect,when] of options){
    choices.push(opt(caption,claim(shift,{...effect,set:{...effect.set,[shift]:value}}),value,when))
    nodes[value]=node(answer,...retail,leave('Thanks.'))
    nodes['later-'+value]=node(future,...retail,leave())
    revisit.push(open(yes(shift,value),'later-'+value))
  }
  talk(root,id,line,[...choices,...retail,leave()],nodes,revisit)
  b.at(id,name,role,skin,u,v,id,{examine,dir:3,...fields})
}

export function housework(root,reg,connect){
  const {hall,way}=quarter(root,reg,'reno',connect)
  const openHouse=(id,title,style,h,shape,address,door,inside=foot)=>{
    const b=hall(id,title,style,h,shape)
    b.serve=(person,line,options,start=[4.2,10.76])=>{
      counter(root,b,person,line,options)
      b.finish(...start)
      way(address,door,id,inside,2)
    }
    return b
  }

  const ear=openHouse('mouthpiece','Virgin Street · Brass repair','suite',0,[-2,5,13,8],'floor-show',right,left)
  ear.wall('blanket',6.2,5,'v',['boards-end','boards-end'])
  ear.furnish([
    ['bench','work-bench',.27,6.76,bulk,'Vice jaws','Pink felt inside the jaws. Valve springs lie in a little row in the teeth.'],
    ['oil','oil',1.42,7.31,flat],['books','low-table',7.59,7.37,desk],['music','book',7.12,8.18,flat],
    ['tub','basin',3.74,6.48,pile],['light','glass-light',9.15,7.08,bulb()],['wait','backless',7.49,10.92,chair]])
  ear.serve(['Valve man','Bandstand repairs','Jacket',2.55,8.15,'His left ear is the color of a cooked beet.',{appearance:'D'}],
    '“Hold it by the bell. If I get it straight before they change the key I get paid.”',
    [['Hold the horn while he works. 25 min.','hold','He straightens the rim. You get the first note right in the stomach.','“One day we’ll make it all the way to intermission.”',fee(25,7)],
      ['Reverse the middle valve.','second','Somewhere beyond the curtain a relieved horn takes the lead.','He keeps a dented valve cap on the counter for luck.',{xp:18,standing:{crews:2}},work('repair',40)]])

  const cuff=openHouse('turnbacks','Virgin Street · One good cuff','arcade',1,[-1,5,11,8],'soles',[2,5.8,-2.18])
  cuff.wall('alcove',3.86,7.56,'u',['shutter','shutter'])
  cuff.furnish([
    ['board','plank-table',1.25,6.82,bulk],['tray','tray',1.15,7.49,flat],['seat','chair',2.38,9.7,chair],
    ['sink','ceramic-sinks',7.19,6.7,desk,'Laundry tub','The left tap is dry. The right one goes into a bottle of cologne.'],
    ['scrub','curtain',8.24,10.49,bar],['lamp','oil-light',5.25,6.7,bulb(.72)],['basket','can-stack',.42,9.76,pile]])
  cuff.serve(['Dressmaker','Hired evening clothes','Skirt',6.01,9.38,'Two shirts on her arm. Three labels in the band of every collar.'],
    '“The trick is, only the part you can see. Half the men up there have got their cuffs tied to the sleeves of their undershirts.”',
    [['What’s under a rented collar? $4.','buy','She shows you the stitch that takes the lace out in one pull.','“Collars are still a dollar. Instruction is extra.”',{...pay(4),xp:9}],
      ['Show her how to take an inch out in the back.','pleat','You tuck a pleat under the band. She lays out six identical shirts. “Half an hour?”','One sleeve of every shirt is still a different color.',{...fee(30,11),standing:{crews:1}},work('steal',37)]])

  const rest=openHouse('mute','Virgin Street · Quiet rooms','suite',1,[-3,5,14,9],'bottles',south)
  rest.wall('run',1.37,5,'v',['boards-end','boards-end','boards-end'])
  rest.wall('wall',6.09,5,'v',['boards-end','boards-end','boards-end','boards-end'])
  rest.furnish([
    ['bed','partition-bed',-.84,6.72,bulk],['love','mattress',8.32,6.5,bulk],
    ['ward','lobby',4.22,7.5,desk],['tray','lunch',3.65,8,flat],['fire','pot-stove',-1.16,10.06,bulb(.83)],
    ['mat','rush-mat',7.59,9.66,flat,'Doormat','Someone has been pushing coins through the gap under the door. There is no door.']])
  rest.serve(['Landlady','Sleep by the hour','Vest',2.61,8.96,'A thick pair of wax plugs hangs on a chain between her ears.'],
    '“I take the money when you go in. If I wake you up to take it you were just going to say you never went to sleep.”',
    [['One hour. $8.','hour','You get sixty whole minutes. The music starts up a little before the hour.','“I gave you the quiet room. Somebody else took the quiet.”',{minutes:60,caps:-8,heal:6}],
      ['Sweep the rooms for a nap. Two hours.','sweep','By the time you finish, a pile of straw on the floor feels like a feather bed.','The broom is back on its nail, the straw is gone.',{minutes:120,heal:9}]])

  const g=openHouse('seconds','Jungle Gym · On the stool','clean',0,[-1,5,12,8],'weighing',[9.5,9.85,-.26],left)
  g.wall('cold',7.01,5,'v',['sockets','sockets'])
  g.furnish([
    ['bath','bathtub',8.99,7.17,bar,'Cold tub','Water to the third knuckle. Old teeth glitter in the plughole.'],
    ['table','exam-bench',1.12,6.96,bulk],['bins','steri-bin',3.43,6.89,pile],['salt','can-stack',2.33,7.57,pile],
    ['strip','plate-light',5.49,6.32,bulb(.91)],['stool','backless',8.06,10.19,chair],['shot','card-table',4.85,9.83,desk]])
  g.serve(['Cut man','Corners','Peasant',2.44,8.9,'He has an old bicycle horn in his pocket. He squeezes it whenever the bell rings.',{appearance:'B',...till({healingPowder:2,shot:1},32)}],
    '“Ice or heat? The boys say ice. The man with the bill prefers heat.”',
    [['Wrap my hands. $7.','ice','It takes quite a while before you can feel the ends of your fingers again.','“I can get a glove over that now.”',{caps:-7,heal:7,minutes:16}],
      ['Show him how to stop a bleed with two fingers.','bleed','He tries it on you. For a moment the lights dim. He slips you some powder in apology.','“Maybe I ought to use the little ones.”',{bag:{healingPowder:1},xp:12},work('firstAid',39)]])

  const rank=openHouse('sand','Jungle Gym · Dry weight','cellar',-1,[-2,5,11,8],'seconds',[5.5,6.02,-2])
  rank.furnish([
    ['lead','weight-bench',.55,6.64,bulk,'Dead weights','The halves don’t match. There’s an extra pair of handles on the heavy end.'],
    ['rack','exerciser',6.64,7.44,bar],['ash','sacks',4.93,6.26,pile],['mat','long-mat',5.35,9.46,flat],
    ['bin','drum',.45,10.49,pile],['burn','oil-light',1.26,10.92,bulb(.7)]])
  rank.serve(['Trainer','Lifting','Leather',2.98,8.27,'Sand dribbles from a slit in the hem of his trousers.',{appearance:'A'}],
    '“You can tell which one’s going to take a dive by the way he gets out of bed. Watch the knees.”',
    [['Work the far handles through a set. 15 min.','lift','Two aching wrists. You get a tip and the address of a good cut man upstairs.','He grabs the light end as soon as he sees you coming.',{...fee(15,8),harm:1}],
      ['Cut one bag open over the scales.','bag','The needle doesn’t even move. The trainer takes off his hat. “All these years.”','A new spring hangs from the old scale.',time(12,15),work('unarmed',57)]])

  const burn=openHouse('afterimage','Second Street · Follow spot','works',1,[-1,5,12,9],'outcry',[5.34,5,-2.2])
  burn.wall('vanity',4.43,6.94,'u',['shutter','shutter','shutter'])
  burn.furnish([
    ['eye','field-eye',1.48,7.11,desk,'Spot lamp','Three positions marked with a single initial. The last initial is crossed out.'],
    ['power','battery',.89,7.88,pile],['supply','duct',1.49,10.04,bar],['lime','glass-light',2.97,7.62,bulb(1)],
    ['up','access-stairs',8.55,10.37,bulk],['link','switchboard',5.38,8.12,desk],['fan','fan-shroud',7.8,8.45,low]])
  burn.serve(['Lamp operator','Crowd lighting','Vest',3.78,9.2,'Her eyes have the pale rings of a raccoon’s in reverse.'],
    '“The boy in blue thinks he’s got it tonight. They don’t tell the boys in blue they can’t see past my light.”',
    [['Give the signal a beat early.','early','A white hand comes up below. He’s seen it. “There goes a week’s tips.”','The boy has tied a little strip of blue to the rail.',{standing:{crews:2}}],
      ['Spend a small cell to show him what he’s up against.','warn','He steps aside just as his name comes up. For the first time the spot has nobody to follow.','She has marked the step in blue chalk.',{bag:{smallCell:-1},standing:{crews:3}},tool('smallCell')],
      ['Take the color out at the fuse box.','true','The sweat on their faces turns from gold to silver. The house gives you eight dollars to put it back.','There’s a little padlock on the fuse box now.',fee(8,8),work('energyWeapons',40)]])

  const over=openHouse('sleepers','Second Street · Night shoes','arcade',0,[-2,5,12,9],'second',east,left)
  over.wall('stall',5.24,5,'v',['shutter-v','shutter-v','shutter-v'])
  over.furnish([
    ['case','trunk',7.4,7.39,bulk,'Property chest','The big things on the bottom are numbered. Everything on top is wrapped in a man’s shirt.'],
    ['mat','mat',6.74,9.47,flat],['tip','bucket-lid',.31,7.17,pile],['rest','settee',1.85,7.36,bulk],
    ['seat','ash-chair',1.02,10.25,chair],['lamp','town-light',8.38,11.66,bulb(.45)],['shelf','lobby',4.5,10.9,desk]])
  over.serve(['Check girl','Hat and coat','Skirt',6.54,10.84,'A little jar of glue on a ribbon goes in and out of her sleeve.'],
    '“Gentlemen will wager the shirts off their backs. I do a nice line in the things they keep in the pocket.”',
    [['Buy an unclaimed pack for $9.','pack','A packet of noodles. Four matches. The photograph of a remarkably tall woman, folded in three.','“There’s a very tall lady been asking for you.”',{caps:-9,bag:{boxOfNoodles:1}}],
      ['Make two checks out of one.','lift','The paste hasn’t quite set. You get everything in the other pocket and leave the shirt.','Someone behind you is trying to put on a sleeve that has no other end.',{...fee(9,14),standing:{reno:-2}},work('steal',51)]])

  const da=openHouse('copperplate','Commercial Row · Electric laundry','works',0,[-3,5,15,8],'commercial',north)
  da.wall('steam',2.63,5,'v',['rust','rust'])
  da.wall('rack',7.55,10.37,'u',['tin','patch'])
  da.furnish([
    ['tub','salvaged-bath',-.51,6.76,bulk],['dry','racks',-.91,10.38,bar],['spare','heater',5.29,6.85,pile],
    ['wire','reel',8.52,7.35,desk,'Power lead','Copper as fine as a hair. It goes through a buttonhole before coming back to the tub.'],
    ['pin','oil-light',6.11,9.41,bulb(.68)],['pan','oil',5.28,7.68,flat]])
  da.serve(['Washer','Press and dry','Peasant',1.31,8.78,'His hair sticks to the wall if he gets close to the tub.',{appearance:'C'}],
    '“You know the way a suit looks after a good killing? Ours is the only place on the Row’ll do it while you wait.”',
    [['Buy the trick. $10.','learn','He uses a live wire. Then he turns the cuffs inside out.','“Got through the sleeves. The pants have seen better days.”',{caps:-10,xp:11}],
      ['Bypass the tub with a spare length of wire.','fix','The little blue flicker jumps away from his hand. He gives you the tips for the morning.','The hair is starting to lie flat again.',fee(35,14),work('repair',45)]])

  const drain=openHouse('dropper','Commercial Row · Apothecary','clean',0,[-1,5,12,8],'steam',left,right)
  drain.wall('store',2.18,9.66,'u',['sockets-u','sockets-u'])
  drain.furnish([
    ['mix','prep-table',2.14,7.6,desk,'Compounder’s board','Circles of white powder. One circle has a little tail leading into a crack.'],
    ['cot','clean-bunk',7.03,6.94,bulk],['bed','exam-bench',.49,10.62,bar],['light','plate-light',8.98,6.46,bulb()],
    ['door','steri-bin',5.25,7.11,pile],['mask','can-stack',2.23,8.31,pile]])
  drain.serve(['Compounder','Bath salts','Vest',5.92,8.67,'Blue powder under the nails. A row of tiny scratches from her elbow to her wrist.',
    till({antidote:2,healingPowder:3,shot:1},54)],
    '“They come in here after the baths wanting a pill to keep the feeling. I send them back to the baths. Close as I’ll ever get to steady work.”',
    [['I could use a dressing. $14.','dress','She lets you keep the little tin but insists on having all the pins back.','“The bend at the end of the pin takes practice.”',{caps:-14,minutes:20,heal:11}],
      ['Sort the powder by the crystal.','sort','She tips the last pile into a paper twist for you.','Five bottles in the window. You can tell them apart from across the room.',{minutes:30,bag:{healingPowder:1}},work('doctor',50)]])

  const glass=openHouse('lens','Commercial Row · Yard optics','works',1,[-2,5,12,8],'induction',north)
  glass.furnish([
    ['wheel','reel-table',.17,6.85,desk,'Polishing wheel','There’s a crescent of dried blood on the stone. It catches the light.'],
    ['rack','link-rack',7.14,6.84,bulk],['bench','tool-bench',5.88,9.26,bulk],
    ['out','tripod',3.71,6.16,shade],['bin','battery',7.79,10.83,pile],['f','glass-light',1.31,6.38,bulb()]])
  glass.serve(['Lens grinder','Commercial sights','Jacket',2.43,8.35,'He has a permanent set of dots round one eye.',{appearance:'A'}],
    '“Read that last line on the wall. ... No, sorry. It’s on the other wall now.”',
    [['Read the fine print at the bottom.','focus','He gets very close. “That’s where I put my address.”','The address has been painted out. You can still read the number.',time(10,17),{stats:{perception:7}}],
      ['Sit for an eye test. 10 min.','eyes','The first line is large. The last line is a legal disclaimer.','He’s started putting the disclaimer at the top.',{minutes:10}],
      ['Swap a small cell for the flash tester.','flash','He tests both of your eyes twice before giving the cell back. You see dots all the way downstairs.','He switches the lamp off when you come in.',{minutes:19,xp:7},tool('smallCell')]])

  const p=openHouse('composing','East Side · Countertype','suite',0,[-2,5,14,9],'wrights',north)
  p.wall('proof',3.81,5,'v',['boards-end','boards-end','boards-end'])
  p.furnish([
    ['sort','drawers',.32,6.88,desk,'Sorts','Six whole alphabets. The empty compartments spell OWES.'],
    ['press','press',7.54,7.2,bulk],['type','crate',6.58,8.21,pile],['form','prep-table',8.06,10.81,desk],
    ['table','office',.39,10.06,bulk],['work','plate-light',2.74,7.97,bulb(.69)],['rim','shavings',2.05,10.72,flat]])
  p.serve(['Compositor','Advertisements','Peasant',5.66,9.26,'A lead letter has been worn flat on the end of his watch chain.',{appearance:'C'}],
    '“Short three lower-case e’s. You’ll do. What’s a short word for ‘welcome’?”',
    [['“Hi.”','hi','He borrows the H from the sign over the door. “Perfect.”','The door says OT NOW.',{caps:4}],
      ['Turn a six upside down and fill in the eye.','eye','He gives you a little lead soldier and ten caps for the trick. You let him keep the soldier.','There are no sixes left in the case.',fee(12,10),work('repair',46)]])

  const f=openHouse('hotplate','East Side · Night school','suite',1,[-2,5,14,8],'composing',[9.57,6.46,-.4],left)
  f.furnish([
    ['heat','pot-stove',.81,7.63,bulb()],['lesson','book',4.21,7.89,flat,'Copy book','Thirty different people have written the same name. One has drawn a little house beside it.'],
    ['first','old-school-desk',3.85,7.38,desk],['second','old-school-desk',6.01,8.81,desk],
    ['third','old-school-desk',8.21,10.09,desk],['clock','callbox',7.94,6.52,shade],['board','shelf-u',5.72,6.1,bulk]])
  f.serve(['Teacher','Night letters','Skirt',7.04,7.45,'Chalk all up her forearm. The night’s sums go from wrist to elbow.'],
    '“There’s no charge. Just say what you do and we’ll put it up large on the board.”',
    [['Show them how a lock works. 45 min.','lock','One student has half the night’s work out on the desk before the end of the lesson.','Somebody has put a second lock on the door. Purely for demonstration.',{minutes:45,standing:{families:3}},work('lockpick',43)],
      ['Write down the names of the streets. 20 min.','streets','By the time you get to the last street they’ve corrected the spelling of the first one.','A map on the board, down to the paving stones.',{minutes:20,standing:{crews:2}}]])

  const tub=openHouse('mangle','East Side · Dye cellar','cellar',-1,[-1,5,11,8],'east-rail',west,right)
  tub.wall('screen',5.05,5,'v',['common-brick','common-brick'])
  tub.furnish([
    ['rack','curtain',1.84,6.81,desk,'Bleached sheet','Yellow numbers still show through the blue when you hold it against the light.'],
    ['drip','spill',2.13,7.44,flat],['water','ceramic-sinks-v',.21,10.29,bar],
    ['roller','iron',6.97,6.94,pile],['frame','tool-bench',6.88,8.19,bulk],
    ['light','oil-light',3.48,6.77,bulb()],['loose','blanket',6.05,11.09,flat]])
  tub.serve(['Dyer','Striped linen','Peasant',2.47,9.02,'Every fingernail is a different color of blue.',{appearance:'B'}],
    '“I’ve been at this sheet for six hours. Put it under the roller again while I count to ten.”',
    [['Turn the handle.','roller','His ten lasts eleven minutes. He pays in small change the same color as his hands.','The sheet is on its way back down again.',fee(11,4)],
      ['The salt goes in first.','salt','The color sets. So does the shirt he used to stir it. He feeds you while it dries.','He owes the next man down the line a shirt.',{heal:3,minutes:9},work('science',42)]])
  const scale=openHouse('dowry','East Side · The family scale','arcade',1,[-2,5,12,8],'east-side',north)
  scale.wall('low',-.76,8.93,'u',['boards','boards'])
  scale.furnish([
    ['drop','curio',.47,6.72,desk,'Wedding chest','A lace cover for every bottle. The largest cover is hemmed in black.'],
    ['bin','sacks',3.19,6.89,pile],['pie','lunch-u',7.47,9.94,desk],['glass','pot-stove',6.92,6.63,bulb()],
    ['hook','tripod',4.83,8.87,shade],['table','diner',.47,10.33,bar]])
  scale.serve(['Bottle nurse','Dry pounds','Vest',6.47,8.44,'She keeps a stub of chalk behind each ear.',till({rotGut:2,beer:2},34)],
    '“Each family brings a bottle to the wedding. We weigh it coming in. It’s for settling up after.”',
    [['Buy the lightest. $5.','lace','Somebody took a sip out of that one. A nice, long sip.','“That family owes my sister six ounces.”',{caps:-5,bag:{beer:1}}],
      ['Deduct the weight of the lace.','tare','An aunt with a powerful voice declares the marriage saved. They split the difference with you.','A little pile of lace grows by the scale.',{caps:8,standing:{families:1}},work('barter',36)]])

  const l=openHouse('baffle','Behind the Club · Pump gallery','works',-1,[-2,5,14,8],'keys',[8.2,16.03,.55],foot)
  l.wall('bank',.76,5,'v',['rust','rust','rust'])
  l.wall('pipe',5.83,10.67,'u',['tin','patch'])
  l.furnish([
    ['heat','standpipe',-.67,7.02,shade],['floor','oil',.31,9.56,flat],
    ['trap','rotary-pump',4.52,7.39,bulk,'Pneumatic pump','Music comes up through the gasket. Every fourth note is a little flat.'],
    ['bowl','fan-shroud',6.59,7.16,desk],['light','blue-light',9.47,6.45,bulb(.86)],['rest','seat',8.94,9.46,chair]])
  l.serve(['Pipe hand','Dance floor','Jacket',3.07,9.04,'A brown waterline runs through the pockets of his coveralls.',{appearance:'B'}],
    '“You ever see the dance floor go up and down? Come over here. Grab that end.”',
    [['Keep the floor moving for half an hour.','pump','You get twelve dollars and a powerful thirst.','The band is playing something much slower now.',fee(30,12)],
      ['Bleed the pump on the downbeat.','beat','Two dancers upstairs land on their feet at once. Someone throws a handful of money down the grating.','He has marked all four beats on his knuckles.',{caps:8,xp:11},work('repair',42)]])
}
