import {atEra,eras,latest} from './loc02/eras.mjs'
import {conditionSet,conditions} from './loc02/conditions.mjs'
import {studies} from './loc02/benchmarks.mjs'
import {purposes} from './loc02/programs.mjs'
// LOC02 closed requests for both Mapper and the headless author. All distances
// on the brief are native floor squares. Positions in report paths are hexes.
export const profiles=Object.freeze([
  ['desert','wind_flat','Wind-flat','desert1.0'],
  ['desert','dry_wash','Dry wash','desert2.0'],
  ['desert','salt_pan','Salt pan','cardesrt.0'],
  ['desert','dune_ribs','Dune ribs','desert5.0'],
  ['desert','alluvial_fan','Alluvial fan','desert6.0'],
  ['rocky','rocky_valley','Rocky valley','klatrap.0'],
  ['rocky','high_saddle','High saddle','mountn1.0'],
  ['rocky','scree_bench','Scree bench','mountn3.0'],
  ['rocky','split_mesa','Split mesa','cave1.0'],
  ['rocky','ore_spurs','Ore spurs','mountn6.0'],
  ['woodland','spring_grove','Spring grove','argarden.0'],
  ['woodland','wood_margin','Wood margin','arvillag.0'],
  ['woodland','deadfall','Deadfall','klagraz.0'],
  ['woodland','green_ribbon','Riparian strip','argarden.0'],
  ['farmland','terraces','Farm terraces','kladwtwn.0'],
  ['farmland','grazing','Grazing common','klagraz.0'],
  ['farmland','kitchen_garden','Kitchen gardens','gecksetl.0'],
  ['farmland','fallow','Fallow ground','arvillag.0'],
  ['farmland','windbreaks','Windbreaks','ncr1.0'],
  ['industrial','ore_wash','Ore wash yard','geckjunk.0'],
  ['industrial','tank_beds','Tank beds','mbclose.0'],
  ['industrial','freight_siding','Freight siding','gecksetl.0'],
  ['industrial','breaker','Breaker yard','city2.0'],
  ['urban','civic_walk','Civic walk','vctycocl.0'],
  ['urban','row_lots','Row lots','denres1.0'],
  ['urban','market_ground','Market ground','ncr1.0'],
  ['urban','service_alley','Service alley','denbus1.0'],
  ['ruined','blasted_row','Blasted row','city2.0'],
  ['ruined','stripped_pad','Stripped yard','mbclose.0'],
  ['ruined','rubble_fan','Rubble fan','city1.0'],
  ['ruined','sunken_precinct','Sunken precinct','denbus2.0'],
  ['contaminated','leak','Leaking drum yard','rndtoxic.0'],
  ['contaminated','tailings','Tailing beds','geckjunk.0'],
  ['contaminated','sumps','Separated sumps','rndtoxic.0'],
  ['contaminated','drain','Broken drain','gecksetl.0'],
  ['underground','cave_floor','Limestone floor','klaratcv.0'],
  ['underground','ore_floor','Ore drift floor','depolva.0'],
  ['underground','tunnel_floor','Sewer floor','gecktunl.0'],
  ['underground','bunker_floor','Bunker floor','mbase12.1'],
  ['underground','vault_floor','Vault floor','vctyvlt.2']
].map(([family,id,label,source])=>Object.freeze({family,id,label,source})))

export const landscape=Object.freeze({version:2,recipe:'landscape/terrain',seed:271101,
  group:'Location studies',label:'Landscape & approaches',library:false,maps:1})
export const settlement=Object.freeze({version:2,recipe:'town/mine',seed:271101,profile:'rocky_valley',
  group:'Location studies',label:'Blackpit · four districts',library:false,maps:4,
  stages:Object.freeze([
    Object.freeze({id:'streets',label:'Streets and shells',maps:4,library:false}),
    Object.freeze({id:'architecture',label:'Buildings and cellar',maps:5,library:true}),
    Object.freeze({id:'interiors',label:'Interiors and yards',maps:5,library:true,conditions}),
    Object.freeze({id:'history',label:'Settlement history',maps:5,library:true,eras}),
    Object.freeze({id:'levels',label:'Lodging, cellar and mine',maps:8,library:true,era:'decline'}),
    Object.freeze({id:'residents',label:'Residents · 38 people',maps:8,library:true,era:'decline',population:38})
  ])})
export const building=Object.freeze({version:2,recipe:'parcel/build',seed:271101,
  group:'Location studies',label:'Building · by use',library:true,maps:1})
