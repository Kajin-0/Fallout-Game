// III. Two descending lines. Passenger inspection leads into the public
// offices. A freight lift bypasses them. Both come out above the Stacks.
// The return conveyor is on a separate circuit with an outside recorder.
import {coolant} from './signatures.mjs'
import {east,west,south,north} from '../districts/street.mjs'
import {flat,low,yes,no,weapon,repeat} from '../author.mjs'
import {any,all} from '../lines.mjs'
import {quarter,desk,shade,upright,bulk,bulb,left,top,right,foot,rail} from './plans.mjs'
import {job,pocket} from './counter.mjs'

const cool={...shade,lamp:{strength:.7,color:'cool',radius:214}}
const red={...shade,lamp:{strength:.83,color:'red',radius:155,backup:true}}
const brief=(root)=>{
  pocket(root,{'turn-arm':'Turnstile arm','air-cell':'Emergency cell',notice:'Blank Notice to Vacate',
    returnbox:'Brass collection box','wash-slip':'Greasy laundry slip',folio:'Original exemption page and transfer drive',
    counterfoil:'Original audit counterfoil',command:'Guild command key',address:'Collection route · return requested'})
  job(root,'ledger','The Perpetual Ledger','Sierra Escrow charged every adult for the air they brought in.',[
    ['Go through the highway shed. Find the passenger wicket or the freight ramp.',yes('inside')],
    ['Follow the floor numbers down past the houses.',yes('v-read')],
    ['Find the air handle and the work drum on the other side of the light table.',yes('v-safe'),yes('v-read')],
    ['Bring the cylinder back to the City. The exit recorder stamps every departure.',yes('return-die'),yes('v-safe')]
  ],{punch:'The cylinder came back down the chute. The fifth impression fits the inspection grille.',
    sled:'The sled stopped outside the works. Its recorder stamped the counterfoil on the way out.'})
}
export function shed(root,reg,link){
  brief(root)
  const district=quarter(root,reg,'vault',link)
  const {amend,lane,hall,way}=district
  const w=amend('snow-road')
  w.task('snow','Chained wheels','A road number under the chain. The freight grade turns off here.','Match')
  w.task('drain','Outer recorder','A return slot inside the drain. Polished clean from within.','Check')
  const arch=lane('trestle','Snow shed · Concrete bays',{surface:'ore',cross:5,level:0})
  for(const i of [0,1,2]){
    const u=-3+6*i
    arch.wall('shed-'+i,u,5,'u',repeat('sockets-u',4))
    arch.wall('brace-'+i,u,5,'v',repeat('sockets',2))
    arch.on('pier-'+i,'cantilever-beam',u,8.7,upright)
    arch.on('knee-'+i,'cantilever-beam',u,15.32,upright)
    arch.on('chip-'+i,'stones',u+.52,15.33,flat)
  }
  arch.wall('bank',1,17.76,'u',repeat('seam-u',5))
  arch.furnish([
    ['sign','unlettered-yield-sign',2.05,13.94,desk,'Painted side down','The two long furrows end where the snow blows through the gap. Fresh prints like hands.','Wait'],
    ['scrape','long-drain',2.78,14.64,flat],['shell','bucket-lid',2.04,15.69,flat],
    ['stack','mine-rubble-fan',7.74,17.51,low],['break','rock',8.12,15.44,bulk],
    ['wire','call-bell-standard',7.78,8.35,red,'Quartermaster bell','What does a red arrow and a polite warning buy you up here?','Ring'],
    ['chit','way-board',4.1,10.26,shade,'Road sign','PASSENGERS to the right. All other loads over the scale.']])
  arch.finish(.64,11.87)
  way('snow-road',east,'trestle',west,4,{require:[yes('work-vault'),'Check the number behind the truck chains first.']})
  const cleared=[yes('past-nest'),'Something is covering the gap by the sign. Watch its feet.']
  const apron=lane('transfer','Uphill freight · Customs siding',{surface:'apron',main:12,cross:6})
  for(const row of [10.3,14.03])rail(apron,'tr'+Math.floor(row),-5,row,21)
  apron.block('scales','weigh',-4,4)
  apron.block('truck','bonded',9,4)
  apron.furnish([
    ['cab','tanker',.84,14.04,bulk],['lights','signal-back',-.52,12.3,bulb()],
    ['drop','yard-lift',9.37,14.18,upright,'Transfer winch','A code plate for the freight shaft has been screwed over a second plate.','Key in'],
    ['clamp','steel-slat-barrier',10.8,14.22,upright],['side','square-hatch',11,16.03,flat],
    ['paper','receipt',10.82,15.91,flat,'Flattened receipt','Seven cars delivered. Six signatures. The last one was ordered sent back on the same train.']])
  apron.local('paid','Guild sentry','Sealed landing','Combat',7.97,13.57,'“Thank you for the tip. Other way around, please.”',null,
    {when:yes('paid-sentry'),hp:53,dir:5,ai:'guard',faction:'underwriters',...weapon('huntingRifle',6,29,69)})
  apron.finish(5,12)
  way('trestle',north,'transfer',south,3,{require:cleared})
  const well=hall('shaft','Freight shaft · Motor raft','works',-1)
  well.wall('line',2,8,'u',['safety-u','safety-u'])
  well.wall('fall',2,11,'u',['safety-u','safety-u'])
  well.furnish([
    ['fly','winder-wheel',1.31,6.16,bulk],['ramp','steel-return',3.29,8.87,flat],
    ['cage','grey-cage',7.62,10.03,upright,'Governor','A governor on the emergency platform, wound by hand.','Crank'],
    ['weight','toolchest',5.81,6.07,desk,'Rigging chest','A winch pawl made from a patient’s leg brace.'],
    ['lamp','red-pilot-light',-.93,7.79,red],['grate','round-grate',1.14,11.26,flat]])
  well.finish(.46,9.34)
  way('transfer',[11.52,16.75,.63],'shaft',left,4,{require:[yes('freight-code'),'Try the transfer winch. There is a service ladder back in the passenger hall.']})
  const gate=hall('wicket','Vault 26 · Passengers','clean',-1)
  gate.wall('tall',3,5,'v',['shadow-v','shadow-v'])
  gate.wall('small',3,10.82,'v',['sockets','sockets'])
  gate.furnish([
    ['arm','steel-slat-barrier',2.38,8.05,desk,'Child’s gate','The high rail sits on a little one. Other people have worn the paint off at the same spot.','Push'],
    ['meter','pay-console',7.46,9.62,bulb(),'Quartermaster','A thin wire between two mouths cut into the wall. They are whispering about a family ticket.','Listen'],
    ['answer','speaking-tube',7.08,6.12,upright],['sign','steel-locker-hatch',.51,6.46,upright],
    ['lamp','glass-light',8.89,6.12,cool],['steps','metal-step-and-rail',9.73,11.57,upright,'Service ladder','Welded on in a hurry. The lower lock comes loose with the fare.']])
  gate.finish(.13,9.16)
  way('trestle',east,'wicket',left,3,{require:cleared})
  const pass=hall('admission','Admissions · Family tickets','marble',-1)
  pass.wall('hold',3.77,6.99,'u',['post-u','post-u','post-u'])
  pass.furnish([
    ['ticket','register',2.26,7.05,bulb(),'Service rating','FIVE STARS for more air. A cheaper service can be arranged. An actual hose leads into the reserve tank.','Rate'],
    ['seats','lounge-seat',.64,11.51,desk,'Waiting bench','Four plastic cups. One has teeth marks on the rim.'],
    ['bench','lounge-seat',3.16,11.5,desk],['rail','red-column',8.05,8.31,shade],
    ['tank','bound-storage-tank',-.71,6.57,upright],['air','pressure-dial-side',.4,6.77,cool],
    ['booth','small-screen',7.92,11.38,upright,'Admissions board','Five hundred places. Every room in a different price bracket.']])
  pass.finish(5.14,8.87)
  way('wicket',right,'admission',left,1,{require:[yes('inside'),'A shutter. Ask the two voices in the wall about air.']})
  first(district)
  way('wicket',foot,'benefits',foot,4,{require:[yes('inside'),'The ladder intake and the air meter have the same trip.']})
  lower(district)
  account(district)
}

