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
  b.story('sundial-bed','Servant cot','The thin gray blanket is stenciled with the address of the Citizen’s house across the street—standard Vault City property tracking.')
  b.story('corner-screen','Garden monitor','From this chair, a Citizen can watch seedlings get watered in the reclamation garden outside. All six channels show the exact same tree.')
  b.story('wait','Bench in the shade','An iron armrest bolted across the middle keeps anyone from lying down to sleep on the bench.')
  b.operate('watering','Garden faucet','A brass ring has been wedged into the timer valve to jam it open. Water has been running all morning.',
    'You pry the brass ring out of the timer. The valve clicks shut, and the last of the water drains into a clay saucer.', ['spill',14,17,{scale:.79}])
  post(b,'fruit','Winifred','Skirt',4.5,11.66,'Citizen, retired',
    '“You may take any apricot that drops onto the public path. Anything that falls on my lawn is still Citizen property.”')
  post(b,'wait','Dale','PrimitiveMale',1.56,9.61,'House attendant',
    '“If you grab a piece of fruit, eat it right here. The guards search servants’ pockets on the way out of the terrace.”')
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
  b.story('split','Irrigation split','One irrigation line feeds the servants’ lettuce beds and the other waters the Citizens’ lawns. Only the lettuce valve has a padlock on it.')
  b.story('both','Patched work gloves','These canvas work gloves have been patched so many times there are six layers of leather sewn over the palms.')
  b.operate('wheel','Intake grate wheel','Torn rags and laundry have tangled around the irrigation skimmer grate, choking the water flow.',
    'You crank the wheel to clear the grate, and a soggy work shirt flops out onto the ditch bank.', ['blanket',6,28,{scale:.67}])
  post(b,'water','Alfred','Peasant',4.35,10.12,'Ditch rider',
    '“Work the ditches west to east—it keeps you in the shade of the city wall until eleven. After that, the sun’s all yours.”',{appearance:'D'})
  post(b,'bend','Irma','PrimitiveFemale',9.14,13.71,'Weeding detail',
    '“They take our lettuce inside the walls washed clean, and send us back out dirty.”')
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
  b.story('waste','Return chute','Six untouched Citizen lunches sit at the bottom of the locked chute, just out of reach. Vault City washes the bins out between every shift.')
  b.story('tailor-uniforms','Bolts of uniform cloth','The fine bolts on the top shelf are sorted by color for Citizens’ suits. The rough cloth underneath is only marked by weight for servant uniforms.')
  b.operate('serve-cold','Icebox','A thick frost line divides the cooling cabinet in half. Someone has scratched FREE into the paint on the warm side.',
    'You nudge the thermostat and the compressor kicks on. A sliver of frost pops loose and melts into a puddle on the tile.', ['spill',18,19,{scale:.83}])
  post(b,'clerk','Claudette','Vest',-.62,5.84,'Counter clerk',
    '“Your caps are fine here, Outsider. Just use the little side window if you’re picking up rations for a Citizen household.”',
    {shop:{caps:45,barter:53,bag:{soda:1,boxOfNoodles:1,mutatedFruit:2}}})
  post(b,'starch','Gordon','Jacket',8.54,5.49,'Wardrobe services',
    '“Think we all dress alike in Vault City? Look at the stitching on the cuffs. That Citizen over there outranks three of you.”')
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
  b.story('night-food','Cold iron stove','Someone stuffed the morning servant duty roster into the firebox, though nobody ever lit a match to it.')
  b.story('store-things','Confiscated property','A pair of shoes, two pocketknives, and a clean shirt show up on the confiscated-goods auction list every single week.')
  b.operate('box','Servant assignment board','A wooden roller displays this week’s servant work crews. Nobody bothered to lock the public copy.',
    'You crank the roller back to yesterday’s sheet, exposing the names of the servants who were quietly scratched off today’s list.', ['receipt',6,20,{scale:.75}])
  post(b,'relief','Patrick','Combat',4.47,9.5,'Corrections detail',
    '“If you’ve lost a servant, check the holding cages back on Citizen’s Walk. If you’ve found a runaway, put him in line.”',
    {ai:'guard',weapon:'pistol',hp:53,dt:5,dr:40,faction:'guards',skills:{smallGuns:79}})
  post(b,'coat','Marcella','Skirt',8.35,5.15,'Effects clerk',
    '“We tuck a servant’s medical notes and work orders into their coat pocket when we process them. The coat’s usually the last personal thing they’re allowed to keep.”')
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
  b.story('lift','Sealed specimen shuttle','The floor indicator runs from Level One to Level Three. The pneumatic canister is just big enough to fit a rabbit—a very unhappy rabbit.')
  b.story('control-bed','Observation cot','The inside of the brass side rail is worn mirror-smooth from years of nervous patients gripping it during exams.')
  b.operate('rinse','Sample wash sink','Two stainless rinse trays draw water from the same pipe, but the one on the right is labeled SERVANT.',
    'You run the tap. Warm water flows into both trays, though only the Citizen tray dispenses soap.', ['spill',10,36,{scale:.81}])
  post(b,'tech','Elinor','Skirt',-.39,6.56,'Clinical technician',
    '“The elevator down to the lower Vault levels is still restricted. If you can walk on your own, we handle your exam up on this floor.”')
  post(b,'work','Randall','Peasant',6.27,8.26,'Research orderly',
    '“I keep a vial of my own blood by the sink to calibrate the analyzer. If it ever comes back healthy, I know the machine’s broken and call maintenance.”',
    {appearance:'C',shop:{caps:37,barter:44,bag:{healingPowder:1,shot:1}}})
  b.finish()
}
export function east(root,reg){
  gardens(root,reg);orchard(root,reg);stores(root,reg);detail(root,reg);medical(root,reg)
}
