// A snapshot has an explicit clock and a construction epoch. Earlier
// snapshots predate the business and its underground card room.
export const eras=Object.freeze([
  ['works','01 · Motor works',4],
  ['collapse','02 · Collapse',4],
  ['refuge','03 · First shelters',4],
  ['boom','04 · Haulage boom',5],
  ['decline','05 · The failing mine',5]
].map(([id,label,maps],order)=>Object.freeze({id,label,maps,order})))

export function atEra(id){
  const e=eras.find(v=>v.id===id)
  if(!e)throw Error('Choose a supported construction era.')
  return e
}
export const latest=eras.at(-1).id
