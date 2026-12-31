// Axial offsets in original hex steps. Turns change the *layout* only.
// Never turn a sprite, exchange the floor axes or rescale a contact.
export function random(seed){
  if(!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff)throw Error('Use an unsigned 32-bit seed.')
  return n=>{
    let x=seed=(seed+0x6d2b79f5)>>>0
    x=Math.imul(x^x>>>15,x|1)
    x^=x+Math.imul(x^x>>>7,x|61)
    return ((x^x>>>14)>>>0)*n/4294967296|0
  }
}
export function layout(d,seed){
  const roll=random(seed),pick=a=>a[roll(a.length)]
  const cells=new Map()
  const turn=pick(d.axes)
  function put(q,r,art){
    for(let i=0;i<turn;i++)[q,r]=[-r,q+r]
    const key=q+','+r
    if(cells.has(key))throw Error('Coincident design pins in '+d.id)
    cells.set(key,{q,r,art:pick(art.split(' '))})
  }
  // Draw a deliberate gap before distributing the remaining members.
  function line(q,r,dq,dr,n,art,gap=-1){
    for(let i=0;i<n;i++)if(i!==gap)put(q+i*dq,r+i*dr,art)
  }
  d.draw({put,line,roll,pick})
  return [...cells.values()]
}

const grass='weed01 weed02 weed03 weed04', tips='weed24 weed25 weed26'
export const dry=[
  ['seed-pair','Grass · paired seed heads','desert1',12093,'earth',[0,1,2,3,4,5],
    ({put,roll})=>{put(0,0,tips);put(1,0,roll(2)?grass:tips)}],
  ['grass-tongue','Grass · tapering tongue','desert2',15083,'earth',[0,2,5],
    ({put,line,roll})=>{line(-1,0,1,0,2+roll(2),grass);put(-1,-1,tips)}],
  ['wind-row','Grass · broken windrow','desert1',25089,'earth',[0,1,5],
    ({put,line,roll})=>{
      const n=6+roll(3)
      line(-3,0,1,0,n,grass,2+roll(2));put(1,-1,tips)
    }],
  ['grass-islets','Grass · divided clumps','desert2',20093,'earth',[0,1,2,4],
    ({put,roll})=>{
      put(-2,0,grass);put(-2,1,tips)
      put(2,0,grass);put(3,-1,tips);if(roll(2))put(3,0,grass)
    }],
  ['dust-scuff','Soil · scuffed crossing','gecksetl',14878,'earth',[0,1,5],
    ({put,roll})=>{
      put(-2,1,'weed11');put(-1,0,'weed12 weed13');put(1+roll(2),1,'weed14')
      put(0,1,'weed12');put(-1,2,'weed13');put(-3,1+roll(2),grass)
    }],
  ['washout','Soil · widening wash','desert6',20483,'earth',[0,2,5],
    ({put,roll})=>{
      put(-2,0,'weed19 weed20');put(0,0,'weed22 weed23')
      put(1,-1,'weed20');put(1+roll(2),1,'weed23');put(-3,1,tips)
    }]
]

