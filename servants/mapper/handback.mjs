// A resident returns to a single home record. Loaded loans go back
// intact. Only loose rounds still in the pack count as outstanding ammo.
export function settleLoans(cp){
  const bag=cp.bag
  if(!bag)return
  // The general handover also supports old district hires with an
  // implicit loan. Local recruits always have an explicit inventory.
  for(const k of ['customWeapon','customArmor']){
    const item=cp[k]
    if(item&&(!cp.playerGiven?.[item]||!bag[item]))cp[k]=null
  }
  if(!cp.customArmor)cp.armor=null
}
export function formerCompanion(cp){
  const loot=Object.fromEntries(Object.entries(cp.bag).filter(([,n])=>n>0))
  const weapon=[cp.weapon,cp.defaultWeapon].find(id=>id&&loot[id])||null
  const stowed=Object.fromEntries(Object.entries(cp.weapons||{}).filter(([id])=>id!==weapon&&loot[id]))
  const mag=cp.weapons?.[weapon]
  const kept={}
  for(const key of ['maxHP','natural','training','partyDoses','effects','crippled','lastDamage','prone','koUntil','stun',
    'grudge','accidents','armor','customArmor','defaultSkin','powerArmorTrained','attackWho','weaponPref','burstPref',
    'runAway','chemPref','distance','tactic','skill','skills','apMax','strength','ac','dt','dr'])
    if(cp[key]!=null)kept[key]=structuredClone(cp[key])
  return {...kept,...(cp.natural?{formerMember:true}:{}),hp:cp.hp,loot,caps:cp.caps,weapon,rounds:mag?.rounds||0,
    ...(Object.keys(stowed).length?{weapons:stowed}:{}),...(mag?.attachment?{attachment:true}:{}),
    ...(cp.extraLoads?{extraLoads:cp.extraLoads}:{}),
    _roundsFor:weapon,fieldAmmo:mag?.ammoType||null}
}
