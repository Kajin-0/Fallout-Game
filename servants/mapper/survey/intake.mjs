// The M01 ward is outside the historic survey. Keep all work bindings,
// original exit carpets, actor lanes and the separate Annex permission.
// An imported Mapper document never goes through this builder.
import {plot,flat,low,narrow,repeat,strut,light,roof} from '../frontier/author.mjs'

const wire={channels:{shot:false,sight:false,sound:.04,light:.1,cover:.14,damage:false}}
const opening=(id,proto,label)=>[proto,{id,label,door:{open:true}}]
const mark=(id,proto,detail)=>[proto,{id,detail}]
const choice=(reg,id,stock)=>reg.has(id)?id:stock

function receiving(b,reg,move){
  // The city pays for a curbed approach to its own door. The path
  // in from the sheds and the access along the sump are unsealed.
  const tile=choice(reg,'sv-f275','green')
  const curb=n=>choice(reg,'sv-f'+n,'mortar')
  b.m.boundary=[[90,466],[410,368],[700,320],[1950,300],[2360,552],[2360,905],[90,905]]
  b.paint((u,v)=>{
    if(u>=0&&u<4&&v>=-1&&v<1)return 'cement'
    if(u>=7&&v<2)return 'loam'
    if(u>=6&&v>=2&&v<=9){
      if(v===9)return curb(2268)
      return v===8?curb(2265):curb(2261)
    }
    if(u>=0&&v>=1&&v<8){
      if(u===0)return curb(v===7?2262:v===1?2267:2263)
      if(v===1)return curb(2265)
      if(v===7)return curb(2268)
      return curb(2274)
    }
    if(u>=4&&v===8)return curb(2261)
    if(v>=9&&v<=10&&u>=1&&u<8)return 'steel-line'
    if(v===4||v===5)return u>=-6?'worn-pack-road':'tread'
    if(v===6&&u>=-5||v===8&&u>=1)return 'tread'
    if(v===2&&u<0||u===-3&&v===3)return 'crack'
    return 'loam'
  })

  // The loading shack and effects cage share the same sill. Only the
  // overhanging strip shelters Toma. No gate into the city behind him.
  b.wall('loading',-4,-1,'u',['tin',mark('salvage-2','lattice','mailSlot'),
    mark('salvage-3','staff-door-u','stoop')])
  b.wall('west',-4,-1,'v',[mark('eave-1','rust','hinges'),'braced','rust'])
  b.wall('wire',0,-1,'u',['scrap',['link-u',{...wire,id:'mesh-5',detail:'coil'}],['link-u',wire]])
  b.wall('turn',4,-1,'v',[mark('gap-1','link-v','wicket'),'link-v','link-v'],wire)
  for(let i=0;i<4;i++)for(let j=-1;j<1;j++)
    b.on('store-'+i+'-'+(j+1),'metal-roof',i,j,{group:'loading'})
  b.on('store-end','timber-post',4,1,narrow)
  b.on('store-start','timber-post',0,1,narrow)
  b.wall('check',4,2,'u',['stonework','mint-portal','stonework'])
  move('annex-shutter',1182,344,{depth:-1})
  b.wall('flank',14,2,'v',['cast-end'])
  b.wall('further',11,2,'u',['stonework','rounded-reveal'])
  b.wall('gutter',3,10,'u',['safety-u'],wire)
  b.wall('ditch',3,10,'v',['safety-v'],wire)
  b.wall('channel',5.5,10,'v',['safety-v'],wire)

  // The terminal faces the public line. The side entrance off the
  // pavement leads to records only, with no passage into the Annex.
  b.room('records',6,4,8,4,{floor:tile,roof:'ash-white-corrugation',plan:{
    back:repeat('stonework',4),
    left:['cast-end',mark('post-1','cast-end','porter')],
    right:['cast-end','cast-end'],
    front:['stonework',opening('records-door','inside-door','Records door'),
      'stonework','stonework']
  }})
  // Tall fittings sit against the inside face even when the viewer
  // stands at the other end of a sloped wall.
  b.sites.get('records-back-1').behind=['records-linen']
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
  b.on('office-lip','extractor-u',6,8,{group:'records',...flat})
  b.on('office-end','extractor-u',13.5,8,{group:'records',...flat})
  // Working file room with the best chair in the yard. The little
  // examination bay on its left is visible to the entire filing staff.
  const office=b.rooms.get('records')
  office.list([
    ['screen','screen',4.16,1.01,{foot:[20,12],slope:.72}],
    ['linen','green-locker',.59,.48,{behind:['records-left-1']}],
    ['cot','partition-bed',3.14,1.04,{...low,foot:[61,29],slope:.65}],
    ['light','iron-examination-lamp',2.29,.68,narrow],
    ['rack',choice(reg,'sv-i66-145','racks'),5.02,.48,reg.has('sv-i66-145')?{scale:.67,pivot:[.5,.79],foot:[120,30]}:{}],
    ['ledger','files',6.33,.31],['ledger-b','files',6.87,.31],
    ['ledger-c','files',7.41,.31],['swivel','office-executive-chair',6.06,1.3,low],
    ['desk','office-correspondence-desk',6.41,2.21,{...low,bundle:'table',foot:[76,22],slope:-.25}],
    ['book','book',6.9,2.21,{...strut(56),bundle:'table'}],
    ['exam','glass-light',3.17,.13,{...strut(143,45),...light(.58,176)}],
  ])

  // Keep the arrival lane and the short clerk patrol open. There is a
  // single chair outside the line but the counter itself has no seat.
  b.put('ledger','book',1137,771,{...strut(43),bundle:'registry'})
  b.put('register-file','files',1324,718,{slope:-.25,bundle:'filing'})
  b.put('right-bollard','ground-light',1436,324,{...light(.6,130),scale:.81,behind:['records-back-1','records-back-2']})
  // A guarded public issue window and a work surface for checking
  // effects. Neither offers inventory or any way around Vance.
  b.put('duty-light','blue-light',1337,334,{...strut(145,55),scale:.82})
  b.put('gate-check','signal',999,429,{...narrow,...light(.43,115)})
  b.put('issue-press','desk',423,437,{...low,bundle:'issue',foot:[59,18],slope:-.25})
  b.put('issue-ticket','book',459,426,{...strut(56),bundle:'issue'})
  // The single planted bed is on the city side of the glass.
  b.put('bed-edge','planter',2270,565,{...low,foot:[50,23]})
  b.put('court-shade','garden-tree',2264,565,{...strut(22,112)})
  b.put('queue-end','ground-light',720,587,narrow)
  b.put('queue-mouth','ground-light',851,685,narrow)
  b.put('reading','steel-chair',830,401,low)
  b.put('effects-b','green-locker',556,359)
  b.put('effects-c','green-locker',674,330)
  b.put('intake-light','wall-light',343,374,strut(117))
  b.put('catch','round-grate',1530,853,flat)
  // Drain hardware stays below the rail. The service opening faces
  // away from the desk, with the original animal and combat lanes intact.
  b.put('wash-pump','rotary-pump',1893,760,{...low,foot:[57,24]})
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
  move('see-district',1054,386,{...strut(0,36),proto:'hazard-board'})
  move('see-cistern-pipe',960,412,{...strut(62,32),proto:'air-return'})
  move('beam',1108,406,{proto:'ground-light',...light(.6,130)})
  move('chain',615,345)
  move('see-bundles',465,381)
  move('see-lash',505,399)
  move('eaves',189,438)
  move('shelter',300,473,flat)
  move('tinder',120,520,{proto:'steri-bin'})
  move('crock',212,520,{proto:'black-pot'})
  move('see-sacks',201,557,{proto:'toolchest'})
  move('counter',1155,755,{proto:'l-shaped-tile-counter',foot:[108,17],slope:-.25,bundle:'registry'})
  move('keypad',1369,593,{scale:1.25,depth:65})
  move('see-queue',916,606,{...flat,proto:'yellow-board',scale:.78})
  move('drain',938,785)
  move('rim',1008,765,{scale:.63})
}

export function serviceWard(m,reg){
  if(!['processingGate','processingAnnex'].includes(m.district))return m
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
  else{
    for(const o of m.objects)if(o.id!=='live')b.put(o.id,o.proto,o.x,o.y,o)
    b.wall('service-wall',8,0,'v',['plating-v'])
    b.wall('service-rail',6,6.5,'v',['safety-v'],wire)
    b.put('waiting','steel-chair',536,489,low)
    b.put('filing','files',583,281,low)
  }
  const banks=m.district==='processingGate'?['worn-pack-road','tread','crack']:
    []
  return {...m,width,terrain:b.m.terrain,objects:b.m.objects,
    ...(banks.length?{banks:Object.fromEntries(banks.map(k=>[k,['path',1]]))}:{}),
    ...b.m.boundary&&{boundary:b.m.boundary}}
}
