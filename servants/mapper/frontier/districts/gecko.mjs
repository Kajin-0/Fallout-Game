import {junction,overHarp} from './streetscape.mjs'
import {street,east} from './street.mjs'
import {flat,low,light,strut,look} from '../author.mjs'

// Sighting the same three pressure drums from different ground levels
// locates the working end of town. Only the plant apron reaches their feet.
export function skyline(b,u,v,size=1){
  const h=size
  for(const [i,x] of [0,1,2].entries()){
    b.on('stack-'+i,'bound-storage-tank',u+x*1.85*h,v,{solid:true,sight:true,scale:h*1.18,
      ...look('Containment skirt','Three silver throats over the eastern lane. The middle one ticks as it cools.')})
    b.on('breather-'+i,i===1?'vent-pipe-return':'signal-stack',u+x*1.85*h,v-.19,
      {...strut(69*h,3),scale:Math.min(2.85,h*(i===1?1.7:1.24))})
  }
  b.on('relief','feed-pipe',u+1.79*h,v+1.15*h,{...low,scale:h})
}

export function gecko(root,reg,path){
  const b=street(root,reg,'gecko','fork','Gecko · Old fork',{surface:'ash',cross:3,via:'east'})
  b.block('respite','bunkhouse',-4,5)
  b.block('shirts','mender',7,5)
  b.block('pie','mess',7,16,{roof:'metal-roof'})
  b.block('couple','lodge',-5,15,{roof:'corrugation'})
  junction(b)
  overHarp(root.maps.find(m=>m.id==='harp'))
  skyline(b,13.28,7.88,1.13)
  b.lamp('gallows',1,10)
  b.lamp('yard',6.28,14.15,'drive-light')
  b.on('cart','cart',1.68,5.37,low)
  b.on('rags','shavings',.37,6.12,flat)
  b.on('main','standpipe',11.84,9.45,low)
  b.on('card','square-board',6.47,10.04,{...low,...look('Directions painted on an old door',
    'North, buying scrap. East, buying hours. Under that, in somebody else’s paint, “Try selling us a morning.”')})
  b.story('respite-fold','The day bed','A name on the headboard, another on the foot. The pillow knows them both.')
  b.story('pie-racks','Shelves of preserves','The pits are sorted into little lightproof boxes. Growing peaches is a long bet.')
  b.operate('shirts-machine','Foot treadle','Three boot soles have been nailed to the pedal, each smaller than the last.',
    'Two kicks free the drive. A cuff drops into the basket.', ['school-linen-shelves',65,12,{scale:.48}])
  b.local('hem','Letha','Tailor · ghoul','Skirt',9.45,7.67,
    '“I’ll turn a collar twice. Third time you get a new shirt or a shorter neck.”',[45,32,{rope:2,rubberBoots:1,healingPowder:1}])
  b.local('bed','Chester','Off shift · ghoul','Peasant',-.61,10.76,
    '“Yard’s up past our beds. Have a look if you like. If you find a tin nose with a gold stud, that’s mine.”',null,{appearance:'D'})
  b.finish(3,16)
  office(root,reg)
  infirmary(root,reg)
  dump(root,reg)
  below(root,reg)
  plant(root,reg)
  gallery(root,reg)
  path('fork',[-8.57,12.53,2.9],'minutes',east)
  path('fork',[3.37,1,-2.12],'heaps',[2.3,24,.7])
  path('heaps',[2.57,6.68,-2.16],'sort',[2.9,6.23,.81],2,{out:'Ladder · Under the heaps',back:'Up to the winch'})
  path('minutes',[7.21,24,.61],'dressings',[2.17,1.2,-2.13])
  path('dressings',east,'harp',[4.15,1.01,-2.13])
  path('fork',east,'apron',[-10.41,14.61,2.91])
  path('apron',[5.08,11.37,-2.18],'gallery',[-2.26,10.14,.82],2,{out:'Up · Observer gallery',back:'Down · Containment'})
  path('gallery',[16.73,11,.57],'return',[5,1.22,-2.11])
  path('meter',[4.15,1.7,-2.15],'fork',[3.44,23,.6],3)
}

