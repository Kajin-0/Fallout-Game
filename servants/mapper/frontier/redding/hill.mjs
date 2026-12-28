import {door,light,lamp,roof,strut,stock,look,flat,low,narrow,use,repeat,weapon} from '../author.mjs'
import {ward,shop,heavy} from '../settlement.mjs'

export function camp(root,reg){
  const b=ward(root,reg,'redding','beds','Redding · Hot sheets',3264,1824)
  b.wear(227493,(u,v,n)=>{
    if(v>=12&&v<14||u>=3&&u<5)return n>.16?'beige-rut':'caliche'
    if(v===11||v===14||u===2||u===5)return n>.18?'tread':'grit'
    if(u>5&&u<14&&v>6&&v<12)return 'cement'
    if(v>15&&u<2||u<0&&v>7&&v<11)return 'stamp'
    return n<.7?'loam':'tread'
  })
  const beds=b.room('house',-5,5,6,5,{name:'Half-day beds',floor:'boards-floor',style:'board',
    roof:'long-wood',patch:{'0-0':'rib','1-0':'rib'},plan:{
      front:['siding','boards',door('board-door','Eight hours'), 'siding','boards'],
      right:['boards-end','boards-end',door('door-return','Wash lane'),'boards-end']}})
  beds.list([
    ['a','twin-beds-u',1.12,.88,low],['b','twin-beds-u',3.23,.9,low],
    ['c','field-bed',5.33,1.49,{...low,scale:.87}],
    ['linen','stores-of-linens',.75,2.6],['sheet','blanket',4.15,2.21,flat],
    ['case','trunk',.71,4,stock('One night','A child’s small slipper tucked safely inside a grown man’s wool sock.')],
    ['wake','carpenter-board',1.67,.26,{...strut(91),...look('An alarm clock','A heavy work boot points at the bed on a coiled spring, wired by thread under the eaves straight to a rooster’s coop.')}],
    ['rent','desk',4.31,3.94,{...low,...light(.78)}],['stool','stool',5.3,4.05,narrow]
  ])
  const laundry=b.room('wash',8,5,4,4,{style:'tin',floor:'cement',roof:'corrugation',
    name:'The wash house',plan:{front:['tin',door('tin-bay','Wash house'),'tin']}})
  laundry.list([
    ['tap','factory-shower',1.28,.66],['sink','ceramic-sinks',2.57,.74,low],
    ['drain','iron-grate',1.4,1.81,flat],['clothes','blanket',3.19,2.56,low],
    ['towel','stool',.73,3,narrow],['bulb','lamp',3.18,3.85,{...light(),...narrow}]
  ])
  b.wall('dry',-6,16,'u',['wire-corral','wire-corral',2,'wire-corral'])
  b.lay([
    ['copper','boiler',7.28,8.27,{...heavy,...lamp(.65,'honey',192,{outage:'r-cold'}),landmark:'Wash copper',
      ...use('Steam valve','A borrowed length of signal wire dips in and out of the hot soap suds.','r-boiler','Inspect')}],
    ['cage','pipe',6.65,7.67,narrow],['fire','camp-coals',7.18,8.74,{...flat,...light(.8,118),effectUnless:'r-cold'}],
    ['cold','blanket',7.18,8.74,{...flat,scale:.72,effectFlag:'r-cold'}],
    ['tap','foot-tap',6.3,8.87,narrow],
    ['tin','tapped-barrel',8.51,10.1,low],
    ['rope','forked-hitch',12.07,10.64,narrow],
    ['line','oilcloth',12.96,10.65,{...low,offset:[0,-49],scale:.68,foot:[88,20]}],
    ['prop','forked-hitch',13.81,10.65,narrow],
    ['milk','basin',11.54,11.38,low],
    ['lamp','bent-lantern',.95,10.78,{...narrow,...light(.9,222)}],
    ['bedroll','bedroll',-5.38,18.36,flat],['rail','oilcloth',-5.7,18.83,{...low,scale:.62}],
    ['coal','split-wood',6.09,8.25,flat],['bin','cracked-curb',9.7,5.22,{...low,scale:.48}],
    ['sling','way-board',3.07,6.14,{...narrow,landmark:'South depot'}],
    ['taproom','board-table',7.72,10.97,low],['tray','blanket',7.74,11,{...strut(47,31),scale:.65}],
    ['cot','striped-cot',-5.16,11.23,low],
    ['camp','tip-wagon',-4.86,17.64,low],['seat','stool',-3.25,17.74,narrow],
    ['warm','camp-coals',-2.62,18.23,{...flat,...light(.88,168)}],
    ['pot','black-pot',-2.6,18.17,{...narrow,scale:.76}],
    ['ground','blanket',-1.79,17.52,flat],
    ['lid','bucket-lid',-3.34,18.56,flat],['screen','garden-tree',-5.74,17.38,narrow],
    ['ranch','right-board',13.34,14.93,{...narrow,landmark:'Split Hoof'}],
    ['trailer','wheel-set',8.83,17.39,low],['water','bound-storage-tank',6.5,17.73,heavy]
  ])
  b.spawn(4.1,6.39)
  // Legacy save key for the wash boss. Reserve Bess Halpern for the mine.
  b.at('r-bess','Wash boss','Boarding camp','Vest',8.69,9.41,'r-bess',{dir:4})
  b.resident('r-rent','Clem','Landlord','Jacket',-1.55,8.32,
    '“You pay for a day-shift bunk, and if the night-shift lodger starts coming home early, that’s between the two of you to sort out.”',
    {...shop(28,31,{beer:1,boxOfNoodles:2,mutatedFruit:1}),appearance:'C'})
  b.resident('r-tat','Tat','Lodger','Peasant',-3.74,12.1,
    '“Next week I finally get a whole bunk to myself so I can take my shirt off before sleeping. Think of the soap I’ll save.”',{appearance:'B',ai:'wander'})
  b.resident('r-duck','Duck','Camp cook','Skirt',-2.53,19.46,
    '“One cup of beans feeds one miner, two kids, or fourteen ranch shareholders — and we’re stuck on the wrong side of the fence.”')
  return b
}

