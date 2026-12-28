import {materials} from './blocks.mjs'
import {flat,low,repeat,roof} from '../author.mjs'
import {surface} from '../surfaces.mjs'

// The high addresses get separate gardens. The paired doors below the
// irrigation wall share a wash, then open onto the backs of the houses
// of the people who employ them. Eight homes in the same housing walk.
const table={...low,foot:[49,22]},chair={...low,foot:[20,10]},bed={...low,foot:[54,24],slope:-.25}
const rows=[
  ['radio','garden',17,9,'tiled','ash-white-corrugation',[
    ['bed','clean-bunk',.92,1.08,bed],['seat','lounge-chair',.88,3.58,chair],
    ['food','kitchen',2.76,.61,table],['set','radio-u',4.32,2,low],['book','reading-desk',3.88,3.54,table]],
    'set','Crystal radio','Every copper wire from the makeshift radio leads into the metal bedsprings for an antenna. A neat tag pinned to the pillow warns: DO NOT TURN MATTRESS.'],
  ['practice','parlour',16,16,'pink-marble','metal-roof',[
    ['bed','twin-beds-u',3.67,.98,bed],['wait','lobby',.63,2.74,chair],
    ['cup','basin',.75,.69,low],['desk','office-desk-long-side',3.78,3.31,table],
    ['cabinet','curio',2.08,.55],['screen','curtain',1.44,1.73,{...low,scale:.71}]],
    'desk','Retired dentist’s desk','A set of gold dentures serves as a paperweight on an official Council letter stamped DENIED across the bottom.'],
  ['wash','lodgings',-13,23,'plates','zinc',[
    ['bed','bunk',1,.99,bed],['heat','heater',3.31,2.96,chair],['mend','stores-of-linens',3.39,.62],
    ['hot','iron-spout',.72,2.38,chair],['rug','blanket',1.55,2.84,flat]],
    'hot','Leaking steam pipe','This hot pipe makes the plaster walls sweat all night. Someone painted tiny open mouths underneath the spots where the water drips.'],
  ['nest','casal',-7,23,'pavers','corrugation',[
    ['bed','field-bed',3.13,1.24,bed],['pan','pot-stove',.64,.82,chair],
    ['cook','kitchen',1.72,.69,table],['cot','bedroll',.77,2.47,bed],['mat','rush-mat',2.43,2.78,flat]],
    'cot','Servant child’s bedroll','Three smooth pebbles are lined up on the floor like an audience facing an old work glove with two button eyes sewn onto it.'],
  ['glaze','garden',-1,22,'tiled','ash-white-corrugation',[
    ['bed','clean-bunk',1.07,3.19,bed],['desk','ceramic-sinks',3.6,.77,table],
    ['rack','jars',4,2.25,chair],['firing','pot-stove',.89,.65,chair],['tray','low-table',3.95,3.44,table]],
    'rack','Custom clay mugs','Every ceramic mug on the rack is thrown with two big handles for shaky hands, tagged with the names of elderly Citizens up on the terrace.'],
  ['signal','lodge',7,23,'warm-marble-cloud','metal-roof',[
    ['bed','partition-bed',3.54,1.08,bed],['desk','clean-desk',1.28,1.09,table],
    ['sit','stool',.74,2.1,chair],['soup','kitchen',4.11,2.89,chair],['board','files',2.54,.62,low]],
    'board','Study notes','Shorthand practice drills cover the backs of old Citizen dinner menus, including a surprising number of polite synonyms for lamb.'],
  ['parcel','bunkhouse',-7,31,'staggered-pine-boards','rib',[
    ['bed','campbed',.98,1.37,bed],['food','pot-stove',3.63,.62,chair],['ash','ash-chair',1.13,2.71,chair],
    ['tools','lidded',4.38,2.11,chair],['paper','three-cartons',3.7,3.15,table]],
    'paper','Saved wrapping paper','Neatly flattened paper bags from Citizen Amenities sit stacked beside a ball of salvaged twine as big as a child’s head.'],
  ['first','garden',0,31,'rose-inlay','ash-white-corrugation',[
    ['bed','twin-beds-u',1.41,1.11,bed],['meal','board-table',3.96,2.73,table],['hot','stove-burn',4.27,.67,low],
    ['rug','weave',2.44,3.94,flat],['gift','planter',.67,3.92,chair],['chair','padded',3.6,3.72,chair]],
    'gift','Potted sapling','A healthy young fruit sapling has been planted inside the cracked combat helmet of a Vault City security guard.']]
export const houseKeys=rows.map(([id])=>id)
export function terrace(b,post){
  const s=surface(b)
  for(let j=27;j<31;j++)s.row(-15,j,30,j===27||j===30?'brick-median':'pavers')
  for(const i of [-9,-8,5,6]){
    s.run(i,21,16,i===5||i===-8?'paved-walk':'pavers')
  }
  for(let j=14;j<16;j++)s.row(12,j,10,'pavers')
  for(let j=22;j<37;j++)s.row(14,j,3,'wild-lawn')
  for(let j=31;j<=34;j++)s.row(7,j,6,'wild-lawn')
  for(const [id,template,x,y,floor,top,stock,obj,label,caption] of rows){
    b.block(id,template,x,y,{...materials.civic,floor,roof:top,stock})
    b.story(id+'-'+obj,label,caption)
    const item=b.get(id+'-lid-1-1')
    b.on(id+'-vent',id==='radio'?'bent-mast':floor==='plates'?'vent-stack':'duct',x+1.62,y+1.43,
      {bundle:id,group:item.group,...roof({scale:id==='radio'?1:.69})})
  }
  b.wall('orchard-wall',-14,22,'u',[...repeat('stonework',3),2,...repeat('stonework',2)])
  b.wall('income',14.01,16.5,'v',repeat('twin-rail',5))
  b.on('low-drain','ceramic-sinks',-10.97,30.61,low)
  b.on('linen','shirt-pole',-12.61,30.51)
  b.on('bin','supply-plinth',-.71,31.81,low)
  b.on('relief','hall-bench',13.61,27.43,low)
  b.on('tooth','bare-fountain',14.94,23.6,low)
  b.story('low-drain','Communal wash trough','The hot tap scalds at one end and the cold line runs icy at the other; right in the middle, the soapy water settles to lukewarm.')
  for(let i=0;i<4;i++)b.on('pear-'+i,'garden-tree',8+.98*i,31.33+(i%2)*2.38)
  for(const [i,u,v] of [[0,-7.48,27.68],[1,6.77,30.19],[2,15.3,15.81]])b.lamp('pier-'+i,u,v,'court-lamp')
  post(b,'seams','Bernice','Skirt',-8.16,29.82,'Washer',
    '“Once a week the laundry gets mixed up, and the Vault doctors walk out wearing our coarse servant shirts. Doesn’t last long, but it’s nice while it does.”')
  post(b,'canal','Alfonso','Peasant',12.23,28.33,'Retired inspector',
    '“I knew who lived where when we all drew water at one tap.”',{appearance:'B'})
}
