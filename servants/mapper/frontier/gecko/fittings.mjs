import {light,lamp,flat} from '../author.mjs'
import {surface,apron} from '../surfaces.mjs'

// Condenser, wash line, pump service, live deck. Keep the two reclaimed
// freight lanes distinct from the pale hand-carried drinking water route.
function bath(b){
  const {row,run,top,trace,face,cover}=apron(b)
  cover('bath','corrugation',[[0,1,'ash-white-corrugation'],[0,2,'ash-white-corrugation'],[3,4,'oxidised-roof-spar']])
  cover('freight',null,[[1,4,'orange-patina'],[0,4,'orange-patina'],[5,2,'pinhole-seam']])
  row(-6,11,3,'ground-in-gravel','rough-pavement-patch','cement')
  row(-1,12,7,'worn-asphalt-shoulder','wall-walk','paved-walk','paved-walk','broken-brick-edge','rough-pavement-patch','cement')
  row(7,12,5,'alloy','grid-rib','alloy','alloy','blistered-tar')
  run(3,0,9,'gully-bend','pitted-marl','wheel-scar','gravel-bite','ground-in-gravel','cement','cement','cement','broken-inspection-collar')
  run(-5,1,9,'tread','worn-pack-road','faded-pack-road','wheel-scar')
  row(-11,8,6,'faded-pack-road','pebble-bed','worn-pack-road')
  row(-9,9,4,'fine-scree','broken-scree-line')
  run(5,17,6,'gravel-bite','dust-over-tar','rough-pavement-patch','chipped','wheel-scar','faded-pack-road')
  row(-11,21,8,'pitted-marl','shallow-cut','broken-scree-line')
  // One end of the pipe is maintained. The other sweats onto the tiles.
  trace('chalk','bucket-lid',-1.91,11.93,'Empty measure','A chalky white mineral ring shows how high the bath water used to reach.',.82)
  trace('sweat','long-drain',.3,11.88,'Bath drain','The metal grate is worn shiny in the center from folks kneeling here to catch stray drips.')
  trace('thread','hose',3.45,18.76,'Delivery hose','The brass fitting is still warm — someone filled the water tanker before dawn.')
  trace('lug','axle',-5.62,19.88)
  trace('skate','claw-scrub',-10,23.5)
  trace('order','tool-rack-base',13.64,9.73)
  top('freight','mains','green-treatment-pump',2.45,1.75)
  top('freight','crown','vent-pipe-return',3.27,1.35,{scale:.73})
  top('bath','damper','fluted-bronze-vent',1.17,3.82,{scale:1.25})
  top('riders','good-side','ceramic-chimney',3.2,.95)
  face('bath','red-cold','paired-pressure-gauges',.6,11.05,111,{scale:.78})
  face('freight','full','workshop-sidelights',11.76,11.05,108,{scale:.77,...light(.55,113)})
  face('riders','return','slat-vent',-.21,22.04,79,{scale:.71})
}
function lodging(b){
  const {row,run,top,trace,face,cover}=apron(b)
  cover('care','shingles',[[3,2,'puncture'],[1,4,'vent-head']])
  cover('wash-0','orange-patina',[[2,1,'pinhole-seam'],[1,1,'corrugated-overlap']])
  cover('wash-1','metal-roof',[[0,2,'riser'],[2,3,'riser']])
  cover('harp',null,[[1,2,'shed-new'],[2,2,'shed-new'],[3,2,'shed-new']])
  // A bright washed walkway up to the clinic and a broken strip along the
  // tenements. Each of the flues has been paid for separately.
  row(-5,12,8,'paved-walk','brick-median','brick-median','broken-brick-edge')
  row(7,12,6,'brick-kerb','paved-walk','paved-walk','brick-kerb','paved-walk','broken-brick-edge')
  row(-7,15,19,'shallow-cut','wheel-scar','pitted-marl','fine-scree','gully-bend')
  row(-7,16,18,'dusty-boardwalk','broken-planks','worn-pack-road','faded-pack-road','pebble-bed','broken-scree-line')
  run(4,11,6,'cement','loop-floor','pavers','pavers','ground-in-gravel','rough-pavement-patch')
  run(13,12,10,'tread','tread','worn-pack-road','pebble-bed','faded-pack-road')
  top('care','sterile','dome-silo-cap',3.28,3.61)
  top('care','return','tar-vent',.96,3.05)
  top('harp','flat','heater-grate',2.37,1.25)
  top('wash-0','tar-pot','ceramic-chimney',.88,3.29)
  top('wash-1','rich','bound-storage-tank',3.55,1.4)
  top('wash-2','rush','claw-scrub',1.43,1.29,{scale:.7,castsShadow:false})
  face('harp','jamb','thin-chase-lights',-3.54,11.05,95,{scale:.68,...lamp(.43,'honey',125)})
  face('care','blue','blue-light',8.32,11.08,155,{...lamp(.55,'cool',122)})
  face('wash-1','ports','workshop-sidelights',1.46,21.05,118,{...light(.37,93)})
  face('wash-2','stove-out','hot-inlet',9.81,21.03,86,{scale:.69})
  trace('linen','mat',-4.53,11.72)
  trace('loom','blanket',-4.2,16.2,'Damp shirt','The back is stained black from hauling pipe; the front is scrubbed threadbare.')
  trace('rudder','bucket-lid',3.08,15.31)
  trace('ash','blackened-bunchgrass',14.77,18.8)
}