function office(root,reg){
  const b=street(root,reg,'gecko','minutes','Gecko · Union and administration',{surface:'ash',cross:7,spur:'south'})
  b.block('office','weigh',1,4,{back:'boards',returning:'boards-end',roof:'zinc'})
  b.block('union','club',9,5,{back:'scrap',returning:'braced',roof:'rib'})
  // The two-unit side panel faces the pressure drums. Use the registered
  // glazed return with the same floor span and its existing cover profile.
  b.get('union-right-2').proto='riveted-porthole'
  b.block('books','lodge',-6,8)
  skyline(b,16.24,9.49,.92)
  b.block('night','bunkhouse',-1,16)
  b.on('day','call-bell-standard',7.75,7.7,look('The meeting bell',
    'The clapper has been wrapped in oily rag. A hundred men can sleep through an election now.'))
  b.on('day-book','kiosk',4.79,9.3,{...low,...light(.6)})
  b.on('queue','hall-bench',3.61,9.36,low)
  b.lamp('hall',8.67,10.22)
  b.story('union-cash','Petty cash','A card over the slot says “WIDOWS AND ORPHANS.” Underneath, “WIDOWS, IF ANY.”')
  b.story('books-tub','Porcelain tub','Half full of filed-down washers. A long pair of tongs leans beside it.')
  b.operate('office-speaker','Queue annunciator','One brass number left. Someone has pencilled in the rest.',
    'It calls the next party. Outside, the number drops back to one.', ['red-pilot-light',8,-17,{scale:.63,...light(.58)}])
  b.local('clerk','Loyd','Time office · ghoul','Peasant',3.75,6.51,
    '“It’s Tuesday in the office. Can’t say for the plant. When they sent down the clock for repair it was Thursday.”',null,{appearance:'D'})
  b.local('game','Sherrie','Day club','Skirt',12.35,8.45,'“Bring your own deck. I’ll find somebody willing to lose.”',
    [42,34,{beer:3,mutatedFruit:2,meatJerky:1}])
  b.finish()
}

function infirmary(root,reg){
  const b=street(root,reg,'gecko','dressings','Gecko · The dressing station',{surface:'gravel',cross:2,via:'east'})
  b.block('dent','waiting',-4,5,{roof:'zinc',floor:'boards-floor'})
  b.block('rinses','ward',5,4,{roof:'iron-grid-sheet'})
  b.block('clean','mender',8,16)
  b.block('porter','casal',-4,15,{roof:'zinc'})
  b.on('laundry','shirt-pole',7,15.75,low)
  b.on('white','clinic-sign',1.39,8.84,{...light(.76,220),...look('A painted hand',
    'Each finger gives the price of a different dressing. On the back the same hand has two fingers.')})
  b.on('chair','clinic-chair',4.18,9.63,low)
  b.on('dolly','supply-plinth',11.59,7.67,low)
  b.on('bottle','drum',10.25,8.66,low)
  b.story('porter-chest','An unlocked trunk','Long sleeves cut in pairs, each a little different in the elbow.')
  b.story('rinses-screen','Chart board','Two headings, raw and cooked. A doctor has crossed both out and written names instead.')
  b.operate('rinses-doser','Dressing kettle','The needle’s still inside the green arc. A basket of forceps hangs over the steam.',
    'The basket comes up. A row of bright steel fingers drips on the tiles.', ['steel-return',13,20,{scale:.52}])
  b.local('linen','Marilyn','Burn nurse','Vest',7.95,6.43,
    '“No, he’s still at the Harp. We take people here after he’s put the important bits back.”',[38,38,{healingPowder:3,radX:1}])
  b.local('wheel','Ramon','Stretcher bearer · ghoul','Jacket',4.88,9.35,
    '“There’s two sorts of work out there. Work with gloves, and work for me.”',null,{appearance:'B'})
  b.finish()
}