function first({hall,way}){
  const q=hall('carousel','Level 1 · Quartermaster Bay','works',-1,[-1,5,11,7])
  q.wall('pay',2,6.97,'v',['safety-v'])
  q.wall('wind',6.46,7.92,'v',['safety-v'])
  q.furnish([
    ['gear','wheel-set',4.13,8.48,bulk,'Stock carousel','A cross-shaped hole in the wheel hub. A long steel arm would hold it open.','Wind'],
    ['lever','lever',4.04,7.72,shade],
    ['box','army-issue-strongbox',8.82,6.49,bulb(),'Notices','Nobody ever tore one off straight. The watermarks all say VACATE.','Open'],
    ['belt','steel-return',6.47,6.34,flat],['crates','boxes-on-skid',3.07,10.71,desk],
    ['amp','slat-case',1.02,5.94,upright,'Litigation supplies','One box of plumb lines. One line. No weights.']])
  q.finish(.53,9.47)
  way('admission',top,'carousel',[.41,9.63,2.86],1)
  const sale=hall('sales','Level 1 · The sample apartment','suite',-1)
  sale.wall('bedroom',5.46,5,'v',['boards-end','boards-end','boards-end'])
  sale.wall('door',5.46,10.38,'v',['boards-end','boards-end'])
  sale.furnish([
    ['machine','clerk-rolltop',-.08,7.35,desk,'Salesman’s desk','Inventory. One thousand light bulbs, five hundred names, two hundred doors.','Listen'],
    ['intercom','radio',-.05,7.47,{...flat,offset:[0,-41]}],['glow','oil-light',2.33,5.78,bulb()],
    ['bed','twin-beds-u',8.06,5.98,bulk,'Made beds','The pillows are plaster. A cigarette hole has gone almost through the blanket.'],
    ['dial','register',9.49,10.91,shade,'Room meter','A slot marked DD. The dial goes around every time you sit on the bed.'],
    ['table','low-table',2.61,10.83,desk],['seat','lounge-chair',2.27,10.22,shade],
    ['light','glass-light',7.71,10.96,bulb()],['mat','edge-rug',7.84,8.41,flat]])
  sale.finish(4.03,9.14)
  way('admission',right,'sales',left)
  const service=hall('benefits','Level 1 · Benefits lift','clean',-1)
  service.wall('turn',.92,8.02,'u',['safety-u'])
  service.wall('power',5.51,10.55,'u',['sockets-u','sockets-u'])
  service.furnish([
    ['cage','grey-cage',8.57,7.35,bulk],['switch','electric-switch-bank',6.3,6.69,cool,'Lift fuses','The upper gallery has been without light much longer than the lift shaft.','Switch'],
    ['chair','metal-step-and-rail',.4,6.74,upright,'Stair','A hole torn by a pick. Two different ages of core metal at the lip.'],
    ['cart','handcart',.12,11.2,desk],['red','red-pilot-light',8.82,11.38,red]])
  service.finish(3,9.11)
  way('shaft',right,'benefits',top,3,{require:[yes('v-raft'),'The one working cage is on the governor.']})
  way('sales',right,'benefits',left,1)
  const laundry=hall('dryclean','Level 1 · Wash and return','works',-1)
  laundry.wall('clean',6.78,5.95,'v',['safety-v','safety-v'])
  laundry.furnish([
    ['press','press',4.96,6.69,bulk],['string','hanger',3.31,7.55,upright],
    ['batch','metal-manager-desk',3.7,10.32,desk,'Laundry tickets','Stiff slips, numbered for a sorting machine. The back one is greasy.','Take one'],
    ['tub','ceramic-sinks',8.32,10.73,desk,'Wash trough','Five little chalk marks above the high water line.'],
    ['lamp','glass-light',.85,6.76,cool],['rags','blanket',5.69,10.69,flat]])
  laundry.finish(3.99,8.74)
  way('admission',foot,'dryclean',left,1)
  way('dryclean',right,'sales',foot,2)
}

