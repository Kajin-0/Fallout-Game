import assert from 'node:assert/strict'
import {load,fixture} from './civic_driver.mjs'
import {apply} from './ledger.mjs'
import {tally} from './frontier/modoc/cups.mjs'
const {root}=load()
function noRepeat(d,id,key,word){
  const e=root.dialogues[id].nodes[key].choices.find(c=>c.label.includes(word)).apply
  const before=JSON.stringify([d.v,d.s])
  assert.equal(apply(d.session,e),false)
  assert.equal(JSON.stringify([d.v,d.s]),before)
}
const rich={stat:8,skill:60,bag:{shot:1},caps:31}
for(const ready of [false,true]){
  const ops=ready?rich:{...rich,stat:6,skill:28}
  const make=()=>{
    const d=fixture(root,{...ops,here:'square'})
    d.select('well','finger')
    d.move('yard');d.select('tap','thumb')
    d.move('under');d.select('split','Count')
    return d
  }
  const supply=make()
  assert.equal(supply.offered('wheel','Rock back'),ready)
  supply.v.tokens.seal=1
  assert.equal(supply.offered('controls','Shoulder','ask'),ready)
  const driver=make()
  driver.move('yard')
  driver.select('trace','measured','first short')
  driver.move('works')
  assert.equal(driver.offered('glass','line of lamps','offer'),ready)
  const picket=make()
  picket.move('square');picket.select('public','Chalk','Stimpak')
  assert(!picket.s.bag.shot)
  assert.equal(picket.v.journal.taste.ending,'board')
  assert.match(picket.current('flint').text,/second baby/)
  noRepeat(picket,'public','risk','Stimpak')
  picket.move('yard')
  assert.equal(picket.offered('latch','next team'),ready)
  if(!ready)continue
  picket.select('latch','next team');noRepeat(picket,'latch','strike','next team')
  driver.select('glass','Trace will','line of lamps')
  assert.equal(driver.s.caps,7)
  assert.equal(driver.v.journal.taste.ending,'deal')
  driver.move('yard');driver.select('trace','holding up')
  assert.equal(driver.v.standing.watch,-2)
  noRepeat(driver,'glass','offer','line of lamps')
  supply.select('controls','Fit the graphite','Shoulder')
  assert(!supply.v.tokens.seal)
  assert.equal(supply.v.journal.taste.ending,'filter')
  assert.equal(supply.s.caps,15)
  assert.equal(supply.s.hp,44)
  assert(supply.v.flags['dark-ward'])
  supply.move('square');supply.select('flint','help with')
  assert(!supply.offered('flint','Patch me'))
  noRepeat(supply,'flint','filter','help with')
  const grip=make()
  grip.select('wheel','Rock back')
  assert.equal(grip.s.hp,47)
  grip.select('priority','Town first')
  assert.equal(grip.v.journal.taste.ending,'wheel')
  assert.doesNotMatch(grip.current('wheel').text,/shooting hand/)
}
console.log('PASS both sides of threshold and costs for four water settlements, one clinic visit and the freight road')
for(const enough of [false,true]){
  const d=fixture(root,{here:'hall',skills:{energyWeapons:enough?56:55},skill:39,bag:{smallCell:6}})
  d.select('g-wire','Split the tape')
  d.select('g-dottie','Trace the cold')
  d.move('sector')
  d.select('g-remote','Take the watch')
  assert(!d.offered('g-emergency','Jump the leads'))
  d.select('g-valve','Wipe')
  assert(!d.offered('g-valve','Throw a loop'))
  assert.equal(d.offered('g-emergency','Jump the leads'),enough)
  if(!enough)continue
  d.select('g-emergency','Jump the leads')
  assert(!d.s.bag.smallCell)
  assert.equal(d.s.hp,41)
  assert.equal(d.v.tokens['map-one'],1)
  assert.equal(d.v.flags['g-reactor'],'bypass')
  assert(!d.offered('g-brass','Pull it'))
  noRepeat(d,'g-emergency','start','Jump the leads')
}
for(const live of [false,true]){
  const d=fixture(root,{here:'sector',stats:{endurance:7},skills:{throwing:40},dead:live?[]:['g-lip']})
  d.select('g-remote','Take the watch')
  d.select('g-valve','Wipe')
  assert.equal(d.offered('g-valve','Throw a loop'),live)
  if(!live)continue
  d.select('g-valve','Throw a loop')
  d.select('g-emergency','Pull with')
  d.select('g-line','loop')
  assert(!d.s.bag.wrench)
  assert.equal(d.v.flags['g-reactor'],'scram')
  d.move('hall');d.select('g-shift','Mina','first cold')
  assert(d.v.flags['g-cold'] && d.v.flags['g-out'])
  noRepeat(d,'g-line','start','loop')
}
console.log('PASS flash and rope, charge and cylinder conservation, cold shift, one dead worker')
for(const option of ['gun','brake','trap','escort']){
  const d=fixture(root,{here:'barn',stats:{agility:option==='escort'?8:7},skill:50,story:{dornResolved:'withdrawn'}})
  const {move,select,offered,s,v}=d
  move('creek');select('m-artie','unhook the bogged')
  if(option==='trap')select('m-planks','wheel trap')
  move('barn')
  select('m-slate','Ask the families')
  if(option==='gun')select('m-slate','Move the children')
  if(option==='trap'||option==='escort')select('m-slate','Strip the planks')
  select('m-slate','Ring the night')
  assert.equal(offered('m-slate','Carry the lantern'),option==='escort')
  if(option==='brake'){
    select('m-slate','Shut the door')
    move('scales-m');select('m-brake','quarterstaff')
    assert.equal(v.flags['m-barn'],'spring')
    noRepeat(d,'m-brake','start','quarterstaff')
  }else{
    if(option==='gun')select('m-slate','truck gun')
    if(option==='escort')select('m-slate','Carry the lantern')
    if(option==='trap')select('m-slate','Drag them down','tow hooks')
    else select('m-slate','Hold the porch')
    assert.equal(v.flags['m-barn'],'held')
    assert(v.flags['m-creek'])
  }
  assert.equal(s.clockMin-4740,4*1440)
  assert.equal(v.tokens['map-two'],1)
  move('acres');select('m-red','Give the upper')
  move('supper')
  select('m-cups','Show them the name','empty sacks')
  assert(v.flags['m-lent'] && v.flags['m-terms'])
  const b=tally(v,true)
  assert.equal(b.lupe,'split')
  assert.equal(b.line.length,option==='brake'?10:11)
  select('m-cups','Give Hattie')
  if(b.win.length>1)move('scales-m')
  select('m-cups','Split it')
  assert.equal(s.story.modoc_seed_corn,'split')
  assert(!v.flags['m-mark'])
}
console.log('PASS four distinct night solutions, twelve or fewer real votes, no free shipment')
