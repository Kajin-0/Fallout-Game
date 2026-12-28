import {door,flat,low,look,narrow,light,lamp,stock,use,strut,roof,weapon,repeat,yes,no} from '../author.mjs'
import {ward,shop,all,none,heavy} from '../settlement.mjs'

// Two approaches to the front sill. The long side of the shed is left
// clear so a wagon can go all the way through with the bin in tow.
export function barn(root,reg){
  const b=ward(root,reg,'modoc','barn','Modoc · The dry barn',3456,1936)
  b.m.watch='m-dark'
  b.wear(227526,(u,v,n)=>{
    if(u>=9&&v>=9&&v<12)return u===9?'broken-slat':'tread'
    if(v>=10&&v<14)return n>.16?'dust':'shoulders'
    if(u>=0&&u<8&&v>2&&v<10)return 'tread'
    if(u>=3&&u<6&&v>=14)return n<.2?'grit':'tread'
    if(u>=8&&v===14||u>=6&&u<10&&v>14)return n<.12?'beige-rut':'tread'
    if(v===15&&u<0)return 'wild-lawn'
    return n>.82?'grit':'loam'
  })
  const rack=b.room('rack',0,4,8,6,{name:'The last forty tonnes',roof:'long-wood',floor:'boards-floor',
    plan:{back:['boards','boards','siding','boards','boards','siding','boards','boards'],
      front:['boards','siding',door('timber','Barn door'),'boards','boards','siding'],
      right:['boards-end','boards-end',door('door-return','Bin track'),'boards-end','boards-end']}})
  rack.list([
    ['row','bundled-crates',1.44,1.04,heavy],['seed','hopper',3.36,1.6,{...low,
      ...look('Seed bin','The steel tow lugs are rubbed bright — somebody got caught greasing them for a quick haul this morning.')}],
    ['row2','bundled-crates',6.62,1.26,heavy],['loader','hopper',5.1,1.2,low],
    ['field','sacks',.89,3.42,stock('Creek bottom','Small ears of corn, packed tight with kernels. Nettie’s muddy handprint marks the burlap.')],
    ['beam','sacks',1.18,4.61,low],['there','sacks',6.84,4.56,low],['apron','long-drain',3.71,2.96,flat],
    ['dial','dial-u',5.69,5,narrow],['air','slat-vent',6.96,1.37,roof()],
    ['chute','split-wood',5.91,6.13,low],
    ['mark','fair-flags-u',3.5,6.05,{...strut(151),cutaway:true,landmark:'Dry barn'}]
  ])
  const lodge=b.room('house',-5,16,6,5,{name:'Gentry house',roof:'rib',floor:'patchwork',plan:{
    back:['boards','boards',door('board-door','Gentry kitchen'),'boards','siding'],
    right:['boards-end',door('door-return','Kitchen garden'),'boards-end','boards-end']}})
  lodge.list([
    ['bunk','campbed',.92,3.12,low],['old','bunk',.93,1,low],['box','trunk',3.19,4.17,stock('Best linen','A pressed wedding shirt with a jagged tear neatly stitched out of the sleeve.')],
    ['rug','rush-mat',2.63,2,flat],['desk','kitchen',4.28,2.75,{...low,...light(.7,170)}],['dipper','stool',4.28,1.17,narrow],
    ['iron','pot-stove',5.32,4.27,low],['flue','chimney',5.12,4,roof()]
  ])
  b.wall('road',-6,10,'u',[...repeat('wire-corral',2),1.5,'wire-corral'])
  b.wall('drive',-5,14,'u',[...repeat('wire-corral',3),2,'round-rail'])
  b.wall('sheep',7,15,'u',['wire-corral',1.7,'wire-corral','round-rail'])
  // Stone culvert on the truck side. The mounted spot has an exposed bulb.
  // The vehicle appears behind the permanent stop only during the watch.
  b.wall('back-rail',9,9,'u',['round-rail','wire-corral','wire-corral'])
  b.wall('front-rail',9,11.82,'u',['wire-corral','wire-corral'],{channels:{light:0}})
  // A dry cut below the high bank keeps feet off the wagon ramp.
  b.on('ramp','sheet-stairs',10.25,10.43,{sight:false,solid:true,scale:1.27,
    footprints:[{poly:[[-161,-24],[34,-73],[160,22],[-35,70]]}],channels:{light:0,shot:false,cover:.12}})
  b.on('jack','tyre',12.23,9.73,flat)
  b.on('pull','hitch',8.91,9.08,narrow)
  b.lay([
    ['deck','sheet-stairs',3.44,10.52,flat],
    ['slate','hazard-board',5.12,10.89,{...narrow,landmark:'Watch slate',
      ...use('Black slate','Two chalk stubs and a kitchen timer sit beside a chalk slot left blank for a third name.','m-slate','Read')}],
    ['watch','sandbags-v',1.13,10.79,low],['sack','sacks',6.92,11.21,
      {...low,...look('Flour','Dip a finger into the open sack and it comes out brown — somebody’s passing off cheap bran at flour prices.')}],
    ['second','sandbags-v',7.53,13.55,low],['cart','handcart',14.37,9.06,low],
    ['cross','right-board',3.03,14.62,narrow],['posts','timber-post',-2.84,12.44,narrow],
    ['lantern','bent-lantern',-1.29,14.87,{...narrow,...lamp(.93,'honey',236,{outage:'m-lights'}),
      ...use('School lantern','The lantern hangs right where the children’s lane crosses a set of fresh truck ruts.','m-lantern','Check'),landmark:'School lane'}],
    ['husk','sacks',-3.17,15.56,low],['barn-light','oil-light',.01,10.8,
      {...strut(75),...lamp(.8,'honey',144,{outage:'m-dark'})}],
    ['pot','garden-tree',1.83,18.82,narrow],['tree','orchard',-5.6,18,narrow],
    ['draw','potting-bed',1.89,16.35,{...low,...look('Beans','Most of the green pods are already picked; only the purple ones still hang from the vines.')}],
    ['hay','sacks',6.25,15.9,low],['port','stool',12.94,14.08,low],
    ['truck','truck',10.34,10.58,{...flat,effectFlag:'m-truck',scale:1.32}],
    ['mount','signal-back',9.72,10.28,{...strut(78,110),effectFlag:'m-truck'}],
    ['bulb','glass-light',9.17,10.53,{...strut(80,133),...lamp(1,'soft',785,
      {beam:[152,26],enable:'m-beam',source:[.64,.38]}),effectFlag:'m-truck'}],
    ['ditch','cobble-bank',9.02,15.92,flat],['wet','green-reeds',8.22,15.96,flat],
    ['tire','sunk-wheel',11.14,14.57,low],['wheat','crop-ears',-4.17,15.3,flat],
    ['water','full-pump',-4.25,10.67,narrow],['nest','mounds',13.6,7.14,flat]
  ])
  b.spawn(-2.84,13.39)
  b.at('m-ruth','Ruthie Gentry','Keeper of seed','Skirt',-2.09,16.35,'m-ruth',{dir:0,hp:35})
  b.resident('m-clove','Clove Gentry','Schoolteacher','Peasant',-1.14,13.54,
    '“There’s a twelve-year-old girl out there who can run a live shock through your trousers and light your cigarette off the spark. Tell her I want my school lamp back.”',
    {appearance:'A',dir:0})
  b.resident('m-ros','Rose Shaw','Bin tender','Jacket',5.08,8.42,
    '“We sold off our seed corn once before. You remember anybody laughing through the winter of 2268? Yeah — me neither.”',{appearance:'D',dir:3})
  b.resident('m-watch','Jonah Potts','Door crew','Leather',1.7,11.08,
    '“Check the black slate by the barn door for night orders. The road to the Highway Patrol stairs runs across the creek ford.”',
    {...weapon('huntingRifle',2,8,45),appearance:'C',dir:1,when:no('m-dark')})
  const raider={when:all(yes('m-fight'),no('m-dawn')),faction:'cattle-thieves',ai:'hostile',reach:11,dir:4,xp:28}
  b.at('m-sling','Slinger','Tow watch','Jacket',10.68,12.13,null,
    {...raider,...weapon('pistol',1,6,51),hp:18,bag:{ammo:2},appearance:'B'})
  b.at('m-pinch','Pinch','Axle man','Peasant',8.84,14.04,null,
    {...raider,weapon:'spear',skills:{meleeWeapons:49},hp:16,appearance:'A'})
  return b
}

