import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {latchTake} from './latch.mjs'
import {aboard} from './frontier/charter/march.mjs'

export const routes=[]
const x=clerk()
function check(id,node,key=''){
  const line=x.line(id,node)
  const latch=latchTake(id,node,line.text)
  assert.equal(latch||'',key,line.text)
  assert.equal(latchTake('unrelated',node,line.text),undefined)
  assert.equal(latchTake(id,node,line.text+'?'),undefined)
  routes.push({key,route:{id,node,quote:line.text,latch},visible:line.text,choices:line.choices.map(c=>c.label)})
}
const pipe='cisterns-fare'
x.at('hills','bh-gate')
check(pipe,'start')
x.at('hills','hills')
x.click('hills-water','three days')
x.click('hills-front-samples','lift')
x.click('cubby-bed','counter')
x.click('jumper',x.line('jumper').choices.find(c=>c.apply?.set?.['bh-win']==='counter').label)
x.at('hills','cisterns')
check(pipe,'start')
x.click('cisterns-rail','half')
check(pipe,'start')
check('cisterns-open','start')
x.click('cisterns-open','double')
x.e.trafficker=true
check(pipe,'start')
delete x.e.trafficker
check(pipe,'start','riddle')
x.click(pipe,'Marcus')
check(pipe,'berth','berth')
x.click(pipe,'Marcus','Make room')
assert(aboard(x.s,'latch'))
check('dry-shift','start','road')
x.at('hills','rest')
check('cup-man','start')
x.click('rest-frame','post')
check('rest-frame','song','unity')
check('cup-man','start','unity')
x.click('rest-gear','listen')
assert.equal(x.t.latch_response,'heard')
check('cup-man','start')
