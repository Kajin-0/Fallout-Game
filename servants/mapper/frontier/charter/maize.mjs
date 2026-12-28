// II · The upper trail. The stock path runs past the Buckner baths, away
// from the pelt grade. Two independent ways down, one shared load.
import {north,south,east,west} from '../districts/street.mjs'
import {yes,no,low,flat,light,weapon} from '../author.mjs'
import {quarter,bulk,bulb,desk,upright,bar,shade,foot,top,left,right} from './plans.mjs'
import {job,pocket} from './counter.mjs'

export function maize(root,reg,connect){
  pocket(root,{'handy-key':'Custodian’s winding key','black-maize':'Kernels · black at the root'})
  job(root,'klamath','Dry weight','Two traps still set. Two buyers weighing that fact.',[
    ['Find the men who followed the black roots. The stock path runs north.',yes('k-enter')],
    ['Move the grain before the arms go up. Lower the auger. Then post guards.',yes('k-safe'),yes('k-enter')],
    ['Find the rope by the arms door before you light it.',yes('k-over'),yes('k-enter')]
  ],{burned:'There’s a black crust on the ceiling. The grain went up with the relay.',
    cold:'A dead relay and a truck under the chute. Two pegs stay empty.',
    home:'Two men and the grain. The cache is still under the bath water.'})
  const {lane,hall,way,amend}=quarter(root,reg,'klamath',connect)
  const k=amend('klamath')
  k.task('buck','Black roots','A dirty cob. It’s growing out of the hide on the wrong side.','Turn it over')
  k.talk('peltry','Pelt buyer','Tannery','Leather',1.17,10.78,
    'Two sets of figures in the little book. Only the column on the right is in dollars.')
  k.task('shelter-pack','Two empty pegs','The socks are here. The boots are missing.','Look')
  const t=lane('flats','Klamath · The trap lines',{surface:'pasture',main:12,cross:5,spur:'north'})
  t.block('shed','cure',-4,5)
  t.block('room','lodge',8,6)
  t.block('cottage','croft',-2,16)
  t.task('shed-split','Pelt gage','There’s room at the back for changes to the account.','Read')
  t.wall('trail',5.94,15.14,'u',['round-rail','round-rail',1,'round-rail','round-rail'])
  t.furnish([['poles','tree',8.8,16.4,upright],['mark','stained-hide',7.6,17,flat],['dead','torn-tree',.31,11.81,upright],
    ['gear','windlass',2.2,9.9,desk,'Skinning hook','Oil on the screw is still wet. There are only two pairs of tracks heading up the slope.'],
    ['sleigh','handcart',5.98,16.28,bulk],['pack','slat-case',4.17,15.5,low]])
  t.local('outfitter','Trapper','Footgear','Jacket',1.77,11.35,
    '“One pair per hide. Half that if the animal was already dead when you caught it.”',
    [65,47,{rubberBoots:2,rope:1,healingPowder:2,meatJerky:2}])
  t.talk('lookout','Night watch','Trap line','Vest',6.54,9.08,
    'Three lamps on her pack. Two of them blackened above the vent.',{...weapon('huntingRifle',1,8,52)})
  t.story('cottage-spade','Lure box','A little bag of peppermint with a warning about children.')
  t.finish()
  way('klamath',west,'flats',east,5)
  const row=lane('pegs','Klamath · Lodgers’ Row',{surface:'street',main:13,cross:2,via:'west'})
  row.block('house','casal',-4,6)
  row.block('bunks','lodgings',8,5)
  row.block('steam','mender',7,16)
  row.furnish([['clothes','hanger',1.47,9.18,shade],['bath','bathtub',6.41,14.29,bulk],
    ['pipe','long-drain',5.31,14.08,flat],['tap','hand-valve',4.36,13.66,bulb(),'Pressure cock','Last couple of washers in town. They smell of corn.','Open'],
    ['stool','wooden-stool',7.11,13.31,low],['saddle','hitch',3.12,8.95,bar],['fire','pot-stove',2.41,16.06,bulb()]])
  row.local('rent','Lodger','Lantern filler','Skirt',7.89,11.24,
    '“I pay four dollars for a bed and five for a bath. I get the bath to myself.”')
  row.finish(3.1,12.4)
  way('klamath',east,'pegs',west,3)
  const bath=hall('bath','Klamath · Dry steam','suite',0)
  bath.wall('stall',4,5,'v',['boards-end','boards-end'])
  bath.furnish([['soak','bathtub',6.14,6.65,bulk],['cheap','basin',3,7.03,desk],
    ['bench','field-bed',8.06,10.81,bar],['fire','pot-stove',8.59,6.27,bulb(.9)],['rag','hanger',.52,10.28,shade],
    ['gear','bucket-lid',1.21,6.38,low,'Patcher’s bucket','A belt left over from the last steam fitting.','Search'],
    ['boots','empty-box',6.12,10.73,desk,'Clogs','Somebody has stapled two tires to a towel.','Feel underneath']])
  bath.talk('k-owner','Bath keeper','Buckner house','Skirt',2.24,8.33,
    'Two Dunton hides hang on the wrong side of the curtain.')
  bath.finish()
  way('pegs',[5.57,15.07,.5],'bath',foot)
  const p=lane('stooks','Klamath · Wash pasture',{surface:'pasture',main:11,cross:3,spur:'south'})
  p.block('calve','byre',7,5)
  p.block('grain','seed',-4,15)
  p.wall('pens',6.43,15.14,'u',['round-rail','round-rail',1.2,'round-rail','round-rail','round-rail'])
  p.wall('stalls',13.43,15.14,'v',['split-corral','split-corral'])
  p.furnish([['brand','team-ox',9.71,17.04,{foot:[89,41]}],['field','sacks',6.21,7.29,desk],
    ['water','iron-well',4.01,9.4,desk,'Cold pump','Old green water. No grass in a circle where the drain runs out.','Draw'],
    ['trough','ceramic-sinks',7.5,16.8,low],['furrow','tip-wagon',.54,13.19,bar],
    ['lid','square-hatch',-1,9.97,flat,'Stock chute','A separate way under the rail. The chain is secured with two padlocks.','Test']])
  for(let i=0;i<10;i++)p.on('stalk-'+i,i===6?'crop-ears':'thin-sweetcorn',-3.4+i%5,6.52+1.31*Math.floor(i/5),low)
  p.talk('k-stock','Drover','Dunton pasture','Peasant',5.12,13.47,'He’s leaning on two brands. One’s been filed smooth.')
  p.task('grain-sieve','The sowing pans','Two pans, one made with square holes, one round. A different grain for each.','Sort')
  p.finish(3.7,11.4)
  way('klamath',north,'stooks',south,6)
  way('pegs',north,'stooks',east,5)
  const bluff=lane('wart','Toxic Caves · Black seep',{surface:'ore',main:14,cross:5,spur:'south',via:'west'})
  bluff.block('hollow','bolt',-4,5)
  bluff.block('shed','spring',8,16)
  bluff.furnish([['jaw','long-basalt-ledge',6.2,5.82],['slump','mine-rubble-fan',8.3,7.42,bulk],
    ['tooth','rock',3.15,5.07,bar],['throat','iron-grate',5,8.77,low,'Black seep','A warm updraft. A cage bell below.','Listen'],
    ['hose','long-drain',5.24,9.24,flat],['plate','gauge-post',2.75,9.1,bulb(),'Custodial service','The dial shows a little man in a bowler hat. He’s sweating.','Turn'],
    ['line','stained-hide',2.32,12.7,flat],['dolly','handcart',9.83,13.09,bar],['stump','torn-tree',.31,15.91,upright]])
  bluff.story('hollow-bed','Linoleum pillow','The blanket is tucked around the pillow. They were keeping it away from the bugs.')
  bluff.finish(3.65,12)
  way('flats',north,'wart',west,14)
  way('stooks',west,'wart',south,9)
  const deep=hall('slough','Toxic Caves · Scalding house','adit',-1)
  deep.wall('lip',2.84,5,'v',['timberless-seam'])
  deep.wall('cut',6.7,10.76,'v',['timberless-seam'])
  deep.furnish([['lamp','blue-light',3.72,6.61,bulb()],['pool','oil',4.22,8.87,flat],['flood','long-drain',5.41,8.91,flat],
    ['hand','small-screen',1.17,7.38,bulb(),'Handy · Custodian','A little metal hand comes through a rubber flap. Someone has taped it up like a prizefighter.','Call'],
    ['bridge','iron-grate',4.84,10.67,low,'Acid sluice','Claw marks longer than a hand. One gold scale, still attached to something moving.','Cross'],
    ['rock','rock',8.43,6.46,bulk],['pit','mine-rubble-fan',7.64,7.11,desk],['stick','dry-plant',2.56,10.12,low]])
  deep.finish()
  way('wart',[4.96,7.79,-2.12],'slough',foot,7)
  const drill=hall('auger','Toxic Caves · Spring maize','adit',-2,[-2,5,14,9])
  drill.wall('mouth',-.13,10.79,'u',['rivets'])
  drill.furnish([['screw','winder-wheel',1.02,6.94,bulk,'Auger','The chute goes straight up to a road hopper. The bottom bearing is packed with corn.','Lower'],
    ['spring','sacks',7.18,7.24,bar],['bulk','pallets',7.56,6.48,desk],['ears','crop-ears',7.12,8.86,low],
    ['watch','callbox',3,6.22,bulb(),'Day watch','A long wire. Beside it a list of people who sleep with guns.','Ring'],
    ['wall','iron-well',8.12,11.22,desk],['salt','empty-box',.53,12.07,desk]])
  drill.talk('k-cold','Trapper','Lower spring','Leather',5.99,8.3,'Half a pair of bootlaces for a belt.',{when:yes('k-trapped')})
  drill.talk('k-warm','Trapper','Lower spring','Jacket',5.09,7.63,'Two half laces on his left boot.',{when:yes('k-trapped')})
  drill.finish(4.2,10)
  way('slough',right,'auger',left,4,{require:[yes('k-enter'),'Something is moving in the hot water.']})
  way('stooks',[-1.1,9.47,-2.75],'auger',top,4,{require:[yes('k-back'),'The stock chute is locked.']})
  const arms=hall('fume','Toxic Caves · Magazine','works',-2)
  arms.wall('barrier',4.76,5,'v',['safety-v','safety-v'])
  arms.furnish([['lock','iron-grate',1.48,7.12,desk,'Fume damper','The release wire has a second strand. Follow it to the lift.','Test'],
    ['rack','racks',8.42,6.71,bulk],['charge','lever',7.46,8.03,bulb(),'Magazine relay','The primer cap is tied to the damper. The label has caught fire once already.','Arm'],
    ['rope','windlass',1.2,11.21,desk,'Rescue rope','Two slings. Pulling them through jams the damper open.','Pull'],
    ['cart','empty-box',8.07,10.36,low],['case','green-locker',6.62,10.5,bar]])
  arms.finish()
  way('auger',right,'fume',left)
}
