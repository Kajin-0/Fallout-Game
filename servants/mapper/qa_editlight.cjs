'use strict'
// Edit a switch on a live encounter. Reopen the manual save and play the
// same orders twice. A wider lamp must actually expose more reachable ground.
const {boot}=require('./checks.cjs'),{controls}=require('./field_driver.cjs')
boot(async({p,engine,assert,pass,snap})=>{
  const click=q=>p.locator(q).first().click()
  const key=k=>p.keyboard.press(k)
  const load=()=>p.locator('#loading').waitFor({state:'hidden'})
  await load()
  await click('[data-desk=project]')
  await click('[data-map=barn]');await load()
  const session=async(tag)=>{
    await key('F5')
    await p.locator('#session').waitFor({state:'visible'})
    const io=await controls(p,engine,snap)
    await io.idle()
    assert.equal((await io.read()).id,'barn')
    await io.use('part-slate')
    for(const choice of ['Ask the families','Move the children','Hold the Highway','Ring the night','Leave the line'])await io.pick(choice)
    await io.idle()
    await io.press('Home');await io.frames(8)
    await snap(tag)
    const stats=await io.f.evaluate(async()=>{
      const m=mapperSession.zone.mapper
      const {illuminate}=await import('./mapper/lighting.mjs')
      const {diamond,unproject,ROOF}=await import('./mapper/world.mjs')
      const {scene}=m
      const canvas=document.createElement('canvas')
      canvas.width=scene.map.width;canvas.height=scene.map.height
      const g=canvas.getContext('2d',{willReadFrequently:true})
      const points=[]
      for(const e of scene.roofs.filter(e=>e.group==='house')){
        const [a,b,,d]=diamond(scene.map,...unproject(scene.map,e.o),ROOF)
        for(const u of [.16,.33,.5,.67,.84])for(const v of [.2,.4,.6,.8]){
          points.push([a.x+(b.x-a.x)*u+(d.x-a.x)*v,a.y+(b.y-a.y)*u+(d.y-a.y)*v])
        }
      }
      const delta=(open,truck=mapperSession.visit.flags['m-truck'])=>{
        const read=on=>{
          g.clearRect(0,0,canvas.width,canvas.height)
          illuminate(g,scene,new Map([['house',open]]),state.clockMin,{'m-beam':on,'m-truck':truck})
          return points.map(([x,y])=>g.getImageData(x,y,1,1).data[3])
        }
        const dark=read(false),lit=read(true)
        return dark.filter((v,i)=>Math.abs(v-lit[i])>4).length
      }
      const roof={count:points.length,closed:delta(0),open:delta(1),missing:delta(1,false)}
      return {roof,lamp:m.scene.ids.get('bulb').o.lamp,lit:m.scene.cells.filter(c=>m.nightCover(c)===0).length,
        dark:m.scene.cells.filter(c=>m.nightCover(c)===12).length,
        enemy:mapperSession.visit.flags['m-beam'],minute:state.clockMin}
    })
    assert(stats.enemy&&stats.dark>0&&stats.lit>0)
    await key('F5')
    await p.locator('#session').waitFor({state:'hidden'})
    await load()
    return stats
  }
  const before=await session('before')
  assert.deepEqual(before.lamp.beam,[152,26])
  await p.locator('#findPiece').fill('bulb')
  await click('[data-find=bulb]')
  await click('#lampSettings')
  await p.locator('#arcL').fill('52')
  await p.locator('#hueL').selectOption('red')
  await click('#commitForm');await load()
  await click('#save')
  await p.waitForFunction(()=>document.getElementById('status').textContent==='Saved locally')
  await click('#open')
  await click('#dry-wells')
  await p.waitForFunction(()=>document.getElementById('mapTitle').textContent==='South Yard')
  await click('#open')
  await p.locator('[data-file]').filter({hasText:'Northern Frontier'}).click()
  await p.waitForFunction(()=>document.getElementById('mapTitle').textContent.includes('barn'))
  await load()
  const after=await session('after')
  assert.deepEqual(after.lamp,{...before.lamp,beam:[152,52],color:'red'})
  assert.equal(before.lit+before.dark,after.lit+after.dark)
  assert.equal(before.minute,after.minute)
  assert(after.lit>before.lit)
  console.log('House lighting samples',before.roof,after.roof)
  assert.equal(after.roof.closed,0)
  assert(after.roof.open>0)
  assert.equal(after.roof.missing,0,'A hidden truck must emit no light')
  assert(!(await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('servants.frontier.')))))
  pass('Source save, close, reopen. Same watch and clock, changed lamp and more exposed ground, no player save.',{before,after})
},'?edit=frontier')
