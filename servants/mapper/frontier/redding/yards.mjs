// The public apron gets sound concrete, the outlying mines get spoil.
// Follow the black ballast past the camp to the stock trail.
import {apron} from '../surfaces.mjs'
import {light,flat,look} from '../author.mjs'
import {cool} from '../settlement.mjs'

function shoulder(b){
  const t=apron(b)
  t.band('wheel',.84,['beige-rut','stamp','wheel-scar','worn-pack-road','faded-pack-road','crossed-hoof-ruts','rippled-mud','bank-wear','paddock'])
  t.band('ore',.88,['black-shingle','ashed','coarse-scree-apron','shale-patch','ridges','clinker','cobbled-spill'])
  t.band('grass',.74,['wild-lawn','old-grain','moss-gravel'])
  return t
}
function track(t,start,v,length){
  t.row(start,v,length,'clinker','ashed','clinker','black-shingle','ashed','clinker','clinker')
  t.row(start,v+1,length,'shale','fine-scree','shale','ground-in-gravel','coarse-scree-apron')
}
function freight(b){
  const t=shoulder(b)
  const {row,run,top,face,cover,trace}=t
  track(t,-11,9,35)
  row(-6,8,22,'ground-in-gravel','coarse-scree-apron','shale','gravel-bite')
  row(3,8,6,'cement','alloy','alloy','alloy','cement','cement')
  row(3,11,10,'recessed-edge-rail','recessed-edge-rail','rail-deck','recessed-edge-rail','recessed-edge-rail')
  row(3,14,10,'red-sill-rail','red-sill-rail','red-sill-rail','red-sill-rail','red-sill-rail','crushed-steel-sill')
  row(-5,15,8,'chipped','paved-walk','wide-kerb-bend','paved-walk','paved-walk','swept-kerb-bend','ground-in-gravel','cement')
  row(-12,13,8,'wheel-scar','faded-pack-road','pebble-bed','worn-pack-road')
  row(13,13,10,'ground-in-gravel','worn-asphalt-shoulder','wheel-scar','worn-pack-road','faded-pack-road')
  run(4,15,12,'wheel-scar','worn-pack-road','worn-pack-road','faded-pack-road')
  run(1,16,6,'chipped','cement','paved-walk','paved-walk','cement','ground-in-gravel')
  row(6,18,3,'gravel-bite','chipped','broken-inspection-collar')
  row(7,19,3,'gully-bend','rough-pavement-patch','ground-in-gravel')
  cover('depot','corrugation',[[0,0,'orange-patina'],[0,1,'orange-patina'],[0,2,'orange-patina'],[0,3,'orange-patina']])
  top('depot','bugle','enamel-signal-horn',1.29,2.94,{scale:.94})
  top('depot','air','heater-grate',4.41,.95)
  face('depot','handout','backlit-window',7.62,8.14,98,cool(119))
  face('depot','caution','hanging-warning-triangle',3.52,8.1,87)
  face('mess','vent','arch-vent',-4.23,20.05,82)
  face('mess','lookout','backlit-window',-.06,20.06,96,light(.42,145))
  // Keep the two service tables and the back lane open.
  trace('mortar-case','bucket-lid',-.43,15.51,'Tin plate','A single bullet hole with two hammer dents around it where somebody tried to pound the tin flat again.')
  trace('leak','spill',11.69,6.42,null,null,.65)
  trace('creep','weeds-rust',7.43,18.94)
  trace('bail','smashed-fence-section',-5.49,7.85)
}
function mine(b){
  const t=shoulder(b)
  const {row,run,top,face,trace,cover}=t
  track(t,-10,9,33)
  track(t,-7,15,17)
  row(-4,8,5,'boardwalk-left-bank','wide-boardwalk','dusty-boardwalk','wide-boardwalk','wide-boardwalk')
  for(let v=4;v<=7;v++)row(6,v,7,'ashed','clinker','black-shingle','cobbled-spill','shale-patch')
  row(3,7,6,'cobbled-spill','ashed','alloy','grating-supports','alloy','alloy')
  row(2,8,9,'pitted-marl','black-shingle','ashed','cement','cement','ashed','ridges','clinker','black-shingle')
  row(-2,11,10,'rough-pavement-patch','cement','cement','chipped','rough-pavement-patch')
  row(-2,13,9,'chipped','cement','ground-in-gravel','rough-pavement-patch')
  run(4,17,7,'wheel-scar','worn-pack-road','crossed-hoof-ruts','faded-pack-road')
  row(10,15,7,'shale-patch','coarse-scree-apron','cobbled-spill','clinker')
  row(11,16,6,'coarse-scree-apron','gully-bend','fine-scree')
  cover('assay','nail-row',[[1,3,'long-wood'],[0,3,'long-wood']])
  face('assay','shutters','backlit-window',-3.29,8.11,93,light(.44,140))
  face('assay','lock','cabin-shutter',.35,8.08,83)
  top('assay','flue','iron-spout',3.57,.9)
  trace('tailings','loose-ironstone',12.9,7.17)
  trace('spill-east','coal-spall',11.65,7.65,null,null,.76)
  trace('spoil','loose-ironstone',15.37,7.52,null,null,.66)
  trace('hat','tin-marker',.54,11.97,'Bird tally','“Clover. Joe. Feather. Whitey. Clover II.” Every canary’s name ends in a pinhole, and the bottom line is blank.',.56)
  trace('loss','salt-flower',.21,11.88,null,null,.38)
  trace('buried','iron-coupling',9.22,16.06,null,null,.59)
}
function boarding(b){
  const {row,run,face,top,trace,cover}=shoulder(b)
  row(-6,10,7,'bank-wear','dusty-boardwalk','wide-boardwalk','dusty-boardwalk','wide-boardwalk','wide-boardwalk','wide-boardwalk')
  row(5,9,9,'coarse-scree-apron','ground-in-gravel','cement','chipped','galvanized-porch-edge','galvanized-porch-edge',
    'cement','worn-asphalt-shoulder','ground-in-gravel')
  row(6,10,9,'ground-in-gravel','cement','chipped','cement','chipped','cement','rough-pavement-patch','bank-wear','rippled-mud')
  row(8,11,6,'cement','rough-pavement-patch','broken-inspection-collar','chipped','rippled-mud','bank-wear')
  row(-12,12,32,'wheel-scar','faded-pack-road','worn-pack-road','worn-pack-road','pebble-bed')
  run(4,1,10,'wheel-scar','pebble-bed','worn-pack-road','faded-pack-road')
  run(6,14,5,'worn-pack-road','wheel-scar','crossed-hoof-ruts','bank-wear','rippled-mud')
  row(6,17,4,'chipped','cement','rippled-mud','crossed-hoof-ruts')
  row(-6,17,4,'moss-gravel','wild-lawn','moss-gravel','bank-wear')
  cover('house','long-wood',[[4,2,'pine-roof'],[5,2,'pine-roof']])
  cover('wash',null,[[1,0,'pinhole-seam'],[1,1,'pinhole-seam']])
  face('house','day-window','cabin-shutter',-4.46,10.13,88)
  face('house','night-window','backlit-window',-.06,10.14,88,light(.47,135))
  face('wash','air-out','arch-vent',8.48,9.13,93)
  top('wash','bleed','vent-pipe-return',1.54,1.04)
  top('wash','bleed-two','vent-pipe-return',2.21,1.04,{scale:.79})
  b.on('cup','bucket-lid',7.69,10.9,{...flat,offset:[0,-39],depth:21,scale:.57,castsShadow:false,
    ...look('The second lid','Someone filed the sharp tin rim smooth — half the boarding house eats straight off it.')})
  trace('clay','spill',6.21,9.17,null,null,.47)
  trace('mat','rush-mat',-2.56,10.59)
  trace('reach','white-needle-grass',-5.55,16.4)
}