const grit='roks roks2 roks3', heap='rock09 rock10'
const chips='drock3 drock4 drock7', scrub='maryj01 maryj02', sapling='tree4 tree5 tree6'
const canopy='tree7 tree8 tree9', thorn='bush1 bush2 bush3'
export const stones=[
  ['pebble-fan','Stones · braided fan','desert7',15286,'earth',[1,2,4,5],
    ({put,line,roll})=>{
      line(-2,0,1,0,4,grit,roll(2));line(-1,-1,1,0,2+roll(2),grit)
      put(1,-2,grit);put(-3,1,grit)
    }],
  ['scree-run','Scree · descending chips','klatrap',13906,'earth',[0,2],
    ({put,roll})=>{
      put(-2,0,'drock5');put(-1,0,'drock3');put(1,-1,'drock6')
      put(1,1,'drock7');put(3+roll(2),0,'drock7');put(-1,-2,grass)
    }],
  ['split-ledge','Boulders · walk-through cleft','klagraz',21526,'earth',[0,3],
    ({put,roll})=>{
      put(-2,0,heap);put(-3,1,'drock2');put(-2,-1,grit)
      put(2,-1,heap);put(3,roll(2),'drock3');put(2,2,'drock7')
    },'Keep the central cleft open.'],
  ['outcrop','Outcrop · crown and toe','argarden',21879,'earth',[0,3],
    ({put,roll})=>{
      put(-1,0,'rock09');put(1,-1,'rock10');put(0,1,'drock2')
      put(-2,2,grit);put(2+roll(2),0,grit)
    }],
  ['talus-tail','Talus · slab to gravel','klagraz',18101,'earth',[0,1,3],
    ({put,roll})=>{
      put(-3,0,'drock1');put(-2,1,'drock8');put(0,0,'drock2')
      put(1,-1,chips);put(2,0,'drock6');put(3+roll(2),1,'drock7')
    }],
  ['stone-halo','Stones · broken ring','klatrap',15887,'earth',[0,1,4],
    ({put,line,roll})=>{
      line(-1,-1,1,0,3,chips);put(-2,0,'drock2')
      put(-2,1,'roks2');if(roll(2))put(1,0,'drock7')
    },'Open toward the path.'],
  ['stone-verge','Rock and dry shoots','klagraz',15711,'earth',[1,4],
    ({put,roll})=>{
      put(0,0,heap);put(2,-1,'drock4');put(1,1,grass)
      put(-2,0,'drock6');put(-3,roll(2),tips)
    }],
  ['fines','Gravel · light trailing edge','klatrap',14505,'earth',[0,1,2,3,4,5],
    ({put,line,roll})=>{
      line(0,0,1,-1,2,'drock7');put(-1,0,'roks2');put(-3,1,'slimeis1 slimeis4')
      put(3,-1-roll(2),'drock7')
    }]
]
export const plants=[
  ['thorn-wedge','Scrub · dry wedge','klatrap',17907,'earth',[0,2,4],
    ({put,roll})=>{
      put(0,0,thorn);put(-1,-1,'bush1');put(2,-1,'bush2')
      put(-2,1,grass);if(roll(2))put(1,2,tips)
    }],
  ['cactus-toe','Cactus · rock shelter','argarden',26504,'earth',[0,2,3,5],
    ({put,roll})=>{
      put(0,0,'cac1000');put(2,-1,'cac2000');put(1,1,grit)
      put(-2-roll(2),0,'drock3')
    }],
  ['spine-row','Cactus · planted aisles','desert6',11895,'field',[0],
    ({line,roll,put})=>{
      line(0,-2,0,2,3,'cac1000');line(-4,-2,0,2,3,'cac2000',roll(3))
      put(0,roll(2)?3:-3,'weed03')
    },'Keep the four-step aisle.'],
  ['tumble','Dry snag · wind catch','desert7',20287,'earth',[0,3],
    ({put,roll})=>{
      put(0,0,'tre1000');put(-1,1,'tum1000');put(1,-1,grass)
      put(3,roll(2),tips);put(-2,0,grit)
    }],
  ['brush-island','Low brush · stone pocket','argarden',21919,'earth',[1,3,5],
    ({put,roll})=>{
      put(0,0,scrub);put(0,-1,scrub);put(-2,1,'drock3')
      put(2,-1,grit);if(roll(2))put(1,2,'corn6')
    }],
  ['snag-line','Woodland · thin snags','klagraz',15713,'earth',[0,3],
    ({put,roll})=>{
      put(0,0,sapling);put(0,-1,sapling);put(3,-2,sapling)
      put(2,0,heap);put(-1-roll(2),1,tips)
    }],
  ['forest-gap','Trees · forked approach','argarden',15874,'earth',[0,3],
    ({put,roll})=>{
      put(-2,0,canopy);put(-3,1,canopy);put(-2,-2,grit)
      put(2,-2,canopy);put(3,-1,canopy);put(2+roll(2),2,grit)
    },'Leave the fork passable.'],
  ['nurse-rock','Trees · boulder pocket','argarden',23130,'earth',[0,2,3],
    ({put,roll})=>{
      put(0,0,'drock1');put(1,-2,canopy);put(-2,1,canopy)
      put(-2,2,scrub);put(2+roll(2),1,'corn6')
    }],
  ['green-break','Canopy · lawn opening','vctycocl',16280,'green',[0,3],
    ({put,roll})=>{
      put(-3,0,'tree10');put(2,-2,'tree11')
      put(-3,2,scrub);put(2+roll(2),0,scrub);put(3,1,'drock3')
    }],
  ['back-belt','Backdrop · double tree belt','argarden',17066,'earth',[0],
    ({line,roll})=>{
      line(-5,-2,1,0,9+roll(3),canopy)
      line(-5,-1,1,0,3+roll(2),canopy)
      line(1,-1,1,0,2+roll(2),canopy)
      line(-5,0,2,0,5,grit,roll(5))
    },'Background only. Fit against a closed rear boundary.']
]

