// A name on the counter is distinct from a key on a saved roll.
// Never rename an actor ID, a death, a fee flag or a saved co-signature.
export const banker='Lenora Haskell'
export const bankKey='Voss'
export const signature=who=>who===bankKey?'Haskell':who
export const feeSlips='Haskell · dated recall and fee slips'
export const coolant='Haskell pays the coolant bill out of petty cash.'

// Old projects include their own editable copy of the lobby and Level 3.
// Upgrade only known stock captions. Preserve renamed actors, edits and IDs.
export function printedProject(p){
  if(p?.charter!==1||!Array.isArray(p.maps))return p
  const lobby=p.maps.find(m=>m?.id==='escrow')
  const agent=Array.isArray(lobby?.actors)&&lobby.actors.find(a=>a?.id==='voss')
  if(agent&&(agent.name==='Ina '+bankKey||agent.name==='Marjorie Haskell'))agent.name=banker
  if(p.tokens?.['bank-wire']==='Dated recall and fee slips')p.tokens['bank-wire']=feeSlips
  const ward=p.maps.find(m=>m?.id==='mortgage')
  const pump=Array.isArray(ward?.objects)&&ward.objects.find(o=>o?.action?.dialogue==='mortgage-pump')
  const line=p.dialogues?.['mortgage-pump']?.nodes?.start
  const old=bankKey+' pays the coolant bill out of petty cash.'
  if(pump?.examine===old)pump.examine=coolant
  if(line?.text===old)line.text=coolant
  return p
}

export function printedHistory(line){
  // Old terminal messages can survive in the Pip-Boy. Touch neither
  // free-form text nor a character who happens to have a similar name.
  return line.replace('Emergency handle · '+bankKey+'.','Emergency handle · '+signature(bankKey)+'.')
    .replaceAll('Ina '+bankKey,banker)
    .replaceAll('Marjorie Haskell',banker)
    .replace(bankKey+' pays the coolant bill out of petty cash.',coolant)
}
