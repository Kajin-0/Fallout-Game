import {brief,plain} from './location-brief.mjs'
// Shared, closed request language. Labels are presentation, never arguments.
export const version=1
const families=[
  ['site','Building and surroundings',271501,true,[
    ['paved','Paved street'],['crossroads','Paved crossroads'],['yard','Service yard'],
    ['dirt','Dirt junction'],['rock','Rocky wilderness'],['wood','Woodland']]],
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
export const siteOptions={
  brief:{D:'Enclosed court',shop:'Shop & deliveries',workshop:'Branching workshop',home:'Wrapped home'},
  upkeep:{kept:'Kept',patched:'Patched',vacant:'Abandoned'},
  time:{day:'Day',night:'Night'}
}
export const defaults=()=>({brief:'D',upkeep:'kept',time:'day'})
export function specification(input){
  if(plain(input)&&input.version===2)return brief(input)
  if(!input||Object.getPrototypeOf(input)!==Object.prototype||
     input.version!==version)
    throw Error('Use a version 1 specification with a recipe and seed.')
  const {recipe,seed}=input
  if(!capabilities.some(c=>c.recipe===recipe))throw Error('Unsupported Location Builder preset.')
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Use an integer seed from 0 to 4294967295.')
  const spec={version,recipe,seed}
  if(recipe.startsWith('site/')&&Object.hasOwn(input,'site')){
    const {site}=input
    if(!site||Object.getPrototypeOf(site)!==Object.prototype||Object.keys(site).length!==3||
      Object.entries(siteOptions).some(([k,choices])=>!Object.hasOwn(site,k)||typeof site[k]!=='string'||!Object.hasOwn(choices,site[k])))
      throw Error('Choose a supported building, upkeep and time.')
    spec.site={brief:site.brief,upkeep:site.upkeep,time:site.time}
  }
  if(Object.keys(input).length!==Object.keys(spec).length)throw Error('Unexpected specification fields.')
  return spec
}
