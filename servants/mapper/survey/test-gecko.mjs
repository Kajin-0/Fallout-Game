// Run against a prepared, local M01 kit. Never modify the candidate or
// borrow indoor links from the editor to prove a route in the game.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {currentShift,ways} from '../rotations.mjs'
import * as W from '../world.mjs'
import * as X from '../project.mjs'
import {selectSource,studies,descriptors,recover} from '../recovered.mjs'
import {index} from '../source-index.mjs'
import {edition} from './edition.mjs'
import {destination} from '../zone.mjs'
import {street} from './thresholds.mjs'

const read=n=>JSON.parse(readFileSync(join(process.argv[2],n+'.json')))
const k=read('catalog'),patch=read('survey/bound'),stock=read('charter-'+k.charterHash)
const reg=W.prototypes({...k,pieces:k.pieces.concat(read('survey/pieces'))})
const before=JSON.stringify(patch.pages)
const root=edition(stock,reg,patch),pages=root.maps.filter(m=>m.site==='gecko')
assert.equal(JSON.stringify(patch.pages),before)
assert.equal(root.routes.sites.gecko.map,'meter')
assert.equal(pages.length,19)
let links=0,members=0,sets=0,targets=0,placed=0
const seen=new Set(['meter'])
for(const id of seen){
  const m=X.page(root,id)
  for(const e of m.exits){
    const dst=X.landing(root,e)
    assert.equal(dst.dest.to,id)
    assert.equal(dst.dest.target,e.id)
    assert.equal(dst.dest.minutes,e.minutes)
    seen.add(e.to)
    links++
  }
}
assert.equal(seen.size,pages.length)
for(const m of pages){
  const map=X.page(stock,m.id)
  assert.deepEqual(m.exits.map(e=>[e.to,e.minutes]),map.exits.map(e=>[e.to,e.minutes]))
  const {now,open,from,occupied}=street(m,reg)
  const live=W.paths(now.start,{occupied:W.occupancy(now,m.actors)})
  // Use actual clock stops, including after midnight. A closed door or
  // another worker must never force a jump between two authored stops.
  for(const a of m.actors.filter(a=>a.id.startsWith('gecko-'))){
    assert(!a.shop&&!a.weapon&&!a.bag&&a.ai==='idle'&&a.skin==='Ghoul')
    const held=W.occupancy(now,m.actors,a)
    held.add(now.start)
    for(const e of m.exits)held.add(now.byHex.get(String(e.cell)))
    for(const minute of [330,660,740,840,1230]){
      const target=now.byHex.get(String(currentShift(a,minute).cell))
      assert(target&&!held.has(target),a.id+' occupied '+minute)
      assert(ways(now,now.at(a),target,held),a.id+' shift '+minute)
    }
  }
  for(const e of m.exits){
    assert(live.prev.has(now.byHex.get(String(e.cell))),m.id+' to '+e.to)
    assert(!m.actors.some(a=>a.shifts?.some(s=>String(s.cell)===String(e.cell))))
  }
  for(const a of m.actors){
    assert(W.approach(open,a,open.start,occupied,from),a.id)
    for(const slot of a.shifts||[])if(slot.cell)assert(open.byHex.has(String(slot.cell)),a.id)
  }
  for(const e of open.groundObjects)if(!m.survey&&e.o.examine&&!map.objects.find(o=>o.id===e.o.id)?.examine)
    assert(W.approach(open,destination(e),open.start,occupied,from),m.id+' '+e.o.id)
  if(!m.survey)continue
  const bare=read('survey/sites/survey-'+m.survey.source).maps[m.survey.level]
  const by=new Map(m.objects.map(o=>[o.sourceId||o.id,o]))
  assert.equal(by.size,m.objects.length)
  assert.deepEqual(bare.terrain,m.terrain)
  for(const o of bare.objects){
    const dest=by.get(o.id)
    for(const field of ['x','y','proto','offset','group','multiHex','solid','sight'])
      assert.deepEqual(dest?.[field],o[field],m.id+' '+o.id+' '+field)
    placed++
  }
  for(const ref of [...studies,...descriptors(index)].filter(s=>s.site===m.survey.source)){
    assert(recover(ref,bare,reg),ref.id)
    const selected=selectSource(ref,bare)
    assert.equal(selected.length,ref.count)
    for(const o of selected)assert(by.has(o.id))
    sets++;members+=selected.length
  }
  for(const e of open.groundObjects){
    if(!e.o.examine&&!e.o.action&&!e.o.door)continue
    // Two empty containers belong to scenery beyond the south map edge.
    if(m.id==='heaps'&&['survey-284368','survey-284808'].includes(e.o.id)){
      assert(e.o.container&&!e.o.contents&&!e.o.action)
      assert(!open.cells.some(c=>Math.abs(c.y-e.o.y)<138))
      continue
    }
    assert(W.approach(open,destination(e),open.start,occupied,from),m.id+' '+e.o.id)
    targets++
  }
}
console.log({pages:pages.length,links,placed,sets,members,targets})

// Exercise the final installed choices rather than a second campaign stub.
import {fixture} from '../civic_driver.mjs'
for(const cut of [true,false])for(const sold of [true,false]){
  const c=fixture(root,{bag:{wrench:1},caps:0,here:'harp'})
  const bid=c.select('g-darius','Do I get a chair')
  assert.match(c.current('g-darius',bid).text,/Reno VIP pass/)
  if(sold)c.choose('g-darius','Sign.',bid)
  else c.choose('g-darius','people living',bid)
  assert.equal(c.s.caps,sold?1200:0)
  assert.equal(c.v.tokens.reno||0,sold?1:0)
  assert(!c.current('g-tess').text.includes('rented boots'))
  c.move('sector')
  c.select('g-remote','Take the watch')
  if(cut)c.select('g-valve','Pass my wrench')
  c.select('g-valve','Wipe')
  c.select('g-emergency','Turn red')
  c.move('harp')
  assert.equal(c.current('g-tess').text.includes('rented boots'),cut)
  assert(!c.offered('g-darius','Sign.'))
  assert.equal(c.s.story.gecko_leased_saved,false)
}
for(const dead of [[],['g-mort'],['g-mina']]){
  const c=fixture(root,{here:'sector',dead,companion:{id:'g-mort'}})
  c.select('g-remote','Take the watch')
  const text=c.current('g-valve',c.select('g-valve','Wipe')).text
  assert.equal(text.includes('Mina Cho'),!dead.includes('g-mina'))
  c.select('g-emergency','Wheel it')
  assert.equal(c.offered('g-brass','Send occupied'),!dead.includes('g-mort'))
  assert.equal(c.current('g-line').text.includes('Mina'),!dead.includes('g-mina'))
}
console.log('PASS installed offer, floor, crew, absent speaker and relay checks')
