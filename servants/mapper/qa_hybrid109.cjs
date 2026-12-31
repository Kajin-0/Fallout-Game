'use strict'
// Exercise the installed cast and both walk routes. Serve only the named
// modules and the installed character's pages to an isolated browser context.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const root=path.resolve(process.argv[2],'servants')
const modulePath=n=>path.join(root,'mapper',n+'.mjs')
const rows=JSON.parse(fs.readFileSync(modulePath('restored'),'utf8')
  .split('const installed = ')[1].split('\n')[0]).SuperMutant
const paths=new Map()
for(const n of ['restored','sheets','walk109','actor_layers'])
  paths.set('/mapper/'+n+'.mjs',modulePath(n))
const walk=rows.find(r=>r.block===1).walk
for(const file of [...rows.map(r=>r.page),...walk.pages.map(r=>r.url)]){
  assert.match(file,/^109-\d+-\d+-[a-f0-9]{20}\.webp$/)
  paths.set('/art/restored/'+file,path.join(root,'art/restored',file))
}
async function check(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']})
  try{
    const p=await browser.newPage({serviceWorkers:'block'})
    await p.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.origin!=='http://127.0.0.1')return route.abort()
      if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!DOCTYPE html>'})
      const file=paths.get(url.pathname)
      return file?route.fulfill({path:file,contentType:file.endsWith('.mjs')?'text/javascript':'image/webp'}):route.abort()
    })
    await p.goto('http://127.0.0.1/')
    const stats=await p.evaluate(async rows=>{
      const {restoredCast}=await import('/mapper/restored.mjs')
      const weapons={Heavy:'m60',Minigun:'vindicatorMinigun',Rocket:'rocketLauncher'}
      const view=restoredCast(),walk=view.walk109,t={skin:'SuperMutant'},pages=new Set()
      const times=[],cost=[],g=document.createElement('canvas').getContext('2d')
      g.canvas.width=640;g.canvas.height=512
      let cells=0,travel=0,anchors=0,dodges=0,seen,order
      const spy={drawImage(im,...args){seen={im,args}}}
      const draw=g.drawImage.bind(g)
      g.drawImage=(...args)=>{order+=g.globalCompositeOperation==='destination-over'?'G':'A';draw(...args)}
      const ground=window.actorGround2274=(ctx,fn)=>{
        ctx.save();ctx.globalCompositeOperation='destination-over';fn();ctx.restore()
      }
      ground.world=ctx=>ctx===g
      const require=(ok,...why)=>{if(!ok)throw Error(why.join('/'))}
      for(const group of ['Body',...Object.keys(weapons)]){
        t.weapon=weapons[group]
        const start=performance.now()
        ;(await view.prepare([t]))()
        const cold=performance.now()
        ;(await view.prepare([t]))()
        times.push([group,cold-start,performance.now()-cold])
        const n=rows.filter(r=>r.group==='Body'||r.group===group).length
        require(view.active().length===n,'load',group)
        for(const row of rows.filter(r=>r.group===group)){
          const {name,block}=row
          for(const [d,line] of row.frames.entries()){
            if(row.walk){
              for(let i=0;i<120;i++){
                const actor={skin:t.skin}
                walk.move(actor,row,((i+6)%120)/120,1.75)
                require(walk.cell(actor)===i,'distance',d,i)
                const [id,...frame]=row.walk.cells[d][i]
                verify(actor,i,frame,undefined,true)
                require(seen.im instanceof ImageBitmap,'bitmap')
                pages.add(seen.im)
                travel++
              }
            }
            for(const [i,frame] of line.entries()){
              const u=row.times?.[i]
              const phase=(block===7?(u<=4?u*5/4:5+(u-4)*6/7):u)/row.keys
              // Suppress the optional distance channel to check the backup bank.
              verify(row.walk?{...t,weapon:'test'}:t,i,frame,phase,false)
              if(name==='Dodge'){
                dodges++
                if(!row.times||Number.isInteger(u))anchors++
              }
              cells++
            }
            function verify(actor,i,frame,phase,moving){
              const [x,y,w,h,px,py]=frame,k=.96*148/62
              seen=null
              const paint=ctx=>view.draw(actor,group,name,d,i,k,320,364,ctx,phase)
              require(paint(spy),'fallback',block,d,i)
              const expected=[x,y,w,h,Math.round(320-px*k/2),Math.round(364-py*k/2),w*k/2,h*k/2]
              require(seen&&expected.every((v,j)=>v===seen.args[j]),'pin',block,d,i)
              if(!moving)require(seen.im.src.endsWith('/'+row.page),'page',block)
              order=''
              const began=performance.now()
              paint(g)
              cost.push(performance.now()-began)
              require(order==='GA','ground',block,d,i,order)
            }
          }
        }
      }
      cost.sort((a,b)=>a-b)
      return {cells,travel,dodges,anchors,bitmaps:pages.size,times,dispatchP95:cost[Math.floor(.95*cost.length)]}
    },rows)
    assert.equal(stats.cells,5496)
    assert.equal(stats.travel,720)
    assert.equal(stats.dodges,552)
    assert.equal(stats.anchors,198)
    assert.equal(stats.bitmaps,walk.pages.length)
    console.log(JSON.stringify(stats))
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
