'use strict'
// Encounter fixtures that intend to enter a specific map must handle both
// live arrival paths. Wait for the actual field before making assertions.
const assert=require('node:assert/strict')
module.exports=async function enterRoad(p){
  await p.waitForFunction(()=>document.querySelector('#enterStop')||
    !document.querySelector('#road').open,null,{timeout:65000})
  const choice=await p.locator('#enterStop').isVisible()
  if(choice)await p.locator('#enterStop').click()
  await p.waitForFunction(()=>!document.querySelector('#road').open,null,{timeout:65000})
  const ticket=await p.evaluate(()=>window.frontierTrial?.active.road.trip?.calls.find(c=>c.state==='at'))
  if(ticket)assert.equal(choice,ticket.bypass)
  return ticket
}
