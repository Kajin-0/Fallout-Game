import {street,west,east,south} from './street.mjs'
import {flat,light,low,look} from '../author.mjs'

export function redding(root,reg,path){
  const b=street(root,reg,'redding','downtown','Redding · Old Main',{surface:'street',cross:6,half:2})
  b.block('bank','property',-4,5,{roof:'ridge-bend'})
  b.block('doc','waiting',9,5,{roof:'crown-farm'})
  b.block('guest','parlour',-5,16)
  b.block('agents','weigh',9,16,{roof:'corrugation'})
  for(let u=-6;u<15;u++){
    if(u>=4&&u<=8)continue
    b.floor(u,9,'dusty-boardwalk')
    b.floor(u,15,'wide-boardwalk')
  }
  b.lamp('junction',3.55,9.33,'square-lamp')
  b.on('cart','ore-carrier',1.25,14.61,{...low,...look('Ore cart','Someone ground the mining company’s initials off the side, and rust has eaten a hole straight through the iron bottom.')})
  b.on('hoof','hitch',10,15.88,low)
  b.on('sign','square-board',8.56,9.24,look('Gilded tooth sign','A hanging dentist’s sign painted gold, with verdigris creeping inside the carved cavity. The arrow underneath points uphill toward the mine offices.'))
  b.story('bank-case','Closed bank display','Gilded display nuggets still sit behind the dust-coated glass—except one has cracked open to reveal a painted peach pit inside.')
  b.story('guest-couch','Worn lobby couch','A shiny crescent is rubbed into the upholstery right where every gunhand’s holster scrapes against the cushion.')
  b.operate('agents-speaker','Ticket window bell','The push button beside the freight office window has been thumb-worn down to bare brass.',
    'You press the ticket bell. The brass shutter rises three inches and a dented tin tray slides out—nobody’s behind the glass.', ['lunch',10,19,{scale:.7}])
  b.local('pawn','Viola','Pawnbroker','Skirt',-.23,6.49,
    '“I buy gold. I also buy what you bought with your gold.”',[127,58,{shot:1,leather:1,beer:2,flare:1}])
  b.local('pull','Cecil','Dentist','Peasant',11.3,7.39,
    '“Gold fillings keep the gold close to home. For a couple of years anyhow.”',[40,41,{healingPowder:2,shot:1}],{appearance:'A'})
  b.finish()
  games(root,reg)
  arcade(root,reg)
  jail(root,reg)
  parlor(root,reg)
  companies(root,reg)
  mill(root,reg)
  shafts(root,reg)
  path('downtown',west,'tables',[18.4,15.41,-.24])
  path('tables',[3.51,1.5,-2.15],'heights',[1.4,24,.56])
  path('downtown',[12.8,14.86,.56],'arcade',west)
  path('arcade',[19.5,11.5,-.24],'siding',[3.92,1.23,-2.14])
  path('downtown',[6.36,25.2,.71],'sheriff',[5.04,1.33,-2.23])
  path('sheriff',[-10.08,14,2.89],'beds',west)
  path('downtown',[6.34,1.14,-2.11],'offices',south)
  path('offices',west,'headframe',[18.88,14.46,-.24])
  path('headframe',[2.6,12.17,.55],'drift',[4.91,7.94,-2.14],2,{out:'Cage · Dead crosscut',back:'Cage · Stamp mill'})
  path('platform',[-8.4,12.47,2.85],'downtown',east,4)
}

