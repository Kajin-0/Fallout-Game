import {door,light,look,low,flat,narrow,roof,stock,repeat,strut,use} from '../author.mjs'
import {ward,heavy,cool} from '../settlement.mjs'

// Keep the foot track on the upstream edge of the crossing. When the
// crew strips the wagon planks, a person can still walk across the tie.
const ford=(u,v,dx,dy)=>({
  solid:true,sight:false,channels:{light:0,cover:0,damage:false,shot:false,interact:false,sound:0},
  footprints:[{poly:[[u,v],[u+dx,v],[u+dx,v+dy],[u,v+dy]].map(([a,b])=>[96*a+64*b,48*b-24*a])}]
})
export function creek(root,reg){
  const b=ward(root,reg,'modoc','creek','Modoc · Spindle creek',3488,1896)
  b.wear(227606,(u,v,n)=>{
    if(v>=11&&v<14)return u>=2&&u<5?'broken-slat':n>.2?'dust':'beige-rut'
    if(u>=2&&u<5)return 'green'
    if(u===1)return 'pool-side'
    if(u===5)return n>.22?'grit':'wear'
    if(v>=16&&v<20&&u>6)return v%2?'tread':'wild-lawn'
    if(v===8&&u<1)return 'tread'
    return n<.16?'grit':'loam'
  })
  b.wall('down',2,14,'u',[...repeat('round-rail',3)])
  b.wall('up',2,11,'u',['wire-corral','wire-corral'])
  b.wall('pen',-5,10,'u',repeat('wire-corral',3))
  b.wall('bottom',-5,10,'v',repeat('split-corral',3))
  b.wall('tail',-5,13,'u',repeat('wire-corral',2))
  b.lay([
    ['wet','green-reeds',2.07,8.98,ford(.08,-19,2.7,20.76)],
    ['lower','green-reeds',4.64,16,ford(-2.49,-1.84,2.7,20)],
    ['plank','timber-post',1.79,10.69,{...narrow,landmark:'Plank crossing',
      ...use('Crossing crew','Mark the wide wagon planks to pull tonight; the narrow foot beam stays put.','m-plank','Check')}],
    ['planks','split-wood',1.29,14.87,{...flat,...use('Short plank','A loose bridge timber with nail holes still sticky with black tar.','m-planks','Inspect')}],
    ['wire','rope-end',1.06,11.06,strut(6)],['anchor','timber-post',5.29,10.8,narrow],
    ['lantern','oil-light',5.24,10.79,{...strut(69),...light(.77,195)}],
    ['bend','sunk-wheel',6.6,15.58,{...low,landmark:'Truck lane',...use('Soft lane','Heavy truck tracks swerve wide around a deceptive patch of green mud.','m-scout','Study')}],
    ['sink','green-bush',7.15,15.23,narrow],['maple','garden-tree',6.51,6.77,narrow],
    ['reed','pointed',5.08,8.73,flat],['tuft','green-reeds',2.03,17.19,flat],['rust','weeds-rust',1.88,14.84,flat],
    ['split','pilot-valve',6.09,17.52,{...low,...look('Water turn','A twist of red yarn is knotted to the sluice wheel — Nettie’s household gets a full irrigation turn every sixth morning.')}],
    ['pipe','feed-pipe',6.82,17.88,low],['spring','well-board',8.11,18.07,low],
    ['team','team-ox',-2.73,11.62,low],['tarp','tip-wagon',.01,10.23,
      {...low,...look('Filter cloth','Half the canvas is still bright white; the soaked half shows just how muddy Spindle Creek runs.')}],
    ['spill','wheel-set',1.31,8.77,heavy],['load','three-cartons',-.71,8.17,low],
    ['cab','toolchest',-1.66,13.76,stock('Tool box','A tub of wagon grease, coiled twine, and a boot knife snapped clean at the hilt.')],
    ['fire','camp-coals',-.62,15.36,{...flat,...light(.89,157)}],['cot','bedroll',-1.74,16.05,flat],
    ['path','watch-crossing',11.12,10.38,{...narrow,landmark:'Patrol road'}],
    ['red','fair-flags-u',5.71,9.88,strut(82)],['elm','orchard',.15,6.84,narrow],
    ['crop','crop-ears',9.71,17.39,flat],['late','crop',10.71,17.38,flat],
    ['bride','handcart',8.86,9.86,{...low,...look('Bride’s effects','A paper rose stuck in a jam jar, beside a pair of boots with one good sole left between them.')}]
  ])
  b.m.variations=[{flag:'m-lifted',tiles:{'2,12':'green','3,12':'green','4,12':'green',
    '2,13':'green','3,13':'green','4,13':'green'},extend:'lower',poly:ford(-2.49,-4,2.7,2.25).footprints[0].poly}]
  b.lay([
    ['stack-east','split-wood',5.56,14.2,{...flat,effectFlag:'m-lifted'}],
    ['stack-west','split-wood',1.23,14.31,{...flat,effectFlag:'m-lifted'}]
  ])
  b.spawn(-2.71,13.76)
  b.at('m-artie','Artie Delvecchio','Northbound freight','Jacket',.19,12.06,'m-artie',{appearance:'A',dir:3})
  b.resident('m-sam','Sam Hope','Groom','Peasant',5.62,9.74,
    '“I wrote down my whole wedding speech on paper, then dropped it straight in the creek. Reel me out another yard of fence wire, would you?”',{appearance:'B',dir:1})
  b.resident('m-net','Nettie','Bride','PrimitiveFemale',6.93,9.86,
    '“I fished his speech back out with the hay rake. Gonna make him recite it anyway — Sam’s always liked a second chance.”',{dir:4})
  b.resident('m-lee','Pearl','Filter maker','Vest',.12,13.62,
    '“I could stitch a bullet hole shut in this filter cloth, no problem — can’t do a damn thing for a brahmin hoofprint.”',{dir:5})
  return b
}

