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
function turnout({pad}){
  pad(-4,9,5,2,'patchwork')
  pad(0,9,5,7,'worn-pack-road')
  pad(3,10,6,2,'tread')
  pad(5,9,2,13,'steel-line')
  pad(-5,20,6,1,'patchwork')
}
export const wards={'processing-apron':intake,annex,assignments:allocation,gardens:terrace,shops:shopping,diversion:turnout}
