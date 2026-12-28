// III. The barber overlooks the haul. The bond hall is on Second.
// East Side presses face west to the arms dealers across Virgin Street.
// Use a different physical entrance for each way into the strong room.
import {banker,feeSlips} from './signatures.mjs'
import {west,east,north,south} from '../districts/street.mjs'
import {materials} from '../districts/blocks.mjs'
import {flat,low,light,yes,no,weapon} from '../author.mjs'
import {any,all} from '../lines.mjs'
import {quarter,desk,shade,upright,bulk,bulb,left,top,right,foot} from './plans.mjs'
import {job,pocket} from './counter.mjs'

function inscription(root){
  pocket(root,{pattern:'Dumbwaiter chime',escort:'Biometric gala pass',facsimile:'Underwriting signature · facsimile',
    case:'Insurer’s case · stamped shed mile',tracing:'Exemption list copy · no street index',
    'bank-wire':feeSlips,buyers:'South freight · buyer list',
    'repo':'Repo Foreclosure Writ','lot-key':'Caleb’s pen key',pipe:'Smuggler’s fall',
    'paid-count':'Joint warehouse inspection','clip':'A little voice under the table'})
  job(root,'escrow','Sierra Escrow & Trust','A bank built over a drain. A supper laid over a bank.',[
    ['Find the barred load. The shoe buyer heard a noise at the tail light.',yes('night-over')],
    ['Enter the serving cage, get the gala lift moving or try the hot drain.',yes('drum-open')],
    ['Seat the cylinder against the drum or try the brass plate outside.',yes('case-die')],
    ['Get clear. A drill bell, a skylight and a ceiling relay.',yes('clear-bank'),yes('case-die')]
  ],{plate:'The fire plate gave up the number. No way of proving who bought it.',
    drum:'A number and a stretch of highway out of New Reno. Look at the buyer list in daylight.'})
}

