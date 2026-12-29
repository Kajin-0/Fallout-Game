'use strict'
// Local campaign only. Stage the existing relief road and inspect the real
// outline separately from the body and the neutral floor.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
boot(async({p,engine,pass,assert})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal'})
  await p.evaluate(async()=>{
    const a=frontierTrial
    await a.testWire()
    const id='trail-range-dig-0-relief'
    if(a.field)await a.field.fromRoad(id,(await import('./project.mjs')).page(a.root,id).spawn)
    else await a.enter(id,'city')
    a.field.advance=()=>{}
  })
  const f=await engine(p)
  const report=await f.evaluate(async()=>{
    const {joinedPage,paintJoined,releaseJoined}=await import('/mapper/actor_layers.mjs')
    const t=getZoneHumanCombatants().find(w=>w.skin==='SuperMutant')
    if(!t||!restoredCast.active().includes('SuperMutant/Body/Idle'))throw Error('Missing registered body')
    const check=(value,text)=>{if(!value)throw Error(text)}
    const x=Math.round(t.x),y=Math.round(t.y)
    const blit=ctx.drawImage,draw=restoredCast.draw
    // Both a foreground occluder and a translucent cast shadow must leave the
    // covered hostile's body cue intact. Capture only this actor's stencil.
    const canvas=()=>document.createElement('canvas')
    const ink=canvas();ink.width=ink.height=512
    const g=ink.getContext('2d',{willReadFrequently:true})
    const px=()=>g.getImageData(0,0,512,512).data
    let pass='',body,ground,rim,paints=0,shades=0,reads=0
    const proto=CanvasRenderingContext2D.prototype,read=proto.getImageData
    proto.getImageData=function(){
      if(this!==g)reads++
      return read.apply(this,arguments)
    }
    restoredCast.draw=function(w,group,name,dir,key,k,a,b,dest){
      if(w===t&&dest===ctx)pass=name
      try{return draw.apply(this,arguments)}finally{pass=''}
    }
    ctx.drawImage=function(im,...q){
      if(pass){
        const floor=this.globalCompositeOperation==='destination-over'
        const a=q.slice()
        a[4]+=256-x;a[5]+=350-y
        g.clearRect(0,0,512,512)
        g.imageSmoothingQuality=this.imageSmoothingQuality
        blit.call(g,im,...a)
        if(floor){shades++;ground=px()}else{paints++;body=px()}
      }else if(im.width===512&&im.height===512&&q[0]===x-256&&q[1]===y-350){
        g.clearRect(0,0,512,512);blit.call(g,im,0,0);rim=px()
      }
      return blit.call(this,im,...q)
    }
    const stats=[]
    try{
      tracked='zactor:'+t.id
      t.hostile=true
      for(let d=0;d<6;d++){
        t.dir=d;body=ground=rim=null;paints=shades=0
        renderScene16()
        check(body&&ground&&rim&&paints===1&&shades===1,'expected one ground, body and hostile rim '+d)
        let area=0,wash=0,border=0
        for(let i=3;i<body.length;i+=4){
          if(rim[i]>100&&rim[i-3]>200)border++
          if(ground[i]<30)continue
          let near=false
          for(let j=-6;j<=6&&!near;j++)for(let k=-6;k<=6;k++)
            if(body[i+4*(512*j+k)]>10){near=true;break}
          if(!near){area++;if(rim[i])wash++}
        }
        check(area>100&&border>100&&!wash,'overlap '+[d,area,wash,border])
        stats.push({d,area,wash,border})
      }
    }finally{
      ctx.drawImage=blit;restoredCast.draw=draw;proto.getImageData=read
    }
    // Same coordinates, new decoded source. Test insertion below existing
    // content, new source and reuse without per-frame reads.
    const make=(r,b)=>{
      const s=canvas();s.width=18;s.height=8
      const c=s.getContext('2d')
      c.fillStyle='rgba(23,15,9,0.443)';c.fillRect(0,0,12,8)
      c.fillStyle='rgb('+r+',0,'+b+')';c.fillRect(12,0,6,8)
      return joinedPage(s)
    }
    ctx.save()
    try{
      ctx.resetTransform()
      for(const [r,b] of [[240,0],[0,230]]){
        const src=make(r,b)
        ctx.clearRect(0,0,32,16)
        ctx.fillStyle='#369';ctx.fillRect(0,0,5,8)
        paintJoined(ctx,src,0,0,18,8,0,0,18,8)
        const rgba=i=>Array.from(ctx.getImageData(i,3,1,1).data).join(',')
        check(rgba(1)==='51,102,153,255','overpainted object')
        check(rgba(14)===[r,0,b,255].join(','),'stale image')
        const sample=ctx.getImageData(9,3,1,1).data
        check(sample[0]===sample[1]&&sample[1]===sample[2]&&sample[3]>50&&sample[3]<100,'neutral shade')
        releaseJoined(src)
      }
    }finally{ctx.restore()}
    return {stats,reads}
  })
  assert.equal(report.reads,0)
  pass('Six live body rims, separate floor, no paint readbacks and safe cache replacement',report)
},'frontier.html?m01=1&dev=1')