const corn='corn1 corn2 corn3', heads='cab1 cab2'
export const edges=[
  ['pass-toe','Pass · sparse threshold','mountn1',17888,'pass',[0],
    ({put,roll})=>{
      put(0,0,tips);put(-5,2+roll(2),'weed01');put(-6,3,'weed04')
    },'On the recovered six-part cliff floor only. Keep both ends intact.'],
  ['corn-furrow','Crops · twin furrows','modgard',15496,'field',[0],
    ({line,roll,put})=>{
      line(-2,-1,0,2,3,corn);line(0,-2,0,2,3,corn,roll(3))
      put(2,-2,'corn6');put(2,0,corn)
    },'Follow the long furrow.'],
  ['cabbages','Crops · cabbage bed','modgard',19901,'field',[0],
    ({line,put,roll})=>{
      line(-2,0,2,-1,4,heads);line(-2,1,2,-1,4,heads,roll(4))
      put(0,2,scrub)
    }],
  ['missed-harvest','Crops · weedy fallow','modgard',14093,'field',[0],
    ({put,line,roll})=>{
      line(-2,0,2,-1,4,'corn6',roll(3))
      put(-2,2,thorn);put(2,1,scrub);put(3,-2,grass);put(-1,3,'weed10')
    }],
  ['maize-block','Crops · thick headland','gstfarm',9703,'field',[0],
    ({line,roll})=>{
      for(let i=-1;i<=1;i++)line(i*2,-2-i,0,1,5,'corn4 corn4 corn5',roll(6))
      line(-2,4,2,-1,3,'corn6 corn7',roll(3))
    },'Leave an aisle after the last row.'],
  ['crop-step','Crops · staggered stalks','gecksetl',26893,'field',[0],
    ({put,line,roll})=>{
      line(-2,0,0,1,4,'corn5 corn6 corn7',1+roll(2))
      line(0,-1,0,1,3+roll(3),'corn4 corn5');put(-4,1+roll(3),'corn9')
    }],
  ['road-elbow','Shoulder · broken tarmac','city1',20092,'verge',[0],
    ({put,roll})=>{
      put(0,0,tips);put(1,0,grass);put(-2,0,'weed07')
      put(-2,2+roll(2),grass);put(-3,2,tips)
    },'Keep hard roadway empty.'],
  ['beach-line','Bank · stranded debris','coast1',20925,'bank',[0],
    ({put,roll})=>{
      put(0,0,'shorjnk1');put(0,4+roll(2),'shorjnk2')
      put(5,-2,grass);put(6,-2,tips)
    },'Keep the stranded pieces at the wash line.'],
  ['dune-lip','Bank · outer dune','coast1',16326,'bank',[0],
    ({put,roll})=>{
      put(0,0,'shorjnk2');put(6,-4,grass)
      put(7,-4,grass);put(6,2+roll(2),tips);put(7,2,grass)
    },'Keep the scattered tufts inland.']
]

