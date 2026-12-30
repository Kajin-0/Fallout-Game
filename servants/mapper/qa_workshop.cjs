'use strict'
// The disposable Farm 24 drill uses 30 simulation samples per second.
// Keep the player camera still until each walk and lid cycle finishes.
const {boot}=require('./checks.cjs')
boot(async({p,engine,assert,pass})=>{
 const click=s=>p.locator(s).click(),key=k=>p.keyboard.press(k)
 const ready=()=>p.locator('#loading').waitFor({state:'hidden',timeout:60000})
 const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('servants.mapper.v1.draft')))
  await ready()
  await click('#new')
  await ready()
  await click('#fit')
  const {width,height}=await read(),b=await p.locator('#field').boundingBox()
  const z=Math.min((b.width-40)/width,(b.height-70)/height)
  const at=(x,y)=>[b.x+b.width/2+(x-width/2)*z,b.y+b.height/2+(y-height/2)*z]
  await p.keyboard.press('s')
  await p.mouse.click(...at(784,830))
  await p.keyboard.press('v')
  await ready()
  await click('[data-desk=build]')
  await click('#generateBuilding')
  await p.selectOption('#outline','ell')
  await p.selectOption('#rooms','2')
  await p.fill('#seed','21')
  await click('#reroll')
  assert.equal(await p.locator('#variants button').count(),3)
  await click('#variants button:nth-child(2)')
  assert.match(await p.locator('#planNote').textContent(),/Seed 25/)
  await click('#variants button:first-child')
  assert.match(await p.locator('#planNote').textContent(),/Seed 24/)
  await click('#commitForm')
  await p.locator('#command').waitFor()
  await p.mouse.click(...at(494,452))
  await ready()
  await p.keyboard.press('v')

 await key('Control+s')
 const doc=await read()
 await p.reload()
 await ready()
 assert.deepEqual(await read(),doc)
 await key('F5');const f=await engine(),ev=(fn,param)=>f.evaluate(fn,param)
 await ev(async()=>{
  const raf=requestAnimationFrame.bind(window)
  await new Promise(ok=>{window.requestAnimationFrame=cb=>cb===frame?(ok(),-12):raf(cb)})
  const t=previous;let n=0
  Object.defineProperty(performance,'now',{value:()=>t+n*1000/30})
  window.editorTick=()=>{frame(t+(++n)*1000/30);return [n,player.x,player.y,sceneScale,offsetX,offsetY]}
 })


 const hold=n=>ev(count=>{for(let i=0;i<count;i++)editorTick()},n)
 await hold(14)
 const parent=await p.locator('iframe').boundingBox()
 const door=doc.objects.find(o=>o.label==='Street door')
 const step=async(target,n)=>{
  const [X,Y]=await ev(q=>{
    let [x,y]=Array.isArray(q)?q:[0,0]
    if(typeof q==='string'){
      const el=document.querySelector('[data-zone-prop="part-'+q+'"]')
      if(!el)throw Error('no item '+q)
      x=parseFloat(el.style.left);y=parseFloat(el.style.top)
    }
    return [offsetX+sceneScale*x,offsetY+sceneScale*y]
  },target)
  await p.mouse.move(X+parent.x,Y+parent.y);await hold(3)
  await p.mouse.click(X+parent.x,Y+parent.y);await p.mouse.move(719,888)
  await hold(n)
 }

 await step(door.id,89)
 await step([870,641],58)
 await step(doc.objects.find(o=>o.label==='Inner door').id,65)
 await step([828,487],62)
 const box=()=>step('arch-farm-store',85)
 await box()
 const select=async selector=>{await f.locator(selector).first().click({timeout:3000});await hold(10)}
 const done=async()=>{await select('.loot22 .done');await p.mouse.move(715,865);await hold(18)}
 const cash=()=>ev(()=>[state.caps,Object.values(state.workshopStock||{})[0]?.caps])
 assert.deepEqual(await cash(),[15,0])
 await select('.loot22 [data-side="0"][data-loot=caps]')
 await select('.amount button:last-child')
 assert.deepEqual(await cash(),[15,0])
 await select('.loot22 [data-side="0"][data-loot=caps]')
 await select('.amount button:nth-of-type(2)');await hold(21)
 assert.deepEqual(await cash(),[14,1])
 await done()
 await key('F6');await hold(28)
 await box()
 await select('.loot22 [data-side="1"][data-loot=caps]');await hold(20)
 assert.deepEqual(await cash(),[15,0]);if(await ev(()=>modal.open))await done()
 await key('Shift+F7');await hold(46)
 assert.deepEqual(await cash(),[14,1])
 await box()
 await select('.loot22 .take');await hold(25)
 assert.deepEqual(await cash(),[15,0]);if(await ev(()=>modal.open))await done()
 await box();assert.deepEqual(await cash(),[15,0]);if(await ev(()=>modal.open))await done()
 pass('Workshop empty, cancel, split, close, reopen, quickload, take all')
})
