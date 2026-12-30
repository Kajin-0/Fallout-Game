// The same room descriptions feed the construction palette and town plans.
// Local IDs survive stamping, so a functional counter or fixture can be
// bound by the author after selecting a building. No stock or people here.
import {rooms} from './rooms.mjs'
import {landmarks} from './addresses.mjs'
import {part} from '../../construction.mjs'
import {ensure} from '../../project.mjs'
import {flat,low,narrow} from '../fixtures.mjs'

const shell=(name,floor,roof,back,returning,trim,end,opening,window)=>
  ({name,floor,roof,back,returning,trim,end,opening,window})
export const materials={
  civic:shell('Civic','pink-marble','ash-white-corrugation','stonework','cast-end','post-u','sandstone-v','inside-door','brick-grate-u'),
  vault:shell('Vault-Tec industrial','alloy','metal-roof','port-light','shadow-v','sockets-u','sockets','mint-portal','view-u'),
  security:shell('Municipal security','tiled','iron-grid-sheet','plating','riveted-porthole','tin','zinc-v','service-door','port-light'),
  earth:shell('Adobe','terracotta','crimson','stonework','brick-grate','rounded-reveal','clay-header-edge','arch','brick-grate-u'),
  patch:shell('Salvage metal','patchwork','corrugation','scrap','braced','patch','rust','frame','lattice'),
  trade:shell('Prewar commercial','red-tiles','ridge-bend','shutter','shutter-v','bronze-return','bronze-trim','service-door','lattice'),
  home:shell('Prewar residential','staggered-pine-boards','shingles','boards','boards-end','boards','timber-side','board-door','lattice'),
  farm:shell('Agriculture','old-threshing-floor','pine-roof','boards','boards-end','boards','boards-end','board-door','lattice'),
  mine:shell('Mining','cinders','dark-steel-panel','seam-u','braced','siding','timber-joint','yellow-hoist-gate','lattice'),
  plant:shell('Nuclear','steel-line','rib','lab-control','plating-v','sockets-u','cable-v','lit-portal-u','port-light'),
  road:shell('Transport','cement','zinc','rivets','shutter-v','tin','cross','freight','port-light'),
  ruin:shell('Ruins and wilderness','broken-slat','split-upper-batten','scrap','blind','tin','broken-freestone','tin-bay','blast-hole-u')
}
const cot={...low,foot:[57,27],slope:-.25}
const small={...low,scale:.81}
const desk={...low,foot:[54,23]}
const chair={...low,foot:[19,10]}
const shelf={foot:[46,19]}
const bin={...narrow,foot:[27,14]}
const counter={...low,foot:[74,27]}