function games(root,reg){
  const b=street(root,reg,'redding','tables','Redding · The Long Odds',{surface:'street',main:15,cross:3,via:'east'})
  b.block('front','club',-3,6)
  b.block('side','draught',3,7,{roof:'ridge-bend'})
  b.block('sleep','lodgings',11,9,{roof:'shingles'})
  b.block('laundry','mender',0,19,{roof:'shingles'})
  for(let u=-3;u<9;u++)for(let v=11;v<=12;v++)b.floor(u,v,'wide-boardwalk')
  b.lay([
    ['piano','jukebox-front',-.35,11.42,{...low,...light(.69)}],['singer','tin-horn',1,12,low],
    ['bench','stacked-trestle',-2.76,13.26,low],['back','auction-chair',-1.83,13.37,low],
    ['stage','red-car',-5,9.21],['wash','shirt-pole',10.07,9.12],
    ['chalk','betting-counter',7,12.63,low],['noon','bottles',7.32,13.18,flat]])
  b.lamp('sign',9.3,11.9,'iron-trade-lamps')
  b.story('front-game','Rigged card table','A leather holdout pocket is sewn underneath the felt—big enough for a cheater to stash spare aces or a small pistol.')
  b.story('sleep-tray','Complimentary supper','The casino’s “free supper” tray holds a rock-hard bread crust, two losing betting slips, and three spotless forks.')
  b.story('chalk','Betting board','Chalked lines list tonight’s odds on the price of brahmin beef, the next mine cave-in, and whether the house band gets paid.')
  b.operate('piano','Nickel floor show','One jukebox button is marked FREE SHOW, with a greasy string tied around it.',
    'You tug the string. A red neon sign flashes to life—and that’s the entire show.', ['flash-red',2,-54,{scale:.83,...light(.93)}])
  b.local('pit','Russell','Floor boss','Jacket',.13,9.27,
    '“We take all kinds of money at these tables—NCR dollars, mining scrip, even IOUs if we know where your mother lives.”',null,{appearance:'C'})
  b.local('soda','Eloise','Barmaid','Vest',6.54,9.05,
    '“One drink for cash, two for winning, three if I catch you crying.”',[82,48,{beer:4,soda:2,iguanaOnAStick:1}])
  b.finish(5.24,14.5)
}

function arcade(root,reg){
  const b=street(root,reg,'redding','arcade','Redding · Exchange arcade',{main:11,cross:1,surface:'street',spur:'north'})
  b.block('grain','grocer',-5,5)
  b.block('boots','mender',3,5,{back:'boards',returning:'boards-end',floor:'boards-floor',roof:'shingles'})
  b.block('weight','bonded',9,5)
  b.block('dent','lodge',6,17)
  b.lay([
    ['load','handcart',9.74,13.09,low],['unload','three-cartons',12.5,14.11,low],
    ['silk','torn-tarp',4.95,9.37,flat],['pay','pay-console',7.39,9.51,{...light(.43)}],
    ['cover','canopy',-3.23,13.34],['bag','sacks',-2.47,14.5,low],['fruit','fruit-and-jars',-3.74,14.14,low]])
  b.on('counterweight','siding-rail',15.88,12.34,{...low,...look('A bonded shipment','Redding’s name is burned into both crates. Someone has cut out the panels that say where they came from.')})
  b.story('boots-roll','Salvaged blue cloth','Two bolts of heavy blue Vault-style fabric sit on the shelf, their yellow trim carefully unpicked—though the stitch holes still show.')
  b.story('weight-count','Imported medicine','The crates are marked “Handle with care.” Somebody used them as a ramp.')
  b.operate('pay','Broken vending box','Someone hammered the coin slot flat, though you can still see the brass latch swinging through a crack.',
    'You give the machine a solid whack, and it spits out a single faded price ticket.', ['receipt',16,18,{scale:.76}])
  b.local('load','Pedro','Freight runner','Jacket',11.71,11.48,
    '“You can buy the sack for a buck. The flour’s already been sold twice.”',[74,42,{rope:1,shovel:1,flare:2}],{appearance:'B'})
  b.local('feed','Bonnie','Market woman','Skirt',-2.42,7.51,
    '“Fresh local Redding produce—just ignore the prewar cannery address still printed under my paper label.”',[67,40,{boxOfNoodles:1,mutatedFruit:1,meatJerky:2}])
  b.finish()
}

function jail(root,reg){
  const b=street(root,reg,'redding','sheriff','Redding · County walk',{main:14,cross:5,surface:'public',via:'west'})
  b.block('cells','property',-2,4,{floor:'plates',roof:'zinc'})
  b.block('desk','guard',6,4)
  b.block('small','hearing',9,11,{roof:'shingles',floor:'boards-floor',back:'boards',returning:'boards-end'})
  b.block('matron','lodge',-5,15)
  b.wall('bars',-1.87,10.8,'u',['link-u','link-u','link-u','link-u',1.58,'link-u'])
  b.wall('side',-2,8.3,'v',['safety-v'])
  b.on('exercise','hall-bench',-.98,9.23,low)
  b.on('wire','hanging-warning-triangle',2.11,10.86,low)
  b.on('cane','callbox',5.24,10.71,{...low,...light(.51)})
  b.story('exercise','Prisoner bench','A dozen short jail sentences are tallied across the bench wood, notched one day at a time with a fingernail or belt buckle.')
  b.story('small-podium','Magistrate’s lawbook','A dark coffee ring stains the cover of Redding’s lawbook—soaked right through the pages all the way to the sentencing chapter.')
  b.operate('desk-radio','Sheriff’s radio','Someone replaced the missing tuning knob with a toy cart wheel, and the speaker cord has been snipped off.',
    'You turn the makeshift knob and the vacuum tubes warm up, locking a green tuning bar onto the south freight depot’s frequency.', ['flow-light',15,-11,{scale:.44,...light(.42)}])
  b.local('law','Austin','Deputy','Leather',7.83,6.89,
    '“The railroad owns the ground under the lockup. If they move us, I hope they wait till the doors are open.”',null,{appearance:'A'})
  b.local('bench','Marie','County relief','Skirt',10.53,14.29,
    '“If you’re looking for the freight-hiring line, it starts down at the train platform. If you’re here to complain about the line, grab a chair.”')
  b.finish(5,13)
}

