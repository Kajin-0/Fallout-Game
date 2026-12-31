// These are ordinary local maps. Their addresses belong to a survey square
// and surface, never to the number of visits. No per-visit supplies or XP.
import {enabled,registerTraffic,terrainFor} from './range.mjs'
import {boundaries,edgeSoil} from './margins.mjs'
import {plot,hash,mix,low,narrow,flat,look} from './author.mjs'
import {way,heavy} from './settlement.mjs'
import {chart,point,center} from './country.mjs'
import {patch} from './explore.mjs'
import {outdoorPages,ensure} from '../project.mjs'
import {validate} from '../world.mjs'

const dirt=['loam','settled','sun-dried','loam','beige-rut']
const ash=['scree','grit','scree-path','pocked-silt','quartz-sand']
const clay=['alkali','pitted-marl','broken-mud-plates','hardpan-crack','crack']
const lane=['rut','worn-pack-road','pebble-bed','tread','faded-pack-road']
const bed=['paddock','dark-loess','stamped-grit','backfill','shallow-cut']
const moss=['rutted','moss-gravel','bedrock','large-shingle','hill-crest-stone']
const shingle=['broken-scree-line','coarse-scree-apron','shallow-cut','fine-scree','two-stones']
const mud=['quartz-furrow','rippled-mud','gully-bend','rippled-mud','pocked-silt']
const titles={sage:'Sage country',farm:'Outlying farms',salt:'Lahontan flats',pine:'Juniper bench',
  scree:'Wind gap',wash:'High-water line'}
