import {street,south,west,east} from './street.mjs'
import {flat,low,look} from '../author.mjs'

export function modoc(root,reg,path){
  const b=street(root,reg,'modoc','porches','Modoc · Orchard street',{main:13,cross:5,surface:'pasture',via:'west'})
  b.block('rent','lodgings',-4,6)
  b.block('store','grocer',7,5,{roof:'shingles'})
  b.block('inn','draught',-6,16,{back:'boards',returning:'boards-end',opening:'board-door',roof:'pine-roof'})
  b.block('corner','croft',9,17)
  b.on('well','round-well',2.1,10.92,{...low,...look('First draw','Each rope on the windlass is knotted a yard longer than the last.')})
  for(let i=0;i<4;i++)b.on('trees-'+i,i===1?'snag':'orchard',14.28,5+i*2,{scale:i===2?1.17:1})
  b.on('stairs','boarded-stairway',-.19,20.2,low)
  b.lamp('sign',7.5,10.4)
  b.story('corner-bed','A small bed','A trench is worn across the floor. Somebody rocks this bed every night.')
  b.story('store-jars','Windfalls','Each jar holds exactly half a peach. The halves face out.')
  b.operate('inn-cold','Dinner cooler','Plumbed into the stone trough. The catch is up.',
    'You lower a crate into the well. For once, the beer will be cold.', ['bottles',2,13,{scale:.64}])
  b.local('milk','Ora','Grocer','Vest',9.35,7.55,
    '“See the dead tree? That one gave us twenty baskets last summer. Go easy on the live ones.”',
    [47,30,{mutatedFruit:4,boxOfNoodles:1,soda:2}])
  b.local('upstairs','Millard','Landlord','Peasant',-2.42,18.24,
    '“We do bed and breakfast. Monday we do breakfast in bed. Monday’s when the stairs come off.”',
    [69,32,{beer:3,meatJerky:1,iguanaOnAStick:2}],{appearance:'C'})
  b.finish()
  meeting(root,reg)
  ranch(root,reg)
  leather(root,reg)
  farm(root,reg)
  earth(root,reg)
  path('porches',[5,1.2,-2.1],'brush',south)
  path('brush',[-10.65,14.41,2.89],'ghost',[2,24.3,.7],8)
  path('ghost',[13.01,8.97,.71],'cellars',[2.56,6.23,-2.14],2,{out:'Ladder · Below the barn',back:'Ladder · Upper field'})
  path('pens',east,'scales-m',west)
  path('pens',south,'soak',[7.33,1.51,-2.12])
  path('soak',east,'acres',[4.02,1.41,-2.13])
  path('supper',[5,2,-2.1],'porches',[5,25,.7])
}

function meeting(root,reg){
  const b=street(root,reg,'modoc','brush','Modoc · Wedding ground',{surface:'pasture',main:14,cross:4,via:'west',spur:'south'})
  b.block('meeting','chapel',1,4)
  b.block('oven','mess',-6,8)
  b.block('old','lodge',10,5)
  b.block('manse','casal',-2,17)
  b.wall('rail',10,13.75,'u',['round-rail','round-rail',1.25,'round-rail','round-rail','round-rail'])
  b.wall('nail',10,10.25,'v',['twin-rail','twin-rail','twin-rail'])
  b.lay([
    ['table','plank-table',.41,12.41,low],['gifts','bundled-crates',1.71,12.43,low],
    ['bride','orchard',7.65,9.73],['broom','garden-tree',6.7,11.05],
    ['old-plot','plain-marker',11.12,11.13],['names','rough-cross',12.23,11.67],
    ['flowers','green-bush',12.48,12.12,low],['stone','column-stump',14.5,11.2],
    ['pail','bucket-lid',4.96,10.52,low]])
  b.story('names','A family plot','A name has been chiselled out and put back with one letter different. There are fresh flowers under both.')
  b.story('table','Wedding table','Two boards are still white where the cake stood. The centre is bare wood.')
  b.operate('meeting-bell','Sunday bell','A leather strap runs down the wall. A pair of tin cups sit nested on the yoke.',
    'One thin note. The smaller cup jumps right out of the other one.', ['pewter-cup',8,37,{scale:.85}])
  b.local('host','Harriet','Keeper of the hall','Skirt',3.65,8.77,
    '“We promised supper for forty. You’ll notice there’s nothing in the vows about portions.”')
  b.local('gifts','Benjamin','Wedding cook','Jacket',-3.22,10.28,
    '“No handouts. Take what you paid for. If there’s any left, it goes up the ditch.”',[32,21,{meatJerky:1,mutatedFruit:2,soda:1}],{appearance:'D'})
  b.finish()
}

