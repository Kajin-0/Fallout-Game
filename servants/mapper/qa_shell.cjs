'use strict'
// Run against the ordinary local kit and each private reviewed overlay.
// These are the engine's paint calls. Never scale screenshots for comparison.
const fs=require('node:fs')
require('./checks.cjs').boot(async({p,pass,assert,file})=>{
  await p.locator('#loading').waitFor({state:'hidden',timeout:60000})
  const density=Number(process.env.PAINT_DENSITY||1)
  if(process.env.PAINT_INCOMPLETE)await p.route('**/kit/catalog.json',async route=>{
    const response=await route.fetch(),json=await response.json()
    delete json.registeredPaint['frame/tin']
    await route.fulfill({response,json})
  })
  const data=await p.evaluate(async()=>{
    const R=await import('./render.mjs'),W=await import('./world.mjs')
    const kit=await R.loadKit({lazy:true,survey:true}),{art,reg}=kit
    const keys=['frame','braced','lattice','tin','corrugation','staff-door-u']
    await kit.prepare(keys)
    const map={objects:keys.slice(0,5).map((proto,i)=>({id:'wall-'+i,proto,
      x:[500,692,308,404,500][i],y:[480,432,528,504,480][i],group:'shop',cutaway:true}))}
    map.objects[0].door={leaf:'staff-door-u',open:false}
    const describe=()=>map.objects.map(o=>W.describePlacement(o,reg,map))
    const entries=describe(),steps=art.get('frame').travel.count
    const pictures={},bounds=[]
    for(const [width,height] of [[1024,768],[1280,720],[1920,1080],[1536,960]]){
      // Actual field heights from qa_scale_roundtrip at these viewports.
      const z=({1024:608.5,1280:569.53125,1920:854.28125,1536:759.375})[width]*12/(380*32)
      let header
      for(let step=0;step<=steps;step++){
        const c=R.surface(width,height),g=c.getContext('2d',{willReadFrequently:true})
        g.translate(width/2-562*z,height/2-360*z)
        g.scale(z,z)
        for(const i of [2,0,1])R.drawPiece(g,entries[i],art,step===steps?1:0,1,0,null,false,Math.min(step,steps-1))
        if(width===1536)pictures[step]=c.toDataURL()
        const pixels=g.getImageData(0,0,width,height).data
        let l=width,r=0,t=height,b=0,area=0
        for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pixels[4*(y*width+x)+3]>=128){
          l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=y;area++
        }
        // A single rising corner can pass a whole-assembly bounds check
        // because the adjoining return has the highest roof point.
        if(step<steps){
          const top=[]
          for(let x=Math.ceil(width/2);x<width/2+90*z;x++){
            let y=0
            while(y<height&&pixels[4*(y*width+x)+3]<128)y++
            top.push(y)
          }
          if(!header)header=top
          if(top.some((y,i)=>y<header[i]-1))throw Error('Door projects above its header at key '+step)
        }
        bounds.push({width,height,step,l,r,t,b,area})
      }
    }
    return {pictures,bounds,steps,densities:keys.map(k=>art.get(k).image.width/reg.get(k).pixels[0])
       .concat(art.get('frame').travel.density),rise:W.heightOfRoof(map),box:entries.map(e=>e.rect)}
  })
  const {pictures,...measure}=data
  assert.equal(data.rise,256)
  if(process.env.PAINT_DENSITY)assert(data.densities.every(n=>n===density),JSON.stringify(data.densities))
  for(const [k,url] of Object.entries(pictures))fs.writeFileSync(file('joint-'+k+'.png'),Buffer.from(url.split(',')[1],'base64'))
  assert(data.bounds.every(r=>r.area>0&&r.l>0&&r.t>0&&r.r<r.width-1&&r.b<r.height-1))
  assert(new Set(data.bounds.filter(r=>r.width===1536).map(r=>r.area)).size>=3)
  if(process.env.PAINT_CONTROL){
    const ref=JSON.parse(fs.readFileSync(process.env.PAINT_CONTROL))
    assert.deepEqual(ref.box,data.box)
    assert.equal(ref.steps,data.steps)
    for(const [i,row] of data.bounds.entries())for(const edge of ['l','r','t','b'])
      assert(Math.abs(row[edge]-ref.bounds[i][edge])<=1,'Raster drift on '+edge+' at '+row.width+' step '+row.step)
  }
  fs.writeFileSync(file('joints.json'),JSON.stringify(measure))
  pass('Joined panels, moving door and cutaway',data.densities)
})