const secondary={
  wash:['green-reeds','splayed-salt-spines','salt-bush','thorns'],
  scree:['pale-split-stone','loose-ironstone','stones','cobble-bank'],
  sage:['thorns','brush','dry-plant','pointed'],
  salt:['stones','splayed-salt-spines','salt-bush','thorns'],
  farm:['green-reeds','brush','crop-ears','pointed'],
  pine:['stones','brush','thorns','green-reeds']
}
const marker=(name,desc)=>({...way(name,desc),landmark:'Survey · F2'})
export function sector(reg,id,seed,type,edge=null){
  const family=type
  ensure(Object.hasOwn(titles,type),'Unknown outdoor terrain')
  const b=plot(reg,id,titles[family],1920,1120)
  const {m}=b,rand=mix(seed^hash(id))
  const full=reg.has('tied-track')
  const band=full?{}:null
  if(band){
    for(const [key,items,density] of [['sand',dirt,.55],['salt',clay,.8],['stones',moss,.53],
      ['field',bed,.7],['spill',ash,.64],['lane',lane,.83],['meadow',['wild-lawn'],.44]]){
      for(const proto of items)if(proto!=='loam'&&reg.has(proto))band[proto]=[key,density]
    }
    const seam=(set,key,amount)=>{
      for(const item of set)if(reg.has(item))band[item]=[key,amount]
    }
    if(family==='wash')seam(mud,'field',.94)
    if(family==='scree')seam(shingle,'spill',.86)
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
    // The flood bed crosses the footpath, with a shingle bar pushed up
    // on the outside of the bend. The high trail cuts between two ribs.
    if(family==='wash'){
      const river=1+turn*Math.sin((v-2)*.44)+elbow/8
      const d=u-river
      if(Math.abs(d)<1.25)return choose(mud,'tread')
      if(d>1&&d<2.55)return choose(ash,'scree')
      if(v!==track)return choose(d<0?dirt:clay,'grit')
    }
    if(family==='scree'){
      const ledge=5+turn*Math.cos((u-elbow)/3)
      if(Math.abs(v-ledge)>2.1)return choose(moss,'shale')
      if(v!==track)return choose(shingle,'scree')
    }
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
  if(family==='wash'){
    // A dry siphon pulled apart by a short violent flood. Reeds and
    // stranded debris stop at the same high mark on the western bank.
    group('torn-tree',439,449,{...trunk,scale:1.2,...look('Strainer','A tin lunch pail dangles by its handle, six feet above the dry wash — left by the last flash flood.')})
    site('earth-line',567,468,flat)
    site('spout',603,409,{...narrow,...look('Intake','Wet inside. The water table is still above the foot valve.')})
    site('buried-pipe',716,449,flat)
    site('mounds',830,502,low)
    group('cobble-bank',1022,370,low,4)
    site('ground-crack',1376,424,low)
    group('sump',1242,830,{...low,...look('Outlet','Same bolts as the upper pipe. The whole bend came off and washed down here.')},2)
    site('earth-line',1167,886,flat)
    site('sunk-wheel',1377,915,low)
    site('green-reeds',1035,795,flat)
    group('snag',555,958,trunk,1)
    group('rock',1490,734,blocks,2)
  }else if(family==='scree'){
    // Old mule trail at the saddle. Two groups of outcrops just break
    // each other's line of sight, while a pack animal can turn between.
    group('cone-rock',374,500,{...blocks,scale:1.38})
    group('rock',560,436,blocks,2)
    site('pale-split-stone',650,425,low)
    site('rock-cairn',797,424,{...low,...look('Stone duck','A stacked trail cairn juts toward the pass — though the return arrow points straight into a rockslide.')})
    site('salt-pinnacle',1110,296,{...blocks,foot:[30,14],scale:1.42})
    group('crow-rock',1194,338,blocks)
    site('loose-ironstone',1326,331,low)
    site('rock-cairn',1364,609,low)
    group('cone-rock',1448,692,{...blocks,scale:1.15})
    group('rock',1104,815,{...blocks,scale:1.22},3)
    site('cobble-bank',994,858,flat)
    group('crow-rock',476,956,{...blocks,...look('Switchback','Pairs of iron nail holes in the rock. Someone used to bolt down a ladder.')})
    site('grey-tree',892,932,trunk)
  }else if(family==='sage'){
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
    site('handcart',875,391,{...low,...look('Empty cart','The market stamp on the side is brand-new, though somebody made off with the wheels.')})
    site('sacks',822,430,low)
    site('shirt-pole',1158,704,{...narrow,...look('Scarecrow','Stuffed in a patched shirt with cleaner cuffs than most of the farmhands wear.')})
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
    examine:'The weathered wooden arrow has been spun away from the worn trail. One good kick will set it straight.',
    action:{verb:'Set right · ',change:{by:[9,-12],broken:'right-board',after:'The arrow points back toward the trail.'},
      apply:{note:'You kick the trail marker straight for whoever comes through next.'}}})
  b.put('out','way-board',215,646,marker('Back trail','Tracks pick up again beyond the bend.'))
  b.put('far','way-board',1712,352,marker('Far trail','Both tracks carry you back to the regional survey.'))
  if(full&&edge)edgeSoil(b,reg,edge,{
    sage:dirt,farm:['wild-lawn','dark-loess','wild-lawn','paddock'],salt:clay,
    pine:['moss-gravel','rutted','wild-lawn','wild-lawn','bedrock'],
    scree:['hill-crest-stone','large-shingle','scree','broken-scree-line'],wash:mud},lane,seed)
  m.spawn=[3,18]
  m.trailEnds=[m.spawn,[18,9]]
  m.surface=type
  return validate(m,reg)
}

// Only reachable combinations are valid addresses. Resolve from the saved
// project seed, never trust a proposed zone in a portable file. The bounded
// page cache carries no inventory, actor snapshots or field geometry changes.
export function sectors(routes){
  const {cells}=chart(routes),legal=new Map()
  cells.forEach((c,i)=>{
    const p=center(i)
    if(c.rate&&point(p))legal.set(patch(routes,p),c.id)
  })
  return legal
}
export function outdoors(root,reg){
  if(!root.routes)return
  if(enabled(root))registerTraffic(root.routes)
  const pages=new Map(),legal=sectors(root.routes)
  const {spec}=chart(root.routes)
  const margins=root.edition===5?boundaries(root.routes):null
  outdoorPages(root,id=>{
    if(!legal.has(id)){
      if(!enabled(root)||!id?.startsWith('trail-range-'))return
      if(!pages.has(id)){
        const m=terrainFor(id,reg,root)
        if(!m)return
        if(pages.size>=24)pages.delete(pages.keys().next().value)
        pages.set(id,m)
      }
      return pages.get(id)
    }
    if(!pages.has(id)){
      const map=sector(reg,id,spec.seed,legal.get(id),margins?.get(id))
      if(pages.size>=24)pages.delete(pages.keys().next().value)
      pages.set(id,map)
    }
    return pages.get(id)
  })
}
