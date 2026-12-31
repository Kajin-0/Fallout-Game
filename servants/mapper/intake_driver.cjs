'use strict'
const assert=require('node:assert/strict')
const keys=['strength','perception','endurance','charisma','intelligence','agility','luck']
// Pay the normal point costs in the creation room. No state injection, save
// edits or switches. Test callers may read back the resulting character.
async function create(d,{name,special,traits=[],tags,appearance=0}){
  assert.equal(special.reduce((s,n)=>s+n,0),40)
  assert.equal(tags.length,3)
  const press=selector=>d.f.locator(selector).click()
  await d.pick('Create Custom Character')
  await d.f.locator('#cc-name').fill(name)
  for(const sign of [-1,1])for(const [i,v] of special.entries()){
    for(let j=0;j<sign*(v-5);j++){
      await press('[data-s'+(sign<0?'dec':'inc')+'="'+keys[i]+'"]')
    }
  }
  for(const trait of traits)await press('[data-ctrait="'+trait+'"]')
  for(const tag of tags)await press('[data-tag="'+tag+'"]')
  for(let j=0;j<appearance;j++)await press('[data-cclook-step="1"]')
  await press('[data-ed-verb="Done"]')
  await d.still()
  const initial=await d.ev(()=>({profile:state.profile,traits:state.traits,bag:state.bag,appearance:state.appearance}))
  assert.equal(initial.profile.name,name)
  assert.deepEqual(initial.profile.tags,tags)
  assert.deepEqual(initial.traits,traits)
  assert.deepEqual(initial.bag,{bondReceipt:1})
  assert.deepEqual(keys.map(k=>initial.profile[k]),special.map((n,i)=>
    Math.min(10,n+Number(traits.includes('gifted'))+Number(i===5&&traits.includes('smallFrame'))+2*Number(i===0&&traits.includes('bruiser')))))
  return initial
}
const hands={name:'Palm',special:[8,6,8,3,1,8,6],traits:['heavyHanded'],tags:['unarmed','repair','outdoorsman'],appearance:2}
module.exports={create,hands}
