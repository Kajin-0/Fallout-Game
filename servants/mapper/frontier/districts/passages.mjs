// Topology is a contract with the original authority, including the
// conditional stair, arrest, hearing, hidden descents and road departure.
// Moving a landing in the editor never grants a new permit.
export const streets={
  processingGate:'processing-apron',outerCourtyard:'outer-court',processingAnnex:'annex',
  stacksTenements:'stacks',maintenanceTunnels:'mains',vcDowntown:'citizens',vcCouncil:'plaza',
  vcCouncilChamber:'chamber',vcSpittoon:'tavern',vcMaintenance:'service',vcVault8:'medbay',
  vcOverflowCistern:'overflow',vcPerimeterRidge:'ridge',vcGarden:'gardens',vcOrchard:'diversion',
  vcAmenities:'shops',vcAllocation:'assignments',vcLaboratory:'lab'
}
// Existing green grids use the script's actual carpet and pushback.
// Survey marks on scripted links show the physical object to approach.
export const lanes=[
  ['processingGate','outerCourtyard'],['processingGate','stacksTenements'],
  ['outerCourtyard','stacksTenements'],['outerCourtyard','vcDowntown'],['vcDowntown','vcCouncil']]
export const desks=[
  ['processingGate','processingAnnex','hatch','hatch'],
  ['stacksTenements','maintenanceTunnels','cellarHatch','stacksLadder'],
  ['processingAnnex','maintenanceTunnels','pump','annexLadder'],
  ['maintenanceTunnels','vcOverflowCistern','cisternDoor','cisternExitDoor'],
  ['outerCourtyard','vcPerimeterRidge','ridgeTrailProp','ridgeExitTrail'],
  ['outerCourtyard','vcSpittoon','spittoonDoor','spittoonExitDoor'],
  ['vcDowntown','vcVault8','vault8Gate','vault8ExitDoor'],
  ['vcDowntown','vcMaintenance','maintenanceDoor','maintExitDoor'],
  ['vcCouncil','vcCouncilChamber','auctionPodium','chamberExitDoor']]
export const extensions=[
  ['outerCourtyard','vcOrchard',[1928,772],[171,1195]],
  ['vcDowntown','vcGarden',[2512,361],[220,1210]],
  ['vcDowntown','vcAmenities',[1704,1367],[842,223]],
  ['vcDowntown','vcAllocation',[123,485],[2489,525]],
  ['vcVault8','vcLaboratory',[1325,700],[202,1105]]]
export function checkTown(drafts){
  const pages=new Map(drafts.map(m=>[m.district,m]))
  if(pages.size!==Object.keys(streets).length||pages.size!==drafts.length)
    throw Error('Restore all the city districts in the F05 project.')
  for(const [zone,id] of Object.entries(streets)){
    const map=pages.get(zone)
    if(map?.id!==id)throw Error('Missing district '+id)
    const pairs=[...lanes,...desks,...extensions].filter(([a,b])=>a===zone||b===zone)
    if(map.exits.length!==pairs.length)throw Error('Check district links on '+id)
    for(const [a,b] of pairs){
      const other=pages.get(zone===a?b:a)
      const matches=map.exits.filter(e=>e.to===other?.id)
      const spec=desks.find(([u,v])=>a===u&&b===v)
      const host=spec?.[a===zone?2:3]
      if(matches.length!==1||matches[0].host!==host||matches[0].crossing!==(host?'action':lanes.some(([u,v])=>a===u&&b===v)?'carpet':'lane')||!other.exits.some(e=>e.to===id&&e.id===matches[0].target&&e.target===matches[0].id))
        throw Error('Restore the return link between '+a+' and '+b)
    }
  }
  return pages
}
