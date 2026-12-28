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
  job(root,'escrow','Sierra Escrow & Trust','A bank built over a hot drain—with a quiet dinner laid out right above the vault.',[
    ['Find the stalled cargo truck on Virgin Street; the shoe buyer heard kicking by the tail lamp.',yes('night-over')],
    ['Slip into the Escrow vault via the dumbwaiter, the gala lift, or the flooded drain.',yes('drum-open')],
    ['Seat the cylinder in the case drum—or copy the brass fire plate outside.',yes('case-die')],
    ['Get clear of the locked lobby—check the fire drill board, skylight, or ceiling relay.',yes('clear-bank'),yes('case-die')]
  ],{plate:'The exterior fire plate gave up the case number, though you still can’t prove who bought the contract.',
    drum:'You pulled the case number and the stretch of highway leading out of Reno. Check the buyer list in daylight.'})
}

export function trust(root,reg,link){
  inscription(root)
  const {lane,hall,way,amend}=quarter(root,reg,'reno',link)
  const v=amend('reno')
  v.m.title='New Reno · Virgin Street'
  v.task('stalled','Wagon on blocks','Fresh flowers are tied to the bumper, while a tail lamp on the flatbed behind it keeps blinking on and off.','Look behind')
  v.task('freight-goods','Parcels for the south','The first customs stamp bears Sierra Escrow’s name; every other mark has been smeared over with black shoe polish.','Read')
  v.talk('heel','Shoe buyer','Virgin Street','Peasant',4.1,10.46,'A shoe buyer whose left coat cuff has been ripped clean off.',{ai:'flee',dir:2})
  const rush=all(yes('delivery'),no('night-over'))
  for(const [id,u,y,skin,faction,weaponId] of [
    ['weight',1.62,15.18,'Jacket','wright','huntingRifle'],['cut',11.52,11.19,'Combat','sylvia','plasmaPistol'],
    ['bar',4.8,17.91,'Leather','underwriters','smg10']])
    v.talk('night-'+id,'Truck escort','Crossfire',skin,u,y,'A hired escort covering the stalled truck from the flank.',{
      when:rush,faction,ai:'guard',hp:45,dir:id==='cut'?4:1,...weapon(weaponId,3,20,60)})
  const c=lane('commercial','New Reno · Commercial Row',{surface:'street',main:12,cross:6})
  c.block('gun','property',-3,4,materials.trade)
  c.block('loom','grease',9,5)
  c.block('shop','baths',9,16,materials.home)
  c.wall('red',-4,15,'u',['posters','shutter'])
  c.furnish([
    ['box','comm-box',5.41,8,bulb(),'Exchange','A single red patch cord links two ordinary phone jacks while the cashier pockets the change.','Listen'],
    ['car','red-car',-.37,16.84,bulk,'Demonstrator','A bullet-riddled display car—around here they buy ammo by the pound and price it by the holes.'],
    ['side','tyre',1.81,16.3,low],['still','oil',10.63,11.05,flat],['sign','red-column',2.91,10.14,bulb()]])
  c.local('guns','Dealer','Arms','Jacket',.15,10.8,'“No free samples—that red coupe over there used to be a demo model.”',
    [190,60,{fmj223:7,ammo:8,pistol:1,leather:1,shot:1}],{appearance:'D',...weapon('pistol',2,18,62)})
  c.finish(5,12)
  const eastSide=lane('east-side','New Reno · East Side print works',{surface:'gravel',cross:3,main:13})
  eastSide.block('house','parlour',-4,4)
  eastSide.block('shop','bonded',8,5,materials.trade)
  eastSide.block('family','bunkpair',-3,17)
  eastSide.furnish([
    ['bed','press',10.16,16.97,bulk,'Wright press','A pale patch of dust marks where a second printing press stood; torn election ballots serve as packing paper.','Inspect'],
    ['letters','files',9,16.28,shade],['rack','work-bench',11.62,17.28,desk],['ink','oil',8.6,17.41,flat],
    ['pole','drive-light',6.66,9.44,shade],['stubs','receipt',3.58,11.66,flat]])
  eastSide.lamp('late',10.44,16.04)
  eastSide.finish(5.21,13.4)
  const court=lane('second','New Reno · Second Street',{surface:'street',cross:4,main:12,half:2})
  court.block('gym','boxing',-3,4)
  court.block('shark','jackpot',8,4)
  court.block('news','parcels',-4,16,materials.trade)
  court.furnish([
    ['entry','call-bell-standard',6.68,9.43,bulb(),'Side door','A side bell beside two tickets punched with identical numbers—one keeps the stub, the other keeps the person.','Ring'],
    ['cover','cabriolet',9.8,16.54,{...bulk,foot:[123,45]}],['trip','torn-tree',14.2,14.38,shade],
    ['seat','hall-bench',13.19,15.45,desk,'Crowd bench','A bench propped level on pennies; somebody pried two loose last night and sent the whole row tumbling.'],
    ['lamp','town-light',1.96,9.11,bulb()],['rug','cocoa-rug',10.61,9.7,flat]])
  court.task('gym-board','Third round','The heavyweight match sheet is marked with a heavy chalk X.','Read')
  court.finish(3.6,11.85)
  way('reno',west,'commercial',east)
  way('reno',east,'east-side',west)
  way('reno',north,'second',south)

  const b=lane('bonds','New Reno · Bond exchange',{surface:'public',cross:3,half:2})
  b.block('bond','charter',8,4)
  b.block('marble','hearing',-3,4)
  b.block('laundry','laundry',-3,17,materials.trade)
  b.furnish([
    ['seal','hazard-board',6.04,8.52,bulb(),'Brass fire plate','Wipe the soot off with a wet thumb—Sierra Escrow even took out fire insurance on its own facade.','Read'],
    ['hook','hoisting-hook',4.35,17.04,shade,'Cash hook','Two delivery slips hang from the iron hook; private bank cargo goes upstairs hidden with the onions.','Compare'],
    ['line','cantilever-beam',4.44,16.91],['mail','posters',11.25,16.48],
    ['valet','seat',7.16,14.85,low],['rose','planter',7.33,9.42,shade],
    ['gate','cabriolet',10.25,15.64,bulk],['spill','oil',10.63,15.94,flat]])
  b.task('valet','Dispatch chair','A velvet chair set facing the bank doors—they pay a runner just to sit here logging names for the freight desk.','Pass list','bonds-list')
  b.talk('porter','Coat check','War-bond gala','Jacket',.49,10.8,'The gala coat-check clerk pats his pocket nervously after every single handshake.',{dir:1,appearance:'A'})
  b.lamp('day',2.96,8.65,'drive-light')
  b.finish(3.52,12)
  way('second',east,'bonds',west)
  way('east-side',north,'bonds',south,4)
  const rooms=hall('upstairs','The rooms over Sierra Escrow','suite',1)
  rooms.wall('blind',4,5,'v',['boards-end'])
  rooms.wall('short',4,10.8,'v',['boards-end'])
  rooms.furnish([
    ['bunk','field-bed',1.7,6,desk,'Single bed','The blanket is folded back an inch on the left—someone always sits right here to unlace her boots.'],
    ['lamp','oil-light',.36,6.22,bulb()],['table','plank-table',7.23,7.38,desk,'Two settings','Dinner is set for two, with a third butter knife laid sideways and a spare plate perched on the windowsill.','Wait'],
    ['rail','kitchen',3.11,11.37,upright,'Stove rail','A darned wool sock hangs inside out over the stove rail so the knots won’t rub a blister.'],
    ['onion','potting-bed',6.54,5.52,desk],['onions','planter',8.41,5.5,upright],['light','oil-light',9.44,5.52,bulb()],
    ['cover','low-table',9.03,11.75,desk],['meal','lunch',9.13,11.75,{...flat,offset:[0,-22]}],
    ['chair','red-chair',7.69,6.82,shade],['chime','speaking-tube',-.98,11.74,bulb(),'Dumbwaiter','The dumbwaiter hammer rings twice coming up, then drops with a sour low clank going down.','Try it']])
  rooms.talk('rent-room','Lindqvist','Underwriting','Vest',6.31,8.04,'Beatrice wears a crisp clean shirt, though a dark stain lingers in the cuff seam.',
    {hp:42,dir:2,faction:'underwriters',when:yes('room-host'),onDeath:{set:{'beatrice-dead':true}},...weapon('pistol',1,15,61)})
  rooms.talk('una','Una','A sack of onions','Skirt',8.8,7.95,'Una sits picking quietly at the knotted twine on a sack of onions.',{
    dir:4,ai:'flee',when:yes('delivery'),onDeath:{set:{'una-gone':true}}})
  rooms.finish(2.05,9)
  way('bonds',[3,16,.6],'upstairs',left,1,{require:[yes('delivery'),'No lamp burns above the laundry—no freight truck has arrived from Redding yet.']})

  const lobby=hall('escrow','Sierra Escrow · The war-bond hall','marble',0)
  lobby.wall('row',.6,8,'u',['post-u','post-u'])
  lobby.on('hold','fluted-bronze-grille',8.3,10,upright)
  lobby.furnish([
    ['beak','podium',.45,6.85,upright,'Underwriters’ lectern','A narrow mirror inset along the lectern’s rim reflects every customer’s hands.','Inspect'],
    ['relay','call-bell-standard',5.79,6.8,bulb(1),'Chandelier brake','A brass release lever connected by wire to a ceiling hatch directly above the vault lift.','Release'],
    ['cart','clean-steel-desk',9,5.87,desk],['ledgers','files',8.98,6.04,{...flat,offset:[0,-31]}],
    ['box','switchboard',-.87,11.35,upright,'Drill board','A fire-drill switchboard holding a card for every guest past the podium—two distinct ways to clear the room.','Call'],
    ['look','planter',10.21,6.17,shade],['shut','grey-cage',7,11.16,upright],
    ['print','register',3.46,11.65,desk,'Purchases','A bond register where every “volunteer” buys an entire war bond—thumbprints inked in for folks who can’t write.','Compare']])
  lobby.talk('voss',banker,'Sierra Escrow & Trust','Skirt',7.39,6.59,'The clicking speed of her adding machine jumps every time she smiles.',
    {dir:3,faction:'escrow',hp:34,ai:'flee',onDeath:{set:{'voss-gone':true}}})
  lobby.local('escort','Doorman','Escrow','Combat',9.69,10.3,'“Your gala pass gets you to the desk, pal—not the vault.”',null,
    {ai:'guard',hp:54,dir:4,...weapon('smg10',5,28),faction:'escrow'})
  lobby.finish(4.51,9.13)
  way('bonds',[6.7,10.77,-.7],'escrow',left,1,{returning:[no('shutters'),'The bronze security grille has dropped. Check the fire-drill speaker board to clear the room.']})
  const safe=hall('drum','Sierra Escrow · Number room','clean',-1,[-2,5,12,8])
  safe.wall('reserve',3,5,'v',['sockets','sockets'])
  safe.wall('east',5.9,10,'u',['sockets-u','sockets-u'])
  safe.furnish([
    ['motor','turbine-can',.93,6.44,bulk],['panel','dial-panel-u',.07,10.44,bulb(),'Inspector’s coil','An inspector’s relay coil—you can leave the lift parked if you don’t mind taking the service stairs.','Sample'],
    ['spindle','winder-wheel',6.34,7.76,bulb(.78),'Case drum','A heavy case drum milled with shallow slots for your survey cylinder, its scale indexing whole city blocks.','Seat plate'],
    ['file','clean-desk',7.91,5.98,desk],['writ','files',7.22,5.56,shade,'Property claims','A tray of property claims whose serrated brass teeth match an armory lock.','Pull'],
    ['window','monitor-wheel',3.02,11.56,desk],['bulb','red-pilot-light',9.1,6.04,bulb(.56)]])
  safe.finish(4.2,9.25)
  way('escrow',right,'drum',left,1,{require:[yes('gala-clear'),'The vault lift requires both a live gala pass and a copy of the underwriting signature.']})
  const lift=hall('pantry','Sierra Escrow · Pantry lift','cellar',0,[-1,5,10,7])
  lift.wall('staff',3,5,'v',['common-brick'])
  lift.furnish([
    ['pans','prep-table',1.69,5.64,desk],['pin','reel-table',5.39,6.28,desk,'Serving cage','A thumbprint groove is worn straight into the low chime button—someone rang this lift every single day.','Ring'],
    ['roast','kitchen',7.82,7.14,upright],['bin','boxes',2.45,10.98,upright],
    ['bar','steel-slat-barrier',5.54,7.96],['lock','yellow-board',.06,6.1,bulb(),'Kitchen accounts','A chalk kitchen ledger: BEEF logged twice, CROSSCUT once—and a note saying all bones return to the landlord.'],
    ['lamp','square-lamp',7.78,10.98,bulb()]])
  lift.finish(4.42,9.04)
  way('upstairs',[.09,10.28,.61],'pantry',[.26,9,2.86],1,{require:[yes('chime'),'There’s a dumbwaiter bell by the upstairs stove; the serving cage won’t rise until you ring back.']})
  way('pantry',[7.74,9.18,-.27],'drum',foot,1,{require:[yes('lift'),'Operate the serving cage chime first.'],
    returning:[no('shutters'),'The dumbwaiter cage is jammed shut; the main lobby lift lies on the other side.']})
  const sluice=hall('outfall','Flooded approach · The hot side','cellar',-1)
  sluice.wall('dyke',1.54,7.57,'u',['safety-u','safety-u'])
  sluice.wall('bath',1.54,10.71,'u',['safety-u','safety-u'])
  for(let u=-1;u<=10;u++)sluice.floor(u,9,'pool-side')
  sluice.furnish([
    ['chain','hand-valve',7.9,8.33,shade,'Hot grille','A melted coat button is fused into the grate latch; warm air breathes through every time you crack it open.','Listen'],
    ['beach','stones',1.19,10.88,flat],['iron','small-barred-casement',7.72,6.43],
    ['mark','red-pilot-light',.04,7.26,bulb(.59)],['cool','standpipe',9.66,11.99,upright]])
  sluice.at('drain-rat','Grate rat','Nest','Rat',8.31,10.66,undefined,{faction:'creature',ai:'hostile',hp:10,xp:9,dir:4,scale:.79,when:yes('pipe-nest')})
  sluice.at('drain-sting','White claw','Nest','Radscorpion',5.69,9.2,undefined,{faction:'creature',ai:'hostile',hp:19,xp:15,dir:3,scale:.76,when:yes('pipe-nest')})
  sluice.finish(.7,8.8)
  way('commercial',south,'outfall',left,4)
  way('outfall',right,'drum',[8.99,8.55,-.25],3,{require:[yes('grille'),'Steam and snapping jaws block the pipe—check the hot grille first.'],
    returning:[no('shutters'),'The outfall drain is shuttered shut; take the vault lift out.']})
}
