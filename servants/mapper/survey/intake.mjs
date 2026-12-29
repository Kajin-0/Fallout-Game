// The M01 ward is outside the historic survey. Keep all work bindings,
// original exit carpets, actor lanes and the separate Annex permission.
// An imported Mapper document never goes through this builder.
import {plot,flat,low,narrow,repeat,strut,light,roof} from '../frontier/author.mjs'

const wire={channels:{shot:false,sight:false,sound:.04,light:.1,cover:.14,damage:false}}
const opening=(id,proto,label)=>[proto,{id,label,door:{open:true}}]
const mark=(id,proto,detail)=>[proto,{id,detail}]
const choice=(reg,id,stock)=>reg.has(id)?id:stock

function receiving(b,reg,move){
  const brick=choice(reg,'sv-f2274','mortar')
  const tile=choice(reg,'sv-f275','green')
  b.m.boundary=[[90,466],[410,368],[700,320],[1950,300],[2360,552],[2360,905],[90,905]]
  // The laundry path forks at intake. The public paving stops at the
  // wash line, but the maintained surface wraps around the records wing.
  b.paint((u,v)=>{
    if(v< -1||u< -4&&v<3)return 'loam'
    if(u>=4&&v<4)return brick
    if(u>=-1&&v<7||u>=1&&v<9||u>=6&&v<11||u>=3&&v<10)return brick
    if(u>=-7&&v>=4&&v<6||u>=-4&&u<-2&&v>=6&&v<8)return 'worn-pack-road'
    if(u<0&&v<2)return 'tread'
    if(v===6||v===7||u>=5&&v===11)return 'worn-pack-road'
    if(u<2&&v===3||v===8&&u>=0)return 'crack'
    return 'loam'
  })

  // The loading shack and effects cage share the same sill. Only the
  // overhanging strip shelters Toma. No gate into the city behind him.
  b.wall('loading',-4,-1,'u',['tin',mark('salvage-2','lattice','mailSlot'),
    mark('salvage-3','staff-door-u','stoop')])
  b.wall('west',-4,-1,'v',[mark('eave-1','rust','hinges'),'braced','rust'])
  b.wall('wire',0,-1,'u',['link-u','link-u',mark('mesh-5','link-u','coil'),'link-u'],wire)
  b.wall('turn',4,-1,'v',[mark('gap-1','link-v','wicket'),'link-v','link-v'],wire)
  b.wall('check',4,2,'u',['stonework','mint-portal','stonework'])
  move('annex-shutter',1182,344,{depth:-1})
  b.wall('flank',12,2,'v',['cast-end'])
  b.wall('further',11,2,'u',repeat('stonework',4))
  b.wall('gutter',3,10,'u',['safety-u'],wire)
  b.wall('ditch',3,10,'v',['safety-v'],wire)
  b.wall('channel',5.5,10,'v',['safety-v'],wire)

  // The terminal faces the public line. The side entrance off the
  // pavement leads to records only, with no passage into the Annex.
  b.room('records',6,4,8,4,{floor:tile,roof:'corrugation',plan:{
    back:repeat('stonework',4),
    left:['cast-end',mark('post-1','cast-end','porter')],
    right:['cast-end','cast-end'],
    front:['stonework',opening('records-door','inside-door','Records door'),
      'stonework','stonework']
  }})
  // Tall fittings sit against the inside face even when the viewer
  // stands at the other end of a sloped wall.
  b.sites.get('records-back-1').behind=['records-linen','records-rinse']
  b.sites.get('records-back-2').behind=['records-cot','records-light']
  b.sites.get('records-back-3').behind=['records-rack']
  b.sites.get('records-back-4').behind=['records-ledger','records-ledger-b','records-ledger-c']

  // Public face and private face of the same course. A service port
  // sits over the terminal. Survey prints keep their original pins.
  function port(id,wall,u,v,side=false){
    const proto=side?'sv-s1461-1447':'sv-s1459-1445'
    if(!reg.has(proto))return
    const mount=b.sites.get(wall)
    mount.behind=[id]
    b.on(id,proto,u,v,{...strut(),scale:.75,group:'records',
      offset:side?[37,11]:[-36,12]})
  }
  port('key-glass','post-1',6,6.63,true)
  port('notice-glass','records-left-1',6,5,true)
  port('clerks-glass','records-front-1',7,8)
  port('files-glass','records-front-4',13,8)
  port('duty-glass','records-front-3',11,8)
  b.on('office-duct','heater-grate',10.7,5,roof({group:'records'}))
  b.on('office-return','feed-pipe',9.78,5.06,roof({group:'records'}))
  // Working file room with the best chair in the yard. The little
  // examination bay on its left is visible to the entire filing staff.
  const office=b.rooms.get('records')
  office.list([
    ['linen','green-locker',.59,.48,{behind:['records-left-1']}],
    ['rinse','ceramic-sinks',1.54,.38,low],
    ['cot','partition-bed',3.14,1.04,{...low,foot:[61,29],slope:.65}],
    ['light','iron-examination-lamp',2.29,.68,narrow],
    ['rack',choice(reg,'sv-i66-145','shelf-u'),5.02,.48,reg.has('sv-i66-145')?{scale:.67,pivot:[.5,.79],foot:[120,30]}:{}],
    ['ledger','files',6.33,.31],['ledger-b','files',6.87,.31],
    ['ledger-c','files',7.41,.31],['swivel','office-executive-chair',6.06,1.3,low],
    ['desk','office-correspondence-desk',6.41,2.21,{...low,bundle:'table',foot:[76,22],slope:-.25}],
    ['book','book',6.9,2.21,{...strut(56),bundle:'table'}],
    ['bin','steri-bin',1.33,1.79,low],
    ['gauze','tray',1.56,.38,{...strut(61),scale:.65}],
    ['exam','glass-light',3.17,.13,{...strut(143,45),...light(.58,176)}],
    ['tray','tray',6.11,2.21,{...strut(53),bundle:'table',scale:.63}],
    ['safe','cobalt-case',7.55,2.17,low]
  ])

  // Keep the arrival lane and the short clerk patrol open. There is a
  // public bench outside the line but the counter itself has no seat.
  b.put('ledger','book',1182,748,{...strut(65),bundle:'registry'})
  b.put('receipt','pewter-cup',1260,730,{...strut(64),bundle:'registry'})
  b.put('register-file','files',1324,718,{slope:-.25,bundle:'filing'})
  b.put('transfer','case',1324,718,{...strut(69),scale:.71,bundle:'filing'})
  b.put('right-bollard','ground-light',1436,324,{...light(.6,130),scale:.81,behind:['records-back-1','records-back-2']})
  // A guarded public issue window and a work surface for checking
  // effects. Neither offers inventory or any way around Vance.
  b.put('duty-light','blue-light',1337,334,{...strut(145,55),scale:.82})
  b.put('release-docket','tray',1211,739,{...strut(65),scale:.8,bundle:'registry'})
  b.put('issue','shelf-u',848,395,{...low,scale:.8,foot:[45,18]})
  b.put('ticket-window','carpenter-board',2187,499,{...strut(114,80),scale:.92})
  b.put('dirty-linen','sacks',82,512,low)
  b.put('queue-end','ground-light',720,587,narrow)
  b.put('queue-mouth','ground-light',851,685,narrow)
  b.put('reading','hall-bench',904,463,{...low,foot:[61,18],slope:.29})
  b.put('effects-b','green-locker',556,359)
  b.put('effects-c','green-locker',674,330)
  b.put('effects-d','green-locker',733,315)
  b.put('effects-rack','shelf-u',350,392)
  b.put('basin-return','drum',152,477,{...narrow,scale:.86})
  b.put('intake-light','wall-light',343,374,strut(117))
  move('shaft',810,818,flat)
  b.put('catch','round-grate',1530,853,flat)
  b.put('flange','three-tap-pipe',1610,787,narrow)
  // Drain hardware stays below the rail. The service opening faces
  // away from the desk, with the original animal and combat lanes intact.
  b.put('spillway','long-drain',1136,862,flat)
  b.put('strainer','iron-grate',1369,856,flat)
  b.put('pump-face','hazard-board',1674,783,{...narrow,scale:.82})
  b.put('return-main','feed-pipe',1763,838,{...low,foot:[54,13]})
  b.put('stopcock','stop-valve',1845,816,narrow)
  b.put('drain-lamp','alarm',1589,755,{...strut(61),scale:.58})
  b.put('verge','ground-light',1088,852,narrow)
  b.put('court-way','town-light',460,798,{...narrow,scale:.84})
  b.put('stacks-way','arch-light',144,665,{...narrow,scale:.85})


  b.wall('queue',.4,4,'u',['safety-u'],wire)
  b.wall('parallel',.4,6,'u',['safety-u'],wire)
  b.wall('outwards',-8,6,'u',['safety-u'],wire)
  b.wall('outfall',.5,10,'u',['safety-u'],wire)
  for(let i=-4;i<0;i++){
    b.on('awning-'+(i+4),'metal-roof',i,-1,{group:'loading'})
    b.on('cover-'+(i+4),'metal-roof',i,0,{group:'loading'})
  }

  move('red',1446,278,strut(112))
  move('see-district',1054,386,{...strut(89,36),proto:'dusty-corkboard'})
  move('see-cistern-pipe',960,412,{...strut(62,32),proto:'air-return'})
  move('beam',1108,406,{proto:'ground-light',...light(.6,130)})
  move('chain',615,345)
  move('see-bundles',465,381)
  move('see-lash',505,399)
  move('eaves',189,438)
  move('shelter',300,473,flat)
  move('tinder',120,520)
  move('crock',212,520)
  move('see-sacks',143,555)
  move('counter',1218,739,{proto:'metal-manager-desk',foot:[69,16],slope:-.25,bundle:'registry'})
  move('keypad',1369,593,{scale:1.25,depth:65})
  move('see-queue',916,606,{...flat,proto:'yellow-board',scale:.78})
  move('drain',938,785)
  move('rim',1008,765,{scale:.63})
}

