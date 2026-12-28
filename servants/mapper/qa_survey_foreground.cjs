'use strict'
// Use the same district asset copy and painter as a campaign door refresh.
// Synthetic solid joins make even a one-pixel rectangular cut measurable.
const {boot}=require('./checks.cjs')
boot(async({p,pass,assert,engine})=>{
  await engine()
  const result=await p.evaluate(async()=>{
    const {loadKit,surface,artwork,orderDrawables}=await import('./render.mjs')
    const kit=await loadKit({survey:true,lazy:true,stream:true})
    const p=[...kit.reg.values()].find(p=>p.survey&&p.layer==='walls')
    await kit.prepare([p.id])
    const district=new Map([[p.id,kit.art.get(p.id)]])
    const visibility=district.get(p.id).visibility
    const canvas=surface(640,460), g=canvas.getContext('2d',{willReadFrequently:true})
    const map={origin:[0,0],width:640,height:460,spatial:1,survey:{source:'fixture'}}
    const entry=(x,w,id)=>{
      const o={id,x,y:370},p={id,survey:true,axis:'u',layer:'walls'}
      const image=surface(w,415),c=image.getContext('2d')
      c.fillStyle='#ba8c58'
      c.fillRect(0,0,w,415)
      district.set(id,{image,visibility})
      return {anchor:o,o,p,rect:{x,y:0,w,h:415}}
    }
    const a=entry(0,320,'left'),b=entry(320,320,'right')
    const draw=(actor,panels,scroll=0)=>{
      const scene={map,groundObjects:panels,roofCells:new Map()}
      const v=artwork(scene,district,{base:canvas,roofs:new Map()})
      g.setTransform(1,0,0,1,0,0)
      g.clearRect(0,0,640,460)
      g.translate(scroll,0)
      const list=[]
      v.enqueue(list,g,actor,.04)
      orderDrawables(list)
      for(const d of list)d.draw()
      return g.getImageData(0,0,640,415).data
    }
    const hero={x:320,y:270},left={x:128,y:270}
    const plain=draw(null,[a,b]),behind=draw(hero,[a,b])
    const ahead=draw({x:320,y:385},[a,b])
    const shifted=draw(left,[a,b]),scroll=draw(hero,[a,b],20)
    const layers=draw(hero,[a,b,entry(0,640,'second')])
    // A neighboring slice has its origin level with the walker even
    // though its projected wall still crosses in front of the walker.
    const slope=entry(320,320,'return')
    slope.o.y=270
    const joined=draw(hero,[a,slope])
    const single=draw(hero,[entry(0,640,'whole')])
    let outside=0,changed=0,gradients=new Set()
    const alpha=(img,x,y)=>img[(640*y+x)*4+3]
    for(let y=0;y<415;y++)for(let x=0;x<640;x++){
      const i=(640*y+x)*4
      if(ahead[i+3]!==255)throw Error('Front side')
      if(behind[i+3]!==single[i+3]||behind[i+3]!==joined[i+3])throw Error('Split panel discontinuity')
      if(x<620&&behind[i+3]!==scroll[i+83])throw Error('Camera-relative fade')
      if(x<151||x>491||y<77||y>340){
        for(let k=0;k<4;k++)if(plain[i+k]!==behind[i+k])throw Error('Outside patch')
        outside++
      }
      if(behind[i+3]<255){changed++;gradients.add(behind[i+3])}
    }
    return {outside,changed,levels:gradients.size,stack:alpha(layers,320,209),
      original:alpha(behind,320,209),away:alpha(shifted,320,209),next:alpha(shifted,128,209)}
  })
  assert(result.changed>20000&&result.outside>150000&&result.levels>50)
  assert(result.stack<35&&result.original<15&&result.away===255&&result.next<15)
  pass('Bounded foreground, unchanged outside RGBA, joins, camera, depth and stacked panels',result)
},'game.html?survey=survey-vctydwtn')