function lower({hall,way}){
  const debt=hall('debtors','Level 2 · The Debtors’ Stacks','suite',-2)
  for(let n=0;n<3;n++){
    const u=n*4-1
    debt.wall('stall-'+n,u+2.64,5,'v',repeat('boards-end',2))
    debt.on('plate-'+n,'field-bed',u+.62,5.75,desk)
    debt.on('fee-'+n,'register',u+1.82,6.03,shade)
    debt.on('blocking-'+n,n===2?'pine-screen':'low-table',u+.25,7.84,desk)
  }
  debt.furnish([
    ['fan','fan-shroud',1.82,11,bulb(),'Vent crank','Things like paper birds pressed along the baseboard. The fan has only two blades.','Turn'],
    ['birds','receipt',2.32,11,flat],['still','receipt',4.18,11.07,flat,'Paper bird','Flattened at the end of a line of sharp little beaks.'],
    ['slip','lunch',9.08,11.35,low,'Outward doors','A tray of food in front of an outward opening door. The tray is nailed down.']])
  debt.story('blocking-0','Barricade','The face of the table is toward the room. Whoever tipped it over stood in the hall.')
  debt.finish(3.12,9)
  way('benefits',right,'debtors',left,3,{require:[any(yes('v-lights'),yes('v-raft')),'Try the lift fuses.']})
  const table=hall('baseboard','Level 2 · The last room','suite',-2,[-1,5,10,7])
  table.furnish([
    ['guest','plank-table',4.7,7.16,bulk,'For six','Somebody washed the floor. The chairs were never taken down again.'],
    ['chairs','swivel-frame-only',4.74,7.49,{...flat,offset:[0,-34]}],
    ['plate','lunch',3.95,7.45,{...flat,offset:[0,-19]}],
    ['plate-two','lunch',5.71,7.46,{...flat,offset:[0,-19]}],
    ['pipe','standpipe',7.85,10.12,upright,'The dead branch','A child’s inhaler on the communal line. The hose is still tight.','Examine'],
    ['clean','bucket-lid',2.46,10.94,flat],['strip','glass-light',.32,6.19,bulb(.45)]])
  table.finish(3.34,9)
  way('debtors',[3.6,8,-1.54],'baseboard',[.18,9,2.86])
  const letter=hall('letters','Level 2 · Dead-letter office','cellar',-2)
  letter.wall('chutes',5,5,'v',repeat('common-brick',3))
  letter.furnish([
    ['box','comm-box',5.4,8.4,bulb(),'Brass collection box','A long chalk arrow at waist level. Sneed marks his pipes the same way.','Unhook'],
    ['sender','speaking-tube',2.51,6.1,shade,'No forwarding address','There is no door here. A courier on the other side keeps asking you to open it.','Answer'],
    ['sort','reel-table',8.33,8.51,desk],['store','open-home-filing',8.86,6.26,upright],
    ['pack','bundled-crates',3.29,11.66,desk,'Parcels','The paper is stiff with gum, as if the same three parcels kept being rewrapped.'],
    ['mark','receipt',.07,8.64,flat],['drip','oil',2.88,7.12,flat]])
  letter.finish(5.47,10.17)
  way('debtors',foot,'letters',left,2)
  const row=hall('rehousing','Level 2 · Rehousing, 2077','clean',-2)
  for(let n=0;n<6;n++)row.on('locker-'+n,n===5?'locker-with-steel-door':'steel-locker-reverse',-.19+1.83*n,6.14,upright)
  row.furnish([
    ['zero','small-screen',2.72,11.31,cool,'Occupancy','Six doors, six lines of zeroes. “RELOCATED TO ZERO-FOOTPRINT HOUSING.”'],
    ['light','red-pilot-light',9.58,10.81,red],['gurney','stretcher',6.51,11.26,low]])
  row.task('locker-2','Locker','A comb behind the vent. Somebody has cleaned between each pair of teeth.','Open')
  row.task('locker-5','Moving latch','One rusty latch is ticking once a second.','Hold')
  row.finish(3.44,8.73)
  way('debtors',right,'rehousing',left,2)
  way('letters',right,'rehousing',foot,2)
}

