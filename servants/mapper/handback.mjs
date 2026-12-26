// A resident returns to a single home record. The district's equipment
// handover settles loans first. Magazines belong to a unique weapon type,
// never to a second copy of the same gun.
export function settleLoans(cp){
  const bag=cp.bag
  if(!bag)return
  for(const [gun,mag] of Object.entries(cp.weapons||{})){
    if(!mag?.rounds||!mag.ammoType)continue
    // Keep a personal sidearm loaded when it will still be carried.
    if((bag[gun]||0)>(cp.playerGiven?.[gun]||0)&&
       (gun===cp.weapon||gun===cp.defaultWeapon)&&!cp.playerGiven?.[mag.ammoType])continue
    bag[mag.ammoType]=(bag[mag.ammoType]||0)+mag.rounds
    mag.rounds=0
  }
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
  for(const [id,m] of Object.entries(cp.weapons||{}))if(id!==weapon&&m?.rounds&&m.ammoType)
    loot[m.ammoType]=(loot[m.ammoType]||0)+m.rounds
  const mag=cp.weapons?.[weapon]
  return {hp:cp.hp,loot,caps:cp.caps,weapon,rounds:mag?.rounds||0,
    _roundsFor:weapon,fieldAmmo:mag?.ammoType||null}
}
