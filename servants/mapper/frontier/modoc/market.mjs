import {door,light,roof,strut,stock,look,flat,low,narrow,use,flag,repeat} from '../author.mjs'
import {ward,shop,way,heavy} from '../settlement.mjs'

// Keep a passable road across the loading faces. The empty end of the
// supper table faces the road to the creek where the couple are working.
export function supper(root,reg){
  const b=ward(root,reg,'modoc','supper','Modoc · Wedding supper',3408,1952)
  root.routes.sites.modoc.map=b.m.id
  b.wear(227533,(u,v,n)=>{
    if(u>=-3&&u<6&&v>=10&&v<16)return n>.14?'mortar':'tread'
    if(v>=13&&v<16||u>=3&&u<6)return n>.18?'dust':'beige-rut'
    if(v>=10&&v<17||u===6)return n>.34?'grit':'loam'
    return n>.21?'loam':'tread'
  })
  const bake=b.room('kitchen',-4,5,6,5,{style:'brick',name:'Family kitchen',floor:'pavers',roof:'cast-path',
    plan:{front:[...repeat('common-brick-u',3),door('brick-entry','Stone kitchen'),...repeat('common-brick-u',3)]}})
  bake.list([
    ['pot','pot-stove',.86,.89,{...low,...light(.92)}],['oven','chimney',1.28,1,roof()],
    ['flour','racks',3.26,.71],['sink','basin',5.42,.67],['knead','kitchen',1.33,2.29,low],
    ['seat','ash-chair',.81,3.94,narrow],['cradle','blanket',4.84,3.46,flat],
    ['party','fair-flags-u',1.3,5,{...strut(104),cutaway:true,landmark:'Supper'}],
    ['party2','fair-flags-u',4.72,5,{...strut(104),cutaway:true}]
  ])
  const seam=b.room('mend',8,6,5,5,{name:'Hill · mending',floor:'patchwork',roof:'long-wood',
    plan:{front:['boards',door('board-door','Hill'), 'siding','boards']}})
  seam.list([
    ['rack','racks',1.2,.85],['bed','striped-cot',3.52,1.22,low],
    ['tray','prep-table',3.86,3.22,{...low,...light(),...look('A new dress','A sharp crease marks where the bride cut four inches off the hem and sold the cloth back to the tailor.')}],
    ['stool','stool',1.02,2.09,narrow],['bolt','blanket',2.43,2.3,flat],['chest','trunk',.78,3.91,stock('Mending','Three plain white buttons and a fourth carved from bone.')]
  ])
  const feed=b.room('shop',-5,17,6,4,{name:'Main · Provender',floor:'tiled',roof:'rib',plan:{
    back:['boards',door('board-door','Grain and feed'),'boards','siding','boards'],
    right:['boards-end',door('door-return','Feed road'),'boards-end']}})
  feed.list([
    ['bottles','bottles',4.78,.79,low],['feed','sacks',4.45,2.91,low],['stock','stock',.63,2.36],
    ['till','tool-bench',2.05,1.96,{...low,...light(.82)}],['money','register',2,2,{...strut(49),scale:.65}],
    ['sign','oil-light',3.35,-.02,{...strut(95),...light(),landmark:'Main · feed'}]
  ])
  b.wall('tie',8,17,'u',[...repeat('wire-corral',3),'gate-u'])
  b.wall('west',8,17,'v',repeat('split-corral',4))
  b.wall('bottom',8,21,'u',repeat('wire-corral',3))
  b.wall('east',13.5,17,'v',repeat('split-corral',3))
  b.lay([
    ['chairs','empty-pew',-.22,12.3,low],
    ['cups','board-table',.96,12.04,{...low,...light(.76,204),landmark:'Kernel vote',
      ...use('Household cups','Nobody has taken their cup home yet. The twelfth cup has a crack stitched tight with baling wire.','m-cups','Count')}],
    ['cake','kitchen',-.38,10.4,{...low,...look('Wedding cake','Someone already stabbed a fork through the frosting in four spots, though the tiny tin bride and groom escaped unharmed.')}],
    ['china','tray',.92,12.12,strut(43,41)],['dinner','bottles',.62,11.62,{...strut(39,80),scale:.66}],
    ['tidy','tray',1.32,12.64,strut(42,44)],['empty','weave',1.94,13.16,{...narrow,...look('Bride’s chair','Hanging from a tin hook are a garden trowel, a coil of wire, and half of somebody’s wedding veil.')}],
    ['cloth','blanket',-.42,10.42,{...strut(42,80),scale:.6}],['bride','red-chair',2.08,11.18,narrow],['burn','camp-coals',-2.91,11.13,{...flat,...light(.78,153)}],
    ['well','well',6.28,11.17,{...low,...look('Hand pump','The wedding silk tied around the pump handle is ten times cleaner than the water bucket.')}],
    ['wash','bare-fountain',6.47,12.34,low],['bench','empty-pew-u',11.99,11.58,low],['hitch','braced-hitch',12.97,12.31,narrow],
    ['stock','team-ox',10.15,18.74,{...low,...look('Wedding present','The brahmin’s left head wears a flower garland — and the right head is chewing right through it.')}],
    ['fodder','sacks',8.92,20.13,low],['stall','handcart',6.69,17.57,low],
    ['road','way-board',-5.56,12.82,way('Caravan road','The cattle scales sit west on the Redding trail; the main highway runs back toward Vault City.')],
    ['light','bent-lantern',2.65,16.84,{...narrow,...light(.95,230)}],
    ['elm','garden-tree',7.07,6.2,narrow],['shade','garden-tree',-5.23,8.68,narrow],
    ['alley','right-board',14.04,12.62,{...narrow,landmark:'Dry barn →'}],
    ['bale','bundled-crates',-3.3,16.41,low],['heap','split-wood',-4.57,9.7,flat],
    ['bag','sacks',-.54,16.52,stock('Feed sack','A dented tin lunch pail wrapped tightly inside a flannel shirt.',{bag:{meatJerky:1}})]
  ])
  b.spawn(-3.35,13.7)
  b.at('m-lupe','Hattie Crane','Hostess','Vest',-.97,11.65,'m-hattie',{dir:2,onDeath:flag('m-witness-lost')})
  b.resident('m-bertie','Bertie Main','Provender','Peasant',-2.95,20.11,
    '“I set the jerky right out front — not everybody has time to sit down for supper. Don’t worry, I’ll tell the grocer you paid.”',{...shop(66,32,{beer:3,meatJerky:3,mutatedFruit:2,iguanaOnAStick:2}),appearance:'C',dir:0})
  b.resident('m-dove','Dove Hill','Dressmaker','Skirt',10.52,8.17,
    '“Nettie wanted me to sew a wedding train out of empty flour sacks — problem is, they’ve got two rats stamped across the cloth and I couldn’t scrub the little buggers off.”',{...shop(45,21,{rope:2,healingPowder:3,rubberBoots:1})})
  b.resident('m-val','Val Chapel','Cooking for twelve houses','Peasant',-.27,6.94,
    '“My boys ate hot food today. My brother’s boys are out at the Redding mines, getting ready to lie to him and say they ate too.”',{appearance:'B',dir:3})
  b.resident('m-alma','Alma Fen','Cake guard','PrimitiveFemale',-1.44,10.41,
    '“That’s my cake fork — folks ought to know better than to sneak frosting.” She turns her back with a wink. “Try scooping just under the short end.”',{dir:4})
  b.resident('m-neil','Neil Root','Cattle lender','Jacket',7.3,16.39,
    '“Go sign on with Ruthie over at the dry barn. And if she asks where I got off to, tell her I’m hunting for a hammer.”',{appearance:'D'})
  return b
}

