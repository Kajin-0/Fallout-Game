// Independent browser preview vs committed document. All input to Mapper
// itself goes through its normal controls and the live viewport transform.
'use strict'
const fs=require('node:fs')
const cases=
{
 "road":[
  ["terrain",[[37,56],[35,57],[33,57]],{"size":3,"seed":73}],
  ["fill",[[26,47],[31,48],[31,53],[28,56],[25,51]],{"material":"mixed","seed":45}],
  ["path",[[35,55],[34,58],[37,59],[39,61]],{"size":2,"seed":105}],
  ["transition",[[29,54],[30,57],[31,60]],{"size":3,"seed":82}],
  ["cluster",[[31,55],[32,56],[34,56]],{"size":4,"density":44,"seed":85}],
  ["region",[[28,52],[33,52],[33,56],[28,56]],{"action":"lock"}],
  ["region",[[28,52],[33,52],[33,56],[28,56]],{"action":"unlock"}],
  ["region",[[26,51],[35,51],[35,58],[26,58]],{"action":"clear"}],
  ["region",[[26,51],[35,51],[35,58],[26,58]],{"action":"regenerate","seed":263}]
 ],
 "wood":[
  ["cluster",[[48,55],[49,56],[50,57]],{"size":5,"density":38,"seed":63,"group":"brush-island"}],
  ["region",[[40,42],[53,42],[53,54],[40,54]],{"action":"regenerate","seed":917}]
 ],
 "yard":[
  ["fill",[[36,47],[45,47],[46,53],[38,53]],{"material":"rough","seed":911}],
  ["cluster",[[41,50],[45,51]],{"size":4,"density":30,"seed":39,"group":"tyre-patch"}]
 ]
}
require('./checks.cjs').boot(async({p,assert,engine,pass,file})=>{
  p.setDefaultTimeout(45000)
  const proof=process.env.ENV_PROOF
  const ready=()=>p.locator('#loading').waitFor({state:'hidden',timeout:75000})
  const key=k=>p.keyboard.press(k),click=id=>p.locator('#'+id).click()
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('servants.mapper.v1.references.project.draft')))
  const current=async()=>JSON.stringify((await read()).maps[0])
  const matches=async(expected,label)=>assert.equal(await current()===expected,true,label)
  const tick=()=>p.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>res()))))
  const build=()=>p.click('[data-desk=build]')
  const wait=async()=>{
    await p.waitForFunction(()=>{
      const msg=document.getElementById('envResult').textContent
      return !msg.startsWith('Checking')&&!msg.endsWith('points')
    })
    assert(!await p.isDisabled('#envApply'),await p.innerText('#envResult'))
  }
  const shots=[]
  async function shot(name){
    if(!proof)return
    await tick()
    await p.screenshot({path:file(name+'.jpg'),type:'jpeg',quality:94})
    shots.push(name)
  }
  async function commit(){
    await click('commitForm')
    await p.waitForFunction(()=>!document.getElementById('dialog').open||!document.getElementById('formError')?.hidden)
    if(await p.locator('#formError').isVisible())throw Error(await p.locator('#formError').innerText())
    await ready()
  }
  async function tool(name){
    await p.click('[data-env='+name+']')
    await p.waitForSelector('#envApply')
  }
  async function pos(uv,corner=false){
    return p.evaluate(async({uv,corner})=>{
      const W=await import('./world.mjs')
      const canvas=document.querySelector('#field'),r=canvas.getBoundingClientRect()
      const t=canvas.getContext('2d').getTransform(),point=W.project({origin:[327,3589],survey:{}},...uv.map(v=>corner?v:v+.5))
      const x=t.a*point.x+t.e,y=t.a*point.y+t.f
      return {xy:[x+r.x,y+r.y],z:t.a,dx:r.width/2-x,dy:r.height/2-y,center:[r.x+r.width/2,r.y+r.height/2],
        visible:x>0&&x<r.width&&y>0&&y<r.height}
    },{uv,corner})
  }
  async function frame(uv,zoom){
    await tick()
    let a=await pos(uv)
    for(let i=0;i<8&&Math.abs(Math.log(a.z/zoom))>.01;i++){
      await p.mouse.move(...a.center)
      await p.mouse.wheel(0,Math.log(a.z/zoom)/.0018)
      await tick()
      a=await pos(uv)
    }
    for(let i=0;i<12&&Math.hypot(a.dx,a.dy)>2;i++){
      const [x,y]=a.center,f=Math.min(1,310/Math.hypot(a.dx,a.dy))
      await p.mouse.move(x,y)
      await p.mouse.down({button:'middle'})
      await p.mouse.move(x+a.dx*f,y+a.dy*f,{steps:4})
      await p.mouse.up({button:'middle'})
      await tick()
      a=await pos(uv)
    }
    assert(Math.abs(a.z-zoom)<.01&&Math.hypot(a.dx,a.dy)<3,'pan and zoom')
  }
  async function point(uv,corner=false,drag=false){
    const {xy,visible}=await pos(uv,corner)
    assert(visible,'outside viewport '+uv)
    await p.mouse.move(...xy)
    if(!drag){await p.mouse.down();await p.mouse.up()}
  }
  async function reference(id,uv){
    const a=await pos(uv)
    await key('o')
    await p.waitForFunction(()=>document.getElementById('envResult').textContent.includes('read only'))
    assert(await p.isDisabled('#envApply'))
    await shot(id+'-source')
    await point(uv)
    await key('o')
    await tick()
    assert.deepEqual(await pos(uv),a)
  }
  async function calculate(recipe){
    return p.evaluate(async cfg=>{
      const {preview}=await import('./environment/brushes.mjs')
      const {compiler,sources}=await import('./environment/compose.mjs')
      const {loadKit}=await import('./render.mjs')
      const {sourceLevel}=await import('./survey/load.mjs')
      if(!window.brushFixture){
        const {reg}=await loadKit({lazy:true,survey:true})
        const levels=await Promise.all(sources.map(async source=>[source,await sourceLevel({source,level:0})]))
        window.brushFixture={reg,make:compiler(reg,Object.fromEntries(levels))}
      }
      const {reg,make}=window.brushFixture
      const input=JSON.parse(localStorage.getItem('servants.mapper.v1.references.project.draft')).maps[0]
      const r=preview(input,reg,make,cfg)
      return {map:JSON.stringify(r.map),stats:r.stats,ok:r.ok}
    },recipe)
  }
  await ready()
  for(const [id,operations] of Object.entries(cases)){
    const center={road:[34,54],wood:[47,51],yard:[42,47]}[id]
    await build();await click('composeLand')
    await p.selectOption('#landTarget','new')
    await p.selectOption('#landKind',id)
    await commit();await build()
    await click('composeLand');await click('landPreview');await p.waitForSelector('#landGraph');await commit()
    await build();await click('fit')
    await frame(center,.28)
    await shot(id+'-before')
    const bare=await current()
    if(id==='road'){
      await tool('terrain')
      await p.fill('#envSize','1')
      await point([41,54])
      await p.waitForFunction(()=>document.getElementById('envResult').textContent.startsWith('No change'))
      assert(await p.isDisabled('#envApply'))
      await shot('invalid')
      await key('Enter')
      await matches(bare,'invalid terrain')
      await p.fill('#envSize','3')
      await p.fill('#envSeed','358')
      await point([34,57]);await wait()
      await key('Escape');await matches(bare,'cancel')
      await tool('fill')
      await point([33,56],true);await point([34,54],true)
      await key('Backspace');assert(await p.isDisabled('#envApply'))
      await click('envCancel')
      await matches(bare,'partial polygon')
    }
    await tool('terrain')
    await reference(id,center)
    await key('Escape')
    const records=[]
    for(const [i,[name,points,options]] of operations.entries()){
      const tag=id+'-'+(options.action||name)
      const before=await current()
      const reuse=options.action==='unlock'
      if(!reuse)await tool(name)
      if(id==='road'&&i===3)await frame([33,55],.32)
      for(const [k,v] of Object.entries(options)){
        const el='#env'+({material:'Soil',size:'Size',seed:'Seed',density:'Density',action:'Action',group:'Group'})[k]
        if(typeof v==='number')await p.fill(el,String(v))
        else await p.selectOption(el,v)
      }
      const free=name==='cluster'||name==='terrain'
      const corner=name==='region'||name==='fill'
      const t=Date.now()
      if(!reuse){
        for(const [j,pt] of points.entries()){
          await point(pt,corner,free)
          if(free&&!j)await p.mouse.down()
          if(j===1&&id==='road')await shot(tag+'-drawing')
        }
        if(free)await p.mouse.up()
      }
      await wait()
      const elapsed=Date.now()-t
      await shot(tag+'-preview')
      await matches(before,'gesture changed draft')
      const expected=await calculate({tool:name,points,...options})
      assert(expected.ok,tag)
      if(name==='cluster'){
        await key('d');await shot(id+'-density');await key('d')
      }
      if(i%2)await click('envApply')
      else await key('Enter')
      await ready()
      await matches(expected.map,'preview mismatch '+tag)
      records.push({tag,elapsed,...expected.stats})
      await shot(tag+'-applied')
      if(i===0||options.action==='clear'){
        await key('Control+z');await matches(before,'undo')
        await shot(tag+'-undo')
        await key('Control+y');await matches(expected.map,'redo')
        if(options.action==='clear')await key('Control+z')
      }
      if(options.action!=='lock')await key('Escape')
      console.log('PASS',tag,elapsed)
    }
    await frame(center,.28)
    await shot(id+'-after')
    const final=await current()
    await key('Control+s');await ready()
    await p.reload();await ready()
    await matches(final,'reload')
    await click('open')
    const saved=p.locator('[data-file]').filter({hasText:'layout-'+id})
    await saved.scrollIntoViewIfNeeded()
    await shot(id+'-saved')
    await saved.click();await ready()
    await matches(final,'open')
    const root=await read()
    if(proof)fs.writeFileSync(file(id+'-24.json'),JSON.stringify({root,records}))
    await key('F5')
    const f=await engine()
    const live=await f.evaluate(async()=>{
      const s=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene
      const before=[player.x,player.y]
      navigate(s.byHex.get(String(s.map.landscapeInput.routes[0][1])))
      const times=[]
      for(let i=0;i<=60;i++)times.push(await new Promise(requestAnimationFrame))
      return {parts:s.map.objects.map(o=>[o.id,o.proto,o.x,o.y]),moved:before[0]!==player.x||before[1]!==player.y,
        scale:sceneScale,sfx:Object.keys(LAST_DRAW_BAKED_SFX).length,fps:60000/(times.at(-1)-times[0])}
    })
    assert(live.moved&&live.sfx)
    assert.deepEqual(live.parts,root.maps[0].objects.map(o=>[o.id,o.proto,o.x,o.y]))
    await shot(id+'-live')
    await key('F5');await p.locator('#session').waitFor({state:'hidden'})
    await matches(final,'F5 return')
    pass(id+' saved, reopened, F5 and return',{...live,parts:live.parts.length})
  }
  if(proof)fs.writeFileSync(file('shots.json'),JSON.stringify(shots))
},'?references=1')
