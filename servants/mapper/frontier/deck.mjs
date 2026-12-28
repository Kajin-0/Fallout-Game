import {ensure,page} from '../project.mjs'
import {validId} from '../world.mjs'
import {integer,text} from '../content.mjs'
import {landTypes} from './country.mjs'
import {mix,hash} from './author.mjs'
import {lay,biomes} from './wilds.mjs'
import {prepareStory} from './trail-stories.mjs'
import {status,terrain} from './roads.mjs'

// Weight is relative within a terrain family. An outstanding summons is a
// separate card and can precede the local draw on the same leg.
const entries=[
  ['caravan','Shares','blacktop','ruts highway range',6,'A water truck lists to one side. Two riders are passing cups down the line.'],
  ['traveler','The missing wheel','service','flats ruts highway',6,'An old service pump. A mechanic sitting on a jack, watching the hill.'],
  ['ambush','Dust devil','wreck','highway flats alkali',3,'A white beam plays across the wrecks. The barrel under it moves in time.','danger'],
  ['rats','The bait wagon','homestead','range ruts flats',5,'A grain sack is walking away from an empty wagon.','danger'],
  ['dogs','The brass licence','graves','pipeline flats ruts',4,'Two dogs by a rough cross. One has something in its mouth.'],
  ['axle','Relief wagon','wreck','range ruts flats',4,'A crate on a broken axle. Something with a tail is circling behind it.','danger'],
  ['toll','Honest repairs','canyon','range alkali ridge',5,'A makeshift barrier. Someone is polishing a cash register with his sleeve.'],
  ['inspection','Acquisition','blacktop','pipeline flats ruts',3,'A uniform at the end of a chain. A driver kicking the tyre.'],
  ['survey','The shoulder of the highway','field','range highway ruts flats',9,'Surveyors hammer stakes on opposite sides of the same sleeping family.'],
  ['courier','Dispatch rider','desert','pipeline range ruts flats',2,'A courier coasting downhill. The tube on his cart is still sealed.'],
  ['wheel','The work-gang wheel','desert','ruts flats range',5,'Several people are turning an axle by hand. The wheel is on the ground.'],
  ['poster','An excellent likeness','graves','range ruts highway flats',2,'One man is holding a poster. Another is trying to find a nail.'],
  ['coasters','Lucky coasters','service','pipeline flats highway',6,'There is a bar set up behind a half-buried truck. No ice.'],
  ['camp','Five cups','pass','range ridge pipeline flats',3,'A tent below a rock arch. Coals still red.'],
  ['signal','The last knock','runoff','pipeline ruts alkali',3,'The old receiver is talking to the well again.'],
  ['stake','Moving parcel','field','range flats ruts',4,'A survey crawler busy with a stake. A man follows with a hammer.'],
  ['screen','Silent pictures','desert','flats highway ruts',1,'A ghoul in dark glasses is shouting instructions at a statue.'],
  ['choir','Choir of the meter','creek','range flats ruts',4,'Two tenants singing into a water gauge. Each has brought his own bucket.'],
  ['clinic','One good dose','creek','pipeline range flats',3,'A field cot by the wash and a man with one brown bottle.'],
  ['copper','Copper down','works','range alkali',4,'A lineman has two strands of live copper between his teeth.'],
  ['flour','Flour patrol','pass','range alkali',4,'There is dust on the wind, but it smells like bread. Two guns in the pass.','danger']
]
export function wilderness(root,reg){
  root.tokens.coaster='Beer-stained water chip'
  root.encounters=entries.map(([id,title,land,kinds,weight,hint,hazard])=>{
    const def={id,title,land,kinds:kinds.split(' '),weight,hint,danger:hazard==='danger',seed:227404,map:'trail-'+id}
    const b=lay(root,reg,def)
    prepareStory(root,b,def)
    b.m.spawn=b.xy(285,769)
    b.m.trailEnds=[[...b.m.spawn],b.xy(1760,421)]
    return def
  })
}
export function checkDeck(root){
  if(!root.encounters)return
  ensure(root.routes&&Array.isArray(root.encounters)&&root.encounters.length<=(root.charter?96:64),'Invalid encounter deck')
  const used=new Set()
  for(const c of root.encounters){
    const map=page(root,c.map)
    ensure(validId(c.id)&&!used.has(c.id)&&map?.trail===c.id&&Object.hasOwn(biomes,c.land)&&
      text(c.title,70)&&text(c.hint,290)&&integer(c.weight,1,100)&&typeof c.danger==='boolean'&&integer(c.seed,0,4294967295)&&
      Array.isArray(c.kinds)&&c.kinds.length&&c.kinds.every(k=>Object.hasOwn(terrain,k))&&
      map.trailEnds?.length>=2&&map.trailEnds.every(v=>v.length===2&&v.every(n=>integer(n,0,160))),'Invalid encounter '+c.id)
    if(c.cross!==undefined)ensure(Array.isArray(c.cross)&&c.cross.length&&c.cross.length<=8&&
      c.cross.every(k=>landTypes[k]?.rate)&&['','sun','night'].includes(c.period),'Check walking grounds for '+c.id)
    if(c.near!==undefined||c.radius!==undefined)ensure(root.charter===1&&c.cross&&
      Object.hasOwn(root.routes.sites,c.near)&&integer(c.radius,1,200),'Check regional anchor for '+c.id)
    used.add(c.id)
  }
}
export function cause(r,s){
  const live=id=>!r.events['passed-'+id]
  if((r.events.report||r.events.rider)&&live('courier'))return 'courier'
  if(!r.events.packsQuiet&&status(s,r)==='Wanted'&&live('poster'))return 'poster'
  if(r.events.audit&&live('inspection'))return 'inspection'
  return ''
}
export function deal(deck,t,r,s,outdoorsman=0){
  const rng=mix(hash([r.seed,t.id,t.from,t.to].join('/')))
  const first=cause(r,s)
  const pending=first&&deck.some(c=>first===c.id)
  const calls=[]
  const add=(id,fraction,reason=false)=>{
    const c=deck.find(k=>k.id===id)
    // Tag and freeze the approach at booking. No new roll after a reload.
    const bypass=!c.danger||t.mode==='freight'||r.events.scout||outdoorsman>=40||s.sneak||rng()<.32
    calls.push({id,state:'ahead',due:Math.floor(t.minutes*fraction),east:rng()>=.5,bypass:!!bypass,reason})
  }
  if(pending)add(first,.26,true)
  if(rng()*100>=t.risk)return calls
  const badge=status(s,r)
  const pool=[]
  let n=0
  for(const c of deck){
    if(c.cross||r.events['passed-'+c.id]||c.id===first||!c.kinds.includes(t.kind))continue
    if(c.id==='survey'&&(!r.events.survey||r.events.bid))continue
    if(c.id==='flour'&&!['redding','den'].some(id=>[t.from,t.to].includes(id)))continue
    if(c.id==='poster'&&(r.events.packsQuiet||badge!=='Wanted'))continue
    const w=c.weight*(c.id==='inspection'&&['Flagged','Marked Dead'].includes(badge)?2:c.id==='caravan'&&badge==='Clean'?3:1)
    n+=w
    pool.push([c,n])
  }
  const draw=rng()*n
  const row=pool.find(([,end])=>draw<end)
  if(row)add(row[0].id,(pending ? .63 : .34)+rng()*.16)
  return calls
}
