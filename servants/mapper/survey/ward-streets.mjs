// City staff work on the paved spine. The two rooms inside records
// share the original door and roof. No passage behind the Annex check.
function intake({parts,pad,rows,run,remove,move,add}){
  pad(-4,-1,4,3,'patchwork')
  rows(2,'settled',[-4,0],[-5,0],[-6,0],[-6,0],[-7,0],[-7,0],[-6,0])
  pad(-6,4,6,2,'worn-pack-road')
  pad(-4,5,2,6,'tread')
  pad(-2,6,2,2,'settled')
  pad(-1,7,1,2,'worn-pack-road')
  pad(0,8,4,2,'cement')
  pad(4,9,5,1,'steel-line')
  pad(6,10,3,2,'cement')
  pad(7,11,2,1,'diamond-cast')
  // Give the staffed effects window a proper return. A separate bay
  // backs the clerk without a screen between the line and the counter.
  run('effects',0,-1,'boards-end')
  run('hold',2.9,1,'link-u')
  run('clerk-back',1,9.65,'safety-u')
  // The rail ends at the files. Keep the clerk side clear of cross timbers.
  move('register-file',3.5,9.1)
  // The injured arrival and the worker at issue must be visible from
  // the apron. A low back to the waiting seats leaves that view open.
  pad(-4,2,4,2,'patchwork')
  run('waiting-end',-4,3,'link-v')
  run('waiting-back',-3.95,3.9,'safety-u')
  move('reading',-2.4,3.44)
  add('end-seat','steel-chair',-3.21,3.43)
  remove('records-screen')
  run('exam-return',10.22,4,'boards-end boards-end','records')
  move('records-linen',7.24,4.54)
  // Keep both lights clear of the full headboard and screen.
  move('records-light',8.46,4.64).offset=[-32,0]
  parts.get('records-exam').offset=[-54,-143]
  move('records-rack',11.35,4.45)
  // The narrow service spur ends at the pump. Keep the original
  // scorpion opening on the far side of the three-sided rail.
  run('pump',6,12,'safety-u')
}
function annex({pad,run,move}){
  // Three bays on a common entrance. Keep the locked hatch approach
  // clear and separate the mechanical deck from the single public seat.
  pad(0,0,4,9,'pavers')
  pad(4,0,3,4,'diamond-cast')
  pad(4,4,2,5,'pavers')
  pad(6,4,5,2,'alloy')
  pad(7,6,4,3,'steel-line')
  run('files',3.85,0,'rust rust')
  run('pay-window',4.15,2.9,'safety-u')
  run('pump-wing',8,6,'safety-u')
  move('board',10.182,4.445)
  move('waiting',2.3,5.5)
  move('service-rack',9.45,8.47)
}
function stacks({parts,pad,rows,wing,move,run,remove,surface,add}){
  // The yard drains toward the hatch. A plank walk keeps feet off
  // wet ground. Two lanes meet here, with no fence across the watch.
  pad(-3,3,6,1,'patchwork')
  pad(-4,4,6,2,'settled')
  pad(2,4,1,5,'tiled')
  pad(3,5,4,2,'tiled')
  rows(7,'worn-pack-road',[1,7],[-2,7],[-3,7],[-3,7])
  pad(-2,10,5,2,'patchwork')
  pad(4,10,2,8,'tread')
  pad(6,10,2,7,'worn-pack-road')
  pad(7,10,6,1,'patchwork')
  pad(9,16,5,1,'patchwork')
  pad(-2,17,6,1,'patchwork')
  // Recess the last bed along the wall behind the original lockers.
  // Retain one roof owner and the single controlled doorway.
  remove('twelve-back-4 twelve-back-5 utility')
  wing('twelve',12,2,2,2,'oxidised-roof-spar','old-grain')
  run('bunk-back',12,2,'scrap','twelve')
  run('bunk-end',14,2,'braced','twelve')
  run('bunk-turn',12,2,'braced','twelve',true)
  move('twelve-nook',13,3.23)
  move('twelve-partition',13.4,4.1)
  // Seat the head ends behind the front return, keeping the existing aisle.
  move('twelve-b',12.93,6.24)
  for(const id of ['twelve-a','twelve-b'])parts.get(id).offset=[-26,-23]
  move('twelve-boxes',11.4,4.58)
  remove('twelve-nail')
  surface('twelve','old-grain')
  // Deepen the rear of the repair shop. Press and work order keep
  // their original bearings. The rack and bundles face the worktop.
  remove('eight-right-2 eight-right-3 eight-right-4')
  wing('eight',14,12,2,3,'rib','patchwork')
  run('supply',14,12,'scrap','eight')
  run('supply-end',16,12,'braced rust','eight')
  run('supply-stop',14,15,'scrap','eight',true)
  move('eight-rack',9.93,11.59)
  move('eight-stock',14.898,12.637)
  // Use the legs' catalog footprint. Extending it to the lip of the
  // cutting table seals the only diagonal into the six-cell supply bay.
  const cuttingTable=move('eight-work',14.844,13.984)
  delete cuttingTable.foot
  move('eight-bench',13.8,14.42)
  move('repairs',12.94,11.56).group='eight'
  // Covered wood store and washing stoop. Roof ownership is local to
  // each outdoor structure, independent of the locked sleeping rooms.
  wing('well-shelter',-4,10,2,2,'corrugation','patchwork')
  run('well-back',-4,10,'scrap','well-shelter')
  run('well-stop',-4,10,'braced','well-shelter',true)
  add('well-post','timber-post',-2,12,{group:'well-shelter'})
  move('wash-well',-3,10.92)
  run('fuel',-5,12,'rail rail')
  pad(-5,12,3,3,'tread')
  move('hearth-fuel',-3.6,12.6)
  remove('refuse stock-can brush shared-table')
  wing('drying',7,12,2,4,'corrugation','tiled')
  run('dry-return',7,12,'scrap','drying')
  add('dry-post','timber-post',7,16,{group:'drying'})
}
function allocation({yard,pad,run,wing,remove}){
  yard('loam')
  pad(-6,7,19,10,'cement')
  pad(-6,9,26,3,'pavers')
  pad(2,3,4,16,'steel-line')
  pad(3,7,2,7,'diamond-cast')
  pad(-5,16,6,2,'tread')
  pad(6,18,4,1,'pavers')
  wing('pay-bay',-4,8,6,1,'zinc','pavers')
  run('pay-wing',-4,8,'cross','pay-bay',true)
  run('pay-tip',2,8,'cross','pay-bay')
  run('worker-yard',-5,13,'rail rail')
  remove('flue-office-1-1')
}
function terrace({pad,run,wing,remove,move}){
  move('wash-mend',-9.857,23.988)
  // Public street with recessed doorsteps. Resident paths continue
  // behind the terrace rather than through private rooms.
  pad(-3,7,5,2,'pavers')
  pad(7,7,5,2,'pavers')
  pad(7,17,5,1,'pavers')
  pad(-3,17,4,1,'pavers')
  wing('sunshade',-3,7,4,1,'zinc','pavers')
  run('sun-end',-3,7,'boards-end','sunshade',true)
  run('sun-end-east',1,7,'boards-end','sunshade')
  run('utility',-9,23,'scrap')
  run('utility-east',-3,23,'scrap')
  pad(-9,23,2,4,'patchwork')
  pad(-3,23,2,4,'patchwork')
  remove('practice-vent nest-vent')
}
function shopping({pad,wing,run,remove}){
  pad(-3,8,5,1,'pavers')
  pad(6,7,6,2,'pavers')
  wing('tailor-shade',6,7,5,2,'metal-roof','pavers')
  run('tailor-end',11,7,'braced','tailor-shade')
  run('tailor-sill',10,9,'boards','tailor-shade',true)
  run('arcade-stop',6,7,'braced','tailor-shade',true)
  remove('flue-counter-2-1 flue-tailor-1-1')
}
function turnout({pad,run,wing}){
  pad(-4,9,5,2,'patchwork')
  pad(0,9,5,7,'worn-pack-road')
  pad(3,10,6,2,'tread')
  pad(5,9,2,13,'steel-line')
  pad(-5,20,6,1,'patchwork')
  wing('tool-bay',1,5,2,4,'corrugation','patchwork')
  run('turnout-back',1,5,'scrap','tool-bay')
  run('turnout-end',3,5,'braced','tool-bay')
}
export const wards={'processing-apron':intake,stacks,annex,assignments:allocation,gardens:terrace,shops:shopping,diversion:turnout}