export const facility=Object.freeze({version:2,recipe:'facility/service',seed:271201,
  group:'Location studies',label:'Service lift · five levels',library:false,maps:5})
export const block=Object.freeze({version:2,recipe:'study/custom',seed:1,
  group:'Location studies',label:'New map · custom block',library:true,conditions,maps:1})
export const districts=Object.freeze(['terraces','rocky_valley','row_lots','wood_margin','wind_flat'])
export const layouts=Object.freeze(['settled','loose'])
export const choices=Object.freeze([block,landscape,settlement,building,facility,...studies])
export function insist(condition,message){
  if(!condition)throw Error(message)
}
export const plain=o=>!!o&&Object.getPrototypeOf(o)===Object.prototype
export const uint=n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff
export function closed(input,keys){
  insist(plain(input)&&Object.keys(input).every(k=>keys.includes(k)),'Unexpected location brief field.')
}
export function brief(input){
  insist(plain(input)&&input.version===2,'Use a version 2 brief.')
  const {version,recipe,seed,time='day',dressing=0}=input
  insist(uint(seed)&&uint(dressing),'Use unsigned 32-bit seed and dressing values.')
  insist(['day','night'].includes(time),'Choose day or night.')
  const layout=input.layout
  if(layout!==undefined)insist(layouts.includes(layout),'Choose settled or loose development.')
  if(recipe===block.recipe){
    closed(input,['version','recipe','seed','time','profile','purpose','conditions','layout','bunks','stockPen'])
    const {profile='terraces',purpose='workshop'}=input
    insist(districts.includes(profile)&&purposes.includes(purpose),'Choose a supported district and use.')
    const {bunks=0,stockPen=false}=input
    insist(Number.isInteger(bunks)&&bunks>=0&&bunks<=14,'Choose 0 to 14 additional beds.')
    insist(typeof stockPen==='boolean','Choose whether to require a stock pen.')
    return {version,recipe,seed,time,profile,purpose,layout:layout??'settled',conditions:conditionSet(input.conditions),
      ...(bunks&&{bunks}),...(stockPen&&{stockPen})}
  }
  if(recipe===facility.recipe||studies.some(s=>s.recipe===recipe)){
    const district=studies.some(s=>s.recipe===recipe&&s.surface)
    closed(input,['version','recipe','seed','time',...(district?['layout']:[])])
    return {version,recipe,seed,time,...(layout&&{layout})}
  }
  if(recipe===building.recipe){
    closed(input,['version','recipe','purpose','seed','time'])
    const {purpose}=input
    insist(purposes.includes(purpose),'Choose a supported building purpose.')
    return {version,recipe,purpose,seed,time}
  }
  if(recipe===settlement.recipe){
    const {stage='streets',profile=settlement.profile}=input
    const cap=settlement.stages.find(s=>s.id===stage)
    insist(cap&&profile===settlement.profile,'Unsupported district stage or profile.')
    closed(input,['version','recipe','seed','profile','stage','time','dressing',...(cap.conditions?['conditions']:[]),...(cap.eras||cap.era?['era']:[]),...(cap.population?['population','layout']:[])])
    if(cap.population)insist(input.population===undefined||input.population===cap.population,'This staffing plan requires '+cap.population+' residents.')
    if(cap.era)insist(input.era===undefined||input.era===cap.era,'This stage needs the late settlement.')
    return {version,recipe,seed,profile,stage,time,dressing,...(cap.conditions&&{conditions:conditionSet(input.conditions)}),
      ...(cap.population&&{population:cap.population,...(layout&&{layout})}),...(cap.era&&{era:cap.era}),...(cap.eras&&{era:atEra(input.era===undefined?latest:input.era).id})}
  }
  insist(recipe===landscape.recipe,'Unsupported version 2 recipe.')
  closed(input,['version','recipe','seed','profile','time','dressing','exclude'])
  const {profile,exclude=[]}=input
  insist(profiles.some(v=>v.id===profile),'Choose a supported terrain profile.')
  // Keep-out rectangles use inclusive local U,V coordinates. They prohibit
  // infrastructure and decoration. They never introduce invisible collision.
  insist(Array.isArray(exclude)&&exclude.length<=4&&exclude.every(r=>
    Array.isArray(r)&&r.length===4&&r.every(uint)&&r[0]<=r[2]&&r[1]<=r[3]&&r[2]<40&&r[3]<34),
    'Use up to four ordered rectangles in the 40 by 34 field.')
  return {version,recipe,seed,profile,time,dressing,exclude:exclude.map(r=>[...r])}
}