function parlor(root,reg){
  const b=street(root,reg,'redding','heights','Redding · The dividend steps',{main:13,cross:1,surface:'gravel',via:'east',spur:'south'})
  b.block('high','parlour',-3,4,{roof:'crimson'})
  b.block('higher','garden',6,4,{roof:'crimson'})
  b.block('low','casal',10,12,{roof:'flake-red'})
  b.block('pay','lodgings',-7,14)
  b.block('garden','croft',-2,18,{roof:'shingles'})
  b.lay([
    ['jet','bare-fountain',4.33,10.89],['tree','garden-tree',5.34,8.94],['dry','basin',1.92,11.14,low],
    ['port','shirt-pole',-2.41,15.13],['pots','ceramic-sinks',-1.04,16.09,low],['rack','split-wood',11,17.12,low]])
  b.wall('hedge',-4,11.8,'u',['rail','rail',2,'rail','rail','rail','rail','rail'])
  b.story('higher-dresser','Silverware case','Scraps of real silver sit mounted in cheap fake-gold settings behind the glass—though the brass cabinet locks are genuine.')
  b.story('pots','Shared wash sink','Five different sets of initials are scratched into the single shrinking bar of lye soap beside the sink.')
  b.operate('jet','Lawn fountain','The dry lawn fountain has a brass side valve stamped FIRE.',
    'You crank the fire valve open. One fat, rusty drop plops into the stone basin and spreads a damp ring through the dust.', ['spill',18,19,{scale:.77}])
  b.local('cook','Carolyn','Housekeeper','Skirt',4.36,12.3,
    '“I cook for a miner in the summer, and cook as a widow for the bosses up here come winter. Same hot stove either way.”')
  b.finish()
}

function companies(root,reg){
  const b=street(root,reg,'redding','offices','Redding · Company hill',{surface:'street',main:12,via:'west',cross:4,spur:'south'})
  b.block('west','assay',-4,5)
  b.block('east','weigh',7,5,{back:'boards',returning:'boards-end',roof:'shingles'})
  b.block('mess','mess',9,15,{back:'shutter',returning:'shutter-v',roof:'zinc'})
  b.block('widow','parlour',-5,15,{roof:'zinc'})
  b.lay([
    ['window','betting-counter',2.74,7.18,low],['guest','metal-step-and-rail',6.05,7.05,low],
    ['share','dispatch-map-table',4.4,7.36,low],['stand','brass-lever-crate',3.51,6.14,low],
    ['old','roadster',-5.78,7.42],['new','staff-car',15.2,9.33],['wind','bundled-crates',10.4,10.14,low]])
  b.lamp('clock',7.28,10.35,'plate-light')
  b.story('share','Mine claim map','The inked boundary line between Redding’s rival mines stops dead at a greasy thumbprint, and two different pencils have drawn competing borders past it.')
  b.story('old','Boss’s roadster','There’s no engine under the hood and no battery in the tray, yet the mine boss still keeps a uniformed driver on payroll just to polish it.')
  b.operate('west-balance','Assay scale','A dull bead of test lead sits in the brass assay pan.',
    'You balance the beam, and the needle comes up short of an ounce—someone wedged a thin metal shim under the pivot to shortchange miners.', ['foreman-mallet',27,19,{scale:.49}])
  b.local('fit','Alton','Company outfitter','Jacket',-2.85,7.68,
    '“Neither mining company claims responsibility for that collapsed lower shaft now, though they both made plenty of gold while it was open.”',
    [109,48,{shovel:1,rope:1,wrench:1,flare:3}],{appearance:'D'})
  b.local('foreman','Lena','Freight agent','Vest',9.47,7.57,
    '“We sent out more in scrap iron than ore last month. Better rail rate, too.”')
  b.finish()
}

