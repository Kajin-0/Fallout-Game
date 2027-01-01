// Shared, closed request language. Labels are presentation, never arguments.
export const version=1
const families=[
  ['terrain','Terrain',227404,false,[
    ['road','Desert road'],['wood','Woodland'],['rock','Rocky ground'],['yard','Yard'],['bank','Bank']]],
  ['plan','Room networks',271501,true,[
    ['A','Branching intake'],['B','L-shaped wing'],['C','Open work yard'],['D','Enclosed court'],
    ['home','Wrapped home'],['shop','Shop & deliveries'],['workshop','Branching workshop'],
    ['street','Mixed street'],['ladder','Workshop & cellar · ladder'],['stairs','Workshop & cellar · stairs']]],
  ['building','Timber bays',271501,true,[
    ['home','Home'],['shop','Shop'],['workshop','Workshop'],['compound','Compound']]],
  ['cellar','Original workshop',271501,true,[['ladder','Ladder cellar'],['stairs','Stair cellar']]],
  ['settlement','Single district · experimental',271101,false,[
    ['hamlet','Dryland hamlet'],['mine','Mining camp'],['caravan','Caravan stop']]]
]
export const capabilities=Object.freeze(families.flatMap(([family,group,seed,library,items])=>
  items.map(([key,label])=>Object.freeze({recipe:family+'/'+key,label,group,seed,library,
    maps:family==='cellar'||family==='plan'&&['ladder','stairs'].includes(key)?2:1}))))
export function specification(input){
  if(!input||Object.getPrototypeOf(input)!==Object.prototype||
     Object.keys(input).sort().join()!=='recipe,seed,version'||input.version!==version)
    throw Error('Use a version 1 specification with only recipe and seed.')
  const {recipe,seed}=input
  if(!capabilities.some(c=>c.recipe===recipe))throw Error('Unsupported Location Builder preset.')
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Use an integer seed from 0 to 4294967295.')
  return {version,recipe,seed}
}
