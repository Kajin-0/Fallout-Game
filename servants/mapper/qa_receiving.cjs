'use strict'
// Run on a private city installation with the reviewed print index.
// Observe the Canvas source chain from atlas page to crop to actual draw.
// Loading the right atlas or checking the catalog alone misses the last step.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')

boot(async({p,url,snap,pass,assert})=>{
  await p.addInitScript(()=>{
    const pages=new WeakMap(),cuts=top.wardCuts??=new WeakMap()
    const proto=CanvasRenderingContext2D.prototype
    const original=proto.drawImage
    top.drawnCuts??=new Set()
    proto.drawImage=function(source,...args){
      if(source instanceof HTMLImageElement&&source.src.includes('/survey/banks/'))
        pages.set(this.canvas,source.src.split('/').pop())
      if(pages.has(source)&&args.length===8)
        cuts.set(this.canvas,[pages.get(source),...args.slice(0,4)].join())
      if(cuts.has(source))top.drawnCuts.add(cuts.get(source))
      return original.call(this,source,...args)
    }
  })
  await p.goto(new URL('frontier.html?m01=1',url).href)
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  async function paint(){
    const report=await d.ev(async()=>{
      const {vaultPrints}=await (await fetch('/mapper/kit/survey/index.json')).json()
      const m=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene.map
      const used=new Set([...Object.values(m.terrain),...m.objects.map(o=>o.proto)])
      const ids=Array.from(used).filter(id=>vaultPrints?.[id]?.sheet)
      return {district:m.district,ids,missed:ids.filter(id=>{
        const {sheet,pixels}=vaultPrints[id]
        return !top.drawnCuts.has([...sheet,...pixels].join())
      })}
    })
    assert(report.ids.length>1)
    assert.deepEqual(report.missed,[])
    pass('Registered native ward draws',report)
  }
  const room=name=>d.ev(name=>{
    const m=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper
    return [m.roomAt(player)===name,m.reveal.get(name)||0,player.x,player.y]
  },name)
  async function walk(x,y){
    await d.click([x,y])
    await d.frames(5)
    await d.still()
    await d.frames(18)
  }
  async function toggle(id,open){
    await d.visit('part-'+id)
    await d.frames(5)
    await d.still()
    assert.deepEqual(await d.ev(id=>[
      state.story.cityDoors?.[ACTIVE_ZONE_ID+'/'+id],
      SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.scene.ids.get(id).o.door.open
    ],id),[open,open])
  }
  await walk(1335,704)
  await walk(1881,736)
  await toggle('records-door',false)
  await toggle('records-door',true)
  await walk(1797,480)
  const before=await room('records')
  assert(before[0]&&before[1]>.95)
  await snap('intake-records')
  await paint()
  await d.key('F6')
  await p.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith('.quick')&&
    JSON.parse(localStorage[k])?.city?.zoneId==='processingGate'))
  await d.key('F7')
  await p.locator('[data-load=quick]').click()
  await p.locator('#starting').waitFor({state:'hidden',timeout:55000})
  d=await district(p)
  await d.still()
  await d.frames(22)
  assert.deepEqual(await room('records'),before)
  await walk(1797,672)
  assert.equal((await room('records'))[1],0)
  pass('Working intake door, indoor save and restore, and separate roof recovery',before)
  // Lindner can be on patrol at the old pointer position after reloading.
  await walk(1335,704)
  await walk(915,640)
  await d.cross(195,745,'stacksTenements')
  await d.key('Home')
  await d.frames(6)
  await toggle('twelve-porch',false)
  await toggle('twelve-porch',true)
  await walk(1923,447)
  assert((await room('twelve'))[0])
  await snap('bunkhouse')
  await walk(1965,671)
  await walk(1671,1279)
  await walk(1419,1087)
  assert((await room('eleven'))[0])
  await paint()
  await snap('lodging')
  pass('Separate residential thresholds and rooms')
  // Optional genuine quick saves from earlier ward editions. The two
  // formerly open floor positions and the closed bunk door are useful
  // complements to the pure relocation tests.
  for(const source of (process.env.GATE_WARD_IMPORT||'').split(require('node:path').delimiter).filter(Boolean)){
    const original=JSON.parse(require('node:fs').readFileSync(source,'utf8'))
    const {zoneId,player:old}=original.city
    assert(['processingGate','stacksTenements'].includes(zoneId))
    await d.key('F7')
    await p.locator('#saves').waitFor()
    await p.locator('#source').setInputFiles(source)
    await p.locator('#saves').waitFor({state:'hidden',timeout:22000})
    d=await district(p)
    await d.still()
    const result=await d.ev(old=>{
      const m=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper
      const available=m.cells.some(c=>c.x===old.x&&c.y===old.y)
      return {district:ACTIVE_ZONE_ID,name:state.profile.name,bag:state.bag,
        rescued:state.story.tomaSaved,doors:state.story.cityDoors||{},
        xy:[player.x,player.y],available,clear:m.cells.includes(player.cell)&&
          m.cellAt(player.x,player.y)===player.cell&&player.cell.near.length>0}
    },old)
    assert.equal(result.district,zoneId)
    assert.equal(result.name,original.state.profile.name)
    assert.equal(result.rescued,original.state.story.tomaSaved)
    assert.deepEqual(result.bag,original.state.bag)
    assert.deepEqual(result.doors,original.state.story.cityDoors||{})
    assert(result.clear)
    if(result.available)assert.deepEqual(result.xy,[old.x,old.y])
    pass('Earlier ward save, legal landing and preserved progress',
      {zoneId,old:[old.x,old.y],landed:result.xy,doors:result.doors})
  }
},'about:blank')
