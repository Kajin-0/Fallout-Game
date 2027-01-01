import {reserve,trackingInputs,frequencyTest,encounterBand} from './detection.mjs'
import {ordinary} from './range.mjs'
import {ensure,page} from '../project.mjs'
import {validId} from '../world.mjs'
import {integer,text} from '../content.mjs'
import {chart,landTypes} from './country.mjs'
import {journey,locate} from './bearing.mjs'
import {mix,hash} from './author.mjs'
import {lay,biomes} from './wilds.mjs'
import {prepareStory} from './trail-stories.mjs'
import {status,terrain} from './roads.mjs'

// Weight is relative within a terrain family. An outstanding summons is a
// separate card and can precede the local draw on the same leg.
const entries=[
  ['caravan','Shares','blacktop','ruts highway range',6,'A water tanker lists on a rock by the roadside. Two caravan riders pass rationed cups down the line.'],
  ['traveler','The missing wheel','service','flats ruts highway',6,'At an old roadside fuel pump, a stranded mechanic sits on a car jack scanning the hillside for a runaway wheel.'],
  ['ambush','Dust devil','wreck','highway flats alkali',3,'A bright searchlight sweeps across wrecked cars — and a truck-mounted gun barrel swivels in lockstep with the beam.','danger'],
  ['rats','The bait wagon','homestead','range ruts flats',5,'A burlap grain sack is somehow dragging itself away from an abandoned flour wagon.','danger'],
  ['dogs','The brass licence','graves','pipeline flats ruts',4,'Two sheepdogs stand guard beside a rough wooden grave cross. One carries a leather leash in its jaws.'],
  ['axle','Relief wagon','wreck','range ruts flats',4,'A medical relief crate teeters on a broken wagon axle while a radscorpion circles behind it.','danger'],
  ['toll','Honest repairs','canyon','range alkali ridge',5,'A makeshift plank roadblock bars the canyon pass. A road thug polishes a rusted cash register with his sleeve.'],
  ['inspection','Acquisition','blacktop','pipeline flats ruts',3,'A Vault City patrol officer stands at a checkpoint chain while a caravan driver kicks his tire in frustration.'],
  ['survey','The shoulder of the highway','field','range highway ruts flats',9,'Rival NCR and Vault City surveyors hammer boundary stakes on opposite sides of a sleeping family.'],
  ['courier','Dispatch rider','desert','pipeline range ruts flats',2,'A Guild dispatch rider coasts downhill on a creaking handcart, a sealed message tube strapped to the frame.'],
  ['wheel','The work-gang wheel','desert','ruts flats range',5,'Three chained workers turn a bare cart axle by hand while its broken wheel lies in the dirt beside an armed drover.'],
  ['poster','An excellent likeness','graves','range ruts highway flats',2,'One bounty hunter holds up a fresh Wanted poster while his partner hunts for a nail to post it.'],
  ['coasters','Lucky coasters','service','pipeline flats highway',6,'A ghoul peddler has set up a makeshift bar behind a half-buried supply truck. No ice in sight.'],
  ['camp','Five cups','pass','range ridge pipeline flats',3,'An empty tent sits beneath a rock arch, campfire coals still glowing beside five tin cups.'],
  ['signal','The last knock','runoff','pipeline ruts alkali',3,'An abandoned field radio clicks steadily at the edge of a sealed dry well — and something below knocks back.'],
  ['stake','Moving parcel','field','range flats ruts',4,'A pre-war survey crawler marches across a farm field moving boundary stakes, an angry sharecropper trailing it with a hammer.'],
  ['screen','Silent pictures','desert','flats highway ruts',1,'A ghoul movie director in dark glasses shouts stage cues at a silver-painted statue in the desert.'],
  ['choir','Choir of the meter','creek','range flats ruts',4,'Two farmers stand by a creek water meter taking turns singing into the pipe, empty buckets at their feet.'],
  ['clinic','One good dose','creek','pipeline range flats',3,'A traveling medic stands beside a field cot by the wash, holding a single remaining bottle of RadAway.'],
  ['copper','Copper down','works','range alkali',4,'A repair lineman stands under a snapped relay pole with two strands of live copper wire clenched between his teeth.'],
  ['flour','Flour patrol','pass','range alkali',4,'White dust drifts down the pass smelling faintly of bread — and two hired riflemen watch the gap behind sandbags.','danger']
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
// worldmap.cc 3592. Move only the weighted selection within the eligible
// pool. Keep the exposure, due minute and scripted summons independent.
export function selectionDraw(s,n,draw,luck=s.profile?.luck??5){
  if(!n)return 0
  const has=id=>s.perks?.includes(id)?1:0
  const bonus=2*has('explorer')+has('ranger')+has('scout')
  // Inclusive 0..total. A draw past the end falls to the last eligible row.
  const difficulty=(1-(s.gameDifficulty??1))*5
  return Math.max(0,Math.min(n-1,Math.floor(draw*(n+1))+luck-5+bonus+difficulty))
}
// A ticket is quoted before r.trip exists. Resolve the watch on that
// ticket's itinerary, including reverse journeys and later watches.
function atMinute(root,t,due){
  const routes=root?.routes
  if(routes)return chart(routes).at(locate(journey(routes,t),due))
}
export function deal(deck,t,r,s,outdoorsman=0,repeat=false,root,luck){
  const rng=mix(hash([r.seed,t.id,t.from,t.to].join('/')))
  const first=cause(r,s)
  const pending=first&&deck.some(c=>first===c.id)
  const calls=[]
  const add=(id,due,reason=false)=>{
    const c=deck.find(k=>k.id===id)
    // Advance the old stream only where it used to consume the avoidance
    // draw. Approach, second slot and due minute must keep their exact keys.
    if(c.danger&&t.mode!=='freight'&&!r.events.scout&&outdoorsman<40&&!s.sneak)rng()
    const call={id,state:'ahead',due,east:rng()>=.5,reason}
    calls.push(reserve(call,r.seed+'/leg/'+t.id,trackingInputs(s,outdoorsman),false,()=>atMinute(root,t,due)))
  }
  if(pending)add(first,Math.floor(t.minutes*.26),true)
  if(!frequencyTest(s,t.risk,rng()))return calls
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
  const draw=selectionDraw(s,n,rng(),luck)
  const row=pool.find(([,end])=>draw<end)
  // Share a single minute draw between the reservation and its receipt.
  let due
  const firstDue=()=>due??=Math.floor(t.minutes*((pending?.63:.34)+rng()*.16))
  if(repeat){
    const stop=ordinary(r,t.kind,t.id,t.from+'/'+t.to,!!row,t.mode,outdoorsman,s.sneak,s,root,0,undefined,
      ()=>atMinute(root,t,firstDue()))
    if(stop){
      calls.push({...stop,state:'ahead',due:firstDue()})
      return onward(calls,r,t,s,outdoorsman,root)
    }
  }
  if(row){
    // A second pending consequence can already be the local draw. Keep
    // its exact card and minute without turning it into a free refusal.
    const id=row[0].id
    add(id,firstDue(),id==='poster'||id==='inspection'&&!!r.events.audit)
  }
  return repeat&&row?onward(calls,r,t,s,outdoorsman,root):calls
}

// The quoted risk is the chance of local traffic, apart from dispatches.
// Only a successful first draw opens later watches. Reserve them now on
// independent streams so pausing or declining cannot change the road.
function onward(calls,r,t,s,skill,root){
  const bearing=t.from+'/'+t.to
  const traffic={...r,events:{...r.events}}
  let due=calls.at(-1).due
  for(let i=1;i<=4;i++){
    const roll=mix(hash('watch/'+r.seed+'/'+t.id+'/'+bearing+'/'+i))
    due+=840+Math.floor(roll()*210)
    if(due+210>=t.minutes)break
    const minute=(s.clockMin+due)%1440
    const chance=terrain[t.kind].risk+(encounterBand(minute)==='night'?9:0)-
      (t.mode==='freight'?17:0)-(r.events.scout?15:0)-(t.credit||0)
    if(!frequencyTest(s,Math.max(2,chance),roll()))continue
    if(calls.at(-1).family)traffic.events.rangeLast=calls.at(-1).family
    const stop=ordinary(traffic,t.kind,t.id,bearing,false,t.mode,skill,s.sneak,s,root,i,undefined,
      ()=>atMinute(root,t,due))
    if(stop&&!calls.some(c=>c.id===stop.id))calls.push({...stop,state:'ahead',due})
  }
  return calls
}
