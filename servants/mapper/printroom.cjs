'use strict'
// Build the optional epilogue album from the same kit and actual maps
// as the game. Do not bake actors, particularly people who may be dead.
// node printroom.cjs URL   (GATE_PROOF outside the source tree).
const {boot}=require('./checks.cjs')
const fs=require('node:fs'),path=require('node:path')
const frames={
  stones:[.46,.49,1430],stacks:[.607,.625,824],washback:[.524,.405,1040],
  'scales-m':[.595,.565,932],heels:[.492,.423,892],meter:[.496,.298,1050],
  barn:[.522,.367,1090],platform:[.435,.4,1010],den:[.505,.198,920],
  klamath:[.433,.613,836],yard:[.366,.383,1080],second:[.241,.319,920],
  mortgage:[.6,.362,957],'snow-road':[.395,.55,1014],scales:[.34,.383,1180]
}
boot(async({p,file,assert,pass})=>{
  const dest=path.resolve(file('.'))
  assert(!dest.startsWith(path.resolve(__dirname,'..','..')+path.sep),'Keep stills outside the project')
  await p.locator('#loading').waitFor({state:'hidden',timeout:50000})
  await p.evaluate(async()=>{
    const [W,X,R,G]=await Promise.all(['world','project','render','frontier/world'].map(x=>import('./'+x+'.mjs')))
    const kit=await R.loadKit({stream:true,lazy:true,budget:96*1048576})
    const {root}=await G.project(kit.reg,null,'f06')
    window.printNegative=async({id,crop:[x,y,w]})=>{
      const map=X.page(root,id)
      await kit.prepare(X.manifest(map,kit.reg).pieces)
      const scene=W.compile(W.arrivalMap(map,{}),kit.reg)
      const draw=R.artwork(scene,kit.art)
      const canvas=R.surface(1024,448),g=canvas.getContext('2d')
      const scale=canvas.width/Math.min(w,map.width)
      g.setTransform(scale,0,0,scale,512-x*map.width*scale,224-y*map.height*scale)
      draw.draw(g,true)
      return canvas.toDataURL('image/jpeg',.92).split(',')[1]
    }
  })
  for(const [id,crop] of Object.entries(frames)){
    const data=Buffer.from(await p.evaluate(q=>window.printNegative(q),{id,crop}),'base64')
    assert(data.byteLength>8700,id)
    fs.writeFileSync(file(id+'.jpg'),data)
  }
  fs.writeFileSync(file('frames.json'),JSON.stringify(frames,null,2))
  pass('Regional negatives from the private kit',Object.keys(frames))
})