export function trust(root,reg,link){
  inscription(root)
  const {lane,hall,way,amend}=quarter(root,reg,'reno',link)
  const v=amend('reno')
  v.m.title='New Reno · Virgin Street'
  v.task('stalled','Wagon on blocks','Flowers tied to the bumper. A lamp on the flatbed behind it keeps going on and off.','Look behind')
  v.task('freight-goods','Parcels for the south','The first stamp has the bank’s name on it. All the rest have been covered in shoe black.','Read')
  v.talk('heel','Shoe buyer','Virgin Street','Peasant',4.1,10.46,'His left cuff is missing.',{ai:'flee',dir:2})
  const rush=all(yes('delivery'),no('night-over'))
  for(const [id,u,y,skin,faction,weaponId] of [
    ['weight',1.62,15.18,'Jacket','wright','huntingRifle'],['cut',11.52,11.19,'Combat','sylvia','plasmaPistol'],
    ['bar',4.8,17.91,'Leather','underwriters','smg10']])
    v.talk('night-'+id,'Truck escort','Crossfire',skin,u,y,'Covering the truck from a different angle.',{
      when:rush,faction,ai:'guard',hp:45,dir:id==='cut'?4:1,...weapon(weaponId,3,20,60)})
  const c=lane('commercial','New Reno · Commercial Row',{surface:'street',main:12,cross:6})
  c.block('gun','property',-3,4,materials.trade)
  c.block('loom','grease',9,5)
  c.block('shop','baths',9,16,materials.home)
  c.wall('red',-4,15,'u',['posters','shutter'])
  c.furnish([
    ['box','comm-box',5.41,8,bulb(),'Exchange','One red cord between two ordinary jack sockets. The cashier has the change.','Listen'],
    ['car','red-car',-.37,16.84,bulk,'Demonstrator','They buy ammunition by weight and sell it by the hole.'],
    ['side','tyre',1.81,16.3,low],['still','oil',10.63,11.05,flat],['sign','red-column',2.91,10.14,bulb()]])
  c.local('guns','Dealer','Arms','Jacket',.15,10.8,'“No samples. That’s what the red one used to be.”',
    [190,60,{fmj223:7,ammo:8,pistol:1,leather:1,shot:1}],{appearance:'D',...weapon('pistol',2,18,62)})
  c.finish(5,12)
  const eastSide=lane('east-side','New Reno · East Side print works',{surface:'gravel',cross:3,main:13})
  eastSide.block('house','parlour',-4,4)
  eastSide.block('shop','bonded',8,5,materials.trade)
  eastSide.block('family','bunkpair',-3,17)
  eastSide.furnish([
    ['bed','press',10.16,16.97,bulk,'Wright press','There is a bare patch where a second press stood. Torn ballots, reused for packing.','Inspect'],
    ['letters','files',9,16.28,shade],['rack','work-bench',11.62,17.28,desk],['ink','oil',8.6,17.41,flat],
    ['pole','drive-light',6.66,9.44,shade],['stubs','receipt',3.58,11.66,flat]])
  eastSide.lamp('late',10.44,16.04)
  eastSide.finish(5.21,13.4)
  const court=lane('second','New Reno · Second Street',{surface:'street',cross:4,main:12,half:2})
  court.block('gym','boxing',-3,4)
  court.block('shark','jackpot',8,4)
  court.block('news','parcels',-4,16,materials.trade)
  court.furnish([
    ['entry','call-bell-standard',6.68,9.43,bulb(),'Side door','Two tickets punched with the same number. One keeps the stub. One keeps the person.','Ring'],
    ['cover','cabriolet',9.8,16.54,{...bulk,foot:[123,45]}],['trip','torn-tree',14.2,14.38,shade],
    ['seat','hall-bench',13.19,15.45,desk,'Crowd bench','A penny under each leg. Somebody stole two in the night and the whole row fell over.'],
    ['lamp','town-light',1.96,9.11,bulb()],['rug','cocoa-rug',10.61,9.7,flat]])
  court.task('gym-board','Third round','The line for the heavyweight is marked with a cross.','Read')
  court.finish(3.6,11.85)
  way('reno',west,'commercial',east)
  way('reno',east,'east-side',west)
  way('reno',north,'second',south)

  const b=lane('bonds','New Reno · Bond exchange',{surface:'public',cross:3,half:2})
  b.block('bond','charter',8,4)
  b.block('marble','hearing',-3,4)
  b.block('laundry','laundry',-3,17,materials.trade)
  b.furnish([
    ['seal','hazard-board',6.04,8.52,bulb(),'Brass fire plate','Rub off the soot with a wet thumb. They even insured the front of the building.','Read'],
    ['hook','hoisting-hook',4.35,17.04,shade,'Cash hook','Two slips caught under the jaw. A private delivery goes up with the onions.','Compare'],
    ['line','cantilever-beam',4.44,16.91],['mail','posters',11.25,16.48],
    ['valet','seat',7.16,14.85,low],['rose','planter',7.33,9.42,shade],
    ['gate','cabriolet',10.25,15.64,bulk],['spill','oil',10.63,15.94,flat]])
  b.task('valet','Dispatch chair','They hired a man to sit here, face the door and take names for the freight desk.','Pass list','bonds-list')
  b.talk('porter','Coat check','War-bond gala','Jacket',.49,10.8,'He checks his pocket after every hand he shakes.',{dir:1,appearance:'A'})
  b.lamp('day',2.96,8.65,'drive-light')
  b.finish(3.52,12)
  way('second',east,'bonds',west)
  way('east-side',north,'bonds',south,4)
  const rooms=hall('upstairs','The rooms over Sierra Escrow','suite',1)
  rooms.wall('blind',4,5,'v',['boards-end'])
  rooms.wall('short',4,10.8,'v',['boards-end'])
  rooms.furnish([
    ['bunk','field-bed',1.7,6,desk,'Single bed','The blanket has been folded back an inch on the left. Someone sits here to take her boots off.'],
    ['lamp','oil-light',.36,6.22,bulb()],['table','plank-table',7.23,7.38,desk,'Two settings','A third knife goes across the butter. A spare plate sits on the windowsill.','Wait'],
    ['rail','kitchen',3.11,11.37,upright,'Stove rail','One sock turned inside out so the knots won’t chafe a heel.'],
    ['onion','potting-bed',6.54,5.52,desk],['onions','planter',8.41,5.5,upright],['light','oil-light',9.44,5.52,bulb()],
    ['cover','low-table',9.03,11.75,desk],['meal','lunch',9.13,11.75,{...flat,offset:[0,-22]}],
    ['chair','red-chair',7.69,6.82,shade],['chime','speaking-tube',-.98,11.74,bulb(),'Dumbwaiter','The hammer rings twice as the chain comes up. A sour little note on the way down.','Try it']])
  rooms.talk('rent-room','Lindqvist','Underwriting','Vest',6.31,8.04,'A clean shirt. Something dark in the seam of the cuff.',
    {hp:42,dir:2,faction:'underwriters',when:yes('room-host'),onDeath:{set:{'beatrice-dead':true}},...weapon('pistol',1,15,61)})
  rooms.talk('una','Una','A sack of onions','Skirt',8.8,7.95,'She keeps picking at the knot where the twine broke.',{
    dir:4,ai:'flee',when:yes('delivery'),onDeath:{set:{'una-gone':true}}})
  rooms.finish(2.05,9)
  way('bonds',[3,16,.6],'upstairs',left,1,{require:[yes('delivery'),'There is no light over the laundry. No truck has come from the north.']})

  const lobby=hall('escrow','Sierra Escrow · The war-bond hall','marble',0)
  lobby.wall('row',.6,8,'u',['post-u','post-u'])
  lobby.on('hold','fluted-bronze-grille',8.3,10,upright)
  lobby.furnish([
    ['beak','podium',.45,6.85,upright,'Underwriters’ lectern','A long mirror in the top reflects the hands of the customer.','Inspect'],
    ['relay','call-bell-standard',5.79,6.8,bulb(1),'Chandelier brake','One brass arm traces the cord to a ceiling cutout over the lift.','Release'],
    ['cart','clean-steel-desk',9,5.87,desk],['ledgers','files',8.98,6.04,{...flat,offset:[0,-31]}],
    ['box','switchboard',-.87,11.35,upright,'Drill board','A slip for every guest who passes the rostrum. Two ways to empty the room.','Call'],
    ['look','planter',10.21,6.17,shade],['shut','grey-cage',7,11.16,upright],
    ['print','register',3.46,11.65,desk,'Purchases','Every volunteer has to buy an entire bond. Thumbprints for those who can’t write.','Compare']])
  lobby.talk('voss',banker,'Sierra Escrow & Trust','Skirt',7.39,6.59,'The speed of the adding machine goes up when she smiles.',
    {dir:3,faction:'escrow',hp:34,ai:'flee',onDeath:{set:{'voss-gone':true}}})
  lobby.local('escort','Doorman','Escrow','Combat',9.69,10.3,'“Pass to the desk. Not the vault.”',null,
    {ai:'guard',hp:54,dir:4,...weapon('smg10',5,28),faction:'escrow'})
  lobby.finish(4.51,9.13)
  way('bonds',[6.7,10.77,-.7],'escrow',left,1,{returning:[no('shutters'),'The security grille is down. The drill board has a speaker.']})
  const safe=hall('drum','Sierra Escrow · Number room','clean',-1,[-2,5,12,8])
  safe.wall('reserve',3,5,'v',['sockets','sockets'])
  safe.wall('east',5.9,10,'u',['sockets-u','sockets-u'])
  safe.furnish([
    ['motor','turbine-can',.93,6.44,bulk],['panel','dial-panel-u',.07,10.44,bulb(),'Inspector’s coil','You can leave the lift where it is if you don’t mind taking the stairs.','Sample'],
    ['spindle','winder-wheel',6.34,7.76,bulb(.78),'Case drum','Shallow slots for the edge of a cylinder. The scale reads whole streets.','Seat plate'],
    ['file','clean-desk',7.91,5.98,desk],['writ','files',7.22,5.56,shade,'Property claims','The teeth at the bottom fit an armory lock.','Pull'],
    ['window','monitor-wheel',3.02,11.56,desk],['bulb','red-pilot-light',9.1,6.04,bulb(.56)]])
  safe.finish(4.2,9.25)
  way('escrow',right,'drum',left,1,{require:[yes('gala-clear'),'The plate needs both a live pass and a copy of the signature.']})
  const lift=hall('pantry','Sierra Escrow · Pantry lift','cellar',0,[-1,5,10,7])
  lift.wall('staff',3,5,'v',['common-brick'])
  lift.furnish([
    ['pans','prep-table',1.69,5.64,desk],['pin','reel-table',5.39,6.28,desk,'Serving cage','A thumb has worn a groove into the low note. Someone played it every day.','Ring'],
    ['roast','kitchen',7.82,7.14,upright],['bin','boxes',2.45,10.98,upright],
    ['bar','steel-slat-barrier',5.54,7.96],['lock','yellow-board',.06,6.1,bulb(),'Kitchen accounts','BEEF entered twice, CROSSCUT once. The bones go back to the landlord.'],
    ['lamp','square-lamp',7.78,10.98,bulb()]])
  lift.finish(4.42,9.04)
  way('upstairs',[.09,10.28,.61],'pantry',[.26,9,2.86],1,{require:[yes('chime'),'There’s a bell by the stove. The cage won’t come up until you ring back.']})
  way('pantry',[7.74,9.18,-.27],'drum',foot,1,{require:[yes('lift'),'Operate the serving cage first.'],
    returning:[no('shutters'),'The cage is jammed. The lobby lift is on the other side.']})
  const sluice=hall('outfall','Flooded approach · The hot side','cellar',-1)
  sluice.wall('dyke',1.54,7.57,'u',['safety-u','safety-u'])
  sluice.wall('bath',1.54,10.71,'u',['safety-u','safety-u'])
  for(let u=-1;u<=10;u++)sluice.floor(u,9,'pool-side')
  sluice.furnish([
    ['chain','hand-valve',7.9,8.33,shade,'Hot grille','A coat button has melted into the catch. A breath of warm air every time you open the gap.','Listen'],
    ['beach','stones',1.19,10.88,flat],['iron','small-barred-casement',7.72,6.43],
    ['mark','red-pilot-light',.04,7.26,bulb(.59)],['cool','standpipe',9.66,11.99,upright]])
  sluice.at('drain-rat','Grate rat','Nest','Rat',8.31,10.66,undefined,{faction:'creature',ai:'hostile',hp:10,xp:9,dir:4,scale:.79,when:yes('pipe-nest')})
  sluice.at('drain-sting','White claw','Nest','Radscorpion',5.69,9.2,undefined,{faction:'creature',ai:'hostile',hp:19,xp:15,dir:3,scale:.76,when:yes('pipe-nest')})
  sluice.finish(.7,8.8)
  way('commercial',south,'outfall',left,4)
  way('outfall',right,'drum',[8.99,8.55,-.25],3,{require:[yes('grille'),'Steam and teeth. Try the hot grille.'],
    returning:[no('shutters'),'The drain is shuttered. Take the lift.']})
}
