'use strict'
// Compare adjacent native pieces with a second layout alternating native
// cuts and registered source frames. Inspect alpha, not a background RGB
// value which also occurs naturally in dark rock and metal.
const {boot}=require('./checks.cjs')
boot(async({p,pass,assert,engine})=>{
  await engine()
  const result=await p.evaluate(async()=>{
    const {loadKit,surface}=await import('./render.mjs')
    const {ground,tops}=await import('./survey/surfaces.mjs')
    const {describe,project}=await import('./world.mjs')
    const {reg,art,prepare}=await loadKit({survey:true,lazy:true,stream:true})
    const panels=[...reg.values()].filter(o=>!o.survey&&['terrain','roof'].includes(o.layer))
    const other={terrain:'sv-f191',roof:'sv-r281'}
    for(const id of Object.values(other))if(!reg.get(id).coat)throw Error('Unregistered control '+id)
    const g=surface(240,120).getContext('2d',{willReadFrequently:true})
    g.translate(120,60)
    const counts={terrain:0,roof:0,patches:0,uncovered:[]}
    function test(piece,mixed){
      const map={origin:[0,0],width:4096,height:4096,survey:{},terrain:{}}
      const roofs=[]
      for(let u=-4;u<=4;u++)for(let v=-4;v<=4;v++){
        const id=mixed&&(u+v)%2===0?other[piece.layer]:piece.id
        if(piece.layer==='terrain')map.terrain[[u,v]]=id
        else roofs.push(describe({proto:id,group:'test',...project(map,u,v)},reg,map))
      }
      const s={map,reg,roofs}
      g.clearRect(-120,-60,240,120)
      if(piece.layer==='terrain'){
        // Omit only the opaque ground backing during this synchronous draw.
        const proto=CanvasRenderingContext2D.prototype,fill=proto.fillRect
        try{
          proto.fillRect=function(...args){
            if(this.fillStyle!=='#100f0c')return fill.apply(this,args)
          }
          ground(s,art).surveyFloor(g)
        }finally{proto.fillRect=fill}
      }else{
        const part=tops(s,art).get('test')
        g.drawImage(part.top,part.x,part.y+256,part.w,part.h)
      }
      const rgba=g.getImageData(0,0,240,120).data
      let holes=0
      for(let k=3;k<rgba.length;k+=4)if(!rgba[k])holes++
      if(holes)counts.uncovered.push({id:piece.id,mixed,holes})
      counts.patches++
    }
    for(let j=0;j<panels.length;j+=16){
      const batch=panels.slice(j,j+16)
      await prepare([...Object.values(other),...batch.map(x=>x.id)])
      for(const piece of batch){
        counts[piece.layer]++
        test(piece,false)
        test(piece,true)
      }
    }
    return counts
  })
  assert(result.terrain>=249&&result.roof>=54)
  assert.equal(result.patches,(result.terrain+result.roof)*2)
  assert.deepEqual(result.uncovered,[])
  pass('Repeated and mixed native panels on the survey grid',result)
},'game.html?survey=survey-vctydwtn')
