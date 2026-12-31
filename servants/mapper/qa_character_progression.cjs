'use strict'
// Use a throwaway campaign. Grant only the XP and books needed to exercise
// the normal character picker, training transaction and quicksave.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const {create}=require('./intake_driver.cjs')

boot(async ctx=>{
  const {assert,pass,p}=ctx,n=north(ctx)
  let d=await n.desk()
  const click=selector=>d.f.locator(selector).click()
  await create(d,{name:'Trial',special:[6,6,6,5,6,6,5],tags:['science','repair','speech']})
  await d.ev(()=>{awardXP21(15000);character()})
  await click('[data-entry="smallGuns"]')
  await click('[data-change="1"]')
  await click('[data-verb="Perks"]')
  assert(await d.f.locator('[data-pk="actionBoy"]').isDisabled())
  await click('[data-pk="educated"]')
  await d.pick('Done')
  await click('[data-entry="smallGuns"]')
  assert(await d.f.locator('[data-change="-1"]').isEnabled())
  await click('[data-change="-1"]')
  await click('[data-change="1"]')
  await click('[data-verb="Done"]')
  await d.still()
  const first=await d.ev(()=>[state.profile.level,state.profile.skillPoints,skillVal16('smallGuns'),availablePerks2274()])
  assert.deepEqual(first,[6,86,30,0])
  pass('Educated, skill draft, undo and Done',first)
  await d.ev(()=>{awardXP21(51000);character()})
  await click('[data-verb="Perks"]')
  await click('[data-pk="tagPerk"]')
  await d.pick('Small Guns')
  await d.pick('Done')
  await click('[data-verb="Done"]')
  await d.still()
  const book=await d.ev(()=>{
    state.bag.bookScience=1
    const clock=state.clockMin
    useItem('bookScience')
    return [state.clockMin-clock,skillVal16('science'),state.bag.bookScience||0,state.xpEarned]
  })
  assert.deepEqual(book,[300,54,0,0])
  pass('Tagged book, five hours, one copy, no XP',book)
  await n.quick()
  await p.reload()
  d=await n.desk()
  await d.still()
  const loaded=await d.ev(()=>[state.profile.level,state.profile.skillPoints,
    state.profile.tags[3],skillVal16('smallGuns'),skillVal16('science'),availablePerks2274(),state.perks])
  assert.deepEqual(loaded,[12,99,'smallGuns',31,54,0,['educated','tagPerk']])
  pass('Perks, fourth tag, point cap and training survive reload',loaded)
},entry)
