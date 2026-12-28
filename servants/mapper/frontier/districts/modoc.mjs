import {street,south,west,east} from './street.mjs'
import {flat,low,look} from '../author.mjs'

export function modoc(root,reg,path){
  const b=street(root,reg,'modoc','porches','Modoc · Orchard street',{main:13,cross:5,surface:'pasture',via:'west'})
  b.block('rent','lodgings',-4,6)
  b.block('store','grocer',7,5,{roof:'shingles'})
  b.block('inn','draught',-6,16,{back:'boards',returning:'boards-end',opening:'board-door',roof:'pine-roof'})
  b.block('corner','croft',9,17)
  b.on('well','round-well',2.1,10.92,{...low,...look('Town well','Each replacement rope coiled on the well’s windlass has been knotted a yard longer than the last—the water table keeps dropping.')})
  for(let i=0;i<4;i++)b.on('trees-'+i,i===1?'snag':'orchard',14.28,5+i*2,{scale:i===2?1.17:1})
  b.on('stairs','boarded-stairway',-.19,20.2,low)
  b.lamp('sign',7.5,10.4)
  b.story('corner-bed','A small bed','Two shallow grooves are worn into the floorboards beneath the legs—somebody rocks this little bed back and forth every night.')
  b.story('store-jars','Canned peaches','Every display jar holds only half a peach, pressed flat against the front glass to make the shelf look well-stocked.')
  b.operate('inn-cold','Well cooler','A wooden crate hangs on a rope rig above the cold stone well trough, with the latch propped open.',
    'You release the latch and lower the crate down into the cold well water. For once, the inn’s beer won’t be lukewarm.', ['bottles',2,13,{scale:.64}])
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
  b.story('names','A family plot','One name on the grave marker has been chiseled out and recarved with a single letter changed. Someone still leaves fresh wildflowers for both spellings.')
  b.story('table','Wedding table','Two planks still carry a pale ring of old frosting where the wedding cake sat; the rest of the table is scrubbed down to bare wood.')
  b.operate('meeting-bell','Sunday bell','A worn leather pull-strap hangs down the wall, and two tin cups sit nested atop the bell’s crossbeam.',
    'You tug the strap. The bell rings one thin, tinny note, rattling the smaller cup right off the beam.', ['pewter-cup',8,37,{scale:.85}])
  b.local('host','Melba','Keeper of the hall','Skirt',3.65,8.77,
    '“We promised supper for forty. You’ll notice there’s nothing in the vows about portions.”')
  b.local('gifts','Benjamin','Wedding cook','Jacket',-3.22,10.28,
    '“No free handouts—you take what you paid for. Whatever’s left over goes straight in the ditch.”',[32,21,{meatJerky:1,mutatedFruit:2,soda:1}],{appearance:'D'})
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
  b.story('sleep-basin','A steel basin','A thin white trail of spilled milk powder leads straight from the steel mixing basin out toward the calf pen.')
  b.operate('tap','Hand pump','Someone jammed a smooth iron nail in place of the missing pump handle; it barely rocks an inch.',
    'You work the stubby handle until water trickles over the trough lip, and a brahmin head swings right over to drink.', ['spill',19,44,{scale:.89}])
  b.local('break','Clifford','Drover','Jacket',7.36,10.91,
    '“I don’t mind buying a brahmin with bad teeth. Her other head can chew for the both of them.”',
    [49,34,{rope:2,meatJerky:2,healingPowder:1}],{appearance:'C'})
  b.local('young','Rita','Calf hand','Vest',.71,8.64,
    '“If you’re headed over to the slaughter pits, keep your voice down. This old cow practically knows how to spell.”')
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
  b.story('back','A hide on the rack','A kid traced the ranch brand onto the stretched hide in charcoal, with a smaller practice sketch scribbled right beside it.')
  b.story('joint','Knuckle bone','This scraped brahmin knuckle bone is just small enough for a soup pot—though judging by the teeth marks, a yard dog already claimed it.')
  b.operate('latch','Downstream sluice','Two wooden gate slats are wedged tight in the tannery drain, one of them chewed up with dog teeth marks.',
    'You pry the slats loose and foul brown runoff flushes down the ditch, uncovering a perfectly good spoon at the bottom.', ['shallow-chemical-leak',14,31,{scale:.69}])
  b.local('glove','Armando','Harness cutter','Leather',12.29,7.51,
    '“I can cut you a pair of gloves or a leather vest—be a shame to make you buy the whole brahmin.”',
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
  b.story('hole','Shaded cavern ladder','The top two steps are coated in dry dust, while every rung below them is worn smooth from hundreds of hands climbing up and down.')
  b.story('watch','Old scarecrow','This weathered scarecrow wears two generations of patched shirts with a pocketful of spare buttons, both sleeves rolled up for field work.')
  b.story('cot-bed','A night worker’s bed','The quilt is folded neatly and still warm to the touch. Beside the pillow, an alarm clock sits propped upside down for a night-shift schedule.')
  b.operate('old-valve','Buried pump','The rusted indicator arrow points away from the dry surface fields, straight toward the caverns below.',
    'You dig the pump handle out of the sand and work it once. Far underground, a warning bell answers.', ['lever',28,21,{scale:.58}])
  b.local('ears','Lois','Night farmer','Vest',8.38,9.75,
    '“Up on the surface we harvest the corn; down in the caverns we cure it before the sun cooks it dry. Watch that top ladder rung.”')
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
  b.story('old-chest','A trunk full of curtains','The trunk is packed with three different patterns of heavy blackout curtains—brought underground even though there isn’t a single window down here.')
  b.story('bins-jars','Saved corn','Braids of dried seed corn hang high above a dark water stain on the plaster wall—just out of reach of the last flash flood.')
  b.operate('water','Drip-line valve','Twine is wound around the cold iron valve and runs straight up into a damp crack in the cavern ceiling.',
    'You crack the valve open, and a steady cupful of cold groundwater trickles down the twine into the basin.', ['spill',9,31,{scale:.51}])
  b.local('soup','Merlin','Cellar cook · Slag','Peasant',-1.63,16.98,
    '“Before you ask, we eat the same as you. If you’d like to make that a little more true, we’re buying salt.”',
    [22,35,{mutatedFruit:2,boxOfNoodles:1,healingPowder:1}],{appearance:'A'})
  b.local('depth','Lucille','Seed keeper · Slag','Skirt',3.45,12.63,
    '“We saved our first corn harvest for the folks up in Modoc, and they finally gave us a seat at the table. Most dry years, that seat’s about all there is on it.”')
  b.finish()
}
