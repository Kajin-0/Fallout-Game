'use strict'
// Compare the private release against the approved R13.4 pages offline.
// Route only named local inputs. Do not serve the checkpoint or save pixels.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [build,pages]=process.argv.slice(2)
const root=path.join(build,'servants')
const read=p=>fs.readFileSync(p,'utf8')
const installed=JSON.parse(read(path.join(root,'mapper/restored.mjs')).split('const installed = ')[1].split('\n')[0])
const raw=['front','back','CH','CJ'].map(s=>JSON.parse(read(path.join(pages,'109-R134-'+s+'.json'))))
const packed=raw.map(r=>installed.SuperMutant.find(v=>v.name===r.name && v.group==='Body'))
const paths=new Map()
for(const mod of ['restored','sheets','walk109','actor_layers']){
  const f='mapper/'+mod+'.mjs'
  paths.set('/'+f,path.join(root,f))
}
for(const [rows,base] of [[raw,pages],[packed,path.join(root,'art/restored')]]){
  for(const row of rows){
    assert.match(row.page,/^109-[\w-]+\.webp$/)
    paths.set('/art/restored/'+row.page,path.join(base,row.page))
  }
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
  try{
    const p=await browser.newPage({serviceWorkers:'block'})
    await p.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.origin!=='http://127.0.0.1')return route.abort()
      if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!DOCTYPE html>'})
      const f=paths.get(url.pathname)
      return f?route.fulfill({path:f,contentType:f.endsWith('.mjs')?'application/javascript':'image/webp'}):route.abort()
    })
    await p.goto('http://127.0.0.1/')
    const result=await p.evaluate(async({raw,packed})=>{
      const {restoredCast}=await import('/mapper/restored.mjs')
      const t={skin:'SuperMutant'},can=document.createElement('canvas')
      can.width=640;can.height=512
      const g=can.getContext('2d',{willReadFrequently:true})
      const views=[],prepare=[]
      for(const rows of [raw,packed]){
        const v=restoredCast({SuperMutant:rows})
        const start=performance.now()
        ;(await v.prepare([t]))()
        const cold=performance.now()
        ;(await v.prepare([t]))()
        prepare.push([cold-start,performance.now()-cold])
        if(v.active().length!==4)throw Error('Incomplete landing')
        views.push(v)
      }
      let draws=0
      const ground=window.actorGround2274=(ctx,fn)=>{
        ctx.save()
        ctx.globalCompositeOperation='destination-over'
        fn()
        ctx.restore()
      }
      ground.world=ctx=>ctx===g
      for(const row of raw)for(const [d,line] of row.frames.entries()){
        for(const [i,cell] of line.entries()){
          const [, ,w,h,ox,oy]=cell
          const u=row.times?.[i]/row.keys
          for(const height of [148,197]){
            const k=.96*height/62
            const left=Math.round(320-ox*k/2),top=Math.round(364-oy*k/2)
            if(Math.min(left,top)<0||left+w*k/2>640||top+h*k/2>512)throw Error('Clipped comparison')
            const draw=view=>{
              g.clearRect(0,0,640,512)
              if(!view.draw(t,'Body',row.name,d,i,k,320,364,g,u))throw Error('Missing cell')
              return new Uint32Array(g.getImageData(0,0,640,512).data.buffer)
            }
            const a=draw(views[0]),b=draw(views[1])
            let visible=false
            for(let j=0;j<a.length;j++){
              if(a[j]!==b[j])throw Error([row.name,d,i,height,j].join('/'))
              if(a[j])visible=true
            }
            if(!visible)throw Error('Empty comparison')
            draws++
          }
        }
      }
      return {draws,prepare}
    },{raw,packed})
    assert.equal(result.draws,1992)
    console.log('Joined comparisons at 148 and 197, cold/warm preparation ms',result)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
