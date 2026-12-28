// II · The Den. A long east-west freight drag. The bakery and the two
// slaving offices draw on the same payroll. A sickle alley takes you back
// to West Side from inside the warehouse without running the front gate.
import {north,south,east,west} from '../districts/street.mjs'
import {yes,no,flat,low,weapon} from '../author.mjs'
import {quarter,bar,desk,shade,bulb,bulk,upright,top,left,right,foot,rail} from './plans.mjs'
import {job,pocket} from './counter.mjs'
const gun={...weapon('pistol',1,11,58),hp:33,dir:4,faction:'outfit'}
export function flour(root,reg,connect){
  pocket(root,{'ash-order':'Payroll ring · warehouse burn order','short-slice':'A heel of bread',
    'purchased-day':'One day on the hoist','trap-key':'Freight cage staple','bottle':'Private measures · spike',
    'strap':'A driver’s strap · slanting tooth'})
  job(root,'den','Bread by the slice','The foreman’s hands are white. So are his boots.',[
    ['Find the payroll. The slavers buy flour at the old garage.',yes('den-ring')],
    ['Get to the warehouse yard behind the bakery.',yes('den-open')],
    ['Decide what to do with the drivers.',yes('den-end')]
  ],{free:'The runners are out. No more bounty crews on that debt.',sold:'A new brand over the old. A Writ in payment.',
    empty:'Nobody was left to unchain.'})
  const {lane,amend,hall,way}=quarter(root,reg,'den',connect)
  const front=amend('den')
  front.task('hook','Freight winch','Powdered flour. The prints lead east. Over the drum, a chalk drawing of a hand with a finger missing.','Turn')
  front.talk('dray','Loader','Box end','Peasant',6.23,11.18,
    'A finger cot stitched up at the first joint.')
  const shop=lane('slice','Den · Baker’s end',{main:13,cross:3,via:'west',surface:'street'})
  shop.block('sell','grocer',-4,6)
  shop.block('mill','mess',8,5)
  shop.block('tent','bolt',-4,16)
  shop.wall('gate',8,16,'u',['scrap','tin','scrap'])
  shop.furnish([['flour','sacks',6.91,9.15,desk,'One hundred days','The sacks carry a piece rate. None of the slips mention money.','Check'],
    ['split','prep-table',4.39,9.06,bulk],['first','lunch',4.96,10.4,low],
    ['lift','iron-grate',7.03,14.9,low,'Bread trap','There’s a sliding cover. Someone has closed it with a knot from inside.','Look'],
    ['van','handcart',.39,15.15,bar],['fire','pot-stove',1.4,8.19,bulb()]])
  shop.talk('miller','Baker','Day credit','Vest',4.23,10.84,'There are no burn marks on her hands. She cuts every loaf herself.')
  shop.local('used','Dry goods','Secondhand','Jacket',1,11.78,'“Nobody selling boots is getting out of here.”',
    [78,54,{spear:1,lockpicks:1,shot:2,leather:1,beer:1}])
  shop.finish()
  way('den',east,'slice',west,3)
  const party=lane('arcs','Den · West Side strip',{surface:'ash',main:14,cross:4,via:'both',spur:'south'})
  party.block('bar','draught',-5,5)
  party.block('bets','boxing',8,6)
  party.block('mat','lodgings',8,16)
  party.furnish([['sign','red-column',1.05,8.39,bulb()],['race','jukebox',-.62,10.55,desk,
    'Nickel finish','Painted on the glass, a race between three horses with absolutely identical legs.','Play'],
    ['parade','receipt',3,10.24,low],['well','oil',6.36,13.26,flat],['bench','field-bed',1.64,17.43,bulk]])
  party.local('bar','Bottle boy','Tap room','Peasant',.23,9.67,
    '“Water’s free. The place to sit down, now, that’s the drink.”',[45,39,{beer:4,soda:2,rotGut:2}])
  party.talk('croupier','Stakeholder','Odds','Skirt',7.53,12.11,
    'Her line on the slate says YOU. Four to one. Both ways.')
  party.finish()
  way('den',north,'arcs',south)
  const lodge=hall('sevens','Den · Two rackets','arcade',0)
  lodge.wall('pen',4.67,5,'v',['boards-end'])
  lodge.furnish([['desk','card-table',1.9,7.06,bulk,'Bounty board','Your face. Underneath, where the blood would be, perforations.','Read'],
    ['box','radio',8.3,7.83,desk],['lines','hanger',7.36,6.18,shade],
    ['ghost','wooden-stool',4.89,10.37,shade],['mark','camp-coals',6.61,10.21,flat],
    ['tell','thin-chase-lights',5.78,5.59,bulb()]])
  lodge.talk('locator','Returns man','The bounty','Leather',3.13,8.08,'His finger ends up at a different figure on every count.',gun)
  lodge.finish()
  way('arcs',west,'sevens',right)
  const ruins=lane('chips','Den · Broken tenements',{surface:'gravel',cross:6,main:12,spur:'north'})
  ruins.block('left','bolt',-4,5)
  ruins.block('right','spring',8,7)
  ruins.wall('party',1.48,17.2,'u',['scrap','tin',1.5,'tin'])
  ruins.furnish([['crush','burnt-frame',3.79,7.8,bulk],['silver','camp-coals',2.11,7.95,flat],
    ['grass','dry-plant',3.41,8.87,shade],['nail','toolchest',1.52,14.95,desk,
      'Folding laboratory','One of everything, except the inhaler. A stencil under the lid says KELLERMAN.','Check'],
    ['cot','bedroll',8.61,15.81,low],['linen','hanger',7.17,15.79,upright]])
  ruins.local('washer','Bottle washer','Inhaler trade','Jacket',2.41,13.59,
    '“The one with the red dot. He won’t even let me smell it.”',[43,55,{jet:2,antidote:1,healingPowder:1}])
  ruins.finish()
  way('arcs',east,'chips',west)
  way('chips',north,'slice',south)
  const flags=lane('wharf','Den · East Side offices',{surface:'apron',main:11,cross:5})
  flags.block('front','weigh',-3,5)
  flags.block('outfit','guard',9,6)
  flags.block('food','seed',-5,16)
  flags.wall('gate',8.17,15.57,'u',['safety-u','safety-u',2,'safety-u'])
  flags.furnish([['pile','pallets',5.94,7.62,bar],['fight','green-locker',7.31,8.36,bar],
    ['call','callbox',1.37,11.22,bulb(),'Loader’s station','Two pins for credit slips. Another slit for bare metal.','Present'],
    ['roll','prep-table',9.64,14.03,desk,'Payroll ring','Escrow’s seal on a forwarding order. An empty hook in a steel collar.','Read'],
    ['toast','sacks',10.34,14.62,bar],['work','windlass',6.31,16.5,bulk]])
  flags.talk('butch-hand','Lieutenant','Old outfit','Leather',8.11,12.63,
    'One hand white with flour. He uses it to keep a crease in his hat.',{...gun,hp:43})
  flags.talk('kellerman','Red Kellerman','Day labor','Jacket',1.7,9.54,
    'A little red dot on the inside of his cuff. He keeps scratching at the other wrist.',{...gun,appearance:'D',when:no('den-asleep')})
  flags.finish()
  way('slice',east,'wharf',west)
  const smoke=hall('docket','Den · Night desk','cellar',0)
  smoke.furnish([['press','metal-manager-desk',2.54,7.39,bulk,'Five hooks','The lamp burns close enough to warm the wire. Nobody sits in front of this phone.','Examine'],
    ['rack','grey-cage',.03,6.25,desk],['light','signal',5.96,6.75,bulb()],['screen','dial-panel-u',7.01,10.67,bulb(.45),
      'Switchboard','The dispatch trunk. It goes straight out to the pole line on the road.','Splice'],
    ['case','small-screen',8.71,7.06,bulb(),'Private case','A red dot on the last tin. No seal.','Try']])
  smoke.wall('back',4.96,5,'v',['boards-end','boards-end'])
  smoke.finish()
  way('wharf',north,'docket',foot)
  const loft=hall('pulley','Den · Sacking loft','works',1)
  rail(loft,'iron',.34,8.1,9)
  loft.wall('ledge',6.98,5.17,'v',['safety-v'])
  loft.furnish([['rack','sacks',5.28,6.21,low],['high','sacks',6.07,6.15,desk],
    ['crane','winder-wheel',.8,7.12,bulk,'Overhead crane','The flattened end of the pin fits in a padlock, just. The handle is greasy.','Swing'],
    ['v','heater-grate',3.77,9.34,desk],['hand','lever',8.22,7.95,bulb(),'Floodlight','Throws the shadow of every prisoner across the white warehouse wall.','Cut'],
    ['spur','grey-cage',7.32,11.2,bar]])
  loft.finish(6,10)
  way('wharf',east,'pulley',left)
  const bags=hall('brand','Den · Freight warehouse','works',0,[-2,5,14,9])
  for(const i of [0,1,2,3])bags.on('load-'+i,'sacks',.15+i*2.46,6.7,i%2?low:desk)
  bags.wall('paling',3.58,9.24,'u',['rail','rail'])
  bags.furnish([['cot','field-bed',1.48,11.67,bar,'Watchman’s bunk','A diagonal notch. One tooth missing on the right side of the brand.','Trace'],
    ['tag','stained-hide',2.42,11.41,flat],['bell','bent-lantern',6.55,8.11,bulb()],['stock','windlass',8.05,11.75,bulk],
    ['latch','hand-valve',7.18,10.7,shade,'Latch wheel','It winds back against a spring. The front of it is white with flour.','Try']])
  bags.talk('taskmaster','Warehouse chief','Bond gang','Jacket',5.66,10.48,
    'A man developing a habit of looking over his shoulder.',{...gun,when:no('den-open')})
  bags.finish()
  way('wharf',south,'brand',top,3,{require:[yes('work-den'),'The hoist needs a box-end pass or a posted shift. Try the freight winch west.']})
  way('pulley',foot,'brand',left,2,{require:[yes('work-den'),'The hoist is up. The western loader knows the shift.']})
  const yard=lane('cages','Den · The captive yard',{main:11,cross:5,surface:'gravel',via:'west',spur:'south'})
  yard.block('hut','guard',-4,5)
  yard.wall('far',7.25,6.51,'u',['safety-u','safety-u','safety-u'])
  yard.wall('run',13.4,6.5,'v',['safety-v','safety-v','safety-v','safety-v'])
  yard.wall('pen',7.3,6.5,'v',['safety-v',2,'safety-v'])
  yard.wall('front',7.25,14.5,'u',['safety-u','safety-u','safety-u'])
  yard.furnish([['pails','grey-cage',11.77,8.03,bar],['drum','camp-coals',8.65,12.51,bulb()],
    ['cask','tapped-barrel',8.82,12.13,desk,'Oil drum','The lock is hot. Behind it a line of people stand up together.','Reach'],
    ['rope','windlass',1.92,8.94,desk],['note','callbox',4.54,10.07,bulb(),'Release wire','Three buttons. The one on top has a price.','Speak'],
    ['signal','signal',3.21,14.09,shade],['cut','iron-grate',2.18,16.18,flat,'Drain','A gap under the last fence, out to the bakery.','Crawl']])
  yard.talk('brand-left','Driver','Freight crew','Peasant',11.45,9.74,'A length of knotted strap held like a rosary.',{when:yes('den-penned')})
  yard.talk('brand-right','Canvas hand','Freight crew','Vest',10.41,11.8,'A patch of unburned skin where the hair fell over her face.',{when:yes('den-penned')})
  // Hidden unless the actual deployed runner turns on the player.
  // Their health, gun, rounds and location come from the living companion.
  yard.at('yard-runner','Trix','Gate runner','Jacket',4.1,13.04,undefined,
    {appearance:'B',ai:'hostile',when:yes('trix-yard'),faction:'runner',dir:3,hp:32,scale:.89,xp:0,
      ...weapon('pistol',1,20,66),examine:'A length of the cut strap is wound around the firing hand.'})
  yard.finish()
  way('brand',right,'cages',west,2,{require:[yes('den-open'),'The watch is awake. The cage keys are still on the hook.']})
  const side=hall('flue','Den · Flour alley','cellar',-1)
  side.wall('jog',2.66,5,'v',['common-brick','common-brick'])
  side.wall('lip',5.76,9.42,'v',['common-brick'])
  side.furnish([['cot','handcart',1.16,10.54,bar],['bar','iron-grate',7.91,8.04,flat],
    ['bag','sacks',8.54,6.21,low],['scoot','lever',4.21,6.66,bulb(),'Little gate','The iron pin has been removed on the bakery side. A string runs through the hole.','Lift'],
    ['stair','metal-step-and-rail',7.62,10.75,bar]])
  side.finish()
  way('cages',south,'flue',right,2,{require:[yes('den-drain'),'Try the drain by the last fence.']})
  way('slice',[6.76,15.2,-2.1],'flue',left,2,{require:[yes('den-back'),'The pin is missing on the far side.']})
}
