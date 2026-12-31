'use strict'
// Three matched fields, plus the untouched old card as a transfer control.
// The original is read directly by source.py. No actors or HUD on static views.
const fs=require('node:fs'),{join}=require('node:path')
const {chromium}=require('playwright')
const read=path=>JSON.parse(fs.readFileSync(path))
const [folder,url]=process.argv.slice(2).filter(arg=>arg!=='--paired')
async function main(){
  if(new URL(url).hostname!=='127.0.0.1')throw Error('Use loopback')
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']})
  try{
    const page=await b.newPage()
    await page.goto(url+'mapper.css')
    await page.evaluate(async()=>{
      const W=await import('./world.mjs'),R=await import('./render.mjs')
      const kit=await R.loadKit({lazy:true,survey:true})
      window.draw=async({map,center,control})=>{
        const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
        canvas.width=control?map.width:1280
        canvas.height=control?map.height:720
        g.fillStyle='#141514'
        g.fillRect(0,0,canvas.width,canvas.height)
        const ids=[...new Set([...Object.values(map.terrain),...map.objects.map(o=>o.proto)])]
        kit.retain(ids,'panel')
        await kit.prepare(ids)
        const scene=W.compilePlay(map,kit.reg)
        if(!control)g.setTransform(32/84,0,0,12/32,640-center.x*32/84,360-center.y*12/32)
        R.artwork(scene,kit.art).draw(g,true)
        return canvas.toDataURL().split(',')[1]
      }
    })
    for(const {name,center} of read(join(folder,'manifest.json'))){
      for(const mode of (process.argv.includes('--paired')?['before','after']:['control','before','after'])){
        const item=read(join(folder,name+(mode==='after'?'':'-'+mode)+'.json'))
        const control=mode==='control',map=control?item:(item.root||item).maps[0]
        const pixels=await page.evaluate(spec=>window.draw(spec),{map,center,control})
        fs.writeFileSync(join(folder,'photos',name+'-'+mode+'.png'),Buffer.from(pixels,'base64'))
      }
      console.log(name,'rendered')
    }
  }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
