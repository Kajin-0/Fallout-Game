import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {verifyCourse} from './frontier/charter/proof.mjs'
import {introduction} from './frontier/charter/water.mjs'
const file=x=>({road:x.r,state:x.s,field:{visit:x.v}})
function decision(x,id,key,value){
  const choice=x.line(id).choices.find(c=>c.apply?.set?.[key]===value)
  assert(choice,'Field response unavailable · '+key)
  return x.click(id,choice.label)
}
const reader=x=>x.line('cisterns-fare')
function silence(x){
  assert(!introduction(x))
  assert.doesNotMatch(JSON.stringify(reader(x)),/Latch|bh-met|latch-road/)
}
function water(mode){
  const x=clerk(),{r,v,f,s,api,at,click}=x
  at('hills','bh-gate')
  assert(!f['work-hills']&&!f['bh-met'])
  silence(x)
  at('hills','hills')
  click('hills-water','three days')
  silence(x)
  if(mode==='caps'){
    assert(!x.line('hook-wire').choices.some(o=>o.apply))
    click('cubby-draft','vent')
    decision(x,'hook-wire','bh-win','both')
  }
  if(mode==='bed'){
    assert(!x.line('jumper').choices.some(o=>o.apply))
    click('hills-front-samples','lift')
    click('cubby-bed','counter')
    decision(x,'jumper','bh-win','counter')
  }
  if(mode==='guns'){
    click('gunpit-box','Signal')
    v.deaths.jumper=true
    assert(!x.line('gunpit-safe').choices.some(o=>o.label.includes('flag')))
    v.deaths.pistoleer=true
    click('gunpit-safe','flag')
  }
  assert(x.t.broken_hills_siege_broken)
  silence(x)
  at('hills','cisterns')
  return x
}
for(const path of ['bed','guns','caps']){
  for(const fate of ['east','split','death','crew','offer','left']){
    const x=water(path)
    x.click('cisterns-rail',fate==='east'?'both':'half')
    assert.equal(!!x.t.winter_camp_lost,fate!=='east')
    silence(x)
    if(fate==='death')x.d['dry-shift']=true
    if(fate==='crew')x.e.trafficker=true
    if(!['east','split','death'].includes(fate))x.click('cisterns-open','double')
    if(!['offer','left'].includes(fate))silence(x)
    else{
      assert(introduction(x))
      x.click('cisterns-fare','Marcus','Make room')
      assert(x.t.latch_joined&&x.t.pack_crate_lost)
      assert(!reader(x).choices.some(c=>c.next==='berth'))
      if(fate==='left'){
        x.e.trafficker=true
        x.at('hills','rest')
        silence(x)
        assert.equal(x.f['left-latch'],'sale')
      }else{
        x.click('rest-frame','post','listen')
        assert.equal(x.t.latch_response,'heard')
        for(const prop of ['bh-met','bh-split','bh-clear','bh-relieved','bh-delivered','latch-road']){
          const victim=structuredClone(file(x));delete victim.field.visit.flags[prop]
          assert.throws(()=>verifyCourse(victim))
        }
      }
    }
    verifyCourse(file(x))
  }
}
console.log('PASS 3 slope resolutions × 6 water/bearer states. No scout name or hire at arrival. No rationing exemption after a sale.')
