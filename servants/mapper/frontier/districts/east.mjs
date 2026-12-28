import {terrace} from './terrace.mjs'
import {square} from './register.mjs'
import {light,low,flat,look} from '../author.mjs'

// Five public, staff and domestic walks. The city dispatcher owns these
// people as it does the older cast. The document owns their workstations.
export function post(b,id,name,skin,u,v,role,reply,options={}){
  return b.cast(b.m.id+'-'+id,name,role,skin,b.cell(u,v),{faction:'city',reply,xp:0,...options})
}
function gardens(root,reg){
  const b=square(root,reg,'gardens','vcGarden','Citizens · Apricot Terrace',{surface:'garden',main:9,cross:4,w:4032,h:2480})
  terrace(b,post)
  b.block('end','garden',-3,2)
  b.block('corner','parlour',7,2,{roof:'ash-white-corrugation',back:'stonework',returning:'cast-end',floor:'rose-inlay'})
  b.block('over','garden',7,12,{roof:'metal-roof',floor:'tiled'})
  b.block('sundial','casal',-3,13,{roof:'ash-white-corrugation',floor:'pavers'})
  const court=[
    ['dial','dedication',5.55,7.43,low],['early','garden-tree',3.01,5.71],['late','garden-tree',5.32,3.66],
    ['peach','orchard',2.38,14],['fruit','garden-tree',4.01,15],
    ['wait','hall-bench',2.73,11.91,low],['board','potting-bed',5.57,12.41,low],
    ['watering','iron-spout',6.03,13.27,low]]
  for(const item of court)b.on(...item)
  b.lamp('post',6.81,7.51,'court-lamp')
  b.story('sundial-bed','Servant cot','The blanket is marked with the house number across the street.')
  b.story('corner-screen','Picture screen','From this chair you can watch seedlings being watered in the reclamation garden outside. All six channels show the same tree.')
  b.story('wait','Bench in the shade','An iron divider keeps a sleeping man from taking up the whole bench.')
  b.operate('watering','Hose bib','A timer is pinned open with a ring of brass. It’s been running all morning.',
    'You free the timer. The last of the water drains into a saucer.', ['spill',14,17,{scale:.79}])
  post(b,'fruit','Winifred','Skirt',4.5,11.66,'Citizen, retired',
    '“You may have anything that falls on the path. Anything that falls on the lawn is still mine.”')
  post(b,'wait','Dale','PrimitiveMale',1.56,9.61,'House attendant',
    '“If you take one, eat it here. They search our pockets on the way out.”')
  b.finish()
}

function orchard(root,reg){
  const b=square(root,reg,'diversion','vcOrchard','Outside the wall · Irrigation turnout',{surface:'pasture',main:13,cross:2,w:3120,h:1704})
  b.block('house','croft',-4,5,{roof:'corrugation'})
  b.block('water','spring',6,5,{back:'stonework',returning:'cast-end',floor:'plates',roof:'iron-grid-sheet'})
  b.block('hands','bunkhouse',-5,16)
  b.wall('edge',-3.2,4,'u',Array(10).fill('stonework'))
  b.wall('bank',7.42,14.64,'v',['rails','safety-v','rails','rails','rails','rails','rails'])
  b.on('split','overflow-sluice',6.34,12.42,low)
  b.on('wheel','hand-valve',6.42,11.44,low)
  b.on('evidence','dry-plant',2.1,15,flat)
  b.on('both','shirt-pole',.57,8.22,low)
  b.on('recess','canopy',2.85,7.81)
  b.on('barrow','handcart',3.24,8.81,low)
  for(let i=0;i<6;i++){
    b.on('channel-'+i,'long-drain',6.31,14+i*1.39,flat)
    for(let j=0;j<3;j++){
      const u=8.57+j*1.7
      b.floor(Math.floor(u),15+i,'dark-loess')
      b.on('row-'+i+'-'+j,j===0?'crop-ears':'crop',u,15+i,{...low,foot:[24,13]})
    }
  }
  b.story('split','Two water lines','One branch to the lettuce, one to the lawn. They padlock the lettuce side.')
  b.story('both','Work clothes','Six palms sewn into the same pair of gloves.')
  b.operate('wheel','Screen wheel','Strips of washing have caught in the skimmer.',
    'The grate comes clear. A damp shirt flops down on the bank.', ['blanket',6,28,{scale:.67}])
  post(b,'water','Alfred','Peasant',4.35,10.12,'Ditch rider',
    '“You work west to east. Keeps you in the shade of the wall till eleven. After that you’re on your own.”',{appearance:'D'})
  post(b,'bend','Irma','PrimitiveFemale',9.14,13.71,'Weeding detail',
    '“They send the lettuce in clean. They send us back dirty.”')
  b.finish()
}