function dump(root,reg){
  const b=street(root,reg,'gecko','heaps','Gecko · The north junkyard',{surface:'ash',cross:2,main:14,via:'east'})
  b.block('copper','winder',-4,7)
  b.block('bales','bonded',6,6,{roof:'split-upper-batten'})
  b.block('tally','bolt',-6,17)
  b.wall('screen',4.25,5.4,'u',['scrap','tin','tin','scrap','scrap','patch'])
  b.wall('pen',6,17,'v',['braced','braced','rust'])
  b.wall('scales',6,17,'u',['rail','rail',2,'rail','rail'])
  b.lay([
    ['heap','burnt-frame',9,19,low],['bus','long-wreck',13,20],['seats','axle',8.04,20.19,low],
    ['glass','broken-grid',12.01,18.33,flat],['crusher','spherical-furnace',14.5,8.7],
    ['grab','yard-lift',16.25,10.08],['drain','oil',16.27,10.78,flat],['tyres','tyres',14.3,10.64,low],
    ['hand','windlass',.34,5.38,low],['down','old-descent',2.48,5.64,flat]])
  b.lamp('pit',3.82,5.74,'oil-light')
  b.story('down','Winch pit','A short ladder leads below the scrap. On the top rung, a pair of hands in clean blue paint.')
  b.story('seats','Prewar axle','There are dates chalked on each end of it. Two hundred years apart.')
  b.operate('copper-wind','Hand winder','A boy’s belt drives a wooden drum. There’s just room for one more turn.',
    'The wire slips off in a tight brown hank.', ['reel',48,18,{scale:.6}])
  b.local('drum','Bernard','Wire buyer · ghoul','Peasant',-1.42,9.71,
    '“Bottom of the pit’s full of useful things. Couple of them walk up the ladder every evening.”',
    [93,45,{wrench:1,rope:2,rubberBoots:1}],{appearance:'C'})
  b.finish()
}

function below(root,reg){
  const b=street(root,reg,'gecko','sort','Gecko · Under the heaps',{level:-1,w:2900,h:1610,surface:'sub',main:11,cross:3})
  b.block('coil','inverter',-3,5,{roof:'rib'})
  b.block('break','mender',7,5,{floor:'steel-line'})
  for(const v of [4,15])b.wall('retaining-'+v,-4,v,'u',['long-basalt-ledge','long-basalt-ledge','long-basalt-ledge'])
  b.wall('seam',5,9.65,'v',['crosscut-joint','crosscut-joint','hewer-seam'])
  b.lay([
    ['lift','lift-machinery-pit',2.83,5.74,flat],['back','ladder',2.8,4.86,{...light(.64)}],
    ['sink','shallow-chemical-leak',6.1,13.46,flat],['cut','dismantling-table',8.4,13.77,low],
    ['pile','filters',8.89,14.44,low],['bowl','black-pot',10.27,14.27,flat],
    ['wash','waste-feed-station',-3.54,13.52],['basket','damaged-mechanism',-.79,13.72,low]])
  b.story('cut','A side of steel','The little screws are sorted by length in what used to be a surgeon’s tray.')
  b.story('coil-spares','A drained cell','The factory date is gone. Six later recharges have been stamped in by hand.')
  b.operate('wash','Sorting screen','A foot lever under the grate. There’s a little current in the motor.',
    'The screen shakes out a shower of bottle glass. Nothing worth keeping.', ['shavings',6,39,{scale:1.13}])
  b.local('fingers','Elmer','Finger stock · ghoul','Peasant',9.32,7.39,
    '“The men who made this machine are all dead. None of us is going to tell it.”',null,{appearance:'A'})
  b.finish()
}

