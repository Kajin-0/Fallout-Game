// Private controlled floor readback using the production block cache.
// No objects, lighting, grid or UI. Keep the panel centre in both scales.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),{join}=require('node:path')
const [folder,prior,url]=process.argv.slice(2)
const load=p=>JSON.parse(fs.readFileSync(p))
const out=join(folder,'ground')
async function main(){
  assert.equal(new URL(url).hostname,'127.0.0.1')
  fs.mkdirSync(out,{recursive:true})
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']})
  try{
    const p=await b.newPage()
    await p.goto(url+'mapper.css')
    await p.evaluate(async()=>{
      const R=await import('./render.mjs'),{ground}=await import('./survey/surfaces.mjs')
      const next=await R.loadKit({lazy:true,survey:true})
      const ink=await R.loadKit({lazy:true,survey:true,original:true})
      window.inspect=async({before,after,center,scale})=>{
        const ids=[...new Set([before,after].flatMap(m=>Object.values(m.terrain)))]
        for(const kit of [next,ink]){
          kit.retain(ids,'edges')
          await kit.prepare(ids)
        }
        const results={}
        function samples(key,map,kit){
          const floor=ground({map,reg:kit.reg},kit.art)
          for(const [mode,w,h,sx,sy,phase] of [
            ['native',1280,720,32/84,12/32,0],
            ['play',1120,535,scale,scale,0],
            ['shift',1120,535,scale,scale,.5]
          ]){
            const c=R.surface(w,h),g=c.getContext('2d')
            g.setTransform(sx,0,0,sy,w/2-center.x*sx+phase,h/2-center.y*sy+phase)
            floor.surveyFloor(g)
            results[key+'-'+mode]=c.toDataURL().split(',')[1]
          }
        }
        samples('saved',before,next)
        const same={...before,landscape:{...before.landscape,soilEdges:1}}
        samples('finish',same,next)
        samples('result',after,next)
        samples('ink',before,ink)
        samples('switch',same,ink)
        return results
      }
    })
    for(const {name,center} of load(join(folder,'manifest.json'))){
      const before=load(join(folder,name+'-before.json')).maps[0]
      const after=load(join(folder,name+'.json')).root.maps[0]
      const scale=load(join(prior,'checks',name+'.json')).build.sceneScale
      assert(!before.landscape.soilEdges&&after.landscape.soilEdges===1)
      const data=await p.evaluate(opts=>window.inspect(opts),{before,after,center,scale})
      for(const [key,bytes] of Object.entries(data)){
        if(key.startsWith('switch'))assert(bytes===data[key.replace('switch','ink')])
        else fs.writeFileSync(join(out,name+'-'+key+'.png'),Buffer.from(bytes,'base64'))
      }
      console.log(name,'original switch unchanged at native, play and shifted phases')
    }
  }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
