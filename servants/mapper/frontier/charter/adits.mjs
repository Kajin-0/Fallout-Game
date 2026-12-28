// II · A freight stop outside the former uranium town. The upper road
// continues from the L01 cart. It is always open to traffic. No arrival
// cut or placement of the two returning scouts on the road.
import {north,south,east,west} from '../districts/street.mjs'
import {flat,low,yes,no,weapon} from '../author.mjs'
import {quarter,bulk,bar,desk,shade,bulb,upright,top,left,right,foot,rail} from './plans.mjs'
import {job,pocket} from './counter.mjs'

export function adits(root,reg,connect){
  pocket(root,{'ore-orders':'Escrow deed to the mine water','little-counter':'Geiger counter on a leather loop'})
  job(root,'hills','A dry mouth','The town’s air pumps are failing, and the holdouts below still need water.',[
    ['Follow the two water lines down from the assay offices.',yes('bh-air')],
    ['Break the claim-jumpers’ siege without igniting the mine gas.',yes('bh-clear')],
    ['Reach the holdouts below and decide where the mine water goes.',yes('bh-delivered')]
  ],{split:'You split the water load in half—enough to get by, but no winter camp for the caravan.',east:'Both scouts hauled the full load east. The mine shafts still need a working well.'})
  const {lane,amend,hall,way}=quarter(root,reg,'hills',connect)
  const street=amend('hills')
  street.task('water','Haulers’ tank','The painted name on top is nearly filed off, and wet strands of horsehair packing still poke out under the flange.','Scrape')
  street.task('front-samples','The last assay','An envelope of numbered ore samples sits in the cupboard while the Geiger counter in the clamp ticks away.','Hear')
  const inns=lane('scrip','Broken Hills · Company stores',{main:13,cross:5,via:'west',spur:'south',surface:'ore'})
  inns.block('shut','bolt',-4,4)
  inns.block('book','grocer',8,5)
  inns.block('tank','spring',-2,16)
  inns.wall('return',8.75,16.15,'u',['scrap','tin',1,'scrap'])
  inns.furnish([['front','clerk-rolltop',1.45,10.09,desk,'Cash register','Uranium scrip fills the drawer. The first two digits on the exchange chart are nailed down so nobody can change the rate.','Compare'],
    ['seat','leather-stool',1.1,10.89,low],['van','ore-carrier',8.41,12.16,bar],['pile','mine-rubble-fan',9.29,12.31,desk],
    ['clock','tester',4.8,15.46,shade],['bank','tree',5.53,5.67,upright]])
  inns.story('shut-bed','Darning frame','An old shop sign reading BALANCES HONORED is wedged into the bed frame—it fits like it was made for it.')
  inns.local('left','Clearance clerk','Last sale','Vest',7.54,9.53,
    '“They left me here to liquidate the store. Turns out the cash register did that all on its own.”',[72,42,{radX:2,healingPowder:1,shovel:1,geigerCounter:1}])
  inns.finish()
  way('hills',north,'scrip',south)
  const lane2=lane('airline','Broken Hills · Air rent',{main:12,via:'both',cross:4,surface:'ore'})
  lane2.block('rooms','casal',-5,6)
  lane2.block('tower','assay',9,5)
  lane2.block('let','parlour',7,16)
  lane2.wall('rail',-3,15,'u',['rail','rail','rail'])
  lane2.furnish([['line','square-hatch',.72,9.32,low,'Cellar steps','A sign reads QUIET ON THE STAIRS. From below, you hear someone dragging a lantern across the cellar floor.','Lift'],
    ['wash','basin',1.46,9.79,shade],['open','hanger',2.33,8.16,shade],
    ['pump','motor',7.89,10.39,desk],['fan','fan-shroud',6.79,10.46,bar,'Pressure regulator','The town spends more on replacement fan belts than it brings in from rent.','Listen'],
    ['hole','mine-rubble-fan',1.21,16.17,bar],['bars','ceramic-sinks',-.23,16.81,bar]])
  lane2.local('shifts','Lamp girl','Company cottages','Vest',2.13,11.41,
    '“We can fix the lamps ourselves. I want you to stop the bastard who keeps blowing out the match.”')
  lane2.finish()
  way('hills',east,'airline',west)
  way('scrip',east,'airline',north)
  const works=lane('tailings','Broken Hills · Uranium works',{main:11,cross:6,spur:'south',surface:'apron'})
  works.block('head','hoist',8,4)
  works.block('fluor','inverter',-3,6)
  works.task('head-lever','Cage brake','A trail of water runs down the rails where the mine cage stops.','Release')
  works.wall('guard',6.1,16.21,'u',['safety-u','safety-u',1.5,'safety-u'])
  rail(works,'siding',-3,13.2,16)
  works.furnish([['hopper','ore-carrier',1.79,13.08,bulk],['spill','mine-rubble-fan',2.44,12.9,desk],
    ['low','gas-rack',8.36,14.31,bar],['bay','long-drain',6.47,8.37,flat],
    ['crew','assay-sample-shelves',.48,16.14,bulk,'Pit gear','A wet load sheet turns twice as heavy in the rain, though the air hoses are still intact.','Salvage'],
    ['signal','callbox',6.15,7.16,bulb(),'The old speaking pipe','Through the pipe, men on the upper level are gasping and taking turns for breath.','Answer']])
  works.finish()
  way('airline',east,'tailings',west,3)
  const shaft=hall('hook','Broken Hills · Number two','adit',-1)
  shaft.wall('split',4.6,5,'v',['timberless-seam'])
  shaft.furnish([['drain','long-drain',1.55,8.75,flat],['wire','lever',2.16,7.39,bulb(),'Blasting caps','Fresh blasting-cap leads run straight down into a pocket of explosive mine gas.','Check'],
    ['light','bent-lantern',6.37,10.8,bulb()],['pile','rock',7.12,7.08,bulk],
    ['chain','hook',8.18,8.04,low],['room','windlass',1.35,10.9,bar],
    ['horn','callbox',8.83,10.84,desk,'Speaking tube','A single knock echoes from the far end of the tube, followed by a second echo deeper down.','Knock']])
  shaft.finish()
  way('tailings',[11,9.8,-2.1],'hook',left,4,{require:[yes('work-hills'),'No one is minding the air line. Check the speaking pipe first.']})
  const house=hall('cubby','Broken Hills · Below the houses','cellar',-1)
  house.wall('party',3.03,5,'v',['common-brick','common-brick','common-brick'])
  house.furnish([['bed','partition-bed',6.59,6.88,bulk,'Foreman’s bunk','Small yellow candies sit in a cracked dish beside the bunk, and brighter yellow ore dust coats the blanket.','Inspect'],
    ['paper','files',8.73,6.34,desk,'Wage orders','A fresh Escrow forwarding address has been pinned on top of six years of rejected wage claims.','Read'],
    ['draft','hand-valve',.81,6.4,bulb(),'Air valve','Someone scratched FILL over the word DRAIN. On the other side of the grate, a test rag hangs dead still.','Turn'],
    ['press','grey-cage',.15,10.72,bar],['basin','basin',8.13,11.28,low]])
  house.finish()
  way('airline',[.92,9,-2.24],'cubby',foot,2,{require:[yes('work-hills'),'Ask around town about the cellar stairs first.']})
  way('hook',top,'cubby',right)
  const cut=hall('gunpit','Broken Hills · The inclined plane','adit',-2,[-3,4,15,10])
  rail(cut,'run',.6,9.61,8)
  cut.wall('fall',2.4,4,'v',['timberless-seam'])
  cut.wall('concrete',6.14,10.13,'u',['safety-u'])
  cut.furnish([['tip','ore-carrier',5.1,9.51,bar],['wall','rock',3,11.84,bulk],
    ['box','signal',.86,7.7,bulb(),'Railroad mirror','The mirror reflects both the upper track and the lower one—both lines follow the ore trolley when you move it.','Signal'],
    ['safe','iron-grate',8.26,11.71,low,'Sluice gate','A small black signal flag tells the miners below when it’s safe to open the sluice.','Call'],
    ['ore','mine-rubble-fan',7.43,5.61,bar]])
  const crew={...weapon('pistol',1,13,54),hp:27,faction:'jumpers',when:no('bh-clear'),dir:4}
  cut.talk('jumper','Claim foreman','New owners','Jacket',6.51,7.78,'He keeps a hard candy tucked in his cheek.',crew)
  cut.talk('pistoleer','Hill gun','New owners','Leather',9.15,8.39,'His empty holster looks more expensive than the gun in his hand.',{...crew,...weapon('spear',1,10,51)})
  cut.finish(1.4,9.31)
  way('hook',right,'gunpit',left)
  way('cubby',left,'gunpit',top)
  const taps=hall('cisterns','Broken Hills · Water cut','works',-2)
  taps.wall('bay',5.39,5,'v',['safety-v'])
  taps.furnish([['pipe','long-drain',6.87,7.54,flat],['pump','green-treatment-pump',8.16,7.56,bulk],
    ['rail','hand-valve',7.9,9.14,bulb(),'Water gauge','An enamel dipstick has one chalk mark halfway up and a second line right at the top.','Divide'],
    ['cup','wooden-stool',.34,11.3,shade],['wet','bucket-lid',1.69,11.42,flat],
    ['open','windlass',3.87,6.82,desk,'Relief hoist','Send a water load down on the hoist and there’ll be room to haul someone back up.','Order'],
    ['fare','small-screen',1.51,7.27,shade,'Haulage pipe','Two voices shout back from the lower tunnel as a pulley whines overhead.','Hail']])
  taps.talk('dry-shift','Shaft tenant','Holdouts','Peasant',2.9,9.67,'He props his bad leg up on a tall stool.',{when:no('bh-relieved')})
  taps.finish()
  way('gunpit',right,'cisterns',left,2,{require:[yes('bh-clear'),'The claim-jumpers control the slope. Clear them out first.']})
  const lower=hall('rest','Broken Hills · The lower tool room','adit',-3)
  lower.wall('bulkhead',5,10,'v',['plating-v','plating-v'])
  lower.furnish([['gear','tool-bench',6.52,7.01,desk,'Lower repair shelf','A spare mine prop is held in place with a single pin and a length of bent wire.','Pull'],
    ['frame','iron-coupling',.45,8.11,bar,'Mine gate','This gate always opened from the other side. Two fist-sized dents sit right at head height.','Check'],
    ['pouch','lunch',7.56,10.47,low],['crib','partition-bed',3.09,6.5,bulk],['box','handcart',1.1,11.43,bar]])
  lower.talk('cup-man','Tool keeper','Last crew','Peasant',5.03,8.4,
    'No lamp burns overhead. He hums a little tune and writes notes in his ledger instead of numbers.')
  lower.finish()
  way('cisterns',foot,'rest',top)
}
