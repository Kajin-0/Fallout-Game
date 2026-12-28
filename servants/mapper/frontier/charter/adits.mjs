// II · A freight stop outside the former uranium town. The upper road
// continues from the L01 cart. It is always open to traffic. No arrival
// cut or placement of the two returning scouts on the road.
import {north,south,east,west} from '../districts/street.mjs'
import {flat,low,yes,no,weapon} from '../author.mjs'
import {quarter,bulk,bar,desk,shade,bulb,upright,top,left,right,foot,rail} from './plans.mjs'
import {job,pocket} from './counter.mjs'

export function adits(root,reg,connect){
  pocket(root,{'ore-orders':'Escrow · title to the mine water','little-counter':'Counter with a leather loop'})
  job(root,'hills','A dry mouth','Somebody still turns over in bed when the air pump stops.',[
    ['Follow the two lines down from the assay houses.',yes('bh-air')],
    ['Break the siege without igniting the workings.',yes('bh-clear')],
    ['See the holdouts. Decide where to send the water.',yes('bh-delivered')]
  ],{split:'Half a load each. No winter camp for the caravan.',east:'Both scouts took the load east. The shafts still need a well.'})
  const {lane,amend,hall,way}=quarter(root,reg,'hills',connect)
  const street=amend('hills')
  street.task('water','Haulers’ tank','The name on top is almost filed away. A few wet strands of horsehair packing still show under the flange.','Scrape')
  street.task('front-samples','The last assay','An envelope of numbered atoms in the cupboard. The counter in the clamp is ticking.','Hear')
  const inns=lane('scrip','Broken Hills · Company stores',{main:13,cross:5,via:'west',spur:'south',surface:'ore'})
  inns.block('shut','bolt',-4,4)
  inns.block('book','grocer',8,5)
  inns.block('tank','spring',-2,16)
  inns.wall('return',8.75,16.15,'u',['scrap','tin',1,'scrap'])
  inns.furnish([['front','clerk-rolltop',1.45,10.09,desk,'Cash register','Uranium scrip. The first two digits on the exchange chart are nailed down.','Compare'],
    ['seat','leather-stool',1.1,10.89,low],['van','ore-carrier',8.41,12.16,bar],['pile','mine-rubble-fan',9.29,12.31,desk],
    ['clock','tester',4.8,15.46,shade],['bank','tree',5.53,5.67,upright]])
  inns.story('shut-bed','Darning frame','A shop sign says BALANCES HONORED. It fits the bed exactly.')
  inns.local('left','Clearance clerk','Last sale','Vest',7.54,9.53,
    '“They left me to liquidate. The till did that all on its own.”',[72,42,{radX:2,healingPowder:1,shovel:1,geigerCounter:1}])
  inns.finish()
  way('hills',north,'scrip',south)
  const lane2=lane('airline','Broken Hills · Air rent',{main:12,via:'both',cross:4,surface:'ore'})
  lane2.block('rooms','casal',-5,6)
  lane2.block('tower','assay',9,5)
  lane2.block('let','parlour',7,16)
  lane2.wall('rail',-3,15,'u',['rail','rail','rail'])
  lane2.furnish([['line','square-hatch',.72,9.32,low,'Cellar steps','QUIET ON THE STAIRS. From below, the scrape of a lamp across a floor.','Lift'],
    ['wash','basin',1.46,9.79,shade],['open','hanger',2.33,8.16,shade],
    ['pump','motor',7.89,10.39,desk],['fan','fan-shroud',6.79,10.46,bar,'Pressure regulator','The town spends more on replacement belts than it takes in rent.','Listen'],
    ['hole','mine-rubble-fan',1.21,16.17,bar],['bars','ceramic-sinks',-.23,16.81,bar]])
  lane2.local('shifts','Lamp girl','Company cottages','Vest',2.13,11.41,
    '“We can fix the light. I want you to stop the man who’s blowing out the match.”')
  lane2.finish()
  way('hills',east,'airline',west)
  way('scrip',east,'airline',north)
  const works=lane('tailings','Broken Hills · Uranium works',{main:11,cross:6,spur:'south',surface:'apron'})
  works.block('head','hoist',8,4)
  works.block('fluor','inverter',-3,6)
  works.task('head-lever','Cage brake','There’s a trail of water where the cage stops.','Release')
  works.wall('guard',6.1,16.21,'u',['safety-u','safety-u',1.5,'safety-u'])
  rail(works,'siding',-3,13.2,16)
  works.furnish([['hopper','ore-carrier',1.79,13.08,bulk],['spill','mine-rubble-fan',2.44,12.9,desk],
    ['low','gas-rack',8.36,14.31,bar],['bay','long-drain',6.47,8.37,flat],
    ['crew','assay-sample-shelves',.48,16.14,bulk,'Pit gear','A load sheet gets heavier when it rains. The hoses are still in order.','Salvage'],
    ['signal','callbox',6.15,7.16,bulb(),'The old speaking pipe','Men at the top level are taking turns with their breath.','Answer']])
  works.finish()
  way('airline',east,'tailings',west,3)
  const shaft=hall('hook','Broken Hills · Number two','adit',-1)
  shaft.wall('split',4.6,5,'v',['timberless-seam'])
  shaft.furnish([['drain','long-drain',1.55,8.75,flat],['wire','lever',2.16,7.39,bulb(),'Caps','Fresh leads run down into a pocket of firedamp.','Check'],
    ['light','bent-lantern',6.37,10.8,bulb()],['pile','rock',7.12,7.08,bulk],
    ['chain','hook',8.18,8.04,low],['room','windlass',1.35,10.9,bar],
    ['horn','callbox',8.83,10.84,desk,'Speaking tube','A knock at the far end. A second echo deeper down.','Knock']])
  shaft.finish()
  way('tailings',[11,9.8,-2.1],'hook',left,4,{require:[yes('work-hills'),'No one is minding the air line. Check the speaking pipe.']})
  const house=hall('cubby','Broken Hills · Below the houses','cellar',-1)
  house.wall('party',3.03,5,'v',['common-brick','common-brick','common-brick'])
  house.furnish([['bed','partition-bed',6.59,6.88,bulk,'Foreman’s bunk','Small yellow sweets in a cracked dish. A much brighter dust on the blanket.','Inspect'],
    ['paper','files',8.73,6.34,desk,'Wage orders','A new Escrow address atop six years of refused claims.','Read'],
    ['draft','hand-valve',.81,6.4,bulb(),'Air step','Someone scratched FILL over the word DRAIN. A rag hangs limp on the far side of the grate.','Turn'],
    ['press','grey-cage',.15,10.72,bar],['basin','basin',8.13,11.28,low]])
  house.finish()
  way('airline',[.92,9,-2.24],'cubby',foot,2,{require:[yes('work-hills'),'Ask about the stair.']})
  way('hook',top,'cubby',right)
  const cut=hall('gunpit','Broken Hills · The inclined plane','adit',-2,[-3,4,15,10])
  rail(cut,'run',.6,9.61,8)
  cut.wall('fall',2.4,4,'v',['timberless-seam'])
  cut.wall('concrete',6.14,10.13,'u',['safety-u'])
  cut.furnish([['tip','ore-carrier',5.1,9.51,bar],['wall','rock',3,11.84,bulk],
    ['box','signal',.86,7.7,bulb(),'Railroad mirror','The high road and the low. Both follow the trolley when you move it.','Signal'],
    ['safe','iron-grate',8.26,11.71,low,'Sluice gate','A little black flag tells the men below when to open.','Call'],
    ['ore','mine-rubble-fan',7.43,5.61,bar]])
  const crew={...weapon('pistol',1,13,54),hp:27,faction:'jumpers',when:no('bh-clear'),dir:4}
  cut.talk('jumper','Claim foreman','New owners','Jacket',6.51,7.78,'He keeps a sweet in his cheek.',crew)
  cut.talk('pistoleer','Hill gun','New owners','Leather',9.15,8.39,'The empty holster looks more expensive than his gun.',{...crew,...weapon('spear',1,10,51)})
  cut.finish(1.4,9.31)
  way('hook',right,'gunpit',left)
  way('cubby',left,'gunpit',top)
  const taps=hall('cisterns','Broken Hills · Water cut','works',-2)
  taps.wall('bay',5.39,5,'v',['safety-v'])
  taps.furnish([['pipe','long-drain',6.87,7.54,flat],['pump','green-treatment-pump',8.16,7.56,bulk],
    ['rail','hand-valve',7.9,9.14,bulb(),'Water bill','A chalk mark halfway up an enamel dipstick. A second line at the top.','Divide'],
    ['cup','wooden-stool',.34,11.3,shade],['wet','bucket-lid',1.69,11.42,flat],
    ['open','windlass',3.87,6.82,desk,'Relief hoist','If you take a load down there’s room for someone to come up.','Order'],
    ['fare','small-screen',1.51,7.27,shade,'Haulage pipe','Two voices answer from the lower tunnel. A pulley whines.','Hail']])
  taps.talk('dry-shift','Shaft tenant','Holdouts','Peasant',2.9,9.67,'He steadies his bad leg on a tall stool.',{when:no('bh-relieved')})
  taps.finish()
  way('gunpit',right,'cisterns',left,2,{require:[yes('bh-clear'),'The claim-jumpers have the slope.']})
  const lower=hall('rest','Broken Hills · The lower tool room','adit',-3)
  lower.wall('bulkhead',5,10,'v',['plating-v','plating-v'])
  lower.furnish([['gear','tool-bench',6.52,7.01,desk,'Lower repair shelf','A spare prop fixed in place with one pin and a piece of bent wire.','Pull'],
    ['frame','iron-coupling',.45,8.11,bar,'Mine gate','It always opened from the other side. Two dents, the size of fists, level with your head.','Check'],
    ['pouch','lunch',7.56,10.47,low],['crib','partition-bed',3.09,6.5,bulk],['box','handcart',1.1,11.43,bar]])
  lower.talk('cup-man','Tool keeper','Last crew','Peasant',5.03,8.4,
    'No lamp overhead. He takes a little tune down in his book instead of a number.')
  lower.finish()
  way('cisterns',foot,'rest',top)
}