export function patrol(root,reg){
  const b=ward(root,reg,'modoc','patrol','Modoc · Highway Patrol',3088,1728)
  b.wear(227535,(u,v,n)=>{
    if(v>=11&&v<16)return v===13?'median':v===15?(n>.54?'grit-end':'curb'):v===11?'edge':'road'
    if(v===10||v===16)return 'shoulders'
    if(v>4&&v<10&&u>=0&&u<9)return 'chipped'
    return n>.74?'grit':'loam'
  })
  const station=b.room('radio',1,4,6,5,{name:'Traffic room',style:'brick',roof:'cast-path',floor:'pavers',plan:{
    front:['common-brick-u','common-brick-u',door('brick-entry','Watch room'),'brick-vent',...repeat('common-brick-u',3)],
    right:['common-brick','common-brick','common-brick','common-brick','common-brick']}})
  station.list([
    ['antenna','bent-mast',4.82,1.11,roof()],['duct','vent-stack',1.21,.92,roof({scale:.71})],
    ['desk','radio-u',1.41,.97,{...low,...cool(169,.74)}],['cot','field-bed',4.74,3.36,low],
    ['badge','old-logo',3.23,5,{...strut(108),cutaway:true,scale:.65}],
    ['evidence','comm-box',4.43,.86,{...narrow,landmark:'Survey party',
      ...use('Seal press','The plaster wall gives slightly when you lean your weight against it.','m-evidence','Search')}],
    ['cuff','blanket',3.26,1.92,flat],['chair','worn-chair',1.17,2.26,narrow],
    ['gear','trunk',.69,3.84,stock('Old kit','A brass handbell wrapped in an undershirt, sitting on six years of pre-war arrest ledgers.',{bag:{flare:1}})]
  ])
  b.wall('prop',9,6,'u',['scrap',2,'tin'])
  b.wall('return',9,6,'v',['braced',1,'rust'])
  b.lay([
    ['stairs','sheet-stairs',3.13,9.57,{...flat,landmark:'Highway stairs',
      ...use('Patrol stairs','Muddy tracks show two pairs of boots going up — and only one pair coming down.','m-stairs','Check')}],
    ['lit','square-lamp',5.76,9.39,{...narrow,...light(.7,192)}],
    ['bar','staff-car',-.45,10.62,{...heavy,...look('Patrol car','The officer’s ticket book still holds every single citation — somebody ripped out all the carbon sheets.')}],
    ['booth','ruined-column',10.34,7.21,narrow],['post','split-wood',10.19,9.02,flat],
    ['pit','shavings',11.61,7.66,flat],['pile','car-door',12.13,8.98,low],
    ['brake','tyre',-2.92,10.17,flat],['stump','palm-stump',.09,5.31,narrow],
    ['patrol','sandbags-v',1.09,16.31,low],['patrol2','sandbags-v',4.42,10.3,low],
    ['ash','camp-coals',2.13,17.14,{...flat,...light(.52,177)}],
    ['pan','bedroll',2.96,18.01,flat],['salvage','slat-case',4.57,16.78,low],
    ['mile','way-board',10.01,16.51,narrow],['snag','snag',-2.04,17.23,narrow]
  ])
  b.spawn(-3.62,12.91)
  b.resident('m-hodge','Hodge','Tire buyer','LongHairJacket',2.49,15.95,
    '“Woke up this morning with a two-cap tire on a three-cap rim and some fella in a uniform strolling off with my jack. Where the hell’d he find a clean uniform out here?”')
  return b
}
