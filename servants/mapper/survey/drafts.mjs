// Never retain sixty whole regional releases for a short edit history.
// A command replaces a document. Section text for unchanged pages is
// shared with the preceding command and materialized only on undo/compare.
export function sections(document,prior){
  const meta={...document,maps:null}
  const header=JSON.stringify(meta)
  const pages=document.maps.map((page,i)=>{
    const text=JSON.stringify(page)
    return text===prior?.pages[i]?prior.pages[i]:text
  })
  return {pages,header:header===prior?.header?prior.header:header,get text(){
    const result=JSON.parse(this.header)
    result.maps=this.pages.map(t=>JSON.parse(t))
    return JSON.stringify(result)
  }}
}

// A panel caption can identify several consecutive facets. Follow only
// reciprocal joins actually found in the local geometry. A lone panel
// or doorway gets a single stamp. No freehand mirroring.
export function course(a,p,reg,d,inside){
  const [x,y]=p.axis==='u'?[126,-32]:[84,64]
  const projection=(x*d.x+y*d.y)/(x*x+y*y)
  const side=projection<0?'before':'after'
  const parts=[{...a,proto:p.id}]
  let t=0
  while(p.course?.[side]&&parts.length<96){
    const [id,dx,dy]=p.course[side]
    const next=reg.get(id)
    if(!next?.survey||next.layer!=='walls'||next.opening||next.axis!==p.axis)break
    const along=Math.abs((dx*x+dy*y)/(x*x+y*y))
    if(!along||t+along*.68>Math.abs(projection))break
    a={x:a.x+dx,y:a.y+dy}
    if(!inside(a))break
    parts.push({...a,proto:id})
    t+=along
    p=next
  }
  return parts
}