function housing(b,reg,move){
  // Mess and salvage are open to the square. Preserve the lookout's
  // sightline to the hatch and both of the established shift walks.
  const plate=choice(reg,'sv-f80','patchwork')
  b.paint((u,v)=>{
    if(v< -1)return 'loam'
    if(v===16&&u>=9&&u<14||v===17&&u>=-2&&u<4)return 'boards-floor'
    if(u>=4&&u<=8&&v>=12&&v<=17)return u===5||u===6?'worn-pack-road':'tread'
    if(u>=-3&&u<3&&v<3)return 'boards-floor'
    if(u>=3&&u<7&&v<5){
      if(v<=1)return choice(reg,'sv-f79',plate)
      if(v===4)return choice(reg,'sv-f83',plate)
      if(u===5)return choice(reg,'sv-f82',plate)
      return plate
    }
    if(v===9||v===10)return u>=4?'faded-pack-road':'loam'
    if(u>=4&&u<7&&v>=4&&v<12||v>=4&&v<6&&u<5)return 'worn-pack-road'
    if(u>=-5&&u<-3&&v>=4||u>=7&&u<9&&v>10)return 'settled'
    if(u>=-1&&u<4&&v>=10&&v<12)return 'tread'
    if(v===6&&u<4||u< -3&&v===3)return 'grit'
    return 'loam'
  })
  b.wall('yard',-4,-1,'u',['scrap','tin','patch'])
  b.wall('shed',-4,-1,'v',['rust','braced','rust'])
  b.wall('kitchen',0,-1,'u',[mark('hall-2','staff-door-u','stake'),
    'lattice',mark('hall-4','boards','dust'),'boards'])
  b.wall('larder',5,-1,'v',['boards-end','boards-end'])
  b.wall('wet',5,1,'u',['scrap'])
  b.wall('screen',7,1,'v',['cross','braced'])
  // The municipal service fence runs behind the tank and returns
  // along the outside of the service alley, well clear of the doors.
  b.wall('main-line',7,1,'u',repeat('link-u',9),wire)
  b.wall('return-line',16,1,'v',repeat('link-v',13),wire)
  b.wall('nest',-7,4,'u',['rail'],wire)
  b.wall('nest-end',-7,4,'v',['rails','rails'],wire)

  // Wider bunk hall above the washing lane. The mender has a separate
  // receiving stoop. The older timber house faces the lower service lane.
  b.room('twelve',7,4,7,5,{floor:'boards-floor',roof:'oxidised-roof-spar',plan:{
    back:['scrap','boards','lattice','boards','tin'],
    right:['braced','rust','braced'],left:['rust','braced','rust','rust'],
    front:['boards','boards',opening('twelve-porch','frame','Bunkhouse door'),'tin','lattice']
  }})
  b.room('eight',9,11,5,5,{floor:'patchwork',roof:'rib',plan:{
    back:['lattice','boards','boards','boards'],
    right:repeat('boards-end',5),left:['boards-end','blind','boards-end','boards-end'],
    front:['boards',opening('eight-porch','board-door','Mending room door'),'lattice']
  }})
  b.room('eleven',-2,12,6,5,{floor:'boards-floor',roof:'corrugation',plan:{
    back:['boards','boards','lattice','boards','boards'],
    left:['boards-end','blind','boards-end','boards-end'],right:repeat('boards-end',5),
    front:['boards','lattice',opening('eleven-porch','board-door','Lodging door'),'boards']
  }})
  // Shift beds occupy the whole back run, with a common aisle down
  // the middle and the least private bed nearest the wash house.
  const dorm=b.rooms.get('twelve')
  dorm.list([
    ['clothes','age-worn-locker',1.83,.47],
    ['a','twin-beds-u',3.22,.79,{foot:[82,30],slope:-.25}],
    ['b','twin-beds-u',5.53,.79,{foot:[82,30],slope:-.25}],
    // A shared bed lamp, a borrowed shelf and a single basin for the hall.
    ['lamp','oil-light',3.17,.04,{...strut(150,60),scale:.85}],
    ['folded','stores-of-linens',.86,.49,{...low,scale:.72,behind:['twelve-left-1']}],
    ['nail','carpenter-board',6.97,2.12,{...strut(124,68),scale:.73}],
    ['basin','ceramic-sinks-v',6.57,1.14,{...low,scale:.9,foot:[28,15]}],
    ['rim','half-washstand',6.56,1.72,{...low,scale:.85}],
    ['boxes','boxes-on-skid',4.43,.56,low],
    ['nook','field-bed',6.22,2.98,{...low,foot:[60,26],slope:.6}],
    ['case','case',6.11,4.23,low],
    ['seat','stool',4.97,3.42,low],
    ['sconce','glass-light',4.85,.12,{...strut(120,38),...light(.44,141)}],
    ['tank','roof-drum',5.82,1.22,roof({group:'twelve',scale:.8})],
    ['line','feed-pipe',4.72,1.36,roof({group:'twelve'})]
  ])
  // The linen repair counter faces the street. The press, the scraps
  // and the best stock never leave the mender's side of the worktop.
  const shop=b.rooms.get('eight')
  shop.list([
    ['patterns','carpenter-board',2.53,.13,strut(111,39)],
    ['rack','shelf-u',1.01,.47,{behind:['eight-left-1']}],
    ['stock','back-cabinet',4.23,.47],
    ['cloth','sacks',4.1,1.55,low],
    ['machine-seat','riveter-chair-rear',2.33,1.77,low],
    ['work','prep-table',4.15,2.92,{...low,foot:[60,22],slope:.63,bundle:'cutting'}],
    ['tray','tray',4.16,2.99,{...strut(55),bundle:'cutting',scale:.85}],
    ['bench','worn-chair',1.08,2.53,{...low,behind:['eight-left-3']}],
    ['top','ceramic-chimney',3.72,1.28,roof({group:'eight'})]
  ])
  const house=b.rooms.get('eleven')
  house.list([
    ['chest','three-cartons',.76,.54,{...low,behind:['eleven-left-1']}],
    ['drawer','back-cabinet',1.53,.43],
    ['dresser',choice(reg,'sv-i7-60','shelf-u'),2.77,.46,{scale:.75,pivot:[.50,.80],foot:[74,23]}],
    ['bed','narrow-bed-and-pillow',5.12,1.58,{...low,foot:[63,24],slope:.62}],
    ['bedside','slat-case',4.07,.61,{...low,bundle:'bedside'}],
    ['book','book',4.07,.61,{...strut(52),bundle:'bedside'}],
    ['supper','low-table',2.22,1.89,{...low,bundle:'supper'}],
    ['kettle','black-pot',2.41,1.89,{...strut(40),scale:.69,bundle:'supper'}],
    ['cup','pewter-cup',1.99,1.89,{...strut(41),bundle:'supper'}],
    ['seat','canteen-chair-back',2.14,2.90,low],
    ['hearth','pot-stove',.79,1.65,{...low,behind:['eleven-left-1','eleven-left-2']}],
    ['flue','chimney',.79,1.65,roof({group:'eleven'})],
    ['sconce','oil-light',1.06,.11,{...strut(118,65),...light(.6,164)}]
  ])

  // The open mess shares a single shallow tin canopy with salvage.
  // The covered boiler and the drop to the mains back onto each other.
  for(let i=-4;i<5;i++)b.on('lean-'+(i+4),'metal-roof',i,-1,{group:'galley'})
  b.on('mess-flue','tar-vent',3.57,-.45,roof({group:'galley'}))
  b.put('stock-can','drum',411,397,narrow)
  b.put('press','toolchest',305,418,low)
  b.put('jig','tool-bench',191,460,{...low,slope:-.25,behind:['shed-1','shed-2']})
  b.put('bench-lamp','wall-light',190,410,strut(133,55))
  b.put('locker-spares','age-worn-locker',75,464,{behind:['shed-1']})
  b.put('boiler','spherical-furnace',865,302,narrow)
  b.put('woodpile','split-wood',851,349,{...low,scale:.64})
  b.put('salt','black-pot',638,378,{...strut(53),bundle:'mess',scale:.78})
  b.put('tin','pewter-cup',725,357,{...strut(54),bundle:'mess'})
  b.put('stores','old-icebox',739,295)
  b.put('mess-light','oil-light',598,303,{...strut(128,48),...light(.7,193)})
  b.put('clean','ceramic-sinks',1095,342,low)
  b.put('piping','three-tap-pipe',1172,325,narrow)
  move('eleven-tub',1249,422,{group:'wash',foot:[68,28],slope:.62})
  b.put('waste','round-grate',1262,502,{...flat,scale:.72})
  b.put('tin-bath','half-washstand',1342,470,low)
  b.put('supply','turn-elbow',1371,467,{...flat,scale:.72})
  // Water arrives clean at the shared taps, falls past the wash tub
  // and leaves under the street. The return is blind at the house wall.
  b.put('header','bound-storage-tank',982,260,{scale:.8,foot:[53,24],behind:['wet-1']})
  b.put('wash-cock','stop-valve',1041,341,{...narrow,scale:.7})
  b.put('screen-shelf','empty-bunk-room-racks',1324,394,{...low,scale:.71,foot:[45,16],behind:['twelve-left-1']})
  b.put('laundry-light','wall-light',1218,338,{...strut(120,54),...light(.48,127)})
  b.put('suds','bottles',1179,476,{...low,scale:.87})
  b.put('drip','long-drain',1385,528,flat)
  b.put('street-return','long-drain',1194,576,flat)
  b.put('tap-grate','iron-grate',1523,529,{...flat,scale:.78})
  b.put('feed','return-pair',1473,537,{...narrow,scale:.77})
  b.put('isolation','stop-valve',1533,583,{...narrow,scale:.68})
  b.put('mending','spare-board-stock',2131,814,{...low,scale:.68,slope:.63,foot:[42,19]})
  // A shared table belongs to the cookfire. Keep the collection lane,
  // the route to the cellar and both door approaches clear.
  b.put('shared-table','plank-table',541,322,{...low,scale:.86,foot:[70,20],bundle:'ration'})
  b.put('tray','tray',517,325,{...strut(50),scale:.83,bundle:'ration'})
  b.put('bowls','pewter-cup',589,313,{...strut(55),bundle:'ration'})
  b.put('lunch-seat','stool',477,368,low)
  b.put('mess-store','shelf-u',647,295,{...low,scale:.86})
  b.put('waiting','hall-bench',1127,937,{...low,foot:[64,16]})
  b.put('canteen-board','right-board',927,915,narrow)
  b.put('hearth-fuel','split-wood',1051,975,{...low,scale:.7})
  b.put('repairs','toolchest',2375,984,{...low,scale:.77})
  b.put('repair-parts','spare-board-stock',2638,906,{...low,scale:.84})
  b.put('lane-mark','drive-light',1626,660,narrow)
  b.put('patches','split-wood',1076,1115,{...low,slope:.75})
  b.put('handcart','handcart',1045,1197,low)
  b.put('ash','bin',1169,1181,narrow)
  b.put('road-light','bent-roadlamp',846,891,narrow)
  b.put('refuse','drum',234,884,low)
  b.put('west-turn','right-board',367,874,narrow)

  // Small landing outside the lower home. The take-off from the
  // wash main also feeds the tank behind the institutional bunks.
  b.put('lean-seat',choice(reg,'sv-s70-100','worn-chair'),1445,1279,
    {...low,scale:.74,foot:[58,21]})
  b.put('landing-pot',choice(reg,'sv-s374-372','black-pot'),1557,1258,
    {...low,scale:.76,foot:[18,13]})
  b.put('drying','shirt-pole',1882,1180,narrow)
  b.put('footing','empty-slatted-box',1874,1204,low)
  b.put('utility','vent-stack',2010,230,narrow)
  b.put('control','stop-valve',1958,228,narrow)
  b.put('meter','three-tap-pipe',2090,274,narrow)
  b.put('lee','dry-plant',2162,266,flat)
  b.put('coal-sack','sacks',2081,848,{...low,scale:.86,depth:58})
  b.put('shack-light','oil-light',2372,953,{...strut(128,55),...light(.44,168)})
  b.put('street-barrel','drum',2350,963,low)
  b.put('stand','green-supply-case',2305,981,low)
  b.put('brush','dry-plant',2356,351,flat)
  move('see-stew',685,367,{bundle:'mess'})
  move('see-stool',643,444,{scale:.77})
  move('see-lantern',683,367,{...strut(53),bundle:'mess'})
  move('see-fire',775,410)
  move('see-hand-print',963,370)
  move('see-draw',1018,350)
  move('see-ladder',136,490)
  move('see-tins',188,526)
  move('see-screw',311,512)
  move('see-tat',311,475)
  move('see-nails',1438,520)
  move('see-hatch-box',1074,516)
  move('see-shade',944,345,{...strut(73,42),scale:.54})
  move('see-rounds',1281,390)
  move('see-scorch',127,690)
  move('see-fall',1554,619)
  move('see-pillows',1056,473)
  move('see-rags',919,927)
  move('at-notice-board',1769,670,{proto:'dusty-corkboard',...strut(99,30),scale:.9})
  move('at-cellar-hatch',1015,505)
  move('twelve-tools',1632,525,{group:'twelve',behind:['twelve-left-2']})
  move('twelve-fold',1528,474,{group:'twelve',behind:['twelve-left-1','twelve-left-2'],slope:.61})
  move('eight-machine',2276,686,{group:'eight',slope:-.25})
}

