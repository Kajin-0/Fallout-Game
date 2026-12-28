// The M01 ward is outside the historic survey. Keep all work bindings,
// original exit carpets, actor lanes and the separate Annex permission.
// An imported Mapper document never goes through this builder.
import {plot,flat,low,narrow,repeat,strut,light,roof} from '../frontier/author.mjs'

const wire={channels:{shot:false,sight:false,sound:.04,light:.1,cover:.14,damage:false}}
const opening=(id,proto,label)=>[proto,{id,label,door:{open:true}}]
const mark=(id,proto,detail)=>[proto,{id,detail}]
const paving=(reg,id,stock)=>reg.has(id)?id:stock

function receiving(b,reg,move){
  const brick=paving(reg,'sv-f2274','mortar')
  const tile=paving(reg,'sv-f275','green')
  b.m.boundary=[[90,466],[410,368],[700,320],[1950,300],[2360,552],[2360,905],[90,905]]
  // The laundry path forks at intake. The public paving stops at the
  // wash line, but the maintained surface wraps around the records wing.
  b.paint((u,v)=>{
    if(v< -1||u< -4&&v<3)return 'loam'
    if(u>=4&&v<4)return brick
    if(u>=-1&&v<7||u>=2&&v<9||u>=6&&v<11||u>=3&&v<10)return brick
    if(u>=-7&&v>=4&&v<6||u>=-4&&u<-2&&v>=6)return 'pavers'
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

  // A public wicket on the west return, a real side entrance further
  // along the pavement. No connection through this office to the Annex.
  b.room('records',6,4,6,4,{floor:tile,roof:'corrugation',plan:{
    back:['stonework','stonework','stonework'],
    left:['cast-end',mark('post-1','cast-end','porter')],
    right:['cast-end','cast-end'],
    front:['stonework',opening('records-door','inside-door','Records door'),
      'stonework']
  }})
  b.wall('queue',.4,4,'u',['safety-u'],wire)
  b.wall('parallel',.4,6,'u',['safety-u'],wire)
  b.wall('outwards',-8,6,'u',['safety-u'],wire)
  b.wall('outfall',-.5,10,'u',['safety-u'],wire)
  for(let i=-4;i<0;i++)b.on('awning-'+(i+4),'metal-roof',i,-1,{group:'loading'})

  move('red',1446,278,strut(112))
  move('see-district',1068,376,strut(120))
  move('see-cistern-pipe',787,286,strut(78))
  move('beam',1108,406,{proto:'ground-light',...light(.6,130)})
  move('chain',615,345)
  move('see-bundles',465,381)
  move('see-lash',505,399)
  move('eaves',189,438)
  move('shelter',286,468,flat)
  move('tinder',120,520)
  move('crock',212,520)
  move('see-sacks',143,555)
  move('counter',1218,739,{proto:'metal-manager-desk',foot:[69,16],slope:-.25,bundle:'registry'})
  move('keypad',1369,593,{scale:1.12})
  move('see-queue',898,560,flat)
  move('drain',938,785)
  move('rim',1135,798,{scale:.63})
}

function housing(b,reg,move){
  // Mess and salvage are open to the square. Preserve the lookout's
  // sightline to the hatch and both of the established shift walks.
  b.paint((u,v)=>{
    if(u>=-3&&u<3&&v<3)return 'boards-floor'
    if(u>=3&&u<7&&v<5)return 'patchwork'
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
  b.wall('nest',-7,4,'u',['rail'],wire)
  b.wall('nest-end',-7,4,'v',['rails','rails'],wire)

  // Wider bunk hall above the washing lane. The mender has a separate
  // receiving stoop. The older timber house faces the lower service lane.
  b.room('twelve',7,4,7,5,{floor:'boards-floor',roof:'oxidised-roof-spar',plan:{
    back:['scrap','boards','lattice','boards','tin'],
    right:['braced','rust','braced'],left:['rust','braced','rust','rust'],
    front:['lattice',opening('twelve-porch','frame','Bunkhouse door'),'tin','lattice']
  }})
  b.room('eight',9,11,5,5,{floor:'patchwork',roof:'rib',plan:{
    back:['boards','lattice','boards','boards'],
    right:repeat('boards-end',5),left:['boards-end','blind','boards-end','boards-end'],
    front:['boards',opening('eight-porch','board-door','Mending room door'),'lattice']
  }})
  b.room('eleven',-2,12,6,5,{floor:'boards-floor',roof:'corrugation',plan:{
    back:['boards','boards','lattice','boards','boards'],
    left:['boards-end','blind','boards-end','boards-end'],right:repeat('boards-end',5),
    front:['boards','lattice',opening('eleven-porch','board-door','Lodging door'),'boards']
  }})
  move('see-stew',685,367)
  move('see-stool',655,432,{scale:.63})
  move('see-lantern',683,367,strut(46))
  move('see-fire',765,393)
  move('see-hand-print',845,282)
  move('see-draw',744,327)
  move('see-ladder',136,490)
  move('see-tins',188,526)
  move('see-screw',311,512)
  move('see-tat',280,422)
  move('see-nails',1462,473)
  move('see-hatch-box',1074,516)
  move('see-shade',947,323)
  move('see-rounds',1281,390)
  move('see-scorch',127,690)
  move('see-fall',1590,589)
  move('see-pillows',1056,473)
  move('see-rags',919,927)
  move('at-notice-board',1230,426)
  move('at-cellar-hatch',1015,505)
  move('twelve-fold',1615,430,{group:'twelve'})
  move('eight-machine',2168,740,{group:'eight'})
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
    b.put('waiting','hall-bench',310,377,low)
    b.put('filing','files',847,251,low)
  }
  return {...m,width,terrain:b.m.terrain,objects:b.m.objects,
    ...b.m.boundary&&{boundary:b.m.boundary}}
}
