// node test-paint.cjs PROJECT_DIRECTORY http://127.0.0.1:PORT/mapper/
// Draw the production margin with solid test ink. Check alpha away from
// the antialiased contour at multiple zooms, pans and cache reuses.
const {chromium}=require('playwright')
const fs=require('node:fs'),{join}=require('node:path'),assert=require('node:assert/strict')
const [dir,url]=process.argv.slice(2)
async function run(){
  assert.equal(new URL(url).hostname,'127.0.0.1')
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
  try{
    const page=await browser.newPage()
    await page.goto(url+'mapper.css')
    await page.evaluate(async()=>{
      const W=await import('./world.mjs'),R=await import('./render.mjs')
      const {street,floorClip}=await import('./survey/apron.mjs')
      const {reg}=await R.loadKit({lazy:true,survey:true})
      const canvas=document.createElement('canvas')
      canvas.width=1000
      canvas.height=600
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      window.check=map=>{
        const sc={map,reg},clip=floorClip(sc)
        return map.exits.map(link=>{
          const tiles=link.cells.map(h=>W.hex(map,...h))
          const e={street:true,tiles,link,side:link.side}
          const paint=street(sc,e,[],clip,null,t=>W.address(map,t))
          const index=link.frontage.turn?tiles.length-1-link.frontage.turn:tiles.length>>1
          const {x,y}=tiles[index],stats=[]
          for(const zoom of [.25,.5276829769736842,.9]){
            for(const [a,b] of [[0,0],[31,-27],[-136,74],[0,0]]){
              const dx=Math.round(500-zoom*x)+a,dy=Math.round(300-zoom*y)+b
              ctx.clearRect(0,0,1000,600)
              paint(ctx,{a:zoom,b:0,c:0,d:zoom,e:dx,f:dy},'#fff',false)
              const data=ctx.getImageData(0,0,1000,600).data
              let ink=0,clear=0,failed=0
              const hit=(u,v)=>paint.hit({x:(u+.5-dx)/zoom,y:(v+.5-dy)/zoom})
              for(let u=3;u<1000;u+=17)for(let v=4;v<600;v+=13){
                const want=hit(u,v)
                if(hit(u-2,v)!==want||hit(u+2,v)!==want||hit(u,v-2)!==want||hit(u,v+2)!==want)continue
                if(want)ink++
                else clear++
                if((data[4*(u+1000*v)+3]>127)!==want)failed++
              }
              stats.push({zoom,a,b,ink,clear,failed})
            }
          }
          return {map:map.id,id:link.id,stats}
        })
      }
    })
    for(const n of ['271101','271102'])for(const place of ['hamlet','mine','caravan']){
      const root=JSON.parse(fs.readFileSync(join(dir,n,place,'project.json')))
      for(const map of root.maps)for(const row of await page.evaluate(m=>window.check(m),map)){
        console.log(JSON.stringify({n,place,...row}))
        for(const r of row.stats)assert(r.ink&&r.clear&&!r.failed)
      }
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
