// Exercise real installed roads, including pre-SM01 tickets and both decks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import {fieldSides} from './crossfire.mjs'
import {expend,refill} from './tactics.mjs'
import {actorSource} from './zone.mjs'
import {edition} from './survey/edition.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {book} from './frontier/roads.mjs'
import {deal} from './frontier/deck.mjs'
import {ordinary,roadCard,terrainFor,registerTraffic} from './frontier/range.mjs'

const dir=process.argv[2]
const get=k=>JSON.parse(readFileSync(dir+'/'+k+'.json'))
const kit=get('catalog')
const reg=W.prototypes({...kit,pieces:kit.pieces.concat(get('survey/pieces'))})
const stock=get('charter-'+kit.charterHash)
const root=edition(stock,reg,get('survey/bound'))
const {routes,encounters}=root
registerTraffic(routes)
const names=[]
for(const map of root.maps){
  const crew=map.actors.filter(a=>['bh-denzil','bh-tillie','bh-ardell','bh-monroe'].includes(a.id))
  if(!crew.length)continue
  const scene=W.compile(map,reg)
  for(const a of crew){
    names.push(map.id+'/'+a.name)
    assert(!a.weapon&&a.skin==='SuperMutant'&&['guard','idle'].includes(a.ai))
    const {start,answer}=root.dialogues[a.dialogue].nodes
    assert(start.choices.some(c=>c.next==='answer')&&answer.text)
    const stations=a.shifts.map(v=>scene.at(W.hex(map,...v.cell)))
    assert.deepEqual(a.shifts.map(v=>v.at),[360,1080])
    for(const v of stations){
      assert(v&&v!==scene.start&&W.route(scene.start,v))
      assert(!map.exits.some(e=>scene.at(W.hex(map,...e.cell))===v))
      assert(!map.actors.some(b=>b!==a&&scene.at(b)===v))
    }
    assert(W.route(...stations))
  }
}
assert.deepEqual(names.sort(),['bh-gate/Denzil','bh-gate/Tillie','hills/Ardell','tailings/Monroe'])
assert(!stock.maps.some(m=>m.actors.some(a=>a.id==='bh-denzil')))
const min={carriers:1,claimers:6,escort:8,outrider:10,salvo:12}
const jobs=new Set()
for(const level of [1,6,8,10,12])for(let seed=227400;seed<228400;seed++){
  const ticket=ordinary({seed,events:{}},'alkali',1,'city/hills',false,'foot',25,false,{profile:{level}})
  if(!Object.hasOwn(min,ticket.company))continue
  assert(level>=min[ticket.company])
  jobs.add(ticket.company)
  for(const [route,mode,last] of [['city/hills','foot','pincer'],['city/hills','freight'],['city/reno','foot']]){
    const alt=ordinary({seed,events:{rangeLast:last}},'alkali',1,route,false,mode,25,false,{profile:{level}})
    assert(!Object.hasOwn(min,alt.company))
  }
}
assert.deepEqual(jobs,new Set(Object.keys(min)))
const layouts=new Set()
for(const [from,to] of [['city','hills'],['hills','city'],['hills','reno'],['reno','hills']]){
  const seen=new Set()
  for(let seed=227400;seed<230400&&seen.size<15;seed++){
    const r=newRoad(seed),s={clockMin:740,story:{act1Outcome:'scandal'},profile:{level:14},caps:200}
    docket(r,s);r.known[from]=r.known[to]=true;r.at=from
    if(seed%2)for(const c of encounters)r.events['passed-'+c.id]=true
    const draw=(t,r,s)=>deal(encounters,t,r,s,26,true)
    const ticket=book(routes,r,s,to,'foot',draw)
    const calls=ticket.calls.filter(c=>c.family)
    assert.equal(new Set(calls.map(c=>c.stamp)).size,calls.length)
    assert(calls.slice(1).every((c,i)=>c.due>=calls[i].due+840))
    for(const c of calls){
      if(!Object.hasOwn(min,c.company))continue
      const page=roadCard(root,c)
      assert.deepEqual(roadCard(root,JSON.parse(JSON.stringify(c))),page)
      assert.equal(roadCard(root,{...c,company:undefined}).map,'trail-'+c.id)
      seen.add(page.map);layouts.add(page.map)
    }
  }
  assert.equal(seen.size,15,from+'/'+to)
}
let live=0
for(const id of layouts){
  const m=terrainFor(id,reg),scene=W.compile(m,reg)
  const party=m.actors.map(a=>({...a,...actorSource(a).fieldSpec,cell:scene.at(a),maxHP:a.hp,rounds:a.load}))
  const [actor,b]=party
  const player=scene.start
  const api={player,state:{hp:29},partner:()=>null,present:()=>party,freeCell:()=>true,cover:()=>0,
    distance:W.hexDistance,observe:()=>true}
  const sides=fieldSides({map:m,api,area:{flags:{}},zone:{mapper:{trace:scene.trace}}})
  assert.equal(sides.begin(),!!actor.weapon)
  if(!actor.weapon)continue
  live++
  assert.equal(actor.skill,77)
  assert(!actor.loot[actor.weapon])
  const rocket=actor.weapon==='rocketLauncher'
  const w={ap:6,range:30,capacity:rocket?1:50,aoe:3,burst:rocket?1:10,ammo:['test']}
  const plan=sides.choose(actor,w,8,0)
  assert(plan?.step||plan?.target,id)
  if(plan.target)assert.equal(plan.cost,6)
  assert(!sides.choose(actor,w,5,0)?.target)
  assert(!sides.legal(actor,player,w))
  // A burst-capable gun now defaults to single. Exercise both choices
  // against the same starting stock and retain the empty-magazine check.
  const single={...actor}
  assert.equal(expend(single,w).shots,1)
  assert.equal(single.rounds,actor.load-1)
  assert.equal(expend(actor,w,!rocket).shots,actor.load)
  assert.equal(actor.rounds,0)
  assert.equal(refill(actor,w),0)
  if(rocket){
    const h=party[3]
    // Clear lane, an ally at exactly three hexes and shooter backwash.
    const sides=fieldSides({map:m,api,area:{flags:{}},zone:{mapper:{trace:()=>false}}})
    assert(sides.legal(actor,b,w),id)
    Object.assign(h,{x:b.x,y:b.y+3*W.HEX.dy})
    assert(!sides.legal(actor,b,w))
    assert(!sides.legal(actor,b,w,{x:b.x-2*W.HEX.dx,y:b.y},[actor,b]))
  }
}
assert.equal(live,9)
console.log('PASS',names,layouts.size,'parties on four headings,',live,'armed patrol, escort and raider fields')
