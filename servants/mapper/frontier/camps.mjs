// These are ordinary local maps. Their addresses belong to a survey square
// and surface, never to the number of visits. No per-visit supplies or XP.
import {plot,hash,mix,low,narrow,flat,look} from './author.mjs'
import {way,heavy} from './settlement.mjs'
import {chart,point,center} from './country.mjs'
import {patch} from './explore.mjs'
import {outdoorPages,ensure} from '../project.mjs'
import {validate} from '../world.mjs'

const dirt=['loam','settled','sun-dried','loam','beige-rut']
const ash=['scree','grit','scree-drift','clinker','quartz-sand']
const clay=['alkali','pitted-marl','broken-mud-plates','hardpan-crack','crack']
const lane=['rut','worn-pack-road','pebble-bed','tread','faded-pack-road']
const bed=['paddock','dark-loess','stamped-grit','backfill','shallow-cut']
const moss=['oat-gravel-pocket','moss-gravel','bedrock','large-shingle','hill-crest-stone']
const families={sage:'sage',farm:'farm',salt:'salt',pine:'pine',scree:'pine',wash:'sage'}
const titles={sage:'Sage country',farm:'Outlying farms',salt:'Lahontan flats',pine:'Juniper bench'}
const secondary={
  sage:['thorns','brush','dry-plant','pointed'],
  salt:['stones','splayed-salt-spines','salt-bush','thorns'],
  farm:['green-reeds','brush','crop-ears','pointed'],
  pine:['stones','brush','thorns','green-reeds']
}
const marker=(name,desc)=>({...way(name,desc),landmark:'Survey · F2'})
export function sector(reg,id,seed,type){
  const family=families[type]
  ensure(family,'Unknown outdoor terrain')
  const b=plot(reg,id,titles[family],1920,1120)
  const {m}=b,rand=mix(seed^hash(id))
  const full=reg.has('tied-track')
  const band=full?{}:null
  if(band){
    for(const [key,items,density] of [['sand',dirt,.55],['salt',clay,.8],['stones',moss,.82],
      ['field',bed,.7],['spill',ash,.64],['lane',lane,.83],['meadow',['wild-lawn'],.44]]){
      for(const proto of items)if(proto!=='loam'&&reg.has(proto))band[proto]=[key,density]
    }
    m.banks=band
  }
  const choose=(options,fallback='grit')=>{
    const item=options[Math.floor(rand()*options.length)]
    return reg.has(item)?item:fallback
  }
  const turn=rand()<.5?-1:1,elbow=2+Math.floor(rand()*7)
  // One worn diagonal. Alternative approaches along either side stay open.
  // The sharp rim, field edges and trees follow the ground, not a scatter pass.
  b.paint((u,v,p)=>{
    const track=5+(u>elbow&&u<elbow+5?turn:0)
    if(v===track||v===track+1&&u<elbow&&rand()<.38)return choose(lane,'rut')
    if(family==='farm'){
      if(v>=7&&v<=10&&u+v<13)return choose(bed,'tread')
      if(v<3||u>8&&v>=8)return choose(['wild-lawn','wild-lawn','dark-loess'],'loam')
      return choose(dirt,'loam')
    }
    if(family==='pine'){
      const bank=3+Math.sin(u*.84+turn)
      return v<bank||v>=9&&u>-1?choose(moss,'shale'):choose(ash,'grit')
    }
    if(family==='salt'){
      const seep=p.x+Math.sin(p.y/130)*164
      return seep>1040&&seep<1410?choose(ash,'scree'):choose(clay,'crack')
    }
    return u%7===turn||v===3?choose(ash,'grit'):choose(dirt,'loam')
  })
  let count=0
  function site(proto,x,y,props={},fallback='stones'){
    const art=reg.has(proto)?proto:fallback
    return b.put('feature-'+(++count),art,x,y,props)
  }
  // Keep both lane mouths, a follower ring and room to fire around cover.
  const group=(proto,x,y,fields={},size=3)=>{
    const px=x+Math.round(rand()*70-35),py=y+Math.round(rand()*48-24)
    site(proto,px,py,fields)
    for(let i=0;i<size;i++){
      const k=choose(secondary[family],'brush'),dx=(i%2?1:-1)*(39+33*i)
      site(k,px+dx,py+38+rand()*17-.25*dx,{...flat,scale:.55+.43*rand()})
    }
  }
  const blocks={...heavy,foot:[60,27]}
  const trunk={...narrow,foot:[25,14]}
  if(family==='sage'){
    group('cactus',348,446,trunk)
    group('rock',614,517,{...blocks,...look('Rain shadow','The stone is cold on this side. A bedroll has pressed the brush flat.')})
    group('snag',1135,322,trunk,2)
    group('crow-rock',1186,774,blocks)
    group('cactus',1571,822,{...trunk,scale:1.2},2)
    group('palm-stump',611,956,trunk,1)
    site('buffeted-sage',973,684,flat,'thorn')
    site('sunk-wheel',1254,807,low)
  }else if(family==='farm'){
    group('orchard',341,414,trunk)
    group('garden-tree',595,424,{...trunk,scale:1.2})
    group('tree',1214,310,trunk,1)
    group('rock',1511,750,blocks)
    group('palm-stump',1497,934,trunk)
    for(let j=0;j<2;j++)for(let i=0;i<8;i++){
      if(rand()<.13)continue
      site(i%3?'crop':'crop-ears',488+80*i+64*j,893-20*i+48*j,{...flat,scale:.78+rand()*.28})
    }
    b.wall('pen',-2,11,'u',['wire-corral',1,'wire-corral'])
    site('handcart',875,391,{...low,...look('Empty cart','The market stamp is new. Nobody has brought the wheels back.')})
    site('sacks',822,430,low)
    site('shirt-pole',1158,704,{...narrow,...look('Scarecrow','It has a better pair of cuffs than most of the hands.')})
  }else if(family==='pine'){
    group('juniper',281,526,{...trunk,scale:1.12})
    group('tree',468,475,trunk)
    group('juniper',596,324,trunk)
    group('garden-tree',871,357,{...trunk,scale:1.15})
    group('rock',1072,390,blocks,1)
    group('tree',1408,278,trunk)
    group('juniper',1550,750,trunk,2)
    group('grey-tree',1336,883,{...trunk,...look('Lightning scar','Sap has run down one cheek of the split. The other side is full of woodpecker holes.')})
    group('crow-rock',1084,799,blocks)
    group('juniper',470,985,trunk,1)
    site('cobble-bank',958,387,flat)
    site('green-reeds',520,500,flat)
  }else{
    group('stone-loop',682,403,{...blocks,scale:1.18,...look('Shore arch','A belt of shell fragments runs round the middle. The water stood above your head.')})
    group('cone-rock',447,463,blocks,1)
    group('mounds',1108,845,{...low,scale:1.35})
    group('rock',1470,692,blocks)
    for(let i=0;i<7;i++)site(i===3?'splayed-salt-spines':'cobble-bank',1037+61*i,344-14*i+rand()*7,flat)
    site('salt-flower',580,789,flat,'thorns')
    site('dead-well',1309,984,low)
  }
  // A route marker stores a real, per-sector fixture delta. No harvest.
  b.put('pointer','yellow-board',714,815,{...flat,label:'Turned marker',landmark:'Trail mark',
    examine:'The blunted arrow points away from the trodden path. A boot could put it right.',
    action:{verb:'Set right · ',change:{by:[9,-12],broken:'right-board',after:'The arrow points back to the trail.'},
      apply:{note:'You straighten the marker for whoever comes next.'}}})
  b.put('out','way-board',215,646,marker('Back trail','Tracks pick up again beyond the bend.'))
  b.put('far','way-board',1712,352,marker('Far trail','Both tracks carry you back to the regional survey.'))
  m.spawn=[3,18]
  m.trailEnds=[m.spawn,[18,9]]
  m.surface=type
  return validate(m,reg)
}

// Only reachable combinations are valid addresses. Resolve from the saved
// project seed, never trust a proposed zone in a portable file. The bounded
// page cache carries no inventory, actor snapshots or field geometry changes.
export function outdoors(root,reg){
  if(!root.routes)return
  const pages=new Map()
  const {cells,spec}=chart(root.routes),legal=new Map()
  cells.forEach((c,i)=>{
    const p=center(i)
    if(c.rate&&point(p))legal.set(patch(root.routes,p),c.id)
  })
  outdoorPages(root,id=>{
    if(!legal.has(id))return
    if(!pages.has(id)){
      const map=sector(reg,id,spec.seed,legal.get(id))
      if(pages.size>=24)pages.delete(pages.keys().next().value)
      pages.set(id,map)
    }
    return pages.get(id)
  })
}