function reclaim(b){
  const {row,run,trace,top,face,cover}=apron(b)
  cover('stores','oxidised-roof-spar',[[1,0,'corrugated-overlap'],[5,2,'pinhole-seam']])
  cover('brake',null,[[3,4,'riser'],[3,3,'riser']])
  b.paint((u,v,p,base)=>base==='chipped'?'tar-spatter':null)
  // A sunken runner goes all the way to control. A narrower grease line
  // goes the other way from the stores to the overflow hatch.
  row(-6,15,20,'ground-in-gravel','gravel-bite','dust-over-tar','worn-asphalt-shoulder')
  row(6,10,6,'bars-floor','bars-floor','alloy','grid-rib','alloy','bars-floor')
  row(-5,10,7,'chipped','cement','rough-pavement-patch','blistered-tar','chipped')
  row(12,10,7,'broken-scree-line','wheel-scar','shallow-cut')
  run(3,14,7,'broken-inspection-collar','tread','ground-in-gravel','worn-pack-road','rough-pavement-patch','cement','ground-in-gravel')
  run(4,14,6,'chipped','wheel-scar','shallow-cut','gravel-bite','chipped','ground-in-gravel')
  row(-6,18,7,'fine-scree','gully-bend','pitted-marl')
  row(-1,4,10,'gravel-bite','dust-over-tar','ground-in-gravel')
  top('brake','chimney-2','ceramic-chimney',4.33,1.2)
  top('brake','square-cap','heater-grate',1.34,3.55)
  top('stores','stow','twin-fuel-silo-return',4.8,1.85)
  top('stores','run','vent-pipe-return',4.1,2.53)
  face('stores','gauge','paired-pressure-gauges',7.13,10.1,107)
  face('brake','visor','workshop-sidelights',1.01,10.05,103,{scale:.61,...lamp(.41,'soft',154)})
  trace('skid','engine-cover',-1.53,17.1,'Blackened brake guard','Someone chalked a neat circle around every bolt head except one.')
  trace('shoe','jack',-4.77,17.3)
  trace('lead-bank','buried-pipe',3.11,16.8,'Wet gravel','Ice-cold even at high noon. The drain pipe runs straight out under the interstate.')
  trace('heft','long-drain',4.07,17.38)
  trace('cord','hose',5.94,8.62)
  trace('dead-load','loose-ironstone',5.37,19.22)
  trace('clamp','drain-ferrule',4.97,18.69)
}

