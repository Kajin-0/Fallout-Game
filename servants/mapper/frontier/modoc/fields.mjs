// Fixed rows, footsteps and repair patches. Preserve the width of the
// cart lanes, the exits and the sight lines to the people on the porches.
import {apron} from '../surfaces.mjs'
import {light,flat,look} from '../author.mjs'

export function farm(b){
  const t=apron(b)
  t.band('dust',.8,['beige-rut','shoulders','double-rut','crossed-hoof-ruts','rippled-mud','quartz-furrow','bank-wear'])
  t.band('crop',.96,['wild-lawn','broken-black-loam','old-grain','dark-loess'])
  t.band('dust',.84,['wheel-scar','worn-pack-road','faded-pack-road','pebble-bed'])
  t.band('sward',.68,['moss-gravel','cinder-apron','oat-gravel-pocket','gravel-crest'])
  return t
}

export function household(b){
  const {row,run,face,top,trace,cover}=farm(b)
  cover('kitchen','shingles',[[0,2,'zinc'],[0,3,'zinc'],[0,4,'zinc'],[4,1,'zinc']])
  cover('mend','long-wood',[[0,0,'pine-roof'],[0,1,'pine-roof'],[0,2,'pine-roof'],[0,3,'pine-roof'],[0,4,'pine-roof']])
  cover('shop',null,[[3,0,'pinhole-seam'],[3,1,'pinhole-seam'],[3,2,'pinhole-seam']])
  top('mend','bobbin','ceramic-chimney',4.45,.89)
  top('shop','ladder','vent-stack',1.15,3.2,{scale:.68})
  face('mend','salvaged','backlit-window',11.84,11.04,76,{...light(.38,105),scale:.96})
  face('mend','button','fair-flags-u',11.76,11.1,123)
  face('kitchen','dish','backlit-window-side',2.12,8.22,92,{...light(.33,124)})
  face('shop','proofed','backlit-window-side',1.14,20.19,85)
  face('shop','handles','carpenter-board',-3.72,21.1,36,{scale:.9})
  // Crockery tiles outside the stone kitchen. Sawdust where the wagons turn.
  row(-6,10,3,'rippled-mud','bank-wear','broken-brick-edge')
  row(-3,10,5,'brick-median','mortar','mortar','brick-median','brick-median')
  row(8,11,5,'pale-split-boards','dusty-boardwalk','pale-split-boards','dusty-boardwalk','pale-split-boards')
  row(-5,16,6,'paddock','worn-pack-road','crossed-hoof-ruts','crossed-hoof-ruts','wheel-scar','grit')
  run(1,17,5,'crossed-hoof-ruts','wheel-scar','wide-boardwalk','faded-pack-road','grit')
  run(3,16,9,'wheel-scar','worn-pack-road','wheel-scar','faded-pack-road','pebble-bed')
  run(5,16,9,'faded-pack-road','wheel-scar','worn-pack-road','pebble-bed')
  row(6,14,13,'wheel-scar','faded-pack-road','pebble-bed','wheel-scar','worn-pack-road')
  row(-11,14,8,'wheel-scar','faded-pack-road','pebble-bed','worn-pack-road')
  for(const u of [6,7])run(u,4,7,'wild-lawn','wild-lawn','moss-gravel','wild-lawn')
  row(8,17,6,'oat-gravel-pocket','rippled-mud','rippled-mud','shallow-cut','rippled-mud','bank-wear')
  row(9,18,4,'bank-wear','crossed-hoof-ruts','rippled-mud','rippled-mud')
  trace('loose-sole','old-cast-bootprint',6.19,11.94,'Wet print','Toes, heel, toes — somebody tested a freshly resoled boot in the pump puddle, and the right foot’s still leaking.')
  // The long table runs towards the viewer. Seat the two trays either
  // side of the seal, with the small gift on the kitchen bench.
  Object.assign(b.sites.get('tidy'),{offset:[-35,-28],scale:.78})
  Object.assign(b.sites.get('china'),{offset:[-11,-47],scale:.78})
  b.on('present','pale-eggs',-.21,10.47,{...flat,offset:[-26,-37],depth:12,scale:.67,castsShadow:false,
    ...look('Wedding present','Two pale eggs nestled in wood shavings — one of them carved out of pine.')})
  trace('step','porch-mat',9.67,11.39)
  trace('flower','salt-flower',7.79,10.48,null,null,.57)
  trace('scattering','dry-plant',6.65,9.76)
  trace('basket','weed',6.72,9.52,null,null,.81)
  trace('forage','white-needle-grass',8.16,19.08,null,null,.78)
}

