// A private installer may supply the *unplayed* editor document. Keep the
// digest next to the matching kit. No saved game, mutable page or decoded
// project is cached, even when a player changes games in the same window.
const copies=new WeakMap()
export function preparedKit(reg,base,hash){
  if(typeof hash!=='string'||!/^[0-9a-f]{64}$/.test(hash))return
  copies.set(reg,{base,hash})
}
export async function readOverlay(reg){
  const item=copies.get(reg)
  if(!item)throw Error('Missing private campaign kit')
  const r=await fetch(new URL('survey/bound.json',item.base))
  if(!r.ok)throw Error('Install the matching survey overlay or use the original campaign.')
  const patch=await r.json()
  if(patch.stock!==item.hash)throw Error('The campaign has changed. Rebuild the surveys first.')
  return patch
}

export async function readStock(reg){
  const entry=copies.get(reg)
  if(!entry||!globalThis.crypto?.subtle)return null
  const {base,hash}=entry
  const resp=await fetch(new URL('charter-'+hash+'.json',base))
  if(!resp.ok)throw Error('Missing starting project. Check the installation.')
  const buf=await resp.arrayBuffer()
  const actual=await crypto.subtle.digest('SHA-256',buf)
  const tag=Array.from(new Uint8Array(actual),b=>b.toString(16).padStart(2,'0')).join('')
  if(tag!==hash)throw Error('Damaged starting project. Check the installation.')
  return new TextDecoder().decode(buf)
}