function mill(root,reg){
  const b=street(root,reg,'redding','headframe','Redding · Stamp mill',{surface:'ore',main:14,cross:5,via:'east',spur:'north'})
  b.block('stamp','hoist',4,5)
  b.block('station','guard',-2,6,{roof:'rib'})
  b.block('weigh','assay',11,7,{roof:'corrugation'})
  b.block('men','bunkhouse',-3,17)
  b.wall('ledge',-6,5.5,'u',['long-basalt-ledge'])
  b.wall('iron',-.7,13,'u',['rail','rail'])
  b.lay([
    ['rail','cantilever-beam',.23,11.81],['head','gallows',2.17,10.72,{scale:1.44}],
    ['cage','grey-cage',2.31,11.23,{...low,scale:.92}],['hook','hoisting-hook',2.28,10.9,{...flat,offset:[0,-64]}],
    ['coal','coal',6.26,16.97,low],['pan','ore-carrier',8.46,14.43,low],
    ['tail','tip-wagon',10.78,14.54,low],['spoil','talus-heap',13.43,17.7],
    ['slag','high-slag-cone',12.31,19.08],['plank','boxes-on-skid',12.5,12.36,low]])
  b.lamp('shift',4.27,10.23,'bent-lantern')
  b.story('cage','Mine hoist cage','Forty tally notches are carved into the iron doorjamb, with a fresh streak of white chalk crossing out the bottom six.')
  b.story('men-bed','Cold bunk','A handful of yellow canary feathers is stuffed under the bare, pillowcase-less mattress—someone’s grim idea of good luck.')
  b.operate('stamp-lever','Ore crusher brake','A tall red iron lever sits stamped NEUTRAL, though every other gear marking has worn completely off.',
    'You ease the lever back. The heavy ore-stamp settles with a groan, shaking a cloud of red rust dust from the brake shoe.', ['burnt-patch',9,25,{scale:.68}])
  b.local('brake','Keith','Hoist operator','Peasant',7.31,10.49,
    '“The lower mine level’s been played out for years, though nobody told the hoist winch—it’s still raring to drop every morning.”',null,{appearance:'A'})
  b.finish(4,14)
}

function shafts(root,reg){
  const b=street(root,reg,'redding','drift','Redding · Dead crosscut',{level:-1,main:12,cross:5,surface:'ore',spur:'north'})
  b.block('sump','spring',-3,6,{roof:'rib'})
  b.block('rest','bolt',8,7,{roof:'zinc'})
  b.wall('north',-4.5,5.17,'u',['long-basalt-ledge',5.5,'long-basalt-ledge','long-basalt-ledge'])
  b.wall('south',-4.5,16.27,'u',['long-basalt-ledge','long-basalt-ledge',3.25,'long-basalt-ledge'])
  b.wall('wall',2.6,5,'v',['hewer-seam','timberless-seam','timberless-seam'])
  b.wall('wing',7.5,5,'v',['basalt-spandrel','timberless-seam','timberless-seam'])
  b.wall('stop',15,7,'v',['cavern-end','timberless-seam','crosscut-joint','cavern-end','timberless-seam','hewer-seam'])
  b.lay([
    ['lift','lift-machinery-pit',4.95,6.35,low],['bell','comm-box',6.47,7.04,low],
    ['seam','forked-ore-seam',14.17,10.09],['loose','loose-ironstone',14.37,11.57,low],
    ['hand','halfshaft',10.73,12.39,low],['rotten','shavings',1.54,14.96,flat],
    ['pit','caved-hole',-2.78,14.74,flat],['barrow','tip-wagon',-4.24,12.79,low],
    ['wood','upright-casket',7.02,15.41,low],['drop','scorch',-2,11.07,flat]])
  b.lamp('halo',4,8.34,'oil-light')
  b.lamp('fire',11.44,11.01,'bent-lantern')
  b.story('seam','Played-out ore vein','The rich dark ore seam pinches out right where the lantern light ends, though hopeful drill holes keep punching deep into barren rock past it.')
  b.story('rest-pack','Empty lunch sack','Three smooth green stones sit inside, each scratched with a letter of a miner’s name—though someone already pocketed the first stone.')
  b.operate('bell','Hoist signal cord','Only one chalked line remains readable on the hoist signal chart: “One pull — still alive down here.”',
    'You yank the cord once. After a long pause, two quick pulls answer from the surface and a red indicator swings out.', ['red-pilot-light',16,-21,{scale:.69,...light(.87)}])
  b.local('post','Stanley','Pump watch','Peasant',2.37,11.16,
    '“They keep me here to count the water coming in. The man who counted it going out quit last winter.”',null,{appearance:'D'})
  b.finish()
}
