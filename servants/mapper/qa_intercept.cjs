'use strict'
// The workers leave their bunks for the camp. Intercept one on a live
// stride with a pointer, then let the rest of that same walk finish.
const {boot}=require('./checks.cjs')
const {entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {assert,p,pass,snap}=ctx,{site}=await studio(ctx)
  const io=await site('harp','gecko')
  await io.inside('harp')
  await io.use('g-darius')
  await io.pick('get a chair')
  await io.pick('Sign.')
  await io.pick('Leave')
  await io.idle()
  const box=await p.locator('iframe').boundingBox()
  await io.f.evaluate(()=>{
    const t=getNpcCombatant('g-tod')
    panBy26((t.x+280)*sceneScale+offsetX-field.clientWidth/2,(t.y-30)*sceneScale+offsetY-field.clientHeight/2)
    field.addEventListener('click',e=>{
      window.hitWorker=[e.target.dataset.zoneProp,getNpcCombatant('g-tod').movingPose]
    },{capture:true,once:true})
  })
  const pos=await io.wait(()=>{
    const t=getNpcCombatant('g-tod')
    if(!t.movingPose||t.movingPose>3)return
    const el=document.querySelector('[data-zone-prop="g-tod"]'),r=el?.getBoundingClientRect()
    if(!r?.width)return
    const x=r.x+r.width/2,y=r.y+r.height/2
    if(x>62&&x<field.clientWidth-62&&y>65&&y<field.clientHeight-62&&document.elementFromPoint(x,y)===el)
      return {x,y}
  })
  const {x,y}=await pos.jsonValue()
  await p.mouse.click(x+box.x,y+box.y)
  const hit=await io.f.evaluate(()=>window.hitWorker)
  console.log('Pointer at stride',hit)
  assert.equal(hit[0],'g-tod')
  assert(hit[1]>=1&&hit[1]<=8)
  await io.wait(()=>modal.open)
  const seen=await io.f.evaluate(()=>({text:modal.textContent,d:localRange(player,getNpcCombatant('g-tod'))}))
  assert.match(seen.text,/fence sings/)
  assert(seen.d<=1.7)
  await snap('stop')
  await io.pick('Leave')
  await io.idle()
  await io.wait(()=>{
    const t=getNpcCombatant('g-tod')
    const [x,y]=mapperSession.map.actors.find(a=>a.id==='g-tod').shifts[0].cell
    return !t.movingPose&&t.cell.col===x&&t.cell.row===y
  },null,48000)
  pass('Moving conversation reached the reserved step and the resident resumed his route',seen.d)
},entry)