function hearth(b){
  const {row,run,top,face,trace}=surface(b)
  surface(b).cover('trip','mesh-roof',[[4,2,'black-stack']])
  // Bus bars feed three separate return lines. Platforms and service
  // tracks divide the hot machinery from the committee's meeting table.
  row(-8,6,21,'grid-rib','steel-line','steel-line','steel-line','steel-line')
  row(0,10,9,'bars-floor','bars-floor','grid-rib')
  row(1,14,8,'alloy','alloy','bevelled-crossbeam','crushed-steel-sill')
  run(11,4,16,'rolled-floor-seam','rolled-floor-seam','steel-corner-service','rolled-floor-seam')
  run(12,7,8,'rolled-floor-seam','red-margin','red-margin','red-margin')
  run(-5,7,10,'red-margin')
  row(4,17,9,'plates','loop-floor','steel-line')
  b.floor(13,15,'drawer');b.floor(-3,11,'drawer')
  top('trip','dome','dome-silo-cap',1.71,2.95)
  top('relief','hot-cap','heater-grate',4.17,2.6)
  top('relief','vent','vent-pipe-return',1.24,1.26,{scale:.69})
  face('trip','brass','orange-pressure-gauge',.65,8.03,128,{scale:.67})
  face('relief','tools','workshop-sidelights',.41,21.05,111,{scale:.79,...lamp(.54,'cool',155)})
  trace('inspection','long-drain',4.3,10.61)
  trace('ends','hose',6.28,13.17,'Spare bypass','Two heavy clamps grip one end of the hose; the other end is hot enough to hiss.')
  trace('sparks','shavings',12.79,16.18)
  trace('spill-west','spill',1.83,12.67)
  trace('seal','drain-ferrule',11.89,14.62)
  b.on('arc','red-pilot-light',3.41,6.53,{...flat,offset:[0,-112],scale:.59,depth:24,castsShadow:false,
    ...lamp(.74,'red',160,{backup:true})})
}
function crossing(b){
  const {row,run,band,trace}=surface(b)
  band('bed',.74,['black-shingle','talus','clinker','moss-gravel','scree-drift','screed','hill-crest-stone'])
  run(8,-1,8,'plates','plates','grid-rib')
  for(const j of [3,4,5,17,18,19]){
    row(-13,j,20,'moss-gravel','scree-drift','talus','clinker','screed')
    row(10,j,17,'talus','black-shingle','clinker','hill-crest-stone','scree-drift')
  }
  // Galvanized patches match each repair. The wet side has gone dark.
  for(const u of [-2,5,12]){
    b.floor(u,9,'loop-floor')
    b.floor(u,12,'broken-inspection-collar')
    trace('mesh-'+u,'long-drain',u+.5,9.39)
    trace('rust-'+u,'spill',u+.87,13.34)
  }
  trace('moss','shallow-chemical-leak',-1.09,17.85,'Blue-green crust','Muddy boot prints step into the chemical crust — and walk out scrubbed bare.',.83)
}
function lower(b){
  const {row,run,trace,face,top}=surface(b)
  surface(b).cover('inner','iron-grid-sheet',[[0,2,'black-stack'],[1,2,'black-stack'],[5,0,'vent-head']])
  row(-5,17,20,'alloy','alloy','alloy','grid-rib')
  row(-5,18,20,'plates','steel-line','plates')
  run(-5,0,17,'rolled-floor-seam','steel-corner-service','rolled-floor-seam')
  run(14,2,16,'red-margin','red-margin','crushed-steel-sill')
  row(-5,3,18,'steel-line','steel-line','grid-rib')
  for(const u of [2,9]){
    b.floor(u,10,'grid-rib')
    b.floor(u,11,'drawer')
    trace('grate-'+u,'long-drain',u+.81,12.49)
  }
  top('inner','hatch','dome-silo-cap',4.4,3.71)
  top('inner','heat','tar-vent',6.67,3.69)
  face('inner','bay','pair-of-work-lights',6.61,10.08,119,{scale:.56,...lamp(.76,'red',134,{backup:true})})
  trace('strap','hose',10.14,13.9,'Cut lead','The signal wire was snipped cleanly at shoulder height, and its rubber jacket is still soft.')
  trace('chalk','claw-scrub',7.7,14)
}
function school(b){
  const {row,run,face,trace,top}=surface(b)
  row(-8,5,20,'bars-floor','bars-floor','grid-rib')
  row(-8,14,18,'brick-median','brick-median','paved-walk')
  run(-8,4,12,'cement')
  for(const [i,u] of [-2,2,7].entries()){
    row(u-1,7,3,'brick-kerb','pavers','north-brick-path')
    row(u-1,8,3,'brick-kerb','mortar','south-brick-path')
    trace('track-'+i,'long-drain',u+.63,8.52,i===0?'Isolation drain':null,'Just wide enough to slip a hand inside, with a small metal stop keeping it from reaching too far.')
    b.on('clock-'+i,'paired-pressure-gauges',u+.42,5.11,{...flat,offset:[0,-121],castsShadow:false,scale:.79,depth:23})
  }
  face('lobby','call','speaking-tube',-1.61,17.04,69,{scale:.71})
  top('lobby','emergency','heater-grate',4,2.93)
  trace('steps-rail','mat',-4.8,12.81)
}
function waste(b){
  const {row,run,trace,face,top,band}=apron(b)
  band('ballast',.74,['clinker','talus','black-shingle','scree-drift','collapsed-shaft-collar'])
  for(const j of [11,14])row(-10,j,25,'clinker','talus','black-shingle','scree-drift')
  run(2,8,4,'chipped','rough-pavement-patch','ground-in-gravel','clinker')
  row(6,9,4,'blistered-tar','rough-pavement-patch','cement','chipped')
  row(6,4,8,'collapsed-shaft-collar','scree-drift','clinker','black-shingle')
  row(-4,7,7,'worn-pack-road','faded-pack-road','wheel-scar')
  top('switch','taps','spark-coils',1.23,2.96)
  face('switch','split','heat-bank',3.96,8.01,66,{scale:.66})
  trace('last-rail','bundle-of-long-rails',3.46,16.8,'Clean rails','Fresh grease shines beneath the tar — somebody plans to lay this track again.')
  trace('rail-bars','engine-cover',5.73,14.28)
  trace('load','coal-spall',3.16,15.28)
  trace('sleeper','blast-line',8.8,13.64)
}
export function works(m,h,y,t,w,s,f,q){
  bath(m);lodging(h);reclaim(y);hearth(t);crossing(w);lower(s);waste(f);school(q)
}
