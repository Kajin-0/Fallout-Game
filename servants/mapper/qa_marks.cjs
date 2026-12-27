'use strict'
// Same full pack. Right click into command mode. Inspect at and below
// the reading, keeping the books, originals, quantities and time intact.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx,n=north(ctx),d=await n.desk()
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  const ids=await d.ev(()=>{
    const ids=Object.keys(TradeMarks.marks)
    for(const k of ids)state.bag[k]=1
    openInventory()
    return ids
  })
  assert.equal(ids.length,25)
  const row=id=>d.f.locator('.inv-pack [data-loot="'+id+'"]')
  await row(ids.at(-1)).click({button:'right'})
  const observations=[]
  for(const id of ids){
    const src=row(id)
    await src.scrollIntoViewIfNeeded()
    const checks=await src.evaluate((el,id)=>{
      const [key,floor,reading]=TradeMarks.marks[id]
      const samples=[]
      const inv=document.querySelector('.inv-display')
      const audit=()=>JSON.stringify([state.clockMin,state.bag,state.xpEarned,state.story])
      const before=audit()
      for(const level of [floor-1,floor]){
        state.profile.skills={...state.profile.skills,[key]:level}
        el.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}))
        const desc=inv.querySelector('.description'), box=inv.getBoundingClientRect()
        const h=inv.querySelector('h3'), gap=box.bottom-desc.getBoundingClientRect().bottom
        samples.push({id,key,level,actual:skillVal16(key),body:desc.textContent,
          expected:level<floor?goods[id].description:reading,kept:audit()===before,
          gap:Math.floor(gap),wide:h.scrollWidth-h.clientWidth})
      }
      return samples
    },id)
    for(const c of checks){
      assert.equal(c.actual,c.level,id)
      assert.equal(c.body,c.expected,id)
      assert(c.kept,id)
      assert.equal(c.wide,0,id+' title')
      assert(c.gap>=0,id+' clipped '+c.gap)
      observations.push(c)
    }
    if(['bondReceipt','enclaveFragment','patronCharter','reddingWaybill'].includes(id)){
      await d.frames()
      await n.show('pack-'+id)
    }
  }
  require('node:fs').writeFileSync(ctx.file('items.json'),JSON.stringify(observations,null,2))
  await d.f.locator('.inv-done').click()
  pass('Same object before and after recognition',{readings:observations.length,wide:observations.filter(c=>c.wide>0).length})
},entry)
