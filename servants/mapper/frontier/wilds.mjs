// Each encounter is a normal map. Its seed only selects surface wear and
// a few edge plants. Cover, openings and the story are deliberately placed.
import {ground} from './ground.mjs'
import {edges} from './verges.mjs'
import {mix,plot,register,hash} from './author.mjs'
import {light,flat,narrow,low,lamp,look} from './fixtures.mjs'

const high={sight:true,channels:{light:.7,shot:true,cover:.95}}
const rubble={...low,slope:-.2}
const reed={...flat,scale:.86}
export const biomes={
  desert:['grit','dust','loam','beige-rut'],
  blacktop:['rut','sand','grit','scree'],
  service:['loam','rut','scree','dust'],
  creek:['loam','grit','shale','rut'],
  canyon:['shale','grit','scree','crack'],
  field:['loam','crack','beige-rut','rut'],
  wreck:['grit','scree','dust','beige-rut'],
  runoff:['shale','grit','loam','rut'],
  homestead:['loam','grit','scree','rut'],
  works:['loam','grit','shale','scree'],
  graves:['loam','scree','shale','rut'],
  pass:['grit','shale','loam','rut']
}
const props={
  desert:[
    ['cactus',493,476,narrow],['stones',449,481,flat],['rock',685,867],
    ['snag',1622,706,narrow],['thorns',1571,727,flat],['thorn',1570,968,flat],
    ['crow-rock',1178,242],['sunk-wheel',1338,907,rubble]
  ],
  blacktop:[
    ['drive-light',547,553,{...narrow,...light(.47)}],['cracked-curb',469,577,rubble],
    ['sunk-car',1431,759,{...low,scale:1.22}],['car-door',1232,778,flat],
    ['yellow-board',1624,273,narrow],['tyre',434,984,flat],['shavings',1381,638,flat]
  ],
  service:[
    ['old-logo',670,384,narrow],['block-heap',841,360,high],['full-pump',721,520],
    ['spent-fuel',1018,441],['sump',989,498,flat],['soft-drink',1158,334],
    ['drive-light',346,558,{...narrow,...light()}],['mat',731,404,flat],
    ['road-cross',1557,758,narrow],['tyre',1173,327,flat],['thorns',727,925,flat]
  ],
  creek:[
    ['grey-tree',594,350,narrow],['cobble-bank',635,475,flat],
    ['green-reeds',718,523,reed],['stones',576,440,flat],['rock',1295,760],
    ['green-bush',1028,878,narrow],['pointed',1165,807,reed],['grey-tree',1538,626,narrow],
    ['earth-line',799,801,rubble],['green-reeds',1026,1076,flat],
    ['earth-line',1308,884,flat],['stones',1393,902,flat],['pointed',1442,881,flat],
    ['green-reeds',1172,756,flat],['earth-line',521,318,flat]
  ],
  canyon:[
    ['cone-rock',376,521,{...high,scale:1.33}],['rock',466,481,high],['stalag',616,387,{...high,scale:1.42}],
    ['cobble-bank',720,329,rubble],['ground-crack',588,541,flat],
    ['rock',692,998,high],['cone-rock',875,896,high],['crow-rock',1089,814,high],
    ['stalag',1269,761,{...high,scale:1.23}],['earth-line',1412,702,rubble],
    ['stone-loop',1510,256,high],['mounds',1361,305,rubble],['cobble-bank',1716,218,rubble]
  ],
  field:[
    ['plow',734,881,rubble],['crop-ears',1112,851,flat],
    ['turn-elbow',436,410],['spout',516,405],['feed-bank',630,405,rubble],
    ['orchard',1465,719,narrow],['planter',1458,829,low],['crop',1436,820,flat],
    ['tyre',492,874,flat],['black-post',1700,828,narrow]
  ],
  wreck:[
    ['long-wreck',558,486,{...low,slope:-.22}],['sunk-wheel',419,543,flat],['tyre',437,487,flat],
    ['burnt-frame',1469,677,{...high,slope:-.11}],['blast-line',1542,766,flat],
    ['tread-junk',1662,657,rubble],['fallen-end',927,873,rubble],['scorch',753,415,flat],
    ['beam-stand',1181,353,rubble],['torn-tree',1501,256,narrow]
  ],
  runoff:[
    ['duct-column',471,276,high],['spout',544,280,high],['sluice-tube',646,302],
    ['cobble-bank',629,442,flat],['ground-crack',988,786,flat],['cone-rock',1275,902],
    ['yellow-board',829,475,narrow],['green-reeds',689,366,flat],
    ['torn-tree',490,992,narrow],['green-reeds',1458,986,flat],
    ['cobble-bank',784,355,flat],['green-reeds',1341,832,reed],['stones',1283,851,flat],
    ['earth-line',1477,921,flat],['sump',695,430,flat],['sump',1232,683,flat],
    ['flash-red',826,449,{...flat,...lamp(.62,'red',178)}]
  ],
  homestead:[
    ['snag',374,365,narrow],['round-well',505,466,rubble],['handcart',846,914,rubble],
    ['sacks',1009,923,low],['orchard',1594,692,narrow],['black-post',1337,842,narrow],
    ['camp-coals',1139,436,{...flat,...light(.55,170)}],['black-pot',1196,436,low],
    ['oilcloth',775,276,{...high,slope:-.21}],['mattress',821,371,flat]
  ],
  works:[
    ['red-column',318,382,high],['red-column',605,320,high],['charred-u',438,346,rubble],
    ['track-stop',493,540],['broken-grid',543,513,flat],['charred-v',1305,865,high],
    ['silo-wall',1436,818,high],['beam-stand',1221,930,rubble],['block-heap',1106,940,rubble],
    ['burnt-patch',1481,437,flat],['bent-mast',1613,221,narrow]
  ],
  graves:[
    ['old-marker',444,435],['plain-marker',579,404],['black-cross',712,373],
    ['torn-tree',1400,782,narrow],['wire-cross',1022,887,narrow],['blue-cross',1225,840,narrow],
    ['mounds',1162,951,flat],['mounds',529,493,flat],['cemetery-gate',1642,875,high],
    ['earth-line',973,932,rubble],['stones',721,460,flat]
  ],
  pass:[
    ['grey-tree',382,428,narrow],['rock',444,471,high],['stone-loop',611,358,high],
    ['juniper',752,313,narrow],['stalag',1645,776,high],['rock',1502,744,high],
    ['rock',1214,811,high],['mounds',1352,760,rubble],['crow-rock',971,852,{...high,scale:1.29}],
    ['fallen-end',647,1010,rubble],['yellow-board',1476,232,narrow]
  ]
}
function surface(b,biome,rng){
  const ground=biomes[biome]
  const freight=['blacktop','service','wreck'].includes(biome)
  const brook=['creek','runoff'].includes(biome)
  b.paint((u,v,p)=>{
    const n=rng(),bend=Math.round(Math.cos((p.y-200)/155))
    if(brook&&Math.abs(u-(2+bend))<=1&&v!==5){
      if(u===2+bend)return n<.4?'tread':'rut'
      return n<.65?'shale':'tread'
    }
    if(biome==='service'&&u>=-1&&u<=6&&v<4&&v>=0)return n<.13?'wheel-dent':'cement'
    if(biome==='works'&&u>=0&&u<=7&&v<=3)return 'cement'
    if(freight){
      if(v===3)return n<.22?'eroded':'gravel-lip'
      if(v===4||v===6)return n<.09?'chipped':'road'
      if(v===5)return n<.22?'road':'median'
      if(v===7)return n<.17?'grit-end':'edge'
    }else if(v===5||v===6&&['canyon','pass','works'].includes(biome)){
      return ['canyon','pass','works'].includes(biome)?n<.45?'rut':'tread':n<.45?'beige-rut':'rut'
    }
    if(biome==='field'&&v>8&&v<11&&u>=-5&&u<6)return n>.35?'rut':'tread'
    return ground[n<.58?0:n<.86?1:n<.97?2:3]
  })
}
export function lay(root,reg,definition,detail=edges){
  const {id,title,land,seed}=definition
  const b=register(root,plot(reg,'trail-'+id,title,2024,1184,['pass','canyon'].includes(land)?1:0))
  b.m.trail=id
  const rng=mix(seed^hash(id))
  surface(b,land,rng)
  const expanded=reg.has('tied-track')
  if(expanded)ground(b,definition)
  props[land].forEach(([proto,x,y,fields],i)=>b.put('edge-'+i,proto,x,y,fields))
  // Only the edges of the track are allowed to vary. No random cover.
  const herbs=land==='creek'?['pointed','green-reeds']:land==='field'?['crop-ears','crop']:['dry-plant','thorn','brush']
  for(const [x,y] of [[134,505],[751,1042],[1850,849],[1268,201]]){
    if(rng()<.22)continue
    b.put('tuft-'+x,herbs[Math.floor(rng()*herbs.length)],x+Math.round(rng()*60),y,{...flat,scale:.78+.31*rng()})
  }
  if(land==='field'){
    for(let i=0;i<5;i++)b.put('row-'+i,'crop-ears',543+i*83,1064-i*21,flat)
    b.wall('fence',4,9,'u',['round-rail','round-rail','round-rail'])
  }
  if(id==='ambush'){
    b.put('crash-post','bent-roadlamp',468,738,narrow)
    b.put('snarl','long-tail',526,701,{...high,foot:[97,33],slope:-.22})
  }
  if(id==='axle')b.put('cover','three-cartons',1516,514,{...high,foot:[47,24]})
  if(id==='flour'){
    b.put('blind','cone-rock',1434,456,{...high,scale:1.27,foot:[59,31]})
    b.put('guardrail','cobble-bank',1367,498,flat)
    b.put('scout-blind','crow-rock',618,743,{...high,scale:1.2,foot:[64,33]})
  }
  if(land==='pass')b.wall('parapet',1,8,'u',['round-rail','round-rail','round-rail',1,'rail'])
  if(land==='works')b.wall('barrier',2,2,'u',['tin','blast-hole-u','patch',1,'tin'])
  // Road signs are real inspectable targets, usable on either side.
  const sign={...narrow,...look('Road marker','A pair of arrows, both pointing on down the same road.'),
    action:{verb:'Continue · ',regional:true},landmark:'Travel · F2'}
  if(expanded){
    const old=b.m.objects.length
    detail(b,definition)
    for(const o of b.m.objects.slice(old))o.verge=true
  }else if(!b.m.objects.some(o=>o.lamp)){
    b.put('beacon','camp-coals',749,708,{...flat,...light(.8,269)})
    b.put('tin','bucket-lid',766,742,flat)
  }
  b.put('left-marker','right-board',207,652,sign)
  b.put('right-marker','way-board',1831,277,sign)
  return b
}
