import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {courierTake} from './buzzer.mjs'
import {aboard} from './frontier/charter/march.mjs'

export const routes=[]
const x=clerk()
function check(id,node,key=''){
  const line=x.line(id,node)
  const courier=courierTake(id,node,line.text)
  assert.equal(courier||'',key,line.text)
  assert.equal(courierTake('unrelated',node,line.text),undefined)
  assert.equal(courierTake(id,node,line.text+'?'),undefined)
  routes.push({key,route:{id,node,quote:line.text,courier},visible:line.text,choices:line.choices.map(c=>c.label)})
}
x.at('vault','letters')
check('letters-box','start')
check('letters-sender','start','collect')
assert(!aboard(x.s,'buzzer'))
assert(!x.line('letters-sender').choices.some(c=>c.next==='name'))
x.click('letters-box','Ease')
check('letters-sender','start','collect')
x.click('letters-sender','camp')
assert(aboard(x.s,'buzzer'))
check('letters-sender','name','name')
check('letters-sender','start','return')
x.at('vault','porch')
check('porch-hook','start')
x.click('porch-hook','a day')
check('porch-hook','address','letter')
check('porch-hook','start','letter')
x.click('porch-hook','forget')
assert(!aboard(x.s,'buzzer'))
check('porch-hook','start')
x.at('vault','letters')
check('letters-sender','start')
