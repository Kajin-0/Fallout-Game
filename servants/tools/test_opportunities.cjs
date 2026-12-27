'use strict'
const {life,fixture}=require('./life_fixture.cjs')
const {build,standalone}=require('./opportunity_fixture.cjs')
const assert=require('node:assert/strict')
const tally={},skills={},traits={},miss=[],lines=new Set()
let failure=0
for (const r of standalone()){
  try{
    const t=build(r)
    assert(t.can(r.id),'hidden at threshold')
    if(r.stat){
      const k=r.stat[0]
      assert(!build(r,{badStat:true}).can(r.id),'visible on wrong side of '+k)
      tally[k]=(tally[k]||0)+1
    }
    if(r.skill)assert(!build(r,{badSkill:true}).can(r.id),'visible with insufficient skill')
    if(r.trait){
      assert(!build(r,{noTrait:true}).can(r.id),'missing trait reached')
      traits[r.trait]=(traits[r.trait]||0)+1
    }
    if(r.roll){
      const f=build(r,{roll:100}), result=f.choose(r.id)
      assert.equal(result.success,false)
      assert(result.line.length>8)
      assert.equal(f.c.d[r.id],-1)
      assert(!f.can(r.id),'failure reload/repeat')
      if(r.quest)assert(!f.c.q[r.quest])
      failure++
    }
    if(r.skill||r.roll){const [k]=r.skill||r.roll;skills[k]=(skills[k]||0)+1}
    const result=t.choose(r.id)
    assert(result.success)
    assert(!lines.has(result.line)&&result.line.length>8,'repeated/empty line')
    lines.add(result.line)
    const once=JSON.stringify(t.p)
    assert(!t.choose(r.id),'second claim');assert.equal(JSON.stringify(t.p),once)
    const re=fixture({zone:t.zone,stats:t.values,skills:t.skills,traits:t.traits,raw:JSON.parse(once)})
    assert(!re.can(r.id),'repeat on load')
    for(const [k,n] of Object.entries(t.p.bag))assert(n>0&&Number.isInteger(n),k+' quantity')
    assert(t.p.caps>=0 && Number.isFinite(t.p.caps))
  }catch(err){miss.push(r.id+' '+err.message.split('\n')[0])}
}
if(miss.length)throw Error(miss.join('; '))
console.log('PASS',lines.size,'distinct offers at threshold, each closed on reload;',failure,'independent failed rolls')
console.log('SPECIAL',tally,'skills',skills,'traits',traits)