function ranch(root,reg){
  const b=street(root,reg,'modoc','pens','Modoc · North pens',{surface:'pasture',main:12,cross:4,spur:'south'})
  b.block('sheds','byre',-3,6)
  b.block('range','parlour',7,16,{roof:'pine-roof',floor:'boards-floor'})
  b.block('sleep','lodgings',-5,16)
  b.wall('alley',5,4.5,'u',Array(10).fill('round-rail'))
  b.wall('fence',5,4.5,'v',['twin-rail','split-corral','twin-rail','twin-rail','split-corral','twin-rail'])
  b.wall('split',15,4.5,'v',Array(6).fill('split-corral'))
  b.wall('rail',5,10.5,'u',['round-rail','round-rail',2,'round-rail','round-rail','round-rail','round-rail','round-rail','round-rail'])
  b.lay([
    ['pair','team-ox',9.94,7.47,{foot:[89,41]}],['dam','team-ox',13.35,6.35,{scale:.95,foot:[89,41]}],
    ['fed','sacks',6.46,6.12,low],['straw','dry-plant',11.86,8.75,flat],
    ['trough','ceramic-sinks',13.46,9.45,low],['tap','iron-well',13.16,8.74,low],
    ['cart','tip-wagon',2.44,15.44,low],['yoke','hitch',-.55,14.74,low]])
  b.story('pair','Branded brahmin','Both ears on one head bear the town mark. The other two belong to a family down the road.')
  b.story('sleep-basin','A steel basin','A trail of milk powder runs from the basin to the calf pen.')
  b.operate('tap','The short pump','A smooth nail serves for the handle. It will only move an inch.',
    'Water runs across the lip of the trough. A big head follows it.', ['spill',19,44,{scale:.89}])
  b.local('break','Clifford','Drover','Jacket',7.36,10.91,
    '“I’ll buy an animal with bad teeth. Her sister can chew for the both of them.”',
    [49,34,{rope:2,meatJerky:2,healingPowder:1}],{appearance:'C'})
  b.local('young','Rita','Calf hand','Vest',.71,8.64,
    '“If you’re going to the pits, say it quiet. Old girl here can spell.”')
  b.finish()
}

function leather(root,reg){
  const b=street(root,reg,'modoc','soak','Modoc · Kill floor and tan pits',{surface:'gravel',main:12,cross:7,via:'east'})
  b.block('butcher','mess',-3,4,{roof:'corrugation',floor:'cement',back:'boards',returning:'boards-end'})
  b.block('stitch','mender',10,5,{roof:'shingles'})
  b.block('tanner','croft',0,16)
  b.wall('run',-6,5,'v',['split-corral','split-corral','twin-rail','twin-rail','twin-rail'])
  b.wall('rack',10,16,'u',['boards','boards','boards','boards','boards'])
  b.lay([
    ['kill','hanging-set',-4.28,7.66],['joint','picked-joint',-4.29,8.48,flat],
    ['brine','bucket-lid',11.56,17.43,low],['vat','drum',12.63,17.58,low],['muck','spill',12.84,18.34,flat],
    ['back','stained-hide',13.93,17.18,low],['scrape','work-bench',9.76,17.15,low],
    ['latch','pump-other',14.33,19.73,low],['runoff','long-drain',14.25,20.75,flat]])
  b.story('back','A hide on the rack','A child has traced the brand in charcoal. Beside it, a smaller one, for practice.')
  b.story('joint','Knuckle bone','Small enough to go in a soup pot. Even the dog has had a go at it.')
  b.operate('latch','Downstream sluice','Two slats are jammed in the drain. One has teeth marks.',
    'Brown water goes down the old ditch. There’s a perfectly good spoon at the bottom.', ['shallow-chemical-leak',14,31,{scale:.69}])
  b.local('glove','Armando','Harness cutter','Leather',12.29,7.51,
    '“I can do you gloves or a shirt. Be a pity to make you buy the whole cow.”',
    [75,35,{leather:1,rubberBoots:1,rope:1}],{appearance:'B'})
  b.finish()
}

