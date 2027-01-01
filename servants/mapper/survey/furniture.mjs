// A signed native assembly carries its own invisible stops. These are
// movement pins only. Wall pins remain on the map, even at shared stops.
const faces=[[-84,0],[-42,-32],[42,-32],[84,0],[42,32],[-42,32]]
const check=(ok,why)=>{if(!ok)throw Error('Furnishing: '+why)}
const pair=h=>Array.isArray(h)&&h.length===2&&h.every(Number.isInteger)
const all=(a,n)=>Array.isArray(a)&&a.length<=n&&a.every(pair)&&new Set(a.map(String)).size===a.length
const key=([x,y])=>x+','+y
export function defaults(proto,stops,bearing=null){
  return {version:1,proto,orientation:0,base:{stops,bearing,faces:faces.map(h=>[...h])}}
}
export function effective(o){
  const f=o.fitting
  return f&&(f.override?{...f.base,...f.override}:f.base)
}
export function validateFitting(o,p,map){
  const f=o.fitting
  check(map.survey&&!map.survey.source&&p.survey&&p.layer==='props'&&o.solid&&
    !o.offset&&!o.scale&&!o.foot&&!o.footprints&&!o.multiHex&&!o.channels&&!o.door&&!o.contactEnd&&
    !o.onRoof&&!o.cutaway&&f?.version===1&&f.proto===o.proto&&f.orientation===0,'unsupported course')
  check((o.y%32===0)&&((o.x-75-42*((o.y/32)&1))%84===0),'off lattice')
  if(f.override!==undefined)check(f.override&&Object.getPrototypeOf(f.override)===Object.prototype&&
    Object.keys(f.override).every(k=>['stops','bearing','faces'].includes(k)),'unknown override')
  for(const g of [f.base,effective(o)]){
    check(all(g?.stops,18)&&g.stops.every(([x,y])=>(x||y)&&Math.abs(x)<=252&&Math.abs(y)<=128&&
      x%42===0&&y%32===0&&(x/42+y/32)%2===0),'bad stop')
    check(g.faces?.length&&all(g.faces,6)&&g.faces.every(h=>faces.some(s=>key(h)===key(s))),'bad work face')
    const b=g.bearing
    check(b===null||pair(b)&&b[0]!==0&&g.stops.some(h=>key(h)===key(b)),'bad depth bearing')
    check(f.base.stops.every(h=>g.stops.some(a=>key(h)===key(a))),'native stop removed')
  }
}
export function stops(o){
  return (effective(o)?.stops||[]).map(([dx,dy])=>{
    const j=(o.y+dy)/32
    return [(o.x+dx-75-42*(j&1))/84,j]
  })
}
export function workSide(o,c){
  return !o.fitting||effective(o).faces.some(([x,y])=>o.x+x===c.x&&o.y+y===c.y)
}
