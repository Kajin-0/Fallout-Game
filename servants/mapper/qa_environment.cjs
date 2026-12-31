// Real clicks, stock history and the actual F5 bridge. Use a clean profile.
'use strict'
const fs=require('node:fs')
require('./checks.cjs').boot(async({p,assert,engine,pass,file})=>{
  const key=k=>p.keyboard.press(k),click=id=>p.locator(id).click()
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('servants.mapper.v1.references.project.draft')).maps[0])
  const ready=()=>p.locator('#loading').waitFor({state:'hidden',timeout:75000})
  const frames=[]
  async function shot(action,detail,count=42){
    if(!process.env.ENV_PROOF)return
    const name='editor-'+frames.length+'.jpg'
    await p.screenshot({path:file(name),type:'jpeg',quality:94})
    frames.push({name,action,detail,count})
  }
  async function open(id){
    await click('[data-desk=build]')
    await click('#environment')
    await p.selectOption('#envKind',id)
  }
  await ready()
  await open('drum-stack')
  await shot('Build','Choose a verified site and the seed for a new practice yard.')
  await click('#commitForm');await p.locator('#dialog').waitFor({state:'hidden'});await ready();await click('#fit')
  const start=await read()
  assert(start.objects.length>=8)
  const b=await p.locator('#field').boundingBox()
  const g=await p.evaluate(async m=>{
    const W=await import('./world.mjs'),pts=[...m.objects,W.hex(m,...m.spawn)]
    const x=pts.map(o=>o.x),y=pts.map(o=>o.y)
    return [Math.min(...x),Math.max(...x),Math.min(...y),Math.max(...y)]
  },start)
  const [l,r,t,bottom]=g
  const z=Math.min((b.width-48)/(r-l+440),(b.height-56)/(bottom-t+540),1)
  const screen=(x,y)=>[b.x+b.width/2+(x-(l+r)/2)*z,b.y+b.height/2+(y-(t+bottom-220)/2)*z]
  await shot('Seed 24','Open the new drum stack. The yellow mark shows the entry.')
  const drag=async(o,dx,dy,individual=false)=>{
    const [x,y]=screen(o.x,o.y-30)
    if(individual)await p.keyboard.down('Control')
    await p.mouse.move(x,y);await p.mouse.down()
    const n=process.env.ENV_PROOF?24:6
    for(let i=1;i<=n;i++){
      const f=i/n
      await p.mouse.move(x+dx*z*f,y+dy*z*f)
      await shot(individual?'Ctrl + drag':'Drag','Move '+(individual?'one drum out of the row.':'the entire assembly onto its next support.'),1)
    }
    await p.mouse.up()
    if(individual)await p.keyboard.up('Control')
    await ready()
  }
  const front=m=>m.objects.reduce((a,o)=>o.y>a.y?o:a)
  await drag(front(start),126,-32)
  const group=await read()
  assert(group.objects.every((o,i)=>o.x===start.objects[i].x+126&&o.y===start.objects[i].y-32))
  await shot('Group move','The contacts move together. Every piece keeps its own ID.')
  await drag(front(group),-168,0,true)
  const single=await read()
  assert.equal(single.objects.filter((o,i)=>o.x!==group.objects[i].x).length,1)
  await shot('Individual edit','One drum moved. The stack still shares one bundle.')
  await key('Control+Shift+g')
  const split=await read()
  assert.equal(split.objects.filter(o=>!o.bundle).length,1)
  await shot('Ctrl + Shift + G','Detach the selected drum from the remaining stack.')
  await key('Control+z');assert.deepEqual(await read(),single)
  await shot('Ctrl + Z','Undo the separation. The earlier move survives.')
  await key('Control+y');assert.deepEqual(await read(),split)
  await open('grass-tongue')
  await p.fill('#envSeed','77')
  await shot('Add detail','Choose placement on this floor. The new group uses seed 77.')
  await click('#commitForm');await p.locator('#dialog').waitFor({state:'hidden'});await ready()
  await p.mouse.move(...screen(l-115,t+35))
  await shot('Preview','Check the grass against the existing stack before placement.')
  await p.mouse.click(...screen(l-115,t+35));await ready()
  const placed=await read()
  assert(placed.objects.length>split.objects.length)
  await key('Control+s');await ready()
  await shot('Ctrl + S','Save the editable objects, supports and separated member.')
  await p.reload();await ready()
  assert.deepEqual(await read(),placed)
  await click('#open')
  const fileButton=p.locator('[data-file]').filter({hasText:'trial-drum-stack'})
  await fileButton.scrollIntoViewIfNeeded()
  await shot('Open','Choose the saved practice project from Local saves.')
  await fileButton.click();await ready()
  assert.deepEqual(await read(),placed)
  await shot('Reopen','Reload the saved yard and compare all IDs, coordinates and floor tiles.')
  await key('F5')
  const f=await engine()
  const live=await f.evaluate(()=>{
    const s=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene
    return {parts:s.map.objects.map(o=>[o.id,o.proto,o.x,o.y]),start:!!s.start,sfx:Object.keys(window.LAST_DRAW_BAKED_SFX||{}).length}
  })
  assert(live.start&&live.sfx>0)
  assert.deepEqual(live.parts,placed.objects.map(o=>[o.id,o.proto,o.x,o.y]))
  await shot('F5','Enter the same yard with the playable camera and collision graph.',72)
  if(process.env.ENV_PROOF)fs.writeFileSync(file('actions.json'),JSON.stringify(frames))
  pass('Environment group and part moves, split, undo, redo, second placement, saved reload and F5 with SFX',live.parts.length)
},'?references=1')