export function scales(root,reg){
  const b=ward(root,reg,'modoc','scales-m','Modoc · Cattle scales',3240,1824)
  b.wear(227529,(u,v,n)=>{
    if(u>0&&u<9&&v>8&&v<15)return 'cement'
    if(v>=10&&v<14||u>=5&&u<8&&v>=13)return n>.26?'dust':'beige-rut'
    if(u<0&&v>14)return 'tread'
    return n<.8?'loam':'grit'
  })
  const booth=b.room('tally',8,4,5,5,{name:'Briar’s tally room',floor:'pavers',roof:'rib',
    plan:{front:['boards','siding',door('board-door','Stock records'),'boards']}})
  booth.list([
    ['wall','files',.85,.84],['ledger','desk',2.18,1.89,{...low,...light(.84)}],
    ['stool','worn-chair',1.86,.7,narrow],['box','case',3.69,4,stock('Purse','Twenty-two glass beads on a string and a faded store chit for one pound of butter.')],
    ['hot','pot-stove',4.12,.78,low],['vent','chimney',4.2,.78,roof()]
  ])
  b.wall('tie',-4,8,'u',repeat('wire-corral',4))
  b.wall('far',-4,5,'v',repeat('split-corral',3))
  b.wall('end',2,5,'v',repeat('split-corral',2))
  b.wall('run',-6,15,'u',[...repeat('wire-corral',3),2,...repeat('wire-corral',3)])
  b.wall('leg',4,15,'v',repeat('split-corral',4))
  b.wall('south',-6,19,'u',repeat('wire-corral',6))
  b.wall('line',2.1,9.28,'u',['safety-u'])
  b.lay([
    ['ox','team-ox',-.4,6.51,{...low,...look('Store bullock','Old enough to hear which direction the cattle truck’s coming from.')}],
    ['dealer','team-ox',2.07,16.81,low],['pump','well',-3.32,16.41,low],['bundles','sacks',3.03,18.1,low],
    ['platform','long-mat',3,10,flat],
    ['wagon','wheel-set',4.42,11.42,{...heavy,landmark:'Weigh house'}],
    ['brake','windlass',2.15,11.79,{...low,...use('Scale brake','A steel release cable drops the weigh beam straight back to zero.','m-brake','Inspect')}],
    ['display','dial-v',1.27,10.07,narrow],
    ['ramp','sheet-stairs',6.6,10.83,flat],['bales','sacks',7.41,14.19,low],
    ['light','square-lamp',6.93,9.62,{...light(.9,212),...narrow}],
    ['dispatch','desk',9.3,10.16,{...low,landmark:'Return freight',...light(.72),
      ...use('Dispatch book','Someone tore out the freight bill from the last northbound run.','m-tariff','Read')}],
    ['cup','potting-bed',11.87,10.35,{...low,...use('Seed measure','A chipped tin cup filed down to the exact two-ounce mark.','m-cups','Settle')}],
    ['truck','cart',10.24,14.87,heavy],['bed','bedroll',8.18,15.56,flat],['cooking','camp-coals',8.7,16.42,{...flat,...light()}],
    ['thorn','snag',-5.3,14.48,narrow],['fork','right-board',-5.07,9.46,way('West for Redding','The empty freight cars sit idle while the driver naps across a bench seat built for one.')],
    ['wheel','rim',12.41,7.71,narrow]
  ])
  b.spawn(11.41,12.6)
  b.resident('m-bert','Bert Briar','Owner of the scales','Leather',11.41,7.11,
    '“I keep my seed locked by the bank door. If we let a leased runaway vote on town grain, our next meeting’ll be on the gallows.”',{appearance:'A',dir:3})
  b.resident('m-holt','Lee Holt','Drover','Peasant',.52,13.92,
    '“Briar’s cattle scale always reads a pound light. One of these days I’m gonna ask him why his fingers are resting on the beam.”',{appearance:'C'})
  b.resident('m-clerk','Tom White','Bonded dispatcher','Jacket',9.27,9.36,
    '“Take a look at the open route book. Pick up grain down south, haul it north on the same run — though the company’ll pay you in empty sacks if you let ’em.”',
    {...shop(150,48,{ammo:6,boxOfNoodles:2,shovel:1,wrench:1,flare:2}),dir:2,appearance:'B'})
  return b
}
