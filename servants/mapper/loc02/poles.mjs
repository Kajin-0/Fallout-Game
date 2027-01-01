// R01, installed turn zero. Power belongs to a separate ground marker.
// The frame-local glass and the registered two-step pool have different
// origins. Broken STRLIT5–7 carry only the visible and physical contact.
export const posts=Object.freeze([
  {art:'STRLIT1',source:[5/50,5/136],offset:[-126,-32],curb:'curb13',sample:'BROKEN1 17095/16696'},
  {art:'STRLIT2',source:[6/70,17/114],offset:[-126,32],curb:'curb08',sample:'NCR1 18712/18714'},
  {art:'STRLIT3',source:[55/61,5/127],offset:[126,-32],curb:'curb11',sample:'NCR1 20320/20318'},
  {art:'STRLIT4',source:[33/40,23/110],offset:[126,32],curb:'curb02',sample:'BROKEN1 18489/18688'},
  {art:'STRLIT5'},{art:'STRLIT6'},{art:'STRLIT7'}
].map((d,i)=>Object.freeze({...d,proto:'sv-s'+(228+i)+'-'+(291+i)})))
export function validateThrow(obj){
  const d=posts.find(p=>p.proto===obj.proto)
  const h=obj.lamp?.throw
  return !!d?.offset&&!obj.onRoof&&!obj.scale&&!obj.lamp.beam&&
    Array.isArray(h)&&h.length===2&&h.every((n,i)=>n===d.offset[i])
}