export function threshing(b){
  const {row,run,face,top,cover,trace}=farm(b)
  cover('house','stitched-ridge',[[3,1,'corrugation'],[3,2,'corrugation']])
  cover('rack','long-wood',[[0,2,'pine-roof'],[1,2,'pine-roof'],[2,2,'pine-roof'],[3,2,'pine-roof'],[4,2,'pine-roof'],[5,2,'pine-roof'],[6,2,'pine-roof'],[7,2,'pine-roof']])
  top('rack','vent-l','vent-stack',1.05,2.54,{scale:.82})
  top('rack','vent-r','vent-stack',6.81,2.54,{scale:.82})
  face('rack','hoist','hoisting-hook',5.6,10.23,61,{scale:.89})
  face('rack','high-l','cabin-shutter',.68,10.12,97)
  face('rack','high-r','cabin-shutter',7.12,10.12,97)
  face('house','gentry','backlit-window',-3.12,21.08,92,light(.51,147))
  face('house','paper','backlit-window',-.53,21.08,92,light(.51,147))
  // The same gauge runs from the mouth of the barn to the pulleys.
  row(5,10,4,'wheel-scar','worn-pack-road','wheel-scar','faded-pack-road')
  row(8,6,6,'dusty-boardwalk','crossed-hoof-ruts','wheel-scar','beige-rut','wheel-scar','rippled-mud')
  run(13,7,5,'wheel-scar','crossed-hoof-ruts','rippled-mud','crossed-hoof-ruts','wheel-scar')
  row(-12,12,15,'wheel-scar','worn-pack-road','wheel-scar','faded-pack-road')
  run(4,13,11,'wheel-scar','faded-pack-road','pebble-bed','wheel-scar','faded-pack-road')
  run(5,14,10,'double-rut','rippled-mud','bank-wear','crossed-hoof-ruts')
  for(let u=2;u<=3;u++)run(u,17,5,'wild-lawn','moss-gravel','wild-lawn','wild-lawn')
  row(-6,15,6,'wild-lawn','wild-lawn','moss-gravel','rippled-mud','bank-wear','moss-gravel')
  trace('lintel','shavings',5.32,10.36,'Split pins','Someone hammered the door-track pins flat so nobody can slide the barn door off its runners.')
  trace('straw','white-needle-grass',-.25,10.14)
  trace('bale','blackened-bunchgrass',8.83,14.56,null,null,.49)
  trace('shed','brush',8.33,14.73)
  trace('wisp','thorns',10.82,8.85)
}

export function yards(b){
  const {row,run,face,cover,trace}=farm(b)
  cover('tally','ash-white-corrugation',[[3,1,'corrugated-overlap'],[3,2,'corrugated-overlap'],[3,3,'corrugated-overlap']])
  face('tally','scale-head','winder-wheel',8.64,9.16,72,{scale:.68})
  face('tally','after-hours','backlit-window',12.12,9.09,85,light(.49,127))
  row(8,9,5,'cement','galvanized-porch-edge','galvanized-porch-edge','galvanized-porch-edge','shallow-cut')
  for(let v=5;v<8;v++)row(-4,v,6,'crossed-hoof-ruts','bank-wear','crossed-hoof-ruts','rippled-mud')
  for(let v=15;v<=18;v++)row(-5,v,8,'rippled-mud','crossed-hoof-ruts','rippled-mud','bank-wear','dust')
  row(9,12,11,'worn-pack-road','faded-pack-road','wheel-scar','pebble-bed')
  row(-11,12,12,'wheel-scar','faded-pack-road','worn-pack-road','wheel-scar')
  row(1,8,6,'coarse-scree-apron','rubble','ground-in-gravel','cement','ground-in-gravel','rough-pavement-patch')
  row(0,15,6,'bank-wear','rippled-mud','rough-pavement-patch','rough-pavement-patch','ground-in-gravel','ground-in-gravel')
  row(1,9,8,'chipped','alloy','alloy','alloy','alloy','alloy','alloy','cement')
  row(1,14,8,'cement','alloy','alloy','alloy','alloy','alloy','alloy','cement')
  run(5,15,7,'wheel-scar','worn-pack-road','pebble-bed','faded-pack-road')
  run(6,15,7,'crossed-hoof-ruts','bank-wear','crossed-hoof-ruts','rippled-mud')
  trace('lick','pale-split-stone',-2.83,6.07,'Salt lick','Half a wheel of cattle salt, licked completely hollow right at calf height.',.69)
  trace('hoof','shavings',.34,16.33)
  trace('bunch','brush',-5.88,15.38)
  trace('stall','dry-plant',-5.62,15.25)
}