export function ranch(root,reg){
  const b=ward(root,reg,'redding','hoof','Redding · Split Hoof',3264,1824)
  b.wear(227494,(u,v,n)=>{
    if(v>=12&&v<15||u>=4&&u<7&&v<15)return n>.12?'beige-rut':'caliche'
    if(v<10&&u>6&&u<15)return n>.5?'stamp':'tread'
    if(v>=19&&u>=1&&u<=9&&u+v>=22)return u<4?'tread':'caliche'
    if(v>15&&u>4||v<10&&u<4)return n>.65?'stamp':'tread'
    return n>.86?'grit':'loam'
  })
  const home=b.room('lodge',-5,4,6,6,{style:'proper',name:'Cattle club',floor:'patchwork',roof:'shingles',
    plan:{front:['stonework','pane-u',door('arch','Cattle club'),'upright-u']}})
  home.list([
    ['till','desk',1.1,1.38,low],['family','padded',2.6,1.35,narrow],
    ['bed','clean-bunk',4.33,1.09,low],['files','files',.46,3.81],
    ['feast','board-table',2.38,3.46,{...low,...light()}],
    ['china','tray',2.42,3.47,{...strut(44,53),...look('Six places','Two silver oyster forks have been filed down into boot spurs.')}],
    ['seat','padded',3.71,3.52,narrow],['idle','padded',1.24,3.51,narrow],
    ['lamp','lamp',5.05,5.02,{...light(.86),...narrow}],
    ['banner','fair-flags-u',1.91,5.89,{...strut(105),cutaway:true,landmark:'Cattle club'}]
  ])
  b.wall('rail',7,5,'u',repeat('wire-corral',5))
  b.wall('gate',7,10,'u',['wire-corral',2.5,'wire-corral','wire-corral'])
  b.wall('left',7,5,'v',repeat('split-corral',5))
  b.wall('right',14.5,5,'v',repeat('split-corral',5))
  b.wall('pasture',-7,16,'u',[...repeat('wire-corral',4),3,...repeat('wire-corral',5)])
  b.lay([
    ['oliver','team-ox',9.27,7.63,{...low,...look('The near team','The brahmin have rubbed the hair bald off each other’s foreheads, both heads straining for the same patch of grass.')}],
    ['graze','sacks',8.15,8.91,low],['tap','foot-tap',13.76,6.29,narrow],['drain','bare-fountain',13.15,7.86,low],
    ['check','stock-pen-barrier',10.94,10,{...narrow,scale:.8}],
    ['bulb','bent-lantern',8.55,11.09,{...narrow,...light()}],
    ['loading','handcart',10.29,11.6,low],
    ['tires','tyre',11.31,11.26,flat],
    ['wire','reel-table',11.81,11.62,{...low,landmark:'Fence wire',
      ...use('Fence wire','An old boot sits beside the coil with a tin price tag — twelve caps down to keep the cattle home.','r-cable','Price')}],
    ['pen','right-board',3.61,7.44,{...narrow,landmark:'No. 3'}],
    ['post','braced-hitch',-.53,11.46,narrow],['wagon','cart',-2.32,11.35,low],['bush','garden-tree',-4.62,10.87,narrow],
    ['road','way-board',-5.93,14.9,{...narrow,landmark:'Camp'}],
    ['scrub','thorns',-5.63,16.58,flat],['bent','brush',1.67,17.71,flat],
    ['ox','team-ox',6.36,20.71,low],['straw','brush',5.06,21.23,flat],
    ['bar','tapped-barrel',5.14,18.48,narrow],['bucket','basin',5.76,18.5,low],
    ['stream','well',4.86,17.46,low],['shade','torn-tree',6.52,18.39,narrow],
    ['yoke','stock-pen-gate',-2.4,16,low]
  ])
  b.spawn(4.97,6.93)
  b.at('r-wade','Wade','Fence rider','Leather',10.04,12.58,'r-wade',
    {...shop(91,41,{beer:1,wrench:1,shovel:1,meatJerky:2}),appearance:'D'})
  b.resident('r-hogan','Mrs. Hogan','Shareholder','Skirt',-1.34,6.66,
    '“Brahmin are such dear, innocent creatures — honestly, couldn’t you just eat them?”')
  b.resident('r-cobb','Cobb','Club doorman','Jacket',.19,10.99,
    '“You don’t have to be born into the Cattle Club — you can marry into it. Been trying for twelve years myself.”',
    {ai:'guard',appearance:'A',hp:33,...weapon('pistol',1,12,48)})
  return b
}