const chipsOfMetal='trash2 trash3 trash4'
export const yards=[
  ['crate-apron','Yard · delivery crates','desert6',19488,'earth',[0],
    ({put,roll})=>{
      put(0,0,'crate1');put(1,-1,'crate2');put(-1,1,'crate3')
      put(2,0,'weed13');put(1+roll(2),2,grass)
    },'Leave the unloading face open.'],
  ['standpipe','Yard · worn well apron','vctyctyd',17091,'apron',[0],
    ({put,roll})=>{
      put(0,0,'well2');put(-2-roll(2),1,'bush1');put(2,-1,'weed11 weed12')
      put(3,-1-roll(2),'weed13');put(-2,-1,'weed14')
    },'Scenery only. Leave the near lip clear.'],
  ['cull-pile','Yard · broken boxes','gecksetl',20853,'earth',[0,3],
    ({put,roll})=>{
      put(0,0,'boxes2');put(-2,1,'boxes3 boxes4')
      put(-1,-1,'weed11 weed12');put(2,roll(2),'weed13');put(3,-1,grass)
    }],
  ['drum-stack','Depot · staggered drums','mbclose',16105,'earth',[0],
    ({line,roll,put})=>{
      line(-1,-1,1,0,4,'barrel4 barrel5')
      line(-1,0,1,0,4,'barrel3 barrel4',roll(4))
      put(-2,1,'brl1000 brl2000');put(2,1,'barrel2')
    },'Stacks step down toward the loading aisle.'],
  ['barrel-strip','Depot · weathered siding','gecksetl',26880,'apron',[0],
    ({put,roll})=>{
      put(0,0,'barrel4');put(2+roll(2),-1,'barrel2');put(-3-roll(2),1,'barrel3')
      put(-1,0,'weed20');put(4,-2,'weed22');put(-4,2+roll(2),'weed23')
    }],
  ['tyre-patch','Depot · tyre and scuff','desert7',18113,'earth',[0,3],
    ({put,line,roll})=>{
      put(0,0,'tirs002');line(-2,-1,0,1,4,grit,roll(3))
      put(-3,2,grit);put(2,-1,'trash4')
    }],
  ['scrap-drift','Ruins · trapped litter','desert7',14280,'earth',[0,3],
    ({put,line,roll})=>{
      put(0,0,'tree9');line(-2,1,1,-1,3,scrub)
      put(-1,1,chipsOfMetal);put(1,-1,chipsOfMetal);put(-2-roll(2),2,'trash2 trash3')
    }],
  ['paper-corner','Ruins · paper boxes','city2',16870,'verge',[0],
    ({put,roll})=>{
      put(0,0,'newsp1');put(-2,1,'newsp6')
      put(-3-roll(2),2,'trash3');put(2,-1-roll(2),'trash2 trash3')
    },'Face the pavement. Leave the fronts clear.'],
  ['rust-pocket','Ruins · exposed steel','city2',22932,'earth',[0,3],
    ({put,roll})=>{
      put(0,0,'rock10');put(1,0,'rock09');put(-1,2,'drock4')
      put(-3,0,'njunk2');put(-2,-1,'trash2 trash3');put(2,-1-roll(2),'bush3')
    }],
  ['spoil','Ruins · broken masonry','mbclose',23286,'earth',[0,2],
    ({put,line,roll})=>{
      put(0,0,'rubble1');put(0,1,heap);put(-1,0,heap)
      line(-3,2,1,0,3,heap,roll(3));put(2,-1,'roks3');put(3,-2,'drock3')
    }]
]
