// New Reno beyond the survey grid. Commercial Row is west of the strip,
// houses and press are east of it. Keep the shipment gates on the original
// three Escrow approaches. No way down from an adjoining cellar.
import {north,south,east,west} from '../districts/street.mjs'
import {flat,low,yes,no,weapon} from '../author.mjs'
import {all} from '../lines.mjs'
import {quarter,bar,desk,shade,bulb,upright,bulk,left,right,top,foot,rail} from './plans.mjs'
import {job,pocket} from './counter.mjs'

export function neon(root,reg,connect){
  const {amend,lane,hall,way}=quarter(root,reg,'reno',connect)
  pocket(root,{'loaded-dice':'Loaded Dice','lot-ticket':'Claim check · Lot Fourteen','float-key':'Camera cabinet tag','day-book':'Auction terms',
    'spur-note':'Red transformer seal','spur-lot':'Bonded medicine · Redding','watch-chain':'Waltz number',
    'shaft-code':'Sierra service sequence','hit-orders':'Escrow orders · signed','laundry-pass':'Ticket · Baths stairs'})
  job(root,'piano','One piano, four men','At the Shark the freight comes in from underneath.',[
    ['Find the dock behind Second Street.',yes('keys-out')],
    ['Clear the gap to the street gate. Buyers can take back an open lot.',yes('lot-done')]
  ],{sold:'The lot went to the highest bid.',free:'The piano crew got through the street gate.',
    lost:'The buyers were waiting on the sidewalk.'})
  job(root,'spur','One sealed load','Pick it up at Redding. A seal pays better than a fever.',[
    ['Present Sylvia’s marker at the company siding.',yes('spur-loaded')],
    ['Decide who gets the crate.',yes('spur-closed')]
  ],{sealed:'The red seal came back intact.',opened:'The medicine went to the clinic.'})
  // Virgin · the last bar on the road and the shoe trade.
  const v=lane('bottles','Virgin Street · Southbound',{surface:'ash',main:11,cross:5,half:2,spur:'north'})
  v.block('hotel','lodgings',-3,4)
  v.block('store','mender',9,6)
  v.block('last','draught',7,16)
  v.task('last-cold','Glassed-in cooler','A card says: buy a cold beer, return the cold.','Shake')
  v.story('hotel-clothes','A half-made bed','Every second spring has a strip of linen around it. No two strips match.')
  v.furnish([['prom','cabriolet',-.25,15.34,bulk],['tyre','tyre',-1.74,16.36,low],['ash','oil',-1.5,15.75,flat],
    ['keg','tapped-barrel',6.21,8.52,shade,'Tip for the band','A slit in the top. Someone has just tipped them a button.','Offer'],
    ['arch','red-column',7.71,10.04,bulb()],['chair','hall-bench',1.82,7.52,desk]])
  v.local('pour','Publican','Last chance','Skirt',6.48,14.92,
    '“Hang on to your glass. You’ll need it if you want to leave.”',[97,52,{beer:3,soda:1,rotGut:2,whiskey:2}])
  v.finish(3,11.72)
  way('reno',south,'bottles',north)
  const heels=hall('soles','Virgin Street · The cobblers','suite',0,[-1,5,11,8])
  heels.furnish([['bench','tool-bench',1.4,6.18,bulk],['rack','racks',4.14,6.66,desk],
    ['last','work-bench',7.28,8.52,bulk,'Tools for the trade','Two small brass heels screwed to the last. A little knife will lift them.','Lift'],
    ['seat','stool',6.18,8.8,low],['papers','receipt',6.75,10.47,flat],['cord','bent-lantern',3.44,7.28,bulb()]])
  heels.local('stuff','Shoemaker','Repairs','Peasant',2.19,9.41,
    '“I pay per pair. You run into an awful lot of singles here.”',[32,46,{rubberBoots:1,leather:1,rope:1}])
  heels.finish(4.72,10.25)
  way('bottles',west,'soles',[8.82,10.34,-.26])
  // Commercial · two sides of the military resale trade.
  const pawn=hall('pledges','Commercial Row · The pawn counter','arcade',0)
  pawn.wall('shelf',6.07,5,'v',['boards-end','boards-end','boards-end'])
  pawn.furnish([['glass','trade-line-right',2.84,8.06,bulk,'Pledge slips','Five lots, all parts of the same regulator. There’s a stain under the new number.','Inspect'],
    ['pile','toolchest',.41,6.26,bar],['arm','empty-box',3.15,6.36,desk],['cradle','sacks',4.84,6.4,desk],
    ['light','callbox',7.43,10.84,bulb(),'Radio order desk','A long distance operator who doesn’t like the daylight shift.','Call'],
    ['cot','mattress',8.36,6.62,desk]])
  pawn.talk('souvenir','Corporal McAllister','Private business','Jacket',8.45,8.87,
    'Six pieces of a suit of armor in six different windows. He’s folded all the claim tickets in half.',{
      when:yes('hale-south'),...weapon('pistol',2,18,71),appearance:'C',hp:53,faction:'holdouts'})
  pawn.finish(5.95,11)
  way('commercial',[2.47,9.96,-2.76],'pledges',foot)
  const room=lane('induction','Commercial Row · Van Graff yard',{main:13,cross:2,surface:'apron',via:'east'})
  room.block('counter','guard',-3,5)
  room.block('gear','inverter',8,5)
  room.block('trade','grocer',8,16)
  room.wall('back',-2,15.17,'u',['safety-u','safety-u'])
  room.furnish([['still','motor',4.66,8.59,desk],['unload','tip-wagon',5.22,10.18,bar],
    ['tape','lever',3.45,8.26,bulb(),'Bonded carriage','The seal’s outside the scale cage. It’s warm enough to press with a thumb.','Inspect'],
    ['flare','drive-light',6.98,9.24,bulb()],['print','treadmill',5.45,15.82,desk],['ash','burnt-gear',1.52,16.68,low]])
  room.talk('sylvia','Sylvia Van Graff','Freight','Vest',.67,10.79,
    'The lining of her jacket is scorched along the pocket where the change goes.',
    {...weapon('plasmaPistol',3,20,74),dir:2,hp:50,faction:'van-graff'})
  room.local('hardware','Floor man','Power cells','Leather',8.01,14.34,
    '“If it glows when it hits the floor it’s my fault. If it glows when it hits somebody, yours.”',
    [270,74,{smallCell:10,fusionCell:6,plasmaPistol:1,metal:1}],{faction:'van-graff'})
  room.finish()
  way('commercial',west,'induction',east)
  // East Side · work and living in the same street.
  const ink=lane('wrights','East Side · Wright kitchens',{surface:'street',main:11,cross:5,via:'west'})
  ink.block('family','parlour',-4,5)
  ink.block('small','casal',9,6)
  ink.block('plant','winder',7,16)
  ink.furnish([['bed','press',1.86,14.86,bulk,'Type chase','One clean edition will go in a tin box. The rest in a straw box covered in grease.','Set'],
    ['leaves','files',.31,15.31,low],['sign','signal',2.93,14.52,shade],['burn','pot-stove',6.12,7.02,bulb()],
    ['dye','oil',5.53,6.81,flat],['seat','backless',7.77,8.2,shade]])
  ink.talk('wright-run','Wright runner','Election sheets','Leather',3.06,12.67,
    'The type is still wet. He hasn’t touched the ballots.',{...weapon('pistol',1,9,55),faction:'wrights'})
  ink.finish()
  way('east-side',east,'wrights',west)
  // Second · the public steps and two different doors to the ring.
  const crowd=lane('outcry','Second Street · The house steps',{surface:'public',main:12,half:2,cross:4})
  crowd.block('press','parcels',-4,4)
  crowd.block('gaming','club',8,5)
  crowd.block('out','lodgings',8,17)
  crowd.furnish([['service','metal-step-and-rail',.86,15.32,bulk,'Staff stair','A lot of people will come out of the gym at once. The stair goes down to the pens.','Listen'],
    ['gold','red-column',.33,14.8,bulb()],['tag','files',6.09,8.06,low],
    ['posts','hall-bench',5.62,15.25,desk],['shade','tree',3.36,7.72,upright]])
  crowd.local('boy','Program seller','Gym door','Jacket',5.87,13.14,'“The man who wins has a red mark by his name. I put it on after.”')
  crowd.finish()
  way('second',north,'outcry',south)
  const ring=hall('weighing','Jungle Gym · Weigh-in','suite',0,[-3,5,15,9])
  ring.wall('ropes',1.23,7.6,'u',['rail','rail','rail','rail'])
  ring.wall('ropes-end',7.22,7.61,'v',['safety-v'])
  ring.furnish([['chair','stool',1.19,9.27,low],['stool','stool',6.18,10.03,low],
    ['board','tester',-.41,6.64,desk,'Heavyweight scale','A small X next to the word HOUSE. The man in a straw hat has his shoe on the scale.','Enter','weighing-board'],
    ['bell','call-bell-standard',1.76,6.71,bulb()],['ticket','podium',9.8,10.45,desk,'Exit count','Three hundred and two seats. Two hundred ivory tickets. One hundred and two passes.','Collect'],
    ['ladder','bucket-lid',3.1,11.31,low]])
  ring.local('man','Second','Seconds','Peasant',3.37,10.34,'“Take your head back a little. I paid to have that rope cleaned.”')
  ring.finish(4.34,12.56)
  way('second',west,'weighing',right)
  way('outcry',west,'weighing',top)
  // Four entertainments with independent entrances from the public road.
  const pool=hall('deadpool','Dead-Pool Pit','arcade',-1,[-2,5,14,8])
  pool.wall('cash',6.7,5,'v',['common-brick','common-brick','common-brick'])
  pool.furnish([['game','card-table',2.24,7.46,bulk,'First fire','Four little houses. There’s a weight in the base of the west one.','Wager'],
    ['lamp','jukebox',-.53,6.2,bulb()],['reel','lever',5.3,6.67,shade,'Crier line','There is a clearinghouse input and an auxiliary input marked STREET.','Rig'],
    ['odds','receipt',2.25,8.35,flat],['empty','worn-chair',3.32,8.21,shade],['bag','safe',8.54,6.96,desk],
    ['high','screen',9.55,11.02,bar]])
  pool.talk('pit-boss','Pit boss','Fire insurance','Jacket',4.44,9.22,
    'He winces each time one of the four lights goes out.',{...weapon('pistol',2,32,70),faction:'pit'})
  pool.finish()
  way('outcry',north,'deadpool',foot)
  const strip=hall('floor-show','The fast brass','suite',0)
  strip.wall('rim',.06,8.26,'u',['rail','rail','rail'])
  strip.furnish([['beat','jukebox',1.14,6.37,bulb(),'The drummer’s foot','A spring that will run all night if you keep your foot over it.','Wind'],
    ['pipe','lunch',3.16,6.27,flat],['wind','stool',4.09,7.44,low],['pad','lounge-seat',6.94,7.53,bulk],
    ['tub','trade-line-right',6.79,11.17,bulk],['jar','bottles',9.12,10.27,shade]])
  strip.local('tempo','Cornet','Remaining brass','Peasant',3.45,6.73,'“They took two men to play one job south of the river. I do theirs and two of mine.”')
  strip.finish()
  way('bottles',east,'floor-show',left)
  const book=hall('ivory','The ivory room','marble',1)
  book.furnish([['back','card-table',2.37,10.62,bulk,'A public table','Three blue chips for a dollar. Two dollars for a white chip. White chips only.','Buy in'],
    ['front','card-table',6.96,6.72,bulk],['ease','lounge-seat',8.66,6.59,desk],['seat','backless',3.43,10.48,shade],
    ['left','red-column',1.06,6.74,bulb()],['rack','safe',1.8,6.36,bar],['bowl','stool',7.77,11.18,shade]])
  book.local('chips','Banker','The public table','Vest',5.09,9.1,'“You can take your debt with you. We have a branch in every town.”')
  book.finish()
  way('outcry',east,'ivory',left)
  const backroom=hall('booth','Camera room','works',0,[-1,5,12,8])
  backroom.wall('flash',3.62,5.1,'v',['boards-end','boards-end','boards-end'])
  backroom.furnish([['camera','small-screen',.23,8.03,shade,'Photographic receipts','There’s a camera trained on a rack of numbered clothes.','Inspect'],
    ['locker','green-locker',7.92,6.68,desk,'Camera locker','Turn the little brass key. One article per slip.','Reclaim'],
    ['light','signal',6.52,6.08,bulb()],['return','hanger',7.97,10.94,desk],['mat','blanket',2.82,11.07,flat]])
  backroom.finish()
  way('deadpool',right,'booth',left)
  way('ivory',top,'booth',foot)

// A short load behind the club. The cage doors and the street gate
  // are different fixtures. The dock also has a stair to the public steps.
  const club=hall('shark','Shark Club · Auction floor','marble',0,[-2,5,14,9])
  club.furnish([['rostrum','podium',3.89,7.28,desk,'Terms of sale','NO REFUNDS. Below, in pencil, NO RETURNS TO SENDER.','Read'],
    ['bench','hall-bench',1.07,10.33,bar],['aisle','hall-bench',6.61,10.33,bar],
    ['gilt','red-column',6.04,6.27,bulb()],['steps','metal-step-and-rail',8.65,11.72,bulk],['floor','cocoa-rug',3.97,9.28,flat]])
  club.talk('levy','Sale clerk','Bishop’s table','Jacket',6.21,8.13,'He pays the pen boys by the head.',{faction:'bishop'})
  club.finish()
  way('second',[10.48,10.21,-2.19],'shark',[4.3,12.74,.85])
  const pens=lane('keys','Shark Club · The loading dock',{surface:'apron',cross:2,via:'north',main:11})
  pens.block('watch','guard',-4,4)
  pens.block('laundry','laundry',8,5)
  pens.block('pens','bonded',8,16)
  pens.furnish([['street','chain-mesh-swing-gate',-.31,14.92,desk,'Street gate','The outer gate has two chains and one bolt. The upper chain is slack.','Inspect'],
    ['hinge','lever',6.68,15.45,shade,'Pen keys','The brass ones open the cages. The steel one goes to the boss.','Try'],
    ['lot','sacks',4.65,15.67,bar],['haul','loading-ramp',4.79,8.82,flat],['light','drive-light',-.65,15.91,bulb()],
    ['launder','receipt',8.47,9.46,flat,'Steam shift','Separate docket. Two washers, three ironers. They’re down as fixtures.','Read']])
  const crew={when:all(yes('night-over'),no('lot-done')),faction:'crew'}
  pens.talk('caleb','Caleb Greer','Loader','Peasant',5.42,13.72,'The man can tell who’s crossing the dock by sound alone.',crew)
  pens.talk('pen-man','Load checker','Lots and lots','Leather',1.02,9.08,
    'Somebody’s drawn four little faces on his watch crystal. He’s been rubbing it for an hour.',{...weapon('pistol',2,17,59),faction:'bishop'})
  pens.finish(3.69,11.78)
  way('shark',right,'keys',west)
  way('outcry',[1.76,15.24,.52],'keys',north)
  way('keys',south,'second',[3.54,15.76,1.56],1,{require:[yes('shark-gate'),'The bolt slides from this side. Look for the loose chain.'],returning:[yes('shark-gate'),'Try the auction floor.']})
  const office=hall('bishop','Shark Club · The private book','marble',1)
  office.wall('ledger',2.06,8,'u',['boards','boards','boards'])
  office.furnish([['desk','trade-line-right',6.83,8.75,bulk,'Private block','The house wants a personal undertaking on every lot.','Bid'],
    ['blind','lounge-seat',2.47,6.44,bar],['bottle','bottles',4.11,6.36,shade],
    ['burglar','safe',8.65,6.38,bulk,'Two locks','Top drawer, elections. Bottom, burial. Three trips between each.','Lift'],
    ['rail','podium',.22,10.69,bar],['print','receipt',3.81,11.46,flat],['lamp','bent-lantern',6.22,10.63,bulb()]])
  office.talk('bishop-house','Mr. Bishop','Commercial man','Jacket',5.42,7.27,
    'An invitation on his knee. He has written the names of a dozen men across the back.',{...weapon('pistol',2,26,81),faction:'bishop',hp:64})
  office.finish()
  way('shark',top,'bishop',foot,1,{require:[yes('back-room'),'Personal business only. The man at the sale table needs to see your Writ.']})
  const lodging=hall('collector','The collector’s rooms','suite',1,[-2,5,12,8])
  lodging.wall('closet',4.42,10.05,'v',['boards-end','boards-end','boards-end'])
  lodging.furnish([['tin','lunch',1.44,7.22,low,'Sugar tin','PEPPERMINTS. The smell is bitter almond.','Lift'],
    ['cot','mattress',6.03,10.67,desk],['hook','hanger',6.82,6.36,shade],['safe','green-locker',.27,11.46,desk],
    ['light','signal',3.1,6.42,bulb()],['line','bench',1.35,8.22,desk]])
  lodging.talk('almonds','Sal Moretti','Garnishments','Leather',4.18,8.62,
    'A little sugar on his sleeve. He holds the shotgun by the barrel.',{...weapon('combatShotgun',2,20,72),faction:'bishop'})
  lodging.finish()
  way('shark',left,'collector',[8.7,9.11,-.01])
  // Municipal baths, rooms for hire, workers on the other side of the rail.
  const bath=hall('steam','The municipal baths','arcade',0,[-2,5,15,9])
  bath.wall('heat',5.14,5.22,'v',['common-brick','common-brick','common-brick','common-brick'])
  bath.furnish([['game','small-screen',1.02,6.34,desk,'Five card draw','The machine takes money and gives off a low hum.','Sit'],
    ['coil','motor',9.03,6.92,bulk,'The long drain','There’s an extra pipe running out of the boiler. It goes to the surgery.','Listen'],
    ['recover','prep-table',9.24,9.65,bulk,'Clean towels','When there’s no light they boil the dressings on a camp stove.','Ask'],
    ['sit','stool',1.29,8.18,shade],['lamp','drive-light',4.32,6.12,bulb()],['water','oil',7.71,7.76,flat],
    ['launder','hall-bench',4.21,10.88,desk]])
  bath.talk('loser','Retiring mercenary','Last game','Metal',2.26,8.56,
    'His men are keeping a careful tally of what he loses.',{...weapon('pistol',2,36,75),faction:'hire'})
  bath.finish(3.21,12.44)
  way('commercial',[8.35,14.96,.22],'steam',top)
  const rest=hall('towels','Paid rooms over the baths','suite',1)
  rest.wall('bed',3.52,5,'v',['boards-end','boards-end','boards-end'])
  rest.furnish([['map','files',7.73,7.15,shade,'Maps for sale','On the map of the city, every street ends at the bank. A farm has been crossed off in red.','Read'],
    ['cot-a','mattress',.58,7.48,desk],['cot-b','mattress',5.13,6.86,desk],['bench','backless',6.34,10.12,desk],
    ['keys','call-bell-standard',1.12,10.81,bulb(),'Desk bell','These rooms take in guests with a single suit and no forwarding address.','Ring']])
  rest.local('let','Landlady','For hire','Skirt',2.1,9.8,'“You don’t need to give me your name. Just tell me what name to watch out for.”')
  rest.finish()
  way('steam',right,'towels',left)
  const line=lane('east-rail','East Side · Freight laundry',{cross:3,main:11,spur:'south',surface:'ash'})
  rail(line,'line',-3,15.39,16)
  line.block('work','lodgings',-4,4)
  line.block('wash','baths',9,5)
  line.furnish([['shrink','tapped-barrel',2.84,8.53,bar],['brew','pot-stove',7.45,9.53,bulb()],
    ['claim','bench',6.28,15.75,bulk,'Foundry wash','They’ve been putting dirty linen on the train, taking the same load off and charging the customer twice.','Check'],
    ['tub','sacks',5.42,14.62,desk],['carts','tip-wagon',-.97,12.79,bar],['hour','town-light',1.68,8.43,bulb()]])
  line.talk('scorch','Laundry maid','Whites','Vest',4.04,9.92,'A little triangle of skin is missing between the thumb and the forefinger.',{faction:'workers'})
  line.finish()
  way('east-side',south,'east-rail',north)
  way('east-rail',east,'wrights',south)
  amend('siding').furnish([['bill','files',6.64,10.11,flat,'The red seal','Freight for the transformer yard. Under the paper something still smells of ether.','Claim','r-spur']])
}
