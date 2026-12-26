'use strict'
// Native, chrome-free proof using exactly the installed kit and map renderer.
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const [address,input,output]=process.argv.slice(2)
if (!output) throw Error('Usage: node overview.cjs http://127.0.0.1:8174/mapper/ map.json output-directory')
const root=new URL(address)
if (root.hostname!=='127.0.0.1' || root.protocol!=='http:') throw Error('Use a loopback URL')
if (path.resolve(output).startsWith(path.resolve(__dirname,'../..')+path.sep)) throw Error('Keep private renders outside Git')
async function run() {
  const text=fs.readFileSync(input,'utf8')
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined})
  try {
    const page=await browser.newPage()
    await page.goto(new URL('kit/catalog.json',root).href)
    const result=await page.evaluate(async({base,text})=>{
      const W=await import(base+'world.mjs')
      const R=await import(base+'render.mjs')
      const kit=await R.loadKit({lazy:true})
      const map=W.decode(text,kit.reg)
      const X=await import(base+'project.mjs')
      await kit.prepare(X.manifest(map,kit.reg).pieces)
      const scene=W.compile(map,kit.reg)
      if (!scene.start || scene.cells.length<2) throw Error('Choose an accessible start hex')
      const view=R.artwork(scene,kit.art)
      const canvas=R.surface(map.width,map.height)
      const pngs={}
      for (const mode of ['exterior','cutaway']) {
        view.draw(canvas.getContext('2d'),mode==='cutaway')
        pngs[mode]=canvas.toDataURL().split(',')[1]
      }
      return {pngs,stats:{id:map.id,width:map.width,height:map.height,cells:scene.cells.length,
        objects:scene.entries.length,ground:Object.keys(map.terrain).length}}
    },{base:root.href,text})
    fs.mkdirSync(output,{recursive:true})
    for (const [mode,png] of Object.entries(result.pngs)) {
      fs.writeFileSync(path.join(output,mode+'.png'),Buffer.from(png,'base64'))
    }
    console.log(JSON.stringify(result.stats))
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
