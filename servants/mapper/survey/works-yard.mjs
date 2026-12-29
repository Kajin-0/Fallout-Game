// The gallery approach runs between the machine shop and stores. The
// truck bay stops short of the manway and the gate to the siding.
function receiving({yard,pad,rows,wing,move,run,add,remove}){
  yard('loam')
  rows(8,'settled',[-7,12],[-6,14],[-10,15],[-13,19],[-15,24],[-15,24],[-13,24],[-12,22],[-9,17],[-9,15],[-8,14],[-7,13],[-2,13])
  pad(-14,12,35,3,'worn-pack-road')
  pad(2,-3,4,15,'tread')
  pad(2,4,4,7,'plates')
  pad(-6,10,8,2,'cement')
  pad(6,10,7,2,'cement')
  pad(11,11,2,5,'rut')
  pad(9,16,3,11,'worn-pack-road')
  pad(-6,16,7,3,'cement')
  pad(-5,15,3,1,'tread')
  pad(-4,12,2,4,'rut')
  pad(3,11,2,5,'plates')
  pad(0,17,2,2,'cement')
  pad(2,16,5,4,'alloy')
  pad(3,16,3,4,'steel-line')
  pad(3,19,2,1,'grating-supports')
  // Through job at the brake bench. Keep the worn axle out of the
  // opening. Hand tools hang against backing, spares on the return.
  remove('brake-left-1 brake-left-2 brake-saw stow run square-cap chimney-2 stores-fan')
  wing('brake',-6,5,2,3,'corrugation','cement')
  run('locker-wall',-6,5,'scrap','brake')
  run('locker-end',-6,5,'braced rust','brake',true)
  run('locker-stop',-6,8,'scrap','brake',true)
  move('brake-rail',-4.9,7.2)
  add('parts','stock',-5,5.45,{group:'brake'})
  add('tools','carpenter-board',-3.2,5.07,{group:'brake',offset:[0,-57]})
  wing('stores',9,10,3,2,'metal-roof','plates')
  run('check-end',12,10,'braced','stores')
  run('check-rail',10.5,12,'wire-corral','stores',true)
  // Service walls stop at the turning head. No fence across either gate.
  run('steel-yard',-6.4,16.1,'split-corral split-corral split-corral')
  run('tank-tail',7.1,17.3,'split-corral split-corral split-corral')
  run('return-screen',12,6,'shutter shutter')
  run('yard-end',16,6,'braced braced')
  pad(12,6,4,4,'cement')
  move('blue',12.7,6.75)
  move('iron',14.25,6.95)
  move('waste',14.1,8.3)
  move('trailer',-5.45,18.2)
}

function breakers({yard,pad,rows,wing,move,run,add,remove}){
  yard('loam')
  rows(8,'settled',[-7,12],[-8,16],[-9,17],[-9,18],[-12,18],[-15,19],[-12,18],[-9,17],[-8,16],[-7,14])
  pad(-12,13,18,2,'worn-pack-road')
  pad(-6,11,7,2,'rail-deck')
  pad(1,10,6,2,'cement')
  pad(7,9,10,5,'plates')
  pad(8,10,8,2,'alloy')
  pad(6,14,10,2,'worn-pack-road')
  pad(-3,15,5,4,'cement')
  pad(-7,20,6,1,'plates')
  pad(-2,19,4,2,'plates')
  pad(2,21,4,1,'patchwork')
  pad(6,16,2,5,'tread')
  pad(8,16,2,6,'settled')
  pad(10,21,5,1,'patchwork')
  // A short covered receiving face ahead of the glass shop. Keep the
  // handoff between the two shops open and out of the acid enclosure.
  wing('glass-roof1',2,10,5,2,'rib','cement')
  run('shippers',2,10,'rust rust','glass-roof1',true)
  run('check',7,10,'braced','glass-roof1')
  run('station',5,12,'scrap','glass-roof1',true)
  add('ordered','slat-case',6.23,10.8,{group:'glass-roof1'})
  run('siding',1,6,'tin')
  run('acid',7,6,'shutter scrap')
  run('baffle',8,6,'braced rust')
  pad(7,6,4,3,'plates')
  run('dry',6,17,'rail rail')
  run('turn',8,17,'split-corral split-corral')
  run('weld',-2,16,'scrap')
  run('weld-end',0,16,'rust braced')
  add('vise','tool-bench',-1,16.8)
  move('iron',-.5,18)
  remove('sheet fan-duct heat tyre tire')
}