function stores(root,reg){
  const b=square(root,reg,'shops','vcAmenities','Citizen services · Amenities',{surface:'public',main:10,cross:4,w:2944,h:1624})
  b.block('counter','grocer',-3,3,{back:'stonework',returning:'cast-end',roof:'ash-white-corrugation',floor:'tiled'})
  b.block('tailor','property',6,3,{roof:'ash-white-corrugation',back:'stonework',returning:'cast-end'})
  b.block('serve','draught',-5,13,{back:'stonework',returning:'cast-end',roof:'metal-roof',floor:'pink-marble'})
  b.block('member','club',6,13,{back:'stonework',returning:'cast-end',roof:'metal-roof',floor:'rose-inlay'})
  for(const [id,u] of [['north',2.48],['south',5.72]]){
    b.on(id+'-shade','garden-tree',u,7.4)
    b.lamp(id+'-lamp',u,12.04,'square-lamp')
  }
  b.on('waste','waste-stand',-.27,12.14,low)
  b.on('returns','supply-plinth',7.88,8.29,low)
  b.story('waste','Return chute','Six untouched lunches lie just out of reach. The bins are washed between deliveries.')
  b.story('tailor-uniforms','The best cloth','The bolts on top are marked by shade. The ones underneath by weight.')
  b.operate('serve-cold','Ice box','A frost line divides the cabinet. Somebody has scratched FREE on the warm side.',
    'The compressor kicks. A sliver of ice shoots out and melts on the floor.', ['spill',18,19,{scale:.83}])
  post(b,'clerk','Claudette','Vest',-.62,5.84,'Counter clerk',
    '“Your money is fine. You’ll want the little window on the side if you’re picking up for a household.”',
    {shop:{caps:45,barter:53,bag:{soda:1,boxOfNoodles:1,mutatedFruit:2}}})
  post(b,'starch','Gordon','Jacket',8.54,5.49,'Wardrobe services',
    '“Everyone dressed alike? Look at the cuffs. That man over there is worth three of you.”')
  post(b,'bar','Lyle','Peasant',-1.87,15.72,'Soft drink counter',
    '“Don’t say beer. Order a malt. No, it won’t get you drunk. It’ll get me fired.”',
    {appearance:'A',shop:{caps:22,barter:44,bag:{soda:2,meatJerky:1}}})
  b.finish()
}

function detail(root,reg){
  const b=square(root,reg,'assignments','vcAllocation','Corrections · Servant Allocation',{surface:'apron',main:10,cross:3,w:2768,h:1616})
  b.block('office','hearing',-4,3,{roof:'metal-roof',floor:'tiled',back:'plating',returning:'cast-end'})
  b.block('store','property',6,3)
  b.block('night','bunkhouse',-5,13,{roof:'iron-grid-sheet',floor:'cement'})
  b.block('watch','guard',6,14)
  b.wall('lane',5.4,9,'v',['rails','rails','rails','rails'])
  b.on('outer','hall-bench',1.21,13.64,low)
  b.on('inner','hall-bench',1.13,15.01,low)
  b.on('box','call-station',4.75,7.61,{...light(.64),...low})
  b.on('staff','square-lamp',-.28,12.4,{...light(.6)})
  b.story('night-food','An old stove','Someone has fed the morning duty roster into it. It is cold.')
  b.story('store-things','Unclaimed things','A pair of shoes, two little knives and a clean shirt come up for sale on every list.')
  b.operate('box','Assignment board','A wooden roller holds the week’s teams. There’s no lock on the public copy.',
    'You turn it to yesterday. Everyone can see the names that came off the roll.', ['receipt',6,20,{scale:.75}])
  post(b,'relief','Patrick','Combat',4.47,9.5,'Corrections detail',
    '“If you’ve lost a man, try the cages back on the Walk. If you’ve found a man, put him in line.”',
    {ai:'guard',weapon:'pistol',hp:53,dt:5,dr:40,faction:'guards',skills:{smallGuns:79}})
  post(b,'coat','Marcella','Skirt',8.35,5.15,'Effects clerk',
    '“The special instructions go in the coat pocket. It’s usually the last thing we let them keep.”')
  b.finish()
}

function medical(root,reg){
  const b=square(root,reg,'lab','vcLaboratory','Vault 8 · Level 1 research',{surface:'apron',main:10,cross:4,w:2944,h:1640,level:-1,interior:true})
  b.block('control','ward',-4,4)
  b.block('staff','inverter',7,4)
  b.block('wash','waiting',7,13,{back:'port-light',returning:'shadow-v',roof:'metal-roof',floor:'alloy'})
  b.wall('duct',-3,3.36,'u',Array(5).fill('plating'))
  b.wall('line',-6,13,'u',['view-u','sockets-u','view-u','view-u','sockets-u'])
  b.on('oxygen','gas-rack',14,7.47,low)
  b.on('stand','diagnostic-pallet',.34,11.81,low)
  b.on('lift','sealed-quarantine-chest',4.25,5.83,{...light(.7),...low})
  b.on('rinse','coolant-mixer',6.28,12.29,low)
  b.story('lift','Sealed specimen shuttle','The indicator runs from One to Three. The box would take a rabbit. It would be a very unhappy rabbit.')
  b.story('control-bed','Observation couch','Someone has polished the brass rail smooth on the inside.')
  b.operate('rinse','Sample rinse','The two trays take the same supply. One is labelled SERVANT.',
    'Warm water runs through both. Only one tray gets soap.', ['spill',10,36,{scale:.81}])
  post(b,'tech','Elinor','Skirt',-.39,6.56,'Clinical technician',
    '“The elevator is still restricted. If you can walk, we do the work on this floor.”')
  post(b,'work','Randall','Peasant',6.27,8.26,'Research orderly',
    '“I keep my own sample by the sink. If the test comes up healthy, I know to call the man who fixes it.”',
    {appearance:'C',shop:{caps:37,barter:44,bag:{healingPowder:1,shot:1}}})
  b.finish()
}
export function east(root,reg){
  gardens(root,reg);orchard(root,reg);stores(root,reg);detail(root,reg);medical(root,reg)
}