// Keep the central 2×2 clear to allow a resident and a crossing. Large
// house fixtures sit at the far side of the room, clear of the near wall.
export const plans={
  hearing:['civic','Public hearing room',6,5,[
    ['bench','clean-steel-desk',3.85,1.37,desk],['secretary','office-executive-chair',4.25,.52,chair],
    ['seal','files',5.3,.71,bin],['gallery','hall-bench',1.16,2.86,desk],
    ['podium','podium',3.81,3.47,bin],['plant','planter',.69,.86,bin]]],
  waiting:['civic','Consulting rooms',5,4,[
    ['screen','curtain',1.53,1.61,{...narrow,scale:.76}],['couch','exam-bench',1.25,.72,cot],
    ['desk','clean-desk',3.87,1.91,desk],['sink','basin',4.3,.67,bin],['queue','lobby',1.02,2.8,small]]],
  garden:['civic','Terrace house',5,5,[
    ['bed','clean-bunk',.97,1.26,cot],['plant','planter',.74,3.74,bin],['dresser','curio',2.52,.48,shelf],
    ['meals','low-table',3.63,2.9,desk],['seat','lounge-chair',4.23,2.08,chair],
    ['stove','kitchen',4.21,.65,shelf],['rug','weave',2.4,3.88,flat]]],
  ward:['vault','Isolation ward',6,4,[
    ['bed','clean-bunk',1.21,.86,cot],['monitor','monitor-wheel',2.45,.58,small],
    ['bedside','stretcher',1.11,2.35,cot],['screen','panel-end',4.14,.64,shelf],
    ['doser','steri-bin',5.38,1.94,bin],['cabinet','locker-with-steel-door',5.22,3.12,bin]]],
  inverter:['vault','Inverter room',5,4,[
    ['panel','console-back',1,.6,shelf],['pilot','switchboard',2.4,.54,shelf],['coils','spark-coils',4.22,1.15],
    ['spares','battery',4.28,2.55,bin],['mat','dark-runner',1.43,1.73,flat]]],
  guard:['security','Guard detail',4,4,[
    ['key','green-locker',.62,.59,bin],['radio','radio-u',1.52,.52,small],
    ['desk','metal-manager-desk',2.85,1.88,desk],['seat','padded',3.11,.8,chair],['post','grey-cage',.68,2,bin]]],
  property:['security','Property counter',6,4,[
    ['cage','steel-slat-barrier',1.62,1.74,shelf],['case','army-strongbox',.78,.6,bin],
    ['uniforms','stores-of-linens',3.83,.61,shelf],['things','age-worn-locker',5.12,.75,bin],
    ['return','l-shaped-tile-counter',4.82,2.41,counter]]],
  mess:['earth','Day kitchen',6,5,[
    ['oven','communal-stove',.94,.66,shelf],['wood','split-wood',.74,1.88,small],['sink','ceramic-sinks',2.62,.54,desk],
    ['racks','fruit-and-jars',5.11,.83,shelf],['board','plank-table',4.85,2.54,desk],['bench','empty-pew-u',4.54,3.6,desk]]],
  casal:['earth','Kiln worker’s home',4,4,[
    ['bed','striped-cot',.95,1.1,cot],['chest','lidded',.77,2.53,bin],['hob','pot-stove',3.38,.89,bin],
    ['basin','basin',3.35,2.29,small],['mat','rush-mat',2.41,2.69,flat]]],
  chapel:['earth','Meeting house',6,6,[
    ['lectern','podium',3,1,bin],['bell','call-bell-standard',4.8,.63,narrow],
    ['rail','empty-pew-u',1.38,2.58,desk],['east','empty-pew-u',4.73,2.58,desk],
    ['rear','empty-pew-u',1.38,4.14,desk],['aisle','runner',3.1,3.03,flat]]],
  mender:['patch','Mending room',4,4,[
    ['machine','work-bench',1.13,.81,desk],['roll','school-linen-shelves',3.12,.77,shelf],
    ['tub','basin',.68,2.53,bin],['seat','backless',2.99,1.78,chair]]],
  bunkhouse:['patch','Split-shift bunkhouse',5,4,[
    ['bed','bunk',1,.81,cot],['fold','campbed',1.03,2.27,cot],['tools','trunk',2.41,.71,bin],
    ['wardrobe','locker',4.37,.74,bin],['food','pot-stove',4.13,2.57,bin]]],
  winder:['patch','Copper rewinding shed',5,5,[
    ['wind','windlass',1.18,1.12,shelf],['bobbin','reel',2.42,.72,bin],['snips','tool-bench',4.2,1.55,desk],
    ['scrap','rim',.92,2.98,small],['spool','reel-table',4.04,3.42,small],['oil','oil',1.31,1.72,flat]]],
  grocer:['trade','Provisioner',5,5,[
    ['bins','farm-stand',1.08,.74,shelf],['jars','fruit-and-jars',2.73,.74,shelf],
    ['shelf','personal-shelving-side',4.41,1.01,shelf],['trade','plaster-elbow-counter',3.92,2.93,counter],
    ['till','receipt',.78,2.65,bin]]],
  club:['trade','Back room tables',6,5,[
    ['cash','safe',.69,.69,bin],['seat','lounge-seat',2.17,.61,desk],['game','card-table',2.21,1.79,desk],
    ['cards','card-table',4.81,3.17,desk],['chair','leather-stool',4.79,2.21,chair],['music','jukebox',5.34,.59,bin]]],
  draught:['trade','Tap room',6,4,[
    ['bar','trade-line-right',1.58,1.72,counter],['beer','bottles',1.39,.61,small],['chair','stool',1.6,2.7,chair],
    ['table','painted-table',4.79,1.91,desk],['seat','worn-chair',4.98,2.88,chair],['cold','drinks-machine',5.34,.56,bin]]],
  lodgings:['home','Room by the week',4,4,[
    ['bed','mattress',1.12,.92,cot],['burner','heater',.81,2.37,bin],['tray','low-table',3.11,2.34,desk],
    ['basin','basin',3.39,.69,bin],['clothes','blanket',2.08,1.77,flat]]],
  parlour:['home','House with a front room',5,5,[
    ['bed','twin-beds-u',1.33,1,{...cot,scale:.9}],['chest','open-home-filing',3.9,.61,shelf],
    ['screen','screen',1.21,2.41,shelf],['couch','settee',.98,3.7,desk],
    ['table','table',3.7,2.59,desk],['oven','stove-burn',4.3,3.93,small]]],
  lodge:['home','Board over the stove',5,4,[
    ['bed','partition-bed',1.24,.91,cot],['meal','lunch',1.15,2.49,desk],['seat','seat',1.95,2.19,chair],
    ['stove','pot-stove',4.35,.71,bin],['tub','bathtub',4,2.31,small]]],
  seed:['farm','Seed drying barn',6,5,[
    ['stock','sacks',1.15,.88,shelf],['rack','racks',2.91,.69,shelf],['dry','pallets',.97,2.71,desk],
    ['sieve','prep-table',4.67,2.27,desk],['jars','can-stack',5.25,.77,bin],['bin','crate',4.96,3.66,bin]]],
  byre:['farm','Calving shed',6,4,[
    ['cow','team-ox',1.4,1.23,{...low,foot:[72,40]}],['feed','sacks',.97,2.89,small],
    ['vat','bucket-lid',4.43,.79,bin],['rack','heater-grate',5.37,2.08,small]]],
  croft:['farm','Canal keeper’s cottage',5,4,[
    ['bed','field-bed',1.14,1.19,cot],['spade','empty-box',.64,2.76,bin],
    ['stove','pot-stove',3.92,.94,bin],['stool','wooden-stool',3.63,2.46,chair],['bowl','basin',2.72,.63,bin]]],
  assay:['mine','Lamp and assay office',5,4,[
    ['samples','assay-sample-shelves',1.1,.65,shelf],['lamp','gas-rack',.81,2.04,bin],
    ['balance','tester',3.37,.78,small],['desk','clerk-rolltop',4.02,2.23,desk]]],
  hoist:['mine','Winding engine house',6,5,[
    ['winch','winder-wheel',1.22,.98,shelf],['coupling','iron-coupling',3,.7,small],
    ['drive','motor',4.66,1.06,shelf],['lever','lever',4.96,2.74,bin],['oil','oil',4.42,1.92,flat],
    ['ore','ore-carrier',1.12,3.27,desk]]],
  condenser:['plant','Condenser building',7,5,[
    ['cooler','heat-bank',1.29,1.18,shelf],['supply','standpipe',.8,2.97,bin],
    ['line','return-pair',3.24,.6,desk],['gauge','dial-panel-u',5.18,.69,shelf],
    ['control','switchboard',6.11,2.19,shelf],['leak','spill',2.14,1.64,flat]]],
  pile:['plant','Shielded instrument bay',7,6,[
    ['inlet','turbine-can',1.03,1.17],['bank','panel-end',2.43,.83,shelf],['hood','reactor-can',4.36,1.32,{scale:1.55}],
    ['shield','red-column',5.94,1.2],['desk','console-back',5.89,3.68,shelf],['counter','tester',1.17,3.84,small]]],
  weigh:['road','Haulage exchange',6,4,[
    ['pay','metal-manager-desk',1.08,1.67,desk],['seat','chair',1.42,.6,chair],['maps','dispatch-map-table',3.54,.91,desk],
    ['speaker','comm-box',5.4,.68,bin],['load','boxes-on-skid',4.99,2.69,shelf]]],
  bonded:['road','Bonded freight shed',7,5,[
    ['seal','bundled-merchandise',1.33,1.05,shelf],['count','depot-crates',3.55,.91,shelf],
    ['slats','spare-board-stock',.96,2.84,shelf],['spare','bundled-crates',5.7,2.18,shelf],
    ['weigh','jack',5.75,3.49,small]]],
  bolt:['ruin','Shored-up shack',4,4,[
    ['bed','bedroll',1.01,1.08,flat],['pack','empty-satchel',1.29,1.89,flat],
    ['fire','black-pot',3,.94,small],['fuel','split-wood',3.18,2.13,small]]],
  spring:['ruin','Abandoned pumphouse',5,4,[
    ['valve','rotary-pump',1.22,.93,shelf],['pipe','bend-pipe',1.2,2.14,small],
    ['earth','loose-ironstone',4.18,2.48,small],['unit','damaged-mechanism',3.97,.89,shelf]]],
  ...landmarks,
  ...rooms
}