function plant(root,reg){
  const b=street(root,reg,'gecko','apron','Gecko · Containment',{main:14,cross:6,surface:'apron',spur:'north'})
  b.block('stores','guard',-4,6)
  b.block('drum','condenser',10,6)
  b.block('canteen','mess',1,18,{back:'scrap',returning:'braced',roof:'metal-roof',floor:'cement'})
  // Three tall intakes above the return run. Walk between the feed and
  // the condenser, with a separate approach from the working yard.
  skyline(b,1.24,6.94,1.87)
  b.wall('warning',1.55,9.11,'u',['safety-u','safety-u','safety-u'])
  b.wall('pipe',10.4,19,'u',['rivets','rivets'])
  b.wall('tunnel',17.47,8.3,'v',['plating-v','plating-v'])
  b.lay([
    ['manway','access-stairs',5.11,10.44,{...low,...light(.56)}],
    ['siren','alarm-post',3,10.11,light(.73)],
    ['junction','intake-housing',11.18,19.8],['run','return-pair',13.58,19.9,low],
    ['loop','intake-elbow',15.69,19.82],['meter','dial-u',11.2,20.14,low],
    ['planks','pallets',1.74,15.98,low],['burn','scorch',14,20.77,flat]])
  b.story('manway','Observer entrance','A metal stair runs up under a painted atom. The painters stopped halfway across the last orbit.')
  b.story('stores-key','Old locker','A stamp on the door says to take the keys home. The keys have been welded to the lock.')
  b.operate('meter','Condensate gauge','The glass has fogged over. A little rubber wiper runs through a slot.',
    'You wipe a clear stripe. The needle on this side of the wall is in the black.', ['flow-light',33,-32,{scale:.72,...light(.78)}])
  b.local('wash','Glenda','Filter runner · ghoul','Vest',11.56,12.51,
    '“You can spend all day up in the glass room. To see what comes out of the plant you want the yard.”')
  b.local('trays','Anthony','Canteen man','Jacket',4.14,20.4,
    '“Take your gloves off to eat. The stew’s harmless.”',[39,24,{meatJerky:2,soda:2,boxOfNoodles:1}],{appearance:'B'})
  b.finish(4,14)
}

function gallery(root,reg){
  const b=street(root,reg,'gecko','gallery','Gecko · Observer gallery',{level:1,inside:true,surface:'apron',main:12,cross:4})
  b.block('core','pile',1,4)
  b.block('bus','inverter',10,6)
  b.block('records','weigh',-6,15,{back:'port-light',returning:'shadow-v',opening:'mint-portal'})
  b.wall('blast',-3.5,3.6,'u',['rivets','rivets','rivets','rivets','rivets','rivets'])
  b.wall('balcony',7.7,16,'u',['safety-u','safety-u','safety-u','safety-u'])
  b.wall('shadow',-4.1,5,'v',['cable-v','cable-v','shadow-v'])
  b.lay([
    ['down','stair-hole',-2.48,9.32,flat],['clock','dial-panel-u',-1.76,8.14,{...low,...light(.73)}],
    ['window','worktop-u',11.47,15.74,low],
    ['drum','reactor-can',8.94,17.76,{scale:1.55}],['bank','control-bed',14,17.59],
    ['pit','spill',13.72,18.69,flat],['stairs','sheet-stairs',16.47,10.11,low]])
  b.story('core-bank','Three strips of paper','The ripples agree to the second. At noon all three pens skip. A lunch pail rests against the cable.')
  b.story('records-maps','The visitors’ map','A red route to the yard is newer than the glass over the map. The wet drain has been rubbed off.')
  b.operate('window','Observation desk','The viewer’s hood is cold and greasy. The wheel below it still advances.',
    'A filter swings away. A blue point of light boils in the bottom of the tank.', ['flow-light',0,-18,{scale:.85,...light(.82,198)}])
  b.local('hat','Doyle','Guide · ghoul','Peasant',6.52,11.33,
    '“Down those stairs is the yard. They let you look at the pile, but you still have to sign on for the hot work.”',null,{appearance:'D'})
  b.finish()
}