// The line and its stop remain visible through this apron. No walls in
// the firing lane between the two existing posts.
function fringe({pad,rows,remove,run}){
  pad(-3,8,13,4,'cement')
  pad(0,10,5,2,'steel-line')
  pad(5,5,6,5,'plates')
  pad(5,8,5,2,'alloy')
  rows(14,'fine-scree',[-5,13],[-4,11],[-3,8],[-2,6])
  pad(2,14,4,2,'grating-supports')
  run('siding-end',5,5,'rivets rivets')
  run('siding-wing',11,5,'braced braced')
  remove('taps rail-bars')
}
function jib({pad,run,remove}){
  // Clear load transfer opening between the old rails. No new stair.
  pad(1,4,9,5,'plates')
  pad(1,4,4,4,'diamond-cast')
  pad(5,4,5,3,'alloy')
  pad(4,8,2,5,'grating-supports')
  pad(7,9,3,4,'patchwork')
  run('drive-guard',4.5,4,'safety-v')
  remove('cool')
}
function apron({pad,run,wing,remove}){
  pad(-5,10,7,2,'pavers')
  pad(-4,12,4,1,'cement')
  pad(7,11,10,2,'plates')
  pad(10,13,5,1,'steel-line')
  pad(1,16,6,2,'pavers')
  pad(7,18,3,2,'tread')
  pad(10,19,7,3,'alloy')
  wing('drum-roof1',14,11,3,2,'metal-roof','plates')
  run('works-return',17,11,'braced','drum-roof1')
  run('works-sill',15,13,'shutter','drum-roof1',true)
  run('mess-stop',7,18,'rail rail')
  run('mess-wing',10,19,'safety-v')
  remove('flue-drum-1-3 flue-drum-4-3')
}
function hall({pad,run,remove}){
  // Follow the machine beds. Keep the crossover at the flange free.
  pad(0,11,10,3,'diamond-cast')
  pad(0,12,10,1,'alloy')
  pad(-4,8,6,1,'pavers')
  pad(2,9,9,1,'steel-line')
  pad(1,15,10,1,'steel-line')
  pad(4,16,8,2,'alloy')
  run('aft-guard',.25,14.1,'safety-u')
  run('aft-guard-east',7.4,14.1,'safety-u')
  remove('dome hot-cap trip-coats relief-loss')
}
function white({pad,run}){
  // Two approach rails align with the pipe guard, outside the jets.
  pad(-6,9,5,5,'diamond-cast')
  pad(12,9,6,5,'diamond-cast')
  pad(-6,10,5,1,'steel-line')
  pad(12,10,6,1,'steel-line')
  run('inspection',-5,8,'safety-v')
  run('departure',17.5,12.5,'safety-v')
}
function sector({pad,remove}){
  // Keep all positions on the timed run. Delineate the wheel platform.
  pad(2,10,9,2,'steel-line')
  pad(4,10,4,3,'diamond-cast')
  pad(-3,12,7,2,'alloy')
  remove('hatch inner-red')
}
function drain({pad,run}){
  pad(-3,4,4,7,'diamond-cast')
  pad(1,5,7,3,'alloy')
  pad(1,8,7,1,'steel-line')
  run('pit-stop',5.5,7.8,'safety-u')
}
export const works={return:receiving,breakers,fringe,jib,apron,hall,white,sector,catch:drain}