// A front opening always consumes its registered span. Use an exact closing
// panel for the remainder. Roof and both near elevations share one cutaway.
export function building(reg,id,changes={}){
  const [family,name,width,depth,stock,finish]=plans[id]
  const skin={...materials[family],...finish,...changes}
  const model={id:'block-'+id,name,family:skin.name,size:[width,depth],objects:[],floor:[]}
  const shell={group:'shell'}
  function place(k,proto,u,v,attrs={}){
    ensure(reg.has(proto)&&!reg.get(proto).legacyIssue,'Missing part '+proto+' in '+id)
    model.objects.push(part(k,proto,u,v,{...shell,...attrs}))
  }
  for(let i=0;i<width;i++)for(let j=0;j<depth;j++){
    const inlay=skin.inlay?.find(([x,y])=>i===x&&j===y)
    model.floor.push([i,j,inlay?.[2]||skin.floor])
    place('lid-'+i+'-'+j,skin.roof,i,j)
  }
  const edge=(side,unit,cap,length,start=0,end=length)=>{
    const along=side==='back'||side==='front',near=side==='front'||side==='left'
    let offset=start
    while(offset<end){
      const proto=offset+reg.get(unit).span<=end?unit:cap
      const p=reg.get(proto)
      ensure(p.axis===(along?'u':'v')&&offset+p.span<=end,'Bad wall return on '+id)
      place(side+'-'+offset,proto,along?offset:side==='left'?0:width,along?side==='front'?depth:0:offset,{cutaway:near})
      offset+=p.span
    }
  }
  const span=reg.get(skin.opening).span
  const offset=skin.at??Math.floor((width-span)/2)
  const window=reg.get(skin.window)
  const aperture=skin.window==='blast-hole-u'?{channels:{sight:false,shot:false,cover:.44}}:{}
  edge('back',skin.back,skin.trim,width)
  edge('right',skin.returning,skin.end,depth)
  edge('left',skin.returning,skin.end,depth)
  edge('front',skin.back,skin.trim,width,0,offset)
  place('porch',skin.opening,offset,depth,{cutaway:true,label:'Door',door:{open:!skin.closed}})
  const last=width-offset-span
  if(last>=window.span){
    place('glass',skin.window,offset+span,depth,{...aperture,cutaway:true})
    edge('front',skin.back,skin.trim,width,offset+span+window.span)
  }else edge('front',skin.back,skin.trim,width,offset+span)
  for(const [k,p,u,v,fields] of skin.stock||stock)place(k,p,u,v,fields)
  return model
}
export function collection(reg){
  if(!reg.has('tied-track'))return []
  return Object.keys(plans).map(id=>building(reg,id))
}