function farm(root,reg){
  const b=street(root,reg,'modoc','ghost','Ghost Farm · The upper field',{main:12,cross:2,via:'none',spur:'south',surface:'pasture'})
  b.block('cot','croft',-4,5,{roof:'split-upper-batten'})
  b.block('seed','seed',6,4)
  b.block('old','spring',-7,14)
  b.wall('rail',5.5,12.36,'u',['round-rail','round-rail','round-rail',2,'round-rail','round-rail'])
  b.lay([
    ['watch','frame-post',4.27,9.55],['hat','blanket',4.31,9.63,{...flat,offset:[0,-73],scale:.71}],
    ['well','dead-well',2.14,7.21],['hole','caved-hole',12.58,8.22,flat],['ladder','ladder',12.45,7.75,low],
    ['ruins','torn-tree',-2.16,14.87],['shoes','wooden-stool',6.51,9.44,low],
    ['wind','signal-back',.53,14.22,low],['ditch','long-drain',8.11,15.58,flat]])
  for(let j=0;j<5;j++){
    const u=6.38+j*1.47
    for(let i=0;i<5;i++){
      const v=16.6+i*1.25
      if(j===2&&i<2)continue
      b.floor(Math.floor(u),Math.floor(v),'dark-loess')
      b.on('food-'+i+'-'+j,i+j===4?'crop-ears':j<2?'dried-corn':'thin-sweetcorn',u,v,{...low,foot:[21,11]})
    }
  }
  b.story('hole','A ladder laid in the shade','The first two steps are dusty. Every rung below them has been polished by hands.')
  b.story('watch','Old scarecrow','Two generations of shirts. A pocketful of buttons. Both sleeves are rolled up for work.')
  b.story('cot-bed','A night worker’s bed','The quilt is neatly folded and still warm. A clock face has been turned upside down.')
  b.operate('old-valve','Buried pump','The arrow points inland, away from the field.',
    'You pull a handle out of the sand. Far underground, a bell answers.', ['lever',28,21,{scale:.58}])
  b.local('ears','Lois','Night farmer','Vest',8.38,9.75,
    '“Up there we cut the ears. Down here we save what the sun would take out of them. Mind that first step.”')
  b.finish(2,11.6)
}

function earth(root,reg){
  const b=street(root,reg,'modoc','cellars','Ghost Farm · Lower houses',{main:11,cross:3,level:-1,surface:'sub'})
  b.block('old','casal',-4,5,{roof:'shingles'})
  b.block('bins','seed',6,5,{floor:'boards-floor',roof:'rib'})
  b.block('meal','mess',-5,14,{roof:'corrugation'})
  b.block('sum','casal',7,16,{floor:'boards-floor',roof:'pine-roof'})
  b.wall('stone',-3,4.34,'u',['long-basalt-ledge','long-basalt-ledge','long-basalt-ledge'])
  b.wall('rock',12.81,6,'v',['cavern-end','basalt-spandrel','hewer-seam','timberless-seam','cavern-end'])
  b.wall('spare',-7,13.26,'v',['timberless-seam','timberless-seam','crosscut-joint'])
  b.lay([
    ['roots','stalag',11.76,13.76],['water','hand-valve',5.44,9.46,low],
    ['bowl','basin',5.76,9.98,low],['rungs','ladder',2.2,5.09,low],['bench','hall-bench',2.21,15.12,low]])
  b.lamp('flame',.83,8.31,'oil-light')
  b.lamp('upper',6.58,13.6)
  b.story('old-chest','A trunk full of curtains','Three patterns, all thick. Here there isn’t a window to put them in.')
  b.story('bins-jars','Saved corn','Braids of kernels are strung above a line in the plaster. The flood didn’t quite reach it.')
  b.operate('water','A valve wrapped in string','The string goes up through a crack in the roof. The stone under your hand is cold.',
    'A cupful of water runs down the string.', ['spill',9,31,{scale:.51}])
  b.local('soup','Merlin','Cellar cook · Slag','Peasant',-1.63,16.98,
    '“Before you ask, we eat the same as you. If you’d like to make that a little more true, we’re buying salt.”',
    [22,35,{mutatedFruit:2,boxOfNoodles:1,healingPowder:1}],{appearance:'A'})
  b.local('depth','Lucille','Seed keeper · Slag','Skirt',3.45,12.63,
    '“We saved our first ears for upstairs. They gave us a place at the table. Some years that’s all there is on it.”')
  b.finish()
}