function account({hall,way}){
  // The treatment line has its own cooling plant and returns to this level.
  const pod=hall('mortgage','Level 3 · Medical escrow','clean',-3)
  pod.wall('glass',1.83,7.26,'u',['view-u','view-u'])
  pod.wall('sill',8.37,10.54,'v',['sockets','sockets'])
  pod.furnish([
    ['glass','sealed-quarantine-chest',4.96,8.68,bulk,'Tenant 04','A trapper’s mitten, cut lengthwise to admit a line. Very warm glass.','Read plate'],
    ['pulse','monitor-wheel',6.53,7.72,cool,'Heart trace','A pulse on the independent supply. The line goes into the back of the cabinet.','Trace'],
    ['bed','control-bed',.79,10.62,desk],['pump','green-treatment-pump',8.74,6.32,upright,'Separate cooling',coolant,'Inspect'],
    ['light','red-pilot-light',2.84,6.62,red],['trough','long-drain',3.66,9.78,flat]])
  pod.finish(.12,8.74)
  way('rehousing',right,'mortgage',left,2)
  const cell=hall('breach','Level 3 · Service breach','works',-3)
  cell.wall('rest',1.78,5.19,'v',['rust','rust'])
  cell.wall('right',6.06,9.39,'v',['rust','rust','rust'])
  cell.furnish([
    ['smear','oil',.05,6.62,flat],['old','burnt-gear',.51,6.31,low,'Old cut','A dull scar with the metal peened over. A bright line cuts through it.'],
    ['camera','reel-table',4.1,8.56,desk,'Breach reel','A meter above eleven masks. Every turn of the shaft wears a little more off the first face.','Play'],
    ['foot','iron-straps',4.96,9.31,flat],['rate','pressure-dial-side',7.52,7.7,bulb()],
    ['stand','duct-column',8.83,5.94,upright],['booth','steri-bin',9.72,10.28,low]])
  cell.finish(2.25,9.54)
  way('mortgage',top,'breach',left,1)
  const address=hall('district','Level 3 · Address bureau','marble',-3)
  address.wall('rail',-.1,8.06,'u',['post-u','post-u','post-u'])
  address.wall('clerk',5.54,10.18,'u',['stonework','stonework'])
  address.furnish([
    ['side','l-shaped-tile-counter',.29,6.39,desk],
    ['brass','army-strongbox',4.61,7.5,upright,'Test envelope','The metal has the same little ridges as your collar strip.','Fit'],
    ['stock','files',.6,6.73,{...flat,offset:[0,-29]}],['room','auction-chair',9.81,6.97,low,'Chair','The witness faces into a wall. There used to be a door.'],
    ['point','dial-panel-u',7.41,6.31,cool],['feed','long-drain',7.36,10.91,flat]])
  address.finish(4.53,9.45)
  way('mortgage',right,'district',left,1)
  way('breach',right,'district',top,1)
  const table=hall('overseer','Level 3 · Overseer-Audit-1','marble',-3,[-2,5,13,8],
    [[-2,5],[8,5],[11,8],[11,13],[-2,13]])
  table.wall('seal',5.8,5,'v',['cast-end'])
  table.furnish([
    ['earth','cocoa-rug',3.04,8.72,flat],['map','dispatch-map-table',3.19,8.14,bulk,'Light table','A brass edge. You could find it blindfolded, just below your ribs.','Turn wheel'],
    ['light','glass-light',3.45,7.06,cool],['wall','blank-projection-screen',1.73,5.9,desk],
    ['guest','seat',2.32,9.53,low],['crank','winder-wheel-side',7.97,10.59,upright,'Parcel drum','The manual drive runs freely. There are eleven little half-moons along the rim.'],
    ['tower','panel-end',9.86,11.74,upright],['wire','call-station',.52,11.54,red,'Private circuit','A wire to the bank. Check the second key before you lift the receiver.','Listen']])
  table.finish(.27,9.26)
  way('district',right,'overseer',left,1,{returning:[no('purging'),'Isolation shutter. The refuge handle is past the drum.']})
  const drum=hall('roll','Work drum · Service addresses','clean',-3)
  drum.wall('guide',2,7.48,'u',['safety-u','safety-u'])
  drum.wall('stop',1,10.75,'u',['sockets-u','sockets-u'])
  drum.furnish([
    ['black','turbine-can',2.61,6.41,bulk],['white','turbine-can',5.26,6.44,bulk],
    ['reader','colour-frequency-console',4.58,9.5,bulb(),'Work drum','Two stops on the big cam. The warning plate is the only part without fingerprints.','Read'],
    ['red','red-pilot-light',8.12,6.79,red],['leads','reel',1,11.78,desk],
    ['air','speaking-tube',8.77,10.92,upright,'Company account','BILL UNAUTHORIZED BREATHS TO OCCUPANT. The mask counter is still attached.','Audit']])
  drum.finish(.07,8.9)
  const released=[yes('v-read'),'The table has not released the cylinder.']
  way('overseer',right,'roll',left,1,{require:released})
  const tank=hall('refuge','Refuge · Air reserve','works',-3)
  tank.wall('arms',3.8,5,'v',['safety-v'])
  tank.furnish([
    ['filter','bound-storage-tank',.29,6.4,bulk],['air','air-return',.09,10.43,desk],
    ['filter-two','bound-storage-tank',2.12,6.4,bulk],
    ['red','lever',5.38,8.64,red,'Red handle','The enamel has worn through on one side. A spike of air when you press.','Pump'],
    ['handles','reciprocating-pump',5.68,7.37,bulk],['bucket','steri-bin',7.72,10.86,low],
    ['bed','campbed',8.17,6.55,desk,'Bunk','A third strap has been added for the head. A very short ride, then.']])
  tank.finish(1.78,9.11)
  way('roll',foot,'refuge',left,1)
  way('overseer',foot,'refuge',top,1,{require:released})
  const sled=hall('sled','Emergency way · Conveyance','works',-2)
  sled.wall('lip',2,7.99,'u',repeat('safety-u',2))
  for(let i=0;i<9;i++)sled.floor(i,9,'narrow-tram-channel')
  sled.furnish([
    ['rack','field-bed',4.47,9.55,desk,'Rescue sled','One broad strap. The roller is just big enough to pinch a finger in.','Strap in'],
    ['far','red-pilot-light',7.46,8.46,red],['bed','handcart',2.29,11.32,desk],
    ['ribs','spare-board-stock',.09,6.42,low],['lever','blade-switch',7.31,11.7,shade]])
  sled.finish(.13,9.4)
  way('roll',right,'sled',left,2,{require:released,returning:[no('ejected'),'The inner door has sealed.']})
  way('refuge',right,'sled',foot,2,{require:released,returning:[no('ejected'),'The release is outside.']})
  const seal=hall('waybill','Return bay · Egress recorder','clean',-1)
  seal.wall('feed',5.21,5.02,'v',['sockets','sockets'])
  seal.furnish([
    ['tube','sluice-tube',1.61,6.76,bulk],['hook','brass-lever-crate',2.41,9.93,cool,'Egress recorder','A little punch driven by the wheel of the departing sled. A spring clip for your cylinder.','Lift'],
    ['water','ceramic-sinks',8.31,5.68,desk,'Washbasin','Enough water for a face. It is the only tap in the building without a meter.'],
    ['coil','callbox',7.17,10.21,shade],['door','steel-slat-barrier',8.11,7.58,upright]])
  seal.finish(4.17,9.24)
  way('sled',right,'waybill',left,3,{require:[any(yes('strapped'),yes('ejected')),'Strap in before you close the door.']})
  way('waybill',right,'snow-road',[.46,17.89,1.26],3,
    {require:[yes('return-die'),'Take the impression from the recorder.'],returning:[yes('return-die'),'The exit is locked from inside.']})
}
