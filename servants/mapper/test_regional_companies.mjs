// Installed road charter. A cast belongs to an appointment, never to the floor.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {families,ordinary,registerTraffic,roadCard,terrainFor} from './frontier/range.mjs'
import {companies} from './frontier/companies.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {deal} from './frontier/deck.mjs'
import {ticket,checkSurvey} from './frontier/explore.mjs'
import {inspect} from './frontier/roads.mjs'
import {inspectStops} from './frontier/stops.mjs'
import {validNotice} from './frontier/detection.mjs'
import {fieldSides} from './crossfire.mjs'
import {prototypes,compilePlay,hex,route} from './world.mjs'
const read=k=>JSON.parse(readFileSync(process.argv[2]+'/'+k+'.json'))
const kit=read('catalog'),root=read('charter-'+kit.charterHash),reg=prototypes(kit)
registerTraffic(root.routes)
const locals=families.flatMap(f=>f.variants.flatMap(companies)).filter(v=>v.regional)
const cross=new Set(['stubble','spoil','kiln','impound','tide'])
const peaceful=new Set(['change','soundings'])
const wildlife=new Set(['brush','condensers','halter','stores','molting'])
assert.equal(locals.length,36)
assert.deepEqual(new Set(locals.map(c=>c.company)),new Set([...cross,...peaceful,...wildlife]))
const ever=new Set(),jobs=new Set(),destinations=new Set()
for(const c of locals){
  const map=terrainFor(c.map,reg),scene=compilePlay(map,reg)
  assert.equal(c.title,map.title)
  assert.equal(c.danger,!peaceful.has(c.company))
  assert(c.hint.length&&c.routes.length)
  for(const pair of c.routes){
    const [a,b]=pair.split('/')
    assert(c.routes.includes(b+'/'+a))
    assert(root.routes.links.some(e=>[a,b].includes(e.a)&&[a,b].includes(e.b)))
  }
  const actors=map.actors
  const occupied=new Set(actors.map(a=>scene.at(a)))
  assert.equal(occupied.size,actors.length)
  const ends=map.trailEnds.map(p=>scene.at(hex(map,...p)))
  assert(route(ends[0],ends[1],{occupied}),c.map)
  assert.equal(actors.some(a=>a.ai==='hostile'),wildlife.has(c.company))
  assert.equal(actors.some(a=>a.opposed),cross.has(c.company))
  assert(actors.every(a=>!a.hostile&&a.skin!=='SuperMutant'&&a.skin!=='MutantLeather'))
  for(const actor of actors){
    if(actor.weapon)assert.equal(actor.bystander,undefined)
    if(actor.bystander)assert(!actor.xp&&!actor.weapon&&!actor.opposed&&actor.examine)
    if(actor.opposed)assert(actors.some(b=>b.side===actor.opposed&&b.opposed===actor.side))
    if(actor.job)jobs.add(c.company)
  }
  const area={flags:{}}
  let turns=0,line
  const api={present:()=>actors,observe(){turns++;return true},show:(title,who,text)=>{line=text}}
  const sides=fieldSides({map,area,api})
  assert.equal(sides.begin(),cross.has(c.company))
  assert(!sides.begin())
  assert.equal(turns,Number(cross.has(c.company)))
  for(const a of actors.filter(a=>a.bystander)){
    assert(sides.talk(a))
    assert.equal(line,a.examine)
  }
}
assert.equal(jobs.size,5)
// A walked cell must actually contain a compatible named road. Its ID
// continues to seed the stop and its approach even when the cast changes.
let walks=0,booked=0,other=0
for(const edge of root.routes.links)for(const [from,to] of [[edge.a,edge.b],[edge.b,edge.a]]){
  const bearing=from+'/'+to
  for(let seed=227400;seed<227900;seed++){
    const road=newRoad(seed),state={clockMin:510,caps:200,profile:{level:5,perception:5},story:{act1Outcome:'scandal'}}
    docket(road,state);road.at=from;road.known[from]=road.known[to]=true
    const t=ticket(root.routes,road,state,to,'foot',(l,r,s)=>deal(root.encounters,l,r,s,15,true,root))
    for(const c of t.calls){
      const card=roadCard(root,c)
      if(!card?.regional)continue
      ever.add(card.map);destinations.add(bearing)
      assert(card.routes.includes(bearing)&&validNotice(road,c))
      const saved=JSON.parse(JSON.stringify({state,road}))
      inspect(saved.road,saved,root.routes)
      checkSurvey(saved,root)
      inspectStops(root,saved)
      const again=saved.road.trip.calls.find(v=>v.stamp===c.stamp)
      assert.deepEqual(roadCard(root,again),card)
      delete again.company
      assert.equal(roadCard(root,again).map,'trail-'+c.id)
      booked++
    }
    if(seed>=227500)continue
    const r={seed,events:{},survey:{walked:840}}
    const cell=path=>ordinary(r,edge.kind,0,'7,8',false,'foot',15,false,state,root,0,path)
    const bare=cell(),along=cell(edge)
    assert(!roadCard(root,bare).regional)
    if(roadCard(root,along).regional){
      assert(!bare.company&&roadCard(root,along).routes.includes(bearing))
      const copy={...along}
      delete copy.company
      assert.deepEqual(copy,bare)
      walks++
    }else{assert.deepEqual(bare,along);other++}
  }
}
assert(walks>0&&other>0)
assert.equal(destinations.size,root.routes.links.length*2)
assert.deepEqual(ever,new Set(locals.map(a=>a.map)))
console.log({regional:ever.size,directions:destinations.size,booked,walks,other})
