// Build from the street out. Each return establishes a side or back
// yard. Leave the working faces clear of gates and keep the public lanes.
import {low,flat,repeat,light} from '../author.mjs'
import {surface} from '../surfaces.mjs'

const pasture=['old-grain','broken-black-loam','dark-loess']
const track=['tread','worn-pack-road','tread','tread','wheel-scar']
const brick=['brick-median','paved-walk']
const yard={
  fork(b,s){
    // The asphalt breaks up where the public track meets the plant road.
    // Keep both ruts continuous through the junction past the salvage sign.
    s.row(1,11,6,'shale','crossed-hoof-ruts','worn-asphalt-shoulder','gravel-bite','blistered-tar','worn-tar-bank')
    s.row(0,12,5,'settled','wheel-scar','double-rut','dust-over-tar','blistered-tar')
    s.row(2,13,6,'tread','crossed-hoof-ruts','gravel-bite','dust-over-tar','worn-tar-bank','blistered-tar')
    s.run(3,1,10,'wheel-scar','double-rut','crossed-hoof-ruts','settled')
    s.run(3,14,11,'crossed-hoof-ruts','wheel-scar','settled','double-rut')
    s.row(-4,9,5,'boards-floor','dusty-boardwalk','wide-boardwalk','dusty-boardwalk','loose-warehouse-boards')
    s.row(7,9,4,'dusty-boardwalk','boards-floor','wide-boardwalk','dusty-boardwalk')
    s.run(10,10,4,'worn-asphalt-shoulder','blistered-tar',null,'worn-tar-bank')
  },
  downtown(b,s){
    // The street grew around a horse rail. The raised sidewalk now
    // bridges the rail in front of a private office.
    for(let i=0;i<5;i++){
      s.run(-4+i,14,2,'dusty-boardwalk','boards-floor')
      s.run(10+i,14,2,'wide-boardwalk','staggered-pine-boards')
    }
    // Planks are worn through where the uphill mine road crosses Main.
    for(const j of [10,14])s.row(4,j,5,'loose-warehouse-boards','eroded-break','ground-in-gravel','eroded-break','dusty-boardwalk')
    s.run(6,1,9,'wheel-scar','repaired-spoil','settled','double-rut')
    s.run(6,15,11,'settled','wheel-scar','crossed-hoof-ruts','double-rut')
    b.wall('rail',-6.26,15.5,'u',['round-rail','round-rail',1.98,'round-rail','round-rail'])
    b.wall('loss',15.61,17.41,'v',repeat('rails',4))
    for(const [i,u,v] of [[0,-4.5,9.36],[1,-4.89,15.6],[2,14.72,9.46],[3,13.83,16.1]]){
      b.on('pillar-'+i,'ballasted-pole',u,v,{scale:1.22,foot:[24,16]})
    }
    b.on('tanker','tanker',-5.43,8.14)
    b.on('carton','fallen',14.54,19.48,low)
    b.on('rope','sacks',14.95,20.37,low)
    b.on('window','bent-lantern',.61,16.83,light(.66))
    b.on('seat','worn-chair',.93,17.66,low)
    b.on('burn','scorch',1.2,17.52,flat)
    b.story('seat','Porch chair','A bullet punched clean up through the wooden seat, and someone with a steady hand plugged the splintered hole with lead.')
    b.on('yard','juniper',1.76,20.76)
    b.on('tree','grey-tree',-6.62,16.7)
    b.on('stumps','split-wood',-6.41,17.8,low)
    b.on('sand','mounds',10.56,4.61,flat)
    b.on('grit','block-heap',11.92,4.86,low)
    b.on('chalk','square-board',2.24,7.52,low)
  },
  tables(b,s){
    // Casino faces its own loading dock. Rent-paying customers go around.
    for(let j=11;j<=12;j++)s.row(-4,j,13,'staggered-pine-boards','boards-floor','boards-floor')
    for(let j=7;j<=13;j++)s.row(-5,j,2,'broken-black-loam','tread')
    b.wall('corral',-3.3,18,'u',['rail','rail',2,'rail'])
    b.wall('side-tie',-3.3,18,'v',repeat('rails',4))
    b.on('rack','hitch',-2.23,19.1,low)
    b.on('bag','worn-chair',-1.8,18.94,low)
    b.on('straw','shavings',-1.41,20,flat)
    b.on('band','ballasted-pole',-3.28,11.6)
    b.on('call','iron-trade-lamps',1.74,11.43,light(.67))
    b.on('red','thin-chase-lights',8.81,11.14,light(.41))
    b.on('blue','wrapped-chase-lights',3.31,11.16,light(.44))
    b.on('weekend','truck',11.23,18.76)
    b.on('barrels','twins',10.07,18.25,low)
    b.on('dry','bottles',10.29,17.67,flat)
    b.story('barrels','House whiskey barrels','One barrel smells like real whiskey; the other has a rubber hose running straight back to the kitchen water tap.')
    b.on('drip','scorch',9.6,18,flat)
    s.row(8,18,5,'dust-over-tar','gravel-bite','ground-in-gravel')
  },
  heights(b,s){
    for(let j=9;j<=11;j++)s.row(-3,j,14,'wild-lawn')
    s.row(-3,10,14,...brick)
    for(let j=0;j<3;j++)s.run(3+j,4,6,'wild-lawn')
    for(const x of [-2.72,2.2,7.24,11.38])b.on('avenue-'+Math.round(x+4),'orchard',x,9.62)
    b.on('drop','potting-bed',8.51,10.92,low)
    b.on('cane','stool',6.46,10.9,low)
    b.story('drop','Terraced flowerbed','Damp wads of chewing tobacco are tucked under the topsoil—the gardener buried a miner’s spit-outs at each root to keep bugs off the flowers.')
    b.on('stump','petrified-stump',-3.3,20.22,low)
    b.on('fruit','snag',-4.8,20.52)
    b.on('corner','coal',9.61,17.25,low)
    b.on('shoe','fallen',9.84,17.65,low)
  },
  headframe(b,s){
    b.wall('stockade',-7.15,5.46,'v',['basalt-spandrel','basalt-spandrel','hewer-seam','crosscut-joint'])
    for(let u=10;u<=16;u++)s.run(u,16,6,'dark-loess','repaired-spoil','broken-black-loam')
    s.run(8,10,8,'open-cable-guides','narrow-tram-channel')
    b.wall('tailings',8,21,'u',['rail','rail','rail','rail'])
    b.on('loose','high-slag-cone',15.39,19.41,{scale:1.33})
    b.on('read','cobble-bank',15.28,17.81,flat)
    b.on('lost','mounds',10.71,18.03,flat)
    b.on('pit','caved-hole',11.22,20.31,flat)
    b.on('hill','block-heap',8.9,19.96,low)
    b.on('up','cantilever-beam',8.12,16.18)
    b.on('back','siding-rail',7.91,16.46,low)
    b.on('slab','crow-rock',-5.27,5.98)
    b.on('hole','cone-rock',-5.45,8.24)
    b.on('black','scorch',-4,9.53,flat)
  },
  gardens(b,s){
    b.wall('private',-4.3,20.86,'u',[...repeat('round-rail',2),2.71,...repeat('round-rail',3)])
    b.wall('service',13,2,'v',repeat('twin-rail',5))
    for(let i=0;i<4;i++){
      s.run(13+i,3,5,'wild-lawn')
      b.on('windbreak-'+i,i===1?'garden-tree':'orchard',14,3.66+1.19*i,{scale:i===2?1.12:.91})
    }
    for(let i=0;i<3;i++){
      s.row(7,17+i,5,'wild-lawn')
      s.row(-3,18+i,6,'wild-lawn')
    }
    s.run(9,17,4,...brick)
    b.on('border','potting-bed',7.6,18.41,low)
    b.on('almond','orchard',11.88,18.81)
    b.on('honey','basin',10.49,18.57,low)
    b.story('honey','Stone birdbath','The basin holds enough rain and sprinkler water to wash a kid—and sure enough, a sliver of blue soap sits under the mosquito larvae at the bottom.')
    b.on('snips','tray',7.55,18.72,flat)
  },
  porches(b,s){
    // The street can be read even at night. Carts go around the
    // draw well. A narrow set of dry boards joins the public rooms.
    s.row(-4,10,5,'dusty-boardwalk','staggered-pine-boards','boards-floor','dusty-boardwalk','loose-warehouse-boards')
    s.row(7,10,5,'boards-floor','dusty-boardwalk','weathered-warehouse-boards','staggered-pine-boards','dusty-boardwalk')
    s.row(-6,15,6,'weathered-warehouse-boards','dusty-boardwalk','boards-floor')
    s.row(1,10,3,'dark-loess','brick-median','dark-loess')
    s.run(5,2,22,'wheel-scar','double-rut','crossed-hoof-ruts','wheel-scar')
    s.run(4,12,3,'tread','dusty-boardwalk','settled')
    s.run(6,12,3,'crossed-hoof-ruts','settled','wheel-scar')
    b.wall('field',13.5,11.67,'u',repeat('round-rail',5))
    b.wall('far',18.5,5.67,'v',repeat('twin-rail',6))
    b.wall('yard',-8.5,21.21,'u',[...repeat('round-rail',3),1.8,...repeat('round-rail',3)])
    b.on('guest','shirt-pole',-6.91,19.77)
    b.on('shower','basin',-6.78,20.43,low)
    b.on('pipe','long-drain',-.61,11.34,flat)
    b.on('cup','iron-spout',.79,11.07,low)
    b.on('pears','handcart',11.84,11.32,low)
    b.on('load','fruit-and-jars',12.42,11.44,low)
    b.story('load','Pears in syrup','The big glass jar looks packed with scraps of pear peel until a wrinkled brown thumb floats against the glass—no, wait, just a shriveled little pear after all.')
    for(let i=0;i<3;i++){
      b.on('stock-'+i,i===2?'palm-stump':'orchard',16.73,6+2*i)
      s.run(15+i,6,5,...pasture)
    }
    s.row(0,11,7,...track)
    for(let i=0;i<4;i++)s.run(11+i,12,5,...track)
    b.on('shed','lumber',10.41,16.74,low)
    b.on('stray','split-wood',11.68,16.71,low)
    b.on('stale','grey-tree',-.6,5.31)
    b.on('post','hitch',2.1,15.31,low)
  },
  brush(b,s){
    // Front yard of the meeting house doubles as a dance floor.
    for(let j=10;j<=12;j++)s.row(2,j,4,'staggered-pine-boards','boards-floor')
    b.wall('yard',-6.03,7.8,'u',repeat('round-rail',6))
    b.wall('yard-return',-.03,4.8,'v',repeat('twin-rail',3))
    b.on('gifts-bench','hall-bench',.64,10.87,low)
    b.on('warm','oil-light',1.22,10.66,light(.6))
    b.on('sing','tin-horn',3.48,10.73,low)
    b.story('sing','Gramophone horn','A papery wasp nest fills the brass horn behind a festive bow of red ribbon. The wedding march is going to be unforgettable.')
    b.on('stump','grey-tree',-2.41,6.92)
    b.on('bench','plank-table',-4.23,6.57,low)
    b.on('place','stool',-3.47,6.78,low)
    b.on('lass','orchard',-3.58,18.72)
    b.on('log','split-wood',-2.71,17.48,low)
    b.on('wash','shirt-pole',-.28,22.06)
    b.on('loose','basin',.68,22,low)
    s.row(6,15,8,'grit','tread','tread')
  },
  pens(b,s){
    b.wall('rear',-7,23,'u',[...repeat('round-rail',4),2,'round-rail','round-rail'])
    b.wall('repair',-7,19,'v',repeat('twin-rail',4))
    b.wall('store',13.3,17.7,'v',repeat('split-corral',4))
    b.on('stack','bundled-crates',12.51,18.62)
    b.on('tree','juniper',-5.6,21.56)
    b.on('shear','petrified-stump',-4.32,21.38,low)
    b.on('salt','sacks',-4.07,21.96,low)
    b.story('salt','Worn salt lick','The salt block has been licked down to a sharp point—and the tiny tracks pressed into the mud around it definitely have claws.')
    b.on('plug','plough',1.22,5.21,low)
    b.on('tin','fallen',-1.18,4.93,low)
    b.on('loaf','snag',-4.74,9.47)
    b.on('spare','tip-wagon',14.53,14.21,low)
    for(let j=13;j<=14;j++)s.row(5,j,10,...track)
    for(let i=0;i<3;i++)s.row(-5,21+i,4,...pasture)
    s.run(4,4,7,...track)
  },
  soak(b,s){
    b.wall('west',-6,10,'u',['round-rail','round-rail',2,'round-rail'])
    b.wall('bend',-6,5,'u',['round-rail','round-rail','round-rail'])
    b.wall('drying',14,16,'v',['twin-rail','twin-rail','twin-rail','twin-rail'])
    s.run(9,13,12,'dark-loess','old-grain')
    s.run(10,13,11,'broken-black-loam','dark-loess')
    for(let j=10;j<=11;j++)s.row(-4,j,10,...track)
    for(let i=0;i<6;i++)b.on('hot-'+i,'long-drain',9.34,14.11+i*1.65,flat)
    b.on('shift','standpipe',9.43,14.18)
    b.on('block','earth-line',9.41,21.8,flat)
    b.on('clog','green-reeds',10.23,21,low)
    b.on('lean','grey-tree',11.28,20.51)
    b.story('clog','Tannery outfall','The reed leaves rustle even though there isn’t a breath of wind—the whole runoff ditch is thick with flies.')
    b.on('trap','drum',-4.52,9.41,low)
    b.on('red','scorch',-3.86,9.35,flat)
    b.on('fire','oil-light',6.48,13.33,light(.61))
    b.on('pile','lumber',14.87,8.48,low)
  }
}
export function lots(b){
  yard[b.m.id]?.(b,surface(b))
}
