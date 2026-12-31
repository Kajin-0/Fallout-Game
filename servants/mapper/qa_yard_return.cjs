'use strict'
// Compare the same two streets in installed Dry Wells and in M01. Only
// campaign entry is staged. No landing, door or roof state is injected.
const {boot}=require('./checks.cjs')
const {controls}=require('./field_driver.cjs')
const {district}=require('./district_driver.cjs')

boot(async ctx=>{
  const {p,engine,snap,pass,assert,url}=ctx
  const io=await controls(p,engine,snap)
  async function arrival(f,expected){
    await f.waitForFunction(()=>!player.moving&&!mapperSession.busy&&!mapperSession.zone.mapper.animating())
    const result=await f.evaluate(()=>{
      const m=mapperSession.zone.mapper
      const cell=player.cell
      return {map:m.scene.map.id,at:[cell.col,cell.row],room:m.roomAt(player)||null,
        visible:!m.hidden(player),clear:m.scene.at(player)===cell&&cell.near.some(t=>freeGround(t,player)),
        rooms:[...m.reveal].filter(([,alpha])=>alpha>0).map(([name])=>name)}
    })
    assert.equal(result.map,expected)
    assert(result.clear&&result.visible)
    assert.equal(result.room,null)
    assert.deepEqual(result.rooms,[])
    return result
  }
  await io.exit('square','square')
  const square=await arrival(io.f,'square')
  assert.deepEqual(square.at,[10,30])
  await io.exit('yard','yard')
  const yard=await arrival(io.f,'yard')
  assert.deepEqual(yard.at,[11,5])

  // Only rasterize the installed roof queue. Compare the same projection
  // with the player away and back. The feet stay on the public street.
  const mask=await io.f.evaluate(()=>{
    const m=mapperSession.zone.mapper,c=player.cell
    const paper=document.createElement('canvas')
    paper.width=41;paper.height=204
    const g=paper.getContext('2d',{willReadFrequently:true})
    g.translate(20-c.x,199-c.y)
    function cover(actor){
      g.clearRect(c.x-20,c.y-199,41,204)
      const list=[]
      m.enqueue(list,g,actor,.3)
      for(const layer of list)if(layer.y===Infinity)layer.draw()
      return g.getImageData(0,0,41,204).data.filter((_,i)=>i%4===3)
    }
    const before=cover(m.scene.start),after=cover(player)
    return {full:Math.max(...before),faded:Math.max(...after),
      torso:Math.max(...after.slice(0,41*160)),reveal:m.reveal.get('bay')}
  })
  assert(mask.full>0&&mask.faded<mask.full/2)
  assert.equal(mask.torso,0)
  assert.equal(mask.reveal,0)
  await io.shot('yard-bay')
  await io.walk(15,26)
  pass('Authored markers, unobstructed exit and local bay fade',{square,yard,mask})

  await p.goto(new URL('frontier.html?m01=1&dev=1',url).href)
  const d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  // Stage the same resolved Act I prerequisite as a northern road test.
  await d.ev(()=>{state.story.act1Outcome='scandal'})
  await p.evaluate(async()=>{
    await frontierTrial.testWire()
    await frontierTrial.enter('yard','wells')
  })
  const f=await engine(p)
  for(const to of ['square','yard']){
    const out=await f.evaluate(to=>{
      const z=mapperSession.zone
      const grid=z.exits.find(e=>e.link?.to===to)
      const goal=grid.tiles.find(c=>freeGround(c,player)&&accessiblePath(player.cell,c)?.length)
      if(!goal||exitAtPoint2274(goal)!==grid)throw Error('Unreachable '+to)
      navigate(goal,'',grid)
      return [grid.id,goal.col,goal.row]
    },to)
    await f.waitForFunction(to=>mapperSession.visit.here===to&&!mapperSession.busy,to,{timeout:45000})
    const land=await arrival(f,to)
    assert(await f.evaluate(()=>!isPointOnExit2274(player)))
    pass('Live M01 street and inward landing',{out,land})
  }
},'game.html')