function row(b,id,u,v,length,sparse){
  for(let i=0;i<length;i++){
    const ear=i%3===1
    if(!sparse||i===1||i>=length-2)b.on(id+'-'+i,ear?'crop-ears':'crop',u+.54*i,v+(i%2)*.09,
      {...flat,scale:sparse?.8:ear?1.13:1})
  }
}

export function acres(root,reg){
  const b=ward(root,reg,'modoc','acres','Modoc · Two cottonwoods',3504,1952)
  b.wear(227531,(u,v,n)=>{
    if(v>10&&v<14)return n>.24?'dust':'beige-rut'
    if(u>=-4&&u<6&&v>=15&&v<20)return v%2?'wild-lawn':'boards-floor'
    if(u>=8&&u<13&&v>=14&&v<21)return n>.12?'tread':'caliche'
    if(u>=7&&u<=13&&v>=5&&v<10)return n>.75?'ashed':'crack'
    if(u<3&&v>5&&v<10)return 'tread'
    return n>.22?'loam':'tread'
  })
  const work=b.room('beck',-4,5,6,5,{name:'Beck · two generations',roof:'long-wood',floor:'patchwork',plan:{
    front:['boards','boards',door('board-door','Beck place'),'boards','siding']}})
  work.list([
    ['bed','striped-cot',.92,.92,low],['bunk','bunk',.82,3.57,low],['desk','kitchen',3.43,.99,{...low,...light()}],
    ['mat','long-mat',2.97,3.52,flat],['fire','pot-stove',5.2,.84,low],['stack','chimney',4.95,1.22,roof()],
    ['chest','trunk',4.93,4.09,stock('Boy’s suit','The hand-sewn tag says “April,” two years running.')]
  ])
  b.wall('charred',8,6,'u',['boards','siding',2,'boards'])
  b.wall('frame',13,6,'v',['boards-end',1,'boards-end'])
  b.wall('fallen',8,6,'v',['boards-end',1,'boards-end','boards-end'])
  b.wall('front',8,10,'u',['boards',2,'siding'])
  b.wall('ditch',-4,14.82,'u',[...repeat('wire-corral',2),3,...repeat('wire-corral',2)])
  b.lay([
    ['iron','stove-burn',10.12,6.84,{...low,...look('Cookstove','Two warm plates of food sit tucked beneath the iron grate — somebody’s slipping back here after dark.')}],
    ['red','radio-u',11.41,9.42,{...narrow,...light(.71,162),landmark:'Burnt stove',
      ...use('Shortwave','A broker’s voice keeps repeating over the static: “Can you hear that metal file yet?”','m-red','Answer')}],
    ['rim','sunk-wheel',9.67,8.61,narrow],['house','split-wood',7.99,10.63,flat],
    ['chain','rope-end',12.79,9.68,{...flat,...look('Dog chain','The last iron link has been cleanly filed through — and there isn’t a dog track in sight.')}],
    ['cotton','garden-tree',9.1,15.44,narrow],['willow','garden-tree',10.89,14.28,{...narrow,scale:1.3}],
    ['camp','bedroll',10.65,16.39,flat],['flask','bottles',12.14,15.63,low],
    ['pot','camp-coals',11.54,16.87,{...flat,...light(.72,133)}],['wheat','sacks',9.09,17.21,low],
    ['bend','potting-bed',6.49,14.78,{...low,landmark:'Cattle turn',
      ...use('Signal wire','One purple bean pod dangles from a bent hook — Della would know whose garden grew it.','m-bend','Study')}],
    ['turn','forked-hitch',6.71,13.98,narrow],['watch','green-bush',7.66,15.18,narrow],
    ['old','dead-well',7.31,8.48,{...low,...look('Capped bore','The safety seal is dated one day before the farmhouse burned down.')}],
    ['paddle','plough',-2.07,14.09,low],['share','plow',-3.71,13.98,low],['lighting','lamp',-3.45,11.21,{...narrow,...light()}],
    ['pump','well',3.62,9.34,{...low,landmark:'Beck well'}],['filter','full-pump',4.67,9.9,narrow],
    ['drum','bare-fountain',3.68,10.41,low],['cart','handcart',-4.93,10.43,low],
    ['bench','stool',1.36,10.65,narrow],['tree','orchard',2.62,5.53,narrow],
    ['garden','potting-bed',2.67,7.64,low],['stalk','crop',2.71,7.66,strut(21)]
  ])
  row(b,'ripe',-3.5,16.28,16)
  row(b,'early',-3.42,18.23,14)
  row(b,'failed',7.82,18.51,8,true)
  b.spawn(-3.3,12.39)
  b.resident('m-cat','Cat Beck','First farm','PrimitiveFemale',1.96,11.53,
    '“I bolted the iron wheel back onto Grandmother’s plow. Next morning she marched out and plowed straight through the privy.”',{dir:4})
  b.resident('m-agnes','Agnes Beck','Seed tailor','Vest',.42,7.29,
    '“Cat swears she’ll rebuild the privy — soon as she finds where the splinters landed.”',{...shop(36,20,{mutatedFruit:4,healingPowder:2,soda:1}),dir:2})
  b.resident('m-archie','Archie West','Well hand','Peasant',4.92,10.93,
    '“Nobody goes near those burnt cottonwoods. Funny thing, though — leave two plates of supper by the pump at dusk, and by morning somebody’s washed ’em clean.”',{appearance:'B',dir:3})
  b.at('m-oren','Oren Pike','From the ford','Jacket',10.02,16.12,'m-oren',
    {appearance:'A',when:none(yes('m-caught'),yes('m-lease','sold')),dir:3})
  return b
}
