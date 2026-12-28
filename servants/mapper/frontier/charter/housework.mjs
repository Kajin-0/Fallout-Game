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
    ['bench','work-bench',.27,6.76,bulk,'Vice jaws','Pink felt lines the vise jaws, with tiny valve springs laid out along the teeth.'],
    ['oil','oil',1.42,7.31,flat],['books','low-table',7.59,7.37,desk],['music','book',7.12,8.18,flat],
    ['tub','basin',3.74,6.48,pile],['light','glass-light',9.15,7.08,bulb()],['wait','backless',7.49,10.92,chair]])
  ear.serve(['Valve man','Bandstand repairs','Jacket',2.55,8.15,'His left ear is flushed the color of a cooked beet.',{appearance:'D'}],
    '“Hold the horn by the bell—if I get it straight before the band changes key, I actually get paid.”',
    [['Hold the horn steady while he works. (25 min)','hold','He hammers the rim straight, and you catch the first brass note right in the gut.','“One of these days we’ll make it all the way to intermission.”',fee(25,7)],
      ['Flip the middle valve around for him. [Repair]','second','Somewhere beyond the curtain, a relieved horn blasts back onto the lead.','He keeps a dented valve cap on the counter for luck.',{xp:18,standing:{crews:2}},work('repair',40)]])

  const cuff=openHouse('turnbacks','Virgin Street · One good cuff','arcade',1,[-1,5,11,8],'soles',[2,5.8,-2.18])
  cuff.wall('alcove',3.86,7.56,'u',['shutter','shutter'])
  cuff.furnish([
    ['board','plank-table',1.25,6.82,bulk],['tray','tray',1.15,7.49,flat],['seat','chair',2.38,9.7,chair],
    ['sink','ceramic-sinks',7.19,6.7,desk,'Laundry tub','The left tap runs dry; the right one drains straight into a bottle of cologne.'],
    ['scrub','curtain',8.24,10.49,bar],['lamp','oil-light',5.25,6.7,bulb(.72)],['basket','can-stack',.42,9.76,pile]])
  cuff.serve(['Dressmaker','Hired evening clothes','Skirt',6.01,9.38,'Two starched shirts drape over her arm, with three different labels stitched into every collar.'],
    '“The trick is only pressing the parts people see. Half the high rollers up there have their fancy cuffs tied to old undershirt sleeves.”',
    [['Ask what’s under a rented collar. ($4)','buy','She shows you the hidden stitch that pops the lace collar clean off in one pull.','“Collars are still a dollar—tailoring lessons cost extra.”',{...pay(4),xp:9}],
      ['Show her how to tuck an inch out in the back. [Steal]','pleat','You pin a neat pleat under the collar band, and she lays out six identical shirts. “Got half an hour?”','One sleeve on every shirt still doesn’t match the other.',{...fee(30,11),standing:{crews:1}},work('steal',37)]])

  const rest=openHouse('mute','Virgin Street · Quiet rooms','suite',1,[-3,5,14,9],'bottles',south)
  rest.wall('run',1.37,5,'v',['boards-end','boards-end','boards-end'])
  rest.wall('wall',6.09,5,'v',['boards-end','boards-end','boards-end','boards-end'])
  rest.furnish([
    ['bed','partition-bed',-.84,6.72,bulk],['love','mattress',8.32,6.5,bulk],
    ['ward','lobby',4.22,7.5,desk],['tray','lunch',3.65,8,flat],['fire','pot-stove',-1.16,10.06,bulb(.83)],
    ['mat','rush-mat',7.59,9.66,flat,'Doormat','Someone has been sliding coins under the door—except there is no door.']])
  rest.serve(['Landlady','Sleep by the hour','Vest',2.61,8.96,'A thick pair of wax earplugs hangs on a chain between her ears.'],
    '“I collect up front. Wake a customer up to collect, and they always swear they never fell asleep.”',
    [['One hour of sleep. ($8)','hour','You get sixty full minutes of shut-eye—though the music starts up just before the hour’s out.','“I rented you the quiet room. Somebody else ran off with the quiet.”',{minutes:60,caps:-8,heal:6}],
      ['Sweep the rooms for a nap. (2 hours)','sweep','By the time you’re done sweeping, a pile of straw on the floor feels like a feather bed.','The broom hangs back on its nail, and the straw is gone.',{minutes:120,heal:9}]])

  const g=openHouse('seconds','Jungle Gym · On the stool','clean',0,[-1,5,12,8],'weighing',[9.5,9.85,-.26],left)
  g.wall('cold',7.01,5,'v',['sockets','sockets'])
  g.furnish([
    ['bath','bathtub',8.99,7.17,bar,'Cold tub','Cold water sits three knuckles deep in the tub, with old teeth glinting in the plughole.'],
    ['table','exam-bench',1.12,6.96,bulk],['bins','steri-bin',3.43,6.89,pile],['salt','can-stack',2.33,7.57,pile],
    ['strip','plate-light',5.49,6.32,bulb(.91)],['stool','backless',8.06,10.19,chair],['shot','card-table',4.85,9.83,desk]])
  g.serve(['Cut man','Corners','Peasant',2.44,8.9,'He carries an old bicycle horn in his pocket and honks it whenever the gym bell rings.',{appearance:'B',...till({healingPowder:2,shot:1},32)}],
    '“Ice or heat? The fighters beg for ice, but the promoter paying the bill always prefers heat.”',
    [['Have him ice and wrap your hands. ($7)','ice','It takes quite a while before feeling comes back to the ends of your fingers.','“There—I can fit a boxing glove over that now.”',{caps:-7,heal:7,minutes:16}],
      ['Show him how to pinch off a bleed with two fingers. [First Aid]','bleed','He tests the trick on you—the room dims for a second, and he slips you healing powder in apology.','“Maybe I oughta use my little fingers next time.”',{bag:{healingPowder:1},xp:12},work('firstAid',39)]])

  const rank=openHouse('sand','Jungle Gym · Dry weight','cellar',-1,[-2,5,11,8],'seconds',[5.5,6.02,-2])
  rank.furnish([
    ['lead','weight-bench',.55,6.64,bulk,'Dead weights','The weight halves don’t match, and someone bolted an extra pair of handles onto the heavy end.'],
    ['rack','exerciser',6.64,7.44,bar],['ash','sacks',4.93,6.26,pile],['mat','long-mat',5.35,9.46,flat],
    ['bin','drum',.45,10.49,pile],['burn','oil-light',1.26,10.92,bulb(.7)]])
  rank.serve(['Trainer','Lifting','Leather',2.98,8.27,'Sand dribbles steadily from a slit in the hem of his trousers.',{appearance:'A'}],
    '“You can spot which fighter’s taking a dive by the way he gets out of bed. Always watch the knees.”',
    [['Work the heavy far handles through a set. (15 min)','lift','Two aching wrists—plus a cash tip and the address of a good cut man upstairs.','He grabs the light end the moment he sees you coming.',{...fee(15,8),harm:1}],
      ['Slice one sandbag open over the weigh scale. [Unarmed]','bag','The scale needle barely moves. The trainer takes off his hat. “All these years…”','A fresh steel spring now hangs from the old scale.',time(12,15),work('unarmed',57)]])

  const burn=openHouse('afterimage','Second Street · Follow spot','works',1,[-1,5,12,9],'outcry',[5.34,5,-2.2])
  burn.wall('vanity',4.43,6.94,'u',['shutter','shutter','shutter'])
  burn.furnish([
    ['eye','field-eye',1.48,7.11,desk,'Spot lamp','Three spotlight positions are chalked with initials, and the last one is crossed out.'],
    ['power','battery',.89,7.88,pile],['supply','duct',1.49,10.04,bar],['lime','glass-light',2.97,7.62,bulb(1)],
    ['up','access-stairs',8.55,10.37,bulk],['link','switchboard',5.38,8.12,desk],['fan','fan-shroud',7.8,8.45,low]])
  burn.serve(['Lamp operator','Crowd lighting','Vest',3.78,9.2,'Pale goggle rings circle her eyes like a raccoon in reverse.'],
    '“The kid in blue trunks thinks he’s got tonight locked up. Nobody tells the kids in blue they can’t see past my spotlight.”',
    [['Flash the spotlight signal a beat early.','early','A white-taped hand lifts below—he caught it. “There goes a week’s tips.”','The fighter tied a little strip of blue cloth to the rail.',{standing:{crews:2}}],
      ['Spend a small cell to warn him what he’s up against.','warn','He sidesteps right as his name is called, leaving the spotlight chasing empty air for once.','She’s marked his step in blue chalk.',{bag:{smallCell:-1},standing:{crews:3}},tool('smallCell')],
      ['Pull the colored filter at the fuse box. [Energy Weapons]','true','The sweat on the fighters’ faces turns from fake gold to harsh silver—the house gives you eight bucks to put it back.','There’s a brand-new padlock on the fuse box now.',fee(8,8),work('energyWeapons',40)]])

  const over=openHouse('sleepers','Second Street · Night shoes','arcade',0,[-2,5,12,9],'second',east,left)
  over.wall('stall',5.24,5,'v',['shutter-v','shutter-v','shutter-v'])
  over.furnish([
    ['case','trunk',7.4,7.39,bulk,'Property chest','The big items at the bottom have claim numbers; everything on top is wrapped in a man’s shirt.'],
    ['mat','mat',6.74,9.47,flat],['tip','bucket-lid',.31,7.17,pile],['rest','settee',1.85,7.36,bulk],
    ['seat','ash-chair',1.02,10.25,chair],['lamp','town-light',8.38,11.66,bulb(.45)],['shelf','lobby',4.5,10.9,desk]])
  over.serve(['Check girl','Hat and coat','Skirt',6.54,10.84,'A tiny glue pot on a ribbon slides constantly in and out of her sleeve.'],
    '“High rollers gamble the shirts right off their backs—and I do a brisk trade in whatever they left in the pockets.”',
    [['Buy an unclaimed bundle. ($9)','pack','Inside sit a box of noodles, four matches, and a photograph of a remarkably tall woman folded into thirds.','“Hey—some very tall lady came through asking for you.”',{caps:-9,bag:{boxOfNoodles:1}}],
      ['Split one claim check into two. [Steal]','lift','The paste hasn’t set yet—you clean out the other pocket and leave the shirt behind.','Someone behind you keeps trying to shove an arm down a sleeve that has no other end.',{...fee(9,14),standing:{reno:-2}},work('steal',51)]])

  const da=openHouse('copperplate','Commercial Row · Electric laundry','works',0,[-3,5,15,8],'commercial',north)
  da.wall('steam',2.63,5,'v',['rust','rust'])
  da.wall('rack',7.55,10.37,'u',['tin','patch'])
  da.furnish([
    ['tub','salvaged-bath',-.51,6.76,bulk],['dry','racks',-.91,10.38,bar],['spare','heater',5.29,6.85,pile],
    ['wire','reel',8.52,7.35,desk,'Power lead','Copper wire thin as a hair threads through a buttonhole before looping back into the wash tub.'],
    ['pin','oil-light',6.11,9.41,bulb(.68)],['pan','oil',5.28,7.68,flat]])
  da.serve(['Washer','Press and dry','Peasant',1.31,8.78,'Static pulls his hair straight toward the wall whenever he leans near the tub.',{appearance:'C'}],
    '“Know how a nice suit looks after a messy killing? Ours is the only shop on the Row that’ll do it while you wait.”',
    [['Pay him to show you the trick. ($10)','learn','He zaps the stain with a live wire, then flips the cuffs inside out.','“Saved the sleeves—the trousers have seen better days.”',{caps:-10,xp:11}],
      ['Ground the wash tub with spare wire. [Repair]','fix','The blue static spark leaps clear of his hand, and he gives you the morning’s tips.','His hair is finally starting to lie flat again.',fee(35,14),work('repair',45)]])

  const drain=openHouse('dropper','Commercial Row · Apothecary','clean',0,[-1,5,12,8],'steam',left,right)
  drain.wall('store',2.18,9.66,'u',['sockets-u','sockets-u'])
  drain.furnish([
    ['mix','prep-table',2.14,7.6,desk,'Compounder’s board','Circles of white powder dust the board, one trailing a fine tail straight into a crack.'],
    ['cot','clean-bunk',7.03,6.94,bulk],['bed','exam-bench',.49,10.62,bar],['light','plate-light',8.98,6.46,bulb()],
    ['door','steri-bin',5.25,7.11,pile],['mask','can-stack',2.23,8.31,pile]])
  drain.serve(['Compounder','Bath salts','Vest',5.92,8.67,'Blue powder stains her nails, and tiny scratches run from elbow to wrist.',
    till({antidote:2,healingPowder:3,shot:1},54)],
    '“They stumble in straight from the baths begging for a pill to keep the high going. I just send ’em right back to the baths—closest thing I’ll get to steady work.”',
    [['Pay her to dress your wounds. ($14)','dress','She lets you keep the little tin, though she insists on having every safety pin back.','“Getting the right bend at the end of a pin takes practice.”',{caps:-14,minutes:20,heal:11}],
      ['Sort the healing powder by crystal grain. [Doctor]','sort','She tips the cleanest pile into a paper twist for you.','Five neat bottles line the window—you can tell them apart from across the room.',{minutes:30,bag:{healingPowder:1}},work('doctor',50)]])

  const glass=openHouse('lens','Commercial Row · Yard optics','works',1,[-2,5,12,8],'induction',north)
  glass.furnish([
    ['wheel','reel-table',.17,6.85,desk,'Polishing wheel','A dried crescent of blood glints along the edge of the grinding stone.'],
    ['rack','link-rack',7.14,6.84,bulk],['bench','tool-bench',5.88,9.26,bulk],
    ['out','tripod',3.71,6.16,shade],['bin','battery',7.79,10.83,pile],['f','glass-light',1.31,6.38,bulb()]])
  glass.serve(['Lens grinder','Commercial sights','Jacket',2.43,8.35,'A permanent ring of optical ink dots circles one eye.',{appearance:'A'}],
    '“Read that last line on the wall chart. …No, sorry—it’s projected on the other wall now.”',
    [['Read the fine print at the bottom. [Perception]','focus','He leans in squinting. “Hey, that’s where I hid my address.”','The address has been painted out, though you can still make out the house number.',time(10,17),{stats:{perception:7}}],
      ['Sit for an eye test. (10 min)','eyes','The first line is huge; the bottom line is a legal liability disclaimer.','He’s started printing the liability disclaimer right at the top.',{minutes:10}],
      ['Lend a small cell for his flash tester.','flash','He flashes both your eyes twice before handing the cell back, leaving purple spots all the way downstairs.','He switches the test lamp off the instant you come in.',{minutes:19,xp:7},tool('smallCell')]])

  const p=openHouse('composing','East Side · Countertype','suite',0,[-2,5,14,9],'wrights',north)
  p.wall('proof',3.81,5,'v',['boards-end','boards-end','boards-end'])
  p.furnish([
    ['sort','drawers',.32,6.88,desk,'Sorts','Six whole sets of metal type sit in trays—the empty bins spell out OWES.'],
    ['press','press',7.54,7.2,bulk],['type','crate',6.58,8.21,pile],['form','prep-table',8.06,10.81,desk],
    ['table','office',.39,10.06,bulk],['work','plate-light',2.74,7.97,bulb(.69)],['rim','shavings',2.05,10.72,flat]])
  p.serve(['Compositor','Advertisements','Peasant',5.66,9.26,'A lead printing letter hangs worn flat on the end of his watch chain.',{appearance:'C'}],
    '“Short three lower-case e’s—you’ll do. Give me a short word for ‘welcome.’”',
    [['“Try ‘Hi.’”','hi','He plucks the H straight off the sign over his door. “Perfect.”','The sign over the doorway now says OT NOW.',{caps:4}],
      ['Flip a lead 6 upside down and file the eye. [Repair]','eye','He hands you ten caps and a tiny lead soldier for the trick—you let him keep the soldier.','There isn’t a single six left in his type case.',fee(12,10),work('repair',46)]])

  const f=openHouse('hotplate','East Side · Night school','suite',1,[-2,5,14,8],'composing',[9.57,6.46,-.4],left)
  f.furnish([
    ['heat','pot-stove',.81,7.63,bulb()],['lesson','book',4.21,7.89,flat,'Copy book','Thirty different hands practiced writing the same name, and one drew a tiny house beside it.'],
    ['first','old-school-desk',3.85,7.38,desk],['second','old-school-desk',6.01,8.81,desk],
    ['third','old-school-desk',8.21,10.09,desk],['clock','callbox',7.94,6.52,shade],['board','shelf-u',5.72,6.1,bulk]])
  f.serve(['Teacher','Night letters','Skirt',7.04,7.45,'Chalk dust coats her forearm, with tonight’s sums scribbled from wrist to elbow.'],
    '“No charge here—just say what trade you know and we’ll put it up large on the board.”',
    [['Show the class how a tumbler lock works. (45 min) [Lockpick]','lock','Before the lesson finishes, one student already has half the night’s locks laid open on his desk.','Somebody mounted a second deadbolt on the door—purely for demonstration.',{minutes:45,standing:{families:3}},work('lockpick',43)],
      ['Write down the names of the Reno streets. (20 min)','streets','By the time you reach the last street, they’ve already corrected your spelling on the first one.','A full street map covers the board, right down to the paving stones.',{minutes:20,standing:{crews:2}}]])

  const tub=openHouse('mangle','East Side · Dye cellar','cellar',-1,[-1,5,11,8],'east-rail',west,right)
  tub.wall('screen',5.05,5,'v',['common-brick','common-brick'])
  tub.furnish([
    ['rack','curtain',1.84,6.81,desk,'Bleached sheet','Faded yellow numbers still bleed through the blue dye when you hold the sheet up to the light.'],
    ['drip','spill',2.13,7.44,flat],['water','ceramic-sinks-v',.21,10.29,bar],
    ['roller','iron',6.97,6.94,pile],['frame','tool-bench',6.88,8.19,bulk],
    ['light','oil-light',3.48,6.77,bulb()],['loose','blanket',6.05,11.09,flat]])
  tub.serve(['Dyer','Striped linen','Peasant',2.47,9.02,'Every single fingernail on his hands is stained a different shade of blue.',{appearance:'B'}],
    '“I’ve been fighting this sheet for six hours. Crank it through the wringer while I count to ten.”',
    [['Crank the wringer handle for him.','roller','His count of ten stretches into eleven minutes, and he pays you in small change stained blue as his hands.','The sheet is already sliding back into the vat.',fee(11,4)],
      ['Tell him the salt goes in first. [Science]','salt','The blue dye sets clean—along with the shirt he used to stir the vat. He shares supper while it dries.','Looks like he owes the next guy down the line a shirt.',{heal:3,minutes:9},work('science',42)]])
  const scale=openHouse('dowry','East Side · The family scale','arcade',1,[-2,5,12,8],'east-side',north)
  scale.wall('low',-.76,8.93,'u',['boards','boards'])
  scale.furnish([
    ['drop','curio',.47,6.72,desk,'Wedding chest','Each liquor bottle wears a lace doily, and the largest cover is hemmed in mourning black.'],
    ['bin','sacks',3.19,6.89,pile],['pie','lunch-u',7.47,9.94,desk],['glass','pot-stove',6.92,6.63,bulb()],
    ['hook','tripod',4.83,8.87,shade],['table','diner',.47,10.33,bar]])
  scale.serve(['Bottle nurse','Dry pounds','Vest',6.47,8.44,'She keeps a stub of tally chalk tucked behind each ear.',till({rotGut:2,beer:2},34)],
    '“Each family brings a bottle to the wedding, and we weigh it at the door so nobody cheats when it’s time to settle up.”',
    [['Buy the lightest bottle on the shelf. ($5)','lace','Somebody already took a healthy swig out of this one—a nice, long swig.','“That family still owes my sister six full ounces.”',{caps:-5,bag:{beer:1}}],
      ['Deduct the weight of the lace cover. [Barter]','tare','An aunt with a booming voice declares the marriage saved, and they split the difference with you.','A neat little pile of stripped lace grows beside the scale.',{caps:8,standing:{families:1}},work('barter',36)]])

  const l=openHouse('baffle','Behind the Club · Pump gallery','works',-1,[-2,5,14,8],'keys',[8.2,16.03,.55],foot)
  l.wall('bank',.76,5,'v',['rust','rust','rust'])
  l.wall('pipe',5.83,10.67,'u',['tin','patch'])
  l.furnish([
    ['heat','standpipe',-.67,7.02,shade],['floor','oil',.31,9.56,flat],
    ['trap','rotary-pump',4.52,7.39,bulk,'Pneumatic pump','Dancehall music rattles up through the pump gasket, every fourth note running a little flat.'],
    ['bowl','fan-shroud',6.59,7.16,desk],['light','blue-light',9.47,6.45,bulb(.86)],['rest','seat',8.94,9.46,chair]])
  l.serve(['Pipe hand','Dance floor','Jacket',3.07,9.04,'A brown waterline stains straight across the pockets of his coveralls.',{appearance:'B'}],
    '“Ever seen a dance floor bounce up and down? Get over here and grab that lever.”',
    [['Keep the dance floor moving for half an hour.','pump','You walk off with twelve bucks and a raging thirst.','The band upstairs has switched to something mercifully slower.',fee(30,12)],
      ['Bleed the pump right on the downbeat. [Repair]','beat','Two dancers upstairs hit their heels in perfect sync, and someone rains a handful of caps down the grating.','He’s inked all four beats straight across his knuckles.',{caps:8,xp:11},work('repair',42)]])
}
