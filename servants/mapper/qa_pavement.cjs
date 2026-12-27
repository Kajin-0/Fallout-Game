'use strict'
// One archived yard entry. Send the same ordinary walk, run and pan inputs
// before and after a renderer change. No position, gait or time writes.
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
const fs=require('node:fs')
boot(async ctx=>{
  const d=compass(ctx),{assert,pass,file,snap}=ctx
  await d.importing(process.argv[3])
  const g=await d.field(),start=await g.read()
  assert.equal(start.id,'yard')
  assert.deepEqual(start.at,[15,26])
  await g.frames(8)
  const measure=await g.f.evaluateHandle(async()=>{
    const {distribution}=await import('./mapper/profile.mjs')
    const m=mapperSession.zone.mapper,path=[],frames=[],costs={},restore=[]
    const t=()=>performance.now()
    const missed=[]
    const surface=mapperViewport.stats(),pixels=ctx.canvas.width*ctx.canvas.height
    const round=v=>Math.round(v*100)/100
    const stats=a=>({...distribution(a),mean:round(a.reduce((sum,n)=>sum+n,0)/a.length)})
    let now=t(),run=false,cell=player.cell,count=0,draws=0,tick
    for(const [obj,name] of [[window,'advance'],[window,'renderScene16'],[m,'enqueue'],[m,'sort'],[m,'overlay']]){
      const fn=obj[name],list=costs[name]=[]
      restore.push(()=>obj[name]=fn)
      obj[name]=function(...args){
        if(!player.moving&&!run)return fn.apply(this,args)
        const before=t(),v=fn.apply(this,args)
        list.push(round(t()-before))
        return v
      }
    }
    const paint=CanvasRenderingContext2D.prototype,blit=paint.drawImage
    paint.drawImage=function(...args){
      if(this===ctx)draws++
      return blit.apply(this,args)
    }
    const sample=()=>{
      const time=t(),p=player
      const box=mapperViewport.stats()
      if(box&&sceneScale>0&&(box.x>-offsetX/sceneScale+.01||box.y>-offsetY/sceneScale+.01||
        box.x+box.w<(lastWidth-offsetX)/sceneScale-.01||box.y+box.h<(lastHeight-offsetY)/sceneScale-.01))missed.push([box,sceneScale,offsetX,offsetY,count,!!p.moving])
      if(p.cell!==cell){
        path.push([p.cell.col,p.cell.row])
        cell=p.cell
      }
      if(run||p.moving)frames.push([round(time-now),draws,p.running?1:0,p.phase,round(p.x),round(p.y)])
      draws=0;now=time;run=p.moving;count++
      tick=requestAnimationFrame(sample)
    }
    sample()
    return ()=>{
      cancelAnimationFrame(tick)
      for(const undo of restore)undo()
      paint.drawImage=blit
      const gaps=frames.map(x=>x[0])
      const statsByFn=Object.fromEntries(Object.entries(costs).map(([name,list])=>[name,stats(list)]))
      return {path,count,frames,missed,summary:{steps:path.length,callback:stats(gaps),stalls:gaps.filter(v=>v>150).length,
        over75:gaps.filter(v=>v>75).length,blits:stats(frames.map(x=>x[1])),synchronous:statsByFn,
        surface,pixels,heap:performance.memory?.usedJSHeapSize,viewport:[innerWidth,innerHeight,devicePixelRatio]}}
    }
  })
  for(const [x,y,run] of [[23,26,false],[12,26,true],[22,26,false],[13,26,true],
    [18,35,true],[13,26,false],[24,26,true],[15,26,false]])await g.walk(x,y,run)
  const record=await measure.evaluate(stop=>stop())
  await measure.dispose()
  const end=await g.read()
  assert.deepEqual(end.at,start.at)
  assert.deepEqual(record.missed,[])
  assert(!end.movement&&!end.combat)
  assert(record.frames.some(f=>f[2]===1)&&record.frames.some(f=>f[2]===0))
  assert(record.path.length>=70)
  assert.deepEqual(end.errors,[])
  fs.writeFileSync(file('pavement.json'),JSON.stringify(record))
  pass('South Yard walk, run and oblique return',record.summary)
  await snap('return')
},process.argv.includes('--full')?'frontier.html?surface=full':'frontier.html')