export function serviceWard(m,reg){
  if(!['processingGate','stacksTenements','processingAnnex'].includes(m.district))return m
  const width=m.district==='processingGate'?2432:m.width
  const b=plot(reg,m.id,m.title,width,m.height)
  b.m.origin=m.origin
  Object.assign(b.m.terrain,m.terrain)
  const existing=new Map(m.objects.map(o=>[o.id,o]))
  function move(id,x,y,fields={}){
    const o=existing.get(id)
    if(!o)throw Error('Missing service fitting '+id)
    const {prefab,bundle,...source}=o
    return b.put(id,o.proto,x,y,{...source,x,y,...fields})
  }
  if(m.district==='processingGate')receiving(b,reg,move)
  else if(m.district==='stacksTenements')housing(b,reg,move)
  else{
    for(const o of m.objects)b.put(o.id,o.proto,o.x,o.y,o)
    b.put('waiting','hall-bench',636,690,low)
    b.put('filing','files',847,251,low)
  }
  const banks=m.district==='processingGate'?['worn-pack-road','tread','crack']:
    m.district==='stacksTenements'?['worn-pack-road','faded-pack-road','tread','settled','grit']:[]
  return {...m,width,terrain:b.m.terrain,objects:b.m.objects,
    ...(banks.length?{banks:Object.fromEntries(banks.map(k=>[k,['path',1]]))}:{}),
    ...b.m.boundary&&{boundary:b.m.boundary}}
}
