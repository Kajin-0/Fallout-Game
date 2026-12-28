// Ending gates, including impossible partial state supplied as a
// negative test. This matrix is not a count of playable itineraries.
// Expected access comes from IV, "Five settlements".
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {standing,settlements,seal} from './frontier/charter/settle.mjs'
import {verifyCourse} from './frontier/charter/proof.mjs'

const civic={
  outside(){},
  missingTag(x){Object.assign(x.f,{oath:'lupe',majority:true,'floor-closed':true});x.t.won_floor=true},
  unsigned(x){x.f.majority=x.f['floor-closed']=true},
  open(x){x.f['floor-closed']=x.t.won_floor=x.f.majority=true;x.f.oath='lupe';x.k.civic=1},
  oneVote(x){x.f.oath='lupe';x.k.civic=1;x.f['floor-closed']=true},
  recording(x){x.f.oath='lupe';x.k.civic=1;x.f.majority=x.t.won_floor=true}
}
const custody={
  absent(){},
  badge(x){x.k.command=1},
  surrendered(x){x.f['v-cede']=true},
  withdrawn(x){x.f.withdrawn=true},
  captured(x){x.f.captured=true},
  roll(x){x.k.command=1;x.f['v-sign']='Lindqvist'},
  banker(x){x.k.command=1;x.f['v-sign']='Voss'},
  unpaid(x){x.f['borrowed-key']=x.f['trucks-kept']=true},
  deFacto(x){x.f['borrowed-key']=x.f['trucks-kept']=x.f['watch-pay']=true}
}
const district={
  staffed(x){x.f['clean-totals']=true},
  command(x){x.d['seat-brass']=true;x.f['clean-totals']=true},
  down(x){x.d['seat-brass']=true;x.f['clean-totals']=x.f['wire-lost']=true},
  vacant(x){x.d.niles=x.d['seat-brass']=true;x.f['clean-totals']=true},
  street(x){x.d.niles=x.f['wire-lost']=x.f['clean-totals']=true},
  arrears(){}
}
const machine={
  live(x){x.f.bells=3;x.f.quiet=false;x.e.isolated=false},
  releasing(x){x.e.isolated=false},
  isolated(){},
  destroyed(x){x.f.stop='wreck';x.f.wrecked=true},
  seized(x){x.f.sacrifice='Sneed';x.f.scrapped=x.f['last-pump']=true;x.f.stop='mill'}
}
const results=Object.fromEntries(Object.keys(settlements).map(k=>[k,{allow:0,deny:0}]))
const inputs=new Set()
for(const [office,bench] of Object.entries(civic))
for(const [proof,hold] of Object.entries(custody))
for(const [post,handover] of Object.entries(district))
for(const [stage,resolve] of Object.entries(machine)){
  const x=clerk()
  x.e.isolated=true
  Object.assign(x.f,{quiet:true,bells:4,stop:'consent'})
  bench(x);hold(x);handover(x);resolve(x)
  inputs.add(JSON.stringify([x.e.isolated,x.k,x.f,x.d,x.t]))
  const choices=[]
  if(stage==='seized'){
    if(proof!=='surrendered')choices.push('bell')
  }else if(['isolated','destroyed'].includes(stage)){
    choices.push('shadow')
    if(proof!=='surrendered'){
      if(office==='open')choices.push('open')
      if(['staffed','command','street'].includes(post))choices.push('annex')
      if(stage==='isolated'&&['captured','withdrawn','roll','banker','deFacto'].includes(proof))choices.push('chief')
    }
  }
  const actual=standing(x)
  for(const [code,tally] of Object.entries(results)){
    const why=[office,proof,post,stage,code].join('/')
    const ok=choices.includes(code)
    assert.equal(actual[code],ok,why)
    const action=seal(x,code,code,{})
    assert.equal(!!action,ok,why)
    if(ok){
      assert.equal(action.apply.once,'settlement')
      assert.equal(action.apply.quest.ending,code)
      assert.equal(action.apply.set.settlement,code)
    }
    x.f.signed=true
    assert(!seal(x,code,code,{}),why)
    delete x.f.signed
    tally[ok?'allow':'deny']++
  }
}
assert.equal(inputs.size,1620)
for(const tally of Object.values(results))assert(tally.allow&&tally.deny)
console.log('PASS',inputs.size,'distinct eligibility inputs, every candidate also retried after signature',results)

const x=clerk()
const record={state:x.s,road:x.r,field:{visit:x.v}}
for(const impostor of ['Haskell','the captain','voss',true]){
  x.f['co-key']=impostor
  x.k.command=1
  x.f.withdrawn=true
  x.f['took-3']='D'
  assert.throws(()=>verifyCourse(record),/Unmatched command slot/)
}
delete x.f['co-key']
delete x.f['took-3']
x.e.manual='Voss'
x.t.manual_release='Lindqvist'
assert.throws(()=>verifyCourse(record),/Unknown release operator/)
console.log('PASS Printed names cannot substitute for saved actors or change the release operator.')
