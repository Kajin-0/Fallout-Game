'use strict'
// Against an installation with the local approved print list. No source media here.
const {boot}=require('./checks.cjs')
boot(async({engine,pass,assert})=>{
  const f=await engine()
  const result=await f.evaluate(async()=>{
    const {loadKit,drawPiece,surface}=await import('/mapper/render.mjs')
    const {citySurvey}=await import('/mapper/survey/surfaces.mjs')
    const {vaultPrints}=await (await fetch('/mapper/kit/survey/index.json')).json()
    if(!vaultPrints)throw Error('Run the reviewed city transfer on a private test kit first')
    const ids=Object.keys(vaultPrints)
    const load=original=>loadKit({survey:true,original,lazy:true,stream:true})
    const [active,source]=await Promise.all([load(false),load(true)])
    const rgba=img=>img.getContext('2d',{willReadFrequently:true})
      .getImageData(0,0,img.width,img.height).data
    function same(a,b){
      return a.length===b.length&&a.every((n,k)=>b[k]===n)
    }
    const counts={cuts:0,source:0,pixels:0,bytes:0}
    let tested=false
    for(let i=0;i<ids.length;i+=32){
      const batch=ids.slice(i,i+32)
      await Promise.all([active.prepare(batch),source.prepare(batch)])
      for(const id of batch){
        const record=active.art.get(id),ink=source.art.get(id)
        const cut=record.city,frame=ink.image,p=active.reg.get(id)
        if(!cut||ink.city||p.loop||p.opening)throw Error('Original, static or door guard '+id)
        const original=rgba(frame),next=rgba(cut),ratio=cut.width/frame.width
        if(![1,2,3].includes(ratio)||cut.height!==ratio*frame.height)
          throw Error('Frame ratio '+id)
        for(let y=0;y<cut.height;y++)for(let x=0;x<cut.width;x++){
          const base=Math.floor(y/ratio)*frame.width+Math.floor(x/ratio)
          if(next[4*(y*cut.width+x)+3]!==original[4*base+3])throw Error('Silhouette '+id)
        }
        if(vaultPrints[id].original){
          if(!same(original,next))throw Error('Incomplete family rollback '+id)
          counts.source++
        }else counts.cuts++
        counts.pixels+=next.length/4
        counts.bytes+=next.length
        if(!tested&&p.layer==='walls'&&ratio===3){
          const draw=local=>{
            const view=surface(cut.width,cut.height)
            drawPiece(view.getContext('2d'),{p,o:{},rect:{x:0,y:0,w:cut.width,h:cut.height}},
              active.art,0,1,0,null,citySurvey({survey:{source:local}}))
            return rgba(view)
          }
          if(!same(draw('vctyctyd'),next)||same(draw('elsewhere'),next))
            throw Error('District isolation '+id)
          tested=true
        }
      }
    }
    return {...counts,tested}
  })
  assert(result.cuts&&result.tested)
  pass('Canvas alpha equivalence, original fallback, city draw and regional isolation',result)
},'game.html?survey=survey-vctydwtn')