function grazing(b){
  const {row,run,top,face,trace}=shoulder(b)
  for(let v=5;v<=9;v++)row(7,v,8,'bank-wear','rippled-mud','crossed-hoof-ruts','paddock','rippled-mud')
  row(-5,10,6,'quartz-furrow','brick-median','brick-median','limewash-steps','brick-median','brick-median')
  row(-11,13,28,'wheel-scar','faded-pack-road','crossed-hoof-ruts','worn-pack-road','wheel-scar')
  run(5,1,11,'wheel-scar','worn-pack-road','faded-pack-road','pebble-bed')
  run(4,14,10,'rippled-mud','crossed-hoof-ruts','bank-wear')
  for(const v of [17,18,19,20]){
    row(-2,v,5,'moss-gravel','wild-lawn','wild-lawn','wild-lawn')
    row(7,v,6,'old-grain','wild-lawn','wild-lawn')
  }
  top('lodge','course','ceramic-chimney',1.31,1.9)
  face('lodge','cardroom','backlit-window-side',1.17,6.61,80,light(.56,171))
  face('lodge','glass','backlit-window-side',1.17,8.04,80,light(.56,171))
  trace('fodder','white-needle-grass',8.08,9.65)
  trace('fringe','dry-plant',13.99,8.04)
  trace('tuft','white-needle-grass',7.97,17.68)
  trace('gap','thorns',8.39,17.48)
  trace('lot','saddle-gear',-1.69,11.36,'Spare harness','Two pairs of leather blinders with more silver trim polished onto the inside than the outside.',.83)
}
export function shifts(d,s,c,h){
  freight(d);mine(s);boarding(c);grazing(h)
}
